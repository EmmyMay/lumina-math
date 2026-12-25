import { spawn, type ChildProcess } from 'node:child_process';
import {
  accessSync,
  constants,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { StringDecoder } from 'node:string_decoder';
import type {
  AgentSoulId,
  SoulInfo,
  TutorAskPayload,
  TutorImageAttachment,
  TutorStreamEvent,
} from '../../shared/ipcTypes';
import {
  buildAntigravityInvocation,
  parseAntigravityLine,
  type ParsedSoulLine,
} from './antigravity';
import { buildClaudeInvocation, parseClaudeLine } from './claude';
import { buildCodexInvocation, parseCodexLine } from './codex';

export const SOUL_DEFS: { id: AgentSoulId; name: string; tagline: string; binary: string }[] = [
  {
    id: 'antigravity',
    name: 'Antigravity',
    tagline: 'Your local agy subscription',
    binary: 'agy',
  },
  {
    id: 'claude',
    name: 'Claude',
    tagline: 'Your local Claude Code CLI',
    binary: 'claude',
  },
  {
    id: 'codex',
    name: 'Codex',
    tagline: 'Your local OpenAI Codex CLI',
    binary: 'codex',
  },
];

const ATTACH_DIR_PREFIX = 'lumina-attachments-';
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

function parseSemverParts(name: string): [number, number, number] {
  const m = name.match(/^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  if (!m) return [0, 0, 0];
  return [Number(m[1] || 0), Number(m[2] || 0), Number(m[3] || 0)];
}

/**
 * macOS GUI Electron apps do not inherit nvm/homebrew/local PATH from ~/.zshrc.
 * Build an enriched PATH list with newest nvm Node versions first so agy, claude,
 * and codex resolve reliably whether launched from terminal or Finder.
 */
export function buildEnrichedPath(): string {
  const home = homedir();
  const nvmBins: string[] = [];

  const nvmDir = join(home, '.nvm', 'versions', 'node');
  if (existsSync(nvmDir)) {
    try {
      const versions = readdirSync(nvmDir).sort((a, b) => {
        const pa = parseSemverParts(a);
        const pb = parseSemverParts(b);
        return pb[0] - pa[0] || pb[1] - pa[1] || pb[2] - pa[2];
      });
      for (const v of versions) {
        nvmBins.push(join(nvmDir, v, 'bin'));
      }
    } catch {
      // Ignore unreadable nvm directory
    }
  }

  const current = (process.env.PATH || '').split(':').filter(Boolean);
  const candidates: string[] = [
    ...current,
    join(home, '.local', 'bin'),
    ...nvmBins,
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
  ];

  return [...new Set(candidates)].join(':');
}

export function resolveBinary(binary: string, enrichedPath = buildEnrichedPath()): string | null {
  for (const dir of enrichedPath.split(':')) {
    if (!dir) continue;
    const full = join(dir, binary);
    try {
      if (statSync(full).isFile()) {
        accessSync(full, constants.X_OK);
        return full;
      }
    } catch {
      // Not an executable file
    }
  }
  return null;
}

export function detectSouls(): SoulInfo[] {
  const enrichedPath = buildEnrichedPath();
  return SOUL_DEFS.map((def) => {
    const resolvedPath = resolveBinary(def.binary, enrichedPath);
    return {
      ...def,
      resolvedPath,
      available: Boolean(resolvedPath),
    };
  });
}

/**
 * Parse a single NDJSON line from agy, claude, or codex stream-json output.
 * Exported for unit testing.
 */
export function parseSoulStreamLine(soul: AgentSoulId, line: string): ParsedSoulLine {
  const trimmed = line.trim();
  if (!trimmed || !trimmed.startsWith('{')) return {};

  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return {};
  }

  if (soul === 'antigravity') return parseAntigravityLine(obj);
  if (soul === 'claude') return parseClaudeLine(obj);
  return parseCodexLine(obj);
}

/**
 * Startup sweep to remove orphaned per-request attachment temp directories
 * left behind by hard crashes or force-quits.
 */
export function cleanupOrphanedAttachmentDirs(): number {
  let removed = 0;
  const base = tmpdir();
  try {
    for (const entry of readdirSync(base)) {
      if (!entry.startsWith(ATTACH_DIR_PREFIX)) continue;
      const fullPath = join(base, entry);
      try {
        rmSync(fullPath, { recursive: true, force: true });
        removed++;
      } catch {
        // ignore busy or permission errors
      }
    }
  } catch {
    // ignore tmpdir listing failures
  }
  return removed;
}

function createRequestTempDir(requestId: string): string {
  const safeReqId = requestId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'req';
  const dir = join(
    tmpdir(),
    `${ATTACH_DIR_PREFIX}${safeReqId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  );
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}

function persistImageAttachments(
  requestId: string,
  attachments?: TutorImageAttachment[]
): { dir: string | null; paths: string[] } {
  if (!Array.isArray(attachments) || attachments.length === 0) {
    return { dir: null, paths: [] };
  }
  let dir: string | null = null;
  const saved: string[] = [];

  for (const att of attachments.slice(0, 3)) {
    if (!att || typeof att.dataUrl !== 'string') continue;
    const match = att.dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) continue;
    const mime = match[1].toLowerCase();
    const ext = ALLOWED_MIME_EXT[mime];
    if (!ext) continue;
    try {
      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) continue;
      if (!dir) {
        dir = createRequestTempDir(requestId);
      }
      const filePath = join(dir, `img-${saved.length + 1}.${ext}`);
      writeFileSync(filePath, buf, { mode: 0o600 });
      saved.push(filePath);
    } catch {
      // Skip invalid attachment gracefully
    }
  }
  return { dir, paths: saved };
}

function cleanupRequestTempDir(dir: string | null): void {
  if (!dir) return;
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // ignore cleanup error
  }
}

function buildCombinedPrompt(
  payload: TutorAskPayload,
  includeSystem: boolean,
  savedImagePaths: string[] = []
): string {
  const history = payload.messages
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content}`)
    .join('\n\n');

  const sections: string[] = [];
  if (includeSystem) {
    sections.push(payload.systemPrompt);
  }
  sections.push(`=== LIVE SCREEN CONTEXT ===\n${payload.screenContext}`);
  if (savedImagePaths.length > 0) {
    sections.push(
      [
        '=== ATTACHED PROBLEM SCREENSHOT(S) ===',
        ...savedImagePaths.map((p, i) => `Image ${i + 1}: ${p}`),
        'Inspect the attached image file(s) directly, transcribe the math problem accurately into KaTeX, explain the intuition step by step (use <<<CANVAS>>> if a visual helps), verify the math with <<<VERIFY_MATH>>>, and offer or inject a similar custom drill with <<<PRACTICE_SET>>> if appropriate.',
      ].join('\n')
    );
  }
  sections.push(`=== CONVERSATION ===\n${history}\n\nTutor:`);
  return sections.join('\n\n');
}

interface ActiveTutorRun {
  child: ChildProcess;
  cancel: () => void;
}

const activeProcesses = new Map<string, ActiveTutorRun>();

function sendSignalToProcessTree(child: ChildProcess, signal: NodeJS.Signals): void {
  const isPosix = process.platform !== 'win32';
  if (isPosix && typeof child.pid === 'number' && child.pid > 0) {
    try {
      process.kill(-child.pid, signal);
      return;
    } catch {
      // Fall back to direct child signal if process group already gone
    }
  }
  try {
    child.kill(signal);
  } catch {
    // already exited
  }
}

/**
 * Terminates a child process (and its POSIX process group when spawned detached),
 * escalating to SIGKILL if it has not exited after 2.5s.
 */
export function killWithEscalation(child: ChildProcess): void {
  if (child.exitCode !== null || child.signalCode !== null) return;

  sendSignalToProcessTree(child, 'SIGTERM');

  const killTimer = setTimeout(() => {
    if (child.exitCode === null && child.signalCode === null) {
      sendSignalToProcessTree(child, 'SIGKILL');
    }
  }, 2500);
  killTimer.unref?.();
}

export function cancelTutorRequest(requestId: string): boolean {
  const entry = activeProcesses.get(requestId);
  if (!entry) return false;
  activeProcesses.delete(requestId);
  entry.cancel();
  return true;
}

export function cancelAllTutorRequests(): void {
  const ids = [...activeProcesses.keys()];
  for (const id of ids) {
    cancelTutorRequest(id);
  }
}

export function runTutorWithSoul(
  payload: TutorAskPayload,
  emit: (event: TutorStreamEvent) => void
): void {
  // Prevent leaking a prior child if the same requestId is reused
  if (activeProcesses.has(payload.requestId)) {
    cancelTutorRequest(payload.requestId);
  }

  const enrichedPath = buildEnrichedPath();
  const def = SOUL_DEFS.find((d) => d.id === payload.soul) ?? SOUL_DEFS[0];
  const binPath = resolveBinary(def.binary, enrichedPath);

  if (!binPath) {
    emit({
      requestId: payload.requestId,
      type: 'error',
      error: `${def.name} CLI ("${def.binary}") was not found on your PATH. Switch to another installed soul or install "${def.binary}".`,
    });
    return;
  }

  let { dir: workDir, paths: savedImagePaths } = persistImageAttachments(
    payload.requestId,
    payload.attachments
  );

  const ensureWorkDir = (): string => {
    if (!workDir) {
      workDir = createRequestTempDir(payload.requestId);
    }
    return workDir;
  };

  emit({
    requestId: payload.requestId,
    type: 'status',
    message:
      savedImagePaths.length > 0
        ? `Reading screenshot with ${def.name}...`
        : `Thinking with ${def.name}...`,
  });

  let invocation: { args: string[]; stdinText: string | null };
  try {
    if (def.id === 'antigravity') {
      const prompt = buildCombinedPrompt(payload, true, savedImagePaths);
      invocation = buildAntigravityInvocation(prompt, workDir, savedImagePaths, ensureWorkDir);
    } else if (def.id === 'claude') {
      const prompt = buildCombinedPrompt(payload, false, savedImagePaths);
      invocation = buildClaudeInvocation(payload, prompt, workDir, savedImagePaths);
    } else {
      const prompt = buildCombinedPrompt(payload, true, savedImagePaths);
      invocation = buildCodexInvocation(prompt, savedImagePaths);
    }
  } catch (err) {
    cleanupRequestTempDir(workDir);
    emit({
      requestId: payload.requestId,
      type: 'error',
      error: `Failed to prepare ${def.name} prompt: ${err instanceof Error ? err.message : String(err)}`,
    });
    return;
  }

  const child = spawn(binPath, invocation.args, {
    cwd: tmpdir(),
    detached: process.platform !== 'win32',
    env: {
      ...process.env,
      PATH: enrichedPath,
      NO_COLOR: '1',
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  // Prevent unhandled EPIPE crashes if child exits before consuming stdin
  child.stdin.on('error', () => {
    // ignore broken pipe errors on early exit
  });

  let buffer = '';
  let streamed = '';
  let finalCandidate = '';
  let stderrText = '';
  let streamError: string | null = null;
  let settled = false;

  const stdoutDecoder = new StringDecoder('utf8');
  const stderrDecoder = new StringDecoder('utf8');

  const cleanupEntry = () => {
    const cur = activeProcesses.get(payload.requestId);
    if (cur?.child === child) {
      activeProcesses.delete(payload.requestId);
    }
  };

  const finishDone = (text: string) => {
    if (settled) return;
    settled = true;
    clearTimeout(timeoutId);
    cleanupEntry();
    cleanupRequestTempDir(workDir);
    emit({ requestId: payload.requestId, type: 'done', fullText: text.trim() });
  };

  const finishError = (msg: string) => {
    if (settled) return;
    settled = true;
    clearTimeout(timeoutId);
    cleanupEntry();
    cleanupRequestTempDir(workDir);
    emit({ requestId: payload.requestId, type: 'error', error: msg });
  };

  // Safety timeout (75s) so a hung CLI never locks the UI
  const timeoutId = setTimeout(() => {
    if (!settled) {
      killWithEscalation(child);
      finishError(`${def.name} timed out after 75s. Try again or switch souls.`);
    }
  }, 75_000);

  activeProcesses.set(payload.requestId, {
    child,
    cancel: () => {
      settled = true;
      clearTimeout(timeoutId);
      cleanupRequestTempDir(workDir);
      killWithEscalation(child);
    },
  });

  if (invocation.stdinText !== null) {
    child.stdin.write(invocation.stdinText);
  }
  child.stdin.end();

  const handleLine = (line: string) => {
    if (settled) return;
    const parsed = parseSoulStreamLine(def.id, line);
    if (parsed.delta) {
      streamed += parsed.delta;
      emit({ requestId: payload.requestId, type: 'delta', text: parsed.delta });
    }
    if (parsed.finalText) {
      if (def.id === 'codex') {
        // Codex can emit multiple agent_message items across turns/tool calls; accumulate them.
        finalCandidate = finalCandidate
          ? `${finalCandidate}\n\n${parsed.finalText}`
          : parsed.finalText;
      } else {
        finalCandidate = parsed.finalText;
      }
    }
    if (parsed.error) {
      streamError = parsed.error;
    }
  };

  child.stdout.on('data', (chunk: Buffer) => {
    buffer += stdoutDecoder.write(chunk);
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      handleLine(line);
    }
  });

  child.stderr.on('data', (chunk: Buffer) => {
    stderrText += stderrDecoder.write(chunk);
    if (stderrText.length > 8192) {
      stderrText = stderrText.slice(-8192);
    }
  });

  child.on('error', (err) => {
    finishError(`Failed to start ${def.name}: ${err.message}`);
  });

  child.on('close', (code, signal) => {
    clearTimeout(timeoutId);
    buffer += stdoutDecoder.end();
    stderrText += stderrDecoder.end();
    if (buffer.trim()) {
      handleLine(buffer);
    }
    if (settled) return;

    if (streamError) {
      finishError(streamError);
      return;
    }

    const cleanErr = stderrText.trim().split('\n').slice(-3).join(' ').slice(0, 260);
    const bestText = (streamed || finalCandidate).trim();

    if (signal) {
      finishError(cleanErr || `${def.name} was terminated by signal ${signal}.`);
      return;
    }

    // If CLI exited non-zero and reported an error (even after partial output), surface the error cleanly
    if (code !== 0 && (cleanErr || !bestText)) {
      finishError(
        cleanErr ||
          `${def.name} exited with code ${code ?? 'unknown'} without a response. Check that "${def.binary}" is signed in.`
      );
      return;
    }

    if (bestText) {
      if (!streamed && finalCandidate) {
        emit({ requestId: payload.requestId, type: 'delta', text: finalCandidate });
      }
      finishDone(bestText);
      return;
    }

    finishError(
      cleanErr ||
        `${def.name} exited with code ${code ?? 'unknown'} without a response. Check that "${def.binary}" is signed in.`
    );
  });
}
