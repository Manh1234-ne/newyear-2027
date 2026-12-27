import { FIREWORK_PALETTES, TEXT_FIREWORK_WORDS } from '../data/wishes';
import type { FireworkShape, FireworkSoundCallbacks } from '../types';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  color: string;
}

interface GlitterSnow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  color: string;
  alpha: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  color: string;
  palette: string[];
  shape: Exclude<FireworkShape, 'random'>;
  textWord?: string;
  size: number;
  isFountain?: boolean;
  trail: { x: number; y: number }[];
  age: number;
  maxAge: number;
  exploded: boolean;
}

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  drag: number;
  gravity: number;
  flicker: boolean;
  willow: boolean;
  hoverTime: number;
  phase: number;
  strobeColor?: string;
  age: number;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
}

interface FlashGlow {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  color: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  color: string;
  life: number;
}

interface Building {
  x: number;
  w: number;
  h: number;
  hasSpire?: boolean;
  spireHeight?: number;
  roofType: 'flat' | 'stepped' | 'crown';
  windows: { rx: number; ry: number; color: string; lit: number }[];
}

const CONFETTI_COLORS = ['#ffd76a', '#ff4d6d', '#c77dff', '#38bdf8', '#fef08a', '#fb7185', '#34d399'];

const rgbCache = new Map<string, string>();
function hexToRgbString(hex: string): string {
  const cached = rgbCache.get(hex);
  if (cached) return cached;
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const str = `${(num >> 16) & 255},${(num >> 8) & 255},${num & 255}`;
  rgbCache.set(hex, str);
  return str;
}

function rgba(hex: string, alpha: number): string {
  return `rgba(${hexToRgbString(hex)},${alpha})`;
}

export class FireworksEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private trailCanvas: HTMLCanvasElement;
  private trailCtx: CanvasRenderingContext2D;
  private skylineCanvas: HTMLCanvasElement;
  private skylineCtx: CanvasRenderingContext2D;
  private textCanvas: HTMLCanvasElement;
  private textCtx: CanvasRenderingContext2D;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private trailScale = 1;
  private trailW = 1280;
  private trailH = 720;
  private horizonY = 560;
  private isMobile = false;
  private maxParticles = 2200;
  private skyGrad: CanvasGradient | null = null;
  private waterGrad: CanvasGradient | null = null;
  private isPaused = false;
  private visibilityHandler: () => void;

  private stars: Star[] = [];
  private snow: GlitterSnow[] = [];
  private rockets: Rocket[] = [];
  private particles: Particle[] = [];
  private smoke: SmokePuff[] = [];
  private flashes: FlashGlow[] = [];
  private ripples: ClickRipple[] = [];
  private confetti: ConfettiPiece[] = [];
  private buildings: Building[] = [];

  private rafId: number | null = null;
  private lastTime = 0;
  private autoTimer = 0;
  private fountainTimer = 0;
  private wordIndex = 0;
  private time = 0;

  private festivalActive = false;
  private finaleActive = false;
  private preferredShape: FireworkShape = 'random';
  private callbacks: FireworkSoundCallbacks;

  private ambientGlowColor = '#ffaa2b';
  private ambientGlowStrength = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: FireworkSoundCallbacks = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    this.trailCanvas = document.createElement('canvas');
    this.trailCtx = this.trailCanvas.getContext('2d')!;

    this.skylineCanvas = document.createElement('canvas');
    this.skylineCtx = this.skylineCanvas.getContext('2d')!;

    this.textCanvas = document.createElement('canvas');
    this.textCtx = this.textCanvas.getContext('2d', { willReadFrequently: true })!;

    this.callbacks = callbacks;
    this.visibilityHandler = () => {
      this.isPaused = document.hidden;
      if (!document.hidden) {
        this.lastTime = performance.now();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.resize(true);
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();

    // Launch an inviting opening trio immediately so the sky comes alive at once
    this.launchRandomShell('willow', 0.5, 0.28);
    window.setTimeout(() => this.launchRandomShell('circle', 0.24, 0.32), 450);
    window.setTimeout(() => this.launchRandomShell('heart', 0.76, 0.3), 850);

    const loop = (now: number) => {
      this.rafId = requestAnimationFrame(loop);
      if (this.isPaused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.update(dt);
      this.render();
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy(): void {
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public setPreferredShape(shape: FireworkShape): void {
    this.preferredShape = shape;
  }

  public setFestivalActive(active: boolean): void {
    this.festivalActive = active;
    if (active) {
      this.triggerOpeningSalvo();
    }
  }

  public setFinaleActive(active: boolean): void {
    const wasActive = this.finaleActive;
    this.finaleActive = active;
    if (active && !wasActive) {
      this.triggerMidnightBarrage();
    }
  }

  public resize(force = false): void {
    const rect = this.canvas.getBoundingClientRect();
    const nextW = Math.max(320, Math.floor(rect.width || window.innerWidth));
    const nextH = Math.max(320, Math.floor(rect.height || window.innerHeight));

    // Ignore minor vertical URL-bar show/hide resizes on mobile to avoid mid-scroll jank
    if (!force && this.isMobile && nextW === this.width && Math.abs(nextH - this.height) < 96) {
      return;
    }

    this.width = nextW;
    this.height = nextH;
    this.isMobile = this.width < 768;
    // Lower DPR & particle trail buffer resolution on mobile for smooth 60fps & cool battery
    this.dpr = this.isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    this.trailScale = this.isMobile ? 0.65 : 1;
    this.maxParticles = this.isMobile ? 540 : 2100;
    this.horizonY = Math.floor(this.height * (this.isMobile ? 0.8 : 0.78));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.trailW = Math.max(160, Math.floor(this.width * this.trailScale));
    this.trailH = Math.max(160, Math.floor(this.height * this.trailScale));
    this.trailCanvas.width = this.trailW;
    this.trailCanvas.height = this.trailH;
    this.trailCtx.setTransform(this.trailScale, 0, 0, this.trailScale, 0, 0);
    this.trailCtx.clearRect(0, 0, this.width, this.height);

    // Pre-cache static background gradients
    const sg = this.ctx.createLinearGradient(0, 0, 0, this.horizonY);
    sg.addColorStop(0, '#02030e');
    sg.addColorStop(0.45, '#060c28');
    sg.addColorStop(0.82, '#130c34');
    sg.addColorStop(1, '#1d103c');
    this.skyGrad = sg;

    const wg = this.ctx.createLinearGradient(0, this.horizonY, 0, this.height);
    wg.addColorStop(0, '#140c29');
    wg.addColorStop(0.35, '#07091e');
    wg.addColorStop(1, '#020208');
    this.waterGrad = wg;

    this.generateStars();
    this.generateGlitterSnow();
    this.generateSkyline();
  }

  private generateStars(): void {
    const count = this.isMobile ? 55 : 160;
    this.stars = [];
    const starColors = ['#ffffff', '#fff3c4', '#c7d2fe', '#f5d0fe', '#bae6fd'];
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * this.width,
        y: Math.random() * (this.horizonY * 0.94),
        r: 0.5 + Math.random() * 1.45,
        alpha: 0.35 + Math.random() * 0.65,
        speed: 0.8 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        color: starColors[Math.floor(Math.random() * starColors.length)],
      });
    }
  }

  private generateGlitterSnow(): void {
    const count = this.isMobile ? 22 : 70;
    this.snow = [];
    const colors = ['#fff9db', '#ffe066', '#e0aaff', '#bae6fd', '#ffffff'];
    for (let i = 0; i < count; i++) {
      this.snow.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: -10 + Math.random() * 20,
        vy: 14 + Math.random() * 28,
        size: 0.9 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
  }

  private generateSkyline(): void {
    this.skylineCanvas.width = this.width;
    this.skylineCanvas.height = this.height;
    const sctx = this.skylineCtx;
    sctx.clearRect(0, 0, this.width, this.height);

    this.buildings = [];
    let cursor = -10;
    const minW = this.isMobile ? 16 : 22;
    const maxW = this.isMobile ? 38 : 56;
    const windowColors = ['#ffd97d', '#ffb703', '#a5d8ff', '#e0aaff', '#fff3bf'];

    while (cursor < this.width + 20) {
      const w = minW + Math.random() * (maxW - minW);
      const distFromEdge = Math.min(cursor, this.width - cursor) / (this.width * 0.5);
      // Taller towers near sides & dramatic skyline spire near right side like reference image
      const heightBoost = distFromEdge < 0.35 ? 1.35 : 0.72 + Math.random() * 0.5;
      const h = (26 + Math.random() * 68) * heightBoost * (this.isMobile ? 0.68 : 1);
      const isHeroSpire =
        cursor > this.width * 0.86 && cursor < this.width * 0.94 && !this.buildings.some((b) => b.hasSpire);
      const finalH = isHeroSpire ? h + (this.isMobile ? 48 : 88) : h;

      const windows: Building['windows'] = [];
      const cols = Math.max(2, Math.floor((w - 6) / 6));
      const rows = Math.max(3, Math.floor((finalH - 10) / 7));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() < 0.42) {
            windows.push({
              rx: 4 + c * 6,
              ry: 6 + r * 7,
              color: windowColors[Math.floor(Math.random() * windowColors.length)],
              lit: 0.35 + Math.random() * 0.65,
            });
          }
        }
      }

      this.buildings.push({
        x: cursor,
        w,
        h: finalH,
        hasSpire: isHeroSpire,
        spireHeight: isHeroSpire ? (this.isMobile ? 32 : 54) : undefined,
        roofType: isHeroSpire ? 'crown' : Math.random() < 0.35 ? 'stepped' : 'flat',
        windows,
      });

      cursor += w - 1 + Math.random() * 6;
    }

    // Draw skyline silhouettes
    for (const b of this.buildings) {
      const topY = this.horizonY - b.h;
      const grad = sctx.createLinearGradient(0, topY, 0, this.horizonY);
      grad.addColorStop(0, b.hasSpire ? '#160d33' : '#090b22');
      grad.addColorStop(1, '#040511');
      sctx.fillStyle = grad;

      sctx.fillRect(b.x, topY, b.w, b.h + 2);

      if (b.roofType === 'stepped') {
        sctx.fillRect(b.x + b.w * 0.18, topY - 10, b.w * 0.64, 11);
      } else if (b.roofType === 'crown') {
        sctx.fillStyle = '#251247';
        sctx.fillRect(b.x + b.w * 0.14, topY - 14, b.w * 0.72, 15);
        sctx.fillStyle = '#c084fc';
        sctx.fillRect(b.x + b.w * 0.24, topY - 22, b.w * 0.52, 8);
        if (b.hasSpire && b.spireHeight) {
          sctx.beginPath();
          sctx.moveTo(b.x + b.w * 0.5 - 3, topY - 22);
          sctx.lineTo(b.x + b.w * 0.5, topY - 22 - b.spireHeight);
          sctx.lineTo(b.x + b.w * 0.5 + 3, topY - 22);
          sctx.closePath();
          sctx.fillStyle = '#e879f9';
          sctx.fill();
        }
      }

      // Draw tiny glowing city windows
      for (const win of b.windows) {
        sctx.fillStyle = rgba(win.color, win.lit);
        sctx.fillRect(b.x + win.rx, topY + win.ry, 2.4, 3.4);
      }
    }

    // Waterfront bright shoreline rim lights
    const shoreGrad = sctx.createLinearGradient(0, this.horizonY - 2, 0, this.horizonY + 4);
    shoreGrad.addColorStop(0, 'rgba(255, 200, 100, 0.55)');
    shoreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = shoreGrad;
    sctx.fillRect(0, this.horizonY - 1, this.width, 4);

    // Subtle waterfront crowd silhouettes along very bottom for cinematic scale
    const crowdBase = this.height;
    const personSpacing = this.isMobile ? 24 : 30;
    sctx.fillStyle = '#030308';
    sctx.fillRect(0, crowdBase - 16, this.width, 18);
    for (let px = -10; px < this.width + 20; px += personSpacing * (0.72 + Math.random() * 0.5)) {
      const headR = (this.isMobile ? 4.5 : 6.2) * (0.85 + Math.random() * 0.35);
      const shoulderW = headR * 3.1;
      const headY = crowdBase - (this.isMobile ? 20 : 28) - Math.random() * 11;
      sctx.beginPath();
      sctx.ellipse(px, crowdBase - 4, shoulderW * 0.55, headR * 3.2, 0, Math.PI, 0, false);
      sctx.fill();
      sctx.beginPath();
      sctx.arc(px, headY, headR, 0, Math.PI * 2);
      sctx.fill();
    }
  }

  public launchAt(clientX: number, clientY: number, forcedShape?: FireworkShape, customWord?: string): void {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = Math.min(this.horizonY - 40, Math.max(48, clientY - rect.top));

    this.ripples.push({
      x,
      y,
      radius: 6,
      alpha: 0.9,
      color: '#ffe066',
    });

    const shape = this.resolveShape(forcedShape ?? this.preferredShape);
    const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
    const startX = x + (Math.random() - 0.5) * 90;
    const startY = this.horizonY + 2;

    this.spawnRocket(startX, startY, x, y, shape, palette, 1.05, customWord);
  }

  public launchRandomShell(
    forcedShape?: FireworkShape,
    normalizedX?: number,
    normalizedY?: number,
    customWord?: string,
    scale = 1
  ): void {
    const shape = this.resolveShape(forcedShape ?? this.preferredShape);
    const palette = FIREWORK_PALETTES[Math.floor(Math.random() * FIREWORK_PALETTES.length)];
    const tx =
      normalizedX !== undefined
        ? this.width * normalizedX
        : this.width * (0.1 + Math.random() * 0.8);
    const ty =
      normalizedY !== undefined
        ? this.horizonY * normalizedY
        : this.horizonY * (0.16 + Math.random() * 0.44);
    const sx = tx + (Math.random() - 0.5) * Math.min(180, this.width * 0.16);
    this.spawnRocket(sx, this.horizonY + 4, tx, ty, shape, palette, scale, customWord);
  }

  public launchVolley(count = 3, forcedShape?: FireworkShape): void {
    for (let i = 0; i < count; i++) {
      window.setTimeout(() => {
        const nx = 0.15 + (i / Math.max(1, count - 1)) * 0.7 + (Math.random() - 0.5) * 0.08;
        const ny = 0.2 + Math.random() * 0.34;
        this.launchRandomShell(forcedShape, Math.max(0.08, Math.min(0.92, nx)), ny, undefined, 1.08);
      }, i * 160);
    }
  }

  public launchFountainFan(centerNormX = 0.5, jets = 7): void {
    const baseX = this.width * centerNormX;
    for (let i = 0; i < jets; i++) {
      const spread = (i - (jets - 1) / 2) / Math.max(1, (jets - 1) / 2);
      const vx = spread * (this.isMobile ? 90 : 145) + (Math.random() - 0.5) * 20;
      const vy = -(260 + Math.random() * 145 + (1 - Math.abs(spread)) * 90);
      this.rockets.push({
        x: baseX + spread * 14,
        y: this.horizonY - 2,
        vx,
        vy,
        targetX: baseX,
        targetY: this.horizonY * 0.45,
        color: i % 2 === 0 ? '#fff5cc' : '#ff9f68',
        palette: ['#fff5cc', '#ffd76a', '#ff70a6'],
        shape: 'circle',
        size: 0.7,
        isFountain: true,
        trail: [],
        age: 0,
        maxAge: 0.68 + Math.random() * 0.36,
        exploded: false,
      });
    }
    this.callbacks.onLaunch?.(0.9);
  }

  public triggerOpeningSalvo(): void {
    this.launchFountainFan(0.22, 5);
    this.launchFountainFan(0.5, 7);
    this.launchFountainFan(0.78, 5);
    window.setTimeout(() => this.launchRandomShell('willow', 0.5, 0.25, undefined, 1.25), 320);
    window.setTimeout(() => this.launchRandomShell('text', 0.5, 0.34, '2027', 1.15), 880);
    window.setTimeout(() => this.launchVolley(4, 'random'), 1350);
  }

  public triggerMidnightBarrage(): void {
    this.spawnConfettiBurst(this.isMobile ? 90 : 180);
    this.launchFountainFan(0.18, 6);
    this.launchFountainFan(0.5, 8);
    this.launchFountainFan(0.82, 6);

    const sequence: { delay: number; shape: FireworkShape; x: number; y: number; word?: string; scale?: number }[] = [
      { delay: 180, shape: 'willow', x: 0.5, y: 0.24, scale: 1.35 },
      { delay: 420, shape: 'circle', x: 0.2, y: 0.28, scale: 1.2 },
      { delay: 620, shape: 'circle', x: 0.8, y: 0.28, scale: 1.2 },
      { delay: 980, shape: 'text', x: 0.5, y: 0.28, word: 'HAPPY', scale: 1.2 },
      { delay: 1550, shape: 'text', x: 0.5, y: 0.42, word: 'NEW YEAR', scale: 1.15 },
      { delay: 2250, shape: 'text', x: 0.5, y: 0.26, word: '2027', scale: 1.3 },
      { delay: 2700, shape: 'heart', x: 0.22, y: 0.34, scale: 1.1 },
      { delay: 2880, shape: 'star', x: 0.78, y: 0.34, scale: 1.1 },
    ];
    for (const item of sequence) {
      window.setTimeout(() => {
        this.launchRandomShell(item.shape, item.x, item.y, item.word, item.scale ?? 1.1);
      }, item.delay);
    }
  }

  public spawnConfettiBurst(count = 120): void {
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 2 === 0;
      this.confetti.push({
        x: fromLeft ? this.width * (0.05 + Math.random() * 0.35) : this.width * (0.6 + Math.random() * 0.35),
        y: -20 - Math.random() * 140,
        vx: (Math.random() - 0.5) * 140,
        vy: 75 + Math.random() * 130,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        tilt: Math.random() * Math.PI,
        vTilt: 3 + Math.random() * 5,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        life: 6 + Math.random() * 5,
      });
    }
  }

  public celebrateWish(): void {
    const x = 0.28 + Math.random() * 0.44;
    const y = 0.22 + Math.random() * 0.18;
    this.launchRandomShell(Math.random() < 0.5 ? 'heart' : 'star', x, y, undefined, 1.15);
  }

  private resolveShape(shape: FireworkShape): Exclude<FireworkShape, 'random'> {
    if (shape !== 'random') return shape;
    const roll = Math.random();
    if (roll < 0.28) return 'circle';
    if (roll < 0.52) return 'willow';
    if (roll < 0.66) return 'heart';
    if (roll < 0.78) return 'star';
    if (roll < 0.89) return 'spiral';
    return 'text';
  }

  private spawnRocket(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    shape: Exclude<FireworkShape, 'random'>,
    palette: string[],
    scale: number,
    customWord?: string
  ): void {
    const duration = 0.72 + Math.random() * 0.34;
    const gravity = 280;
    const vx = (tx - sx) / duration;
    const vy = (ty - sy - 0.5 * gravity * duration * duration) / duration;

    const word =
      shape === 'text'
        ? customWord || TEXT_FIREWORK_WORDS[this.wordIndex++ % TEXT_FIREWORK_WORDS.length]
        : undefined;

    this.rockets.push({
      x: sx,
      y: sy,
      vx,
      vy,
      targetX: tx,
      targetY: ty,
      color: palette[0],
      palette,
      shape,
      textWord: word,
      size: scale,
      trail: [],
      age: 0,
      maxAge: duration,
      exploded: false,
    });

    this.callbacks.onLaunch?.(0.65 * scale);
  }

  private explode(rocket: Rocket): void {
    const { x, y, palette, shape, size } = rocket;
    const available = Math.max(0, this.maxParticles - this.particles.length);
    if (available < 24) return;

    const scale = size * (this.isMobile ? 0.76 : 1.0);
    const primary = palette[0];
    const secondary = palette[1] ?? primary;
    const accent = palette[2] ?? '#ffffff';

    // Sky flash glow & ambient horizon tint
    this.flashes.push({
      x,
      y,
      radius: 170 * scale,
      alpha: this.finaleActive ? 0.65 : 0.48,
      color: primary,
    });
    this.ambientGlowColor = primary;
    this.ambientGlowStrength = Math.min(0.32, this.ambientGlowStrength + 0.14 * scale);

    // Volumetric smoke puffs illuminated by burst color (desktop only for peak mobile FPS)
    const smokeCount = this.isMobile ? 0 : 4;
    for (let i = 0; i < smokeCount; i++) {
      this.smoke.push({
        x: x + (Math.random() - 0.5) * 40,
        y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        radius: 26 + Math.random() * 34,
        alpha: 0.14,
        decay: 0.08 + Math.random() * 0.05,
        color: primary,
      });
    }

    // Trigger subtle screen shake for grand shells or finale
    if (scale >= 1.1 || this.finaleActive || shape === 'willow') {
      this.callbacks.onShake?.(this.finaleActive ? 5.5 : shape === 'willow' ? 3.5 : 2.5);
    }
    this.callbacks.onExplode?.(Math.min(1.2, scale), this.finaleActive);

    if (shape === 'willow') {
      const count = Math.min(available, Math.floor((this.isMobile ? 95 : 165) * scale));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.08;
        const speed = (105 + Math.random() * 165) * scale;
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          color: i % 4 === 0 ? '#fff6cc' : i % 3 === 0 ? '#ffaa2b' : '#ffd76a',
          alpha: 1,
          decay: 0.28 + Math.random() * 0.2,
          size: 1.5 + Math.random() * 1.4,
          drag: 0.962,
          gravity: 118,
          flicker: true,
          willow: true,
          hoverTime: 0,
          phase: Math.random() * Math.PI * 2,
          age: 0,
        });
      }
      // Hot white inner flash core
      for (let i = 0; i < Math.min(28, available - count); i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (30 + Math.random() * 65) * scale;
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: secondary,
          alpha: 1,
          decay: 0.8 + Math.random() * 0.4,
          size: 1.8,
          drag: 0.94,
          gravity: 60,
          flicker: false,
          willow: false,
          hoverTime: 0,
          phase: 0,
          age: 0,
        });
      }
      return;
    }

    if (shape === 'circle') {
      const outer = Math.min(available, Math.floor((this.isMobile ? 75 : 135) * scale));
      for (let i = 0; i < outer; i++) {
        const angle = (Math.PI * 2 * i) / outer + (Math.random() - 0.5) * 0.05;
        const ring = i % 3 === 0 ? 0.62 : 1;
        const speed = (120 + Math.random() * 115) * scale * ring;
        const color = i % 3 === 0 ? accent : i % 2 === 0 ? primary : secondary;
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 1,
          decay: 0.48 + Math.random() * 0.28,
          size: (i % 3 === 0 ? 1.8 : 2.3) * (this.isMobile ? 0.9 : 1),
          drag: 0.955,
          gravity: 88,
          flicker: Math.random() < 0.45,
          willow: false,
          hoverTime: 0,
          phase: Math.random() * Math.PI * 2,
          strobeColor: Math.random() < 0.25 ? '#ffffff' : undefined,
          age: 0,
        });
      }
      return;
    }

    if (shape === 'heart') {
      const count = Math.min(available, Math.floor((this.isMobile ? 72 : 115) * scale));
      const heartColors = ['#ff4d6d', '#ff85a1', '#ffb3c6', '#ffe066'];
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        // Classic parametric heart pointing gracefully down
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const jitter = 0.95 + Math.random() * 0.1;
        const speedScale = 12.2 * scale * jitter;
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: hx * speedScale,
          vy: hy * speedScale,
          color: heartColors[i % heartColors.length],
          alpha: 1,
          decay: 0.42 + Math.random() * 0.18,
          size: 2.3,
          drag: 0.958,
          gravity: 44,
          flicker: true,
          willow: false,
          hoverTime: 0.14,
          phase: Math.random() * Math.PI * 2,
          age: 0,
        });
      }
      return;
    }

    if (shape === 'star') {
      const points = 5;
      const count = Math.min(available, Math.floor((this.isMobile ? 75 : 120) * scale));
      for (let i = 0; i < count; i++) {
        const frac = i / count;
        const angle = frac * Math.PI * 2 - Math.PI / 2;
        const local = (frac * points) % 1;
        const dist = local < 0.5 ? 1 - local * 1.1 : 0.45 + (local - 0.5) * 1.1;
        const speed = 225 * scale * dist * (0.94 + Math.random() * 0.12);
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: dist > 0.78 ? '#fff6cc' : primary,
          alpha: 1,
          decay: 0.45 + Math.random() * 0.2,
          size: 2.2,
          drag: 0.955,
          gravity: 54,
          flicker: true,
          willow: false,
          hoverTime: 0.12,
          phase: Math.random() * Math.PI * 2,
          age: 0,
        });
      }
      return;
    }

    if (shape === 'spiral') {
      const arms = 3;
      const count = Math.min(available, Math.floor((this.isMobile ? 84 : 138) * scale));
      for (let i = 0; i < count; i++) {
        const arm = i % arms;
        const progress = Math.floor(i / arms) / (count / arms);
        const angle = progress * Math.PI * 3.6 + (arm * Math.PI * 2) / arms;
        const speed = (38 + progress * 215) * scale;
        this.particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: palette[Math.floor(progress * palette.length) % palette.length],
          alpha: 1,
          decay: 0.42 + (1 - progress) * 0.22,
          size: 2.1,
          drag: 0.956,
          gravity: 58,
          flicker: true,
          willow: false,
          hoverTime: 0.08,
          phase: Math.random() * Math.PI * 2,
          age: 0,
        });
      }
      return;
    }

    if (shape === 'text') {
      this.explodeTextShape(x, y, rocket.textWord || '2027', palette, scale, available);
    }
  }

  private explodeTextShape(
    cx: number,
    cy: number,
    text: string,
    palette: string[],
    scale: number,
    available: number
  ): void {
    const offW = 360;
    const offH = 110;
    this.textCanvas.width = offW;
    this.textCanvas.height = offH;
    const tctx = this.textCtx;
    tctx.clearRect(0, 0, offW, offH);

    const fontSize = text.length > 7 ? 42 : text.length > 4 ? 54 : 74;
    tctx.font = `900 ${fontSize}px "Be Vietnam Pro", "Space Grotesk", sans-serif`;
    tctx.textAlign = 'center';
    tctx.textBaseline = 'middle';
    tctx.fillStyle = '#ffffff';
    tctx.fillText(text, offW / 2, offH / 2);

    const imageData = tctx.getImageData(0, 0, offW, offH).data;
    const step = this.isMobile ? 6 : 5;
    const points: { ox: number; oy: number }[] = [];

    for (let py = 0; py < offH; py += step) {
      for (let px = 0; px < offW; px += step) {
        const alpha = imageData[(py * offW + px) * 4 + 3];
        if (alpha > 150) {
          points.push({ ox: px - offW / 2, oy: py - offH / 2 });
        }
      }
    }

    const maxTextPts = Math.min(available, this.isMobile ? 160 : 280);
    const stride = Math.max(1, Math.ceil(points.length / maxTextPts));
    const speedFactor = (this.isMobile ? 1.85 : 2.5) * scale;

    for (let i = 0; i < points.length; i += stride) {
      const pt = points[i];
      const color = i % 3 === 0 ? '#fff6cc' : palette[i % palette.length];
      this.particles.push({
        x: cx + pt.ox * 0.14,
        y: cy + pt.oy * 0.14,
        prevX: cx + pt.ox * 0.14,
        prevY: cy + pt.oy * 0.14,
        vx: pt.ox * speedFactor + (Math.random() - 0.5) * 6,
        vy: pt.oy * speedFactor + (Math.random() - 0.5) * 6,
        color,
        alpha: 1,
        decay: 0.34 + Math.random() * 0.12,
        size: this.isMobile ? 1.9 : 2.35,
        drag: 0.915,
        gravity: 22,
        flicker: true,
        willow: false,
        hoverTime: 0.65,
        phase: Math.random() * Math.PI * 2,
        age: 0,
      });
    }
  }

  private update(dt: number): void {
    this.time += dt;
    this.ambientGlowStrength = Math.max(0, this.ambientGlowStrength - dt * 0.25);

    // Automatic ambient sky show (slightly calmer cadence on mobile so FPS stays locked)
    const autoInterval = this.finaleActive
      ? this.isMobile
        ? 0.44
        : 0.24
      : this.festivalActive
        ? this.isMobile
          ? 0.88
          : 0.62
        : this.isMobile
          ? 1.45
          : 1.08;
    this.autoTimer += dt;
    if (this.autoTimer >= autoInterval) {
      this.autoTimer = 0;
      const bursts =
        this.finaleActive && !this.isMobile
          ? 2
          : this.festivalActive && !this.isMobile && Math.random() < 0.35
            ? 2
            : 1;
      for (let i = 0; i < bursts; i++) {
        this.launchRandomShell(
          this.finaleActive ? 'random' : this.preferredShape,
          undefined,
          undefined,
          undefined,
          this.finaleActive ? 1.15 : 0.95 + Math.random() * 0.25
        );
      }
    }

    // Periodic dramatic waterfront V-fountains during Festival & Finale
    if (this.festivalActive || this.finaleActive) {
      this.fountainTimer += dt;
      const fInterval = this.finaleActive ? 2.6 : 6.4;
      if (this.fountainTimer >= fInterval) {
        this.fountainTimer = 0;
        const pos = this.finaleActive
          ? [0.18, 0.5, 0.82][Math.floor(Math.random() * 3)]
          : 0.2 + Math.random() * 0.6;
        this.launchFountainFan(pos, this.finaleActive ? 7 : 5);
      }
    }

    // Update glitter snow
    for (const s of this.snow) {
      s.phase += dt * 1.4;
      s.x += (s.vx + Math.sin(s.phase) * 12) * dt;
      s.y += s.vy * dt;
      if (s.y > this.height + 10) {
        s.y = -10;
        s.x = Math.random() * this.width;
      }
      if (s.x < -15) s.x = this.width + 15;
      if (s.x > this.width + 15) s.x = -15;
    }

    // Update rockets & fountain jets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += dt;
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > (r.isFountain ? 11 : 14)) r.trail.shift();

      r.vy += (r.isFountain ? 235 : 280) * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      // Fountain emits bright trailing sparks upward
      if (r.isFountain && this.particles.length < this.maxParticles) {
        this.particles.push({
          x: r.x,
          y: r.y,
          prevX: r.x,
          prevY: r.y,
          vx: (Math.random() - 0.5) * 45,
          vy: (Math.random() - 0.5) * 45 + 25,
          color: Math.random() < 0.5 ? '#fff8dc' : '#ffd166',
          alpha: 0.9,
          decay: 1.45,
          size: 1.6,
          drag: 0.94,
          gravity: 110,
          flicker: true,
          willow: false,
          hoverTime: 0,
          phase: 0,
          age: 0,
        });
      }

      if (r.age >= r.maxAge || (!r.isFountain && r.vy > 18)) {
        if (!r.isFountain) {
          this.explode(r);
        }
        this.rockets.splice(i, 1);
      }
    }

    // Update explosion particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      p.prevX = p.x;
      p.prevY = p.y;

      const dragPow = Math.pow(p.drag, dt * 60);
      p.vx *= dragPow;
      p.vy *= dragPow;

      if (p.age > p.hoverTime) {
        p.vy += p.gravity * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= p.decay * dt;

      if (p.alpha <= 0.015 || p.y > this.height + 20) {
        this.particles.splice(i, 1);
      }
    }

    // Update smoke puffs
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const sm = this.smoke[i];
      sm.x += sm.vx * dt;
      sm.y += sm.vy * dt;
      sm.radius += 18 * dt;
      sm.alpha -= sm.decay * dt;
      if (sm.alpha <= 0.005) {
        this.smoke.splice(i, 1);
      }
    }

    // Update flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.alpha -= dt * 2.2;
      f.radius += dt * 120;
      if (f.alpha <= 0.01) this.flashes.splice(i, 1);
    }

    // Update click ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.radius += dt * 110;
      rp.alpha -= dt * 1.9;
      if (rp.alpha <= 0.02) this.ripples.splice(i, 1);
    }

    // Update finale confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life -= dt;
      c.x += (c.vx + Math.sin(this.time * 2.5 + c.tilt) * 28) * dt;
      c.y += c.vy * dt;
      c.rot += c.vRot * dt;
      c.tilt += c.vTilt * dt;
      c.vx *= 0.99;
      if (c.life <= 0 || c.y > this.height + 30) {
        this.confetti.splice(i, 1);
      }
    }

    // Keep continuous festive confetti drift during active finale
    if (this.finaleActive && this.confetti.length < (this.isMobile ? 45 : 95)) {
      if (Math.random() < dt * 8) {
        this.confetti.push({
          x: Math.random() * this.width,
          y: -15,
          vx: (Math.random() - 0.5) * 40,
          vy: 55 + Math.random() * 80,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 6,
          tilt: Math.random() * Math.PI,
          vTilt: 3 + Math.random() * 4,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          life: 8,
        });
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    const isMobile = this.isMobile;

    // 1. Deep cinematic night sky backdrop (cached gradient)
    ctx.fillStyle = this.skyGrad ?? '#050a22';
    ctx.fillRect(0, 0, this.width, this.horizonY);

    // Subtle ambient colored bloom reacting to latest fireworks burst
    if (this.ambientGlowStrength > 0.015) {
      const ambGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.horizonY * 0.55,
        30,
        this.width * 0.5,
        this.horizonY * 0.55,
        Math.max(this.width, this.height) * 0.62
      );
      ambGrad.addColorStop(0, rgba(this.ambientGlowColor, this.ambientGlowStrength * 0.55));
      ambGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ambGrad;
      ctx.fillRect(0, 0, this.width, this.horizonY);
    }

    // 2. Twinkling stars (fast fillRect on mobile avoids arc tessellation overhead)
    for (const st of this.stars) {
      const tw = 0.55 + 0.45 * Math.sin(this.time * st.speed + st.phase);
      ctx.fillStyle = rgba(st.color, st.alpha * tw);
      if (isMobile) {
        const d = st.r * 2;
        ctx.fillRect(st.x, st.y, d, d);
      } else {
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Soft atmospheric smoke wisps (desktop)
    for (const sm of this.smoke) {
      const sGrad = ctx.createRadialGradient(sm.x, sm.y, 4, sm.x, sm.y, sm.radius);
      sGrad.addColorStop(0, rgba(sm.color, sm.alpha * 0.55));
      sGrad.addColorStop(0.6, rgba('#1b143b', sm.alpha * 0.35));
      sGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(sm.x, sm.y, sm.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Persistent luminous trail buffer for rockets + particles
    const tctx = this.trailCtx;
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = this.finaleActive ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.22)';
    tctx.fillRect(0, 0, this.width, this.height);

    tctx.globalCompositeOperation = 'lighter';

    // Rockets & V-fountain plumes
    for (const r of this.rockets) {
      if (r.trail.length > 1) {
        tctx.beginPath();
        tctx.moveTo(r.trail[0].x, r.trail[0].y);
        for (let j = 1; j < r.trail.length; j++) {
          tctx.lineTo(r.trail[j].x, r.trail[j].y);
        }
        tctx.strokeStyle = rgba(r.isFountain ? '#ffe6a3' : r.color, r.isFountain ? 0.92 : 0.78);
        tctx.lineWidth = r.isFountain ? 2.4 : 2.1;
        tctx.stroke();
      }
      tctx.fillStyle = '#ffffff';
      if (isMobile) {
        tctx.fillRect(r.x - 2, r.y - 2, 4, 4);
      } else {
        tctx.beginPath();
        tctx.arc(r.x, r.y, r.isFountain ? 2.3 : 2.6, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    // Sparks & weeping willow streaks
    const drawTips = !isMobile;
    const strokeBoost = isMobile ? 1.35 : 1.0;
    for (const p of this.particles) {
      const flick = p.flicker ? 0.72 + 0.28 * Math.sin(this.time * 28 + p.phase) : 1;
      const a = Math.max(0, Math.min(1, p.alpha * flick));
      const color = p.strobeColor && Math.sin(this.time * 34 + p.phase) > 0.75 ? p.strobeColor : p.color;

      tctx.strokeStyle = rgba(color, a * (p.willow ? 0.85 : 0.95));
      tctx.lineWidth = p.size * strokeBoost * (p.willow ? 1.05 : 1.0);
      tctx.beginPath();
      tctx.moveTo(p.prevX, p.prevY);
      tctx.lineTo(p.x, p.y);
      tctx.stroke();

      if (drawTips && p.alpha > 0.35 && !p.willow) {
        tctx.fillStyle = rgba('#fffdf2', a * 0.55);
        tctx.beginPath();
        tctx.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    // Composite scaled trail buffer above horizon
    const srcHorizonH = this.horizonY * this.trailScale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this.trailCanvas, 0, 0, this.trailW, srcHorizonH, 0, 0, this.width, this.horizonY);

    // Burst flash blooms
    for (const f of this.flashes) {
      const fg = ctx.createRadialGradient(f.x, f.y, 4, f.x, f.y, f.radius);
      fg.addColorStop(0, rgba('#ffffff', f.alpha * 0.85));
      fg.addColorStop(0.28, rgba(f.color, f.alpha * 0.45));
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Shimmering dark water plane with REAL-TIME rippled fireworks reflection!
    const waterHeight = this.height - this.horizonY;
    ctx.fillStyle = this.waterGrad ?? '#07091e';
    ctx.fillRect(0, this.horizonY, this.width, waterHeight);

    // Mirror active firework trail canvas inverted onto water with gentle ripple waves
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, this.horizonY, this.width, waterHeight);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.42;

    const sliceH = isMobile ? 20 : 8;
    const reflectSrcH = Math.min(this.horizonY, waterHeight * 2.1);
    for (let dy = 0; dy < waterHeight; dy += sliceH) {
      const progress = dy / Math.max(1, waterHeight);
      const srcY = (this.horizonY - (dy / waterHeight) * reflectSrcH - sliceH) * this.trailScale;
      if (srcY < 0) continue;
      const waveOffset = Math.sin(this.time * 3.1 + dy * 0.14) * (2.2 + progress * 6.5);
      ctx.drawImage(
        this.trailCanvas,
        0,
        srcY,
        this.trailW,
        sliceH * this.trailScale,
        waveOffset,
        this.horizonY + dy,
        this.width,
        sliceH + 0.8
      );
    }

    // Subtle shimmer of latest ambient glow across the river
    if (this.ambientGlowStrength > 0.015) {
      const wGlow = ctx.createRadialGradient(
        this.width * 0.5,
        this.horizonY + 14,
        10,
        this.width * 0.5,
        this.horizonY + 14,
        this.width * 0.48
      );
      wGlow.addColorStop(0, rgba(this.ambientGlowColor, this.ambientGlowStrength * 0.68));
      wGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wGlow;
      ctx.fillRect(0, this.horizonY, this.width, waterHeight);
    }
    ctx.restore();

    // 6. Crisp city skyline silhouette & waterfront crowd overlay
    ctx.drawImage(this.skylineCanvas, 0, 0);

    // 7. Drifting stardust / glitter snow ("tuyết kim tuyến")
    for (const s of this.snow) {
      const tw = 0.5 + 0.5 * Math.sin(s.phase * 2.4);
      ctx.fillStyle = rgba(s.color, s.alpha * tw);
      if (isMobile) {
        const d = s.size * 1.9;
        ctx.fillRect(s.x, s.y, d, d);
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. Click ripples
    for (const rp of this.ripples) {
      ctx.strokeStyle = rgba(rp.color, rp.alpha);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 9. Metallic tumbling confetti ribbons during Midnight Finale
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      const scaleX = Math.cos(c.tilt);
      ctx.scale(scaleX, 1);
      ctx.fillStyle = c.color;
      ctx.globalAlpha = Math.min(1, c.life * 0.6);
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }
}
