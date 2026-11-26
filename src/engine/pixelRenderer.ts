import { MatchType, PixelAnimationState, PixelSpriteDNA, PromotionLogo, VenueTier } from '../types/game';

/**
 * Pure pixel-art sprite & wrestling arena renderer using offscreen integer pixel grid
 * upscaled with nearest-neighbor (imageSmoothingEnabled = false).
 */

function shadeHex(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(2.55 * percent)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const OUTLINE = '#070a12';

interface GridCanvas {
  grid: (string | null)[][];
  w: number;
  h: number;
}

function createGrid(w: number, h: number): GridCanvas {
  return {
    w,
    h,
    grid: Array.from({ length: h }, () => Array<string | null>(w).fill(null)),
  };
}

function px(g: GridCanvas, x: number, y: number, color: string | null) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix >= 0 && ix < g.w && iy >= 0 && iy < g.h) {
    g.grid[iy][ix] = color;
  }
}

function rect(g: GridCanvas, x: number, y: number, w: number, h: number, color: string) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      px(g, x + dx, y + dy, color);
    }
  }
}

function addOutline(g: GridCanvas) {
  const copy = g.grid.map((row) => [...row]);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (copy[y][x] === null) {
        const touchesBody = dirs.some(([dx, dy]) => {
          const ny = y + dy;
          const nx = x + dx;
          return ny >= 0 && ny < g.h && nx >= 0 && nx < g.w && copy[ny][nx] !== null;
        });
        if (touchesBody) {
          g.grid[y][x] = OUTLINE;
        }
      }
    }
  }
}

export interface SpriteDrawOptions {
  dna: PixelSpriteDNA;
  state: PixelAnimationState;
  frame: number;
  isChampion?: boolean;
  facing?: 'right' | 'left';
}

/**
 * Builds a 24x24 pixel-art wrestler sprite grid for the requested animation state & frame.
 */
export function buildWrestlerPixelGrid(opts: SpriteDrawOptions): GridCanvas {
  const { dna, state, frame, isChampion = false } = opts;
  const g = createGrid(24, 24);

  const skin = dna.skin;
  const skinDark = shadeHex(skin, -18);
  const primary = dna.primary;
  const primaryDark = shadeHex(primary, -20);
  const primaryLight = shadeHex(primary, 18);
  const secondary = dna.secondary;
  const accent = dna.accent;
  const hair = dna.hair;
  const hairDark = shadeHex(hair, -18);

  // Animation offsets per state (4-frame loop)
  const f = frame % 4;
  let bobY = 0;
  let leanX = 0;
  let leftArmY = 0;
  let rightArmY = 0;
  let rightArmExtend = 0;
  let leftLegStep = 0;
  let rightLegStep = 0;

  if (state === 'idle') {
    bobY = f === 1 || f === 2 ? 1 : 0;
    leftArmY = f === 2 ? -1 : 0;
    rightArmY = f === 1 ? -1 : 0;
  } else if (state === 'taunt') {
    bobY = f % 2 === 0 ? -1 : 0;
    leftArmY = -4 - (f % 2);
    rightArmY = -4 - ((f + 1) % 2);
  } else if (state === 'attack') {
    leanX = f === 1 || f === 2 ? 2 : 0;
    bobY = f === 1 ? -1 : 0;
    rightArmExtend = f === 1 || f === 2 ? 3 : 1;
    rightArmY = -1;
    leftArmY = 1;
    rightLegStep = f === 1 || f === 2 ? 1 : 0;
  } else if (state === 'hit') {
    leanX = f % 2 === 0 ? -2 : -1;
    bobY = 1;
    leftArmY = -2;
    rightArmY = -2;
  } else if (state === 'victory') {
    bobY = f === 1 || f === 3 ? -2 : 0;
    leftArmY = -5;
    rightArmY = -5;
  } else if (state === 'move_aerial') {
    bobY = f === 1 || f === 2 ? -4 : -2;
    leanX = f === 1 || f === 2 ? 3 : 1;
    leftArmY = -3;
    rightArmY = -3;
    rightArmExtend = 2;
    leftLegStep = 2;
    rightLegStep = 1;
  } else if (state === 'move_slam') {
    bobY = f === 0 ? -2 : f === 1 ? -3 : 2;
    leanX = f >= 2 ? 2 : 0;
    leftArmY = f <= 1 ? -4 : 1;
    rightArmY = f <= 1 ? -4 : 1;
    rightArmExtend = f >= 2 ? 2 : 0;
  } else if (state === 'move_submission') {
    bobY = 2;
    leanX = 2;
    leftArmY = 1;
    rightArmY = 0;
    rightArmExtend = f % 2 === 0 ? 3 : 2;
  }

  // Build sizing
  const torsoW = dna.build === 'giant' ? 10 : dna.build === 'heavy' ? 9 : dna.build === 'athletic' ? 8 : 6;
  const centerX = 12 + leanX;
  const torsoX = Math.floor(centerX - torsoW / 2);
  const headY = 4 + bobY;
  const torsoY = 10 + bobY;

  // Cape (behind body)
  if (dna.hasCape) {
    const capeSway = f % 2 === 0 ? 0 : 1;
    rect(g, torsoX - 2 - capeSway, torsoY, torsoW + 4 + capeSway, 10, primaryDark);
    rect(g, torsoX - 1 - capeSway, torsoY + 1, torsoW + 2, 8, secondary);
  }

  // Legs & Boots
  const legLeftX = torsoX + 1;
  const legRightX = torsoX + torsoW - 3;
  const legTop = torsoY + 6;

  // Thighs (trunks vs tights)
  if (dna.attire === 'tights') {
    rect(g, legLeftX, legTop - leftLegStep, 2, 4, primary);
    rect(g, legRightX, legTop - rightLegStep, 2, 4, primary);
    px(g, legLeftX, legTop + 1, secondary);
    px(g, legRightX + 1, legTop + 1, secondary);
  } else if (dna.attire === 'street') {
    rect(g, legLeftX, legTop - leftLegStep, 2, 4, '#1e293b');
    rect(g, legRightX, legTop - rightLegStep, 2, 4, '#1e293b');
  } else {
    rect(g, legLeftX, legTop - leftLegStep, 2, 3, skin);
    rect(g, legRightX, legTop - rightLegStep, 2, 3, skin);
    // Kneepads
    rect(g, legLeftX, legTop + 2 - leftLegStep, 2, 1, secondary);
    rect(g, legRightX, legTop + 2 - rightLegStep, 2, 1, secondary);
  }

  // Boots
  rect(g, legLeftX, legTop + 3 - leftLegStep, 2, 3, dna.bootColor);
  rect(g, legRightX, legTop + 3 - rightLegStep, 3, 3, dna.bootColor);
  px(g, legLeftX + 1, legTop + 3 - leftLegStep, accent);
  px(g, legRightX + 1, legTop + 3 - rightLegStep, accent);

  // Torso / Chest
  if (dna.attire === 'singlet' || dna.attire === 'armor_vest') {
    rect(g, torsoX, torsoY, torsoW, 6, dna.attire === 'armor_vest' ? '#1e293b' : primary);
    rect(g, torsoX + 1, torsoY + 1, torsoW - 2, 3, dna.attire === 'armor_vest' ? primaryDark : primaryLight);
    // Straps or tactical stripe
    px(g, torsoX + 1, torsoY, secondary);
    px(g, torsoX + torsoW - 2, torsoY, secondary);
  } else {
    // Muscular skin chest
    rect(g, torsoX, torsoY, torsoW, 5, skin);
    rect(g, torsoX + 1, torsoY + 1, Math.floor(torsoW / 2) - 1, 2, skinDark);
    rect(g, torsoX + Math.ceil(torsoW / 2), torsoY + 1, Math.floor(torsoW / 2) - 1, 2, skinDark);
  }

  // Trunks / Waistband
  rect(g, torsoX, torsoY + 4, torsoW, 3, primary);
  rect(g, torsoX + 1, torsoY + 4, torsoW - 2, 1, secondary);

  // Championship Belt if Champion
  if (isChampion) {
    rect(g, torsoX, torsoY + 4, torsoW, 2, '#f59e0b');
    rect(g, centerX - 1, torsoY + 4, 3, 2, '#fde047');
    px(g, centerX, torsoY + 4, '#ef4444');
  }

  // Arms
  const armW = dna.build === 'giant' || dna.build === 'heavy' ? 2 : 2;
  const leftArmX = torsoX - armW;
  const rightArmX = torsoX + torsoW;
  rect(g, leftArmX, torsoY + leftArmY, armW, 4, skin);
  rect(g, leftArmX, torsoY + 3 + leftArmY, armW, 1, secondary); // wristband

  rect(g, rightArmX, torsoY + rightArmY, armW + rightArmExtend, 3, skin);
  rect(g, rightArmX + rightArmExtend, torsoY + 2 + rightArmY, armW, 2, secondary); // glove/wristband

  // Head
  const headX = centerX - 3;
  const isFullMask =
    dna.headgear === 'lucha_mask' ||
    dna.headgear === 'oni_mask' ||
    dna.headgear === 'cyber_helmet';
  const headBaseColor = isFullMask ? primary : skin;
  rect(g, headX, headY, 6, 6, headBaseColor);
  rect(g, headX, headY + 5, 6, 1, isFullMask ? primaryDark : skinDark);

  // Face details (Eyes + optional face paint / mask details)
  if (dna.headgear === 'lucha_mask') {
    rect(g, headX + 1, headY + 1, 4, 1, secondary);
    px(g, headX + 1, headY + 2, '#ffffff');
    px(g, headX + 4, headY + 2, '#ffffff');
    rect(g, headX + 2, headY + 4, 2, 1, skin);
    px(g, headX + 2, headY, accent);
    px(g, headX + 3, headY, accent);
  } else if (dna.headgear === 'oni_mask') {
    // Fierce horned Oni mask
    px(g, headX, headY - 2, secondary);
    px(g, headX + 1, headY - 1, secondary);
    px(g, headX + 5, headY - 2, secondary);
    px(g, headX + 4, headY - 1, secondary);
    px(g, headX + 1, headY + 2, '#fde047');
    px(g, headX + 4, headY + 2, '#fde047');
    rect(g, headX + 1, headY + 4, 4, 1, '#ffffff'); // fangs
    px(g, headX + 2, headY + 4, primaryDark);
    px(g, headX + 3, headY + 4, primaryDark);
  } else if (dna.headgear === 'cyber_helmet') {
    rect(g, headX, headY - 1, 6, 1, primaryLight);
    rect(g, headX, headY + 1, 6, 2, accent);
    rect(g, headX + 1, headY + 4, 4, 1, '#0f172a');
  } else {
    if (dna.hasFacePaint) {
      rect(g, headX, headY + 1, 2, 2, primary);
      rect(g, headX + 4, headY + 1, 2, 2, primary);
    }
    if (dna.headgear === 'phantom_mask') {
      rect(g, headX, headY + 1, 3, 3, primary);
      px(g, headX + 1, headY + 2, '#ffffff');
      px(g, headX + 4, headY + 2, '#0f172a');
    } else {
      px(g, headX + 1, headY + 2, '#0f172a');
      px(g, headX + 4, headY + 2, '#0f172a');
    }
    if (dna.hasScars) {
      px(g, headX + 4, headY + 3, '#b91c1c');
    }
    if (dna.headgear === 'bandana_mask') {
      rect(g, headX, headY, 6, 1, primary);
      rect(g, headX, headY + 3, 6, 3, primaryDark);
      rect(g, headX + 1, headY + 4, 4, 1, secondary);
    } else if (state === 'taunt' || state === 'victory') {
      rect(g, headX + 2, headY + 4, 2, 1, '#ffffff');
    } else if (state === 'hit') {
      px(g, headX + 2, headY + 4, '#991b1b');
    } else {
      rect(g, headX + 2, headY + 4, 2, 1, skinDark);
    }
  }

  // Hair / Headgear variations
  switch (dna.headgear) {
    case 'spiky':
      rect(g, headX, headY - 1, 6, 2, hair);
      px(g, headX + 1, headY - 2, hair);
      px(g, headX + 3, headY - 2, hair);
      px(g, headX + 5, headY - 2, hair);
      break;
    case 'mohawk':
      rect(g, centerX - 1, headY - 3, 2, 4, hair);
      px(g, centerX - 1, headY - 3, accent);
      break;
    case 'long':
      rect(g, headX - 1, headY - 1, 8, 2, hair);
      rect(g, headX - 1, headY + 1, 1, 5, hairDark);
      rect(g, headX + 6, headY + 1, 1, 5, hairDark);
      break;
    case 'bald_beard':
      px(g, headX + 1, headY, shadeHex(skin, 14)); // shine
      rect(g, headX + 1, headY + 4, 4, 2, hair);
      rect(g, headX + 2, headY + 5, 2, 1, hairDark);
      break;
    case 'mullet':
      rect(g, headX, headY - 1, 6, 2, hair);
      rect(g, headX - 1, headY + 2, 1, 4, hairDark);
      break;
    case 'visor':
      rect(g, headX, headY - 1, 6, 2, hair);
      rect(g, headX, headY + 2, 6, 1, accent); // glowing cyber visor
      break;
    case 'ponytail':
      rect(g, headX, headY - 1, 6, 2, hair);
      rect(g, headX - 2, headY + 1, 2, 4, hairDark);
      break;
    case 'crown_fade':
      rect(g, headX, headY - 1, 6, 2, hair);
      rect(g, headX + 1, headY - 2, 4, 1, '#facc15');
      px(g, headX + 2, headY - 3, '#fde047');
      break;
    case 'afro':
      rect(g, headX - 1, headY - 3, 8, 4, hair);
      rect(g, headX, headY - 4, 6, 1, hairDark);
      break;
    case 'undercut':
      rect(g, headX + 1, headY - 2, 5, 2, hair);
      px(g, headX + 4, headY - 3, hair);
      break;
    case 'twin_braids':
      rect(g, headX, headY - 1, 6, 2, hair);
      rect(g, headX - 1, headY + 1, 1, 6, hairDark);
      rect(g, headX + 6, headY + 1, 1, 6, hairDark);
      px(g, headX - 1, headY + 6, accent);
      px(g, headX + 6, headY + 6, accent);
      break;
    case 'phantom_mask':
      rect(g, headX, headY - 1, 6, 2, hair);
      break;
    case 'bandana_mask':
      px(g, headX - 1, headY + 1, primary);
      break;
    case 'lucha_mask':
    case 'oni_mask':
    case 'cyber_helmet':
      break;
  }

  // Hit flash tint
  if (state === 'hit' && f % 2 === 0) {
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.w; x++) {
        if (g.grid[y][x] !== null) {
          g.grid[y][x] = '#fca5a5';
        }
      }
    }
  }

  addOutline(g);
  return g;
}

/**
 * Renders a GridCanvas onto a target 2D canvas context cleanly with nearest-neighbor scaling.
 */
export function drawPixelGridToContext(
  ctx: CanvasRenderingContext2D,
  grid: GridCanvas,
  dx: number,
  dy: number,
  scale: number,
  flipX = false
) {
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) {
      const color = grid.grid[y][x];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawX = flipX ? dx + (grid.w - 1 - x) * scale : dx + x * scale;
      ctx.fillRect(Math.floor(drawX), Math.floor(dy + y * scale), Math.ceil(scale), Math.ceil(scale));
    }
  }
}

/**
 * Builds a 16x16 pixel-art Promotion Logo from shape + colors or custom 8x8 bitmap.
 */
export function buildPromotionLogoGrid(logo: PromotionLogo): GridCanvas {
  const g = createGrid(16, 16);
  const { shape, primary, secondary, accent, customPixels } = logo;
  const pDark = shadeHex(primary, -20);

  if (shape === 'custom' && customPixels && customPixels.length === 8) {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const col = customPixels[y][x];
        if (col) {
          rect(g, x * 2, y * 2, 2, 2, col);
        }
      }
    }
    addOutline(g);
    return g;
  }

  if (shape === 'shield') {
    rect(g, 2, 2, 12, 7, primary);
    rect(g, 3, 9, 10, 2, primary);
    rect(g, 5, 11, 6, 2, pDark);
    rect(g, 7, 13, 2, 1, pDark);
    rect(g, 4, 4, 8, 4, secondary);
    rect(g, 6, 5, 4, 2, accent);
  } else if (shape === 'star') {
    rect(g, 7, 1, 2, 14, primary);
    rect(g, 2, 5, 12, 2, primary);
    rect(g, 4, 7, 8, 3, primary);
    rect(g, 3, 10, 3, 3, pDark);
    rect(g, 10, 10, 3, 3, pDark);
    rect(g, 6, 5, 4, 4, secondary);
  } else if (shape === 'belt') {
    rect(g, 1, 6, 14, 4, accent);
    rect(g, 4, 4, 8, 8, secondary);
    rect(g, 6, 6, 4, 4, primary);
  } else if (shape === 'crown') {
    rect(g, 2, 10, 12, 3, secondary);
    rect(g, 2, 5, 2, 5, secondary);
    rect(g, 7, 3, 2, 7, secondary);
    rect(g, 12, 5, 2, 5, secondary);
    rect(g, 4, 7, 8, 3, primary);
    px(g, 2, 4, accent);
    px(g, 7, 2, accent);
    px(g, 13, 4, accent);
  } else if (shape === 'bolt') {
    rect(g, 8, 1, 4, 4, secondary);
    rect(g, 5, 5, 6, 3, secondary);
    rect(g, 4, 8, 8, 2, primary);
    rect(g, 6, 10, 4, 4, primary);
  } else {
    // mask emblem
    rect(g, 3, 2, 10, 11, primary);
    rect(g, 4, 3, 8, 2, secondary);
    rect(g, 4, 6, 3, 2, '#ffffff');
    rect(g, 9, 6, 3, 2, '#ffffff');
    rect(g, 6, 10, 4, 2, accent);
  }

  addOutline(g);
  return g;
}

/**
 * Draws a full animated pixel-art Wrestling Ring scene with crowd, spotlights, and two wrestlers!
 */
export function drawMatchArenaFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: number,
  leftDna: PixelSpriteDNA,
  rightDna: PixelSpriteDNA,
  leftState: PixelAnimationState,
  rightState: PixelAnimationState,
  leftChamp: boolean,
  rightChamp: boolean,
  crowdHeat: number,
  isPPV: boolean,
  venueTier: VenueTier = 'tv_studio',
  logo?: PromotionLogo,
  matchType: MatchType = 'Singles 1v1',
  sponsorColor?: string
) {
  ctx.imageSmoothingEnabled = false;
  const isBackyard = venueTier === 'backyard';
  const isIndie = venueTier === 'indie_hall';

  // Arena backdrop by venue tier
  ctx.fillStyle = isBackyard ? '#14110f' : isIndie ? '#0c1322' : isPPV ? '#13091f' : '#090e1a';
  ctx.fillRect(0, 0, width, height);

  if (isBackyard) {
    // Corrugated warehouse wall & single hanging warm light bulb
    ctx.fillStyle = '#1c1917';
    for (let x = 0; x < width; x += 16) {
      ctx.fillRect(x, 0, 8, Math.floor(height * 0.45));
    }
    // Single warm overhead bulb cone
    ctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
    ctx.beginPath();
    ctx.moveTo(width * 0.5, 6);
    ctx.lineTo(width * 0.15, height * 0.72);
    ctx.lineTo(width * 0.85, height * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(Math.floor(width / 2) - 3, 4, 6, 6);
  } else {
    // TV / Indie Spotlights
    const sway = Math.sin(frame * 0.25) * 16;
    ctx.fillStyle = isPPV ? 'rgba(245, 158, 11, 0.08)' : 'rgba(56, 189, 248, 0.07)';
    ctx.beginPath();
    ctx.moveTo(width * 0.25, 0);
    ctx.lineTo(width * 0.1 + sway, height * 0.72);
    ctx.lineTo(width * 0.48 + sway, height * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(width * 0.75, 0);
    ctx.lineTo(width * 0.52 - sway, height * 0.72);
    ctx.lineTo(width * 0.9 - sway, height * 0.72);
    ctx.closePath();
    ctx.fill();
  }

  // Pixel Crowd rows (sparse in backyard, packed in TV/PPV)
  const crowdTop = Math.floor(height * 0.42);
  const crowdColors = ['#1e293b', '#334155', '#475569', '#7c2d12', '#1e3a8a', '#701a75'];
  const excitement = crowdHeat > 70 ? 2 : 1;
  const rows = isBackyard ? 1 : isIndie ? 2 : 3;
  const stepX = isBackyard ? 20 : 10;
  for (let row = 0; row < rows; row++) {
    for (let x = 8; x < width - 8; x += stepX) {
      const jump = (frame + x + row) % 4 === 0 ? -excitement : 0;
      const y = crowdTop + (isBackyard ? 16 : row * 9) + jump;
      ctx.fillStyle = crowdColors[(x + row * 7) % crowdColors.length];
      ctx.fillRect(x, y, 6, 7);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x + 1, y - 3, 4, 3);
      if (!isBackyard && crowdHeat > 60 && (x * 13 + frame * 17) % 59 === 0) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x + 2, y - 4, 3, 3);
      }
    }
  }

  // Ring Mat & Apron
  const matY = Math.floor(height * 0.64);
  const ringLeft = Math.floor(width * 0.08);
  const ringW = Math.floor(width * 0.84);
  const apronH = Math.floor(height * 0.2);

  // Canvas mat
  ctx.fillStyle = isBackyard ? '#292524' : isPPV ? '#1e1b4b' : '#1e293b';
  ctx.fillRect(ringLeft, matY, ringW, 18);
  ctx.fillStyle = isBackyard ? '#44403c' : isPPV ? '#312e81' : '#334155';
  ctx.fillRect(ringLeft + 6, matY + 3, ringW - 12, 12);

  // Apron skirt
  ctx.fillStyle = isBackyard ? '#1c1917' : isPPV ? '#991b1b' : '#0f172a';
  ctx.fillRect(ringLeft, matY + 18, ringW, apronH);
  ctx.fillStyle = logo ? logo.primary : isPPV ? '#f59e0b' : '#38bdf8';
  ctx.fillRect(ringLeft, matY + 18, ringW, 3);

  // Render custom Promotion Logo on center ring apron!
  if (logo) {
    const logoGrid = buildPromotionLogoGrid(logo);
    drawPixelGridToContext(ctx, logoGrid, Math.floor(width / 2 - 16), matY + 22, 2, false);
  }

  // Sponsor badge strips on left/right apron when a sponsor is active
  if (sponsorColor) {
    ctx.fillStyle = sponsorColor;
    ctx.fillRect(ringLeft + 10, matY + 24, 34, 8);
    ctx.fillRect(ringLeft + ringW - 44, matY + 24, 34, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ringLeft + 14, matY + 27, 26, 2);
    ctx.fillRect(ringLeft + ringW - 40, matY + 27, 26, 2);
  }

  // Turnbuckle posts
  ctx.fillStyle = '#64748b';
  ctx.fillRect(ringLeft - 3, matY - 28, 6, 46);
  ctx.fillRect(ringLeft + ringW - 3, matY - 28, 6, 46);
  ctx.fillStyle = logo ? logo.primary : isPPV ? '#f59e0b' : '#ef4444';
  ctx.fillRect(ringLeft + 1, matY - 24, 5, 6);
  ctx.fillRect(ringLeft + ringW - 6, matY - 24, 5, 6);

  // Ring Ropes
  const ropeColor = isBackyard ? '#cbd5e1' : isPPV ? '#f59e0b' : '#dc2626';
  for (let r = 0; r < 3; r++) {
    ctx.fillStyle = r === 1 ? '#f8fafc' : ropeColor;
    ctx.fillRect(ringLeft + 3, matY - 22 + r * 8, ringW - 6, 2);
  }

  // Gimmick Match Visual Props (Ladder, Hardcore Table/Chair)
  if (matchType === 'Ladder Match') {
    // Hanging championship belt from top & pixel ladder in ring center
    const midX = Math.floor(width / 2);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(midX - 1, 0, 2, 26);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(midX - 7, 26, 14, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(midX - 3, 25, 6, 7);

    // Tall metallic ladder
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(midX - 10, matY - 56, 3, 56);
    ctx.fillRect(midX + 7, matY - 56, 3, 56);
    for (let rung = matY - 50; rung < matY; rung += 10) {
      ctx.fillRect(midX - 7, rung, 14, 2);
    }
  } else if (matchType === 'No DQ / Hardcore') {
    // Wooden table on right & steel chair on left
    ctx.fillStyle = '#92400e';
    ctx.fillRect(ringLeft + ringW - 44, matY - 8, 28, 3);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(ringLeft + ringW - 40, matY - 5, 3, 5);
    ctx.fillRect(ringLeft + ringW - 22, matY - 5, 3, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(ringLeft + 14, matY - 8, 12, 2);
    ctx.fillRect(ringLeft + 14, matY - 14, 2, 14);
    ctx.fillRect(ringLeft + 24, matY - 6, 2, 6);
  }

  // Draw Wrestlers on the mat!
  const spriteScale = Math.max(2, Math.floor(Math.min(width, height) / 58));
  const spritePxW = 24 * spriteScale;
  const isLeftAttack =
    leftState === 'attack' || leftState === 'move_aerial' || leftState === 'move_slam' || leftState === 'move_submission';
  const isRightAttack =
    rightState === 'attack' || rightState === 'move_aerial' || rightState === 'move_slam' || rightState === 'move_submission';
  const lungeOffset = isLeftAttack ? 18 : isRightAttack ? -18 : 0;

  const leftGrid = buildWrestlerPixelGrid({
    dna: leftDna,
    state: leftState,
    frame,
    isChampion: leftChamp,
  });
  const rightGrid = buildWrestlerPixelGrid({
    dna: rightDna,
    state: rightState,
    frame: frame + 1,
    isChampion: rightChamp,
  });

  const leftX = Math.floor(width * 0.28 - spritePxW / 2 + Math.max(0, lungeOffset));
  const rightX = Math.floor(width * 0.72 - spritePxW / 2 + Math.min(0, lungeOffset));
  const leftJumpY = leftState === 'move_aerial' ? -14 : 0;
  const rightJumpY = rightState === 'move_aerial' ? -14 : 0;
  const spriteY = matY - spritePxW + 6;

  drawPixelGridToContext(ctx, leftGrid, leftX, spriteY + leftJumpY, spriteScale, false);
  drawPixelGridToContext(ctx, rightGrid, rightX, spriteY + rightJumpY, spriteScale, true);

  // Steel Cage foreground bars over the ring
  if (matchType === 'Steel Cage') {
    const cageTop = matY - 68;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.42)';
    for (let cx = ringLeft; cx <= ringLeft + ringW; cx += 14) {
      ctx.fillRect(cx, cageTop, 2, 68);
    }
    for (let cy = cageTop; cy < matY; cy += 14) {
      ctx.fillRect(ringLeft, cy, ringW, 1);
    }
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(ringLeft - 2, cageTop, ringW + 4, 3);
  }

  // Impact Starburst if attack/hit/move
  if (isLeftAttack || isRightAttack || leftState === 'hit' || rightState === 'hit') {
    const cx = Math.floor(width / 2);
    const cy = spriteY + Math.floor(spritePxW * 0.45);
    const sparkSize = (frame % 2 === 0 ? 1 : 2) * spriteScale;
    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - sparkSize * 2, cy, sparkSize * 4, sparkSize);
    ctx.fillRect(cx - sparkSize / 2, cy - sparkSize * 2, sparkSize, sparkSize * 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - sparkSize, cy - sparkSize, sparkSize * 2, sparkSize * 2);
  }
}
