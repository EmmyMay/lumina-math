import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import {
  cancelTutorRequest,
  detectSouls,
  runTutorWithSoul,
  type TutorAskPayload,
} from './electron/souls';

const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10MB (supports pasted math problem screenshots)
const LOOPBACK_ADDRS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function isLocalAuthorizedRequest(req: IncomingMessage): boolean {
  const remote = req.socket.remoteAddress ?? '';
  if (!LOOPBACK_ADDRS.has(remote)) return false;
  const origin = req.headers.origin;
  if (origin) {
    try {
      const u = new URL(origin);
      if (u.hostname !== 'localhost' && u.hostname !== '127.0.0.1' && u.hostname !== '[::1]') {
        return false;
      }
    } catch {
      return false;
    }
  }
  return true;
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text || '{}'));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function rejectForbidden(res: ServerResponse): void {
  res.statusCode = 403;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ error: 'Localhost origin required' }));
}

/**
 * Mirrors the Electron IPC multi-soul tutor runner over Vite dev HTTP/SSE so
 * the on-screen AI Tutor works seamlessly in BOTH the Electron desktop app
 * and `http://localhost:5173` during development.
 */
export function tutorDevBridgePlugin(): Plugin {
  return {
    name: 'lumina-tutor-dev-bridge',
    configureServer(server) {
      server.middlewares.use('/api/tutor/souls', (req, res, next) => {
        if (req.method !== 'GET') return next();
        if (!isLocalAuthorizedRequest(req)) return rejectForbidden(res);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ souls: detectSouls() }));
      });

      server.middlewares.use('/api/tutor/cancel', (req, res, next) => {
        if (req.method !== 'POST') return next();
        if (!isLocalAuthorizedRequest(req)) return rejectForbidden(res);
        readJsonBody(req)
          .then((body) => {
            const { requestId } = (body ?? {}) as { requestId?: string };
            const cancelled =
              typeof requestId === 'string' && requestId ? cancelTutorRequest(requestId) : false;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ cancelled }));
          })
          .catch((err) => {
            res.statusCode = err?.message === 'Payload too large' ? 413 : 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err?.message || 'Invalid JSON' }));
          });
      });

      server.middlewares.use('/api/tutor/ask', (req, res, next) => {
        if (req.method !== 'POST') return next();
        if (!isLocalAuthorizedRequest(req)) return rejectForbidden(res);
        const ct = String(req.headers['content-type'] ?? '');
        if (!ct.toLowerCase().includes('application/json')) {
          res.statusCode = 415;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Content-Type must be application/json' }));
          return;
        }

        readJsonBody(req)
          .then((raw) => {
            const p = raw as Partial<TutorAskPayload> | null;
            if (
              !p ||
              typeof p !== 'object' ||
              typeof p.requestId !== 'string' ||
              !p.requestId ||
              typeof p.soul !== 'string' ||
              typeof p.systemPrompt !== 'string' ||
              typeof p.screenContext !== 'string' ||
              !Array.isArray(p.messages)
            ) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Malformed tutor request payload' }));
              return;
            }
            const payload = p as TutorAskPayload;

            res.writeHead(200, {
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
              Connection: 'keep-alive',
            });

            const writeEvent = (ev: unknown) => {
              if (!res.writableEnded) {
                res.write(`data: ${JSON.stringify(ev)}\n\n`);
              }
            };

            res.on('close', () => {
              if (!res.writableEnded) {
                cancelTutorRequest(payload.requestId);
              }
            });

            runTutorWithSoul(payload, (ev) => {
              writeEvent(ev);
              if (ev.type === 'done' || ev.type === 'error') {
                if (!res.writableEnded) res.end();
              }
            });
          })
          .catch((err) => {
            res.statusCode = err?.message === 'Payload too large' ? 413 : 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err?.message || 'Invalid JSON payload' }));
          });
      });
    },
  };
}
