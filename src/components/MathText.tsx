import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  display?: boolean;
  className?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function MathFormula({ latex, display = false, className }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: display,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return escapeHtml(latex);
    }
  }, [latex, display]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface MathTextProps {
  text: string;
  className?: string;
}

type Token =
  | { type: 'text'; value: string }
  | { type: 'inline'; value: string }
  | { type: 'display'; value: string }
  | { type: 'code'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string };

/**
 * Renders prose containing inline `$...$`, display `$$...$$`, `**bold**`, `*italic*`, and `` `code` `` cleanly.
 */
export function MathText({ text, className }: MathTextProps) {
  const parts = useMemo(() => {
    const tokens: Token[] = [];
    // Respect escaped \$ and disallow whitespace immediately inside *italic* (preserves "2 * 3 * 4")
    const regex = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$\n])+?)(?<!\\)\$|`([^`\n]+?)`|\*\*([^*\n]+?)\*\*|\*(?!\s)([^*\n]+?)(?<!\s)\*/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      if (match[1] !== undefined) {
        tokens.push({ type: 'display', value: match[1] });
      } else if (match[2] !== undefined) {
        tokens.push({ type: 'inline', value: match[2] });
      } else if (match[3] !== undefined) {
        tokens.push({ type: 'code', value: match[3] });
      } else if (match[4] !== undefined) {
        tokens.push({ type: 'bold', value: match[4] });
      } else if (match[5] !== undefined) {
        tokens.push({ type: 'italic', value: match[5] });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      tokens.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return tokens;
  }, [text]);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.type === 'text') return <span key={idx}>{part.value}</span>;
        if (part.type === 'code') {
          return (
            <code
              key={idx}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.9em',
                padding: '1px 5px',
                borderRadius: '5px',
                background: 'var(--bg-fill-tertiary)',
              }}
            >
              {part.value}
            </code>
          );
        }
        if (part.type === 'bold') {
          return (
            <strong key={idx} style={{ fontWeight: 600 }}>
              <MathText text={part.value} />
            </strong>
          );
        }
        if (part.type === 'italic') {
          return (
            <em key={idx}>
              <MathText text={part.value} />
            </em>
          );
        }
        return (
          <MathFormula
            key={idx}
            latex={part.value}
            display={part.type === 'display'}
          />
        );
      })}
    </span>
  );
}
