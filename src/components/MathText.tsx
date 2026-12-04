import { useMemo } from 'react';
import katex from 'katex';

interface MathFormulaProps {
  latex: string;
  display?: boolean;
  className?: string;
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
      return latex;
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

/**
 * Renders prose containing inline `$...$` or display `$$...$$` LaTeX cleanly via KaTeX.
 */
export function MathText({ text, className }: MathTextProps) {
  const parts = useMemo(() => {
    const tokens: { type: 'text' | 'inline' | 'display'; value: string }[] = [];
    const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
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
      {parts.map((part, idx) =>
        part.type === 'text' ? (
          <span key={idx}>{part.value}</span>
        ) : (
          <MathFormula
            key={idx}
            latex={part.value}
            display={part.type === 'display'}
          />
        )
      )}
    </span>
  );
}
