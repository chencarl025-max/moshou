import type {
  MetaProgressSnapshot,
  SatchelId,
  TalentId,
  TribulationId,
  VictoryRewardSnapshot,
} from './progression';
import type {
  BondId,
  DeityBondSnapshot,
  HeroId,
  HeroStateSnapshot,
  ScrollId,
  ScrollOfferSnapshot,
} from './systems';

export type {
  BondId,
  DeityBondSnapshot,
  HeroId,
  HeroStateSnapshot,
  ScrollId,
  ScrollOfferSnapshot,
  TribulationId,
};

export interface CompendiumToastEvent {
  title: string;
  subtitle: string;
  isMilestone?: boolean;
}

export type GameScreen = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type TowerType =
  | 'brush'
  | 'inkstone'
  | 'seal'
  | 'fan'
  | 'guqin'
  | 'furnace'
  | 'altar';

export type TowerBranchId =
  | 'brush_zhongkui'
  | 'brush_ludongbin'
  | 'inkstone_mengpo'
  | 'inkstone_aoguang'
  | 'seal_lijing'
  | 'seal_yangjian'
  | 'fan_tieshan'
  | 'fan_feilian'
  | 'guqin_nuwa'
  | 'guqin_fuxi'
  | 'furnace_laojun'
  | 'furnace_nezha'
  | 'altar_wukong'
  | 'altar_houyi';

export type EnemyType =
  | 'drop'
  | 'spirit'
  | 'fox_clone'
  | 'taotie'
  | 'jiuwei'
  | 'bifang'
  | 'dijiang'
  | 'fuzhu'
  | 'qiongqi'
  | 'boss_xiangliu'
  | 'boss_xingtian'
  | 'boss_zhulong'
  | 'boss_jiuwei_king'
  | 'boss_gonggong'
  | 'boss_yinglong';

export type SkillType = 'summon' | 'thunder';

export interface TowerLevelStats {
  damage: number;
  range: number;
  cooldown: number; // seconds
  upgradeCost: number; // cost to upgrade TO this level (0 for Lv1, uses baseCost)
  slowFactor?: number;
  slowDuration?: number;
  splashRadius?: number;
  stunDuration?: number;
  knockback?: number;
  coneAngle?: number;
  auraAtkBonus?: number; // 古琴台友塔攻击光环
  beamMaxMult?: number; // 八卦丹炉聚焦倍率上限
  soldierCount?: number; // 聚灵神坛召唤道兵上限
  soldierHp?: number;
  soldierDamage?: number;
}

export interface TowerSkillConfig {
  id: string;
  name: string;
  shortTag: string;
  maxLevel: number;
  costs: [number, number];
  desc: string;
  levelEffects: [string, string];
  accentColor: number;
}

export interface TowerBranchConfig {
  id: TowerBranchId;
  baseType: TowerType;
  slot: 'A' | 'B';
  name: string;
  deityTitle: string;
  shortDesc: string;
  cost: number;
  textureKey: string;
  accentColor: number;
  accentHex: string;
  stats: TowerLevelStats;
  skills: [TowerSkillConfig, TowerSkillConfig];
}

export interface TowerConfig {
  type: TowerType;
  name: string;
  shortDesc: string;
  traitDesc: string;
  unlockLevel: number; // 1, 2, 3, or 4
  cost: number;
  textureKey: string;
  accentColor: number;
  accentHex: string;
  levels: [TowerLevelStats, TowerLevelStats, TowerLevelStats];
  branches: [TowerBranchId, TowerBranchId];
}

export interface EnemyConfig {
  type: EnemyType;
  name: string;
  tag: string;
  weaknessTip: string;
  debutCard?: string;
  bossTitle?: string;
  hp: number;
  speed: number;
  armor: number;
  reward: number;
  pavilionDamage: number;
  meleeDps: number;
  textureKey: string;
  displaySize: number;
  knockbackResist: number;
  stunResist: number;
  isFastOrFlying?: boolean;
  isFlying?: boolean;
  isElite?: boolean;
  isBoss?: boolean;
  immuneToInstakill?: boolean;
  immuneToKnockback?: boolean;
}

export interface SkillConfig {
  type: SkillType;
  name: string;
  sealTop: string;
  sealBottom: string;
  cooldown: number;
  hotkey: string;
  tooltip: string;
  radius?: number;
  damage?: number;
  stunDuration?: number;
  summonCount?: number;
  summonDuration?: number;
}

export interface SkillStateSnapshot {
  cooldownRemaining: number;
  maxCooldown: number;
  ready: boolean;
  active: boolean;
}

export interface LevelSummary {
  id: number;
  chapterId: number;
  stageIndex: 1 | 2 | 3;
  code: string;
  chapterName: string;
  name: string;
  subtitle: string;
  routeDesc: string;
  bossName: string;
  isBossStage: boolean;
  waveCount: number;
  unlocked: boolean;
  cleared: boolean;
  stars: number;
}

export interface WaveSpawnGroup {
  enemyType: EnemyType;
  count: number;
  interval: number;
  delayBefore: number;
  pathIndex?: number | 'alternate';
}

export interface WaveConfig {
  waveNumber: number;
  title: string;
  subtitle: string;
  clearBonus: number;
  groups: WaveSpawnGroup[];
}

export interface SpawnPreviewEnemyItem {
  enemyType: EnemyType;
  name: string;
  tag: string;
  weaknessTip: string;
  count: number;
  isBoss?: boolean;
  isElite?: boolean;
  isFlying?: boolean;
}

export interface SpawnPreviewTooltipData {
  pathIndex: number;
  pathName: string;
  waveNumber: number;
  maxWaves: number;
  isEndless?: boolean;
  waveTitle: string;
  screenX: number;
  screenY: number;
  earlyBonusInk: number;
  countdownRemaining: number;
  enemies: SpawnPreviewEnemyItem[];
}

export interface BossHudSnapshot {
  enemyType: EnemyType;
  name: string;
  title: string;
  hp: number;
  maxHp: number;
  statusTag?: string;
  enraged?: boolean;
  nightActive?: boolean;
}

export interface SelectedTowerSkillSnapshot {
  index: 0 | 1;
  id: string;
  name: string;
  shortTag: string;
  level: number;
  maxLevel: number;
  nextCost: number | null;
  canAfford: boolean;
  desc: string;
  currentEffect: string;
  nextEffect: string | null;
}

export interface SelectedTowerBranchOptionSnapshot {
  branchId: TowerBranchId;
  slot: 'A' | 'B';
  name: string;
  deityTitle: string;
  shortDesc: string;
  cost: number;
  canAfford: boolean;
  damage: number;
  range: number;
  cooldown: number;
}

export type TargetPriority = 'first' | 'strong' | 'weak' | 'air';

export const TARGET_PRIORITY_ORDER: TargetPriority[] = ['first', 'strong', 'weak', 'air'];

export const TARGET_PRIORITY_LABELS: Record<TargetPriority, string> = {
  first: '最前',
  strong: '最肉',
  weak: '残血',
  air: '优先对空',
};

export interface MatchContributionSnapshot {
  key: string;
  name: string;
  subtitle: string;
  portraitUrl: string;
  isHero: boolean;
  damage: number;
  kills: number;
  sharePct: number;
  isMvp: boolean;
  accentHex: string;
}

export interface SelectedTowerSnapshot {
  id: number;
  spotId: number;
  type: TowerType;
  baseName: string;
  displayName: string;
  tierLabel: string;
  level: number;
  branchId: TowerBranchId | null;
  damage: number;
  range: number;
  cooldown: number;
  baseCooldown: number;
  hasteBonusPct: number;
  sealedRemaining: number;
  traitLabel: string;
  traitValue: string;
  description: string;
  refund: number;
  canLinearUpgrade: boolean;
  linearUpgradeCost: number | null;
  canAffordLinearUpgrade: boolean;
  nextLinearPreview: string | null;
  branchOptions: SelectedTowerBranchOptionSnapshot[] | null;
  skills: SelectedTowerSkillSnapshot[] | null;
  targetPriority: TargetPriority;
  canSetRally: boolean;
  hasRallyPoint: boolean;
  rallySettingActive: boolean;
  totalDamage: number;
  killCount: number;
  isHighGround?: boolean;
  isDragonVein?: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  levelId: number;
  levelName: string;
  isEndless: boolean;
  levels: LevelSummary[];
  ink: number;
  lives: number;
  maxLives: number;
  pavilionShield: number;
  wave: number;
  maxWaves: number;
  waveActive: boolean;
  speedMultiplier: number;
  muted: boolean;
  bgmVolume: number;
  sfxVolume: number;
  unlockAll: boolean;
  activeDeityCount: number;
  wanlingActive: boolean;
  score: number;
  defeatedCount: number;
  towersCount: number;
  swordsmenCount: number;
  canStartNextWave: boolean;
  nextWaveCountdown: number;
  earlyCallBonus: number;
  activeSkill: SkillType | null;
  skillsSealed: boolean;
  activeTribulations: TribulationId[];
  skills: Record<SkillType, SkillStateSnapshot>;
  selectedTower: SelectedTowerSnapshot | null;
  rallySettingActive: boolean;
  activeBoss: BossHudSnapshot | null;
  isNightPhase: boolean;
  meta: MetaProgressSnapshot;
  lastVictoryReward: VictoryRewardSnapshot | null;
  mvpBoard: MatchContributionSnapshot[];
  bonds: DeityBondSnapshot[];
  hero: HeroStateSnapshot;
  activeScrolls: ScrollId[];
  pendingScrollOffer: ScrollOfferSnapshot | null;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    levelId: number;
    isEndless: boolean;
    unlockedLevels: number[];
    unlockedTowers: TowerType[];
    unlockAll: boolean;
    score: number;
    lives: number;
    maxLives: number;
    pavilionShield: number;
    ink: number;
    wave: number;
    maxWaves: number;
    towersCount: number;
    enemiesCount: number;
    swordsmenCount: number;
    activeDeityCount: number;
    wanlingActive: boolean;
    speed: number;
    activeSkill: SkillType | null;
    skillsSealed: boolean;
    activeTribulations: TribulationId[];
    skillCooldowns: Record<SkillType, number>;
    selectedTower: SelectedTowerSnapshot | null;
    activeBoss: BossHudSnapshot | null;
    isNightPhase: boolean;
    meta: MetaProgressSnapshot;
    lastVictoryReward: VictoryRewardSnapshot | null;
    mvpBoard: MatchContributionSnapshot[];
    bonds: DeityBondSnapshot[];
    activeBonds: BondId[];
    hero: HeroStateSnapshot;
    activeScrolls: ScrollId[];
    pendingScrollOffer: ScrollOfferSnapshot | null;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(levelId?: number): void;
  startEndless(): void;
  retireEndless(): void;
  restart(): void;
  startNextWave(): void;
  callNextWaveEarly(): number;
  selectLevel(levelId: number, force?: boolean): boolean;
  toggleTribulation(id: TribulationId): boolean;
  setUnlockAll(enabled: boolean): void;
  buildTower(spotIndex: number, type: TowerType): boolean;
  upgradeTower(spotIndex: number): boolean;
  evolveTower(spotIndex: number, branchId: TowerBranchId): boolean;
  upgradeTowerSkill(spotIndex: number, skillIndex: 0 | 1): boolean;
  cycleTowerPriority(spotIndex: number): TargetPriority | null;
  toggleTowerRallyMode(spotIndex: number): boolean;
  setTowerRallyPoint(spotIndex: number, x: number, y: number): boolean;
  lightLantern(lanternIndex: number): boolean;
  resetSaveData(): void;
  selectSpot(spotIndex: number): void;
  activateSkill(skill: SkillType | null): void;
  castSkill(skill: SkillType, x: number, y: number): boolean;
  addInk(amount: number): void;
  upgradeTalent(talentId: TalentId): boolean;
  resetTalents(): void;
  upgradeSatchel(satchelId: SatchelId): boolean;
  selectHero(heroId: HeroId): boolean;
  unlockHero(heroId: HeroId): boolean;
  toggleHeroMoveMode(active?: boolean): void;
  moveHero(x: number, y: number): boolean;
  chooseScroll(scrollId: ScrollId): boolean;
  triggerScrollOffer(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;

export const STARTING_INK = 160;
export const MAX_LIVES = 10;
export const SELL_REFUND_RATIO = 0.7;

export const COLORS = {
  XUAN_BG: 0xf3ece0,
  INK_DEEP: 0x1e1d1b,
  INK_MID: 0x4a4742,
  INK_LIGHT: 0x8a847a,
  VERMILION: 0xc83c2b,
  CELADON: 0x7ba89f,
  GOLD_SEAL: 0xb68b4c,
  INDIGO_SWAMP: 0x3b4d52,
  AMBER_FLAME: 0xd96b27,
  JADE_SPIRIT: 0x4e8c78,
};

export const SKILL_CONFIGS: Record<SkillType, SkillConfig> = {
  summon: {
    type: 'summon',
    name: '点墨成兵',
    sealTop: '点墨',
    sealBottom: '成兵',
    cooldown: 15,
    hotkey: '1',
    tooltip: '冷却15秒 · 在任意墨道召唤水墨剑客拦敌近战，持续12秒',
    summonCount: 2,
    summonDuration: 12,
  },
  thunder: {
    type: 'thunder',
    name: '泼墨天降',
    sealTop: '泼墨',
    sealBottom: '天降',
    cooldown: 45,
    hotkey: '2',
    tooltip: '冷却45秒 · 指定区域天降朱砂浓墨天雷，造成巨额范围伤害并眩晕2秒',
    radius: 148,
    damage: 260,
    stunDuration: 2.0,
  },
};

export const SKILL_ORDER: SkillType[] = ['summon', 'thunder'];

export const TOWER_BRANCH_CONFIGS: Record<TowerBranchId, TowerBranchConfig> = {
  // === 1. 狼毫笔 → 钟馗 / 吕洞宾 ===
  brush_zhongkui: {
    id: 'brush_zhongkui',
    baseType: 'brush',
    slot: 'A',
    name: '钟馗',
    deityTitle: '镇鬼判官',
    shortDesc: '朱笔扇形剑气 · 破邪驱鬼',
    cost: 120,
    textureKey: 'deity_brush_zhongkui',
    accentColor: COLORS.VERMILION,
    accentHex: '#C83C2B',
    stats: { damage: 66, range: 235, cooldown: 0.21, upgradeCost: 120 },
    skills: [
      {
        id: 'zhongkui_fan',
        name: '朱笔驱邪',
        shortTag: '朱笔',
        maxLevel: 2,
        costs: [65, 90],
        desc: '周期挥出5道朱砂扇形剑气，穿透沿途浊墨并破隐',
        levelEffects: ['每4.2秒释放5道朱笔剑气（95伤+破隐）', '每3.0秒释放5道朱笔剑气（155伤+破隐）'],
        accentColor: COLORS.VERMILION,
      },
      {
        id: 'zhongkui_crit',
        name: '镇鬼点睛',
        shortTag: '镇鬼',
        maxLevel: 2,
        costs: [65, 90],
        desc: '朱笔飞剑概率触发无视护甲的判官暴击',
        levelEffects: ['28%概率触发2.2×无视护甲暴击', '45%概率触发2.6×无视护甲暴击'],
        accentColor: COLORS.GOLD_SEAL,
      },
    ],
  },
  brush_ludongbin: {
    id: 'brush_ludongbin',
    baseType: 'brush',
    slot: 'B',
    name: '吕洞宾',
    deityTitle: '纯阳剑仙',
    shortDesc: '超远破甲御剑 · 一剑秒杀',
    cost: 125,
    textureKey: 'deity_brush_ludongbin',
    accentColor: COLORS.GOLD_SEAL,
    accentHex: '#B68B4C',
    stats: { damage: 176, range: 345, cooldown: 1.02, upgradeCost: 125 },
    skills: [
      {
        id: 'ludongbin_shred',
        name: '纯阳破甲',
        shortTag: '破甲',
        maxLevel: 2,
        costs: [70, 95],
        desc: '纯阳仙剑命中后削碎目标护甲并附加易伤',
        levelEffects: ['削减目标55%护甲，持续5秒', '削减目标100%护甲且易伤+25%，持续6秒'],
        accentColor: COLORS.GOLD_SEAL,
      },
      {
        id: 'ludongbin_exec',
        name: '御剑斩妖',
        shortTag: '斩妖',
        maxLevel: 2,
        costs: [75, 100],
        desc: '对低血量非Boss目标御剑穿心直接秒杀',
        levelEffects: ['生命≤24%非Boss目标直接秒杀', '生命≤38%非Boss目标直接秒杀'],
        accentColor: COLORS.VERMILION,
      },
    ],
  },

  // === 2. 端砚池 → 孟婆 / 东海龙王敖广 ===
  inkstone_mengpo: {
    id: 'inkstone_mengpo',
    baseType: 'inkstone',
    slot: 'A',
    name: '孟婆',
    deityTitle: '忘川司汤',
    shortDesc: '忘川毒墨 · 招魂墨傀',
    cost: 130,
    textureKey: 'deity_inkstone_mengpo',
    accentColor: COLORS.INDIGO_SWAMP,
    accentHex: '#3B4D52',
    stats: { damage: 30, range: 220, cooldown: 1.4, upgradeCost: 130, slowFactor: 0.28, slowDuration: 4.2 },
    skills: [
      {
        id: 'mengpo_poison',
        name: '忘川蚀毒',
        shortTag: '忘川',
        maxLevel: 2,
        costs: [70, 95],
        desc: '忘川毒墨附带持续无视护甲蚀骨毒伤',
        levelEffects: ['每秒26点无视护甲毒伤（4.4秒）', '每秒50点无视护甲毒伤（5.0秒）'],
        accentColor: COLORS.INDIGO_SWAMP,
      },
      {
        id: 'mengpo_puppet',
        name: '奈何招魂',
        shortTag: '招魂',
        maxLevel: 2,
        costs: [75, 100],
        desc: '毒墨区阵亡敌人化为友方墨傀就地拦敌',
        levelEffects: ['60%概率化为墨傀拦路（上限3具）', '100%概率化为强力墨傀（上限5具）'],
        accentColor: COLORS.CELADON,
      },
    ],
  },
  inkstone_aoguang: {
    id: 'inkstone_aoguang',
    baseType: 'inkstone',
    slot: 'B',
    name: '东海龙王敖广',
    deityTitle: '沧溟龙王',
    shortDesc: '大范围墨浪真伤 · 墨龙吞噬',
    cost: 140,
    textureKey: 'deity_inkstone_aoguang',
    accentColor: COLORS.CELADON,
    accentHex: '#367588',
    stats: { damage: 62, range: 270, cooldown: 1.7, upgradeCost: 140, slowFactor: 0.35, slowDuration: 3.6 },
    skills: [
      {
        id: 'aoguang_tidal',
        name: '东海墨浪',
        shortTag: '墨浪',
        maxLevel: 2,
        costs: [75, 100],
        desc: '超大范围龙王墨浪转为真实伤害并巨幅增伤',
        levelEffects: ['转为真实伤害，额外+48真伤', '转为真实伤害，额外+98真伤'],
        accentColor: COLORS.CELADON,
      },
      {
        id: 'aoguang_devour',
        name: '墨龙吞噬',
        shortTag: '龙噬',
        maxLevel: 2,
        costs: [85, 110],
        desc: '唤出东海墨龙吞噬范围内精英异兽',
        levelEffects: ['每15秒秒杀1名非Boss（优先精英）', '每10秒秒杀1名非Boss（对Boss造500真伤）'],
        accentColor: COLORS.INK_DEEP,
      },
    ],
  },

  // === 3. 朱砂印 → 托塔天王李靖 / 二郎神杨戬 ===
  seal_lijing: {
    id: 'seal_lijing',
    baseType: 'seal',
    slot: 'A',
    name: '托塔天王李靖',
    deityTitle: '降魔天王',
    shortDesc: '宝塔镇压大眩晕 · 真火灼烧',
    cost: 155,
    textureKey: 'deity_seal_lijing',
    accentColor: COLORS.VERMILION,
    accentHex: '#C83C2B',
    stats: { damage: 265, range: 268, cooldown: 2.3, upgradeCost: 155, splashRadius: 135, stunDuration: 2.0 },
    skills: [
      {
        id: 'lijing_burn',
        name: '宝塔真火',
        shortTag: '真火',
        maxLevel: 2,
        costs: [80, 105],
        desc: '玲珑宝塔镇落处留下持续灼烧火阵',
        levelEffects: ['留下4.5秒真火阵（每秒46真伤）', '留下6.0秒大范围火阵（每秒84真伤）'],
        accentColor: COLORS.VERMILION,
      },
      {
        id: 'lijing_quake',
        name: '天王镇压',
        shortTag: '镇压',
        maxLevel: 2,
        costs: [75, 100],
        desc: '大幅扩大宝塔镇压范围并延长大眩晕',
        levelEffects: ['镇压范围+35%，眩晕+0.7秒', '镇压范围+65%，眩晕+1.2秒'],
        accentColor: COLORS.GOLD_SEAL,
      },
    ],
  },
  seal_yangjian: {
    id: 'seal_yangjian',
    baseType: 'seal',
    slot: 'B',
    name: '二郎神杨戬',
    deityTitle: '显圣真君',
    shortDesc: '哮天犬与天兵拦路 · 天眼破隐赏金',
    cost: 150,
    textureKey: 'deity_seal_yangjian',
    accentColor: COLORS.GOLD_SEAL,
    accentHex: '#B68B4C',
    stats: { damage: 192, range: 255, cooldown: 2.25, upgradeCost: 150, splashRadius: 115, stunDuration: 1.5 },
    skills: [
      {
        id: 'yangjian_troops',
        name: '哮天巡阵',
        shortTag: '哮天',
        maxLevel: 2,
        costs: [75, 100],
        desc: '常驻召唤哮天犬与天兵在附近路径巡逻拦敌',
        levelEffects: ['常驻哮天犬+天兵共2名（260血/34攻）', '精锐哮天犬+天兵（390血/54攻/速召）'],
        accentColor: COLORS.VERMILION,
      },
      {
        id: 'yangjian_eye',
        name: '天眼赏金',
        shortTag: '天眼',
        maxLevel: 2,
        costs: [70, 95],
        desc: '额间天眼常驻破除范围内隐身，击杀额外掉赏墨',
        levelEffects: ['范围常驻破隐，击杀额外+35%墨韵', '大范围破隐，击杀额外+70%墨韵'],
        accentColor: COLORS.GOLD_SEAL,
      },
    ],
  },

  // === 4. 水墨扇 → 铁扇公主 / 风伯飞廉 ===
  fan_tieshan: {
    id: 'fan_tieshan',
    baseType: 'fan',
    slot: 'A',
    name: '铁扇公主',
    deityTitle: '芭蕉罗刹',
    shortDesc: '芭蕉扇群体飓风击退 · 对空断翼',
    cost: 135,
    textureKey: 'deity_fan_tieshan',
    accentColor: COLORS.CELADON,
    accentHex: '#448A6F',
    stats: { damage: 102, range: 240, cooldown: 1.22, upgradeCost: 135, knockback: 116, coneAngle: Math.PI * 0.54 },
    skills: [
      {
        id: 'tieshan_hurricane',
        name: '芭蕉飓风',
        shortTag: '飓风',
        maxLevel: 2,
        costs: [75, 100],
        desc: '周期挥扇唤起芭蕉大飓风，将整群敌军卷退',
        levelEffects: ['每5.2秒卷退整群145px并造85伤', '每3.8秒卷退整群215px并造145伤'],
        accentColor: COLORS.CELADON,
      },
      {
        id: 'tieshan_antiair',
        name: '扇断飞翼',
        shortTag: '断翼',
        maxLevel: 2,
        costs: [70, 95],
        desc: '对飞行与疾速异兽造成毁灭性对空重创',
        levelEffects: ['对飞行/疾速异兽2.2×伤害与强击退', '对飞行/疾速异兽3.2×伤害并定身1.3秒'],
        accentColor: COLORS.VERMILION,
      },
    ],
  },
  fan_feilian: {
    id: 'fan_feilian',
    baseType: 'fan',
    slot: 'B',
    name: '风伯飞廉',
    deityTitle: '八风神君',
    shortDesc: '缩地传回敌人 · 友塔加速光环',
    cost: 140,
    textureKey: 'deity_fan_feilian',
    accentColor: COLORS.GOLD_SEAL,
    accentHex: '#5E9E96',
    stats: { damage: 90, range: 242, cooldown: 1.28, upgradeCost: 140, knockback: 96, coneAngle: Math.PI * 0.5 },
    skills: [
      {
        id: 'feilian_warp',
        name: '缩地传风',
        shortTag: '缩地',
        maxLevel: 2,
        costs: [75, 100],
        desc: '疾风命中概率将敌人乘风传回后方路径',
        levelEffects: ['26%概率将敌人传回后方250px', '44%概率将敌人传回后方380px'],
        accentColor: COLORS.INDIGO_SWAMP,
      },
      {
        id: 'feilian_haste',
        name: '风伯神佑',
        shortTag: '神佑',
        maxLevel: 2,
        costs: [75, 100],
        desc: '常驻风伯疾风灵气光环，大幅提升友塔攻速',
        levelEffects: ['射程内友塔攻速提升 +24%', '射程内友塔攻速提升 +44%'],
        accentColor: COLORS.CELADON,
      },
    ],
  },

  // === 5. 古琴台 → 女娲 / 伏羲 ===
  guqin_nuwa: {
    id: 'guqin_nuwa',
    baseType: 'guqin',
    slot: 'A',
    name: '女娲',
    deityTitle: '补天圣母',
    shortDesc: '五色穿透音波 · 文心亭护盾',
    cost: 145,
    textureKey: 'deity_guqin_nuwa',
    accentColor: 0xb5648a,
    accentHex: '#B5648A',
    stats: { damage: 112, range: 280, cooldown: 1.15, upgradeCost: 145, auraAtkBonus: 0.24 },
    skills: [
      {
        id: 'nuwa_sonic',
        name: '五色补天音',
        shortTag: '五色',
        maxLevel: 2,
        costs: [75, 100],
        desc: '五色灵石共振强化直线穿透音波并无视护甲',
        levelEffects: ['五色音波额外+50%真伤并破隐', '五色音波额外+95%真伤、破隐并微眩0.5秒'],
        accentColor: 0xb5648a,
      },
      {
        id: 'nuwa_shield',
        name: '灵石护亭',
        shortTag: '护亭',
        maxLevel: 2,
        costs: [80, 105],
        desc: '周期为文心亭凝聚女娲护盾，直接抵挡异兽扣血',
        levelEffects: ['每14秒为文心亭+1层护盾（上限4层）', '每10秒为文心亭+2层护盾（上限6层）'],
        accentColor: COLORS.GOLD_SEAL,
      },
    ],
  },
  guqin_fuxi: {
    id: 'guqin_fuxi',
    baseType: 'guqin',
    slot: 'B',
    name: '伏羲',
    deityTitle: '八卦人皇',
    shortDesc: '先天八卦阵 · 削弱抗性增幅友塔',
    cost: 145,
    textureKey: 'deity_guqin_fuxi',
    accentColor: COLORS.GOLD_SEAL,
    accentHex: '#B68B4C',
    stats: { damage: 96, range: 285, cooldown: 1.18, upgradeCost: 145, auraAtkBonus: 0.28 },
    skills: [
      {
        id: 'fuxi_bagua',
        name: '先天八卦阵',
        shortTag: '八卦',
        maxLevel: 2,
        costs: [75, 100],
        desc: '展开八卦奇阵削弱范围内全部异兽护甲与抗性',
        levelEffects: ['范围内敌人护甲-50%且易伤+24%', '范围内敌人护甲-100%且易伤+45%'],
        accentColor: COLORS.GOLD_SEAL,
      },
      {
        id: 'fuxi_aura',
        name: '乾坤琴韵',
        shortTag: '琴韵',
        maxLevel: 2,
        costs: [75, 100],
        desc: '大幅强化周围友塔攻击力与暴击率',
        levelEffects: ['友塔攻击+32%且暴击率+10%', '友塔攻击+48%且暴击率+20%'],
        accentColor: COLORS.CELADON,
      },
    ],
  },

  // === 6. 八卦丹炉 → 太上老君 / 哪吒 ===
  furnace_laojun: {
    id: 'furnace_laojun',
    baseType: 'furnace',
    slot: 'A',
    name: '太上老君',
    deityTitle: '太清道祖',
    shortDesc: '三昧真火聚焦射线 · 叠加灼烧',
    cost: 155,
    textureKey: 'deity_furnace_laojun',
    accentColor: COLORS.AMBER_FLAME,
    accentHex: '#D96B27',
    stats: { damage: 95, range: 248, cooldown: 0.2, upgradeCost: 155, beamMaxMult: 3.6 },
    skills: [
      {
        id: 'laojun_samadhi',
        name: '三昧真火',
        shortTag: '真火',
        maxLevel: 2,
        costs: [80, 105],
        desc: '锁定聚焦倍率上限暴涨且完全无视物理护甲',
        levelEffects: ['最高聚焦4.6×无视护甲真火射线', '最高聚焦6.0×无视护甲真火射线'],
        accentColor: COLORS.AMBER_FLAME,
      },
      {
        id: 'laojun_pill',
        name: '兜率丹焰',
        shortTag: '丹焰',
        maxLevel: 2,
        costs: [75, 100],
        desc: '持续灼烧在目标周围引燃丹焰溅射真伤',
        levelEffects: ['目标持续+42/秒灼烧并溅射周围', '目标持续+78/秒灼烧并大范围溅射'],
        accentColor: COLORS.VERMILION,
      },
    ],
  },
  furnace_nezha: {
    id: 'furnace_nezha',
    baseType: 'furnace',
    slot: 'B',
    name: '哪吒',
    deityTitle: '三坛海会大神',
    shortDesc: '乾坤圈多目标弹射 · 混天绫定身',
    cost: 150,
    textureKey: 'deity_furnace_nezha',
    accentColor: COLORS.VERMILION,
    accentHex: '#D93B2B',
    stats: { damage: 118, range: 245, cooldown: 0.92, upgradeCost: 150 },
    skills: [
      {
        id: 'nezha_ring',
        name: '乾坤圈弹射',
        shortTag: '乾坤',
        maxLevel: 2,
        costs: [75, 100],
        desc: '掷出乾坤圈在多名敌人间高速弹射重创',
        levelEffects: ['每次攻击在5名敌军间弹射', '每次攻击在8名敌军间弹射并破甲'],
        accentColor: COLORS.GOLD_SEAL,
      },
      {
        id: 'nezha_ribbon',
        name: '混天绫缚',
        shortTag: '混天',
        maxLevel: 2,
        costs: [75, 100],
        desc: '周期挥出混天绫将目标区域敌人定身并灼烧',
        levelEffects: ['每5.0秒定身眩晕1.8秒并造90火伤', '每3.5秒大范围定身2.6秒并造160火伤'],
        accentColor: COLORS.VERMILION,
      },
    ],
  },

  // === 7. 聚灵神坛 → 孙悟空 / 后羿 ===
  altar_wukong: {
    id: 'altar_wukong',
    baseType: 'altar',
    slot: 'A',
    name: '孙悟空',
    deityTitle: '齐天大圣',
    shortDesc: '分身3个金箍棒猴兵 · 暴打拦路',
    cost: 155,
    textureKey: 'deity_altar_wukong',
    accentColor: COLORS.GOLD_SEAL,
    accentHex: '#D89028',
    stats: {
      damage: 64,
      range: 225,
      cooldown: 1.0,
      upgradeCost: 155,
      soldierCount: 3,
      soldierHp: 380,
      soldierDamage: 56,
    },
    skills: [
      {
        id: 'wukong_clones',
        name: '身外化身',
        shortTag: '分身',
        maxLevel: 2,
        costs: [80, 105],
        desc: '大幅强化3名金箍棒猴兵的血量、攻击与重生速度',
        levelEffects: ['猴兵升级（520血/76攻/极速重召）', '齐天猴兵（680血/105攻/棍风溅射）'],
        accentColor: COLORS.GOLD_SEAL,
      },
      {
        id: 'wukong_havoc',
        name: '大闹天宫',
        shortTag: '金箍',
        maxLevel: 2,
        costs: [75, 100],
        desc: '猴兵攻击概率触发金箍棒范围重击与眩晕',
        levelEffects: ['30%概率2.2×范围重击并眩晕0.7秒', '48%概率2.8×大范围重击并眩晕1.1秒'],
        accentColor: COLORS.VERMILION,
      },
    ],
  },
  altar_houyi: {
    id: 'altar_houyi',
    baseType: 'altar',
    slot: 'B',
    name: '后羿',
    deityTitle: '射日神将',
    shortDesc: '超远穿云神箭 · 专克飞行与Boss',
    cost: 155,
    textureKey: 'deity_altar_houyi',
    accentColor: COLORS.AMBER_FLAME,
    accentHex: '#C84C28',
    stats: { damage: 215, range: 410, cooldown: 1.12, upgradeCost: 155 },
    skills: [
      {
        id: 'houyi_pierce',
        name: '穿云射日',
        shortTag: '射日',
        maxLevel: 2,
        costs: [80, 105],
        desc: '穿云神箭无视护甲，对飞行异兽与Boss造成巨额神伤',
        levelEffects: ['对飞行与Boss造成2.2×无视护甲神伤', '对飞行与Boss造成3.2×无视护甲神伤'],
        accentColor: COLORS.VERMILION,
      },
      {
        id: 'houyi_volley',
        name: '九日连珠',
        shortTag: '连珠',
        maxLevel: 2,
        costs: [80, 105],
        desc: '周期向全图高威胁目标齐射多支穿云烈箭',
        levelEffects: ['每4.5秒齐射3支穿云烈箭（180伤）', '每3.2秒齐射5支穿云烈箭（260伤）'],
        accentColor: COLORS.GOLD_SEAL,
      },
    ],
  },
};

export const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
  brush: {
    type: 'brush',
    name: '狼毫笔',
    shortDesc: '单体速射·对空',
    traitDesc: '挥毫射出墨矢，可对空拦截毕方，四阶化灵为「钟馗」或「吕洞宾」',
    unlockLevel: 1,
    cost: 50,
    textureKey: 'tower_brush',
    accentColor: COLORS.INK_DEEP,
    accentHex: '#1E1D1B',
    levels: [
      { damage: 24, range: 175, cooldown: 0.52, upgradeCost: 0 },
      { damage: 38, range: 195, cooldown: 0.44, upgradeCost: 45 },
      { damage: 58, range: 215, cooldown: 0.36, upgradeCost: 70 },
    ],
    branches: ['brush_zhongkui', 'brush_ludongbin'],
  },
  inkstone: {
    type: 'inkstone',
    name: '端砚池',
    shortDesc: '湿墨破隐·无视甲',
    traitDesc: '荡开浓墨涟漪迟滞敌军并破隐，四阶化灵为「孟婆」或「东海龙王敖广」',
    unlockLevel: 1,
    cost: 70,
    textureKey: 'tower_inkstone',
    accentColor: COLORS.INK_MID,
    accentHex: '#4A4742',
    levels: [
      { damage: 9, range: 148, cooldown: 2.0, upgradeCost: 0, slowFactor: 0.5, slowDuration: 3.0 },
      { damage: 15, range: 170, cooldown: 1.8, upgradeCost: 55, slowFactor: 0.42, slowDuration: 3.2 },
      { damage: 24, range: 192, cooldown: 1.55, upgradeCost: 80, slowFactor: 0.34, slowDuration: 3.5 },
    ],
    branches: ['inkstone_mengpo', 'inkstone_aoguang'],
  },
  seal: {
    type: 'seal',
    name: '朱砂印',
    shortDesc: '重击破甲·震隐',
    traitDesc: '天降朱砂方印无视护甲重砸眩晕，四阶化灵为「托塔天王李靖」或「二郎神杨戬」',
    unlockLevel: 1,
    cost: 110,
    textureKey: 'tower_seal',
    accentColor: COLORS.VERMILION,
    accentHex: '#C83C2B',
    levels: [
      { damage: 68, range: 195, cooldown: 3.0, upgradeCost: 0, splashRadius: 80, stunDuration: 1.2 },
      { damage: 110, range: 215, cooldown: 2.75, upgradeCost: 85, splashRadius: 94, stunDuration: 1.35 },
      { damage: 168, range: 235, cooldown: 2.5, upgradeCost: 120, splashRadius: 110, stunDuration: 1.5 },
    ],
    branches: ['seal_lijing', 'seal_yangjian'],
  },
  fan: {
    type: 'fan',
    name: '水墨扇',
    shortDesc: '清风击退·对空',
    traitDesc: '扇出石青清风击退成片敌军并对空，四阶化灵为「铁扇公主」或「风伯飞廉」',
    unlockLevel: 1,
    cost: 85,
    textureKey: 'tower_fan',
    accentColor: COLORS.CELADON,
    accentHex: '#7BA89F',
    levels: [
      { damage: 28, range: 162, cooldown: 1.8, upgradeCost: 0, knockback: 48, coneAngle: Math.PI * 0.36 },
      { damage: 45, range: 182, cooldown: 1.6, upgradeCost: 65, knockback: 64, coneAngle: Math.PI * 0.4 },
      { damage: 68, range: 202, cooldown: 1.4, upgradeCost: 95, knockback: 82, coneAngle: Math.PI * 0.44 },
    ],
    branches: ['fan_tieshan', 'fan_feilian'],
  },
  guqin: {
    type: 'guqin',
    name: '古琴台',
    shortDesc: '穿透音波·友塔增益',
    traitDesc: '第2关解锁 · 抚琴射出直线穿透音波（可对空）并提升周围友塔攻击，四阶化灵为「女娲」或「伏羲」',
    unlockLevel: 2,
    cost: 95,
    textureKey: 'tower_guqin',
    accentColor: 0x6b5b95,
    accentHex: '#6B5B95',
    levels: [
      { damage: 34, range: 215, cooldown: 1.45, upgradeCost: 0, auraAtkBonus: 0.1 },
      { damage: 54, range: 238, cooldown: 1.32, upgradeCost: 70, auraAtkBonus: 0.15 },
      { damage: 82, range: 260, cooldown: 1.2, upgradeCost: 100, auraAtkBonus: 0.2 },
    ],
    branches: ['guqin_nuwa', 'guqin_fuxi'],
  },
  furnace: {
    type: 'furnace',
    name: '八卦丹炉',
    shortDesc: '聚焦射线·越烧越痛',
    traitDesc: '第3关解锁 · 发射持续火焰射线，锁定同一目标越久伤害越高，四阶化灵为「太上老君」或「哪吒」',
    unlockLevel: 3,
    cost: 115,
    textureKey: 'tower_furnace',
    accentColor: COLORS.AMBER_FLAME,
    accentHex: '#D96B27',
    levels: [
      { damage: 36, range: 195, cooldown: 0.2, upgradeCost: 0, beamMaxMult: 2.6 },
      { damage: 56, range: 215, cooldown: 0.2, upgradeCost: 85, beamMaxMult: 3.0 },
      { damage: 80, range: 235, cooldown: 0.2, upgradeCost: 115, beamMaxMult: 3.4 },
    ],
    branches: ['furnace_laojun', 'furnace_nezha'],
  },
  altar: {
    type: 'altar',
    name: '聚灵神坛',
    shortDesc: '召唤道兵·巡逻拦路',
    traitDesc: '第4关解锁 · 召唤近战道兵自动在附近路径巡逻拦敌，四阶化灵为「孙悟空」或「后羿」',
    unlockLevel: 4,
    cost: 105,
    textureKey: 'tower_altar',
    accentColor: COLORS.JADE_SPIRIT,
    accentHex: '#4E8C78',
    levels: [
      { damage: 22, range: 185, cooldown: 1.0, upgradeCost: 0, soldierCount: 2, soldierHp: 170, soldierDamage: 22 },
      { damage: 34, range: 200, cooldown: 1.0, upgradeCost: 75, soldierCount: 2, soldierHp: 250, soldierDamage: 34 },
      { damage: 46, range: 215, cooldown: 1.0, upgradeCost: 105, soldierCount: 3, soldierHp: 320, soldierDamage: 46 },
    ],
    branches: ['altar_wukong', 'altar_houyi'],
  },
};

export const TOWER_ORDER: TowerType[] = [
  'brush',
  'inkstone',
  'seal',
  'fan',
  'guqin',
  'furnace',
  'altar',
];

export const ENEMY_CONFIGS: Record<EnemyType, EnemyConfig> = {
  drop: {
    type: 'drop',
    name: '小墨滴',
    tag: '墨卒',
    weaknessTip: '成群墨卒，全塔皆可清剿',
    hp: 56,
    speed: 78,
    armor: 0,
    reward: 11,
    pavilionDamage: 1,
    meleeDps: 11,
    textureKey: 'enemy_drop',
    displaySize: 42,
    knockbackResist: 0,
    stunResist: 0,
  },
  spirit: {
    type: 'spirit',
    name: '小墨灵',
    tag: '疾速',
    weaknessTip: '疾行分裂灵，弱水墨扇与端砚减速',
    hp: 64,
    speed: 116,
    armor: 0.05,
    reward: 13,
    pavilionDamage: 1,
    meleeDps: 14,
    textureKey: 'enemy_wraith',
    displaySize: 50,
    knockbackResist: 0.12,
    stunResist: 0,
    isFastOrFlying: true,
  },
  fox_clone: {
    type: 'fox_clone',
    name: '幻影分身',
    tag: '狐影干扰',
    weaknessTip: '九尾天狐幻化分身，血量较低但会分摊防御塔火力',
    hp: 95,
    speed: 104,
    armor: 0,
    reward: 4,
    pavilionDamage: 1,
    meleeDps: 12,
    textureKey: 'beast_jiuwei',
    displaySize: 54,
    knockbackResist: 0.1,
    stunResist: 0,
    isFastOrFlying: true,
  },
  taotie: {
    type: 'taotie',
    name: '饕餮',
    tag: '重甲贪食',
    weaknessTip: '物伤减免60%且食兵回血，弱端砚法伤与朱砂印',
    debutCard: '【饕餮】重甲贪食 · 弱端砚法伤与朱砂破甲',
    hp: 295,
    speed: 50,
    armor: 0.6,
    reward: 30,
    pavilionDamage: 2,
    meleeDps: 26,
    textureKey: 'beast_taotie',
    displaySize: 72,
    knockbackResist: 0.48,
    stunResist: 0.22,
  },
  jiuwei: {
    type: 'jiuwei',
    name: '九尾墨狐',
    tag: '幻术隐身',
    weaknessTip: '每4秒隐身2.5秒，弱端砚湿墨与朱砂印破隐',
    debutCard: '【九尾墨狐】幻术隐身 · 弱端砚湿墨与朱砂震隐',
    hp: 148,
    speed: 86,
    armor: 0,
    reward: 26,
    pavilionDamage: 1,
    meleeDps: 18,
    textureKey: 'beast_jiuwei',
    displaySize: 64,
    knockbackResist: 0.15,
    stunResist: 0.1,
  },
  bifang: {
    type: 'bifang',
    name: '毕方火鸟',
    tag: '飞行奇袭',
    weaknessTip: '空中直奔文心亭无视拦兵，弱狼毫笔与青鸾飓风',
    debutCard: '【毕方】飞行异兽 · 弱清风与狼毫',
    hp: 115,
    speed: 96,
    armor: 0,
    reward: 22,
    pavilionDamage: 1,
    meleeDps: 0,
    textureKey: 'beast_bifang',
    displaySize: 66,
    knockbackResist: 0.1,
    stunResist: 0,
    isFastOrFlying: true,
    isFlying: true,
  },
  dijiang: {
    type: 'dijiang',
    name: '帝江',
    tag: '浑敦分裂',
    weaknessTip: '死后分裂3只高速小墨灵，弱水墨扇与朱砂溅射',
    debutCard: '【帝江】浑敦分裂 · 亡语化三灵，宜范围清场',
    hp: 255,
    speed: 48,
    armor: 0.1,
    reward: 26,
    pavilionDamage: 2,
    meleeDps: 17,
    textureKey: 'beast_dijiang',
    displaySize: 74,
    knockbackResist: 0.35,
    stunResist: 0.1,
  },
  fuzhu: {
    type: 'fuzhu',
    name: '夫诸',
    tag: '水鹿辅助',
    weaknessTip: '每5秒荡波回血并召2只小墨滴，宜用狼毫笔优先点杀',
    debutCard: '【夫诸】四角水鹿 · 荡波回血召墨，宜速点杀',
    hp: 225,
    speed: 55,
    armor: 0.1,
    reward: 34,
    pavilionDamage: 2,
    meleeDps: 14,
    textureKey: 'beast_fuzhu',
    displaySize: 68,
    knockbackResist: 0.25,
    stunResist: 0.15,
  },
  qiongqi: {
    type: 'qiongqi',
    name: '穷奇',
    tag: '精英·封塔',
    weaknessTip: '喷吐黑煞雾气封印最近塔3秒，宜集火或天雷速斩',
    debutCard: '【穷奇】凶煞精英 · 喷雾锁塔三秒，速集火斩之',
    hp: 450,
    speed: 52,
    armor: 0.22,
    reward: 52,
    pavilionDamage: 3,
    meleeDps: 28,
    textureKey: 'beast_qiongqi',
    displaySize: 82,
    knockbackResist: 0.55,
    stunResist: 0.35,
    isElite: true,
  },
  boss_xiangliu: {
    type: 'boss_xiangliu',
    name: '相柳',
    bossTitle: '九首蛇妖 · 关底首领',
    tag: '关底首领',
    weaknessTip: '免疫秒杀，身后遗留毒墨加速路径，宜重火力集火与减速',
    debutCard: '【相柳】九首蛇妖 · 遗留毒墨加速路径，免疫秒杀',
    hp: 1580,
    speed: 36,
    armor: 0.25,
    reward: 150,
    pavilionDamage: 6,
    meleeDps: 42,
    textureKey: 'boss_xiangliu',
    displaySize: 118,
    knockbackResist: 0.72,
    stunResist: 0.5,
    isBoss: true,
    immuneToInstakill: true,
  },
  boss_xingtian: {
    type: 'boss_xingtian',
    name: '刑天',
    bossTitle: '无首战神 · 关底首领',
    tag: '关底首领',
    weaknessTip: '高护甲免疫秒杀，半血狂暴免疫击退，弱端砚法伤与篆书破甲',
    debutCard: '【刑天】无首战神 · 半血狂暴免击退，弱端砚与破甲',
    hp: 2400,
    speed: 34,
    armor: 0.5,
    reward: 220,
    pavilionDamage: 8,
    meleeDps: 48,
    textureKey: 'boss_xingtian',
    displaySize: 124,
    knockbackResist: 0.7,
    stunResist: 0.55,
    isBoss: true,
    immuneToInstakill: true,
  },
  boss_zhulong: {
    type: 'boss_zhulong',
    name: '烛龙',
    bossTitle: '瞑目司夜 · 终极神龙',
    tag: '终极首领',
    weaknessTip: '免疫秒杀与击退，每12秒瞑目入夜加速封塔，睁眼召灵',
    debutCard: '【烛龙】司夜神龙 · 瞑目入夜封塔加速，睁眼召灵',
    hp: 4000,
    speed: 31,
    armor: 0.35,
    reward: 350,
    pavilionDamage: 10,
    meleeDps: 58,
    textureKey: 'boss_zhulong',
    displaySize: 146,
    knockbackResist: 1.0,
    stunResist: 0.7,
    isBoss: true,
    immuneToInstakill: true,
    immuneToKnockback: true,
  },
  boss_jiuwei_king: {
    type: 'boss_jiuwei_king',
    name: '九尾天狐',
    bossTitle: '青丘幻主 · 关底首领',
    tag: '关底首领',
    weaknessTip: '免疫秒杀，每10秒幻化2个幻影分身干扰火力，宜范围清场与集火',
    debutCard: '【九尾天狐】青丘幻主 · 每10秒制造2个幻影分身干扰攻击',
    hp: 3400,
    speed: 38,
    armor: 0.2,
    reward: 260,
    pavilionDamage: 8,
    meleeDps: 44,
    textureKey: 'boss_jiuwei_king',
    displaySize: 132,
    knockbackResist: 0.68,
    stunResist: 0.5,
    isBoss: true,
    immuneToInstakill: true,
  },
  boss_gonggong: {
    type: 'boss_gonggong',
    name: '共工怒涛',
    bossTitle: '撞山古神 · 关底首领',
    tag: '关底首领',
    weaknessTip: '免疫秒杀，周期释放水墨巨浪击溃拦路剑客并加速怪物',
    debutCard: '【共工怒涛】撞山古神 · 水墨巨浪吞噬拦兵并加速群兽',
    hp: 4600,
    speed: 33,
    armor: 0.35,
    reward: 320,
    pavilionDamage: 9,
    meleeDps: 54,
    textureKey: 'boss_gonggong',
    displaySize: 138,
    knockbackResist: 0.85,
    stunResist: 0.6,
    isBoss: true,
    immuneToInstakill: true,
  },
  boss_yinglong: {
    type: 'boss_yinglong',
    name: '玄渊应龙',
    bossTitle: '太古雷龙 · 终卷主宰',
    tag: '终极主宰',
    weaknessTip: '超高血量免疫秒杀与击退，周期释放雷墨风暴封印防御塔并召唤山海异兽',
    debutCard: '【玄渊应龙】太古雷龙 · 雷墨风暴封塔召兽，全力决战！',
    hp: 6800,
    speed: 29,
    armor: 0.4,
    reward: 450,
    pavilionDamage: 12,
    meleeDps: 66,
    textureKey: 'boss_yinglong',
    displaySize: 156,
    knockbackResist: 1.0,
    stunResist: 0.75,
    isBoss: true,
    immuneToInstakill: true,
    immuneToKnockback: true,
  },
};
