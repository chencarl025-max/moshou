import Phaser from 'phaser';
import type { HeroId } from './systems';

export const HERO_SPRITE_ASSETS: Record<HeroId, string> = {
  libai: 'assets/sprites/hero_libai.png',
  maliang: 'assets/sprites/hero_maliang.png',
  xuannv: 'assets/sprites/hero_xuannv.png',
};

export function hasHeroSpriteAsset(heroId?: HeroId | null): boolean {
  return Boolean(heroId && HERO_SPRITE_ASSETS[heroId]);
}

export function getHeroTextureKey(heroId: HeroId): string {
  return `hero_${heroId}`;
}

export function preloadHeroSprites(scene: Phaser.Scene): void {
  const entries = Object.entries(HERO_SPRITE_ASSETS) as Array<[HeroId, string]>;
  for (const [heroId, assetPath] of entries) {
    scene.load.image(getHeroTextureKey(heroId), assetPath);
  }
}

export function getHeroPortraitDataUrl(heroId: HeroId): string {
  return HERO_SPRITE_ASSETS[heroId] ?? '';
}

export function ensureHeroTextures(scene: Phaser.Scene): void {
  // All 3 playable heroes are backed by transparent ink-wash PNG sprites preloaded in preloadHeroSprites.
  // Keep summoned Ink Tiger unit texture for 神笔·马良's battlefield summon.
  if (!scene.textures.exists('unit_ink_tiger')) {
    const tex = scene.textures.createCanvas('unit_ink_tiger', 128, 128);
    if (tex) {
      drawInkTiger(tex.getContext());
      tex.refresh();
    }
  }
}

function drawInkTiger(ctx: CanvasRenderingContext2D): void {
  ctx.clearRect(0, 0, 128, 128);
  ctx.save();
  ctx.translate(64, 68);

  // Ink shadow
  ctx.fillStyle = 'rgba(30, 29, 27, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 28, 42, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing ink tail
  ctx.strokeStyle = '#1E1D1B';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-28, 4);
  ctx.quadraticCurveTo(-52, -16, -42, -32);
  ctx.stroke();

  // Tiger torso (bold calligraphic ink strokes + gold highlights)
  ctx.fillStyle = '#252320';
  ctx.strokeStyle = '#121110';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-4, 6, 30, 18, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Golden stripes
  ctx.strokeStyle = '#E8BE64';
  ctx.lineWidth = 3;
  for (let i = -18; i <= 10; i += 9) {
    ctx.beginPath();
    ctx.moveTo(i, -8);
    ctx.lineTo(i - 4, 14);
    ctx.stroke();
  }

  // Tiger head
  ctx.fillStyle = '#2C2824';
  ctx.beginPath();
  ctx.arc(24, -6, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ears
  ctx.fillStyle = '#1E1D1B';
  ctx.beginPath();
  ctx.arc(14, -20, 6, 0, Math.PI * 2);
  ctx.arc(32, -20, 6, 0, Math.PI * 2);
  ctx.fill();

  // Fiery golden eyes
  ctx.fillStyle = '#FFD45E';
  ctx.beginPath();
  ctx.arc(20, -8, 2.8, 0, Math.PI * 2);
  ctx.arc(31, -8, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Forehead 「王」 mark in vermilion
  ctx.strokeStyle = '#C83C2B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(21, -16);
  ctx.lineTo(29, -16);
  ctx.moveTo(22, -13);
  ctx.lineTo(28, -13);
  ctx.moveTo(25, -17);
  ctx.lineTo(25, -11);
  ctx.stroke();

  // Legs
  ctx.strokeStyle = '#1A1816';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-22, 16);
  ctx.lineTo(-26, 28);
  ctx.moveTo(-10, 18);
  ctx.lineTo(-8, 28);
  ctx.moveTo(10, 16);
  ctx.lineTo(14, 28);
  ctx.moveTo(22, 14);
  ctx.lineTo(28, 26);
  ctx.stroke();

  ctx.restore();
}
