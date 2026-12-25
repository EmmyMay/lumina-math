import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TutorAskPayload } from '../../shared/ipcTypes';

export interface ParsedSoulLine {
  delta?: string;
  finalText?: string;
  error?: string;
}

export interface SoulInvocation {
  args: string[];
  stdinText: string | null;
}

const MAX_INLINE_ARG_CHARS = 60_000;

export function buildAntigravityInvocation(
  combinedPrompt: string,
  attachDir: string | null,
  savedImagePaths: string[],
  ensureWorkDir: () => string
): SoulInvocation {
  const args = [
    '--output-format',
    'stream-json',
    '--disable-slash-commands',
    '--sandbox',
  ];

  let activeDir = attachDir;

  if (combinedPrompt.length > MAX_INLINE_ARG_CHARS) {
    activeDir = activeDir ?? ensureWorkDir();
    const promptPath = join(activeDir, 'prompt.txt');
    writeFileSync(promptPath, combinedPrompt, { encoding: 'utf8', mode: 0o600 });
    args.push('--add-dir', activeDir);
    args.push(
      `--print=Read and follow the complete instructions, context, and conversation in ${promptPath} and reply directly to the learner.`
    );
  } else {
    if (savedImagePaths.length > 0 && activeDir) {
      args.push('--add-dir', activeDir);
    }
    args.push(`--print=${combinedPrompt}`);
  }

  return { args, stdinText: null };
}

export function parseAntigravityLine(obj: Record<string, unknown>): ParsedSoulLine {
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

export type AntigravityPayload = TutorAskPayload;
