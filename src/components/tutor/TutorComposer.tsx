import React, { useCallback, useRef, useState } from 'react';
import {
  ArrowUp,
  Camera,
  Crosshair,
  Image as ImageIcon,
  Presentation,
  Sigma,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type { TutorImageAttachment } from '../../utils/tutorClient';
import type { PinnedContext } from '../../utils/tutorProtocol';

const MATH_SYMBOLS = ['√', 'π', 'θ', '∫', '∑', '≤', '≥', '≠', '^2', '/'] as const;

export async function readImageFileAsAttachment(file: File): Promise<TutorImageAttachment | null> {
  if (!file.type.startsWith('image/')) return null;
  const rawDataUrl = await new Promise<string | null>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
  if (!rawDataUrl) return null;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = rawDataUrl;
    });
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    if (scale < 1 || file.size > 1_200_000) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outMime =
          file.type === 'image/png' && file.size < 1_800_000 ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(outMime, 0.88);
        return {
          name: file.name || `screenshot.${outMime === 'image/png' ? 'png' : 'jpg'}`,
          mimeType: outMime,
          dataUrl: compressed,
        };
      }
    }
  } catch {
    // fall back to original dataUrl
  }

  return {
    name: file.name || 'screenshot.png',
    mimeType: file.type,
    dataUrl: rawDataUrl,
  };
}

/**
 * Serializes an SVG element with its live computed CSS properties into a PNG data URL.
 */
async function captureSvgElementToPng(svg: SVGSVGElement): Promise<string | null> {
  const rect = svg.getBoundingClientRect();
  const w = Math.max(240, Math.round(rect.width));
  const h = Math.max(160, Math.round(rect.height));

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));

  // Inline computed fills, strokes, and typography so CSS variables survive SVG-to-Image serialization
  const origNodes = svg.querySelectorAll('*');
  const cloneNodes = clone.querySelectorAll('*');
  const styleProps = [
    'fill',
    'stroke',
    'stroke-width',
    'stroke-dasharray',
    'opacity',
    'font-family',
    'font-size',
    'font-weight',
    'text-anchor',
    'dominant-baseline',
  ] as const;

  for (let i = 0; i < origNodes.length && i < cloneNodes.length; i++) {
    const cs = window.getComputedStyle(origNodes[i]);
    const target = cloneNodes[i] as SVGElement;
    for (const prop of styleProps) {
      const val = cs.getPropertyValue(prop);
      if (val) target.style.setProperty(prop, val);
    }
  }

  const svgBg = window.getComputedStyle(svg).backgroundColor || '#0b0d13';
  const serialized = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = svgBg && svgBg !== 'rgba(0, 0, 0, 0)' ? svgBg : '#0b0d13';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Captures the active visible WebGL2/Three.js or 2D Lab `<canvas>` (or practice/lesson `<svg>`)
 * from the main workspace stage directly as a PNG attachment.
 */
async function captureActiveStageImage(): Promise<TutorImageAttachment | null> {
  const mainRoot = document.querySelector('main') || document.body;

  // 1. Find the largest visible <canvas> outside the tutor pane
  const canvases = Array.from(mainRoot.querySelectorAll('canvas')).filter((c) => {
    if (c.closest('.tutor-pane')) return false;
    const r = c.getBoundingClientRect();
    return r.width >= 100 && r.height >= 80 && c.width > 0 && c.height > 0;
  });

  canvases.sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return rb.width * rb.height - ra.width * ra.height;
  });

  for (const targetCanvas of canvases) {
    // Capture on next animation frame so WebGL2/Three.js framebuffers are freshly rendered
    const dataUrl = await new Promise<string | null>((resolve) => {
      window.requestAnimationFrame(() => {
        try {
          const out = document.createElement('canvas');
          const maxDim = 1400;
          const scale = Math.min(1, maxDim / Math.max(targetCanvas.width, targetCanvas.height, 1));
          out.width = Math.max(1, Math.round(targetCanvas.width * scale));
          out.height = Math.max(1, Math.round(targetCanvas.height * scale));
          const ctx = out.getContext('2d');
          if (!ctx) {
            resolve(targetCanvas.toDataURL('image/png'));
            return;
          }
          ctx.drawImage(targetCanvas, 0, 0, out.width, out.height);
          // Quick check: ensure the captured framebuffer isn't completely transparent
          const sample = ctx.getImageData(
            Math.floor(out.width / 2),
            Math.floor(out.height / 2),
            1,
            1
          ).data;
          const corner = ctx.getImageData(4, 4, 1, 1).data;
          if (sample[3] === 0 && corner[3] === 0) {
            resolve(null);
            return;
          }
          resolve(out.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      });
    });

    if (dataUrl) {
      return {
        name: 'stage-capture.png',
        mimeType: 'image/png',
        dataUrl,
      };
    }
  }

  // 2. Fallback: capture largest visible practice/lesson diagram <svg> outside the tutor pane
  const svgs = Array.from(mainRoot.querySelectorAll('svg')).filter((s) => {
    if (s.closest('.tutor-pane') || s.closest('button') || s.closest('nav')) return false;
    const r = s.getBoundingClientRect();
    return r.width >= 140 && r.height >= 90;
  });

  svgs.sort((a, b) => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    return rb.width * rb.height - ra.width * ra.height;
  });

  if (svgs.length > 0) {
    const dataUrl = await captureSvgElementToPng(svgs[0]);
    if (dataUrl) {
      return {
        name: 'diagram-capture.png',
        mimeType: 'image/png',
        dataUrl,
      };
    }
  }

  return null;
}

export interface TutorComposerProps {
  draft: string;
  setDraft: React.Dispatch<React.SetStateAction<string>>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  streaming: boolean;
  pinned: PinnedContext | null;
  onClearPinned: () => void;
  pendingImages: TutorImageAttachment[];
  onRemoveImage: (index: number) => void;
  onAttachFiles: (files: FileList | File[]) => void;
  onAddAttachment: (img: TutorImageAttachment) => void;
  pointMode: boolean;
  onTogglePointMode: () => void;
  splitBoardOpen: boolean;
  onToggleSplitBoard: () => void;
  onSend: (text: string, displayLabel?: string) => void;
  onStop: () => void;
}

export const TutorComposer: React.FC<TutorComposerProps> = ({
  draft,
  setDraft,
  inputRef,
  streaming,
  pinned,
  onClearPinned,
  pendingImages,
  onRemoveImage,
  onAttachFiles,
  onAddAttachment,
  pointMode,
  onTogglePointMode,
  splitBoardOpen,
  onToggleSplitBoard,
  onSend,
  onStop,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [mathBarOpen, setMathBarOpen] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [captureNotice, setCaptureNotice] = useState<string | null>(null);

  const insertSymbolAtCursor = useCallback(
    (sym: string) => {
      const el = inputRef.current;
      if (!el) {
        setDraft((prev) => prev + sym);
        return;
      }
      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? draft.length;
      const next = draft.slice(0, start) + sym + draft.slice(end);
      setDraft(next);
      window.requestAnimationFrame(() => {
        el.focus();
        const cursor = start + sym.length;
        el.setSelectionRange(cursor, cursor);
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
      });
    },
    [draft, inputRef, setDraft]
  );

  const handleCaptureStage = useCallback(async () => {
    if (capturing || streaming) return;
    setCapturing(true);
    setCaptureNotice(null);
    try {
      const captured = await captureActiveStageImage();
      if (captured) {
        onAddAttachment(captured);
        inputRef.current?.focus();
      } else {
        setCaptureNotice('No active 3D lab or diagram found on stage');
        window.setTimeout(() => setCaptureNotice(null), 2200);
      }
    } finally {
      setCapturing(false);
    }
  }, [capturing, inputRef, onAddAttachment, streaming]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSend(draft);
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  };

  return (
    <>
      {/* Pinned Screen Target Chip */}
      {pinned && (
        <div className="tutor-pinned-bar">
          <div className="tutor-pinned-info">
            <Crosshair size={13} strokeWidth={1.75} />
            <div style={{ minWidth: 0 }}>
              <span className="tutor-pinned-label">{pinned.label}</span>
              <span className="tutor-pinned-excerpt">{pinned.excerpt}</span>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClearPinned}
            aria-label="Remove pinned context"
            title="Remove pinned target"
          >
            <X size={13} strokeWidth={2} />
          </button>
        </div>
      )}

      {/* Pending Screenshot / Stage Capture Attachments Preview Strip */}
      {pendingImages.length > 0 && (
        <div className="tutor-attach-strip" aria-label="Attached problem screenshots">
          {pendingImages.map((img, idx) => (
            <div key={`${img.name}-${idx}`} className="tutor-attach-chip">
              <img src={img.dataUrl} alt={img.name} className="tutor-attach-thumb" />
              <button
                type="button"
                className="tutor-attach-remove"
                aria-label={`Remove ${img.name}`}
                onClick={() => onRemoveImage(idx)}
              >
                <X size={10} strokeWidth={2} />
              </button>
            </div>
          ))}
          <span className="tutor-attach-hint">Ready to transcribe &amp; solve</span>
        </div>
      )}

      {captureNotice && (
        <div
          role="status"
          style={{
            padding: '4px 12px',
            fontSize: '11.5px',
            color: 'var(--accent-orange)',
          }}
        >
          {captureNotice}
        </div>
      )}

      {/* Compact Single-Line Auto-Growing Composer Dock */}
      <div className="tutor-composer-dock">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) {
              onAttachFiles(e.target.files);
            }
            e.target.value = '';
          }}
        />
        <form className="tutor-composer-box" onSubmit={handleSubmit}>
          {/* Collapsible Math Symbol Bar */}
          {mathBarOpen && (
            <div
              role="toolbar"
              aria-label="Insert math symbol"
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '4px',
                padding: '6px 8px 4px',
                borderBottom: '1px solid var(--separator)',
              }}
            >
              {MATH_SYMBOLS.map((sym) => (
                <button
                  key={sym}
                  type="button"
                  disabled={streaming}
                  onClick={() => insertSymbolAtCursor(sym)}
                  title={`Insert ${sym}`}
                  style={{
                    minWidth: '28px',
                    height: '24px',
                    padding: '0 7px',
                    borderRadius: '6px',
                    border: '1px solid var(--separator)',
                    background: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {sym}
                </button>
              ))}
            </div>
          )}

          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            disabled={streaming}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
            }}
            onPaste={(e) => {
              const items = Array.from(e.clipboardData?.items ?? []);
              const imgFiles = items
                .filter((it) => it.kind === 'file' && it.type.startsWith('image/'))
                .map((it) => it.getAsFile())
                .filter((f): f is File => f !== null);
              if (imgFiles.length > 0) {
                e.preventDefault();
                onAttachFiles(imgFiles);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend(draft);
                if (inputRef.current) {
                  inputRef.current.style.height = 'auto';
                }
              }
            }}
            placeholder={
              pendingImages.length > 0
                ? 'Add a question about this image, or press Enter to solve...'
                : pinned
                  ? `Ask about this ${pinned.label.toLowerCase()}...`
                  : 'Ask anything, paste a screenshot (⌘V), or say "take me to..."'
            }
            aria-label="Ask Lumina Agent"
            className="tutor-input"
          />

          <div className="tutor-composer-bar">
            <div className="tutor-composer-tools">
              <button
                type="button"
                className={`tutor-mini-tool ${pendingImages.length > 0 ? 'active' : ''}`}
                disabled={streaming}
                onClick={() => fileInputRef.current?.click()}
                title="Attach or paste (⌘V) a math problem screenshot"
              >
                <ImageIcon size={13} strokeWidth={1.7} />
                <span>Image</span>
              </button>
              <button
                type="button"
                className="tutor-mini-tool"
                disabled={streaming || capturing}
                onClick={() => void handleCaptureStage()}
                title="Capture the active 3D lab or practice diagram directly into this message"
              >
                <Camera size={13} strokeWidth={1.7} />
                <span>{capturing ? 'Capturing...' : 'Stage'}</span>
              </button>
              <button
                type="button"
                className={`tutor-mini-tool ${mathBarOpen ? 'active' : ''}`}
                disabled={streaming}
                onClick={() => setMathBarOpen((v) => !v)}
                title="Toggle math symbol toolbar"
              >
                <Sigma size={13} strokeWidth={1.75} />
                <span>Math</span>
              </button>
              <button
                type="button"
                className={`tutor-mini-tool ${pointMode ? 'active' : ''}`}
                onClick={onTogglePointMode}
                title="Point at an element on screen"
              >
                <Crosshair size={13} strokeWidth={1.75} />
                <span>Point</span>
              </button>
              <button
                type="button"
                className={`tutor-mini-tool ${splitBoardOpen ? 'active' : ''}`}
                onClick={onToggleSplitBoard}
                title="Open side-by-side math whiteboard"
              >
                <Presentation size={13} strokeWidth={1.7} />
                <span>Board</span>
              </button>
              <button
                type="button"
                className="tutor-mini-tool"
                disabled={streaming}
                onClick={() =>
                  onSend(
                    'Draw a clean, uncluttered step-by-step visual illustration on the whiteboard canvas (<<<CANVAS>>>) for what I am looking at, followed by a clear explanation.',
                    'Illustrate this on the whiteboard'
                  )
                }
                title="Ask agent to draw an illustration right now"
              >
                <Sparkles size={13} strokeWidth={1.75} />
                <span>Illustrate</span>
              </button>
            </div>

            {streaming ? (
              <button
                type="button"
                className="tutor-send-btn tutor-send-btn--stop"
                onClick={onStop}
                aria-label="Stop response"
                title="Stop response"
              >
                <Square size={12} strokeWidth={2} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                className="tutor-send-btn"
                disabled={!draft.trim() && pendingImages.length === 0}
                aria-label="Send message"
                title="Send (Enter)"
              >
                <ArrowUp size={15} strokeWidth={2} />
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  );
};
