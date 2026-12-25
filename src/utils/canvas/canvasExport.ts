import type { AgentCanvasSpec, UserStroke } from '../tutor/types';
import { drawScene, getCanvasPalette } from './canvasPrimitives';

export interface CanvasExportOptions {
  spec: AgentCanvasSpec | null;
  activeStep: number;
  strokes: UserStroke[];
  paramValues?: Record<string, number>;
  isLight: boolean;
  /** Logical stage CSS width/height used as aspect basis */
  stageWidth?: number;
  stageHeight?: number;
  /** Pixel scale factor (default 2 for crisp Retina export) */
  scale?: number;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${cur} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i + 1);
        if (rest.length > 0) cur = `${cur} ${rest.join(' ')}`;
        break;
      }
    }
  }
  lines.push(cur);
  return lines.slice(0, maxLines);
}

/**
 * Renders a crisp high-resolution composite PNG canvas containing:
 *  - Title & subtitle header
 *  - Full math scene at current step with live parameter slider values
 *  - Student freehand sketch strokes
 *  - Active step caption & slider readout footer
 */
export function renderCompositeCanvas(options: CanvasExportOptions): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const {
    spec,
    activeStep,
    strokes,
    paramValues,
    isLight,
    stageWidth = 640,
    stageHeight = 400,
    scale = 2,
  } = options;

  const palette = getCanvasPalette(isLight);
  const logicalW = Math.max(520, Math.round(stageWidth));
  const aspect = Math.max(0.48, Math.min(0.85, stageHeight / Math.max(1, stageWidth)));
  const plotLogicalH = Math.max(280, Math.round(logicalW * aspect));

  const title = spec?.title || 'Math Whiteboard';
  const subtitle = spec?.subtitle || '';
  const totalSteps = spec?.steps.length ?? 0;
  const clampedStep = totalSteps > 0 ? Math.min(Math.max(0, activeStep), totalSteps - 1) : 0;
  const caption = totalSteps > 0 ? spec?.steps[clampedStep]?.caption || '' : '';

  const paramReadout =
    spec?.params && spec.params.length > 0 && paramValues
      ? spec.params
          .map((p) => {
            const v = paramValues[p.name] ?? p.default;
            return `${p.label || p.name} = ${Number(v.toFixed(2))}`;
          })
          .join('  ·  ')
      : '';

  // Measure wrapped caption lines first
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return null;
  mctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  const captionLines = caption ? wrapLines(mctx, caption, logicalW - 36, 3) : [];

  const headerH = subtitle ? 56 : 40;
  const hasFooter = captionLines.length > 0 || Boolean(paramReadout);
  const footerH = hasFooter
    ? 14 + captionLines.length * 17 + (paramReadout ? 20 : 0) + 10
    : 0;
  const totalLogicalH = headerH + plotLogicalH + footerH;

  const out = document.createElement('canvas');
  out.width = Math.round(logicalW * scale);
  out.height = Math.round(totalLogicalH * scale);
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // Outer card background
  ctx.fillStyle = palette.headerBg;
  ctx.fillRect(0, 0, logicalW, totalLogicalH);

  // Header band
  ctx.fillStyle = palette.text;
  ctx.font = '600 14.5px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title, 18, 12);

  if (totalSteps > 1) {
    ctx.fillStyle = palette.mutedText;
    ctx.font = '600 11px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Step ${clampedStep + 1}/${totalSteps}`, logicalW - 18, 15);
  }

  if (subtitle) {
    ctx.fillStyle = palette.mutedText;
    ctx.font = '400 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(subtitle, 18, 33);
  }

  // Header divider
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, headerH - 0.5);
  ctx.lineTo(logicalW, headerH - 0.5);
  ctx.stroke();

  // Main scene (translated down by headerH)
  ctx.save();
  ctx.translate(0, headerH);
  ctx.beginPath();
  ctx.rect(0, 0, logicalW, plotLogicalH);
  ctx.clip();
  drawScene(ctx, {
    spec,
    width: logicalW,
    height: plotLogicalH,
    activeStep: clampedStep,
    stepProgress: 1,
    nowMs: 0,
    strokes,
    hoverCoord: null,
    paramValues,
    isLight,
  });
  ctx.restore();

  // Footer band (step caption + active params)
  if (hasFooter) {
    const fy = headerH + plotLogicalH;
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(0, fy, logicalW, footerH);

    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, fy + 0.5);
    ctx.lineTo(logicalW, fy + 0.5);
    ctx.stroke();

    let curY = fy + 12;
    if (paramReadout) {
      ctx.fillStyle = '#0a84ff';
      ctx.font = '600 11px "SF Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(paramReadout, 18, curY);
      curY += 20;
    }

    if (captionLines.length > 0) {
      ctx.fillStyle = palette.text;
      ctx.font = '500 12.5px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      for (const line of captionLines) {
        ctx.fillText(line, 18, curY);
        curY += 17;
      }
    }
  }

  return out;
}

/**
 * Captures a composite PNG data URL of the whiteboard (including title, caption, live params, and student ink strokes)
 * for sketch-to-agent multimodal grounding.
 */
export function captureCanvasDataUrl(options: CanvasExportOptions): string | null {
  const composite = renderCompositeCanvas({
    ...options,
    scale: options.scale ?? 1.5,
  });
  if (!composite) return null;
  try {
    return composite.toDataURL('image/png');
  } catch {
    return null;
  }
}

/**
 * Exports a high-res composite PNG including title, subtitle, step caption, and student sketch strokes.
 * Uses `window.luminaDesktop?.saveFile` when available on Electron, falling back cleanly to `<a download>`.
 */
export async function exportCanvasPng(options: CanvasExportOptions): Promise<void> {
  const dataUrl = captureCanvasDataUrl({ ...options, scale: 2 });
  if (!dataUrl) return;

  const slug = (options.spec?.title || 'lumina-whiteboard')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const filename = `${slug || 'lumina-whiteboard'}.png`;

  if (typeof window.luminaDesktop?.saveFile === 'function') {
    try {
      const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
      await window.luminaDesktop.saveFile({
        defaultPath: filename,
        title: 'Save Whiteboard PNG',
        filters: [{ name: 'PNG Image', extensions: ['png'] }],
        content: base64,
        encoding: 'base64',
      });
      return;
    } catch {
      // fall through to browser/Electron download anchor
    }
  }

  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
