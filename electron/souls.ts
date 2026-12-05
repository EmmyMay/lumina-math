import { spawn, type ChildProcess } from 'node:child_process';
import {
  accessSync,
  constants,
  existsSync,
  mkdirSync,
  readdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { StringDecoder } from 'node:string_decoder';

export type AgentSoulId = 'antigravity' | 'claude' | 'codex';

export interface SoulInfo {
  id: AgentSoulId;
  name: string;
  tagline: string;
  binary: string;
  resolvedPath: string | null;
  available: boolean;
}

export interface TutorMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

export interface TutorImageAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface TutorAskPayload {
  requestId: string;
  soul: AgentSoulId;
  systemPrompt: string;
  screenContext: string;
  messages: TutorMessageInput[];
  attachments?: TutorImageAttachment[];
}

export type TutorStreamEvent =
  | { requestId: string; type: 'status'; message: string }
  | { requestId: string; type: 'delta'; text: string }
  | { requestId: string; type: 'done'; fullText: string }
  | { requestId: string; type: 'error'; error: string };

const SOUL_DEFS: { id: AgentSoulId; name: string; tagline: string; binary: string }[] = [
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
export function parseSoulStreamLine(
  soul: AgentSoulId,
  line: string
): { delta?: string; finalText?: string; error?: string } {
  const trimmed = line.trim();
  if (!trimmed) return {};
  if (!trimmed.startsWith('{')) return {};

  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    return {};
  }

  if (soul === 'antigravity') {
    // {"event":"step_update","step_update":{"step_type":"agent_response","text_delta":"..."}}
    if (obj.event === 'step_update' && obj.step_update && typeof obj.step_update === 'object') {
      const su = obj.step_update as Record<string, unknown>;
      if (su.step_type === 'agent_response' && typeof su.text_delta === 'string') {
        return { delta: su.text_delta };
      }
    }
    // {"event":"result","result":{"status":"SUCCESS","response":"..."}}
    if (obj.event === 'result' && obj.result && typeof obj.result === 'object') {
      const res = obj.result as Record<string, unknown>;
      if (res.status === 'ERROR' || res.error) {
        return { error: String(res.error || 'Antigravity returned an error') };
      }
      if (typeof res.response === 'string') {
        return { finalText: res.response };
      }
    }
    return {};
  }

  if (soul === 'claude') {
    // {"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"..."}}}
    if (obj.type === 'stream_event' && obj.event && typeof obj.event === 'object') {
      const ev = obj.event as Record<string, unknown>;
      if (ev.type === 'content_block_delta' && ev.delta && typeof ev.delta === 'object') {
        const d = ev.delta as Record<string, unknown>;
        if (d.type === 'text_delta' && typeof d.text === 'string') {
          return { delta: d.text };
        }
      }
    }
    if (obj.type === 'result') {
      if (obj.is_error) {
        return { error: String(obj.result || 'Claude Code returned an error') };
      }
      if (typeof obj.result === 'string') {
        return { finalText: obj.result };
      }
    }
    return {};
  }

  // Codex JSONL events
  if (obj.type === 'item.completed' && obj.item && typeof obj.item === 'object') {
    const item = obj.item as Record<string, unknown>;
    if (item.type === 'agent_message' && typeof item.text === 'string') {
      return { finalText: item.text };
    }
    if (item.type === 'message' && typeof item.text === 'string') {
      return { finalText: item.text };
    }
  }
  if (obj.type === 'agent_message.delta' && typeof obj.delta === 'string') {
    return { delta: obj.delta };
  }
  if (obj.type === 'error' && typeof obj.message === 'string') {
    // Ignore transient reconnect notices unless fatal
    if (!obj.message.startsWith('Reconnecting')) {
      return { error: obj.message };
    }
  }
  return {};
}

const ATTACH_DIR = join(tmpdir(), 'lumina-attachments');
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

function persistImageAttachments(
  requestId: string,
  attachments?: TutorImageAttachment[]
): string[] {
  if (!Array.isArray(attachments) || attachments.length === 0) return [];
  const saved: string[] = [];
  try {
    mkdirSync(ATTACH_DIR, { recursive: true });
  } catch {
    return [];
  }
  const safeReqId = requestId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'req';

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
      const filePath = join(ATTACH_DIR, `${safeReqId}-${saved.length + 1}.${ext}`);
      writeFileSync(filePath, buf);
      saved.push(filePath);
    } catch {
      // Skip invalid attachment gracefully
    }
  }
  return saved;
}

function cleanupImageAttachments(paths: string[]): void {
  for (const p of paths) {
    try {
      unlinkSync(p);
    } catch {
      // ignore missing file
    }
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

function killWithEscalation(child: ChildProcess): void {
  try {
    child.kill('SIGTERM');
  } catch {
    return;
  }
  const killTimer = setTimeout(() => {
    try {
      if (child.exitCode === null && !child.killed) {
        child.kill('SIGKILL');
      }
    } catch {
      // already exited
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

  const savedImagePaths = persistImageAttachments(payload.requestId, payload.attachments);

  emit({
    requestId: payload.requestId,
    type: 'status',
    message:
      savedImagePaths.length > 0
        ? `Reading screenshot with ${def.name}...`
        : `Thinking with ${def.name}...`,
  });

  let args: string[];
  let stdinText: string | null = null;

  if (def.id === 'antigravity') {
    const prompt = buildCombinedPrompt(payload, true, savedImagePaths);
    args = [
      '--output-format',
      'stream-json',
      '--disable-slash-commands',
      '--sandbox',
      `--print=${prompt}`,
    ];
  } else if (def.id === 'claude') {
    stdinText = buildCombinedPrompt(payload, false, savedImagePaths);
    args = [
      '-p',
      '--output-format',
      'stream-json',
      '--verbose',
      '--include-partial-messages',
      '--permission-mode',
      'dontAsk',
      ...(savedImagePaths.length > 0
        ? ['--tools', 'Read', '--allowedTools', 'Read', '--add-dir', ATTACH_DIR]
        : ['--tools', '']),
      '--strict-mcp-config',
      '--mcp-config',
      '{"mcpServers":{}}',
      '--system-prompt',
      payload.systemPrompt,
    ];
  } else {
    stdinText = buildCombinedPrompt(payload, true, savedImagePaths);
    args = [
      'exec',
      '--json',
      '--sandbox',
      'read-only',
      '--skip-git-repo-check',
      ...savedImagePaths.flatMap((imgPath) => ['-i', imgPath]),
      '-',
    ];
  }

  const child = spawn(binPath, args, {
    cwd: tmpdir(),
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
  let cancelled = false;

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
    cleanupImageAttachments(savedImagePaths);
    emit({ requestId: payload.requestId, type: 'done', fullText: text.trim() });
  };

  const finishError = (msg: string) => {
    if (settled) return;
    settled = true;
    clearTimeout(timeoutId);
    cleanupEntry();
    cleanupImageAttachments(savedImagePaths);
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
      cancelled = true;
      settled = true;
      clearTimeout(timeoutId);
      cleanupImageAttachments(savedImagePaths);
      killWithEscalation(child);
    },
  });

  if (stdinText !== null) {
    child.stdin.write(stdinText);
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
      finalCandidate = parsed.finalText;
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

    if (cancelled) {
      finishDone(streamed || finalCandidate);
      return;
    }

    if (streamError) {
      finishError(streamError);
      return;
    }

    const bestText = (streamed || finalCandidate).trim();
    if (bestText && !signal) {
      if (!streamed && finalCandidate) {
        emit({ requestId: payload.requestId, type: 'delta', text: finalCandidate });
      }
      finishDone(bestText);
      return;
    }

    const cleanErr = stderrText.trim().split('\n').slice(-3).join(' ').slice(0, 260);
    finishError(
      cleanErr ||
        (signal
          ? `${def.name} was terminated by signal ${signal}.`
          : `${def.name} exited with code ${code ?? 'unknown'} without a response. Check that "${def.binary}" is signed in.`)
    );
  });
}
