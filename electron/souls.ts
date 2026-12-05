import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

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

export interface TutorAskPayload {
  requestId: string;
  soul: AgentSoulId;
  systemPrompt: string;
  screenContext: string;
  messages: TutorMessageInput[];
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

/**
 * macOS GUI Electron apps do not inherit nvm/homebrew/local PATH from ~/.zshrc.
 * Build an enriched PATH list so agy, claude, and codex resolve reliably whether
 * launched from terminal or Finder.
 */
export function buildEnrichedPath(): string {
  const home = homedir();
  const candidates: string[] = [
    join(home, '.local', 'bin'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
  ];

  // Include all installed nvm Node versions (newest first)
  const nvmDir = join(home, '.nvm', 'versions', 'node');
  if (existsSync(nvmDir)) {
    try {
      const versions = readdirSync(nvmDir).sort().reverse();
      for (const v of versions) {
        candidates.unshift(join(nvmDir, v, 'bin'));
      }
    } catch {
      // Ignore unreadable nvm directory
    }
  }

  const current = (process.env.PATH || '').split(':').filter(Boolean);
  return [...new Set([...candidates, ...current])].join(':');
}

export function resolveBinary(binary: string, enrichedPath = buildEnrichedPath()): string | null {
  for (const dir of enrichedPath.split(':')) {
    if (!dir) continue;
    const full = join(dir, binary);
    if (existsSync(full)) return full;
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

function buildCombinedPrompt(payload: TutorAskPayload, includeSystem: boolean): string {
  const history = payload.messages
    .slice(-10)
    .map((m) => `${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content}`)
    .join('\n\n');

  const sections: string[] = [];
  if (includeSystem) {
    sections.push(payload.systemPrompt);
  }
  sections.push(`=== LIVE SCREEN CONTEXT ===\n${payload.screenContext}`);
  sections.push(`=== CONVERSATION ===\n${history}\n\nTutor:`);
  return sections.join('\n\n');
}

const activeProcesses = new Map<string, ChildProcess>();

export function cancelTutorRequest(requestId: string): boolean {
  const proc = activeProcesses.get(requestId);
  if (!proc) return false;
  activeProcesses.delete(requestId);
  try {
    proc.kill('SIGTERM');
  } catch {
    // Process may already have exited
  }
  return true;
}

export function runTutorWithSoul(
  payload: TutorAskPayload,
  emit: (event: TutorStreamEvent) => void
): void {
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

  emit({
    requestId: payload.requestId,
    type: 'status',
    message: `Thinking with ${def.name}...`,
  });

  let args: string[];
  let stdinText: string | null = null;

  if (payload.soul === 'antigravity') {
    const prompt = buildCombinedPrompt(payload, true);
    args = [
      '--output-format',
      'stream-json',
      '--disable-slash-commands',
      '--sandbox',
      `--print=${prompt}`,
    ];
  } else if (payload.soul === 'claude') {
    stdinText = buildCombinedPrompt(payload, false);
    args = [
      '-p',
      '--output-format',
      'stream-json',
      '--verbose',
      '--include-partial-messages',
      '--permission-mode',
      'dontAsk',
      '--tools',
      '',
      '--strict-mcp-config',
      '--mcp-config',
      '{"mcpServers":{}}',
      '--system-prompt',
      payload.systemPrompt,
    ];
  } else {
    stdinText = buildCombinedPrompt(payload, true);
    args = [
      'exec',
      '--json',
      '--sandbox',
      'read-only',
      '--skip-git-repo-check',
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

  activeProcesses.set(payload.requestId, child);

  if (stdinText !== null) {
    child.stdin.write(stdinText);
  }
  child.stdin.end();

  let buffer = '';
  let streamed = '';
  let finalCandidate = '';
  let stderrText = '';
  let settled = false;

  const finishDone = (text: string) => {
    if (settled) return;
    settled = true;
    activeProcesses.delete(payload.requestId);
    emit({ requestId: payload.requestId, type: 'done', fullText: text.trim() });
  };

  const finishError = (msg: string) => {
    if (settled) return;
    settled = true;
    activeProcesses.delete(payload.requestId);
    emit({ requestId: payload.requestId, type: 'error', error: msg });
  };

  // Safety timeout (75s) so a hung CLI never locks the UI
  const timeoutId = setTimeout(() => {
    if (!settled) {
      try {
        child.kill('SIGTERM');
      } catch {
        // ignore
      }
      finishError(`${def.name} timed out after 75s. Try again or switch souls.`);
    }
  }, 75_000);

  const handleLine = (line: string) => {
    const parsed = parseSoulStreamLine(payload.soul, line);
    if (parsed.delta) {
      streamed += parsed.delta;
      emit({ requestId: payload.requestId, type: 'delta', text: parsed.delta });
    }
    if (parsed.finalText) {
      finalCandidate = parsed.finalText;
    }
    if (parsed.error) {
      stderrText = parsed.error;
    }
  };

  child.stdout.on('data', (chunk: Buffer) => {
    buffer += chunk.toString('utf8');
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      handleLine(line);
    }
  });

  child.stderr.on('data', (chunk: Buffer) => {
    stderrText += chunk.toString('utf8');
  });

  child.on('error', (err) => {
    clearTimeout(timeoutId);
    finishError(`Failed to start ${def.name}: ${err.message}`);
  });

  child.on('close', (code, signal) => {
    clearTimeout(timeoutId);
    if (buffer.trim()) {
      handleLine(buffer);
    }
    if (settled) return;

    if (signal === 'SIGTERM' || signal === 'SIGKILL') {
      finishDone(streamed || finalCandidate);
      return;
    }

    const bestText = (streamed || finalCandidate).trim();
    if (bestText) {
      if (!streamed && finalCandidate) {
        emit({ requestId: payload.requestId, type: 'delta', text: finalCandidate });
      }
      finishDone(bestText);
      return;
    }

    const cleanErr = stderrText.trim().split('\n').slice(-3).join(' ').slice(0, 260);
    finishError(
      cleanErr ||
        `${def.name} exited with code ${code ?? 'unknown'} without a response. Check that "${def.binary}" is signed in.`
    );
  });
}
