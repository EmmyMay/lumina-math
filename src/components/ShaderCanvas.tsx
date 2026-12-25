import { useEffect, useRef, useState } from 'react';

export type UniformValue =
  | number
  | [number, number]
  | [number, number, number]
  | [number, number, number, number];

export interface ShaderCanvasProps {
  fragmentShader: string;
  uniforms?: Record<string, UniformValue>;
  className?: string;
  ariaLabel: string;
  maxDpr?: number;
  onPointerMoveNormalized?: (x: number, y: number, isDown: boolean) => void;
  onPointerDownNormalized?: (x: number, y: number) => void;
  onPointerUp?: () => void;
  onWheelZoom?: (deltaY: number, normX: number, normY: number) => void;
  overlay?: React.ReactNode;
}

const VERTEX_SHADER_ES300 = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL2 shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

export function ShaderCanvas({
  fragmentShader,
  uniforms = {},
  className = '',
  ariaLabel,
  maxDpr = 2,
  onPointerMoveNormalized,
  onPointerDownNormalized,
  onPointerUp,
  onWheelZoom,
  overlay,
}: ShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uniformsRef = useRef<Record<string, UniformValue>>(uniforms);
  const onWheelZoomRef = useRef(onWheelZoom);
  onWheelZoomRef.current = onWheelZoom;
  const [contextGeneration, setContextGeneration] = useState(0);
  const pointerRef = useRef<{ x: number; y: number; down: boolean; inside: boolean }>({
    x: 0.5,
    y: 0.5,
    down: false,
    inside: false,
  });
  const [error, setError] = useState<string | null>(null);

  uniformsRef.current = uniforms;

  // Non-passive native wheel listener so zoom never scrolls the page or triggers passive-event warnings
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleWheel = (e: WheelEvent) => {
      const cb = onWheelZoomRef.current;
      if (!cb) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const y = Math.min(1, Math.max(0, 1 - (e.clientY - rect.top) / Math.max(1, rect.height)));
      cb(e.deltaY, x, y);
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setError('WebGL2 is unavailable in this browser. Try enabling hardware acceleration.');
      return;
    }

    let program: WebGLProgram | null = null;
    let vs: WebGLShader | null = null;
    let fs: WebGLShader | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let vbo: WebGLBuffer | null = null;
    let rafId = 0;
    let isVisible = true;
    let isPageVisible = !document.hidden;
    let disposed = false;

    try {
      vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_ES300);
      fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
      program = gl.createProgram();
      if (!program) throw new Error('Unable to create WebGL2 program');
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      vs = null;
      gl.deleteShader(fs);
      fs = null;

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(program) || 'Program link failed';
        gl.deleteProgram(program);
        program = null;
        throw new Error(info);
      }

      setError(null);

      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );

      const posLoc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      const uniformLocations = new Map<string, WebGLUniformLocation | null>();
      const getLoc = (name: string) => {
        if (!uniformLocations.has(name)) {
          uniformLocations.set(name, gl.getUniformLocation(program!, name));
        }
        return uniformLocations.get(name) ?? null;
      };

      const resLoc = getLoc('u_resolution');
      const timeLoc = getLoc('u_time');
      const ptrLoc = getLoc('u_pointer');
      const hoverLoc = getLoc('u_hover');

      const startTime = performance.now();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let hoverX = 0;
      let hoverY = 0;

      const applySize = (cssW: number, cssH: number) => {
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const w = Math.max(1, Math.round(cssW * dpr));
        const h = Math.max(1, Math.round(cssH * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
      };

      // Initial size read (once on mount, never inside requestAnimationFrame)
      applySize(canvas.clientWidth || 300, canvas.clientHeight || 180);
      gl.viewport(0, 0, canvas.width, canvas.height);

      const resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        applySize(entry.contentRect.width, entry.contentRect.height);
      });
      resizeObserver.observe(canvas);

      const render = (now: number) => {
        rafId = 0;
        if (disposed || !isVisible || !isPageVisible || gl.isContextLost()) return;

        gl.useProgram(program);
        gl.bindVertexArray(vao);

        const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;
        if (resLoc) gl.uniform2f(resLoc, canvas.width, canvas.height);
        if (timeLoc) gl.uniform1f(timeLoc, elapsed);

        const ptr = pointerRef.current;
        if (ptrLoc) {
          gl.uniform3f(ptrLoc, ptr.x, ptr.y, ptr.down ? 1 : 0);
        }

        const currentUniforms = uniformsRef.current;

        // Smoothly damp GPU u_hover directly without React re-renders unless caller provides explicit u_hover
        if (hoverLoc && currentUniforms.u_hover === undefined) {
          const targetX = ptr.inside ? (ptr.x - 0.5) * 2 : 0;
          const targetY = ptr.inside ? (ptr.y - 0.5) * 2 : 0;
          hoverX += (targetX - hoverX) * 0.14;
          hoverY += (targetY - hoverY) * 0.14;
          gl.uniform2f(hoverLoc, hoverX, hoverY);
        }

        for (const key in currentUniforms) {
          const loc = getLoc(key);
          if (!loc) continue;
          const val = currentUniforms[key];
          if (typeof val === 'number') {
            gl.uniform1f(loc, val);
          } else if (val.length === 2) {
            gl.uniform2f(loc, val[0], val[1]);
          } else if (val.length === 3) {
            gl.uniform3f(loc, val[0], val[1], val[2]);
          } else if (val.length === 4) {
            gl.uniform4f(loc, val[0], val[1], val[2], val[3]);
          }
        }

        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.bindVertexArray(null);
        rafId = requestAnimationFrame(render);
      };

      const startLoop = () => {
        if (!disposed && isVisible && isPageVisible && !rafId) {
          rafId = requestAnimationFrame(render);
        }
      };

      const stopLoop = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisible = entry ? entry.isIntersecting : true;
          if (isVisible) startLoop();
          else stopLoop();
        },
        { rootMargin: '60px' }
      );
      intersectionObserver.observe(canvas);

      const onVisibilityChange = () => {
        isPageVisible = !document.hidden;
        if (isPageVisible) startLoop();
        else stopLoop();
      };
      document.addEventListener('visibilitychange', onVisibilityChange);

      const onContextLost = (e: Event) => {
        e.preventDefault();
        stopLoop();
        setError('WebGL2 GPU context paused — recovering automatically...');
      };
      const onContextRestored = () => {
        setError(null);
        setContextGeneration((g) => g + 1);
      };
      canvas.addEventListener('webglcontextlost', onContextLost);
      canvas.addEventListener('webglcontextrestored', onContextRestored);

      startLoop();

      return () => {
        disposed = true;
        stopLoop();
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (!gl.isContextLost()) {
          if (vbo) gl.deleteBuffer(vbo);
          if (vao) gl.deleteVertexArray(vao);
          if (program) gl.deleteProgram(program);
        }
      };
    } catch (err) {
      if (!gl.isContextLost()) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        if (vbo) gl.deleteBuffer(vbo);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      }
      setError(err instanceof Error ? err.message : 'Shader initialization error');
      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
      };
    }
  }, [fragmentShader, maxDpr, contextGeneration]);

  const toNormalized = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0.5, y: 0.5 };
    const rect = canvas.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  return (
    <div className={`shader-stage ${className}`}>
      <canvas
        ref={canvasRef}
        className="shader-canvas"
        role="img"
        aria-label={ariaLabel}
        onPointerEnter={() => {
          pointerRef.current.inside = true;
        }}
        onPointerLeave={() => {
          pointerRef.current.inside = false;
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const { x, y } = toNormalized(e.clientX, e.clientY);
          pointerRef.current = { x, y, down: true, inside: true };
          onPointerDownNormalized?.(x, y);
          onPointerMoveNormalized?.(x, y, true);
        }}
        onPointerMove={(e) => {
          const { x, y } = toNormalized(e.clientX, e.clientY);
          pointerRef.current.x = x;
          pointerRef.current.y = y;
          pointerRef.current.inside = true;
          onPointerMoveNormalized?.(x, y, pointerRef.current.down);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          pointerRef.current.down = false;
          onPointerUp?.();
        }}
        onPointerCancel={() => {
          pointerRef.current.down = false;
          pointerRef.current.inside = false;
          onPointerUp?.();
        }}
      />
      {overlay}
      {error && (
        <div className="shader-fallback">
          <strong>GPU Shader Preview Notice</strong>
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
