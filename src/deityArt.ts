import Phaser from 'phaser';
import type { TowerBranchId } from './types';

export const DEITY_SPRITE_ASSETS: Record<TowerBranchId, string> = {
  brush_zhongkui: 'assets/sprites/deity_brush_zhongkui.png',
  brush_ludongbin: 'assets/sprites/deity_brush_ludongbin.png',
  inkstone_mengpo: 'assets/sprites/deity_inkstone_mengpo.png',
  inkstone_aoguang: 'assets/sprites/deity_inkstone_aoguang.png',
  seal_lijing: 'assets/sprites/deity_seal_lijing.png',
  seal_yangjian: 'assets/sprites/deity_seal_yangjian.png',
  fan_tieshan: 'assets/sprites/deity_fan_tieshan.png',
  fan_feilian: 'assets/sprites/deity_fan_feilian.png',
  guqin_nuwa: 'assets/sprites/deity_guqin_nuwa.png',
  guqin_fuxi: 'assets/sprites/deity_guqin_fuxi.png',
  furnace_laojun: 'assets/sprites/deity_furnace_laojun.png',
  furnace_nezha: 'assets/sprites/deity_furnace_nezha.png',
  altar_wukong: 'assets/sprites/deity_altar_wukong.png',
  altar_houyi: 'assets/sprites/deity_altar_houyi.png',
};

export function hasDeitySpriteAsset(branchId?: TowerBranchId | null): boolean {
  return Boolean(branchId && DEITY_SPRITE_ASSETS[branchId]);
}

export function getDeityTextureKey(branchId: TowerBranchId): string {
  return `deity_${branchId}`;
}

export function preloadDeitySprites(scene: Phaser.Scene): void {
  const entries = Object.entries(DEITY_SPRITE_ASSETS) as Array<[TowerBranchId, string]>;
  for (const [branchId, assetPath] of entries) {
    scene.load.image(getDeityTextureKey(branchId), assetPath);
  }
}

export function getDeityPortraitDataUrl(branchId: TowerBranchId): string {
  return DEITY_SPRITE_ASSETS[branchId] ?? '';
}

export function ensureDeityTextures(_scene: Phaser.Scene): void {
  // All 14 Tier-4 deities are backed by transparent ink-wash PNG sprites preloaded in preloadDeitySprites.
}
