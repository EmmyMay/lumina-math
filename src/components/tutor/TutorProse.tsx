import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { MathFormula, MathText } from '../MathText';

const FencedCodeBlock: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="tutor-code-block"
      style={{
        margin: '6px 0',
        borderRadius: '10px',
        border: '1px solid var(--separator)',
        background: 'var(--bg-surface-secondary)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 10px',
          borderBottom: '1px solid var(--separator)',
          fontSize: '11px',
          color: 'var(--text-tertiary)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <span>{lang || 'code'}</span>
        <button
          type="button"
          className="tutor-copy-btn"
          onClick={handleCopy}
          title="Copy code"
          style={{ height: '20px', padding: '0 7px', fontSize: '10.5px' }}
        >
          {copied ? (
            <>
              <Check size={11} strokeWidth={2} color="var(--accent-green)" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy size={11} strokeWidth={1.75} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        style={{
          margin: 0,
          padding: '10px 12px',
          overflowX: 'auto',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          lineHeight: 1.55,
          color: 'var(--text-primary)',
        }}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
};

/**
 * Currency-safe and multiplication-safe inline prose renderer.
 * - Inline `$math$` requires non-space after opening `$`, non-space before closing `$`,
 *   and closing `$` not immediately followed by a digit (so `$5 and $3` stays plain text!).
 * - `*italic*` requires non-space immediately inside asterisks (so `2 * 3 * 4` stays plain text!).
 */
function renderInlineSafe(text: string): React.ReactNode {
  const tokenRegex =
    /(?<!\\)\$(?!\s)((?:\\\$|[^$\n])+?)(?<!\s)(?<!\\)\$(?![0-9])|`([^`\n]+?)`|\*\*([^*\n]+?)\*\*|\*(?!\s)([^*\n]+?)(?<!\s)\*/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      const plain = text.slice(lastIndex, match.index).replace(/\\\$/g, '$');
      nodes.push(<React.Fragment key={key++}>{plain}</React.Fragment>);
    }

    if (match[1] !== undefined) {
      nodes.push(<MathFormula key={key++} latex={match[1]} />);
    } else if (match[2] !== undefined) {
      nodes.push(
        <code key={key++} className="tutor-inline-code">
          {match[2]}
        </code>
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <strong key={key++} className="tutor-strong">
          {renderInlineSafe(match[3])}
        </strong>
      );
    } else if (match[4] !== undefined) {
      nodes.push(<em key={key++}>{renderInlineSafe(match[4])}</em>);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    const tail = text.slice(lastIndex).replace(/\\\$/g, '$');
    nodes.push(<React.Fragment key={key++}>{tail}</React.Fragment>);
  }

  return nodes.length > 0 ? nodes : <MathText text={text} />;
}

function renderProseBlock(prose: string, keyPrefix: string): React.ReactNode {
  const parts = prose.split(/(\$\$[\s\S]*?\$\$)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      return (
        <div key={`${keyPrefix}-dm-${idx}`} className="tutor-display-math">
          <MathFormula latex={part.slice(2, -2).trim()} display />
        </div>
      );
    }

    const lines = part.split('\n');
    return (
      <div key={`${keyPrefix}-tb-${idx}`} className="tutor-text-block">
        {lines.map((line, li) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={li} className="tutor-para-gap" />;

          const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
          if (headingMatch) {
            return (
              <h4 key={li} className="tutor-heading">
                {renderInlineSafe(headingMatch[2])}
              </h4>
            );
          }

          if (trimmed.startsWith('> ')) {
            return (
              <blockquote key={li} className="tutor-blockquote">
                {renderInlineSafe(trimmed.slice(2))}
              </blockquote>
            );
          }

          const numMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
          if (numMatch) {
            return (
              <p key={li} className="tutor-numbered-line">
                <span className="tutor-num-badge">{numMatch[1]}</span>
                <span>{renderInlineSafe(numMatch[2])}</span>
              </p>
            );
          }

          const isBullet = /^[-*•]\s+/.test(trimmed);
          if (isBullet) {
            return (
              <p key={li} className="tutor-bullet-line">
                <span className="tutor-bullet-dot" aria-hidden="true" />
                <span>{renderInlineSafe(trimmed.replace(/^[-*•]\s+/, ''))}</span>
              </p>
            );
          }

          return (
            <p key={li} className="tutor-line">
              {renderInlineSafe(trimmed)}
            </p>
          );
        })}
      </div>
    );
  });
}

export const TutorProse: React.FC<{ content: string }> = React.memo(({ content }) => {
  // Split fenced code blocks first so math/markdown regexes never touch code contents
  const fenceRegex = /```([a-zA-Z0-9_+-]*)[ \t]*\r?\n([\s\S]*?)```/g;
  const blocks: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let blockIdx = 0;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      const before = content.slice(lastIdx, match.index);
      if (before.trim()) {
        blocks.push(
          <React.Fragment key={`p-${blockIdx++}`}>
            {renderProseBlock(before, `b${blockIdx}`)}
          </React.Fragment>
        );
      }
    }
    blocks.push(
      <FencedCodeBlock
        key={`c-${blockIdx++}`}
        lang={match[1].trim()}
        code={match[2].replace(/\n$/, '')}
      />
    );
    lastIdx = match.index + match[0].length;
  }

  if (lastIdx < content.length) {
    const rest = content.slice(lastIdx);
    if (rest.trim()) {
      blocks.push(
        <React.Fragment key={`p-${blockIdx++}`}>
          {renderProseBlock(rest, `b${blockIdx}`)}
        </React.Fragment>
      );
    }
  }

  return <div>{blocks}</div>;
});
