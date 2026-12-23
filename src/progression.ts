import { HERO_ORDER, type HeroId } from './systems';
import {
  COMPENDIUM_BEAST_SET,
  COMPENDIUM_DEITY_SET,
  COMPENDIUM_MILESTONE_STEP,
  COMPENDIUM_TOTAL_COUNT,
} from './compendium';
import type { EnemyType, TowerBranchId } from './types';

export type TribulationId = 'swift_beasts' | 'ink_shortage' | 'seal_arts';

export interface TribulationConfig {
  id: TribulationId;
  name: string;
  sealChar: string;
  shortTag: string;
  desc: string;
  coinBonusPct: number;
}

export const TRIBULATION_ORDER: TribulationId[] = ['swift_beasts', 'ink_shortage', 'seal_arts'];

export const TRIBULATION_CONFIGS: Record<TribulationId, TribulationConfig> = {
  swift_beasts: {
    id: 'swift_beasts',
    name: '异兽疾行',
    sealChar: '疾',
    shortTag: '移速 +20%',
    desc: '所有浊墨异兽与首领移动速度提升 20%',
    coinBonusPct: 40,
  },
  ink_shortage: {
    id: 'ink_shortage',
    name: '墨韵紧缺',
    sealChar: '紧',
    shortTag: '建塔 +15%',
    desc: '建造防御塔所需墨韵消耗增加 15%',
    coinBonusPct: 40,
  },
  seal_arts: {
    id: 'seal_arts',
    name: '禁绝墨术',
    sealChar: '禁',
    shortTag: '禁用大招',
    desc: '封印全局主动墨术（点墨成兵、泼墨天降）',
    coinBonusPct: 40,
  },
};

export function getTribulationCoinMultiplier(active: TribulationId[]): number {
  return Number((1 + active.length * 0.4).toFixed(2));
}

export type TalentTreeId = 'blade' | 'arcane' | 'wenxin';

export type TalentNodeId =
  // 左树【锋芒系·剑墨杀伐】
  | 'blade_speed'
  | 'blade_atk'
  | 'blade_crit'
  | 'blade_pierce'
  | 'blade_frenzy'
  | 'blade_range'
  | 'blade_keystone'
  // 中树【玄奇系·奇门阵法】
  | 'arcane_cc'
  | 'arcane_summon'
  | 'arcane_dot'
  | 'arcane_reveal'
  | 'arcane_extra_unit'
  | 'arcane_necro'
  | 'arcane_keystone'
  // 右树【文心系·天道造化】
  | 'wenxin_start'
  | 'wenxin_discount'
  | 'wenxin_bounty'
  | 'wenxin_interest'
  | 'wenxin_cd'
  | 'wenxin_recycle'
  | 'wenxin_keystone';

export type TalentId = TalentNodeId;
export type SatchelId = 'starting_ink' | 'pavilion_hp' | 'kill_ink';

export interface TalentNodeConfig {
  id: TalentNodeId;
  tree: TalentTreeId;
  tier: 1 | 2 | 3 | 4;
  col: 0 | 1 | 2; // 0=left, 1=center (keystone), 2=right
  requiredTreePoints: 0 | 3 | 6 | 9;
  maxRank: number;
  name: string;
  badge: string;
  shortDesc: string;
  rankEffects: string[];
  isKeystone?: boolean;
}

export interface TalentTreeConfig {
  id: TalentTreeId;
  name: string;
  subtitle: string;
  accentHex: string;
  badge: string;
  nodes: TalentNodeId[];
}

export interface SatchelConfig {
  id: SatchelId;
  name: string;
  badge: string;
  maxLevel: number;
  costs: number[];
  perLevelLabel: string;
  desc: string;
  formatTotal: (level: number) => string;
}

export interface MetaProgressSave {
  version: number;
  levelStars: Record<number, number>;
  clearedLevels: number[];
  firstClearedChapters: number[];
  ancientCoins: number;
  talents: Record<TalentNodeId, number>;
  satchel: Record<SatchelId, number>;
  unlockedHeroes: HeroId[];
  selectedHero: HeroId;
  endlessBestWave: number;
  activeTribulations: TribulationId[];
  encounteredBeasts: EnemyType[];
  unlockedDeities: TowerBranchId[];
  compendiumRewardedPoints: number;
}

export interface MetaBonuses {
  // 锋芒系·剑墨杀伐
  globalSpeedMult: number; // +8% / +16%
  globalDamageMult: number; // +10% / +20%
  globalCritChance: number; // 10% / 20%
  globalArmorPierce: number; // 25% / 50%
  killFrenzyBonus: number; // +20% / +40% atk speed for 3s
  globalRangeMult: number; // +10% / +20%
  keystoneSwordVolley: boolean; // 剑意通神

  // 玄奇系·奇门阵法
  ccDurationMult: number; // +20% / +40%
  summonStatMult: number; // +20% / +40%
  dotDamageMult: number; // +25% / +50%
  slowedVulnBonus: number; // +10% / +20%
  revealExtraDuration: number; // +3s / +6s
  aoeRevealEnabled: boolean; // 范围破隐
  extraSummonCount: number; // +1 / +2
  necroPuppetChance: number; // 20% / 40%
  keystoneWanling: boolean; // 万灵护法

  // 文心系·天道造化
  talentStartingInk: number; // +40 / +85
  towerCostMult: number; // 0.92 / 0.85
  talentKillInkBonus: number; // +12% / +25%
  waveInterestRate: number; // 8% / 16%
  globalSkillCdMult: number; // 0.82 / 0.68
  sellRefundRatio: number; // 0.70 / 0.85 / 1.00
  sellExplodeDamage: number; // 0 / 180 / 320
  keystoneOracleThunder: boolean; // 天降神谕

  // 文房行囊（古墨币）
  bonusStartingInk: number; // satchel + talent combined
  bonusMaxLives: number; // +4 per satchel level
  killInkMult: number; // satchel + talent combined
}

export interface VictoryRewardSnapshot {
  levelId: number;
  stageCode?: string;
  chapterId?: number;
  chapterName?: string;
  starsEarned: number;
  prevBestStars: number;
  newWenxinPoints: number;
  coinsEarned: number;
  baseCoinsEarned?: number;
  hpRatioPct: number;
  tribulationCount?: number;
  tribulationMult?: number;
  chapterFirstClear?: boolean;
  chapterFirstClearWenxin?: number;
  chapterFirstClearCoins?: number;
  isEndless?: boolean;
  wavesCleared?: number;
  prevBestWave?: number;
  isNewRecord?: boolean;
}

export interface MetaProgressSnapshot {
  levelStars: Record<number, number>;
  firstClearedChapters: number[];
  totalStars: number;
  maxTotalStars: number;
  availableWenxinPoints: number;
  spentWenxinPoints: number;
  compendiumWenxinPoints: number;
  chapterClearWenxinPoints: number;
  treePoints: Record<TalentTreeId, number>;
  ancientCoins: number;
  talents: Record<TalentNodeId, number>;
  satchel: Record<SatchelId, number>;
  unlockedHeroes: HeroId[];
  selectedHero: HeroId;
  testBonusPoints: number;
  endlessBestWave: number;
  activeTribulations: TribulationId[];
  encounteredBeasts: EnemyType[];
  unlockedDeities: TowerBranchId[];
  compendiumUnlockedCount: number;
  compendiumTotalCount: number;
  compendiumNextMilestoneRemaining: number;
}

export const TALENT_TREE_ORDER: TalentTreeId[] = ['blade', 'arcane', 'wenxin'];

export const TALENT_NODE_CONFIGS: Record<TalentNodeId, TalentNodeConfig> = {
  // === 左树【锋芒系·剑墨杀伐】 ===
  blade_speed: {
    id: 'blade_speed',
    tree: 'blade',
    tier: 1,
    col: 0,
    requiredTreePoints: 0,
    maxRank: 2,
    name: '疾锋连笔',
    badge: '疾',
    shortDesc: '全塔攻速提升',
    rankEffects: ['全部防御塔攻击速度 +8%', '全部防御塔攻击速度 +16%'],
  },
  blade_atk: {
    id: 'blade_atk',
    tree: 'blade',
    tier: 1,
    col: 2,
    requiredTreePoints: 0,
    maxRank: 2,
    name: '铁画银钩',
    badge: '锋',
    shortDesc: '全塔攻击提升',
    rankEffects: ['全部防御塔基础攻击力 +10%', '全部防御塔基础攻击力 +20%'],
  },
  blade_crit: {
    id: 'blade_crit',
    tree: 'blade',
    tier: 2,
    col: 0,
    requiredTreePoints: 3,
    maxRank: 2,
    name: '朱砂点睛',
    badge: '暴',
    shortDesc: '全塔暴击率提升',
    rankEffects: ['全部防御塔获得 10% 双倍暴击率', '全部防御塔获得 20% 双倍暴击率'],
  },
  blade_pierce: {
    id: 'blade_pierce',
    tree: 'blade',
    tier: 2,
    col: 2,
    requiredTreePoints: 3,
    maxRank: 2,
    name: '破甲重锋',
    badge: '破',
    shortDesc: '全塔护甲穿透',
    rankEffects: ['全部防御塔攻击无视目标 25% 护甲', '全部防御塔攻击无视目标 50% 护甲'],
  },
  blade_frenzy: {
    id: 'blade_frenzy',
    tree: 'blade',
    tier: 3,
    col: 0,
    requiredTreePoints: 6,
    maxRank: 2,
    name: '杀意狂暴',
    badge: '狂',
    shortDesc: '击杀触发攻速狂暴',
    rankEffects: ['防御塔击杀异兽后 3 秒内攻速 +20%', '防御塔击杀异兽后 3 秒内攻速 +40%'],
  },
  blade_range: {
    id: 'blade_range',
    tree: 'blade',
    tier: 3,
    col: 2,
    requiredTreePoints: 6,
    maxRank: 2,
    name: '墨韵致远',
    badge: '远',
    shortDesc: '全塔射程增加',
    rankEffects: ['全部防御塔攻击射程 +10%', '全部防御塔攻击射程 +20%'],
  },
  blade_keystone: {
    id: 'blade_keystone',
    tree: 'blade',
    tier: 4,
    col: 1,
    requiredTreePoints: 9,
    maxRank: 1,
    name: '剑意通神',
    badge: '剑',
    shortDesc: '神祇施法 · 全图齐射剑气',
    rankEffects: ['终极基石：任意四阶神话人物释放专属技能时，全图所有防御塔同时齐射追踪剑气斩击最近异兽！'],
    isKeystone: true,
  },

  // === 中树【玄奇系·奇门阵法】 ===
  arcane_cc: {
    id: 'arcane_cc',
    tree: 'arcane',
    tier: 1,
    col: 0,
    requiredTreePoints: 0,
    maxRank: 2,
    name: '奇门滞敌',
    badge: '滞',
    shortDesc: '控场时长延长',
    rankEffects: ['全部减速、眩晕、定身等控场时间 +20%', '全部减速、眩晕、定身等控场时间 +40%'],
  },
  arcane_summon: {
    id: 'arcane_summon',
    tree: 'arcane',
    tier: 1,
    col: 2,
    requiredTreePoints: 0,
    maxRank: 2,
    name: '点墨壮兵',
    badge: '壮',
    shortDesc: '召唤物攻血强化',
    rankEffects: ['全部召唤物（剑客/道兵/猴兵/哮天犬/墨傀）生命与攻击 +20%', '全部召唤物生命与攻击 +40%'],
  },
  arcane_dot: {
    id: 'arcane_dot',
    tree: 'arcane',
    tier: 2,
    col: 0,
    requiredTreePoints: 3,
    maxRank: 2,
    name: '蚀骨毒韵',
    badge: '毒',
    shortDesc: '减速易伤与毒灼增伤',
    rankEffects: ['毒伤/灼烧伤害 +25%，受减速异兽额外易伤 +10%', '毒伤/灼烧伤害 +50%，受减速异兽额外易伤 +20%'],
  },
  arcane_reveal: {
    id: 'arcane_reveal',
    tree: 'arcane',
    tier: 2,
    col: 2,
    requiredTreePoints: 3,
    maxRank: 2,
    name: '破妄慧眼',
    badge: '眼',
    shortDesc: '范围破隐与显形延长',
    rankEffects: ['范围攻击与法阵可震破隐身，显形锁定时间 +3 秒', '大范围破隐，显形锁定时间 +6 秒且显形期易伤 +15%'],
  },
  arcane_extra_unit: {
    id: 'arcane_extra_unit',
    tree: 'arcane',
    tier: 3,
    col: 0,
    requiredTreePoints: 6,
    maxRank: 2,
    name: '撒豆成兵',
    badge: '众',
    shortDesc: '召唤数量上限提升',
    rankEffects: ['「点墨成兵」及兵营/神祇召唤上限 +1 名', '「点墨成兵」及兵营/神祇召唤上限 +2 名'],
  },
  arcane_necro: {
    id: 'arcane_necro',
    tree: 'arcane',
    tier: 3,
    col: 2,
    requiredTreePoints: 6,
    maxRank: 2,
    name: '招魂墨傀',
    badge: '傀',
    shortDesc: '击杀招魂化墨傀',
    rankEffects: ['受减速/眩晕/中毒的地面异兽阵亡时，20% 概率化为墨傀拦路', '40% 概率就地化为强力墨傀拦路战斗'],
  },
  arcane_keystone: {
    id: 'arcane_keystone',
    tree: 'arcane',
    tier: 4,
    col: 1,
    requiredTreePoints: 9,
    maxRank: 1,
    name: '万灵护法',
    badge: '灵',
    shortDesc: '三神聚首 · 全图减速+召唤自爆',
    rankEffects: ['终极基石：场上同时存在 3 位以上不同神话人物时，触发全图 25% 减速光环，且所有召唤物阵亡时引爆墨魂真伤！'],
    isKeystone: true,
  },

  // === 右树【文心系·天道造化】 ===
  wenxin_start: {
    id: 'wenxin_start',
    tree: 'wenxin',
    tier: 1,
    col: 0,
    requiredTreePoints: 0,
    maxRank: 2,
    name: '开卷充墨',
    badge: '初',
    shortDesc: '开局初始墨韵增加',
    rankEffects: ['每局开局初始墨韵额外 +40', '每局开局初始墨韵额外 +85'],
  },
  wenxin_discount: {
    id: 'wenxin_discount',
    tree: 'wenxin',
    tier: 1,
    col: 2,
    requiredTreePoints: 0,
    maxRank: 2,
    name: '惜墨如金',
    badge: '省',
    shortDesc: '建塔与升级降价',
    rankEffects: ['全部防御塔建造与升阶费用降低 8%', '全部防御塔建造与升阶费用降低 15%'],
  },
  wenxin_bounty: {
    id: 'wenxin_bounty',
    tree: 'wenxin',
    tier: 2,
    col: 0,
    requiredTreePoints: 3,
    maxRank: 2,
    name: '赏墨生财',
    badge: '赏',
    shortDesc: '杀怪赏金提升',
    rankEffects: ['击杀异兽获得墨韵赏金 +12%', '击杀异兽获得墨韵赏金 +25%'],
  },
  wenxin_interest: {
    id: 'wenxin_interest',
    tree: 'wenxin',
    tier: 2,
    col: 2,
    requiredTreePoints: 3,
    maxRank: 2,
    name: '余墨生息',
    badge: '息',
    shortDesc: '波次剩余墨韵生息',
    rankEffects: ['每波结束时，剩余墨韵产生 8% 利息（上限 80）', '每波结束时，剩余墨韵产生 16% 利息（上限 140）'],
  },
  wenxin_cd: {
    id: 'wenxin_cd',
    tree: 'wenxin',
    tier: 3,
    col: 0,
    requiredTreePoints: 6,
    maxRank: 2,
    name: '天道迅捷',
    badge: '迅',
    shortDesc: '全局大招冷却缩减',
    rankEffects: ['「点墨成兵」「泼墨天降」冷却时间缩减 18%', '全局主动技能冷却时间缩减 32%'],
  },
  wenxin_recycle: {
    id: 'wenxin_recycle',
    tree: 'wenxin',
    tier: 3,
    col: 2,
    requiredTreePoints: 6,
    maxRank: 2,
    name: '破阵归墨',
    badge: '爆',
    shortDesc: '拆塔全额返还并引爆',
    rankEffects: ['拆塔返还 85% 墨韵，并在原位引爆 180 点范围墨爆伤害', '拆塔 100% 全额返还墨韵，并引爆 320 点范围真伤与眩晕'],
  },
  wenxin_keystone: {
    id: 'wenxin_keystone',
    tree: 'wenxin',
    tier: 4,
    col: 1,
    requiredTreePoints: 9,
    maxRank: 1,
    name: '天降神谕',
    badge: '谕',
    shortDesc: '危难天雷 · 免费泼墨赠韵',
    rankEffects: ['终极基石：文心亭扣血时自动免费释放一次「泼墨天降」轰击来敌并赠送 100 墨韵（内置12秒冷却）！'],
    isKeystone: true,
  },
};

export const TALENT_TREE_CONFIGS: Record<TalentTreeId, TalentTreeConfig> = {
  blade: {
    id: 'blade',
    name: '锋芒系',
    subtitle: '剑墨杀伐',
    accentHex: '#C83C2B',
    badge: '锋',
    nodes: [
      'blade_speed',
      'blade_atk',
      'blade_crit',
      'blade_pierce',
      'blade_frenzy',
      'blade_range',
      'blade_keystone',
    ],
  },
  arcane: {
    id: 'arcane',
    name: '玄奇系',
    subtitle: '奇门阵法',
    accentHex: '#3B6E68',
    badge: '玄',
    nodes: [
      'arcane_cc',
      'arcane_summon',
      'arcane_dot',
      'arcane_reveal',
      'arcane_extra_unit',
      'arcane_necro',
      'arcane_keystone',
    ],
  },
  wenxin: {
    id: 'wenxin',
    name: '文心系',
    subtitle: '天道造化',
    accentHex: '#B68B4C',
    badge: '文',
    nodes: [
      'wenxin_start',
      'wenxin_discount',
      'wenxin_bounty',
      'wenxin_interest',
      'wenxin_cd',
      'wenxin_recycle',
      'wenxin_keystone',
    ],
  },
};

export const TALENT_ORDER: TalentNodeId[] = [
  ...TALENT_TREE_CONFIGS.blade.nodes,
  ...TALENT_TREE_CONFIGS.arcane.nodes,
  ...TALENT_TREE_CONFIGS.wenxin.nodes,
];

export const SATCHEL_ORDER: SatchelId[] = ['starting_ink', 'pavilion_hp', 'kill_ink'];

export const SATCHEL_CONFIGS: Record<SatchelId, SatchelConfig> = {
  starting_ink: {
    id: 'starting_ink',
    name: '初墨充盈',
    badge: '墨',
    maxLevel: 4,
    costs: [80, 140, 220, 320],
    perLevelLabel: '每级初始墨韵 +25',
    desc: '进入任意画卷时携带更多初始墨韵',
    formatTotal: (lv) => (lv > 0 ? `+${lv * 25} 墨韵` : '尚未研置'),
  },
  pavilion_hp: {
    id: 'pavilion_hp',
    name: '文心固本',
    badge: '亭',
    maxLevel: 3,
    costs: [100, 180, 280],
    perLevelLabel: '每级生命上限 +4',
    desc: '加固文心亭文脉结界，永久提升生命上限',
    formatTotal: (lv) => (lv > 0 ? `+${lv * 4} 生命` : '尚未研置'),
  },
  kill_ink: {
    id: 'kill_ink',
    name: '赏墨有道',
    badge: '赏',
    maxLevel: 3,
    costs: [90, 160, 260],
    perLevelLabel: '每级击杀墨韵 +8%',
    desc: '降伏浊墨异兽时回收更多墨韵',
    formatTotal: (lv) => (lv > 0 ? `+${lv * 8}% 赏墨` : '尚未研置'),
  },
};

export const META_STORAGE_KEY = 'moshou_meta_progress_v4';
export const TEST_UNLOCK_BONUS_WENXIN = 20;

export function createEmptyTalents(): Record<TalentNodeId, number> {
  const out = {} as Record<TalentNodeId, number>;
  for (const id of TALENT_ORDER) out[id] = 0;
  return out;
}

export const TOTAL_CAMPAIGN_LEVELS = 18;
export const TOTAL_CHAPTERS = 6;
export const MAX_CAMPAIGN_STARS = TOTAL_CAMPAIGN_LEVELS * 3; // 54

export function createDefaultMetaSave(): MetaProgressSave {
  return {
    version: 8,
    levelStars: {},
    clearedLevels: [],
    firstClearedChapters: [],
    ancientCoins: 0,
    talents: createEmptyTalents(),
    satchel: {
      starting_ink: 0,
      pavilion_hp: 0,
      kill_ink: 0,
    },
    unlockedHeroes: ['libai'],
    selectedHero: 'libai',
    endlessBestWave: 0,
    activeTribulations: [],
    encounteredBeasts: [],
    unlockedDeities: [],
    compendiumRewardedPoints: 0,
  };
}

export function sanitizeMetaSave(raw: unknown): MetaProgressSave {
  const def = createDefaultMetaSave();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Record<string, unknown>;
  const rawVersion = typeof obj.version === 'number' && Number.isFinite(obj.version) ? obj.version : 0;
  const isLegacySixLevelSave = rawVersion < 8;

  if (obj.levelStars && typeof obj.levelStars === 'object') {
    for (const [k, v] of Object.entries(obj.levelStars as Record<string, unknown>)) {
      const id = Number(k);
      const stars = typeof v === 'number' ? Math.max(0, Math.min(3, Math.floor(v))) : 0;
      if (isLegacySixLevelSave) {
        // Legacy 1..6 chapters -> map old chapter c stars to Boss stage c*3 (3,6,9,12,15,18)
        if (Number.isInteger(id) && id >= 1 && id <= 6 && stars > 0) {
          def.levelStars[id * 3] = stars;
          for (let s = (id - 1) * 3 + 1; s <= id * 3; s++) {
            if (!def.clearedLevels.includes(s)) def.clearedLevels.push(s);
          }
        }
      } else {
        if (Number.isInteger(id) && id >= 1 && id <= TOTAL_CAMPAIGN_LEVELS && stars > 0) {
          def.levelStars[id] = stars;
        }
      }
    }
  }

  if (Array.isArray(obj.clearedLevels)) {
    for (const x of obj.clearedLevels) {
      if (typeof x !== 'number' || !Number.isInteger(x)) continue;
      if (isLegacySixLevelSave) {
        if (x >= 1 && x <= 6) {
          for (let s = (x - 1) * 3 + 1; s <= x * 3; s++) {
            if (!def.clearedLevels.includes(s)) def.clearedLevels.push(s);
          }
        }
      } else if (x >= 1 && x <= TOTAL_CAMPAIGN_LEVELS) {
        if (!def.clearedLevels.includes(x)) def.clearedLevels.push(x);
      }
    }
  }
  for (const idStr of Object.keys(def.levelStars)) {
    const id = Number(idStr);
    if (!def.clearedLevels.includes(id)) def.clearedLevels.push(id);
  }
  def.clearedLevels.sort((a, b) => a - b);

  if (Array.isArray(obj.firstClearedChapters)) {
    def.firstClearedChapters = Array.from(
      new Set(
        obj.firstClearedChapters.filter(
          (c): c is number => typeof c === 'number' && Number.isInteger(c) && c >= 1 && c <= TOTAL_CHAPTERS
        )
      )
    ).sort((a, b) => a - b);
  }

  if (typeof obj.ancientCoins === 'number' && Number.isFinite(obj.ancientCoins)) {
    def.ancientCoins = Math.max(0, Math.floor(obj.ancientCoins));
  }

  if (obj.talents && typeof obj.talents === 'object') {
    const tObj = obj.talents as Record<string, unknown>;
    for (const tid of TALENT_ORDER) {
      const val = tObj[tid];
      if (typeof val === 'number' && Number.isFinite(val)) {
        const maxR = TALENT_NODE_CONFIGS[tid].maxRank;
        def.talents[tid] = Math.max(0, Math.min(maxR, Math.floor(val)));
      }
    }
  }

  if (obj.satchel && typeof obj.satchel === 'object') {
    const sObj = obj.satchel as Record<string, unknown>;
    for (const sid of SATCHEL_ORDER) {
      const val = sObj[sid];
      if (typeof val === 'number' && Number.isFinite(val)) {
        def.satchel[sid] = Math.max(0, Math.min(SATCHEL_CONFIGS[sid].maxLevel, Math.floor(val)));
      }
    }
  }

  const validHeroes = new Set<HeroId>(HERO_ORDER);
  if (Array.isArray(obj.unlockedHeroes)) {
    const filtered = obj.unlockedHeroes.filter(
      (h): h is HeroId => typeof h === 'string' && validHeroes.has(h as HeroId)
    );
    def.unlockedHeroes = Array.from(new Set<HeroId>(['libai', ...filtered]));
  }
  if (
    typeof obj.selectedHero === 'string' &&
    validHeroes.has(obj.selectedHero as HeroId) &&
    def.unlockedHeroes.includes(obj.selectedHero as HeroId)
  ) {
    def.selectedHero = obj.selectedHero as HeroId;
  }

  if (typeof obj.endlessBestWave === 'number' && Number.isFinite(obj.endlessBestWave)) {
    def.endlessBestWave = Math.max(0, Math.floor(obj.endlessBestWave));
  }

  const validTribs = new Set<TribulationId>(TRIBULATION_ORDER);
  if (Array.isArray(obj.activeTribulations)) {
    def.activeTribulations = Array.from(
      new Set(
        obj.activeTribulations.filter(
          (t): t is TribulationId => typeof t === 'string' && validTribs.has(t as TribulationId)
        )
      )
    );
  }

  if (Array.isArray(obj.encounteredBeasts)) {
    def.encounteredBeasts = Array.from(
      new Set(
        obj.encounteredBeasts.filter(
          (b): b is EnemyType => typeof b === 'string' && COMPENDIUM_BEAST_SET.has(b as EnemyType)
        )
      )
    );
  }

  if (Array.isArray(obj.unlockedDeities)) {
    def.unlockedDeities = Array.from(
      new Set(
        obj.unlockedDeities.filter(
          (d): d is TowerBranchId =>
            typeof d === 'string' && COMPENDIUM_DEITY_SET.has(d as TowerBranchId)
        )
      )
    );
  }

  const unlockedCount = def.encounteredBeasts.length + def.unlockedDeities.length;
  const computedMilestonePts = Math.floor(unlockedCount / COMPENDIUM_MILESTONE_STEP);
  const rawRewarded =
    typeof obj.compendiumRewardedPoints === 'number' && Number.isFinite(obj.compendiumRewardedPoints)
      ? Math.max(0, Math.floor(obj.compendiumRewardedPoints))
      : 0;
  def.compendiumRewardedPoints = Math.max(rawRewarded, computedMilestonePts);

  return def;
}

export function loadMetaProgressFromLocalStorage(): MetaProgressSave {
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createDefaultMetaSave();
    return sanitizeMetaSave(JSON.parse(raw));
  } catch {
    return createDefaultMetaSave();
  }
}

export function saveMetaProgressToLocalStorage(save: MetaProgressSave): void {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

export function getTotalEarnedStars(save: MetaProgressSave): number {
  let sum = 0;
  for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
    sum += save.levelStars[id] ?? 0;
  }
  return sum;
}

export function getChapterClearWenxinPoints(save: MetaProgressSave): number {
  return save.firstClearedChapters?.length ?? 0;
}

export function getCompendiumUnlockedCount(save: MetaProgressSave): number {
  return (save.encounteredBeasts?.length ?? 0) + (save.unlockedDeities?.length ?? 0);
}

export function getCompendiumWenxinPoints(save: MetaProgressSave): number {
  return Math.max(
    save.compendiumRewardedPoints ?? 0,
    Math.floor(getCompendiumUnlockedCount(save) / COMPENDIUM_MILESTONE_STEP)
  );
}

export function getTreeSpentPoints(save: MetaProgressSave, tree: TalentTreeId): number {
  let sum = 0;
  for (const tid of TALENT_TREE_CONFIGS[tree].nodes) {
    sum += save.talents[tid] ?? 0;
  }
  return sum;
}

export function getSpentWenxinPoints(save: MetaProgressSave): number {
  let sum = 0;
  for (const tid of TALENT_ORDER) {
    sum += save.talents[tid] ?? 0;
  }
  return sum;
}

export function getAvailableWenxinPoints(save: MetaProgressSave, unlockAllTestMode = false): number {
  const bonus = unlockAllTestMode ? TEST_UNLOCK_BONUS_WENXIN : 0;
  return Math.max(
    0,
    getTotalEarnedStars(save) +
      getChapterClearWenxinPoints(save) +
      getCompendiumWenxinPoints(save) +
      bonus -
      getSpentWenxinPoints(save)
  );
}

export function canUpgradeTalentNode(
  save: MetaProgressSave,
  nodeId: TalentNodeId,
  unlockAllTestMode = false
): boolean {
  const cfg = TALENT_NODE_CONFIGS[nodeId];
  if (!cfg) return false;
  const curRank = save.talents[nodeId] ?? 0;
  if (curRank >= cfg.maxRank) return false;
  if (getAvailableWenxinPoints(save, unlockAllTestMode) < 1) return false;
  const treePts = getTreeSpentPoints(save, cfg.tree);
  if (treePts < cfg.requiredTreePoints) return false;
  return true;
}

export function getMetaProgressSnapshot(
  save: MetaProgressSave,
  unlockAllTestMode = false
): MetaProgressSnapshot {
  const totalStars = getTotalEarnedStars(save);
  const chapterClearWenxinPoints = getChapterClearWenxinPoints(save);
  const spentWenxinPoints = getSpentWenxinPoints(save);
  const compendiumWenxinPoints = getCompendiumWenxinPoints(save);
  const compendiumUnlockedCount = getCompendiumUnlockedCount(save);
  const rem = COMPENDIUM_MILESTONE_STEP - (compendiumUnlockedCount % COMPENDIUM_MILESTONE_STEP);
  const nextMilestoneRemaining =
    compendiumUnlockedCount >= COMPENDIUM_TOTAL_COUNT ? 0 : rem;
  const testBonusPoints = unlockAllTestMode ? TEST_UNLOCK_BONUS_WENXIN : 0;
  return {
    levelStars: { ...save.levelStars },
    firstClearedChapters: [...(save.firstClearedChapters ?? [])],
    totalStars,
    maxTotalStars: MAX_CAMPAIGN_STARS,
    availableWenxinPoints: Math.max(
      0,
      totalStars + chapterClearWenxinPoints + compendiumWenxinPoints + testBonusPoints - spentWenxinPoints
    ),
    spentWenxinPoints,
    compendiumWenxinPoints,
    chapterClearWenxinPoints,
    treePoints: {
      blade: getTreeSpentPoints(save, 'blade'),
      arcane: getTreeSpentPoints(save, 'arcane'),
      wenxin: getTreeSpentPoints(save, 'wenxin'),
    },
    ancientCoins: save.ancientCoins,
    talents: { ...save.talents },
    satchel: { ...save.satchel },
    unlockedHeroes: unlockAllTestMode ? [...HERO_ORDER] : [...save.unlockedHeroes],
    selectedHero: save.selectedHero,
    testBonusPoints,
    endlessBestWave: save.endlessBestWave ?? 0,
    activeTribulations: [...(save.activeTribulations ?? [])],
    encounteredBeasts: [...(save.encounteredBeasts ?? [])],
    unlockedDeities: [...(save.unlockedDeities ?? [])],
    compendiumUnlockedCount,
    compendiumTotalCount: COMPENDIUM_TOTAL_COUNT,
    compendiumNextMilestoneRemaining: nextMilestoneRemaining,
  };
}

export function computeMetaBonuses(save: MetaProgressSave): MetaBonuses {
  const t = save.talents;
  const s = save.satchel;

  const bladeSpeed = t.blade_speed ?? 0;
  const bladeAtk = t.blade_atk ?? 0;
  const bladeCrit = t.blade_crit ?? 0;
  const bladePierce = t.blade_pierce ?? 0;
  const bladeFrenzy = t.blade_frenzy ?? 0;
  const bladeRange = t.blade_range ?? 0;

  const arcaneCc = t.arcane_cc ?? 0;
  const arcaneSummon = t.arcane_summon ?? 0;
  const arcaneDot = t.arcane_dot ?? 0;
  const arcaneReveal = t.arcane_reveal ?? 0;
  const arcaneExtraUnit = t.arcane_extra_unit ?? 0;
  const arcaneNecro = t.arcane_necro ?? 0;

  const wenxinStart = t.wenxin_start ?? 0;
  const wenxinDiscount = t.wenxin_discount ?? 0;
  const wenxinBounty = t.wenxin_bounty ?? 0;
  const wenxinInterest = t.wenxin_interest ?? 0;
  const wenxinCd = t.wenxin_cd ?? 0;
  const wenxinRecycle = t.wenxin_recycle ?? 0;

  const talentStartingInk = wenxinStart >= 2 ? 85 : wenxinStart === 1 ? 40 : 0;
  const satchelStartingInk = (s.starting_ink ?? 0) * 25;

  const talentKillInkBonus = wenxinBounty >= 2 ? 0.25 : wenxinBounty === 1 ? 0.12 : 0;
  const satchelKillInkBonus = (s.kill_ink ?? 0) * 0.08;

  return {
    // 锋芒系
    globalSpeedMult: 1 + bladeSpeed * 0.08,
    globalDamageMult: 1 + bladeAtk * 0.1,
    globalCritChance: bladeCrit * 0.1,
    globalArmorPierce: bladePierce * 0.25,
    killFrenzyBonus: bladeFrenzy * 0.2,
    globalRangeMult: 1 + bladeRange * 0.1,
    keystoneSwordVolley: (t.blade_keystone ?? 0) >= 1,

    // 玄奇系
    ccDurationMult: 1 + arcaneCc * 0.2,
    summonStatMult: 1 + arcaneSummon * 0.2,
    dotDamageMult: 1 + arcaneDot * 0.25,
    slowedVulnBonus: arcaneDot * 0.1,
    revealExtraDuration: arcaneReveal * 3,
    aoeRevealEnabled: arcaneReveal >= 1,
    extraSummonCount: arcaneExtraUnit,
    necroPuppetChance: arcaneNecro * 0.2,
    keystoneWanling: (t.arcane_keystone ?? 0) >= 1,

    // 文心系
    talentStartingInk,
    towerCostMult: wenxinDiscount >= 2 ? 0.85 : wenxinDiscount === 1 ? 0.92 : 1.0,
    talentKillInkBonus,
    waveInterestRate: wenxinInterest >= 2 ? 0.16 : wenxinInterest === 1 ? 0.08 : 0,
    globalSkillCdMult: wenxinCd >= 2 ? 0.68 : wenxinCd === 1 ? 0.82 : 1.0,
    sellRefundRatio: wenxinRecycle >= 2 ? 1.0 : wenxinRecycle === 1 ? 0.85 : 0.7,
    sellExplodeDamage: wenxinRecycle >= 2 ? 320 : wenxinRecycle === 1 ? 180 : 0,
    keystoneOracleThunder: (t.wenxin_keystone ?? 0) >= 1,

    // 合并文房行囊
    bonusStartingInk: satchelStartingInk + talentStartingInk,
    bonusMaxLives: (s.pavilion_hp ?? 0) * 4,
    killInkMult: 1 + satchelKillInkBonus + talentKillInkBonus,
  };
}

export function calculateVictoryStars(lives: number, maxLives: number): number {
  const ratio = maxLives > 0 ? lives / maxLives : 0;
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

export function calculateVictoryCoins(
  levelId: number,
  starsEarned: number,
  tribulationMult = 1
): number {
  const idx = Math.max(0, Math.min(TOTAL_CAMPAIGN_LEVELS - 1, levelId - 1));
  const chapterIdx = Math.floor(idx / 3); // 0..5
  const stageIdx = idx % 3; // 0..2
  const chapterBase = [50, 68, 86, 106, 128, 154][chapterIdx] ?? 50;
  const stageBonus = stageIdx === 2 ? 26 : stageIdx * 10;
  const starBonus = Math.max(0, starsEarned - 1) * 18;
  return Math.round((chapterBase + stageBonus + starBonus) * tribulationMult);
}

export function calculateChapterFirstClearCoins(chapterId: number): number {
  const table = [120, 160, 210, 260, 320, 420];
  return table[Math.max(0, Math.min(table.length - 1, chapterId - 1))] ?? 150;
}

export function calculateEndlessCoins(wavesCleared: number, tribulationMult = 1): number {
  if (wavesCleared <= 0) return 0;
  const bossMilestones = Math.floor(wavesCleared / 5);
  const base = Math.round(
    wavesCleared * 24 + bossMilestones * 55 + Math.pow(wavesCleared, 1.25) * 4
  );
  return Math.round(base * tribulationMult);
}
