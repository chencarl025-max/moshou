import type { TowerBranchId } from './types';

// ============================================================
// 1. 神祇羁绊（仙阵共鸣）系统 (Deity Bonds)
// ============================================================

export type BondId =
  | 'bond_tianting'
  | 'bond_tiangong'
  | 'bond_youming'
  | 'bond_chuangshi'
  | 'bond_jianzhi';

export interface DeityBondConfig {
  id: BondId;
  name: string;
  sealChar: string;
  requiredDeities: TowerBranchId[];
  deityNames: string[];
  shortEffect: string;
  fullEffect: string;
  accentHex: string;
}

export interface DeityBondSnapshot {
  id: BondId;
  name: string;
  sealChar: string;
  active: boolean;
  presentCount: number;
  requiredCount: number;
  members: Array<{
    branchId: TowerBranchId;
    name: string;
    present: boolean;
  }>;
  shortEffect: string;
  fullEffect: string;
  accentHex: string;
}

export const DEITY_BOND_ORDER: BondId[] = [
  'bond_tianting',
  'bond_tiangong',
  'bond_youming',
  'bond_chuangshi',
  'bond_jianzhi',
];

export const DEITY_BOND_CONFIGS: Record<BondId, DeityBondConfig> = {
  bond_tianting: {
    id: 'bond_tianting',
    name: '天庭战神',
    sealChar: '战',
    requiredDeities: ['seal_yangjian', 'furnace_nezha', 'seal_lijing'],
    deityNames: ['二郎神杨戬', '哪吒', '托塔天王李靖'],
    shortEffect: '召唤兵攻速+50% · 免疫击退',
    fullEffect: '所有召唤兵（剑客、道兵、猴兵、哮天犬、墨虎等）攻击速度 +50%，且免疫击退与巨浪溃散。',
    accentHex: '#C83C2B',
  },
  bond_tiangong: {
    id: 'bond_tiangong',
    name: '大闹天宫',
    sealChar: '闹',
    requiredDeities: ['altar_wukong', 'fan_tieshan', 'inkstone_aoguang'],
    deityNames: ['孙悟空', '铁扇公主', '东海龙王敖广'],
    shortEffect: '猴兵溅射 · 飓风落雷',
    fullEffect: '孙悟空猴兵分身普攻附带范围溅射伤害；铁扇公主芭蕉飓风命中时降下连环落雷造成无视护甲雷伤。',
    accentHex: '#D89028',
  },
  bond_youming: {
    id: 'bond_youming',
    name: '幽冥判官',
    sealChar: '冥',
    requiredDeities: ['brush_zhongkui', 'inkstone_mengpo'],
    deityNames: ['钟馗', '孟婆'],
    shortEffect: '毒墨爆裂 · 双倍墨傀',
    fullEffect: '在毒墨/蚀毒状态下阵亡的异兽触发水墨爆炸（范围真伤），并产出双倍墨傀拦敌。',
    accentHex: '#3B6E68',
  },
  bond_chuangshi: {
    id: 'bond_chuangshi',
    name: '上古创世',
    sealChar: '创',
    requiredDeities: ['guqin_nuwa', 'guqin_fuxi', 'furnace_laojun'],
    deityNames: ['女娲', '伏羲', '太上老君'],
    shortEffect: '全塔技能CD-30% · 每波回2血',
    fullEffect: '所有防御塔专属技能冷却缩减 30%；每波清场时为文心亭回复 2 点生命值。',
    accentHex: '#B68B4C',
  },
  bond_jianzhi: {
    id: 'bond_jianzhi',
    name: '剑指苍穹',
    sealChar: '剑',
    requiredDeities: ['brush_ludongbin', 'altar_houyi'],
    deityNames: ['吕洞宾', '后羿'],
    shortEffect: '单体100%破甲 · Boss增伤40%',
    fullEffect: '所有单体攻击 100% 无视敌军护甲，全军对关底首领（Boss）伤害额外 +40%。',
    accentHex: '#B84426',
  },
};

export function evaluateDeityBonds(presentBranches: Set<TowerBranchId>): DeityBondSnapshot[] {
  return DEITY_BOND_ORDER.map((id) => {
    const cfg = DEITY_BOND_CONFIGS[id];
    const members = cfg.requiredDeities.map((branchId, idx) => ({
      branchId,
      name: cfg.deityNames[idx],
      present: presentBranches.has(branchId),
    }));
    const presentCount = members.filter((m) => m.present).length;
    return {
      id,
      name: cfg.name,
      sealChar: cfg.sealChar,
      active: presentCount === cfg.requiredDeities.length,
      presentCount,
      requiredCount: cfg.requiredDeities.length,
      members,
      shortEffect: cfg.shortEffect,
      fullEffect: cfg.fullEffect,
      accentHex: cfg.accentHex,
    };
  });
}

// ============================================================
// 2. 水墨主将（可移动英雄）系统 (Movable Ink-Wash Hero)
// ============================================================

export type HeroId = 'libai' | 'maliang' | 'xuannv';

export interface HeroConfig {
  id: HeroId;
  name: string;
  title: string;
  sealChar: string;
  roleTag: string;
  unlockCost: number; // 0 = default unlocked
  accentHex: string;
  accentColor: number;
  baseHp: number;
  hpPerLevel: number;
  baseAtk: number;
  atkPerLevel: number;
  attackCooldown: number;
  attackRange: number; // melee ~58, ranged 175-210
  moveSpeed: number;
  maxEngage: number;
  skillName: string;
  skillCooldown: number;
  skillDesc: string;
  shortBio: string;
  textureKey: string;
}

export interface HeroStateSnapshot {
  id: HeroId;
  name: string;
  title: string;
  sealChar: string;
  level: number;
  maxLevel: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  atk: number;
  alive: boolean;
  respawnRemaining: number;
  moveMode: boolean;
  skillName: string;
  skillCooldownRemaining: number;
  skillMaxCooldown: number;
  x: number;
  y: number;
  totalDamage: number;
  killCount: number;
}

export const HERO_ORDER: HeroId[] = ['libai', 'maliang', 'xuannv'];

export const HERO_MAX_LEVEL = 10;

export const HERO_XP_THRESHOLDS = [0, 55, 130, 225, 345, 490, 660, 860, 1100, 1380];

export const HERO_RESPAWN_DURATION = 15;

export const HERO_CONFIGS: Record<HeroId, HeroConfig> = {
  libai: {
    id: 'libai',
    name: '墨侠·李白',
    title: '青莲剑仙',
    sealChar: '侠',
    roleTag: '近战连斩',
    unlockCost: 0,
    accentHex: '#3B6E68',
    accentColor: 0x3b6e68,
    baseHp: 390,
    hpPerLevel: 58,
    baseAtk: 44,
    atkPerLevel: 10,
    attackCooldown: 0.62,
    attackRange: 64,
    moveSpeed: 185,
    maxEngage: 3,
    skillName: '青莲剑歌',
    skillCooldown: 7.5,
    skillDesc: '自动瞬移连斩周围最多5名异兽，造成高额无视护甲剑伤',
    shortBio: '近战高机动剑客 · 自动施放「青莲剑歌」瞬移连斩',
    textureKey: 'hero_libai',
  },
  maliang: {
    id: 'maliang',
    name: '神笔·马良',
    title: '妙笔生花',
    sealChar: '笔',
    roleTag: '画墙唤虎',
    unlockCost: 150,
    accentHex: '#B68B4C',
    accentColor: 0xb68b4c,
    baseHp: 330,
    hpPerLevel: 44,
    baseAtk: 35,
    atkPerLevel: 8,
    attackCooldown: 0.85,
    attackRange: 175,
    moveSpeed: 162,
    maxEngage: 2,
    skillName: '神笔画灵',
    skillCooldown: 10.5,
    skillDesc: '定期在路径画出一道水墨石墙挡路，并唤出水墨猛虎协助近战',
    shortBio: '远程召唤主将 · 画墨墙阻路并唤水墨猛虎扑敌',
    textureKey: 'hero_maliang',
  },
  xuannv: {
    id: 'xuannv',
    name: '九天玄女',
    title: '太元圣女',
    sealChar: '玄',
    roleTag: '光环定身',
    unlockCost: 250,
    accentHex: '#C83C2B',
    accentColor: 0xc83c2b,
    baseHp: 310,
    hpPerLevel: 40,
    baseAtk: 38,
    atkPerLevel: 8,
    attackCooldown: 0.9,
    attackRange: 210,
    moveSpeed: 168,
    maxEngage: 1,
    skillName: '定身天书',
    skillCooldown: 9.0,
    skillDesc: '自带友塔增伤光环，定期展开天书定身范围内全部敌军并破隐',
    shortBio: '法系辅助主将 · 周围友塔增伤光环 + 群体定身天书',
    textureKey: 'hero_xuannv',
  },
};

export function getHeroStatsForLevel(heroId: HeroId, level: number, atkBonusMult = 1): { maxHp: number; atk: number } {
  const cfg = HERO_CONFIGS[heroId];
  const lvOffset = Math.max(0, Math.min(HERO_MAX_LEVEL - 1, level - 1));
  return {
    maxHp: Math.round(cfg.baseHp + cfg.hpPerLevel * lvOffset),
    atk: Math.round((cfg.baseAtk + cfg.atkPerLevel * lvOffset) * atkBonusMult),
  };
}

// ============================================================
// 3. 局内 Roguelike「奇遇画卷」三选一 (In-Match Roguelike Scrolls)
// ============================================================

export type ScrollId =
  | 'crit_ink_blast'
  | 'wind_fan_fire'
  | 'tiangong_upgrade'
  | 'double_bounty_haste'
  | 'swift_edict'
  | 'ink_sea_interest'
  | 'armor_pierce_edge'
  | 'iron_wall_summons'
  | 'wenxin_eternal'
  | 'rapid_brushstrokes'
  | 'hero_enlightenment'
  | 'thunder_calligraphy';

export interface ScrollConfig {
  id: ScrollId;
  name: string;
  sealChar: string;
  tag: string;
  desc: string;
  accentHex: string;
  repeatable?: boolean;
}

export interface ScrollOfferSnapshot {
  waveCleared: number;
  choices: ScrollConfig[];
}

export const SCROLL_ORDER: ScrollId[] = [
  'crit_ink_blast',
  'wind_fan_fire',
  'tiangong_upgrade',
  'double_bounty_haste',
  'swift_edict',
  'ink_sea_interest',
  'armor_pierce_edge',
  'iron_wall_summons',
  'wenxin_eternal',
  'rapid_brushstrokes',
  'hero_enlightenment',
  'thunder_calligraphy',
];

export const SCROLL_CONFIGS: Record<ScrollId, ScrollConfig> = {
  crit_ink_blast: {
    id: 'crit_ink_blast',
    name: '暴击墨爆',
    sealChar: '爆',
    tag: '杀伐奇卷',
    desc: '全塔暴击率 +10%；所有防御塔暴击时引发水墨爆炸，对周围敌军造成 65% 溅射伤害。',
    accentHex: '#C83C2B',
  },
  wind_fan_fire: {
    id: 'wind_fan_fire',
    name: '风助火势',
    sealChar: '炎',
    tag: '元素共鸣',
    desc: '水墨扇与飓风命中处于灼烧或毒伤状态的敌人时，引爆烈焰额外造成 180 点真实伤害。',
    accentHex: '#D96B27',
  },
  tiangong_upgrade: {
    id: 'tiangong_upgrade',
    name: '天工开物',
    sealChar: '工',
    tag: '造化奇缘',
    desc: '立刻随机将场上 1 座未满级防御塔免费升阶 1 级（三阶可免费化灵）；若无塔可升则获 150 墨韵。',
    accentHex: '#B68B4C',
    repeatable: true,
  },
  double_bounty_haste: {
    id: 'double_bounty_haste',
    name: '重赏之下',
    sealChar: '赏',
    tag: '险中求富',
    desc: '击杀敌人掉落墨韵翻倍（×2），但所有敌军移动速度提升 20%。',
    accentHex: '#B68B4C',
  },
  swift_edict: {
    id: 'swift_edict',
    name: '神速敕令',
    sealChar: '敕',
    tag: '墨术精通',
    desc: '全局主动技能（点墨成兵、泼墨天降）冷却时间减半，并立刻刷新全部冷却。',
    accentHex: '#C83C2B',
  },
  ink_sea_interest: {
    id: 'ink_sea_interest',
    name: '墨海生息',
    sealChar: '息',
    tag: '生财之道',
    desc: '每波结束时，当前剩余墨韵额外产生 15% 利息（单波上限 240 墨韵）。',
    accentHex: '#3B6E68',
  },
  armor_pierce_edge: {
    id: 'armor_pierce_edge',
    name: '破甲神锋',
    sealChar: '破',
    tag: '锋芒毕露',
    desc: '全部防御塔与主将攻击额外无视目标 40% 物理护甲。',
    accentHex: '#4A4742',
  },
  iron_wall_summons: {
    id: 'iron_wall_summons',
    name: '铜墙铁壁',
    sealChar: '壁',
    tag: '兵阵强化',
    desc: '所有召唤兵（剑客、纸兵、道兵、猴兵、哮天犬、墨傀、墨虎）生命值与攻击力 +60%。',
    accentHex: '#3B6E68',
  },
  wenxin_eternal: {
    id: 'wenxin_eternal',
    name: '文心永固',
    sealChar: '固',
    tag: '守心秘卷',
    desc: '文心亭立刻回复 5 点生命值，且本局生命上限永久 +5。',
    accentHex: '#C83C2B',
    repeatable: true,
  },
  rapid_brushstrokes: {
    id: 'rapid_brushstrokes',
    name: '连珠妙笔',
    sealChar: '疾',
    tag: '笔走龙蛇',
    desc: '全部防御塔攻击速度永久提升 +20%。',
    accentHex: '#1E1D1B',
    repeatable: true,
  },
  hero_enlightenment: {
    id: 'hero_enlightenment',
    name: '主将顿悟',
    sealChar: '悟',
    tag: '将星耀世',
    desc: '水墨主将立刻升 1 级，攻击力永久 +35%，且主将主动绝技冷却缩减 25%。',
    accentHex: '#B68B4C',
    repeatable: true,
  },
  thunder_calligraphy: {
    id: 'thunder_calligraphy',
    name: '落笔惊雷',
    sealChar: '雷',
    tag: '天雷墨韵',
    desc: '全塔攻击射程 +15%，且攻击命中时有 14% 概率降下 95 点真实伤害的朱砂墨雷。',
    accentHex: '#6B5B95',
  },
};

export function drawScrollChoices(ownedScrolls: ScrollId[], count = 3): ScrollConfig[] {
  const ownedSet = new Set(ownedScrolls);
  const pool = SCROLL_ORDER.filter((id) => {
    const cfg = SCROLL_CONFIGS[id];
    return cfg.repeatable || !ownedSet.has(id);
  });
  const source = pool.length >= count ? [...pool] : [...SCROLL_ORDER];
  // Fisher-Yates shuffle
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, count).map((id) => SCROLL_CONFIGS[id]);
}
