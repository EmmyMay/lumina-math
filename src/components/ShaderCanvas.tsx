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
  onPointerMoveNormalized,
  onPointerDownNormalized,
  onPointerUp,
  onWheelZoom,
  overlay,
}: ShaderCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uniformsRef = useRef<Record<string, UniformValue>>(uniforms);
  const pointerRef = useRef<{ x: number; y: number; down: boolean }>({
    x: 0.5,
    y: 0.5,
    down: false,
  });
  const [error, setError] = useState<string | null>(null);

  uniformsRef.current = uniforms;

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
    let vao: WebGLVertexArrayObject | null = null;
    let vbo: WebGLBuffer | null = null;
    let rafId = 0;

    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_ES300);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
      program = gl.createProgram();
      if (!program) throw new Error('Unable to create WebGL2 program');
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const info = gl.getProgramInfoLog(program) || 'Program link failed';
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

      const startTime = performance.now();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      };

      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      resize();

      const render = (now: number) => {
        resize();
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(program);
        gl.bindVertexArray(vao);

        const elapsed = reducedMotion ? 0 : (now - startTime) * 0.001;
        const resLoc = getLoc('u_resolution');
        if (resLoc) gl.uniform2f(resLoc, canvas.width, canvas.height);

        const timeLoc = getLoc('u_time');
        if (timeLoc) gl.uniform1f(timeLoc, elapsed);

        const ptrLoc = getLoc('u_pointer');
        if (ptrLoc) {
          gl.uniform3f(
            ptrLoc,
            pointerRef.current.x,
            pointerRef.current.y,
            pointerRef.current.down ? 1 : 0
          );
        }

        const currentUniforms = uniformsRef.current;
        for (const [key, val] of Object.entries(currentUniforms)) {
          const loc = getLoc(key);
          if (!loc) continue;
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

      rafId = requestAnimationFrame(render);

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        if (vbo) gl.deleteBuffer(vbo);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Shader initialization error');
      return () => {
        cancelAnimationFrame(rafId);
      };
    }
  }, [fragmentShader]);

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
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const { x, y } = toNormalized(e.clientX, e.clientY);
          pointerRef.current = { x, y, down: true };
          onPointerDownNormalized?.(x, y);
          onPointerMoveNormalized?.(x, y, true);
        }}
        onPointerMove={(e) => {
          const { x, y } = toNormalized(e.clientX, e.clientY);
          pointerRef.current.x = x;
          pointerRef.current.y = y;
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
          onPointerUp?.();
        }}
        onWheel={(e) => {
          if (!onWheelZoom) return;
          e.preventDefault();
          const { x, y } = toNormalized(e.clientX, e.clientY);
          onWheelZoom(e.deltaY, x, y);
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
