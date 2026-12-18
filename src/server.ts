import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { LEMO_STYLES, getStyleGuide } from './styles.js';
import { previewScene, renderVideo, closeBrowser } from './renderer.js';

const PORT = parseInt(process.env.EXPLAINER_PORT || '8792', 10);
const BIND = process.env.EXPLAINER_BIND || '0.0.0.0';
const OUTPUT_DIR = process.env.EXPLAINER_OUTPUT || '/data/out';
const STYLES_CACHE_DIR = process.env.EXPLAINER_STYLES_CACHE || '/data/styles-cache';
const API_TOKEN = (process.env.EXPLAINER_API_TOKEN || '').trim();

const app = express();
app.use(express.json({ limit: '50mb' }));

// Optional Bearer token auth when EXPLAINER_API_TOKEN is set
function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!API_TOKEN) return next();
  if (req.path === '/' || req.path === '/api/health') return next();
  const auth = req.headers.authorization || '';
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  if (auth === `Bearer ${API_TOKEN}` || queryToken === API_TOKEN) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized: missing or invalid Bearer token' });
}

app.use(authMiddleware);

function getBaseUrl(req: Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: 'explainer-engine',
    version: '0.1.0',
    styles_count: LEMO_STYLES.length,
    mcp_endpoint: '/mcp',
  });
});

// List all 99 Lemo-Opuscar styles
app.get('/api/styles', (req: Request, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.toLowerCase() : '';

  const filtered = LEMO_STYLES.filter((s) => {
    if (category && !s.category.toLowerCase().includes(category)) return false;
    if (
      q &&
      !s.id.toLowerCase().includes(q) &&
      !s.name.toLowerCase().includes(q) &&
      !s.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  res.json({
    count: filtered.length,
    categories: Array.from(new Set(LEMO_STYLES.map((s) => s.category))),
    styles: filtered,
  });
});

// Fetch official Lemo-Opuscar STYLE.md + rendering contract
app.get('/api/styles/:id', async (req: Request, res: Response) => {
  try {
    const styleId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const data = await getStyleGuide(styleId, STYLES_CACHE_DIR);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

// Preview 3 keyframes + JS console errors
app.post('/api/preview', async (req: Request, res: Response) => {
  try {
    const result = await previewScene({
      ...req.body,
      output_dir: OUTPUT_DIR,
    });
    const base = getBaseUrl(req);
    res.json({
      ...result,
      frames: result.frames.map((f) => ({
        ...f,
        url: `${base}/media/${encodeURIComponent(f.filename)}`,
      })),
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

// Render full animated MP4 (with optional Kokoro / external audio_url muxing)
app.post('/api/render', async (req: Request, res: Response) => {
  try {
    const result = await renderVideo({
      ...req.body,
      output_dir: OUTPUT_DIR,
    });
    const base = getBaseUrl(req);
    res.json({
      ...result,
      download_url: `${base}/media/${encodeURIComponent(result.filename)}`,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

// Serve rendered media files
app.get('/media/:filename', async (req: Request, res: Response) => {
  const rawName = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
  const safeName = path.basename(rawName);
  const fullPath = path.join(OUTPUT_DIR, safeName);
  try {
    await fs.access(fullPath);
    res.sendFile(fullPath);
  } catch {
    res.status(404).json({ error: 'File not found' });
  }
});

app.get('/media', async (req: Request, res: Response) => {
  const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
  const safeName = path.basename(rawPath);
  if (!safeName) return res.status(400).json({ error: 'Missing path parameter' });
  const fullPath = path.join(OUTPUT_DIR, safeName);
  try {
    await fs.access(fullPath);
    res.sendFile(fullPath);
  } catch {
    res.status(404).json({ error: 'File not found' });
  }
});

// Simple Web Studio Dashboard
app.get('/', async (_req: Request, res: Response) => {
  let recentFiles: string[] = [];
  try {
    const entries = await fs.readdir(OUTPUT_DIR);
    recentFiles = entries
      .filter((f) => f.endsWith('.mp4'))
      .sort()
      .reverse()
      .slice(0, 12);
  } catch {
    recentFiles = [];
  }

  const categories = Array.from(new Set(LEMO_STYLES.map((s) => s.category)));
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Explainer Engine · Lemo-Opuscar Studio</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 32px; line-height: 1.5; }
  .wrap { max-width: 1100px; margin: 0 auto; }
  h1 { margin: 0 0 8px; font-size: 32px; }
  .sub { color: #94a3b8; margin-bottom: 24px; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-bottom: 28px; }
  .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 18px; }
  code { background: #0f172a; padding: 3px 7px; border-radius: 6px; color: #38bdf8; font-size: 13px; }
  .pill { display: inline-block; background: #334155; color: #e2e8f0; border-radius: 999px; padding: 4px 10px; font-size: 12px; margin: 3px; }
  a { color: #38bdf8; text-decoration: none; }
</style>
</head>
<body>
<div class="wrap">
  <h1>🎬 Explainer Engine</h1>
  <p class="sub">Standalone Lemo-Opuscar HTML/SVG/Canvas Video Renderer · <strong>${LEMO_STYLES.length} Styles</strong> · REST API + MCP Server for n8n Agents</p>
  <div class="cards">
    <div class="card">
      <h3>🤖 n8n Agents MCP Endpoint</h3>
      <p>Connect n8n Agents Preview or MCP Client Tool to:</p>
      <p><code>http://oxygen-explainer-engine_server_1:${PORT}/mcp</code></p>
    </div>
    <div class="card">
      <h3>🔌 REST API Endpoints</h3>
      <p><code>GET /api/styles</code> · <code>GET /api/styles/:id</code></p>
      <p><code>POST /api/preview</code> · <code>POST /api/render</code></p>
    </div>
    <div class="card">
      <h3>📼 Recent Renders (${recentFiles.length})</h3>
      ${
        recentFiles.length === 0
          ? '<p style="color:#94a3b8">No MP4 files rendered yet.</p>'
          : recentFiles.map((f) => `<div><a href="/media/${encodeURIComponent(f)}" target="_blank">${f}</a></div>`).join('')
      }
    </div>
  </div>
  <h3>🎨 Available Lemo-Opuscar Categories (${categories.length})</h3>
  <div>${categories.map((c) => `<span class="pill">${c}</span>`).join('')}</div>
</div>
</body>
</html>`);
});

// Build MCP server instance per request (stateless Streamable HTTP for n8n compatibility)
function createMcpServer(baseUrl: string): McpServer {
  const server = new McpServer({
    name: 'explainer-engine',
    version: '0.1.0',
  });

  server.tool(
    'list_styles',
    'List or search all 99 Lemo-Opuscar animated explainer video styles (sketchnote, whiteboard, chalkboard, blueprint, watercolor, etc.).',
    {
      query: z.string().optional().describe('Optional search keyword (e.g. sketchnote, blueprint, cartoon, data)'),
      category: z.string().optional().describe('Optional category filter'),
    },
    async ({ query, category }) => {
      const q = (query || '').toLowerCase();
      const cat = (category || '').toLowerCase();
      const matches = LEMO_STYLES.filter((s) => {
        if (cat && !s.category.toLowerCase().includes(cat)) return false;
        if (q && !s.id.includes(q) && !s.name.toLowerCase().includes(q) && !s.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
      return {
        content: [{ type: 'text', text: JSON.stringify({ count: matches.length, styles: matches }, null, 2) }],
      };
    }
  );

  server.tool(
    'get_style_guide',
    'Get the official Lemo-Opuscar STYLE.md design guide and rendering contract for any of the 99 styles (e.g. sketchnote, whiteboard, chalkboard, blueprint, swiss-motion).',
    {
      style: z.string().default('sketchnote').describe('Style slug (e.g. sketchnote, whiteboard, chalkboard, blueprint)'),
    },
    async ({ style }) => {
      const result = await getStyleGuide(style, STYLES_CACHE_DIR);
      return {
        content: [{ type: 'text', text: result.guide }],
      };
    }
  );

  server.tool(
    'preview_scene',
    'Render 3 keyframe PNG stills from HTML or structured scene_spec to verify visual layout and catch JS console errors before full MP4 rendering.',
    {
      style: z.string().default('sketchnote'),
      html: z.string().optional().describe('Self-contained animated HTML with window.__seek(t)'),
      scene_spec: z
        .object({
          title: z.string(),
          subtitle: z.string().optional(),
          beats: z.array(
            z.object({
              t: z.number().optional(),
              label: z.string(),
              detail: z.string().optional(),
              icon: z.string().optional(),
              color: z.string().optional(),
            })
          ),
          takeaway: z.string().optional(),
        })
        .optional(),
      duration: z.number().default(8),
      width: z.number().default(1920),
      height: z.number().default(1080),
    },
    async (args) => {
      const result = await previewScene({ ...args, output_dir: OUTPUT_DIR });
      const enriched = {
        ...result,
        frames: result.frames.map((f) => ({
          ...f,
          url: `${baseUrl}/media/${encodeURIComponent(f.filename)}`,
        })),
      };
      return {
        content: [{ type: 'text', text: JSON.stringify(enriched, null, 2) }],
      };
    }
  );

  server.tool(
    'render_scene',
    'Render an animated explainer scene (HTML with window.__seek(t) OR structured scene_spec) into a 1080p MP4 video, optionally muxing Kokoro TTS narration audio from audio_url.',
    {
      style: z.string().default('sketchnote').describe('Lemo-Opuscar style slug'),
      html: z.string().optional().describe('Self-contained HTML/SVG/JS animation exposing window.__seek(t)'),
      scene_spec: z
        .object({
          title: z.string(),
          subtitle: z.string().optional(),
          beats: z.array(
            z.object({
              t: z.number().optional(),
              label: z.string(),
              detail: z.string().optional(),
              icon: z.string().optional(),
              color: z.string().optional(),
            })
          ),
          takeaway: z.string().optional(),
        })
        .optional()
        .describe('Structured scene specification if not supplying raw HTML'),
      audio_url: z.string().optional().describe('Optional URL to narration MP3/WAV (auto-matches video duration and muxes audio)'),
      duration: z.number().default(8).describe('Duration in seconds (ignored if audio_url is provided)'),
      fps: z.number().default(24),
      width: z.number().default(1920),
      height: z.number().default(1080),
      job_id: z.string().optional(),
    },
    async (args) => {
      const result = await renderVideo({ ...args, output_dir: OUTPUT_DIR });
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ...result,
                download_url: `${baseUrl}/media/${encodeURIComponent(result.filename)}`,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  return server;
}

app.post('/mcp', async (req: Request, res: Response) => {
  const baseUrl = getBaseUrl(req);
  const server = createMcpServer(baseUrl);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
    }
  } finally {
    res.on('close', () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });
  }
});

app.get('/mcp', (_req: Request, res: Response) => {
  res.status(405).json({ error: 'Use POST /mcp for stateless Streamable HTTP MCP requests.' });
});

app.delete('/mcp', (_req: Request, res: Response) => {
  res.status(200).json({ ok: true });
});

const httpServer = app.listen(PORT, BIND, () => {
  console.log(`explainer-engine listening on http://${BIND}:${PORT} (MCP: /mcp, styles: ${LEMO_STYLES.length})`);
});

process.on('SIGTERM', async () => {
  httpServer.close();
  await closeBrowser();
  process.exit(0);
});
process.on('SIGINT', async () => {
  httpServer.close();
  await closeBrowser();
  process.exit(0);
});
