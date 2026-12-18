import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium, type Browser } from 'playwright-core';
import { getStyleTheme } from './styles.js';

export interface SceneBeat {
  t?: number;
  label: string;
  detail?: string;
  icon?: string;
  highlight?: string;
  color?: string;
}

export interface SceneSpec {
  title: string;
  subtitle?: string;
  beats: SceneBeat[];
  takeaway?: string;
}

export interface RenderOptions {
  style?: string;
  html?: string;
  scene_spec?: SceneSpec;
  duration?: number;
  tail_pad?: number;
  fps?: number;
  width?: number;
  height?: number;
  audio_url?: string;
  audio_base64?: string;
  audio_headers?: Record<string, string>;
  job_id?: string;
  output_dir: string;
}

export interface RenderResult {
  ok: true;
  job_id: string;
  style: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  has_audio: boolean;
  file: string;
  filename: string;
  size: number;
  console_errors: string[];
}

export interface PreviewResult {
  ok: true;
  job_id: string;
  style: string;
  duration: number;
  frames: Array<{ t: number; filename: string; file: string }>;
  console_errors: string[];
}

let sharedBrowser: Browser | null = null;
let browserLaunchPromise: Promise<Browser> | null = null;

async function getBrowser(): Promise<Browser> {
  if (sharedBrowser && sharedBrowser.isConnected()) {
    return sharedBrowser;
  }
  if (!browserLaunchPromise) {
    browserLaunchPromise = chromium
      .launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu-sandbox',
          '--font-render-hinting=none',
        ],
      })
      .then((b) => {
        sharedBrowser = b;
        b.on('disconnected', () => {
          sharedBrowser = null;
          browserLaunchPromise = null;
        });
        return b;
      })
      .catch((err) => {
        browserLaunchPromise = null;
        throw err;
      });
  }
  return browserLaunchPromise;
}

export async function closeBrowser(): Promise<void> {
  if (sharedBrowser) {
    await sharedBrowser.close().catch(() => {});
    sharedBrowser = null;
    browserLaunchPromise = null;
  }
}

function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function compileSceneSpecToHtml(
  spec: SceneSpec,
  styleId: string,
  duration: number,
  width: number,
  height: number
): string {
  const theme = getStyleTheme(styleId);
  const beats = Array.isArray(spec.beats) && spec.beats.length > 0
    ? spec.beats.slice(0, 6)
    : [{ label: spec.title || 'Explainer Scene', detail: spec.subtitle || '' }];

  const safeDur = Math.max(2, duration);
  const step = (safeDur * 0.78) / Math.max(1, beats.length);
  const normalizedBeats = beats.map((b, i) => ({
    ...b,
    t: typeof b.t === 'number' && Number.isFinite(b.t) ? b.t : Number((0.4 + i * step).toFixed(2)),
    color: b.color || [theme.accent1, theme.accent2, theme.accent3][i % 3],
  }));

  const cardsHtml = normalizedBeats
    .map((b, idx) => {
      const iconText = escapeHtml(b.icon || String(idx + 1));
      return `
      <div class="beat-card" data-start="${b.t}" style="--accent:${b.color};">
        <div class="beat-badge">${iconText}</div>
        <div class="beat-content">
          <div class="beat-label"><span class="hl">${escapeHtml(b.label)}</span></div>
          ${b.detail ? `<div class="beat-detail">${escapeHtml(b.detail)}</div>` : ''}
        </div>
      </div>`;
    })
    .join('\n');

  const isPortrait = height > width;
  const cols = isPortrait ? 1 : normalizedBeats.length <= 2 ? 2 : normalizedBeats.length === 3 ? 3 : 2;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background-color: ${theme.bg};
    background-image: ${theme.bgPattern};
    background-size: 28px 28px;
    color: ${theme.ink};
    font-family: ${theme.fontBody};
  }
  .stage {
    position: relative;
    width: 100%;
    height: 100%;
    padding: ${isPortrait ? '96px 64px' : '72px 96px'};
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    transform-origin: center center;
  }
  .header {
    display: flex;
    flex-direction: column;
    gap: 10px;
    opacity: 0;
    transform: translateY(-20px);
  }
  .title-wrap {
    display: inline-block;
    position: relative;
  }
  .title {
    font-family: ${theme.fontHeading};
    font-size: ${isPortrait ? '74px' : '78px'};
    font-weight: 700;
    line-height: 1.08;
    letter-spacing: -0.01em;
    margin: 0;
    position: relative;
    z-index: 2;
  }
  .title-underline {
    position: absolute;
    left: 0;
    bottom: 4px;
    height: 16px;
    width: 0%;
    background: ${theme.accent1};
    opacity: 0.72;
    border-radius: 6px;
    z-index: 1;
  }
  .subtitle {
    font-size: ${isPortrait ? '32px' : '30px'};
    color: ${theme.muted};
    margin: 0;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(${cols}, minmax(0, 1fr));
    gap: 28px;
    margin: 28px 0;
    flex: 1;
    align-content: center;
  }
  .beat-card {
    background: ${theme.cardBg};
    border: ${theme.strokeWidth}px solid ${theme.cardBorder};
    border-radius: 22px 18px 24px 16px;
    padding: 28px 30px;
    display: flex;
    gap: 20px;
    align-items: flex-start;
    box-shadow: 8px 8px 0px rgba(0, 0, 0, 0.14);
    opacity: 0;
    transform: translateY(28px) scale(0.95);
  }
  .beat-badge {
    flex: 0 0 60px;
    height: 60px;
    border-radius: 50%;
    background: var(--accent);
    border: 3px solid ${theme.cardBorder};
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: ${theme.fontHeading};
    font-size: 32px;
    font-weight: 700;
    color: #111827;
  }
  .beat-label {
    font-family: ${theme.fontHeading};
    font-size: ${isPortrait ? '42px' : '38px'};
    font-weight: 700;
    line-height: 1.15;
    margin-bottom: 8px;
  }
  .beat-detail {
    font-size: ${isPortrait ? '28px' : '25px'};
    line-height: 1.35;
    color: ${theme.muted};
  }
  .takeaway {
    align-self: center;
    background: ${theme.accent1};
    color: #111827;
    border: 3px solid ${theme.cardBorder};
    border-radius: 16px;
    padding: 16px 34px;
    font-family: ${theme.fontHeading};
    font-size: 36px;
    font-weight: 700;
    box-shadow: 6px 6px 0px rgba(0,0,0,0.16);
    opacity: 0;
    transform: scale(0.9);
  }
  .progress-track {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 8px;
    background: rgba(0,0,0,0.08);
  }
  .progress-bar {
    height: 100%;
    width: 0%;
    background: ${theme.accent2};
  }
</style>
</head>
<body>
  <div class="stage" id="stage">
    <div class="header" id="header">
      <div class="title-wrap">
        <h1 class="title">${escapeHtml(spec.title)}</h1>
        <div class="title-underline" id="underline"></div>
      </div>
      ${spec.subtitle ? `<p class="subtitle">${escapeHtml(spec.subtitle)}</p>` : ''}
    </div>
    <div class="grid">
      ${cardsHtml}
    </div>
    ${spec.takeaway ? `<div class="takeaway" id="takeaway">${escapeHtml(spec.takeaway)}</div>` : '<div></div>'}
  </div>
  <div class="progress-track"><div class="progress-bar" id="progress"></div></div>
  <script>
    const DURATION = ${safeDur};
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const easeOutBack = (x) => {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    };
    const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);

    window.__seek = function(t) {
      const p = clamp(t / DURATION, 0, 1);
      const stage = document.getElementById('stage');
      const zoom = 1 + p * 0.025;
      stage.style.transform = 'scale(' + zoom.toFixed(4) + ')';

      const hp = easeOutCubic(clamp(t / 0.55, 0, 1));
      const header = document.getElementById('header');
      header.style.opacity = String(hp);
      header.style.transform = 'translateY(' + ((1 - hp) * -20).toFixed(1) + 'px)';

      const up = easeOutCubic(clamp((t - 0.25) / 0.65, 0, 1));
      document.getElementById('underline').style.width = (up * 100).toFixed(1) + '%';

      const cards = document.querySelectorAll('.beat-card');
      cards.forEach((card) => {
        const start = parseFloat(card.getAttribute('data-start') || '0.5');
        const cp = clamp((t - start) / 0.55, 0, 1);
        const eased = easeOutBack(cp);
        card.style.opacity = String(clamp(cp * 1.6, 0, 1));
        card.style.transform =
          'translateY(' + ((1 - eased) * 28).toFixed(1) + 'px) scale(' + (0.92 + eased * 0.08).toFixed(4) + ')';
      });

      const tk = document.getElementById('takeaway');
      if (tk) {
        const tp = clamp((t - DURATION * 0.78) / 0.5, 0, 1);
        const te = easeOutBack(tp);
        tk.style.opacity = String(clamp(tp * 1.5, 0, 1));
        tk.style.transform = 'scale(' + (0.88 + te * 0.12).toFixed(4) + ')';
      }

      document.getElementById('progress').style.width = (p * 100).toFixed(2) + '%';
    };
    window.__seek(0);
  </script>
</body>
</html>`;
}

function wrapHtmlWithSeekFallback(html: string): string {
  const helperScript = `
<script>
(function() {
  window.__explainerSeek = function(t) {
    if (typeof window.__seek === 'function') {
      window.__seek(t);
      return;
    }
    if (typeof window.seek === 'function') {
      window.seek(t);
      return;
    }
    if (typeof document.getAnimations === 'function') {
      const ms = t * 1000;
      for (const anim of document.getAnimations()) {
        try {
          anim.pause();
          anim.currentTime = ms;
        } catch (e) {}
      }
    }
  };
})();
</script>`;
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${helperScript}\n</body>`);
  }
  return `${html}\n${helperScript}`;
}

async function resolveAudioToTempFile(
  opts: RenderOptions
): Promise<{ path: string; cleanup: () => Promise<void> } | null> {
  if (!opts.audio_url && !opts.audio_base64) return null;

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'explainer-audio-'));
  const cleanup = async () => {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  };

  try {
    if (opts.audio_base64) {
      const cleaned = opts.audio_base64.replace(/^data:audio\/[^;]+;base64,/i, '');
      const buf = Buffer.from(cleaned, 'base64');
      const out = path.join(tmpDir, 'narration.audio');
      await fs.writeFile(out, buf);
      return { path: out, cleanup };
    }

    if (opts.audio_url) {
      const res = await fetch(opts.audio_url, {
        headers: opts.audio_headers || {},
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch audio_url (${res.status} ${res.statusText})`);
      }
      const arr = await res.arrayBuffer();
      const out = path.join(tmpDir, 'narration.audio');
      await fs.writeFile(out, Buffer.from(arr));
      return { path: out, cleanup };
    }
  } catch (err) {
    await cleanup();
    throw err;
  }

  await cleanup();
  return null;
}

export async function probeAudioDuration(audioPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      audioPath,
    ]);
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => (stdout += d.toString()));
    proc.stderr.on('data', (d) => (stderr += d.toString()));
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`ffprobe exited ${code}: ${stderr.trim()}`));
      }
      const val = parseFloat(stdout.trim());
      if (!Number.isFinite(val) || val <= 0) {
        return reject(new Error(`Invalid ffprobe duration: "${stdout.trim()}"`));
      }
      resolve(val);
    });
  });
}

function makeJobId(prefix = 'scene'): string {
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const rand = crypto.randomBytes(3).toString('hex');
  return `${prefix}-${ts}-${rand}`;
}

export async function previewScene(opts: RenderOptions): Promise<PreviewResult> {
  const style = (opts.style || 'sketchnote').trim().toLowerCase();
  const width = Math.min(3840, Math.max(320, opts.width || 1920));
  const height = Math.min(3840, Math.max(320, opts.height || 1080));
  const duration = Math.min(180, Math.max(1, opts.duration || 8));
  const jobId = (opts.job_id || makeJobId('preview')).replace(/[^a-zA-Z0-9._-]/g, '_');

  const rawHtml = opts.html
    ? opts.html
    : opts.scene_spec
      ? compileSceneSpecToHtml(opts.scene_spec, style, duration, width, height)
      : (() => {
          throw new Error('Provide either "html" or "scene_spec"');
        })();

  const finalHtml = wrapHtmlWithSeekFallback(rawHtml);
  await fs.mkdir(opts.output_dir, { recursive: true });

  const browser = await getBrowser();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));

  try {
    await page.setContent(finalHtml, { waitUntil: 'load', timeout: 30000 });
    await page.evaluate(() => document.fonts?.ready).catch(() => {});

    const sampleTimes = [
      Number((duration * 0.15).toFixed(2)),
      Number((duration * 0.5).toFixed(2)),
      Number((duration * 0.85).toFixed(2)),
    ];

    const frames: Array<{ t: number; filename: string; file: string }> = [];
    for (let i = 0; i < sampleTimes.length; i++) {
      const t = sampleTimes[i];
      await page.evaluate((time) => {
        (window as unknown as { __explainerSeek: (x: number) => void }).__explainerSeek(time);
      }, t);
      const filename = `${jobId}-frame-${i + 1}.png`;
      const outPath = path.join(opts.output_dir, filename);
      await page.screenshot({ path: outPath, type: 'png' });
      frames.push({ t, filename, file: outPath });
    }

    return {
      ok: true,
      job_id: jobId,
      style,
      duration,
      frames,
      console_errors: consoleErrors,
    };
  } finally {
    await context.close().catch(() => {});
  }
}

export async function renderVideo(opts: RenderOptions): Promise<RenderResult> {
  const style = (opts.style || 'sketchnote').trim().toLowerCase();
  const width = Math.min(3840, Math.max(320, opts.width || 1920));
  const height = Math.min(3840, Math.max(320, opts.height || 1080));
  const fps = Math.min(60, Math.max(12, opts.fps || 24));
  const tailPad = typeof opts.tail_pad === 'number' && opts.tail_pad >= 0 ? opts.tail_pad : 0.35;
  const jobId = (opts.job_id || makeJobId('scene')).replace(/[^a-zA-Z0-9._-]/g, '_');

  const audio = await resolveAudioToTempFile(opts);
  try {
    let duration = opts.duration || 8;
    if (audio) {
      const probed = await probeAudioDuration(audio.path);
      duration = Number((probed + tailPad).toFixed(3));
    }
    duration = Math.min(300, Math.max(1, duration));

    const rawHtml = opts.html
      ? opts.html
      : opts.scene_spec
        ? compileSceneSpecToHtml(opts.scene_spec, style, duration, width, height)
        : (() => {
            throw new Error('Provide either "html" or "scene_spec"');
          })();

    const finalHtml = wrapHtmlWithSeekFallback(rawHtml);
    await fs.mkdir(opts.output_dir, { recursive: true });

    const filename = `${jobId}.mp4`;
    const outPath = path.join(opts.output_dir, filename);
    const totalFrames = Math.max(1, Math.ceil(duration * fps));

    const ffmpegArgs: string[] = [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', 'mjpeg',
      '-framerate', String(fps),
      '-i', 'pipe:0',
    ];

    if (audio) {
      ffmpegArgs.push('-i', audio.path);
    }

    ffmpegArgs.push(
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-r', String(fps)
    );

    if (audio) {
      ffmpegArgs.push('-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '2');
    } else {
      ffmpegArgs.push('-an');
    }

    ffmpegArgs.push(outPath);

    const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let ffmpegStderr = '';
    ffmpeg.stderr.on('data', (d) => {
      ffmpegStderr += d.toString();
      if (ffmpegStderr.length > 8000) {
        ffmpegStderr = ffmpegStderr.slice(-8000);
      }
    });

    const ffmpegDone = new Promise<void>((resolve, reject) => {
      ffmpeg.on('error', reject);
      ffmpeg.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited ${code}: ${ffmpegStderr.trim()}`));
      });
    });

    const browser = await getBrowser();
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const consoleErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(String(err)));

    try {
      await page.setContent(finalHtml, { waitUntil: 'load', timeout: 30000 });
      await page.evaluate(() => document.fonts?.ready).catch(() => {});

      for (let i = 0; i < totalFrames; i++) {
        const t = i / fps;
        await page.evaluate((time) => {
          (window as unknown as { __explainerSeek: (x: number) => void }).__explainerSeek(time);
        }, t);

        const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
        if (!ffmpeg.stdin.write(buf)) {
          await new Promise<void>((resolve) => ffmpeg.stdin.once('drain', resolve));
        }
      }

      ffmpeg.stdin.end();
      await ffmpegDone;
    } catch (err) {
      ffmpeg.kill('SIGKILL');
      throw err;
    } finally {
      await context.close().catch(() => {});
    }

    const stat = await fs.stat(outPath);
    return {
      ok: true,
      job_id: jobId,
      style,
      width,
      height,
      fps,
      duration,
      has_audio: Boolean(audio),
      file: outPath,
      filename,
      size: stat.size,
      console_errors: consoleErrors,
    };
  } finally {
    if (audio) await audio.cleanup();
  }
}
