import type { ParsedSoulLine, SoulInvocation } from './antigravity';

export function buildCodexInvocation(
  combinedPrompt: string,
  savedImagePaths: string[]
): SoulInvocation {
  const args = [
    'exec',
    '--json',
    '--sandbox',
    'read-only',
    '--skip-git-repo-check',
    ...savedImagePaths.flatMap((imgPath) => ['-i', imgPath]),
    '-',
  ];

  return { args, stdinText: combinedPrompt };
}

export function parseCodexLine(obj: Record<string, unknown>): ParsedSoulLine {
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
