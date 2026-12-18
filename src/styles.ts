import fs from 'node:fs/promises';
import path from 'node:path';

export interface StyleEntry {
  id: string;
  name: string;
  category: string;
  demo: string;
  requiresImageGen?: boolean;
}

export interface StyleTheme {
  bg: string;
  bgPattern: string;
  ink: string;
  muted: string;
  accent1: string;
  accent2: string;
  accent3: string;
  cardBg: string;
  cardBorder: string;
  fontHeading: string;
  fontBody: string;
  strokeWidth: number;
}

export const LEMO_STYLES: StyleEntry[] = [
  // 01 · Edit & Documentary
  { id: 'caption-news', name: 'Caption News', category: 'Edit & Documentary', demo: 'The Bee Ledger' },
  { id: 'newsreel', name: '1920s Newsreel', category: 'Edit & Documentary', demo: 'Knock-Knee Alert' },
  { id: 'countdown', name: 'Live Countdown Split-screen', category: 'Edit & Documentary', demo: 'Counting Itself Down' },
  { id: 'city-symphony', name: 'City Symphony', category: 'Edit & Documentary', demo: 'One Day in New York' },
  { id: 'visual-investigation', name: 'Visual Investigation', category: 'Edit & Documentary', demo: 'The Hindenburg: Four Minutes, 32 Seconds' },
  { id: 'kino-montage', name: 'Constructivist Montage', category: 'Edit & Documentary', demo: '410 Days' },
  { id: 'telestrator', name: 'Sports Telestrator', category: 'Edit & Documentary', demo: 'Freeze Frame' },
  { id: 'news-package', name: 'Broadcast News Package', category: 'Edit & Documentary', demo: 'The Week in AI' },

  // 02 · Painting & Illustration
  { id: 'crayon-book', name: 'Crayon Picture Book', category: 'Painting & Illustration', demo: "The Moon Can't Sleep" },
  { id: 'watercolor', name: 'Watercolor Brush', category: 'Painting & Illustration', demo: 'Follow the Rain' },
  { id: 'impasto', name: 'Impasto Oil Painting', category: 'Painting & Illustration', demo: 'The Colour of Rain' },
  { id: 'urban-sketch', name: 'Urban Sketch · Pen & Wash', category: 'Painting & Illustration', demo: 'Where the Wind Went' },
  { id: 'colored-pencil', name: 'Colored-Pencil Science Illustration', category: 'Painting & Illustration', demo: 'The Other Half' },

  // 03 · Sketch & Board
  { id: 'one-line', name: 'One-line Drawing', category: 'Sketch & Board', demo: 'The Line That Never Lifted' },
  { id: 'whiteboard', name: 'Whiteboard Explainer', category: 'Sketch & Board', demo: 'Einstein in Your Pocket' },
  { id: 'chalkboard', name: 'Chalkboard', category: 'Sketch & Board', demo: 'The Story of Chinese Characters' },
  { id: 'sketchnote', name: 'Sketchnote', category: 'Sketch & Board', demo: 'How Bees Make Honey' },
  { id: 'stick-explainer', name: 'Stick-figure Explainer', category: 'Sketch & Board', demo: 'Six Hands Away' },
  { id: 'ipad-sketch', name: 'Tablet Sketch Explainer', category: 'Sketch & Board', demo: 'From Cherry to Cup' },
  { id: 'marker-paper', name: 'Marker on Paper', category: 'Sketch & Board', demo: 'How Far Can You See?' },

  // 04 · Traditional Crafts
  { id: 'ink-wash', name: 'Chinese Ink Wash', category: 'Traditional Crafts', demo: 'The Swordsman and the River' },
  { id: 'shadow-puppet', name: 'Shadow Puppetry', category: 'Traditional Crafts', demo: 'Hou Yi Shoots the Suns' },
  { id: 'ukiyoe', name: 'Ukiyo-e', category: 'Traditional Crafts', demo: 'Toward the Mountain' },
  { id: 'papercut-red', name: 'Red Paper-cut', category: 'Traditional Crafts', demo: 'Nian Comes to Town' },
  { id: 'paper-lantern', name: 'Paper-cut Lightbox', category: 'Traditional Crafts', demo: 'The Last Night Train' },
  { id: 'stained-glass', name: 'Stained Glass', category: 'Traditional Crafts', demo: 'The Dragon of the East Window' },
  { id: 'gilded-illumination', name: 'Gilded Illumination', category: 'Traditional Crafts', demo: 'Borrowed Light' },

  // 05 · Print & Printmaking
  { id: 'risograph', name: 'Risograph Print', category: 'Print & Printmaking', demo: 'Sunday Ride' },
  { id: 'halftone-dossier', name: 'Halftone Dossier', category: 'Print & Printmaking', demo: 'Case File: Chubby' },
  { id: 'woodcut', name: 'Woodcut Print', category: 'Print & Printmaking', demo: 'The Bell Founder' },
  { id: 'engraving', name: 'Copperplate Engraving', category: 'Print & Printmaking', demo: 'The Honeybee, Plate VII' },
  { id: 'silkscreen-poster', name: 'Silkscreen Travel Poster', category: 'Print & Printmaking', demo: 'The Long Way Home' },
  { id: 'printed-long-take', name: 'Scratchboard Long Take', category: 'Print & Printmaking', demo: 'Thirty-Three Cranes' },
  { id: 'pop-art', name: 'Pop Art', category: 'Print & Printmaking', demo: 'The Same Banana' },
  { id: 'vintage-collage', name: 'Vintage Engraving Collage', category: 'Print & Printmaking', demo: 'The Inverted Jenny' },

  // 06 · Graphic & Type
  { id: 'swiss-motion', name: 'Swiss Motion Graphics', category: 'Graphic & Type', demo: 'Five Rules for a Poster' },
  { id: 'spy-titles', name: '60s Spy Title Sequence', category: 'Graphic & Type', demo: 'The Velvet Cipher' },
  { id: 'art-deco', name: 'Art Deco', category: 'Graphic & Type', demo: 'Midnight at the Starlight Hotel' },
  { id: 'pictogram-motion', name: 'Pictogram Motion', category: 'Graphic & Type', demo: 'Left Behind' },
  { id: 'bauhaus-shapes', name: 'Bauhaus Shapes', category: 'Graphic & Type', demo: 'COMPOUND' },
  { id: 'flat-space-explainer', name: 'Scale Zoom Explainer', category: 'Graphic & Type', demo: 'The Long Way Down' },
  { id: 'text-flash-cuts', name: 'Text Flash Cuts', category: 'Graphic & Type', demo: 'Behind You', requiresImageGen: true },
  { id: 'silhouette-rhythm', name: 'Silhouette Rhythm', category: 'Graphic & Type', demo: 'Half a Beat' },

  // 07 · Line Diagrams
  { id: 'blueprint', name: 'Blueprint', category: 'Line Diagrams', demo: 'Patent Pending: The Cloud Catcher' },
  { id: 'iso-infographic', name: 'Isometric Infographic', category: 'Line Diagrams', demo: 'From Bean to Cup' },
  { id: 'teardown', name: 'Exploded Teardown', category: 'Line Diagrams', demo: '21 Keys, Opened' },
  { id: 'hardcore-info', name: 'Line-Art Cutaway', category: 'Line Diagrams', demo: "Where Is Your Phone's Antenna?" },
  { id: 'precise-mechanism', name: 'Color-Coded Mechanism', category: 'Line Diagrams', demo: 'Three Systems Keep the Time' },
  { id: 'instruction-manual', name: 'Instruction Manual Art', category: 'Line Diagrams', demo: 'Step Ten' },
  { id: 'pen-plotter', name: 'Pen Plotter', category: 'Line Diagrams', demo: '8848.86' },
  { id: 'assembly-line-diagram', name: 'Assembly-Line Diagram', category: 'Line Diagrams', demo: 'The Disassembly Line' },

  // 08 · Cartoons
  { id: 'rubber-hose', name: '1930s Rubber Hose Cartoon', category: 'Cartoons', demo: 'Coffee Cup Chase' },
  { id: 'cel-anime-80s', name: '80s Cel Anime', category: 'Cartoons', demo: 'City Lights, 1987' },
  { id: 'scifi-toon', name: 'Sci-Fi Sitcom Toon', category: 'Cartoons', demo: 'Coffee Run' },
  { id: 'midcentury-toon', name: 'Mid-century Cartoon', category: 'Cartoons', demo: 'Meet Pip' },
  { id: 'comic-history', name: 'Comic History Cartoon', category: 'Cartoons', demo: 'One Piece of Paper', requiresImageGen: true },
  { id: 'manga-panels', name: 'Manga Panels', category: 'Cartoons', demo: 'KOMA ONE: Thirty Frames a Second', requiresImageGen: true },

  // 09 · Games
  { id: 'pixel-rpg', name: '16-bit Pixel RPG', category: 'Games', demo: 'The Last Save Point' },
  { id: 'hd-2d', name: '2.5D Pixel Art', category: 'Games', demo: 'The Lampbearer' },
  { id: 'microgame', name: 'Microgame Frenzy', category: 'Games', demo: 'Five-Second Astronaut' },
  { id: 'game-show', name: 'Rhythm Game Show', category: 'Games', demo: 'Rhythm of AI, 1997 -> 2026' },

  // 10 · Film & Tape
  { id: 'ascii-crt', name: 'CRT ASCII Terminal', category: 'Film & Tape', demo: 'Tranquility.log' },
  { id: 'silent-film', name: '1920s Silent Film', category: 'Film & Tape', demo: 'The Runaway Loaf' },
  { id: 'backrooms', name: 'Liminal Found Footage', category: 'Film & Tape', demo: 'Night Shift Orientation' },
  { id: 'scratch-film', name: 'Scratch Film', category: 'Film & Tape', demo: 'The Night Climb' },
  { id: 'double-exposure', name: 'Double Exposure', category: 'Film & Tape', demo: 'Mountains and Seas' },

  // 11 · Screens & Interfaces
  { id: 'dark-keynote', name: 'Dark Tech Keynote', category: 'Screens & Interfaces', demo: 'Room to Think' },
  { id: 'living-screencast', name: 'Mascot Screencast', category: 'Screens & Interfaces', demo: 'Clawd Moves In' },
  { id: 'hologram-hud', name: 'Sci-fi Hologram HUD', category: 'Screens & Interfaces', demo: 'Volt · Spec Scan' },
  { id: 'desktop-flythrough', name: 'Tabletop App Flythrough', category: 'Screens & Interfaces', demo: 'Before the Ding' },
  { id: 'spreadsheet', name: 'Spreadsheet Film', category: 'Screens & Interfaces', demo: 'The Hidden Column' },
  { id: 'one-bit-dither', name: '1-bit Dither', category: 'Screens & Interfaces', demo: "The Moon's Fax" },

  // 12 · Light & Lines
  { id: 'circuit-board', name: 'Circuit Board', category: 'Light & Lines', demo: 'Seven Milliseconds' },
  { id: 'firefly-pointillism', name: 'Firefly Pointillism', category: 'Light & Lines', demo: 'Shine Back' },
  { id: 'flow-field', name: 'Flow-field Wind Lines', category: 'Light & Lines', demo: 'Typhoon Yagi over Qiongzhou' },
  { id: 'oscilloscope-math', name: 'Oscilloscope Math', category: 'Light & Lines', demo: 'The Gibbs Phenomenon' },
  { id: 'neon-tubes', name: 'Neon Tubes', category: 'Light & Lines', demo: 'Midnight Snack' },

  // 13 · 3D & Miniature
  { id: 'brick-toy', name: 'Brick Toy', category: '3D & Miniature', demo: 'Rocket from Spare Parts' },
  { id: 'paper-popup', name: 'Paper Pop-up Book', category: '3D & Miniature', demo: "Pip's Paper Adventure" },
  { id: 'tilt-shift', name: 'Tilt-Shift Miniature', category: '3D & Miniature', demo: 'Toy Town Rush Hour' },
  { id: 'lowpoly-island', name: 'Low-poly Isometric Island', category: '3D & Miniature', demo: 'The Island That Grew' },
  { id: 'glass-product', name: 'Glass Product Render', category: '3D & Miniature', demo: 'Aura — Hear the Light' },
  { id: 'memphis-diorama', name: 'Memphis Diorama', category: '3D & Miniature', demo: 'Four Seasons in Pomelo Town' },
  { id: 'isometric-picture-book', name: 'Isometric People Scene', category: '3D & Miniature', demo: 'Seventy-Two Seats' },
  { id: 'crayon-world', name: 'Crayon World 3D', category: '3D & Miniature', demo: 'The Butterfly' },

  // 14 · Instruments & Evidence
  { id: 'satellite-briefing', name: 'Satellite Briefing', category: 'Instruments & Evidence', demo: 'The Map Still Says Sea' },
  { id: 'briefing-board', name: 'Engineering Briefing Board', category: 'Instruments & Evidence', demo: 'The Ship Decides' },
  { id: 'lidar-survey', name: 'LiDAR Survey', category: 'Instruments & Evidence', demo: 'The Fields Under the Forest' },
  { id: 'microscope', name: 'Under the Microscope', category: 'Instruments & Evidence', demo: 'Measured Blue' },
  { id: 'archive-lighttable', name: 'Archive Light Table', category: 'Instruments & Evidence', demo: 'Two Seconds Short' },
  { id: 'security-xray', name: 'Security X-ray', category: 'Instruments & Evidence', demo: 'Night Shift at Lane 3' },
  { id: 'dark-documentary', name: 'Radar Sweep Documentary', category: 'Instruments & Evidence', demo: 'Catching the Moon' },
  { id: 'thermal-camera', name: 'Thermal Camera', category: 'Instruments & Evidence', demo: 'A Building on a Winter Night' },

  // 15 · Data & Maps
  { id: 'dataviz', name: 'Data Storytelling', category: 'Data & Maps', demo: 'A Hundred Summers' },
  { id: 'white-model', name: 'Projection-Mapped Model', category: 'Data & Maps', demo: 'How a Flattened City Grew Back' },
  { id: 'data-physical', name: 'Data Physicalization', category: 'Data & Maps', demo: 'Two Spirals' },
  { id: 'transit-map', name: 'Transit Map', category: 'Data & Maps', demo: '6 Kilometres' },
  { id: 'map-explainer', name: '3D Map Explainer', category: 'Data & Maps', demo: 'Strait of Hormuz' },
  { id: 'pip-simulation', name: 'Blob Simulation', category: 'Data & Maps', demo: 'Is Faster Better?' },
];

export const DEFAULT_THEME: StyleTheme = {
  bg: '#FAF6EE',
  bgPattern: 'radial-gradient(#D5CBB8 1.4px, transparent 1.4px)',
  ink: '#1E242B',
  muted: '#5A626A',
  accent1: '#FFE066',
  accent2: '#FF7B54',
  accent3: '#4EA8DE',
  cardBg: '#FFFDF8',
  cardBorder: '#1E242B',
  fontHeading: "'Caveat', 'Patrick Hand', cursive, sans-serif",
  fontBody: "'Patrick Hand', 'Inter', sans-serif",
  strokeWidth: 4,
};

const THEME_OVERRIDES: Record<string, Partial<StyleTheme>> = {
  sketchnote: {
    bg: '#FAF6EE',
    bgPattern: 'radial-gradient(#D8CEBA 1.5px, transparent 1.5px)',
    ink: '#1C232B',
    accent1: '#FFE066',
    accent2: '#FF7B54',
    accent3: '#38B6FF',
  },
  whiteboard: {
    bg: '#F8FAFC',
    bgPattern: 'none',
    ink: '#111827',
    accent1: '#EF4444',
    accent2: '#2563EB',
    accent3: '#10B981',
    cardBg: '#FFFFFF',
  },
  chalkboard: {
    bg: '#1B3022',
    bgPattern: 'radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
    ink: '#F4F3EE',
    muted: '#C8D3C5',
    accent1: '#FDE047',
    accent2: '#FDA4AF',
    accent3: '#7DD3FC',
    cardBg: 'rgba(255,255,255,0.06)',
    cardBorder: '#E5E7EB',
  },
  blueprint: {
    bg: '#0E3A66',
    bgPattern:
      'linear-gradient(rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.09) 1px, transparent 1px)',
    ink: '#F0F9FF',
    muted: '#93C5FD',
    accent1: '#38BDF8',
    accent2: '#FACC15',
    accent3: '#34D399',
    cardBg: 'rgba(14, 58, 102, 0.85)',
    cardBorder: '#BAE6FD',
    fontHeading: "'JetBrains Mono', 'Inter', monospace",
    fontBody: "'JetBrains Mono', 'Inter', monospace",
  },
  'dark-keynote': {
    bg: '#0B0F19',
    bgPattern: 'radial-gradient(rgba(99,102,241,0.12) 1px, transparent 1px)',
    ink: '#F8FAFC',
    muted: '#94A3B8',
    accent1: '#6366F1',
    accent2: '#22D3EE',
    accent3: '#F43F5E',
    cardBg: '#131A2A',
    cardBorder: '#334155',
    fontHeading: "'Inter', sans-serif",
    fontBody: "'Inter', sans-serif",
  },
  'swiss-motion': {
    bg: '#F4F1EA',
    bgPattern: 'none',
    ink: '#111111',
    muted: '#4B5563',
    accent1: '#E63946',
    accent2: '#1D3557',
    accent3: '#F4A261',
    cardBg: '#FFFFFF',
    cardBorder: '#111111',
    fontHeading: "'Inter', sans-serif",
    fontBody: "'Inter', sans-serif",
  },
  'flat-space-explainer': {
    bg: '#101426',
    bgPattern: 'radial-gradient(rgba(255,255,255,0.14) 1.5px, transparent 1.5px)',
    ink: '#F8FAFC',
    muted: '#CBD5E1',
    accent1: '#38BDF8',
    accent2: '#F59E0B',
    accent3: '#A855F7',
    cardBg: '#1B223C',
    cardBorder: '#38BDF8',
    fontHeading: "'Inter', sans-serif",
    fontBody: "'Inter', sans-serif",
  },
  'neon-tubes': {
    bg: '#090910',
    bgPattern: 'none',
    ink: '#F8FAFC',
    muted: '#94A3B8',
    accent1: '#FF2A85',
    accent2: '#00F0FF',
    accent3: '#FFE600',
    cardBg: '#121222',
    cardBorder: '#00F0FF',
    fontHeading: "'Inter', sans-serif",
    fontBody: "'Inter', sans-serif",
  },
  'crayon-book': {
    bg: '#FFF9EC',
    bgPattern: 'radial-gradient(#E8DCC4 1.5px, transparent 1.5px)',
    ink: '#2D2A32',
    muted: '#6D6875',
    accent1: '#FF9F1C',
    accent2: '#2EC4B6',
    accent3: '#E71D36',
    cardBg: '#FFFDF7',
    cardBorder: '#2D2A32',
  },
  'stick-explainer': {
    bg: '#FFFFFF',
    bgPattern: 'none',
    ink: '#111827',
    muted: '#4B5563',
    accent1: '#3B82F6',
    accent2: '#F59E0B',
    accent3: '#EF4444',
    cardBg: '#F9FAFB',
    cardBorder: '#111827',
  },
  'ascii-crt': {
    bg: '#071108',
    bgPattern: 'linear-gradient(rgba(0,255,102,0.06) 1px, transparent 1px)',
    ink: '#39FF14',
    muted: '#16A34A',
    accent1: '#39FF14',
    accent2: '#FACC15',
    accent3: '#38BDF8',
    cardBg: '#0B1D0D',
    cardBorder: '#39FF14',
    fontHeading: "'JetBrains Mono', monospace",
    fontBody: "'JetBrains Mono', monospace",
  },
};

export function getStyleTheme(styleId: string): StyleTheme {
  const key = (styleId || 'sketchnote').trim().toLowerCase();
  return { ...DEFAULT_THEME, ...(THEME_OVERRIDES[key] || {}) };
}

export function findStyle(styleId: string): StyleEntry | undefined {
  const q = (styleId || '').trim().toLowerCase();
  return LEMO_STYLES.find(
    (s) => s.id === q || s.name.toLowerCase() === q
  );
}

const RENDER_CONTRACT = `
## Explainer Engine Rendering Contract (IMPORTANT)
You are generating a self-contained HTML5 document rendered deterministically frame-by-frame in headless Chromium at 1920x1080 (or requested width/height) and piped into FFmpeg.
1. Set \`html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }\`.
2. Expose \`window.__seek = function(t) { ... }\` where \`t\` is elapsed time in seconds (\`0 <= t <= duration\`). Update every SVG \`stroke-dashoffset\`, transform, opacity, highlight sweep, counter, and camera pan purely as a deterministic function of \`t\`.
3. Do NOT depend on \`requestAnimationFrame\`, \`setInterval\`, or external network assets (fonts \`Caveat\`, \`Patrick Hand\`, \`Inter\`, \`JetBrains Mono\` are preinstalled locally in the container).
4. Keep text crisp, large, well-spaced, with zero overlapping boxes and generous margins (>= 80px safe padding).
5. Design rich visual storytelling: custom inline SVG illustrations, icons, arrows, highlight strokes, diagrams, and callout badges that directly visualize every concept in the narration.
`.trim();

const BUILTIN_FALLBACK_GUIDES: Record<string, string> = {
  sketchnote: `# Sketchnote Style Guide (Lemo-Opuscar)
- **Canvas**: Warm cream dot-grid notebook paper (#FAF6EE) with subtle 24px dot spacing (#D8CEBA).
- **Linework**: Hand-drawn dark charcoal ink (#1C232B, 3-5px rounded strokes, slight organic imperfection, hand-sketched boxes, banners, ribbons, and curved arrows).
- **Color Palette**: 80% warm paper + dark ink; 20% pastel highlighter sweeps — sunny yellow (#FFE066), coral orange (#FF7B54), sky blue (#38B6FF), mint green (#6EE7B7).
- **Typography**: Expressive handwritten headings ('Caveat', bold) paired with clean handwritten labels ('Patrick Hand' / 'Inter').
- **Motion Grammar**: Elements draw onto the page progressively synced to narration beats — SVG stroke-dashoffset reveals, marker highlighter wipes left-to-right behind keywords, curved connector arrows drawing from cause to effect, gentle camera pan/zoom across visual islands on the notebook page.`,
};

export async function getStyleGuide(
  styleId: string,
  cacheDir: string
): Promise<{ style: StyleEntry; guide: string; source: 'github' | 'cache' | 'builtin' }> {
  const normalized = (styleId || 'sketchnote').trim().toLowerCase();
  const entry = findStyle(normalized) || {
    id: normalized,
    name: normalized,
    category: 'Custom',
    demo: '',
  };

  const cacheFile = path.join(cacheDir, `${entry.id}.md`);

  // 1. Check local cache first
  try {
    const cached = await fs.readFile(cacheFile, 'utf8');
    if (cached.trim().length > 100) {
      return {
        style: entry,
        guide: `${cached.trim()}\n\n${RENDER_CONTRACT}`,
        source: 'cache',
      };
    }
  } catch {
    // Cache miss
  }

  // 2. Fetch official Lemo-Opuscar STYLE.md from GitHub
  const rawUrl = `https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/main/styles/${encodeURIComponent(entry.id)}/STYLE.md`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(rawUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const md = await res.text();
      if (md.trim().length > 100) {
        await fs.mkdir(cacheDir, { recursive: true }).catch(() => {});
        await fs.writeFile(cacheFile, md, 'utf8').catch(() => {});
        return {
          style: entry,
          guide: `${md.trim()}\n\n${RENDER_CONTRACT}`,
          source: 'github',
        };
      }
    }
  } catch {
    // Offline or not found; fall back
  }

  // 3. Built-in fallback
  const fallback =
    BUILTIN_FALLBACK_GUIDES[entry.id] ||
    `# ${entry.name} (${entry.category})\nCreate a visually rich animated explainer scene inspired by the Lemo-Opuscar "${entry.name}" style (demo reference: "${entry.demo}"). Use cohesive color palette, custom inline SVG artwork, clear visual hierarchy, and smooth deterministic motion synced to narration.`;

  return {
    style: entry,
    guide: `${fallback}\n\n${RENDER_CONTRACT}`,
    source: 'builtin',
  };
}
