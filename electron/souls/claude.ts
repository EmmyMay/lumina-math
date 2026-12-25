import type { TutorAskPayload } from '../../shared/ipcTypes';
import type { ParsedSoulLine, SoulInvocation } from './antigravity';

export function buildClaudeInvocation(
  payload: TutorAskPayload,
  combinedPromptNoSystem: string,
  attachDir: string | null,
  savedImagePaths: string[]
): SoulInvocation {
  const args = [
    '-p',
    '--output-format',
    'stream-json',
    '--verbose',
    '--include-partial-messages',
    '--permission-mode',
    'dontAsk',
    ...(savedImagePaths.length > 0 && attachDir
      ? ['--tools', 'Read', '--allowedTools', 'Read', '--add-dir', attachDir]
      : ['--tools', '']),
    '--strict-mcp-config',
    '--mcp-config',
    '{"mcpServers":{}}',
    '--system-prompt',
    payload.systemPrompt,
  ];

  return { args, stdinText: combinedPromptNoSystem };
}

export function parseClaudeLine(obj: Record<string, unknown>): ParsedSoulLine {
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
