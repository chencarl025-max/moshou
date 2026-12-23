import Phaser from 'phaser';
import { COLORS } from './types';

export class InkVfx {
  private static readonly MAX_INK_DROPS = 180;
  private static readonly MAX_GROUND_STAINS = 40;

  private scene: Phaser.Scene;
  private texturesReady = false;
  private lastHitSplatterTime = 0;
  private activeInkDrops = 0;
  private groundStains: Array<{ obj: Phaser.GameObjects.Graphics; fading?: boolean }> = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.ensureTextures();
  }

  private reserveInkDrops(requested: number): number {
    const avail = Math.max(0, InkVfx.MAX_INK_DROPS - this.activeInkDrops);
    const granted = Math.min(requested, avail);
    this.activeInkDrops += granted;
    return granted;
  }

  private releaseInkDrops(count: number): void {
    this.activeInkDrops = Math.max(0, this.activeInkDrops - count);
  }

  public spawnGroundDeathStain(x: number, y: number, radius = 16, isBoss = false): void {
    const stain = this.scene.add.graphics();
    stain.setDepth(7);
    const r = isBoss ? radius * 1.65 : radius;
    stain.fillStyle(COLORS.INK_DEEP, isBoss ? 0.24 : 0.15);
    stain.fillEllipse(x, y + 6, r * 2.1, r * 1.15);
    stain.fillStyle(COLORS.INK_MID, isBoss ? 0.18 : 0.11);
    stain.fillCircle(x + (Math.random() - 0.5) * r * 0.8, y + 5 + (Math.random() - 0.5) * r * 0.4, r * 0.65);
    if (isBoss) {
      stain.fillStyle(COLORS.VERMILION, 0.18);
      stain.fillCircle(x - r * 0.35, y + 4, r * 0.42);
    }

    const entry = { obj: stain, fading: false };
    this.groundStains.push(entry);

    // Enforce max 40 ground ink stains: smoothly fade out oldest when exceeded
    while (this.groundStains.length > InkVfx.MAX_GROUND_STAINS) {
      const oldest = this.groundStains.shift();
      if (oldest && !oldest.fading && oldest.obj.active) {
        oldest.fading = true;
        this.scene.tweens.add({
          targets: oldest.obj,
          alpha: 0,
          duration: 450,
          ease: 'Quad.easeOut',
          onComplete: () => {
            if (oldest.obj.active) oldest.obj.destroy();
          },
        });
      }
    }
  }

  private ensureTextures(): void {
    if (this.texturesReady) return;
    this.texturesReady = true;

    // 1. Organic ink-bloom splatter texture
    if (!this.scene.textures.exists('vfx_ink_bloom')) {
      const size = 160;
      const canvasTex = this.scene.textures.createCanvas('vfx_ink_bloom', size, size);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const cx = size / 2;
        const cy = size / 2;

        // Soft outer bleed
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 68);
        grad.addColorStop(0, 'rgba(24, 23, 21, 0.72)');
        grad.addColorStop(0.45, 'rgba(35, 33, 30, 0.45)');
        grad.addColorStop(0.75, 'rgba(60, 56, 52, 0.16)');
        grad.addColorStop(1, 'rgba(60, 56, 52, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 68, 0, Math.PI * 2);
        ctx.fill();

        // Organic ink lobes
        const lobes = [
          { x: 16, y: -12, r: 24 },
          { x: -18, y: 10, r: 22 },
          { x: 8, y: 20, r: 19 },
          { x: -12, y: -18, r: 20 },
          { x: 26, y: 8, r: 14 },
          { x: -24, y: -6, r: 15 },
        ];
        for (const l of lobes) {
          const lg = ctx.createRadialGradient(cx + l.x, cy + l.y, 2, cx + l.x, cy + l.y, l.r);
          lg.addColorStop(0, 'rgba(28, 26, 24, 0.55)');
          lg.addColorStop(0.7, 'rgba(42, 40, 36, 0.25)');
          lg.addColorStop(1, 'rgba(42, 40, 36, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(cx + l.x, cy + l.y, l.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Tiny satellite ink droplets
        const drops = [
          [44, -22, 4.5],
          [-42, -26, 3.8],
          [38, 34, 5.2],
          [-36, 36, 4.0],
          [52, 4, 3.0],
          [-48, 8, 3.5],
          [12, -46, 3.5],
          [-8, 48, 3.2],
        ];
        ctx.fillStyle = 'rgba(28, 26, 24, 0.62)';
        for (const [dx, dy, r] of drops) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        canvasTex.refresh();
      }
    }

    // 2. Vermilion seal-script 「镇」 stamp texture
    if (!this.scene.textures.exists('vfx_seal_zhen')) {
      const size = 128;
      const canvasTex = this.scene.textures.createCanvas('vfx_seal_zhen', size, size);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        // Vermilion square seal with carved antique border
        ctx.save();
        ctx.translate(size / 2, size / 2);

        // Subtle vermilion wash glow behind stamp
        const glow = ctx.createRadialGradient(0, 0, 18, 0, 0, 60);
        glow.addColorStop(0, 'rgba(200, 60, 43, 0.28)');
        glow.addColorStop(1, 'rgba(200, 60, 43, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 60, 0, Math.PI * 2);
        ctx.fill();

        // Outer stamp square
        ctx.fillStyle = 'rgba(200, 60, 43, 0.92)';
        this.roundRect(ctx, -38, -38, 76, 76, 8);
        ctx.fill();

        // Inner carved frame cutout (paper color tint)
        ctx.strokeStyle = 'rgba(246, 239, 226, 0.9)';
        ctx.lineWidth = 3;
        this.roundRect(ctx, -32, -32, 64, 64, 4);
        ctx.stroke();

        // Carved character 「镇」 in bold serif
        ctx.fillStyle = '#F8F2E6';
        ctx.font = '900 44px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('镇', 0, 2);

        // Subtle distressed stone texture speckles
        ctx.fillStyle = 'rgba(245, 239, 226, 0.22)';
        for (let i = 0; i < 18; i++) {
          const sx = ((i * 37) % 68) - 34;
          const sy = ((i * 53) % 68) - 34;
          ctx.fillRect(sx, sy, 2.5, 2);
        }

        ctx.restore();
        canvasTex.refresh();
      }
    }

    // 3. Brush-stroke projectile texture
    if (!this.scene.textures.exists('vfx_brush_dart')) {
      const w = 64;
      const h = 24;
      const canvasTex = this.scene.textures.createCanvas('vfx_brush_dart', w, h);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const grad = ctx.createLinearGradient(0, h / 2, w, h / 2);
        grad.addColorStop(0, 'rgba(30, 29, 27, 0)');
        grad.addColorStop(0.4, 'rgba(30, 29, 27, 0.72)');
        grad.addColorStop(1, 'rgba(18, 17, 15, 1)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(4, h / 2);
        ctx.quadraticCurveTo(w * 0.65, 3, w - 2, h / 2);
        ctx.quadraticCurveTo(w * 0.65, h - 3, 4, h / 2);
        ctx.closePath();
        ctx.fill();
        canvasTex.refresh();
      }
    }

    // 4. Emperor 「帝」 and Imperial 「敕」 seal textures
    this.ensureSealGlyphTexture('vfx_seal_di', '帝', 'rgba(182, 38, 24, 0.94)', 'rgba(246, 216, 140, 0.92)');
    this.ensureSealGlyphTexture('vfx_seal_chi', '敕', 'rgba(182, 139, 76, 0.94)', 'rgba(251, 245, 233, 0.94)');
  }

  private ensureSealGlyphTexture(key: string, glyph: string, fillCol: string, strokeCol: string): void {
    if (this.scene.textures.exists(key)) return;
    const size = 128;
    const canvasTex = this.scene.textures.createCanvas(key, size, size);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    ctx.save();
    ctx.translate(size / 2, size / 2);

    const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 62);
    glow.addColorStop(0, fillCol);
    glow.addColorStop(1, 'rgba(200, 60, 43, 0)');
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = fillCol;
    this.roundRect(ctx, -40, -40, 80, 80, 8);
    ctx.fill();

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 3.2;
    this.roundRect(ctx, -33, -33, 66, 66, 4);
    ctx.stroke();

    ctx.fillStyle = '#FBF6EC';
    ctx.font = '900 46px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, 0, 2);

    ctx.restore();
    canvasTex.refresh();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /** Soft ink-bloom splatter on the Xuan paper when an enemy is defeated */
  public spawnInkBloom(x: number, y: number, scale = 1): void {
    const img = this.scene.add.image(x, y, 'vfx_ink_bloom');
    img.setDepth(6);
    img.setRotation(Math.random() * Math.PI * 2);
    img.setScale(0.28 * scale);
    img.setAlpha(0.82);

    this.scene.tweens.add({
      targets: img,
      scale: 0.92 * scale,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: img,
          scale: 1.08 * scale,
          alpha: 0,
          duration: 2100,
          ease: 'Sine.easeIn',
          onComplete: () => img.destroy(),
        });
      },
    });
  }

  /** Concentric ink ripples from 端砚池 */
  public spawnInkRipple(x: number, y: number, maxRadius: number): void {
    for (let i = 0; i < 2; i++) {
      const ring = this.scene.add.graphics();
      ring.setDepth(7);
      const state = { r: 16, a: 0.65 - i * 0.16 };

      this.scene.tweens.add({
        targets: state,
        r: maxRadius,
        a: 0,
        delay: i * 110,
        duration: 620,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          ring.clear();
          ring.lineStyle(3.5 - i, COLORS.INK_DEEP, state.a);
          ring.strokeCircle(x, y, state.r);
          ring.lineStyle(1.5, COLORS.INK_MID, state.a * 0.55);
          ring.strokeCircle(x, y, state.r * 0.86);
        },
        onComplete: () => ring.destroy(),
      });
    }
  }

  /** Heavy vermilion seal slam from above with 「镇」 stamp */
  public spawnSealStamp(x: number, y: number, splashRadius: number, onImpact?: () => void): void {
    // Falling shadow indicator
    const shadow = this.scene.add.ellipse(x, y + 6, 36, 16, COLORS.VERMILION, 0.25);
    shadow.setDepth(18);

    // Falling seal sprite
    const falling = this.scene.add.image(x, y - 150, 'tower_seal');
    falling.setDepth(35);
    falling.setScale(0.26);
    falling.setAlpha(0.95);

    this.scene.tweens.add({
      targets: falling,
      y: y - 10,
      scale: 0.34,
      duration: 185,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        falling.destroy();
        shadow.destroy();
        onImpact?.();

        // Crisp camera thud
        this.scene.cameras.main.shake(145, 0.0046);
        this.spawnHitInkSplatter(x, y, COLORS.VERMILION, true);

        // Stamp 「镇」 onto the Xuan paper
        const stamp = this.scene.add.image(x, y, 'vfx_seal_zhen');
        stamp.setDepth(12);
        stamp.setScale(1.18);
        stamp.setAlpha(0.96);
        stamp.setRotation((Math.random() - 0.5) * 0.16);

        this.scene.tweens.add({
          targets: stamp,
          scale: 0.92,
          duration: 140,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.scene.tweens.add({
              targets: stamp,
              alpha: 0,
              delay: 850,
              duration: 550,
              ease: 'Sine.easeIn',
              onComplete: () => stamp.destroy(),
            });
          },
        });

        // Radiating vermilion & thick-ink shockwave rings
        for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
          const shock = this.scene.add.graphics();
          shock.setDepth(11);
          const st = { r: 20, a: 0.9 - ringIdx * 0.22 };
          this.scene.tweens.add({
            targets: st,
            r: splashRadius * (1 + ringIdx * 0.14),
            a: 0,
            delay: ringIdx * 65,
            duration: 380,
            ease: 'Quad.easeOut',
            onUpdate: () => {
              shock.clear();
              shock.lineStyle(4.5 - ringIdx * 1.4, ringIdx === 0 ? COLORS.VERMILION : COLORS.INK_DEEP, st.a);
              shock.strokeCircle(x, y, st.r);
              shock.lineStyle(2, COLORS.INK_DEEP, st.a * 0.55);
              shock.strokeCircle(x, y, st.r * 0.78);
            },
            onComplete: () => shock.destroy(),
          });
        }
      },
    });
  }

  /** Celadon wind wave fan cone from 水墨扇 */
  public spawnFanWindWave(
    x: number,
    y: number,
    angle: number,
    range: number,
    coneAngle: number
  ): void {
    const g = this.scene.add.graphics();
    g.setDepth(19);
    const state = { progress: 0.12, alpha: 0.85 };

    this.scene.tweens.add({
      targets: state,
      progress: 1.0,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        const rOuter = range * state.progress;
        const half = coneAngle * 0.5;

        // Soft celadon fill arc
        g.fillStyle(COLORS.CELADON, state.alpha * 0.22);
        g.slice(x, y, rOuter, angle - half, angle + half, false);
        g.fillPath();

        // Three concentric celadon wind arcs
        for (let k = 0; k < 3; k++) {
          const rk = Math.max(14, rOuter - k * 20);
          g.lineStyle(3.2 - k * 0.7, COLORS.CELADON, state.alpha * (0.95 - k * 0.22));
          g.beginPath();
          g.arc(x, y, rk, angle - half * (0.95 - k * 0.1), angle + half * (0.95 - k * 0.1), false);
          g.strokePath();
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** Ink burst ring when building or upgrading a tower */
  public spawnBuildEffect(x: number, y: number, color = COLORS.INK_DEEP): void {
    const g = this.scene.add.graphics();
    g.setDepth(22);
    const st = { r: 18, a: 0.8 };
    this.scene.tweens.add({
      targets: st,
      r: 56,
      a: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(3, color, st.a);
        g.strokeCircle(x, y, st.r);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** Floating Chinese serif popup text */
  public spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color = '#1E1D1B',
    fontSize = 15
  ): void {
    const txt = this.scene.add.text(x, y, text, {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: `${fontSize}px`,
      fontStyle: 'bold',
      color,
      stroke: '#F5EFE2',
      strokeThickness: 3,
    });
    txt.setOrigin(0.5);
    txt.setDepth(45);

    this.scene.tweens.add({
      targets: txt,
      y: y - 28,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  /** Skill 1 「点墨成兵」: calligraphic summoning glyph burst */
  public spawnSwordsmanSummon(x: number, y: number): void {
    this.spawnInkBloom(x, y, 0.9);
    const g = this.scene.add.graphics();
    g.setDepth(23);
    const st = { r: 12, a: 0.9 };
    this.scene.tweens.add({
      targets: st,
      r: 58,
      a: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(3, COLORS.VERMILION, st.a);
        g.strokeCircle(x, y, st.r);
        g.lineStyle(1.8, COLORS.INK_DEEP, st.a * 0.7);
        g.strokeCircle(x, y, st.r * 0.72);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** Ink-crescent melee slash arc for 水墨剑客 */
  public spawnSwordSlash(x: number, y: number, angle: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(30);
    const st = { prog: 0.15, a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      prog: 1,
      a: 0,
      duration: 210,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        g.clear();
        const r = 18 + st.prog * 14;
        g.lineStyle(4.2 - st.prog * 2, COLORS.INK_DEEP, st.a);
        g.beginPath();
        g.arc(x, y, r, angle - 0.95, angle + 0.95, false);
        g.strokePath();
        g.lineStyle(2, COLORS.VERMILION, st.a * 0.75);
        g.beginPath();
        g.arc(x, y, r - 4, angle - 0.65, angle + 0.65, false);
        g.strokePath();
      },
      onComplete: () => g.destroy(),
    });
  }

  /** Skill 2 「泼墨天降」: large vermilion & thick-ink heavenly thunder strike */
  public spawnHeavenlyThunder(
    x: number,
    y: number,
    radius: number,
    onImpact?: () => void
  ): void {
    // 1. Brief sky-darkening ink wash flash
    const skyFlash = this.scene.add.circle(x, y, radius * 1.1, COLORS.VERMILION, 0.24);
    skyFlash.setDepth(34);
    this.scene.tweens.add({
      targets: skyFlash,
      alpha: 0,
      scale: 1.3,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => skyFlash.destroy(),
    });

    // 2. Jagged thick-ink & vermilion lightning bolts from sky
    const boltGfx = this.scene.add.graphics();
    boltGfx.setDepth(38);
    const bolts: Array<Array<{ x: number; y: number }>> = [];
    for (let b = 0; b < 3; b++) {
      const pts: Array<{ x: number; y: number }> = [];
      const startX = x + (b - 1) * 46 + (Math.random() - 0.5) * 26;
      const startY = Math.max(-40, y - 420);
      const endX = x + (b - 1) * 28;
      const endY = y + (b === 1 ? 0 : (Math.random() - 0.5) * 26);
      const steps = 9;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const jitter = s === 0 || s === steps ? 0 : (Math.random() - 0.5) * 44;
        pts.push({
          x: startX + (endX - startX) * t + jitter,
          y: startY + (endY - startY) * t,
        });
      }
      bolts.push(pts);
    }

    const boltState = { a: 1 };
    const drawBolts = () => {
      boltGfx.clear();
      bolts.forEach((pts, idx) => {
        const isMain = idx === 1;
        // Outer vermilion glow
        boltGfx.lineStyle(isMain ? 12 : 7, COLORS.VERMILION, boltState.a * 0.55);
        boltGfx.beginPath();
        pts.forEach((p, i) => (i === 0 ? boltGfx.moveTo(p.x, p.y) : boltGfx.lineTo(p.x, p.y)));
        boltGfx.strokePath();

        // Core thick ink lightning
        boltGfx.lineStyle(isMain ? 5 : 3, COLORS.INK_DEEP, boltState.a * 0.95);
        boltGfx.beginPath();
        pts.forEach((p, i) => (i === 0 ? boltGfx.moveTo(p.x, p.y) : boltGfx.lineTo(p.x, p.y)));
        boltGfx.strokePath();

        // Bright rice-paper inner core on main bolt
        if (isMain) {
          boltGfx.lineStyle(2, 0xfbf6ec, boltState.a * 0.9);
          boltGfx.beginPath();
          pts.forEach((p, i) => (i === 0 ? boltGfx.moveTo(p.x, p.y) : boltGfx.lineTo(p.x, p.y)));
          boltGfx.strokePath();
        }
      });
    };
    drawBolts();

    this.scene.tweens.add({
      targets: boltState,
      a: 0,
      duration: 360,
      ease: 'Quad.easeOut',
      onUpdate: drawBolts,
      onComplete: () => boltGfx.destroy(),
    });

    // Immediate impact trigger
    onImpact?.();
    this.scene.cameras.main.shake(260, 0.0085);

    // 3. Massive ink-bloom splatter + satellite ink splashes
    this.spawnInkBloom(x, y, 2.25);
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + Math.random() * 0.5;
      const dist = radius * (0.45 + Math.random() * 0.35);
      this.spawnInkBloom(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, 0.95);
    }

    // 4. Concentric vermilion & ink shockwave rings
    for (let i = 0; i < 2; i++) {
      const ring = this.scene.add.graphics();
      ring.setDepth(13);
      const st = { r: 24, a: 0.92 - i * 0.18 };
      this.scene.tweens.add({
        targets: st,
        r: radius * (1.06 + i * 0.12),
        a: 0,
        delay: i * 80,
        duration: 520,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          ring.clear();
          ring.lineStyle(5 - i * 1.5, COLORS.VERMILION, st.a);
          ring.strokeCircle(x, y, st.r);
          ring.lineStyle(2.5, COLORS.INK_DEEP, st.a * 0.65);
          ring.strokeCircle(x, y, st.r * 0.84);
        },
        onComplete: () => ring.destroy(),
      });
    }

    // 5. Bold vermilion 「雷」 stamp burst at center
    const leiTxt = this.scene.add.text(x, y, '雷', {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '54px',
      fontStyle: 'bold',
      color: '#C83C2B',
      stroke: '#F6EFE2',
      strokeThickness: 6,
    });
    leiTxt.setOrigin(0.5);
    leiTxt.setDepth(39);
    leiTxt.setScale(1.4);
    this.scene.tweens.add({
      targets: leiTxt,
      scale: 0.95,
      duration: 160,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: leiTxt,
          alpha: 0,
          y: y - 18,
          delay: 420,
          duration: 450,
          ease: 'Sine.easeIn',
          onComplete: () => leiTxt.destroy(),
        });
      },
    });
  }

  /** Dramatic calligraphy ring burst when evolving to a Tier-4 form */
  public spawnEvolutionBurst(x: number, y: number, accentColor: number, label: string): void {
    for (let i = 0; i < 2; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(26);
      const st = { r: 22, a: 0.95 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: 76 + i * 18,
        a: 0,
        delay: i * 85,
        duration: 500,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.lineStyle(4 - i * 1.2, accentColor, st.a);
          g.strokeCircle(x, y, st.r);
          g.lineStyle(1.8, COLORS.GOLD_SEAL, st.a * 0.8);
          g.strokeCircle(x, y, st.r * 0.8);
        },
        onComplete: () => g.destroy(),
      });
    }
    this.spawnFloatingText(x, y - 48, `进阶 · ${label}`, '#C83C2B', 16);
  }

  /** 狂草剑仙「连笔破阵」: 5 fan-spread calligraphic sword-qi arcs */
  public spawnSwordFanWave(x: number, y: number, baseAngle: number, range: number): void {
    const offsets = [-0.42, -0.21, 0, 0.21, 0.42];
    for (const off of offsets) {
      const ang = baseAngle + off;
      const g = this.scene.add.graphics();
      g.setDepth(29);
      const st = { t: 0.1, a: 0.95 };
      this.scene.tweens.add({
        targets: st,
        t: 1,
        a: 0,
        duration: 320,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          const dist = range * st.t;
          const cx = x + Math.cos(ang) * dist;
          const cy = y + Math.sin(ang) * dist;
          g.lineStyle(5, COLORS.INK_DEEP, st.a);
          g.beginPath();
          g.arc(cx, cy, 18, ang - 0.85, ang + 0.85, false);
          g.strokePath();
          g.lineStyle(2.4, COLORS.VERMILION, st.a * 0.88);
          g.beginPath();
          g.arc(cx, cy, 14, ang - 0.65, ang + 0.65, false);
          g.strokePath();
        },
        onComplete: () => g.destroy(),
      });
    }
  }

  /** 篆书重锋: heavy antique-gold & obsidian brush-lance snipe beam */
  public spawnSealScriptBeam(x0: number, y0: number, x1: number, y1: number, isExecute = false): void {
    const g = this.scene.add.graphics();
    g.setDepth(29);
    const st = { a: 1 };
    const draw = () => {
      g.clear();
      g.lineStyle(isExecute ? 10 : 7, COLORS.GOLD_SEAL, st.a * 0.45);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.strokePath();

      g.lineStyle(isExecute ? 5 : 3.5, COLORS.INK_DEEP, st.a * 0.95);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.strokePath();

      if (isExecute) {
        g.lineStyle(2.2, COLORS.VERMILION, st.a);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.strokePath();
      }
    };
    draw();
    this.scene.tweens.add({
      targets: st,
      a: 0,
      duration: isExecute ? 340 : 230,
      ease: 'Quad.easeOut',
      onUpdate: draw,
      onComplete: () => g.destroy(),
    });

    // Impact shatter ring
    const ring = this.scene.add.graphics();
    ring.setDepth(28);
    const rs = { r: 8, a: 0.9 };
    this.scene.tweens.add({
      targets: rs,
      r: isExecute ? 42 : 26,
      a: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        ring.clear();
        ring.lineStyle(3, isExecute ? COLORS.VERMILION : COLORS.GOLD_SEAL, rs.a);
        ring.strokeCircle(x1, y1, rs.r);
      },
      onComplete: () => ring.destroy(),
    });

    if (isExecute) {
      this.spawnFloatingText(x1, y1 - 28, '一字勾决！', '#C83C2B', 16);
    }
  }

  /** 玄墨沼泽: dark obsidian-indigo swamp ripple with eerie celadon mist */
  public spawnSwampRipple(x: number, y: number, maxRadius: number): void {
    for (let i = 0; i < 2; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(7);
      const st = { r: 18, a: 0.7 - i * 0.18 };
      this.scene.tweens.add({
        targets: st,
        r: maxRadius,
        a: 0,
        delay: i * 120,
        duration: 680,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.fillStyle(COLORS.INDIGO_SWAMP, st.a * 0.14);
          g.fillCircle(x, y, st.r);
          g.lineStyle(3.8 - i, COLORS.INK_DEEP, st.a);
          g.strokeCircle(x, y, st.r);
          g.lineStyle(2, COLORS.CELADON, st.a * 0.72);
          g.strokeCircle(x, y, st.r * 0.85);
        },
        onComplete: () => g.destroy(),
      });
    }
  }

  /** 沧溟龙砚: grand celadon-and-ink dragon shockwave */
  public spawnDragonWave(x: number, y: number, maxRadius: number): void {
    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(8);
      const st = { r: 22, a: 0.85 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: maxRadius,
        a: 0,
        delay: i * 90,
        duration: 620,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.lineStyle(4.5 - i, i === 1 ? COLORS.CELADON : COLORS.INK_DEEP, st.a);
          g.strokeCircle(x, y, st.r);
          if (i === 0) {
            g.lineStyle(2, COLORS.GOLD_SEAL, st.a * 0.65);
            g.strokeCircle(x, y, st.r * 0.92);
          }
        },
        onComplete: () => g.destroy(),
      });
    }
  }

  /** 沧溟龙砚「墨龙吞噬」: spiraling ink-dragon vortex */
  public spawnDragonDevour(x: number, y: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(35);
    const st = { rot: 0, r: 54, a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      rot: Math.PI * 3.5,
      r: 8,
      a: 0,
      duration: 520,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        g.clear();
        g.lineStyle(5, COLORS.INK_DEEP, st.a);
        g.beginPath();
        g.arc(x, y, st.r, st.rot, st.rot + Math.PI * 1.3, false);
        g.strokePath();
        g.lineStyle(3, COLORS.CELADON, st.a * 0.9);
        g.beginPath();
        g.arc(x, y, st.r * 0.72, st.rot + Math.PI, st.rot + Math.PI * 2.3, false);
        g.strokePath();
      },
      onComplete: () => g.destroy(),
    });
    this.spawnInkBloom(x, y, 1.5);
    this.spawnFloatingText(x, y - 34, '墨龙吞噬！', '#2E5C54', 17);
  }

  /** 镇岳帝玺 & 御前金印: Tier-4 enhanced seal slams */
  public spawnTier4SealStamp(
    x: number,
    y: number,
    splashRadius: number,
    variant: 'emperor' | 'gold',
    onImpact?: () => void
  ): void {
    const isEmperor = variant === 'emperor';
    const texKey = isEmperor ? 'tower_seal_emperor' : 'tower_seal_gold';
    const glyphKey = isEmperor ? 'vfx_seal_di' : 'vfx_seal_chi';
    const ringCol = isEmperor ? COLORS.VERMILION : COLORS.GOLD_SEAL;

    const shadow = this.scene.add.ellipse(x, y + 6, 44, 20, ringCol, 0.3);
    shadow.setDepth(18);

    const falling = this.scene.add.image(x, y - 165, texKey);
    falling.setDepth(35);
    falling.setScale(0.32);
    falling.setAlpha(0.96);

    this.scene.tweens.add({
      targets: falling,
      y: y - 10,
      scale: 0.42,
      duration: 185,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        falling.destroy();
        shadow.destroy();
        onImpact?.();

        this.scene.cameras.main.shake(isEmperor ? 160 : 110, isEmperor ? 0.005 : 0.003);

        const stamp = this.scene.add.image(x, y, glyphKey);
        stamp.setDepth(12);
        stamp.setScale(isEmperor ? 1.3 : 1.15);
        stamp.setAlpha(0.96);
        stamp.setRotation((Math.random() - 0.5) * 0.12);

        this.scene.tweens.add({
          targets: stamp,
          scale: isEmperor ? 1.05 : 0.95,
          duration: 140,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.scene.tweens.add({
              targets: stamp,
              alpha: 0,
              delay: 900,
              duration: 550,
              ease: 'Sine.easeIn',
              onComplete: () => stamp.destroy(),
            });
          },
        });

        const shock = this.scene.add.graphics();
        shock.setDepth(11);
        const st = { r: 24, a: 0.92 };
        this.scene.tweens.add({
          targets: st,
          r: splashRadius,
          a: 0,
          duration: 400,
          ease: 'Quad.easeOut',
          onUpdate: () => {
            shock.clear();
            shock.lineStyle(5, ringCol, st.a);
            shock.strokeCircle(x, y, st.r);
            shock.lineStyle(2.5, COLORS.GOLD_SEAL, st.a * 0.7);
            shock.strokeCircle(x, y, st.r * 0.78);
          },
          onComplete: () => shock.destroy(),
        });
      },
    });
  }

  /** 青鸾飓风「回风卷雪」: spinning celadon tornado vortex */
  public spawnTornadoVortex(x: number, y: number, radius: number, durationMs = 1200): void {
    const g = this.scene.add.graphics();
    g.setDepth(31);
    const st = { rot: 0, a: 0.9 };
    this.scene.tweens.add({
      targets: st,
      rot: Math.PI * 6,
      a: 0,
      duration: durationMs,
      ease: 'Sine.easeIn',
      onUpdate: () => {
        g.clear();
        g.fillStyle(COLORS.CELADON, st.a * 0.14);
        g.fillCircle(x, y, radius);
        for (let ring = 0; ring < 3; ring++) {
          const r = radius * (0.35 + ring * 0.3);
          const a0 = st.rot * (ring % 2 === 0 ? 1 : -1.2) + ring * 1.4;
          g.lineStyle(3.5 - ring * 0.6, ring === 2 ? COLORS.INK_DEEP : COLORS.CELADON, st.a * 0.85);
          g.beginPath();
          g.arc(x, y, r, a0, a0 + Math.PI * 1.25, false);
          g.strokePath();
        }
      },
      onComplete: () => g.destroy(),
    });
    this.spawnFloatingText(x, y - 34, '回风卷雪！', '#2E5C54', 15);
  }

  /** 画境折扇「缩地成寸」: scroll portal warp arc */
  public spawnScrollTeleport(fromX: number, fromY: number, toX: number, toY: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(32);
    const st = { a: 0.92, r: 10 };
    this.scene.tweens.add({
      targets: st,
      a: 0,
      r: 34,
      duration: 460,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(2.6, COLORS.GOLD_SEAL, st.a);
        g.strokeCircle(fromX, fromY, st.r);
        g.lineStyle(2.6, COLORS.CELADON, st.a);
        g.strokeCircle(toX, toY, st.r * 0.85);
        g.lineStyle(2, COLORS.CELADON, st.a * 0.65);
        g.beginPath();
        g.moveTo(fromX, fromY);
        g.lineTo(toX, toY);
        g.strokePath();
      },
      onComplete: () => g.destroy(),
    });
    this.spawnFloatingText(fromX, fromY - 24, '缩地成寸', '#2E5C54', 13);
  }

  /** 招魂墨师: pale celadon-green ink healing wave */
  public spawnHealWave(x: number, y: number, radius: number): void {
    for (let i = 0; i < 2; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(19);
      const st = { r: 16, a: 0.85 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: radius,
        a: 0,
        delay: i * 100,
        duration: 540,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.fillStyle(0x52a886, st.a * 0.14);
          g.fillCircle(x, y, st.r);
          g.lineStyle(3.2 - i, 0x3b8e6e, st.a);
          g.strokeCircle(x, y, st.r);
          g.lineStyle(1.6, COLORS.CELADON, st.a * 0.85);
          g.strokeCircle(x, y, st.r * 0.82);
        },
        onComplete: () => g.destroy(),
      });
    }
    this.spawnFloatingText(x, y - 34, '夫诸水波', '#2E7D60', 13);
  }

  /** 九尾墨狐: forced reveal burst */
  public spawnRevealBurst(x: number, y: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(34);
    const st = { r: 10, a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      r: 42,
      a: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(3, COLORS.VERMILION, st.a);
        g.strokeCircle(x, y, st.r);
        g.lineStyle(1.8, COLORS.GOLD_SEAL, st.a * 0.8);
        g.strokeCircle(x, y, st.r * 0.68);
      },
      onComplete: () => g.destroy(),
    });
    this.spawnFloatingText(x, y - 32, '破隐显形！', '#C83C2B', 14);
  }

  /** 饕餮: gluttonous devour heal burst */
  public spawnTaotieDevour(x: number, y: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(34);
    const st = { r: 44, a: 0.92 };
    this.scene.tweens.add({
      targets: st,
      r: 10,
      a: 0,
      duration: 360,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        g.clear();
        g.lineStyle(3.5, COLORS.VERMILION, st.a);
        g.strokeCircle(x, y, st.r);
        g.lineStyle(2, COLORS.GOLD_SEAL, st.a * 0.75);
        g.strokeCircle(x, y, st.r * 0.72);
      },
      onComplete: () => g.destroy(),
    });
    this.spawnFloatingText(x, y - 40, '贪食回血！', '#C83C2B', 14);
  }

  /** 刑天: <50% HP vermilion berserk eruption */
  public spawnXingtianBerserk(x: number, y: number): void {
    this.scene.cameras.main.shake(260, 0.0085);
    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(36);
      const st = { r: 24, a: 0.96 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: 160 + i * 28,
        a: 0,
        delay: i * 80,
        duration: 540,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.lineStyle(5 - i * 1.2, i === 1 ? COLORS.GOLD_SEAL : COLORS.VERMILION, st.a);
          g.strokeCircle(x, y, st.r);
        },
        onComplete: () => g.destroy(),
      });
    }

    const txt = this.scene.add.text(x, y - 56, '刑天狂暴！', {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#C83C2B',
      stroke: '#F6EFE2',
      strokeThickness: 5,
    });
    txt.setOrigin(0.5);
    txt.setDepth(46);
    this.scene.tweens.add({
      targets: txt,
      y: y - 98,
      alpha: 0,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  /** 穷奇 / 烛龙: dark cursed mist bolt traveling to seal a tower */
  public spawnSealMistBolt(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    onArrive?: () => void
  ): void {
    const g = this.scene.add.graphics();
    g.setDepth(36);
    const st = { t: 0 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      duration: 300,
      ease: 'Cubic.easeIn',
      onUpdate: () => {
        const cx = fromX + (toX - fromX) * st.t;
        const cy = fromY + (toY - fromY) * st.t - Math.sin(st.t * Math.PI) * 34;
        g.clear();
        g.fillStyle(0x161414, 0.82);
        g.fillCircle(cx, cy, 13);
        g.lineStyle(2.5, COLORS.VERMILION, 0.78);
        g.strokeCircle(cx, cy, 15);
        // Trailing mist wisps
        const tx = fromX + (toX - fromX) * Math.max(0, st.t - 0.14);
        const ty = fromY + (toY - fromY) * Math.max(0, st.t - 0.14) - Math.sin(Math.max(0, st.t - 0.14) * Math.PI) * 34;
        g.fillStyle(0x1e1b1b, 0.45);
        g.fillCircle(tx, ty, 8);
      },
      onComplete: () => {
        g.destroy();
        this.spawnInkBloom(toX, toY, 0.85);
        onArrive?.();
      },
    });
  }

  /** 烛龙「瞑目入夜」: dramatic ink-eclipse pulse when closing eyes */
  public spawnZhulongNightBurst(x: number, y: number): void {
    this.scene.cameras.main.shake(320, 0.009);
    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(35);
      const st = { r: 30, a: 0.94 - i * 0.18 };
      this.scene.tweens.add({
        targets: st,
        r: 280 + i * 75,
        a: 0,
        delay: i * 95,
        duration: 720,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          if (i === 0) {
            g.fillStyle(0x101422, st.a * 0.24);
            g.fillCircle(x, y, st.r);
          }
          g.lineStyle(6 - i * 1.4, i === 1 ? COLORS.VERMILION : 0x161b2a, st.a);
          g.strokeCircle(x, y, st.r);
          g.lineStyle(2, COLORS.GOLD_SEAL, st.a * 0.48);
          g.strokeCircle(x, y, st.r * 0.88);
        },
        onComplete: () => g.destroy(),
      });
    }

    const roarTxt = this.scene.add.text(x, y - 56, '烛龙瞑目 · 入夜！', {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#F6D88C',
      stroke: '#181A24',
      strokeThickness: 6,
    });
    roarTxt.setOrigin(0.5);
    roarTxt.setDepth(46);
    this.scene.tweens.add({
      targets: roarTxt,
      y: y - 104,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => roarTxt.destroy(),
    });
  }

  /** 烛龙「睁眼白昼」: radiant vermilion-gold dawn burst when opening eyes */
  public spawnZhulongDawnBurst(x: number, y: number): void {
    this.scene.cameras.main.shake(180, 0.005);
    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(36);
      const st = { r: 22, a: 0.95 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: 210 + i * 38,
        a: 0,
        delay: i * 70,
        duration: 560,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.fillStyle(0xf6d88c, st.a * 0.14);
          g.fillCircle(x, y, st.r);
          g.lineStyle(4.5 - i, i === 1 ? COLORS.VERMILION : 0xf6d88c, st.a);
          g.strokeCircle(x, y, st.r);
        },
        onComplete: () => g.destroy(),
      });
    }

    const dawnTxt = this.scene.add.text(x, y - 56, '睁眼白昼 · 召灵！', {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#C83C2B',
      stroke: '#FFF6DC',
      strokeThickness: 5,
    });
    dawnTxt.setOrigin(0.5);
    dawnTxt.setDepth(46);
    this.scene.tweens.add({
      targets: dawnTxt,
      y: y - 98,
      alpha: 0,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => dawnTxt.destroy(),
    });
  }

  /** 九尾天狐: mystical ink-smoke illusion clone split burst */
  public spawnFoxIllusionBurst(x: number, y: number): void {
    for (let i = 0; i < 2; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(35);
      const st = { r: 18, a: 0.85 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: 125 + i * 28,
        a: 0,
        delay: i * 70,
        duration: 480,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.lineStyle(3.5 - i, i === 0 ? COLORS.VERMILION : 0x5c4a6b, st.a);
          g.strokeCircle(x, y, st.r);
        },
        onComplete: () => g.destroy(),
      });
    }
    this.spawnFloatingText(x, y - 52, '九尾幻影分身！', '#C83C2B', 18);
  }

  /** 共工怒涛: surging dark-ink & celadon tidal wave sweep */
  public spawnGonggongTidalWave(x: number, y: number, radius: number): void {
    this.scene.cameras.main.shake(260, 0.008);
    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(35);
      const st = { r: 24, a: 0.9 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: radius + i * 24,
        a: 0,
        delay: i * 75,
        duration: 620,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.fillStyle(0x284e4a, st.a * 0.14);
          g.fillCircle(x, y, st.r);
          g.lineStyle(5 - i * 1.2, i === 1 ? COLORS.CELADON : 0x1f3638, st.a);
          g.strokeCircle(x, y, st.r);
        },
        onComplete: () => g.destroy(),
      });
    }
    const txt = this.scene.add.text(x, y - 58, '共工怒涛 · 巨浪翻涌！', {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#2B5B54',
      stroke: '#F6EFE2',
      strokeThickness: 5,
    });
    txt.setOrigin(0.5);
    txt.setDepth(46);
    this.scene.tweens.add({
      targets: txt,
      y: y - 98,
      alpha: 0,
      duration: 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  /** 玄渊应龙: thunder-ink storm sealing towers & summoning ShanHai beasts */
  public spawnYinglongStormBurst(x: number, y: number): void {
    this.scene.cameras.main.shake(320, 0.0095);
    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(36);
      const st = { r: 30, a: 0.95 - i * 0.2 };
      this.scene.tweens.add({
        targets: st,
        r: 240 + i * 42,
        a: 0,
        delay: i * 80,
        duration: 650,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.fillStyle(0x161824, st.a * 0.12);
          g.fillCircle(x, y, st.r);
          g.lineStyle(4.5 - i, i === 1 ? COLORS.GOLD_SEAL : COLORS.VERMILION, st.a);
          g.strokeCircle(x, y, st.r);
        },
        onComplete: () => g.destroy(),
      });
    }
    const txt = this.scene.add.text(x, y - 62, '玄渊应龙 · 雷墨风暴！', {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#F6D88C',
      stroke: '#1E1D1B',
      strokeThickness: 6,
    });
    txt.setOrigin(0.5);
    txt.setDepth(46);
    this.scene.tweens.add({
      targets: txt,
      y: y - 108,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  /** 古琴台 / 女娲: 直线穿透音波 */
  public spawnSonicLineWave(
    x: number,
    y: number,
    angle: number,
    length: number,
    isRainbow = false
  ): void {
    const g = this.scene.add.graphics();
    g.setDepth(27);
    const st = { t: 0, a: 0.95 };
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const nx = -sin;
    const ny = cos;
    const palette = isRainbow
      ? [0xe05246, 0xe8b84a, 0x54b88a, 0x5898d8, 0xb068c8]
      : [0x6b5b95, COLORS.CELADON, COLORS.GOLD_SEAL];

    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        const curLen = length * (0.35 + st.t * 0.65);
        for (let b = 0; b < palette.length; b++) {
          const offset = (b - (palette.length - 1) / 2) * (isRainbow ? 5 : 4);
          g.lineStyle(isRainbow ? 3.2 : 2.6, palette[b], st.a * 0.85);
          g.beginPath();
          const steps = 14;
          for (let i = 0; i <= steps; i++) {
            const frac = i / steps;
            const dist = frac * curLen;
            const wave = Math.sin(frac * Math.PI * 4 - st.t * 8 + b) * (8 + frac * 6);
            const px = x + cos * dist + nx * (wave + offset);
            const py = y + sin * dist + ny * (wave + offset);
            if (i === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.strokePath();
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 伏羲: 先天八卦阵光环脉冲 */
  public spawnBaguaAuraPulse(x: number, y: number, radius: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(10);
    const st = { r: 24, a: 0.82, rot: 0 };
    this.scene.tweens.add({
      targets: st,
      r: radius,
      a: 0,
      rot: Math.PI * 0.5,
      duration: 620,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(2.6, COLORS.GOLD_SEAL, st.a);
        g.beginPath();
        for (let i = 0; i <= 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + st.rot;
          const px = x + Math.cos(ang) * st.r;
          const py = y + Math.sin(ang) * st.r;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
        g.lineStyle(1.4, COLORS.INK_DEEP, st.a * 0.6);
        g.strokeCircle(x, y, st.r * 0.72);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 哪吒: 乾坤圈多目标弹射 */
  public spawnQiankunRingBounce(points: Array<{ x: number; y: number }>): void {
    if (points.length < 2) return;
    const g = this.scene.add.graphics();
    g.setDepth(30);
    const st = { a: 0.96 };
    this.scene.tweens.add({
      targets: st,
      a: 0,
      duration: 360,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(4, COLORS.GOLD_SEAL, st.a);
        g.beginPath();
        points.forEach((p, idx) => {
          if (idx === 0) g.moveTo(p.x, p.y);
          else g.lineTo(p.x, p.y);
        });
        g.strokePath();
        g.lineStyle(2, COLORS.VERMILION, st.a * 0.85);
        for (let i = 1; i < points.length; i++) {
          g.strokeCircle(points[i].x, points[i].y, 12 + (1 - st.a) * 10);
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 哪吒: 混天绫缚定身 */
  public spawnHuntianRibbonBind(x: number, y: number, radius: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(29);
    const st = { t: 0, a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 580,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        const r = radius * (0.4 + st.t * 0.65);
        g.fillStyle(COLORS.VERMILION, st.a * 0.14);
        g.fillCircle(x, y, r);
        g.lineStyle(4.5, COLORS.VERMILION, st.a);
        g.strokeCircle(x, y, r);
        g.lineStyle(2.2, COLORS.GOLD_SEAL, st.a * 0.85);
        g.strokeCircle(x, y, r * 0.72);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 后羿: 穿云射日神箭 */
  public spawnHouyiSunArrow(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(31);
    const st = { a: 1 };
    this.scene.tweens.add({
      targets: st,
      a: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(6, COLORS.AMBER_FLAME, st.a * 0.45);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
        g.lineStyle(2.6, 0xfff0b2, st.a);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
        g.fillStyle(COLORS.VERMILION, st.a * 0.85);
        g.fillCircle(x2, y2, 10 + (1 - st.a) * 14);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 孙悟空: 金箍棒重击震荡 */
  public spawnWukongCudgelSlam(x: number, y: number, radius: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(28);
    const st = { r: 12, a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      r: radius,
      a: 0,
      duration: 340,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.fillStyle(COLORS.GOLD_SEAL, st.a * 0.2);
        g.fillCircle(x, y, st.r);
        g.lineStyle(3.6, COLORS.GOLD_SEAL, st.a);
        g.strokeCircle(x, y, st.r);
        g.lineStyle(2, COLORS.VERMILION, st.a * 0.8);
        g.strokeCircle(x, y, st.r * 0.65);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 天赋终极基石「剑意通神」: 全图追踪剑气 */
  public spawnKeystoneSwordVolley(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(32);
    const st = { a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      a: 0,
      duration: 240,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(4, COLORS.VERMILION, st.a * 0.5);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
        g.lineStyle(2, 0xf8e2a2, st.a);
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.strokePath();
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 破阵归墨 / 万灵护法自爆: 范围墨爆 */
  public spawnTowerRecycleBlast(x: number, y: number, radius: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(30);
    const st = { r: 16, a: 0.95 };
    this.scene.tweens.add({
      targets: st,
      r: radius,
      a: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.fillStyle(COLORS.INK_DEEP, st.a * 0.25);
        g.fillCircle(x, y, st.r);
        g.lineStyle(4, COLORS.VERMILION, st.a);
        g.strokeCircle(x, y, st.r);
        g.lineStyle(2, COLORS.GOLD_SEAL, st.a * 0.8);
        g.strokeCircle(x, y, st.r * 0.6);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 攻击命中: 向受击反方向飞溅 3~5 滴墨点 + 干笔残影 (rate-limited for smooth 60fps) */
  public spawnHitInkSplatter(
    x: number,
    y: number,
    accentColor = COLORS.INK_DEEP,
    isCrit = false,
    impactAngle?: number
  ): void {
    const now = this.scene.time.now;
    if (!isCrit && now - this.lastHitSplatterTime < 22) return;
    this.lastHitSplatterTime = now;

    // 3~5 ink droplets flying in the knockback / opposite-of-hit direction (6~8 on crit)
    const rawDropCount = isCrit ? 6 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 3);
    const dropCount = this.reserveInkDrops(rawDropCount);
    if (dropCount <= 0) return;

    const g = this.scene.add.graphics();
    g.setDepth(33);

    const hasDir = typeof impactAngle === 'number' && Number.isFinite(impactAngle);
    const baseDir = hasDir ? impactAngle! : Math.random() * Math.PI * 2;
    const drops: Array<{ ang: number; dist: number; r: number; col: number }> = [];
    for (let i = 0; i < dropCount; i++) {
      const ang = hasDir
        ? baseDir + (Math.random() - 0.5) * 1.15
        : (i / dropCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
      const dist = (isCrit ? 26 : 18) + Math.random() * (isCrit ? 22 : 16);
      const r = (isCrit ? 2.6 : 1.9) + Math.random() * 1.9;
      const col = i === 0 ? accentColor : i % 3 === 0 ? COLORS.VERMILION : COLORS.INK_DEEP;
      drops.push({ ang, dist, r, col });
    }

    const slashAng = hasDir ? baseDir + (Math.random() - 0.5) * 0.45 : (Math.random() - 0.5) * Math.PI;
    const slashLen = isCrit ? 30 : 20;
    const st = { t: 0, a: isCrit ? 0.94 : 0.82 };

    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: isCrit ? 260 : 210,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        // 干笔残影 (Dry-brush split-bristle slash across impact)
        const sx = Math.cos(slashAng) * slashLen * (0.35 + st.t * 0.65);
        const sy = Math.sin(slashAng) * slashLen * (0.35 + st.t * 0.65);
        const nx = -Math.sin(slashAng);
        const ny = Math.cos(slashAng);

        g.lineStyle(isCrit ? 3.4 : 2.3, isCrit ? COLORS.VERMILION : COLORS.INK_DEEP, st.a * 0.88);
        g.beginPath();
        g.moveTo(x - sx * 0.5, y - sy * 0.5);
        g.lineTo(x + sx, y + sy);
        g.strokePath();

        // Dry-brush parallel bristle hairlines
        g.lineStyle(1.1, COLORS.INK_MID, st.a * 0.55);
        g.beginPath();
        g.moveTo(x - sx * 0.35 + nx * 2.5, y - sy * 0.35 + ny * 2.5);
        g.lineTo(x + sx * 0.85 + nx * 3.2, y + sy * 0.85 + ny * 3.2);
        g.moveTo(x - sx * 0.28 - nx * 2.2, y - sy * 0.28 - ny * 2.2);
        g.lineTo(x + sx * 0.75 - nx * 2.6, y + sy * 0.75 - ny * 2.6);
        g.strokePath();

        // 飞溅墨滴 (Directional ink droplets arcing outward)
        for (const d of drops) {
          const px = x + Math.cos(d.ang) * d.dist * st.t;
          const py = y + Math.sin(d.ang) * d.dist * st.t + st.t * st.t * 7;
          const curR = d.r * (1 - st.t * 0.42);
          g.fillStyle(d.col, st.a);
          g.fillCircle(px, py, curR);
          // Subtle ink tail streak behind droplet
          const tx = x + Math.cos(d.ang) * d.dist * Math.max(0, st.t - 0.18);
          const ty = y + Math.sin(d.ang) * d.dist * Math.max(0, st.t - 0.18) + st.t * st.t * 4;
          g.lineStyle(Math.max(1, curR * 0.75), d.col, st.a * 0.55);
          g.beginPath();
          g.moveTo(tx, ty);
          g.lineTo(px, py);
          g.strokePath();
        }
      },
      onComplete: () => {
        this.releaseInkDrops(dropCount);
        g.destroy();
      },
    });
  }

  /** 步行异兽落地瞬间脚下极淡的水墨烟尘粒子 */
  public spawnFootstepInkDust(x: number, y: number, scale = 1): void {
    const granted = this.reserveInkDrops(3);
    if (granted <= 0) return;
    const g = this.scene.add.graphics();
    g.setDepth(17);
    const puffs = [
      { ox: -5 * scale, oy: 1, vx: -10 * scale, vy: -4 * scale, r: 4.2 * scale },
      { ox: 4 * scale, oy: 2, vx: 9 * scale, vy: -3 * scale, r: 3.6 * scale },
      { ox: 0, oy: 0, vx: (Math.random() - 0.5) * 6, vy: -6 * scale, r: 3.2 * scale },
    ].slice(0, granted);
    const st = { t: 0, a: 0.28 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        for (const p of puffs) {
          const px = x + p.ox + p.vx * st.t;
          const py = y + p.oy + p.vy * st.t;
          g.fillStyle(COLORS.INK_MID, st.a);
          g.fillCircle(px, py, p.r * (0.75 + st.t * 0.9));
        }
      },
      onComplete: () => {
        this.releaseInkDrops(granted);
        g.destroy();
      },
    });
  }

  /** 毕方火鸟飞行飘落火星粒子 */
  public spawnEmberSpark(x: number, y: number, driftX = -12): void {
    const granted = this.reserveInkDrops(1);
    if (granted <= 0) return;
    const g = this.scene.add.graphics();
    g.setDepth(27);
    const col = Math.random() > 0.35 ? COLORS.VERMILION : COLORS.AMBER_FLAME;
    const vx = driftX + (Math.random() - 0.5) * 18;
    const vy = 16 + Math.random() * 18;
    const r0 = 2.0 + Math.random() * 1.6;
    const st = { t: 0, a: 0.92 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 420 + Math.random() * 180,
      ease: 'Quad.easeOut',
      onUpdate: () => {
        g.clear();
        const px = x + vx * st.t + Math.sin(st.t * 7) * 4;
        const py = y + vy * st.t;
        g.fillStyle(col, st.a);
        g.fillCircle(px, py, r0 * (1 - st.t * 0.65));
        g.fillStyle(0xfff0b2, st.a * 0.85);
        g.fillCircle(px, py, r0 * 0.45 * (1 - st.t * 0.65));
      },
      onComplete: () => {
        this.releaseInkDrops(granted);
        g.destroy();
      },
    });
  }

  /** 狼毫笔 / 钟馗: 挥笔横扫弧形飞白残影 */
  public spawnBrushSweepArc(x: number, y: number, angle: number, isZhongkui = false): void {
    const g = this.scene.add.graphics();
    g.setDepth(30);
    const st = { prog: 0, a: 0.92 };
    const radius = isZhongkui ? 36 : 26;
    const mainCol = isZhongkui ? COLORS.VERMILION : COLORS.INK_DEEP;
    const subCol = isZhongkui ? COLORS.GOLD_SEAL : COLORS.INK_MID;

    this.scene.tweens.add({
      targets: st,
      prog: 1,
      a: 0,
      duration: isZhongkui ? 210 : 175,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        const span = 1.15;
        const startA = angle - span + st.prog * 0.6;
        const endA = angle - span + 0.35 + st.prog * (span * 1.85);
        // Primary calligraphy sweep
        g.lineStyle((isZhongkui ? 5.2 : 3.8) * (1 - st.prog * 0.45), mainCol, st.a);
        g.beginPath();
        g.arc(x, y, radius + st.prog * 8, startA, endA, false);
        g.strokePath();
        // 飞白 split-bristle inner & outer dry-brush hairlines
        g.lineStyle(1.6, subCol, st.a * 0.72);
        g.beginPath();
        g.arc(x, y, radius + 4 + st.prog * 9, startA + 0.12, endA - 0.08, false);
        g.strokePath();
        g.lineStyle(1.2, 0xfbf5e9, st.a * 0.65);
        g.beginPath();
        g.arc(x, y, radius - 3 + st.prog * 6, startA + 0.2, endA - 0.15, false);
        g.strokePath();
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 吕洞宾 / 后羿: 背后飞剑/神箭激射出鞘光华 */
  public spawnSwordLaunchFlash(x: number, y: number, angle: number, color = COLORS.GOLD_SEAL): void {
    const g = this.scene.add.graphics();
    g.setDepth(31);
    const st = { t: 0, a: 0.95 };
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const nx = -sin;
    const ny = cos;

    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 210,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        // Recoil ring behind launch point
        const rx = x + cos * (12 + st.t * 16);
        const ry = y + sin * (12 + st.t * 16);
        g.lineStyle(2.6, color, st.a);
        g.strokeCircle(rx, ry, 8 + st.t * 14);
        // Forward spear-tip flash streaks
        for (const off of [-7, 0, 7]) {
          g.lineStyle(off === 0 ? 3.2 : 1.6, off === 0 ? 0xfff6d6 : color, st.a);
          g.beginPath();
          g.moveTo(x + nx * off, y + ny * off);
          g.lineTo(x + nx * off * 0.4 + cos * (24 + st.t * 36), y + ny * off * 0.4 + sin * (24 + st.t * 36));
          g.strokePath();
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 朱砂印 / 李靖: 塔身重砸地面局部水墨冲击波 + 轻微震屏 */
  public spawnLocalGroundSlam(x: number, y: number, color = COLORS.VERMILION): void {
    this.scene.cameras.main.shake(95, 0.0024);
    const g = this.scene.add.graphics();
    g.setDepth(17);
    const st = { r: 12, a: 0.88 };
    this.scene.tweens.add({
      targets: st,
      r: 56,
      a: 0,
      duration: 280,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(3.6, color, st.a);
        g.strokeEllipse(x, y + 12, st.r * 2, st.r * 0.82);
        g.lineStyle(1.8, COLORS.INK_DEEP, st.a * 0.65);
        g.strokeEllipse(x, y + 12, st.r * 1.45, st.r * 0.6);
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 水墨扇 / 铁扇公主: 螺旋青风粒子 */
  public spawnSpiralWindParticles(x: number, y: number, angle: number, range: number): void {
    const g = this.scene.add.graphics();
    g.setDepth(29);
    const count = 8;
    const wisps: Array<{ angOff: number; speed: number; freq: number; amp: number; r: number }> = [];
    for (let i = 0; i < count; i++) {
      wisps.push({
        angOff: ((i / (count - 1)) - 0.5) * 0.88,
        speed: range * (0.65 + (i % 3) * 0.16),
        freq: 5.5 + (i % 3) * 1.8,
        amp: 7 + (i % 2) * 5,
        r: 2.2 + (i % 3) * 0.9,
      });
    }
    const st = { t: 0, a: 0.88 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        for (const w of wisps) {
          const a = angle + w.angOff;
          const cos = Math.cos(a);
          const sin = Math.sin(a);
          const nx = -sin;
          const ny = cos;
          const dist = 16 + w.speed * st.t;
          const swirl = Math.sin(st.t * Math.PI * 3 * (w.freq / 6)) * w.amp * st.t;
          const px = x + cos * dist + nx * swirl;
          const py = y + sin * dist + ny * swirl;
          const prevDist = Math.max(8, dist - 18);
          const prevSwirl = Math.sin(Math.max(0, st.t - 0.12) * Math.PI * 3 * (w.freq / 6)) * w.amp * st.t;
          const ox = x + cos * prevDist + nx * prevSwirl;
          const oy = y + sin * prevDist + ny * prevSwirl;

          g.lineStyle(2.2, COLORS.CELADON, st.a * 0.82);
          g.beginPath();
          g.moveTo(ox, oy);
          g.lineTo(px, py);
          g.strokePath();

          g.fillStyle(0xe8f6f2, st.a);
          g.fillCircle(px, py, w.r * (1 - st.t * 0.45));
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 近战交锋: 武器挥砍刀光弧线 + 金属/墨火碰撞火花 */
  public spawnMeleeClashSparks(x: number, y: number, angle: number, accentColor = COLORS.GOLD_SEAL): void {
    const g = this.scene.add.graphics();
    g.setDepth(32);
    const sparkCount = 6;
    const sparks: Array<{ ang: number; dist: number; len: number; col: number }> = [];
    for (let i = 0; i < sparkCount; i++) {
      sparks.push({
        ang: angle + (Math.random() - 0.5) * 2.2,
        dist: 12 + Math.random() * 18,
        len: 5 + Math.random() * 6,
        col: i % 2 === 0 ? 0xfff3c4 : accentColor,
      });
    }
    const st = { t: 0, a: 0.96 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 200,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        // Crisp center clash cross glint
        const cr = (1 - st.t) * 10;
        if (cr > 1) {
          g.lineStyle(2.2, 0xfff8dc, st.a);
          g.beginPath();
          g.moveTo(x - cr, y);
          g.lineTo(x + cr, y);
          g.moveTo(x, y - cr);
          g.lineTo(x, y + cr);
          g.strokePath();
        }
        for (const sp of sparks) {
          const d0 = sp.dist * st.t;
          const d1 = d0 + sp.len * (1 - st.t * 0.5);
          g.lineStyle(2.0, sp.col, st.a);
          g.beginPath();
          g.moveTo(x + Math.cos(sp.ang) * d0, y + Math.sin(sp.ang) * d0);
          g.lineTo(x + Math.cos(sp.ang) * d1, y + Math.sin(sp.ang) * d1);
          g.strokePath();
        }
      },
      onComplete: () => g.destroy(),
    });
  }

  /** 异兽阵亡消散演出: 0.35 秒爆散成浓淡墨滴 + 宣纸水墨晕染渐隐 */
  public spawnEnemyDeathDissolve(opts: {
    x: number;
    y: number;
    textureKey: string;
    displaySize: number;
    flipX: boolean;
    rotation: number;
    depth: number;
    isBoss?: boolean;
    isElite?: boolean;
  }): void {
    const { x, y, textureKey, displaySize, flipX, rotation, depth, isBoss, isElite } = opts;

    // 1. Dying sprite ghost: brief white/ink flash -> expand & dissolve into Xuan paper over 0.35s
    const ghost = this.scene.add.image(x, y, textureKey);
    ghost.setDisplaySize(displaySize, displaySize);
    ghost.setFlipX(flipX);
    ghost.setRotation(rotation);
    ghost.setDepth(depth);
    ghost.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

    const startScaleX = ghost.scaleX;
    const startScaleY = ghost.scaleY;

    this.scene.time.delayedCall(55, () => {
      if (ghost.active) {
        ghost.setTint(COLORS.INK_DEEP).setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    this.scene.tweens.add({
      targets: ghost,
      scaleX: startScaleX * (isBoss ? 1.38 : 1.24),
      scaleY: startScaleY * (isBoss ? 1.32 : 1.18),
      y: y - (isBoss ? 18 : 10),
      alpha: 0,
      duration: 350,
      ease: 'Cubic.easeOut',
      onComplete: () => ghost.destroy(),
    });

    // 1.5. Leave a capped Xuan-paper ground ink stain (max 40 on screen, oldest auto-fade)
    this.spawnGroundDeathStain(x, y, Math.max(12, displaySize * 0.28), Boolean(isBoss));

    // 2. Bursting dark & pale ink droplets (浓淡墨滴爆散, capped at 180 total on screen)
    const rawDropCount = isBoss ? 18 : isElite ? 12 : 9;
    const dropCount = this.reserveInkDrops(rawDropCount);
    if (dropCount <= 0) return;

    const g = this.scene.add.graphics();
    g.setDepth(depth + 1);
    const drops: Array<{ ang: number; dist: number; r: number; col: number; baseA: number }> = [];
    for (let i = 0; i < dropCount; i++) {
      const ang = (i / dropCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const dist = (isBoss ? 48 : 26) + Math.random() * (isBoss ? 44 : 24);
      const r = (isBoss ? 4.4 : 2.6) + Math.random() * (isBoss ? 3.5 : 2.4);
      const dark = i % 2 === 0;
      const col = isBoss && i % 4 === 0 ? COLORS.VERMILION : dark ? COLORS.INK_DEEP : COLORS.INK_MID;
      drops.push({ ang, dist, r, col, baseA: dark ? 0.88 : 0.52 });
    }

    const st = { t: 0, a: 1 };
    this.scene.tweens.add({
      targets: st,
      t: 1,
      a: 0,
      duration: 350,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        // Expanding Xuan-paper ink-wash soak ring
        const washR = displaySize * (0.28 + st.t * 0.52);
        g.fillStyle(COLORS.INK_MID, st.a * 0.22);
        g.fillCircle(x, y + 4, washR);
        g.lineStyle(2.2, COLORS.INK_DEEP, st.a * 0.48);
        g.strokeCircle(x, y + 4, washR * 1.08);

        for (const d of drops) {
          const px = x + Math.cos(d.ang) * d.dist * st.t;
          const py = y + Math.sin(d.ang) * d.dist * st.t + st.t * st.t * 10;
          g.fillStyle(d.col, st.a * d.baseA);
          g.fillCircle(px, py, d.r * (1 - st.t * 0.45));
        }
      },
      onComplete: () => {
        this.releaseInkDrops(dropCount);
        g.destroy();
      },
    });
  }

  /** Boss 阵亡全屏水墨散花特效 */
  public spawnBossDeathInkBlossom(
    x: number,
    y: number,
    worldW: number,
    worldH: number,
    bossName: string
  ): void {
    this.scene.cameras.main.shake(340, 0.0085);

    // 1. Expanding triple ink-vermilion-gold shockwave from fallen Boss
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add.graphics();
      ring.setDepth(42);
      const rs = { r: 26, a: 0.96 - i * 0.18 };
      this.scene.tweens.add({
        targets: rs,
        r: 260 + i * 75,
        a: 0,
        delay: i * 75,
        duration: 680,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          ring.clear();
          ring.lineStyle(5.5 - i * 1.4, i === 0 ? COLORS.VERMILION : i === 1 ? COLORS.GOLD_SEAL : COLORS.INK_DEEP, rs.a);
          ring.strokeCircle(x, y, rs.r);
        },
        onComplete: () => ring.destroy(),
      });
    }

    // 2. Full-screen ink-wash petal & vermilion-gold scatter (全屏水墨散花)
    const g = this.scene.add.graphics();
    g.setDepth(43);
    const petalCount = 34;
    const petals: Array<{
      sx: number;
      sy: number;
      vx: number;
      vy: number;
      size: number;
      phase: number;
      col: number;
      isPetal: boolean;
    }> = [];
    for (let i = 0; i < petalCount; i++) {
      const fromBoss = i < 18;
      const ang = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 280;
      petals.push({
        sx: fromBoss ? x : Math.random() * worldW,
        sy: fromBoss ? y : Math.random() * worldH * 0.65,
        vx: fromBoss ? Math.cos(ang) * spd : (Math.random() - 0.5) * 90,
        vy: fromBoss ? Math.sin(ang) * spd - 45 : 40 + Math.random() * 85,
        size: 4 + Math.random() * 6.5,
        phase: Math.random() * Math.PI * 2,
        col: i % 3 === 0 ? COLORS.VERMILION : i % 3 === 1 ? COLORS.GOLD_SEAL : COLORS.INK_DEEP,
        isPetal: i % 2 === 0,
      });
    }

    const pst = { t: 0, a: 0.95 };
    this.scene.tweens.add({
      targets: pst,
      t: 1,
      a: 0,
      duration: 1150,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        for (const p of petals) {
          const px = p.sx + p.vx * pst.t + Math.sin(pst.t * 8 + p.phase) * 18;
          const py = p.sy + p.vy * pst.t + pst.t * pst.t * 55;
          const sz = p.size * (1 - pst.t * 0.35);
          g.fillStyle(p.col, pst.a * 0.85);
          if (p.isPetal) {
            g.fillEllipse(px, py, sz * 1.9, sz * 0.85);
          } else {
            g.fillCircle(px, py, sz * 0.65);
          }
        }
      },
      onComplete: () => g.destroy(),
    });

    // 3. Calligraphic victory stamp callout
    const txt = this.scene.add.text(x, y - 54, `${bossName} · 伏诛！`, {
      fontFamily: '"Kaiti SC", "STKaiti", "Noto Serif SC", "Songti SC", serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#C83C2B',
      stroke: '#FBF5E8',
      strokeThickness: 6,
    });
    txt.setOrigin(0.5);
    txt.setDepth(48);
    txt.setScale(1.38);
    this.scene.tweens.add({
      targets: txt,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: txt,
          y: y - 102,
          alpha: 0,
          delay: 520,
          duration: 560,
          ease: 'Sine.easeIn',
          onComplete: () => txt.destroy(),
        });
      },
    });
  }

  /** 暴击: 毛笔书法风格朱砂红数字 */
  public spawnCritCalligraphyNumber(x: number, y: number, value: number): void {
    // Brief vermilion brush halo behind crit number
    const halo = this.scene.add.graphics();
    halo.setDepth(45);
    const hst = { r: 8, a: 0.72 };
    this.scene.tweens.add({
      targets: hst,
      r: 28,
      a: 0,
      duration: 260,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        halo.clear();
        halo.lineStyle(2.4, COLORS.VERMILION, hst.a);
        halo.strokeCircle(x, y, hst.r);
      },
      onComplete: () => halo.destroy(),
    });

    const txt = this.scene.add.text(x, y, `暴·${value}`, {
      fontFamily: '"Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", "Songti SC", serif',
      fontSize: '21px',
      fontStyle: 'bold',
      color: '#C83C2B',
      stroke: '#FBF5E8',
      strokeThickness: 5,
    });
    txt.setOrigin(0.5);
    txt.setDepth(47);
    txt.setScale(1.55);
    txt.setRotation((Math.random() - 0.5) * 0.16);

    this.scene.tweens.add({
      targets: txt,
      scale: 1.02,
      y: y - 14,
      duration: 150,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: txt,
          y: y - 44,
          alpha: 0,
          duration: 720,
          ease: 'Cubic.easeOut',
          onComplete: () => txt.destroy(),
        });
      },
    });
  }

  /** Boss 登场: 轻震屏幕 + 三重水墨朱砂冲击波 */
  public spawnBossEntranceShockwave(x: number, y: number, bossName: string): void {
    this.scene.cameras.main.shake(260, 0.0065);
    this.spawnInkBloom(x, y, 1.8);

    for (let i = 0; i < 3; i++) {
      const g = this.scene.add.graphics();
      g.setDepth(35);
      const st = { r: 24, a: 0.92 - i * 0.18 };
      this.scene.tweens.add({
        targets: st,
        r: 175 + i * 52,
        a: 0,
        delay: i * 95,
        duration: 680,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          g.clear();
          g.lineStyle(5 - i * 1.2, i === 0 ? COLORS.VERMILION : COLORS.INK_DEEP, st.a);
          g.strokeCircle(x, y, st.r);
          g.lineStyle(1.8, COLORS.GOLD_SEAL, st.a * 0.55);
          g.strokeCircle(x, y, st.r * 0.85);
        },
        onComplete: () => g.destroy(),
      });
    }

    const txt = this.scene.add.text(x, y - 54, `${bossName} · 降临！`, {
      fontFamily: '"Kaiti SC", "STKaiti", "Noto Serif SC", "Songti SC", serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#FBF5E8',
      stroke: '#8E1E14',
      strokeThickness: 6,
    });
    txt.setOrigin(0.5);
    txt.setDepth(47);
    txt.setScale(1.25);
    this.scene.tweens.add({
      targets: txt,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: txt,
          y: y - 92,
          alpha: 0,
          delay: 620,
          duration: 620,
          ease: 'Sine.easeIn',
          onComplete: () => txt.destroy(),
        });
      },
    });
  }

  /** 二阶/三阶塔升级: 轻盈金红水墨光柱 */
  public spawnUpgradePillar(x: number, y: number, label: string): void {
    this.spawnBuildEffect(x, y, COLORS.VERMILION);
    const beam = this.scene.add.graphics();
    beam.setDepth(35);
    const st = { w: 28, a: 0.78 };
    this.scene.tweens.add({
      targets: st,
      w: 3,
      a: 0,
      duration: 500,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        beam.clear();
        beam.fillStyle(COLORS.GOLD_SEAL, st.a * 0.34);
        beam.fillRect(x - st.w, y - 340, st.w * 2, 354);
        beam.fillStyle(COLORS.VERMILION, st.a * 0.28);
        beam.fillRect(x - st.w * 0.45, y - 340, st.w * 0.9, 354);
        beam.fillStyle(0xfff6dc, st.a * 0.55);
        beam.fillRect(x - st.w * 0.14, y - 340, st.w * 0.28, 354);
      },
      onComplete: () => beam.destroy(),
    });
    this.spawnFloatingText(x, y - 48, label, '#C83C2B', 15);
  }

  /** 四阶神祇降临特效: 从天而降的金红水墨光柱 + 「神明降临」小篆/古风浮字 */
  public spawnDeityDescent(
    x: number,
    y: number,
    accentColor: number,
    deityName: string,
    deityTitle: string,
    descentCallout?: string
  ): void {
    this.scene.cameras.main.shake(185, 0.0042);
    this.spawnInkBloom(x, y + 6, 1.15);

    // Expanding gold-vermilion shockwaves at tower base
    for (let i = 0; i < 3; i++) {
      const ring = this.scene.add.graphics();
      ring.setDepth(26);
      const rs = { r: 18, a: 0.95 - i * 0.2 };
      this.scene.tweens.add({
        targets: rs,
        r: 92 + i * 26,
        a: 0,
        delay: i * 85,
        duration: 580,
        ease: 'Cubic.easeOut',
        onUpdate: () => {
          ring.clear();
          ring.lineStyle(4.2 - i * 1.1, i === 0 ? COLORS.VERMILION : i === 1 ? COLORS.GOLD_SEAL : accentColor, rs.a);
          ring.strokeCircle(x, y, rs.r);
          ring.lineStyle(1.6, COLORS.INK_DEEP, rs.a * 0.45);
          ring.strokeCircle(x, y, rs.r * 0.82);
        },
        onComplete: () => ring.destroy(),
      });
    }

    // Tall heavenly gold-vermilion ink light pillar descending from sky
    const beam = this.scene.add.graphics();
    beam.setDepth(36);
    const sparks: Array<{ ox: number; speed: number; size: number; col: number }> = [];
    for (let s = 0; s < 12; s++) {
      sparks.push({
        ox: (Math.random() - 0.5) * 64,
        speed: 90 + Math.random() * 140,
        size: 2 + Math.random() * 2.8,
        col: s % 2 === 0 ? COLORS.GOLD_SEAL : COLORS.VERMILION,
      });
    }
    const st = { w: 58, a: 0.95, t: 0 };
    this.scene.tweens.add({
      targets: st,
      w: 5,
      a: 0,
      t: 1,
      duration: 860,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        beam.clear();
        // Outer golden heavenly glow
        beam.fillStyle(COLORS.GOLD_SEAL, st.a * 0.34);
        beam.fillRect(x - st.w, y - 520, st.w * 2, 536);
        // Mid vermilion divine pillar
        beam.fillStyle(COLORS.VERMILION, st.a * 0.32);
        beam.fillRect(x - st.w * 0.55, y - 520, st.w * 1.1, 536);
        // Inner white-gold core filament
        beam.fillStyle(0xfff8e2, st.a * 0.72);
        beam.fillRect(x - st.w * 0.16, y - 520, st.w * 0.32, 536);
        // Ink-wash ground impact flash
        beam.fillStyle(COLORS.GOLD_SEAL, st.a * 0.42);
        beam.fillEllipse(x, y + 10, st.w * 2.5, st.w * 0.82);

        // Rising golden-vermilion spirit sparks
        for (const sp of sparks) {
          const sx = x + sp.ox * (1 - st.t * 0.3);
          const sy = y + 8 - sp.speed * st.t;
          beam.fillStyle(sp.col, st.a * 0.9);
          beam.fillCircle(sx, sy, sp.size * (1 - st.t * 0.4));
        }
      },
      onComplete: () => beam.destroy(),
    });

    // 「神明降临」古风小篆印牌浮字
    const callout = descentCallout ?? `${deityName}降临`;
    const plaque = this.scene.add.container(x, y - 62);
    plaque.setDepth(48);

    const plateGfx = this.scene.add.graphics();
    const plateW = Math.max(122, callout.length * 24 + 34);
    const plateH = 40;
    plateGfx.fillStyle(0xf8f0df, 0.96);
    plateGfx.fillRoundedRect(-plateW / 2, -plateH / 2, plateW, plateH, 6);
    plateGfx.lineStyle(2.4, COLORS.VERMILION, 0.95);
    plateGfx.strokeRoundedRect(-plateW / 2, -plateH / 2, plateW, plateH, 6);
    plateGfx.lineStyle(1.2, COLORS.GOLD_SEAL, 0.9);
    plateGfx.strokeRoundedRect(-plateW / 2 + 4, -plateH / 2 + 4, plateW - 8, plateH - 8, 3);

    const titleTxt = this.scene.add.text(0, -1, `「${callout}」`, {
      fontFamily: '"Kaiti SC", "STKaiti", "FangSong", "Noto Serif SC", "Songti SC", serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color: '#B82C1E',
      stroke: '#FBF5E8',
      strokeThickness: 2,
    });
    titleTxt.setOrigin(0.5);

    const subTxt = this.scene.add.text(0, 26, `${deityTitle} · ${deityName}`, {
      fontFamily: '"Noto Serif SC", "Songti SC", serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#4A3620',
      stroke: '#FBF5E8',
      strokeThickness: 3,
    });
    subTxt.setOrigin(0.5);

    plaque.add([plateGfx, titleTxt, subTxt]);
    plaque.setScale(1.32);

    this.scene.tweens.add({
      targets: plaque,
      scale: 1,
      duration: 200,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.scene.tweens.add({
          targets: plaque,
          y: y - 108,
          alpha: 0,
          delay: 900,
          duration: 620,
          ease: 'Sine.easeIn',
          onComplete: () => plaque.destroy(),
        });
      },
    });
  }
}
