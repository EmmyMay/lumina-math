import type { Plugin } from 'vite';
import {
  cancelTutorRequest,
  detectSouls,
  runTutorWithSoul,
  type TutorAskPayload,
} from './electron/souls';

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
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ souls: detectSouls() }));
      });

      server.middlewares.use('/api/tutor/cancel', (req, res, next) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const { requestId } = JSON.parse(body || '{}') as { requestId?: string };
            const cancelled = requestId ? cancelTutorRequest(requestId) : false;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ cancelled }));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid JSON' }));
          }
        });
      });

      server.middlewares.use('/api/tutor/ask', (req, res, next) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          let payload: TutorAskPayload;
          try {
            payload = JSON.parse(body) as TutorAskPayload;
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
            return;
          }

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
        });
      });
    },
  };
}
