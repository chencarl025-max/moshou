import type { SatchelId, TalentNodeId, TalentTreeId, TribulationId } from './progression';
import type { BondId, HeroId, ScrollId, SkillType } from './types';

export const ICON_ATLAS_KEY = 'icon_atlas';
export const ICON_ATLAS_URL = 'assets/icons_atlas.png';
export const ICON_ATLAS_COLS = 6;
export const ICON_ATLAS_ROWS = 4;
export const ICON_ATLAS_CELL = 192;

export const TALENT_TREE_ICON_MAP: Record<TalentTreeId, number> = {
  blade: 1,
  arcane: 9,
  wenxin: 13,
};

export const TALENT_NODE_ICON_MAP: Record<TalentNodeId, number> = {
  // Row 1 (0~5): 锋芒/剑意系
  blade_speed: 0,
  blade_atk: 1,
  blade_crit: 2,
  blade_pierce: 3,
  blade_frenzy: 4,
  blade_range: 4,
  blade_keystone: 5,

  // Row 2 (6~11): 玄奇/奇门系
  arcane_cc: 6,
  arcane_summon: 7,
  arcane_dot: 8,
  arcane_reveal: 9,
  arcane_extra_unit: 10,
  arcane_necro: 7,
  arcane_keystone: 11,

  // Row 3 (12~17): 文心/天运系
  wenxin_start: 12,
  wenxin_discount: 13,
  wenxin_bounty: 12,
  wenxin_interest: 15,
  wenxin_cd: 14,
  wenxin_recycle: 15,
  wenxin_keystone: 17,
};

export const SATCHEL_ICON_MAP: Record<SatchelId, number> = {
  starting_ink: 12,
  pavilion_hp: 11,
  kill_ink: 15,
};

export const GLOBAL_SKILL_ICON_MAP: Record<SkillType, number> = {
  summon: 10,
  thunder: 16,
};

export const HERO_SKILL_ICON_MAP: Record<HeroId, number> = {
  libai: 18,
  maliang: 19,
  xuannv: 20,
};

export const DEITY_BOND_ICON_MAP: Record<BondId, number> = {
  bond_tianting: 22,
  bond_tiangong: 21,
  bond_youming: 8,
  bond_chuangshi: 11,
  bond_jianzhi: 5,
};

export const TRIBULATION_ICON_MAP: Record<TribulationId, number> = {
  swift_beasts: 23,
  ink_shortage: 12,
  seal_arts: 16,
};

export const SCROLL_ICON_MAP: Record<ScrollId, number> = {
  crit_ink_blast: 2,
  wind_fan_fire: 21,
  tiangong_upgrade: 17,
  double_bounty_haste: 12,
  swift_edict: 14,
  ink_sea_interest: 15,
  armor_pierce_edge: 3,
  iron_wall_summons: 10,
  wenxin_eternal: 11,
  rapid_brushstrokes: 0,
  hero_enlightenment: 18,
  thunder_calligraphy: 16,
};

export const DEITY_SKILL_ICON_MAP: Record<string, number> = {
  // 狼毫笔 → 钟馗 / 吕洞宾
  zhongkui_fan: 0,
  zhongkui_crit: 2,
  ludongbin_shred: 3,
  ludongbin_exec: 4,

  // 端砚池 → 孟婆 / 东海龙王敖广
  mengpo_poison: 8,
  mengpo_puppet: 7,
  aoguang_tidal: 6,
  aoguang_devour: 23,

  // 朱砂印 → 托塔天王李靖 / 二郎神杨戬
  lijing_burn: 22,
  lijing_quake: 22,
  yangjian_troops: 10,
  yangjian_eye: 9,

  // 水墨扇 → 铁扇公主 / 风伯飞廉
  tieshan_hurricane: 21,
  tieshan_antiair: 5,
  feilian_warp: 21,
  feilian_haste: 14,

  // 古琴台 → 女娲 / 伏羲
  nuwa_sonic: 11,
  nuwa_shield: 17,
  fuxi_bagua: 9,
  fuxi_aura: 11,

  // 八卦丹炉 → 太上老君 / 哪吒
  laojun_samadhi: 16,
  laojun_pill: 7,
  nezha_ring: 22,
  nezha_ribbon: 22,

  // 聚灵神坛 → 孙悟空 / 后羿
  wukong_clones: 10,
  wukong_havoc: 5,
  houyi_pierce: 3,
  houyi_volley: 4,
};

export function getDeitySkillIcon(skillId: string): number {
  return DEITY_SKILL_ICON_MAP[skillId] ?? 22;
}

export function getAtlasIconStyle(index: number): string {
  const safeIdx = Math.max(0, Math.min(ICON_ATLAS_COLS * ICON_ATLAS_ROWS - 1, Math.floor(index)));
  const col = safeIdx % ICON_ATLAS_COLS;
  const row = Math.floor(safeIdx / ICON_ATLAS_COLS);
  const posX = (col / (ICON_ATLAS_COLS - 1)) * 100;
  const posY = (row / (ICON_ATLAS_ROWS - 1)) * 100;
  return `background-position: ${posX.toFixed(4)}% ${posY.toFixed(4)}%;`;
}

export function renderAtlasIconHtml(
  index: number,
  extraClass = '',
  ariaLabel?: string
): string {
  const cls = extraClass ? `atlas-icon ${extraClass}` : 'atlas-icon';
  const aria = ariaLabel ? ` role="img" aria-label="${ariaLabel}"` : ' aria-hidden="true"';
  return `<span class="${cls}" style="${getAtlasIconStyle(index)}"${aria}></span>`;
}

export const MENU_ICON_ATLAS_URL = 'assets/main_menu_icons_atlas.png';
export const MENU_ICON_COLS = 4;
export const MENU_ICON_ROWS = 2;

export const MENU_ICONS = {
  compendium: 0, // 第1行第1格：古籍青兽徽章
  talent: 1,     // 第1行第2格：朱砂八卦星图秘典徽章
  settings: 2,   // 第1行第3格：古铜祥云齿轮徽章
  endless: 3,    // 第1行第4格：赤雷玄龙漩涡徽章
  wenxin: 4,     // 第2行第1格：朱砂八芒星印
  coins: 5,      // 第2行第2格：古铜方孔钱
  lock: 6,       // 第2行第3格：中式古锁图标
  cleared: 7,    // 第2行第4格：双剑胜徽图标
} as const;

export type MenuIconKey = keyof typeof MENU_ICONS;

export function getMenuIconStyle(key: MenuIconKey): string {
  const idx = MENU_ICONS[key];
  const col = idx % MENU_ICON_COLS;
  const row = Math.floor(idx / MENU_ICON_COLS);
  const posX = (col / (MENU_ICON_COLS - 1)) * 100;
  const posY = (row / (MENU_ICON_ROWS - 1)) * 100;
  return `background-position: ${posX.toFixed(4)}% ${posY.toFixed(4)}%;`;
}

export function renderMenuIconHtml(
  key: MenuIconKey,
  extraClass = '',
  ariaLabel?: string
): string {
  const cls = extraClass ? `menu-atlas-icon ${extraClass}` : 'menu-atlas-icon';
  const aria = ariaLabel ? ` role="img" aria-label="${ariaLabel}"` : ' aria-hidden="true"';
  return `<span class="${cls}" style="${getMenuIconStyle(key)}"${aria}></span>`;
}

