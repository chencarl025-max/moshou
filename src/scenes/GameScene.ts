import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  COLORS,
  ENEMY_CONFIGS,
  MAX_LIVES,
  SELL_REFUND_RATIO,
  SKILL_CONFIGS,
  SKILL_ORDER,
  TARGET_PRIORITY_ORDER,
  TOWER_BRANCH_CONFIGS,
  TOWER_CONFIGS,
  TOWER_ORDER,
  type BossHudSnapshot,
  type CompendiumToastEvent,
  type EnemyType,
  type GameScreen,
  type HudSnapshot,
  type LevelSummary,
  type MatchContributionSnapshot,
  type SelectedTowerBranchOptionSnapshot,
  type SelectedTowerSkillSnapshot,
  type SelectedTowerSnapshot,
  type SkillStateSnapshot,
  type SkillType,
  type SpawnPreviewEnemyItem,
  type SpawnPreviewTooltipData,
  type TargetPriority,
  type TowerBranchId,
  type TowerLevelStats,
  type TowerType,
  type TribulationId,
  type WaveConfig,
} from '../types';
import {
  ENDLESS_BOSS_POOL,
  ENDLESS_LEVEL_ID,
  generateEndlessWaveConfig,
  getLevelConfig,
  InkRoadPath,
  LEVELS,
  type BuildSpotData,
  type LanternSpotData,
  type LevelConfig,
} from '../mapData';
import {
  getDeitySkillIcon,
  ICON_ATLAS_CELL,
  ICON_ATLAS_KEY,
  ICON_ATLAS_URL,
} from '../iconAtlas';
import {
  calculateChapterFirstClearCoins,
  calculateEndlessCoins,
  calculateVictoryCoins,
  calculateVictoryStars,
  canUpgradeTalentNode,
  computeMetaBonuses,
  createDefaultMetaSave,
  getMetaProgressSnapshot,
  getTribulationCoinMultiplier,
  loadMetaProgressFromLocalStorage,
  META_STORAGE_KEY,
  sanitizeMetaSave,
  saveMetaProgressToLocalStorage,
  SATCHEL_CONFIGS,
  TALENT_ORDER,
  TOTAL_CAMPAIGN_LEVELS,
  TRIBULATION_ORDER,
  type MetaBonuses,
  type MetaProgressSave,
  type SatchelId,
  type TalentId,
  type VictoryRewardSnapshot,
} from '../progression';
import {
  COMPENDIUM_BEAST_SET,
  COMPENDIUM_DEITY_SET,
  COMPENDIUM_MILESTONE_STEP,
  COMPENDIUM_TOTAL_COUNT,
  getCompendiumBeastEntry,
  getCompendiumDeityEntry,
} from '../compendium';
import { ensureDeityTextures, hasDeitySpriteAsset, preloadDeitySprites } from '../deityArt';
import { ensureHeroTextures, preloadHeroSprites } from '../heroArt';
import {
  DEITY_BOND_CONFIGS,
  drawScrollChoices,
  evaluateDeityBonds,
  getHeroStatsForLevel,
  HERO_CONFIGS,
  HERO_MAX_LEVEL,
  HERO_RESPAWN_DURATION,
  HERO_XP_THRESHOLDS,
  SCROLL_CONFIGS,
  type BondId,
  type DeityBondSnapshot,
  type HeroId,
  type HeroStateSnapshot,
  type ScrollId,
  type ScrollOfferSnapshot,
} from '../systems';
import { InkVfx } from '../vfx';
import type { InkAudio } from '../audio';

type TowerAttackStyle =
  | 'brush'
  | 'sword_volley'
  | 'seal_slam'
  | 'fan_sweep'
  | 'guqin_pluck'
  | 'nezha_ring'
  | 'inkstone_ripple'
  | 'wukong_pulse';

interface TowerEntity {
  id: number;
  spotId: number;
  type: TowerType;
  level: number; // 1..4
  branchId: TowerBranchId | null;
  skillLevels: [number, number];
  totalInvested: number;
  x: number;
  y: number;
  cooldownTimer: number;
  skillTimer: number;
  paperRespawnTimer: number;
  sealTimer: number;
  frenzyTimer: number;
  castAnimTimer: number;
  facingLeft: boolean;
  windupProgress: number; // 0..1 predictive pre-windup right before firing
  attackAnimTimer: number;
  attackAnimDuration: number;
  attackAimAngle: number;
  attackStyle: TowerAttackStyle;
  beamTargetId: number | null;
  beamLockTime: number;
  targetPriority: TargetPriority;
  rallyPoint: { x: number; y: number } | null;
  rallyFlagGfx: Phaser.GameObjects.Graphics;
  totalDamage: number;
  killCount: number;
  sprite: Phaser.GameObjects.Image;
  levelBadge: Phaser.GameObjects.Graphics;
  baseGlow: Phaser.GameObjects.Graphics;
  ornamentGfx: Phaser.GameObjects.Graphics;
  sealGfx: Phaser.GameObjects.Graphics;
  beamGfx: Phaser.GameObjects.Graphics;
  deityAnimGfx: Phaser.GameObjects.Graphics;
}

interface LanternEntity {
  id: number;
  x: number;
  y: number;
  revealRadius: number;
  cost: number;
  lit: boolean;
  mistGfx: Phaser.GameObjects.Graphics;
  lanternGfx: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  zone: Phaser.GameObjects.Zone;
}

interface MatchContributionRecord {
  key: string;
  name: string;
  subtitle: string;
  portraitUrl: string;
  isHero: boolean;
  damage: number;
  kills: number;
  accentHex: string;
}

interface EnemyEntity {
  id: number;
  type: EnemyType;
  pathIndex: number;
  hp: number;
  maxHp: number;
  armor: number;
  armorShredTimer: number;
  armorShredRatio: number;
  vulnBonus: number;
  poisonTimer: number;
  poisonDps: number;
  swampMarkTowerId: number | null;
  swampMarkTimer: number;
  dist: number;
  x: number;
  y: number;
  speed: number;
  slowTimer: number;
  slowFactor: number;
  hasteTimer: number; // 共工怒涛 tidal haste buff
  stunTimer: number;
  blockedById: number | null;
  afterimageTimer: number;
  hitFlashTimer: number;
  hitRecoilTimer: number;
  hitRecoilDirX: number;
  hitRecoilDirY: number;
  facingLeft: boolean;
  bobPhase: number;
  prevBobSin: number;
  emberTimer: number;
  isFlying: boolean;
  stealthed: boolean;
  stealthTimer: number;
  revealLockTimer: number;
  abilityTimer: number;
  devourStacks: number; // 饕餮: stacks from devouring blocking soldiers
  enraged: boolean; // 刑天: <50% HP berserk
  trailTimer: number; // 相柳: periodic toxic haste puddle drop
  nightActiveTimer: number; // 烛龙: 4s night phase countdown
  overrideReward?: number;
  alive: boolean;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  statusGfx: Phaser.GameObjects.Graphics;
  bossLabel?: Phaser.GameObjects.Text;
}

interface PoisonTrailZone {
  x: number;
  y: number;
  radius: number;
  remaining: number;
  maxDuration: number;
  gfx: Phaser.GameObjects.Graphics;
}

interface SpawnPreviewMarker {
  pathIndex: number;
  pathIndices: number[];
  x: number;
  y: number;
  gfx: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  zone: Phaser.GameObjects.Zone;
  hovered: boolean;
}

type AllyUnitKind = 'swordsman' | 'puppet' | 'paper' | 'daobing' | 'monkey' | 'hound' | 'tiger';

interface HeroEntity {
  entityId: number;
  id: HeroId;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  atk: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  skillTimer: number;
  regenDelay: number;
  hitFlashTimer: number;
  facingLeft: boolean;
  moveBobPhase: number;
  prevMoveSin: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  attackAimAngle: number;
  totalDamage: number;
  killCount: number;
  engagedEnemyIds: number[];
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  auraGfx: Phaser.GameObjects.Graphics;
  animGfx: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface InkWallEntity {
  id: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  remaining: number;
  maxDuration: number;
  blockedEnemyIds: number[];
  alive: boolean;
  gfx: Phaser.GameObjects.Graphics;
  hpBar: Phaser.GameObjects.Graphics;
}

interface SwordsmanEntity {
  id: number;
  kind: AllyUnitKind;
  dispSize: number;
  ownerTowerId?: number;
  permanent?: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  wukongHavocLv?: number;
  hp: number;
  maxHp: number;
  lifeRemaining: number;
  maxLife: number;
  damage: number;
  attackCooldown: number;
  hitFlashTimer: number;
  facingLeft: boolean;
  moveBobPhase: number;
  prevMoveSin: number;
  attackAnimTimer: number;
  attackAnimDuration: number;
  attackAimAngle: number;
  engagedEnemyIds: number[];
  alive: boolean;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  auraGfx: Phaser.GameObjects.Graphics;
}

interface BrushProjectile {
  x: number;
  y: number;
  speed: number;
  damage: number;
  target: EnemyEntity;
  sprite: Phaser.GameObjects.Image;
  trailTimer: number;
  alive: boolean;
  isCrit?: boolean;
  ignoreArmor?: boolean;
  trailColor?: number;
  sourceTower?: TowerEntity;
}

interface BurnZoneEntity {
  x: number;
  y: number;
  radius: number;
  dps: number;
  remaining: number;
  maxDuration: number;
  tickTimer: number;
  hitsFlying?: boolean;
  style?: 'burn' | 'thunder';
  gfx: Phaser.GameObjects.Graphics;
}

interface SpawnQueueItem {
  enemyType: EnemyType;
  pathIndex: number;
  spawnTime: number;
}

const LEVEL_NAMES = ['一阶', '二阶', '三阶', '四阶'];
const NEXT_WAVE_COUNTDOWN_DURATION = 15;
const ALL_LEVEL_IDS = LEVELS.map((l) => l.id);

const DEITY_DESCENT_CALLOUTS: Record<TowerBranchId, string> = {
  brush_zhongkui: '钟馗镇煞',
  brush_ludongbin: '纯阳降临',
  inkstone_mengpo: '孟婆司汤',
  inkstone_aoguang: '龙王临渊',
  seal_lijing: '天王降魔',
  seal_yangjian: '二郎显圣',
  fan_tieshan: '罗刹挥扇',
  fan_feilian: '风伯御空',
  guqin_nuwa: '圣母补天',
  guqin_fuxi: '人皇演卦',
  furnace_laojun: '道祖显圣',
  furnace_nezha: '哪吒降世',
  altar_wukong: '大圣降临',
  altar_houyi: '后羿弯弓',
};

export class GameScene extends Phaser.Scene {
  private audio!: InkAudio;
  private onHudChange!: (snap: HudSnapshot) => void;
  private onWaveBanner!: (title: string, sub: string) => void;
  private onSpawnPreview?: (data: SpawnPreviewTooltipData | null) => void;
  private onBeastDebut?: (text: string) => void;
  private onCompendiumToast?: (ev: CompendiumToastEvent) => void;
  private onBossEntrance?: (bossName: string, bossTitle: string) => void;

  // Persistent progression (localStorage + platform storage)
  private currentLevelId = 1;
  private metaSave: MetaProgressSave = loadMetaProgressFromLocalStorage();
  private metaBonuses: MetaBonuses = computeMetaBonuses(this.metaSave);
  private unlockedLevels: number[] = [1];
  private unlockAllMode = false;
  private progressLoaded = false;
  private pendingStartPlaying = false;
  private lastVictoryReward: VictoryRewardSnapshot | null = null;

  // Endless mode dynamic wave cache
  private endlessWaveCache: Map<
    number,
    WaveConfig & { hpScale: number; bossType?: (typeof ENDLESS_BOSS_POOL)[number] }
  > = new Map();
  private lastEndlessBoss: (typeof ENDLESS_BOSS_POOL)[number] | null = null;
  private endlessInitialBestWave = 0;

  // Active level data
  private levelCfg: LevelConfig = getLevelConfig(1);
  private roads: InkRoadPath[] = [];
  private vfx!: InkVfx;

  // Game state
  private screen: GameScreen = 'title';
  private ink = 160;
  private maxLives = MAX_LIVES;
  private lives = MAX_LIVES;
  private pavilionShield = 0;
  private oracleThunderCooldown = 0;
  private currentWave = 0;
  private waveActive = false;
  private speedMultiplier = 1;
  private score = 0;
  private defeatedCount = 0;
  private waveElapsed = 0;
  private spawnQueue: SpawnQueueItem[] = [];
  private nextEntityId = 1;
  private nextWaveCountdown = 0;
  private waveHudEmitAccum = 0;
  private bossHudEmitAccum = 0;
  private seenBeastTypes: Set<EnemyType> = new Set();

  // Zhulong night eclipse state
  private nightPhaseRemaining = 0;
  private nightOverlay!: Phaser.GameObjects.Rectangle;

  // Active skills
  private activeSkill: SkillType | null = null;
  private skillCooldowns: Record<SkillType, number> = { summon: 0, thunder: 0 };
  private skillHudEmitAccum = 0;
  private skillPreviewGfx!: Phaser.GameObjects.Graphics;
  private pointerWorldX = 640;
  private pointerWorldY = 360;

  // Deity Bonds (神祇羁绊)
  private activeBondIds: Set<BondId> = new Set();

  // Movable Ink-Wash Hero (水墨主将)
  private hero!: HeroEntity;
  private heroMoveMode = false;
  private heroHudEmitAccum = 0;
  private inkWalls: InkWallEntity[] = [];

  // In-Match Roguelike Scrolls (奇遇画卷)
  private activeScrolls: ScrollId[] = [];
  private pendingScrollOffer: ScrollOfferSnapshot | null = null;

  // World entities
  private towers: TowerEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private swordsmen: SwordsmanEntity[] = [];
  private projectiles: BrushProjectile[] = [];
  private burnZones: BurnZoneEntity[] = [];
  private poisonTrails: PoisonTrailZone[] = [];
  private lanterns: LanternEntity[] = [];
  private matchStats: Map<string, MatchContributionRecord> = new Map();
  private spotGraphics: Map<number, Phaser.GameObjects.Graphics> = new Map();
  private spotZones: Map<number, Phaser.GameObjects.Zone> = new Map();
  private spawnMarkers: SpawnPreviewMarker[] = [];
  private hoveredSpawnPathIndex: number | null = null;
  private pavilionSprites: Phaser.GameObjects.Image[] = [];
  private pavilionAuras: Phaser.GameObjects.Graphics[] = [];
  private pavilionLabels: Phaser.GameObjects.Text[] = [];

  // Selection, rally point & radial menu
  private selectedSpotId: number | null = null;
  private hoveredSpotId: number | null = null;
  private rallyTowerId: number | null = null;
  private rangeCircleGfx!: Phaser.GameObjects.Graphics;
  private radialMenuContainer: Phaser.GameObjects.Container | null = null;

  // Ambient mist motes, ink-wash mist wisps & drifting pine leaves
  private motes: Array<{ obj: Phaser.GameObjects.Arc; vx: number; vy: number; baseA: number }> = [];
  private mistLayers: Array<{
    obj: Phaser.GameObjects.Image;
    vx: number;
    baseY: number;
    amp: number;
    freq: number;
    phase: number;
    baseA: number;
  }> = [];
  private pineLeaves: Array<{
    obj: Phaser.GameObjects.Image;
    vx: number;
    vy: number;
    rotSpeed: number;
    swayPhase: number;
    swayAmp: number;
  }> = [];
  private ambientTime = 0;
  private hitStopTimer = 0;

  // Event handler refs for cleanup
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private keydownHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super({ key: 'GameScene' });
    this.unlockedLevels = this.computeUnlockedLevels();
  }

  public bindExternal(
    audio: InkAudio,
    onHudChange: (snap: HudSnapshot) => void,
    onWaveBanner: (title: string, sub: string) => void,
    onSpawnPreview?: (data: SpawnPreviewTooltipData | null) => void,
    onBeastDebut?: (text: string) => void,
    onCompendiumToast?: (ev: CompendiumToastEvent) => void,
    onBossEntrance?: (bossName: string, bossTitle: string) => void
  ): void {
    this.audio = audio;
    this.onHudChange = onHudChange;
    this.onWaveBanner = onWaveBanner;
    this.onSpawnPreview = onSpawnPreview;
    this.onBeastDebut = onBeastDebut;
    this.onCompendiumToast = onCompendiumToast;
    this.onBossEntrance = onBossEntrance;
  }

  private isTacticalInteractive(): boolean {
    return this.screen === 'playing' || this.screen === 'paused';
  }

  public setBgmVolume(vol: number): void {
    this.audio?.setBgmVolume(vol);
    this.emitHud();
  }

  public setSfxVolume(vol: number): void {
    this.audio?.setSfxVolume(vol);
    this.emitHud();
  }

  public resetSaveData(): void {
    this.metaSave = createDefaultMetaSave();
    this.metaBonuses = computeMetaBonuses(this.metaSave);
    this.unlockAllMode = false;
    this.unlockedLevels = this.computeUnlockedLevels();
    this.currentLevelId = 1;
    try {
      window.localStorage.removeItem('moshou_tutorial_done_v1');
    } catch {
      // ignore
    }
    this.persistProgress();
    this.audio?.playClick();
    this.pendingStartPlaying = false;
    this.scene.restart();
  }

  public preload(): void {
    this.load.image('bg_scroll', 'assets/bg_scroll.png');
    this.load.image('pavilion', 'assets/sprites/pavilion.png');
    this.load.image('tower_brush', 'assets/sprites/tower_brush.png');
    this.load.image('tower_inkstone', 'assets/sprites/tower_inkstone.png');
    this.load.image('tower_seal', 'assets/sprites/tower_seal.png');
    this.load.image('tower_fan', 'assets/sprites/tower_fan.png');
    this.load.image('tower_guqin', 'assets/sprites/tower_guqin.png');
    this.load.image('tower_furnace', 'assets/sprites/tower_furnace.png');
    this.load.image('tower_altar', 'assets/sprites/tower_altar.png');
    this.load.image('enemy_drop', 'assets/sprites/enemy_drop.png');
    this.load.image('enemy_wraith', 'assets/sprites/enemy_wraith.png');
    this.load.image('beast_taotie', 'assets/sprites/beast_taotie.png');
    this.load.image('beast_jiuwei', 'assets/sprites/beast_jiuwei.png');
    this.load.image('beast_bifang', 'assets/sprites/beast_bifang.png');
    this.load.image('beast_dijiang', 'assets/sprites/beast_dijiang.png');
    this.load.image('beast_fuzhu', 'assets/sprites/beast_fuzhu.png');
    this.load.image('beast_qiongqi', 'assets/sprites/beast_qiongqi.png');
    this.load.image('boss_xiangliu', 'assets/sprites/boss_xiangliu.png');
    this.load.image('boss_xingtian', 'assets/sprites/boss_xingtian.png');
    this.load.image('boss_zhulong', 'assets/sprites/boss_zhulong.png');
    this.load.image('boss_jiuwei_king', 'assets/sprites/boss_jiuwei_king.png');
    this.load.image('boss_gonggong', 'assets/sprites/boss_gonggong.png');
    this.load.image('boss_yinglong', 'assets/sprites/boss_yinglong.png');
    this.load.image('unit_swordsman', 'assets/sprites/unit_swordsman.png');
    this.load.spritesheet(ICON_ATLAS_KEY, ICON_ATLAS_URL, {
      frameWidth: ICON_ATLAS_CELL,
      frameHeight: ICON_ATLAS_CELL,
    });
    preloadDeitySprites(this);
    preloadHeroSprites(this);
  }

  public isEndlessMode(): boolean {
    return this.currentLevelId === ENDLESS_LEVEL_ID;
  }

  public hasTribulation(id: TribulationId): boolean {
    return this.metaSave.activeTribulations.includes(id);
  }

  public toggleTribulation(id: TribulationId): boolean {
    if (!TRIBULATION_ORDER.includes(id)) return false;
    const idx = this.metaSave.activeTribulations.indexOf(id);
    if (idx >= 0) {
      this.metaSave.activeTribulations.splice(idx, 1);
    } else {
      this.metaSave.activeTribulations.push(id);
    }
    if (id === 'seal_arts' && this.hasTribulation('seal_arts') && this.activeSkill) {
      this.activeSkill = null;
      this.skillPreviewGfx?.clear();
    }
    this.persistProgress();
    this.audio?.playClick();
    if (this.selectedSpotId !== null && !this.hasTowerAt(this.selectedSpotId)) {
      const spot = this.levelCfg.buildSpots.find((s) => s.id === this.selectedSpotId);
      if (spot) this.openMenuForSpot(spot);
    }
    this.emitHud();
    return this.hasTribulation(id);
  }

  private getWaveConfigForNumber(
    waveNumber: number
  ): (WaveConfig & { hpScale?: number; bossType?: (typeof ENDLESS_BOSS_POOL)[number] }) | undefined {
    if (waveNumber < 1) return undefined;
    if (this.isEndlessMode()) {
      let cached = this.endlessWaveCache.get(waveNumber);
      if (!cached) {
        cached = generateEndlessWaveConfig(waveNumber, this.lastEndlessBoss);
        if (cached.bossType) {
          this.lastEndlessBoss = cached.bossType;
        }
        this.endlessWaveCache.set(waveNumber, cached);
      }
      return cached;
    }
    return this.levelCfg.waves[waveNumber - 1];
  }

  private recordCompendiumBeast(type: EnemyType): void {
    if (!COMPENDIUM_BEAST_SET.has(type)) return;
    if (this.metaSave.encounteredBeasts.includes(type)) return;
    this.metaSave.encounteredBeasts.push(type);
    const entry = getCompendiumBeastEntry(type);
    this.checkCompendiumMilestoneAndNotify(
      `新录异兽 · ${entry?.name ?? type}`,
      `《山海封神录》已收录 ${this.metaSave.encounteredBeasts.length + this.metaSave.unlockedDeities.length}/${COMPENDIUM_TOTAL_COUNT}`
    );
  }

  private recordCompendiumDeity(branchId: TowerBranchId): void {
    if (!COMPENDIUM_DEITY_SET.has(branchId)) return;
    if (this.metaSave.unlockedDeities.includes(branchId)) return;
    this.metaSave.unlockedDeities.push(branchId);
    const entry = getCompendiumDeityEntry(branchId);
    this.checkCompendiumMilestoneAndNotify(
      `神祇入录 · ${entry?.name ?? branchId}`,
      `《山海封神录》已收录 ${this.metaSave.encounteredBeasts.length + this.metaSave.unlockedDeities.length}/${COMPENDIUM_TOTAL_COUNT}`
    );
  }

  private checkCompendiumMilestoneAndNotify(title: string, subtitle: string): void {
    const totalUnlocked =
      this.metaSave.encounteredBeasts.length + this.metaSave.unlockedDeities.length;
    const targetMilestonePts = Math.floor(totalUnlocked / COMPENDIUM_MILESTONE_STEP);
    const prevPts = this.metaSave.compendiumRewardedPoints ?? 0;
    let gainedPts = 0;
    if (targetMilestonePts > prevPts) {
      gainedPts = targetMilestonePts - prevPts;
      this.metaSave.compendiumRewardedPoints = targetMilestonePts;
    }
    this.persistProgress();

    if (gainedPts > 0) {
      this.onCompendiumToast?.({
        title: `${title} · 里程碑达成！`,
        subtitle: `图鉴点亮 ${totalUnlocked}/${COMPENDIUM_TOTAL_COUNT} · 永久获 +${gainedPts} 文心点！`,
        isMilestone: true,
      });
    } else {
      this.onCompendiumToast?.({
        title,
        subtitle,
        isMilestone: false,
      });
    }
    this.emitHud();
  }

  private computeUnlockedLevels(): number[] {
    if (this.unlockAllMode) return [...ALL_LEVEL_IDS];
    const unlocked = new Set<number>([1]);
    for (const clearedId of this.metaSave.clearedLevels) {
      if (clearedId >= 1 && clearedId <= TOTAL_CAMPAIGN_LEVELS) {
        unlocked.add(clearedId);
        if (clearedId + 1 <= TOTAL_CAMPAIGN_LEVELS) {
          unlocked.add(clearedId + 1);
        }
      }
    }
    return Array.from(unlocked).sort((a, b) => a - b);
  }

  public isUnlockAllEnabled(): boolean {
    return this.unlockAllMode;
  }

  public setUnlockAll(enabled: boolean): void {
    this.unlockAllMode = Boolean(enabled);
    this.unlockedLevels = this.computeUnlockedLevels();
    this.audio?.playClick();
    if (this.selectedSpotId !== null && !this.hasTowerAt(this.selectedSpotId)) {
      const spot = this.levelCfg.buildSpots.find((s) => s.id === this.selectedSpotId);
      if (spot) this.openMenuForSpot(spot);
    }
    this.emitHud();
  }

  public isTowerUnlocked(type: TowerType): boolean {
    if (this.unlockAllMode || this.isEndlessMode()) return true;
    const reqChapter = TOWER_CONFIGS[type].unlockLevel;
    if (this.levelCfg.chapterId >= reqChapter) return true;
    const maxCleared = this.metaSave.clearedLevels.length > 0 ? Math.max(...this.metaSave.clearedLevels) : 0;
    const highestUnlockedChapter = Math.min(6, Math.floor(maxCleared / 3) + 1);
    return highestUnlockedChapter >= reqChapter;
  }

  public getUnlockedTowers(): TowerType[] {
    return TOWER_ORDER.filter((t) => this.isTowerUnlocked(t));
  }

  private getActiveDeityCount(): number {
    const distinct = new Set<TowerBranchId>();
    for (const t of this.towers) {
      if (t.level >= 4 && t.branchId) {
        distinct.add(t.branchId);
      }
    }
    return distinct.size;
  }

  private isWanlingActive(): boolean {
    return this.metaBonuses.keystoneWanling && this.getActiveDeityCount() >= 3;
  }

  private hasBond(bondId: BondId): boolean {
    return this.activeBondIds.has(bondId);
  }

  private hasScroll(scrollId: ScrollId): boolean {
    return this.activeScrolls.includes(scrollId);
  }

  private countScroll(scrollId: ScrollId): number {
    let c = 0;
    for (const s of this.activeScrolls) {
      if (s === scrollId) c++;
    }
    return c;
  }

  private getPresentDeityBranches(): Set<TowerBranchId> {
    const present = new Set<TowerBranchId>();
    for (const t of this.towers) {
      if (t.level >= 4 && t.branchId) {
        present.add(t.branchId);
      }
    }
    return present;
  }

  private getDeityBondSnapshots(): DeityBondSnapshot[] {
    return evaluateDeityBonds(this.getPresentDeityBranches());
  }

  private refreshDeityBonds(announce = true): void {
    const snapshots = this.getDeityBondSnapshots();
    const nextActive = new Set<BondId>();
    for (const b of snapshots) {
      if (b.active) {
        nextActive.add(b.id);
        if (announce && !this.activeBondIds.has(b.id)) {
          const cfg = DEITY_BOND_CONFIGS[b.id];
          this.vfx?.spawnFloatingText(
            this.levelCfg.worldWidth / 2,
            152,
            `仙阵共鸣 · ${cfg.name}！(${cfg.shortEffect})`,
            cfg.accentHex,
            18
          );
          this.audio?.playBuild(true);
        }
      }
    }
    this.activeBondIds = nextActive;
  }

  // --- Hero Unlock / Select / Move / Combat / Leveling ---

  public isHeroUnlocked(heroId: HeroId): boolean {
    if (this.unlockAllMode) return true;
    return this.metaSave.unlockedHeroes.includes(heroId);
  }

  public selectHero(heroId: HeroId): boolean {
    if (!HERO_CONFIGS[heroId]) return false;
    if (!this.isHeroUnlocked(heroId)) return false;
    this.metaSave.selectedHero = heroId;
    this.persistProgress();
    this.audio?.playClick();
    // If on title or before wave 1, swap hero sprite & stats immediately
    if (this.hero && (this.screen === 'title' || (this.currentWave === 0 && !this.waveActive))) {
      this.applyHeroIdentity(heroId);
    }
    this.emitHud();
    return true;
  }

  public unlockHero(heroId: HeroId): boolean {
    const cfg = HERO_CONFIGS[heroId];
    if (!cfg) return false;
    if (this.metaSave.unlockedHeroes.includes(heroId)) {
      return this.selectHero(heroId);
    }
    if (this.metaSave.ancientCoins < cfg.unlockCost) return false;
    this.metaSave.ancientCoins -= cfg.unlockCost;
    this.metaSave.unlockedHeroes.push(heroId);
    this.metaSave.selectedHero = heroId;
    this.persistProgress();
    this.audio?.playBuild(true);
    if (this.hero && (this.screen === 'title' || (this.currentWave === 0 && !this.waveActive))) {
      this.applyHeroIdentity(heroId);
    }
    this.emitHud();
    return true;
  }

  private getHeroAtkBonusMult(): number {
    const enlightStacks = this.countScroll('hero_enlightenment');
    return 1 + enlightStacks * 0.35;
  }

  private getHeroSkillCdMult(): number {
    const enlightStacks = this.countScroll('hero_enlightenment');
    return Math.pow(0.75, enlightStacks);
  }

  private applyHeroIdentity(heroId: HeroId): void {
    const cfg = HERO_CONFIGS[heroId];
    const st = getHeroStatsForLevel(heroId, this.hero.level, this.getHeroAtkBonusMult());
    this.hero.id = heroId;
    this.hero.maxHp = st.maxHp;
    this.hero.hp = st.maxHp;
    this.hero.atk = st.atk;
    this.hero.sprite.setTexture(cfg.textureKey);
    this.hero.sprite.setDisplaySize(96, 96);
    this.hero.label.setText(`${cfg.name} Lv.${this.hero.level}`);
  }

  private createHero(): void {
    const heroId: HeroId = this.isHeroUnlocked(this.metaSave.selectedHero)
      ? this.metaSave.selectedHero
      : 'libai';
    const cfg = HERO_CONFIGS[heroId];
    const pav = this.levelCfg.pavilionPos;
    const spawnPt = this.findNearestPathPoint(pav.x - 115, pav.y);
    const st = getHeroStatsForLevel(heroId, 1, 1);

    const auraGfx = this.add.graphics();
    auraGfx.setDepth(18);

    const animGfx = this.add.graphics();
    animGfx.setDepth(22 + Math.floor(spawnPt.y / 60));

    const sprite = this.add.image(spawnPt.x, spawnPt.y - 20, cfg.textureKey);
    sprite.setDisplaySize(96, 96);
    sprite.setDepth(23 + Math.floor(spawnPt.y / 60));

    const hpBar = this.add.graphics();
    hpBar.setDepth(34);

    const label = this.add.text(spawnPt.x, spawnPt.y - 60, `${cfg.name} Lv.1`, {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '11.5px',
      fontStyle: 'bold',
      color: '#FBF5E9',
      backgroundColor: 'rgba(30, 29, 27, 0.82)',
      padding: { x: 5, y: 1 },
    });
    label.setOrigin(0.5);
    label.setDepth(35);

    const hitZone = this.add.zone(spawnPt.x, spawnPt.y - 14, 72, 76).setInteractive({ useHandCursor: true });
    hitZone.setDepth(35);
    hitZone.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        if (pointer.rightButtonDown() || !this.isTacticalInteractive() || this.activeSkill || this.rallyTowerId !== null) return;
        if (this.heroMoveMode) return; // let scene click handle move
        ev.stopPropagation();
        this.toggleHeroMoveMode(true);
      }
    );

    this.hero = {
      entityId: this.nextEntityId++,
      id: heroId,
      level: 1,
      xp: 0,
      hp: st.maxHp,
      maxHp: st.maxHp,
      atk: st.atk,
      x: spawnPt.x,
      y: spawnPt.y,
      targetX: spawnPt.x,
      targetY: spawnPt.y,
      alive: true,
      respawnTimer: 0,
      attackCooldown: 0.2,
      skillTimer: 2.5,
      regenDelay: 0,
      hitFlashTimer: 0,
      facingLeft: false,
      moveBobPhase: 0,
      prevMoveSin: 0,
      attackAnimTimer: 0,
      attackAnimDuration: 0.28,
      attackAimAngle: 0,
      totalDamage: 0,
      killCount: 0,
      engagedEnemyIds: [],
      sprite,
      hpBar,
      auraGfx,
      animGfx,
      label,
      hitZone,
    };
    this.ensureHeroLedgerEntry();
  }

  public toggleHeroMoveMode(active?: boolean): void {
    this.audio?.unlockAndStartBgm();
    if (!this.isTacticalInteractive()) return;
    if (!this.hero || !this.hero.alive) {
      this.heroMoveMode = false;
      this.skillPreviewGfx?.clear();
      this.emitHud();
      return;
    }
    const next = active !== undefined ? active : !this.heroMoveMode;
    if (next) {
      this.closeMenu();
      this.rallyTowerId = null;
      this.activeSkill = null;
      this.heroMoveMode = true;
      this.audio?.playClick();
      this.drawSkillPreview();
    } else {
      this.heroMoveMode = false;
      this.skillPreviewGfx?.clear();
    }
    this.emitHud();
  }

  public moveHero(worldX: number, worldY: number): boolean {
    if (!this.isTacticalInteractive() || !this.hero || !this.hero.alive) return false;
    const nearest = this.findNearestPathPoint(worldX, worldY);
    if (nearest.dist > 110) {
      this.vfx.spawnFloatingText(worldX, worldY - 22, '请点击地面墨道调遣主将', '#C83C2B', 14);
      return false;
    }
    this.releaseHeroEnemies();
    this.hero.targetX = nearest.x;
    this.hero.targetY = nearest.y;
    this.heroMoveMode = false;
    this.skillPreviewGfx?.clear();
    this.audio?.playClick();
    if (this.screen === 'paused') {
      this.vfx.spawnFloatingText(nearest.x, nearest.y - 26, '已定主将移防点（解除暂停即行）', '#B68B4C', 12);
    }

    // Rally ink ripple VFX
    const ring = this.add.circle(nearest.x, nearest.y, 12, HERO_CONFIGS[this.hero.id].accentColor, 0.25);
    ring.setStrokeStyle(2.4, COLORS.VERMILION, 0.85);
    ring.setDepth(19);
    this.tweens.add({
      targets: ring,
      scale: 2.4,
      alpha: 0,
      duration: 360,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.vfx.spawnFloatingText(nearest.x, nearest.y - 28, '主将移防', '#1E1D1B', 13);
    this.emitHud();
    return true;
  }

  private releaseHeroEnemies(): void {
    if (!this.hero) return;
    for (const eid of this.hero.engagedEnemyIds) {
      const e = this.enemies.find((en) => en.id === eid);
      if (e && e.blockedById === this.hero.entityId) {
        e.blockedById = null;
      }
    }
    this.hero.engagedEnemyIds = [];
  }

  private grantHeroXp(amount: number): void {
    if (!this.hero || this.hero.level >= HERO_MAX_LEVEL) return;
    this.hero.xp += amount;
    let leveled = false;
    while (
      this.hero.level < HERO_MAX_LEVEL &&
      this.hero.xp >= HERO_XP_THRESHOLDS[this.hero.level]
    ) {
      this.hero.level += 1;
      leveled = true;
    }
    if (leveled) {
      const cfg = HERO_CONFIGS[this.hero.id];
      const st = getHeroStatsForLevel(this.hero.id, this.hero.level, this.getHeroAtkBonusMult());
      const hpDiff = Math.max(0, st.maxHp - this.hero.maxHp);
      this.hero.maxHp = st.maxHp;
      this.hero.atk = st.atk;
      if (this.hero.alive) {
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + hpDiff + Math.round(st.maxHp * 0.35));
      }
      this.hero.label.setText(`${cfg.name} Lv.${this.hero.level}`);
      this.vfx.spawnUpgradePillar(this.hero.x, this.hero.y, `主将升级 · Lv.${this.hero.level}`);
      this.audio?.playBuild(true);
      this.emitHud();
    }
  }

  private updateHero(dt: number): void {
    const h = this.hero;
    if (!h) return;
    const cfg = HERO_CONFIGS[h.id];

    if (!h.alive) {
      h.respawnTimer = Math.max(0, h.respawnTimer - dt);
      this.heroHudEmitAccum += dt;
      if (this.heroHudEmitAccum >= 0.25 || h.respawnTimer <= 0) {
        this.heroHudEmitAccum = 0;
        this.emitHud();
      }
      if (h.respawnTimer <= 0) {
        const pav = this.levelCfg.pavilionPos;
        const revPt = this.findNearestPathPoint(pav.x - 105, pav.y);
        h.alive = true;
        h.hp = h.maxHp;
        h.x = revPt.x;
        h.y = revPt.y;
        h.targetX = revPt.x;
        h.targetY = revPt.y;
        h.attackCooldown = 0.2;
        h.skillTimer = 2.0;
        h.attackAnimTimer = 0;
        h.sprite.setVisible(true).setAlpha(1).setPosition(h.x, h.y - 16);
        h.label.setVisible(true).setPosition(h.x, h.y - 54);
        h.hitZone.setPosition(h.x, h.y - 10);
        if (h.hitZone.input) h.hitZone.input.enabled = true;
        this.vfx.spawnUpgradePillar(h.x, h.y, `${cfg.name}重归战场！`);
        this.audio?.playSkillSummon();
        this.emitHud();
      }
      return;
    }

    // Check death
    if (h.hp <= 0) {
      this.releaseHeroEnemies();
      h.alive = false;
      h.hp = 0;
      h.respawnTimer = HERO_RESPAWN_DURATION;
      if (this.heroMoveMode) {
        this.heroMoveMode = false;
        this.skillPreviewGfx?.clear();
      }
      h.sprite.setVisible(false);
      h.label.setVisible(false);
      h.hpBar.clear();
      h.auraGfx.clear();
      h.animGfx.clear();
      if (h.hitZone.input) h.hitZone.input.enabled = false;
      this.vfx.spawnInkBloom(h.x, h.y, 1.3);
      this.vfx.spawnFloatingText(h.x, h.y - 36, `${cfg.name}力竭 · 15秒后复活`, '#C83C2B', 15);
      this.emitHud();
      return;
    }

    // Hit flash reset
    if (h.hitFlashTimer > 0) {
      h.hitFlashTimer = Math.max(0, h.hitFlashTimer - dt);
      if (h.hitFlashTimer === 0) {
        h.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    }

    if (h.attackAnimTimer > 0) {
      h.attackAnimTimer = Math.max(0, h.attackAnimTimer - dt);
    }

    // Prune engaged enemies
    h.engagedEnemyIds = h.engagedEnemyIds.filter((eid) => {
      const e = this.enemies.find((en) => en.id === eid && en.alive);
      if (!e || e.isFlying || e.stealthed) {
        if (e && e.blockedById === h.entityId) e.blockedById = null;
        return false;
      }
      if (Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) > 84) {
        if (e.blockedById === h.entityId) e.blockedById = null;
        return false;
      }
      return true;
    });

    // Move toward target position
    const distToTarget = Phaser.Math.Distance.Between(h.x, h.y, h.targetX, h.targetY);
    const isMoving = distToTarget > 6;
    if (isMoving) {
      const step = Math.min(distToTarget, cfg.moveSpeed * dt);
      const ang = Math.atan2(h.targetY - h.y, h.targetX - h.x);
      h.x += Math.cos(ang) * step;
      h.y += Math.sin(ang) * step;
      if (Math.cos(ang) < -0.05) h.facingLeft = true;
      else if (Math.cos(ang) > 0.05) h.facingLeft = false;
      h.moveBobPhase += dt * 13.5;
      const curSin = Math.sin(h.moveBobPhase);
      if (h.prevMoveSin * curSin <= 0 && h.prevMoveSin !== 0) {
        this.vfx.spawnFootstepInkDust(h.x, h.y + 12, 0.85);
      }
      h.prevMoveSin = curSin;
    } else {
      h.prevMoveSin = 0;
      if (h.engagedEnemyIds.length < cfg.maxEngage) {
        // Intercept unblocked ground enemies within 64px
        for (const e of this.enemies) {
          if (h.engagedEnemyIds.length >= cfg.maxEngage) break;
          if (!e.alive || e.blockedById !== null || e.isFlying || e.stealthed) continue;
          if (Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= 64) {
            e.blockedById = h.entityId;
            h.engagedEnemyIds.push(e.id);
          }
        }
      }
    }

    // Out-of-combat natural HP regeneration
    if (h.engagedEnemyIds.length > 0) {
      h.regenDelay = 2.5;
    } else {
      h.regenDelay = Math.max(0, h.regenDelay - dt);
      if (h.regenDelay <= 0 && h.hp < h.maxHp) {
        h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.045 * dt);
      }
    }

    // Auto-cast hero signature skill
    h.skillTimer = Math.max(0, h.skillTimer - dt);
    if (h.skillTimer <= 0 && this.waveActive) {
      const triggered = this.tryCastHeroSkill(h, cfg);
      if (triggered) {
        h.skillTimer = cfg.skillCooldown * this.getHeroSkillCdMult();
      }
    }

    // Basic attack
    h.attackCooldown = Math.max(0, h.attackCooldown - dt);
    if (h.attackCooldown <= 0 && distToTarget <= 12) {
      let target: EnemyEntity | undefined;
      if (h.engagedEnemyIds.length > 0) {
        target = this.enemies.find((e) => e.id === h.engagedEnemyIds[0] && e.alive);
      }
      if (!target) {
        const canHitFlying = h.id === 'maliang' || h.id === 'xuannv';
        let bestDist = cfg.attackRange;
        for (const e of this.enemies) {
          if (!e.alive || e.stealthed) continue;
          if (e.isFlying && !canHitFlying) continue;
          const d = Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y);
          if (d <= bestDist) {
            bestDist = d;
            target = e;
          }
        }
      }
      if (target) {
        h.attackCooldown = cfg.attackCooldown;
        const ang = Math.atan2(target.y - h.y, target.x - h.x);
        if (Math.cos(ang) < -0.05) h.facingLeft = true;
        else if (Math.cos(ang) > 0.05) h.facingLeft = false;
        h.attackAimAngle = ang;
        h.attackAnimDuration = Math.min(0.28, cfg.attackCooldown * 0.72);
        h.attackAnimTimer = h.attackAnimDuration;

        if (h.id === 'libai') {
          const hitX = (h.x + target.x) * 0.5;
          const hitY = (h.y + target.y) * 0.5 - 8;
          this.vfx.spawnSwordSlash(hitX, hitY, ang);
          this.vfx.spawnMeleeClashSparks(hitX, hitY, ang, 0x66d4c2);
          this.audio?.playSwordSlash();
        } else {
          // Ranged ink/talisman bolt visual + brush/tome cast flash
          this.vfx.spawnBrushSweepArc(h.x, h.y - 16, ang, h.id === 'xuannv');
          const bolt = this.add.graphics();
          bolt.setDepth(28);
          bolt.lineStyle(3.2, cfg.accentColor, 0.9);
          bolt.beginPath();
          bolt.moveTo(h.x, h.y - 16);
          bolt.lineTo(target.x, target.y - (target.isFlying ? 30 : 8));
          bolt.strokePath();
          this.tweens.add({
            targets: bolt,
            alpha: 0,
            duration: 180,
            onComplete: () => bolt.destroy(),
          });
          this.audio?.playBrushShoot();
        }
        this.damageEnemy(target, h.atk, { isSingleTarget: true, fromHero: true, impactAngle: ang });
      }
    }

    // Compute Hero dynamic breathing idle + walking bounce + 3-phase elastic attack lunge/recoil
    const baseSX = 96 / Math.max(1, h.sprite.frame.width);
    const baseSY = 96 / Math.max(1, h.sprite.frame.height);
    const breathSin = Math.sin(this.ambientTime * 3.1);
    let offsetX = 0;
    let offsetY = breathSin * 2.8;
    let rot = Math.sin(this.ambientTime * 1.7) * 0.028;
    let multX = 1 - breathSin * 0.024;
    let multY = 1 + breathSin * 0.03;

    if (isMoving) {
      const hop = Math.abs(Math.sin(h.moveBobPhase));
      offsetY = -hop * 9.5;
      rot = Math.sin(h.moveBobPhase) * 0.1;
      const squash = (hop - 0.45) * 0.18;
      multX = 1 - squash * 0.65;
      multY = 1 + squash;
    }

    if (h.attackAnimTimer > 0 && h.attackAnimDuration > 0) {
      const p = 1 - h.attackAnimTimer / h.attackAnimDuration; // 0 -> 1
      const cosA = Math.cos(h.attackAimAngle);
      const sinA = Math.sin(h.attackAimAngle);
      const dirSign = cosA >= 0 ? 1 : -1;
      const isMelee = h.id === 'libai';
      if (p < 0.22) {
        // Wind-up: pull back & coil
        const w = p / 0.22;
        offsetX -= cosA * (isMelee ? 8.5 : 6.0) * w;
        offsetY -= sinA * (isMelee ? 4.5 : 3.2) * w - 1.8 * w;
        rot -= dirSign * (isMelee ? 0.2 : 0.15) * w;
        multX *= 1 - 0.08 * w;
        multY *= 1 - 0.06 * w;
      } else if (p < 0.56) {
        // Elastic forward lunge & strike
        const s = Math.sin(((p - 0.22) / 0.34) * Math.PI);
        const lungeDist = isMelee ? 20 : 12;
        offsetX += cosA * lungeDist * s;
        offsetY += sinA * (lungeDist * 0.62) * s - (isMelee ? 5.0 * s : 3.2 * s);
        rot += dirSign * (isMelee ? 0.28 : 0.18) * s;
        multX *= 1 + 0.17 * s;
        multY *= 1 + 0.13 * s;
      } else {
        // Elastic recoil settle
        const tRec = (p - 0.56) / 0.44;
        const bounce = Math.sin(tRec * Math.PI) * (1 - tRec * 0.45);
        offsetX -= cosA * (isMelee ? 4.8 : 3.6) * bounce;
        offsetY -= sinA * 2.0 * bounce;
        rot -= dirSign * 0.08 * bounce;
        multX *= 1 - 0.05 * bounce;
        multY *= 1 + 0.04 * bounce;
      }
    }

    h.sprite.setFlipX(h.facingLeft);
    h.sprite.setPosition(h.x + offsetX, h.y - 20 + offsetY);
    h.sprite.setScale(baseSX * multX, baseSY * multY);
    h.sprite.setRotation(rot);
    h.sprite.setDepth(23 + Math.floor(h.y / 60));
    h.label.setPosition(h.x + offsetX * 0.4, h.y - 60 + offsetY);
    h.hitZone.setPosition(h.x, h.y - 14);

    // Crisp rotating ink-wash & golden halo behind illustrated Hero (no clashing procedural ribbons)
    const hg = h.animGfx;
    hg.clear();
    hg.setDepth(22 + Math.floor(h.y / 60));
    const t = this.ambientTime;
    const hx = h.x + offsetX;
    const hy = h.y - 20 + offsetY;
    const heroHaloR = 35 + Math.sin(t * 2.6) * 2.2;
    hg.lineStyle(3.6, COLORS.INK_DEEP, 0.15);
    hg.beginPath();
    hg.arc(hx, hy - 2, heroHaloR + 3, -t * 0.5, -t * 0.5 + Math.PI * 1.3, false);
    hg.strokePath();
    hg.lineStyle(2.0, cfg.accentColor, 0.38);
    hg.beginPath();
    hg.arc(hx, hy - 2, heroHaloR, t * 0.85, t * 0.85 + Math.PI * 0.86, false);
    hg.strokePath();
    hg.beginPath();
    hg.arc(hx, hy - 2, heroHaloR, t * 0.85 + Math.PI, t * 0.85 + Math.PI * 1.86, false);
    hg.strokePath();
    hg.lineStyle(1.4, COLORS.GOLD_SEAL, 0.52);
    hg.beginPath();
    hg.arc(hx, hy - 2, heroHaloR - 4.5, -t * 0.95, -t * 0.95 + Math.PI * 0.75, false);
    hg.strokePath();
    hg.beginPath();
    hg.arc(hx, hy - 2, heroHaloR - 4.5, -t * 0.95 + Math.PI, -t * 0.95 + Math.PI * 1.75, false);
    hg.strokePath();

    const ag = h.auraGfx;
    ag.clear();
    // Nine-Heavens Xuan Nv passive tower damage aura ring
    if (h.id === 'xuannv') {
      const auraR = 215;
      ag.fillStyle(COLORS.GOLD_SEAL, 0.055);
      ag.fillCircle(h.x, h.y, auraR);
      ag.lineStyle(1.6, COLORS.GOLD_SEAL, 0.36 + Math.sin(this.ambientTime * 3) * 0.1);
      ag.strokeCircle(h.x, h.y, auraR);
    }
    ag.fillStyle(COLORS.INK_DEEP, 0.18);
    ag.fillEllipse(h.x, h.y + 14, 54, 20);
    ag.lineStyle(2.2, this.heroMoveMode ? COLORS.VERMILION : cfg.accentColor, 0.85);
    ag.strokeEllipse(h.x, h.y + 14, 58, 22);

    const hb = h.hpBar;
    hb.clear();
    const barW = 48;
    const bx = h.x - barW / 2;
    const by = h.y - 50 + offsetY;
    const hpRatio = Phaser.Math.Clamp(h.hp / h.maxHp, 0, 1);
    hb.fillStyle(0xf5efe2, 0.94);
    hb.fillRect(bx - 1, by - 1, barW + 2, 7);
    hb.fillStyle(COLORS.INK_DEEP, 0.25);
    hb.fillRect(bx, by, barW, 5);
    hb.fillStyle(0x3f8f6b, 0.96);
    hb.fillRect(bx, by, barW * hpRatio, 5);
    hb.lineStyle(1, COLORS.INK_DEEP, 0.65);
    hb.strokeRect(bx - 1, by - 1, barW + 2, 7);

    // Sync HUD periodically for smooth HP/XP/skill CD bars
    this.heroHudEmitAccum += dt;
    if (this.heroHudEmitAccum >= 0.2) {
      this.heroHudEmitAccum = 0;
      this.emitHud();
    }
  }

  private tryCastHeroSkill(h: HeroEntity, cfg: (typeof HERO_CONFIGS)[HeroId]): boolean {
    if (h.id === 'libai') {
      // 青莲剑歌: teleport chain slash up to 5 enemies within 225px
      const targets = this.enemies
        .filter((e) => e.alive && !e.stealthed && Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= 225)
        .slice(0, 5);
      if (targets.length === 0) return false;

      const slashDmg = Math.round(h.atk * 1.85);
      const gfx = this.add.graphics();
      gfx.setDepth(29);
      gfx.lineStyle(3.2, 0x4f9e92, 0.9);
      let prevX = h.x;
      let prevY = h.y - 12;

      for (const tgt of targets) {
        const ty = tgt.y - (tgt.isFlying ? 28 : 8);
        gfx.beginPath();
        gfx.moveTo(prevX, prevY);
        gfx.lineTo(tgt.x, ty);
        gfx.strokePath();

        // Ink afterimage ghost
        const ghost = this.add.image(tgt.x, ty - 8, cfg.textureKey);
        ghost.setDisplaySize(66, 66);
        ghost.setAlpha(0.5);
        ghost.setTint(0x66c4b5);
        ghost.setDepth(27);
        this.tweens.add({
          targets: ghost,
          alpha: 0,
          scale: ghost.scaleX * 0.8,
          duration: 360,
          onComplete: () => ghost.destroy(),
        });

        this.vfx.spawnSwordSlash(tgt.x, ty, Math.atan2(ty - prevY, tgt.x - prevX));
        this.damageEnemy(tgt, slashDmg, { ignoreArmor: true, fromHero: true });
        prevX = tgt.x;
        prevY = ty;
      }

      this.tweens.add({
        targets: gfx,
        alpha: 0,
        duration: 420,
        onComplete: () => gfx.destroy(),
      });
      this.audio?.playSwordSlash();
      this.vfx.spawnFloatingText(h.x, h.y - 54, '青莲剑歌！', '#3B6E68', 15);
      return true;
    }

    if (h.id === 'maliang') {
      // 神笔画灵: draw Ink Stone Wall on road + summon Ink Tiger
      const hasNearby = this.enemies.some(
        (e) => e.alive && Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= 280
      );
      if (!hasNearby) return false;

      const nearest = this.findNearestPathPoint(h.x, h.y);
      const wallHp = Math.round((240 + h.level * 48) * this.getSummonStatMult());
      this.spawnInkWall(nearest.x, nearest.y, nearest.angle, wallHp, 6.5);

      const tigerHp = Math.round((210 + h.level * 36) * this.getSummonStatMult());
      const tigerDmg = Math.round((30 + h.level * 7) * this.getSummonStatMult());
      this.spawnAllyUnit({
        kind: 'tiger',
        x: nearest.x + Math.cos(nearest.angle) * 24,
        y: nearest.y + Math.sin(nearest.angle) * 24,
        hp: tigerHp,
        damage: tigerDmg,
        duration: 11.5,
        permanent: false,
        patrolRadius: 115,
      });

      this.vfx.spawnSwordsmanSummon(nearest.x, nearest.y);
      this.audio?.playSkillSummon();
      this.vfx.spawnFloatingText(h.x, h.y - 54, '神笔画灵 · 墨墙唤虎！', '#B68B4C', 15);
      return true;
    }

    if (h.id === 'xuannv') {
      // 定身天书: AoE stun + reveal + true damage within 175px
      const radius = 175;
      const targets = this.enemies.filter(
        (e) => e.alive && Phaser.Math.Distance.Between(h.x, h.y, e.x, e.y) <= radius
      );
      if (targets.length === 0) return false;

      const stunDur = (2.2 + h.level * 0.15) * this.metaBonuses.ccDurationMult;
      const dmg = Math.round(h.atk * 1.6);

      const ring = this.add.graphics();
      ring.setDepth(27);
      ring.fillStyle(COLORS.GOLD_SEAL, 0.16);
      ring.fillCircle(h.x, h.y, radius);
      ring.lineStyle(3, COLORS.VERMILION, 0.9);
      ring.strokeCircle(h.x, h.y, radius);
      ring.lineStyle(2, COLORS.GOLD_SEAL, 0.85);
      ring.strokeCircle(h.x, h.y, radius * 0.62);
      this.tweens.add({
        targets: ring,
        alpha: 0,
        duration: 650,
        onComplete: () => ring.destroy(),
      });

      for (const e of targets) {
        if (e.type === 'jiuwei') this.revealJiuwei(e);
        const eCfg = ENEMY_CONFIGS[e.type];
        e.stunTimer = Math.max(e.stunTimer, stunDur * (1 - eCfg.stunResist));
        this.damageEnemy(e, dmg, { trueDamage: true, fromHero: true });
      }
      this.audio?.playSealStamp();
      this.vfx.spawnFloatingText(h.x, h.y - 54, '定身天书！', '#C83C2B', 15);
      return true;
    }

    return false;
  }

  private spawnInkWall(x: number, y: number, angle: number, hp: number, duration: number): void {
    const gfx = this.add.graphics();
    gfx.setDepth(19);
    const hpBar = this.add.graphics();
    hpBar.setDepth(33);
    this.inkWalls.push({
      id: this.nextEntityId++,
      x,
      y,
      angle,
      hp,
      maxHp: hp,
      remaining: duration,
      maxDuration: duration,
      blockedEnemyIds: [],
      alive: true,
      gfx,
      hpBar,
    });
  }

  private updateInkWalls(dt: number): void {
    for (let i = this.inkWalls.length - 1; i >= 0; i--) {
      const w = this.inkWalls[i];
      w.remaining -= dt;
      if (!w.alive || w.remaining <= 0 || w.hp <= 0) {
        for (const eid of w.blockedEnemyIds) {
          const e = this.enemies.find((en) => en.id === eid);
          if (e && e.blockedById === w.id) e.blockedById = null;
        }
        w.gfx.destroy();
        w.hpBar.destroy();
        this.vfx.spawnInkBloom(w.x, w.y, 0.7);
        this.inkWalls.splice(i, 1);
        continue;
      }

      // Prune & block up to 4 ground enemies touching the ink wall
      w.blockedEnemyIds = w.blockedEnemyIds.filter((eid) => {
        const e = this.enemies.find((en) => en.id === eid && en.alive);
        if (!e || e.isFlying || e.stealthed || Phaser.Math.Distance.Between(w.x, w.y, e.x, e.y) > 64) {
          if (e && e.blockedById === w.id) e.blockedById = null;
          return false;
        }
        return true;
      });
      if (w.blockedEnemyIds.length < 4) {
        for (const e of this.enemies) {
          if (w.blockedEnemyIds.length >= 4) break;
          if (!e.alive || e.isFlying || e.stealthed || e.blockedById !== null) continue;
          if (Phaser.Math.Distance.Between(w.x, w.y, e.x, e.y) <= 52) {
            e.blockedById = w.id;
            w.blockedEnemyIds.push(e.id);
          }
        }
      }

      // Render ink stone wall across the road perpendicular to road angle
      const g = w.gfx;
      g.clear();
      const nx = -Math.sin(w.angle);
      const ny = Math.cos(w.angle);
      const halfL = 24;
      const fade = Math.min(1, w.remaining / 0.8);
      g.lineStyle(14, COLORS.INK_DEEP, 0.88 * fade);
      g.beginPath();
      g.moveTo(w.x - nx * halfL, w.y - ny * halfL);
      g.lineTo(w.x + nx * halfL, w.y + ny * halfL);
      g.strokePath();
      g.lineStyle(7, 0x5c554a, 0.9 * fade);
      g.beginPath();
      g.moveTo(w.x - nx * (halfL - 3), w.y - ny * (halfL - 3));
      g.lineTo(w.x + nx * (halfL - 3), w.y + ny * (halfL - 3));
      g.strokePath();
      g.lineStyle(2, COLORS.GOLD_SEAL, 0.75 * fade);
      g.strokeCircle(w.x, w.y, 8);

      const hb = w.hpBar;
      hb.clear();
      const bw = 38;
      const bx = w.x - bw / 2;
      const by = w.y - 26;
      const ratio = Phaser.Math.Clamp(w.hp / w.maxHp, 0, 1);
      hb.fillStyle(0xf5efe2, 0.9);
      hb.fillRect(bx - 1, by - 1, bw + 2, 5);
      hb.fillStyle(COLORS.GOLD_SEAL, 0.95);
      hb.fillRect(bx, by, bw * ratio, 3);
    }
  }

  private getSummonStatMult(): number {
    const ironMult = this.hasScroll('iron_wall_summons') ? 1.6 : 1;
    return this.metaBonuses.summonStatMult * ironMult;
  }

  // --- Roguelike Encounter Scroll (奇遇画卷) ---

  public triggerScrollOffer(waveNum?: number): boolean {
    if (this.screen !== 'playing' && this.screen !== 'paused') return false;
    this.pendingScrollOffer = {
      waveCleared: waveNum ?? Math.max(3, this.currentWave),
      choices: drawScrollChoices(this.activeScrolls, 3),
    };
    this.screen = 'paused';
    this.closeMenu();
    this.activateSkill(null);
    this.toggleHeroMoveMode(false);
    this.onSpawnPreview?.(null);
    this.emitHud();
    return true;
  }

  public chooseScroll(scrollId: ScrollId): boolean {
    if (!this.pendingScrollOffer) return false;
    const picked = this.pendingScrollOffer.choices.find((c) => c.id === scrollId);
    if (!picked) return false;

    this.activeScrolls.push(scrollId);
    this.pendingScrollOffer = null;
    this.screen = 'playing';

    // Apply immediate effects
    if (scrollId === 'tiangong_upgrade') {
      const upgradable = this.towers.filter((t) => t.level < 4);
      if (upgradable.length > 0) {
        const chosen = upgradable[Math.floor(Math.random() * upgradable.length)];
        if (chosen.level < 3) {
          chosen.level += 1;
          this.refreshTowerVisual(chosen);
          if (chosen.type === 'altar') this.maintainBarracksSoldiers(chosen, true);
          this.vfx.spawnUpgradePillar(chosen.x, chosen.y, `天工免费升阶 · ${LEVEL_NAMES[chosen.level - 1]}`);
        } else {
          const branches = TOWER_CONFIGS[chosen.type].branches;
          const bId = branches[Math.floor(Math.random() * branches.length)];
          const bCfg = TOWER_BRANCH_CONFIGS[bId];
          chosen.level = 4;
          chosen.branchId = bId;
          chosen.skillLevels = [0, 0];
          chosen.skillTimer = 1.2;
          if (chosen.type === 'altar') {
            this.removeTowerOwnedAllies(chosen.id);
            if (bId === 'altar_wukong') this.maintainBarracksSoldiers(chosen, true);
          }
          this.refreshTowerVisual(chosen);
          this.vfx.spawnDeityDescent(
            chosen.x,
            chosen.y,
            bCfg.accentColor,
            bCfg.name,
            bCfg.deityTitle,
            '天工化灵！'
          );
          this.recordCompendiumDeity(bId);
          this.refreshDeityBonds(true);
        }
      } else {
        this.ink += 150;
        this.vfx.spawnFloatingText(this.levelCfg.worldWidth / 2, 175, '天工开物 · 赠 150 墨韵', '#B68B4C', 17);
      }
    } else if (scrollId === 'swift_edict') {
      this.skillCooldowns.summon = 0;
      this.skillCooldowns.thunder = 0;
    } else if (scrollId === 'wenxin_eternal') {
      this.maxLives += 5;
      this.lives = Math.min(this.maxLives, this.lives + 5);
    } else if (scrollId === 'hero_enlightenment') {
      if (this.hero) {
        if (this.hero.level < HERO_MAX_LEVEL) {
          this.hero.level += 1;
        }
        const st = getHeroStatsForLevel(this.hero.id, this.hero.level, this.getHeroAtkBonusMult());
        this.hero.maxHp = st.maxHp;
        this.hero.hp = Math.min(this.hero.maxHp, this.hero.hp + Math.round(st.maxHp * 0.4));
        this.hero.atk = st.atk;
        this.hero.label.setText(`${HERO_CONFIGS[this.hero.id].name} Lv.${this.hero.level}`);
        this.vfx.spawnUpgradePillar(this.hero.x, this.hero.y, '主将顿悟！');
      }
    } else if (scrollId === 'iron_wall_summons') {
      for (const s of this.swordsmen) {
        if (!s.alive) continue;
        s.maxHp = Math.round(s.maxHp * 1.6);
        s.hp = Math.round(s.hp * 1.6);
        s.damage = Math.round(s.damage * 1.6);
      }
    }

    this.audio?.playBuild(true);
    this.vfx.spawnFloatingText(
      this.levelCfg.worldWidth / 2,
      142,
      `奇遇铭刻 · 【${picked.name}】生效！`,
      picked.accentHex,
      18
    );
    this.emitHud();
    return true;
  }

  private async hydrateProgress(): Promise<void> {
    if (this.progressLoaded) return;
    this.progressLoaded = true;
    try {
      const localSave = loadMetaProgressFromLocalStorage();
      const platformRaw = await loadState<MetaProgressSave | null>(META_STORAGE_KEY, null);
      if (platformRaw) {
        const platSave = sanitizeMetaSave(platformRaw);
        const merged = sanitizeMetaSave(localSave);
        for (let id = 1; id <= TOTAL_CAMPAIGN_LEVELS; id++) {
          const s = Math.max(merged.levelStars[id] ?? 0, platSave.levelStars[id] ?? 0);
          if (s > 0) merged.levelStars[id] = s;
        }
        merged.clearedLevels = Array.from(
          new Set([...merged.clearedLevels, ...platSave.clearedLevels])
        ).sort((a, b) => a - b);
        merged.firstClearedChapters = Array.from(
          new Set([...(merged.firstClearedChapters ?? []), ...(platSave.firstClearedChapters ?? [])])
        ).sort((a, b) => a - b);
        merged.ancientCoins = Math.max(merged.ancientCoins, platSave.ancientCoins);
        merged.unlockedHeroes = Array.from(
          new Set<HeroId>(['libai', ...merged.unlockedHeroes, ...platSave.unlockedHeroes])
        );
        merged.endlessBestWave = Math.max(merged.endlessBestWave, platSave.endlessBestWave);
        merged.encounteredBeasts = Array.from(
          new Set<EnemyType>([...merged.encounteredBeasts, ...platSave.encounteredBeasts])
        );
        merged.unlockedDeities = Array.from(
          new Set<TowerBranchId>([...merged.unlockedDeities, ...platSave.unlockedDeities])
        );
        const mergedCompCount = merged.encounteredBeasts.length + merged.unlockedDeities.length;
        merged.compendiumRewardedPoints = Math.max(
          merged.compendiumRewardedPoints,
          platSave.compendiumRewardedPoints,
          Math.floor(mergedCompCount / COMPENDIUM_MILESTONE_STEP)
        );
        this.metaSave = merged;
      } else {
        this.metaSave = localSave;
      }
      this.metaBonuses = computeMetaBonuses(this.metaSave);
      this.unlockedLevels = this.computeUnlockedLevels();
      if (this.screen === 'title' || (this.currentWave === 0 && this.towers.length === 0)) {
        this.maxLives = MAX_LIVES + this.metaBonuses.bonusMaxLives;
        this.lives = this.maxLives;
        this.ink = this.levelCfg.startingInk + this.metaBonuses.bonusStartingInk;
        if (this.hero && this.hero.id !== this.metaSave.selectedHero && this.isHeroUnlocked(this.metaSave.selectedHero)) {
          this.applyHeroIdentity(this.metaSave.selectedHero);
        }
      }
      this.emitHud();
    } catch {
      this.metaSave = loadMetaProgressFromLocalStorage();
      this.metaBonuses = computeMetaBonuses(this.metaSave);
      this.unlockedLevels = this.computeUnlockedLevels();
    }
  }

  private persistProgress(): void {
    saveMetaProgressToLocalStorage(this.metaSave);
    void saveState<MetaProgressSave>(META_STORAGE_KEY, this.metaSave);
  }

  public upgradeTalent(talentId: TalentId): boolean {
    if (!canUpgradeTalentNode(this.metaSave, talentId, this.unlockAllMode)) return false;

    this.metaSave.talents[talentId] = (this.metaSave.talents[talentId] ?? 0) + 1;
    this.metaBonuses = computeMetaBonuses(this.metaSave);
    this.persistProgress();
    if (this.screen === 'title' || (this.currentWave === 0 && this.towers.length === 0)) {
      this.ink = this.levelCfg.startingInk + this.metaBonuses.bonusStartingInk;
    }
    this.audio?.playBuild(true);
    this.emitHud();
    return true;
  }

  public resetTalents(): void {
    let anySpent = false;
    for (const tid of TALENT_ORDER) {
      if ((this.metaSave.talents[tid] ?? 0) > 0) {
        this.metaSave.talents[tid] = 0;
        anySpent = true;
      }
    }
    if (!anySpent) return;
    this.metaBonuses = computeMetaBonuses(this.metaSave);
    this.persistProgress();
    if (this.screen === 'title' || (this.currentWave === 0 && this.towers.length === 0)) {
      this.ink = this.levelCfg.startingInk + this.metaBonuses.bonusStartingInk;
    }
    this.audio?.playClick();
    this.emitHud();
  }

  public upgradeSatchel(satchelId: SatchelId): boolean {
    const cfg = SATCHEL_CONFIGS[satchelId];
    const curLv = this.metaSave.satchel[satchelId] ?? 0;
    if (curLv >= cfg.maxLevel) return false;
    const cost = cfg.costs[curLv];
    if (this.metaSave.ancientCoins < cost) return false;

    this.metaSave.ancientCoins -= cost;
    this.metaSave.satchel[satchelId] = curLv + 1;
    this.metaBonuses = computeMetaBonuses(this.metaSave);
    this.persistProgress();
    if (this.screen === 'title' || (this.currentWave === 0 && this.towers.length === 0)) {
      this.maxLives = MAX_LIVES + this.metaBonuses.bonusMaxLives;
      this.lives = this.maxLives;
      this.ink = this.levelCfg.startingInk + this.metaBonuses.bonusStartingInk;
    }
    this.audio?.playBuild(true);
    this.emitHud();
    return true;
  }

  public create(): void {
    this.levelCfg = getLevelConfig(this.currentLevelId);
    this.metaBonuses = computeMetaBonuses(this.metaSave);
    this.endlessWaveCache.clear();
    this.lastEndlessBoss = null;
    this.endlessInitialBestWave = this.metaSave.endlessBestWave ?? 0;

    // Register all 14 Chinese mythological deity ink-wash portraits & 3 movable hero sprites
    ensureDeityTextures(this);
    ensureHeroTextures(this);

    // Reset all per-run state safely for singleton Scene reuse
    this.screen = this.pendingStartPlaying ? 'playing' : 'title';
    this.pendingStartPlaying = false;
    this.lastVictoryReward = null;
    this.maxLives = MAX_LIVES + this.metaBonuses.bonusMaxLives;
    this.ink = this.levelCfg.startingInk + this.metaBonuses.bonusStartingInk;
    this.lives = this.maxLives;
    this.pavilionShield = 0;
    this.oracleThunderCooldown = 0;
    this.currentWave = 0;
    this.waveActive = false;
    this.speedMultiplier = 1;
    this.score = 0;
    this.defeatedCount = 0;
    this.waveElapsed = 0;
    this.spawnQueue = [];
    this.nextWaveCountdown = 0;
    this.waveHudEmitAccum = 0;
    this.bossHudEmitAccum = 0;
    this.seenBeastTypes.clear();
    this.nightPhaseRemaining = 0;
    this.hitStopTimer = 0;
    this.activeSkill = null;
    this.skillCooldowns = { summon: 0, thunder: 0 };
    this.skillHudEmitAccum = 0;
    this.pointerWorldX = 640;
    this.pointerWorldY = 360;
    this.activeBondIds.clear();
    this.heroMoveMode = false;
    this.heroHudEmitAccum = 0;
    this.inkWalls = [];
    this.activeScrolls = [];
    this.pendingScrollOffer = null;
    this.towers = [];
    this.enemies = [];
    this.swordsmen = [];
    this.projectiles = [];
    this.burnZones = [];
    this.poisonTrails = [];
    this.lanterns = [];
    this.matchStats.clear();
    this.spotGraphics.clear();
    this.spotZones.clear();
    this.spawnMarkers = [];
    this.hoveredSpawnPathIndex = null;
    this.onSpawnPreview?.(null);
    this.pavilionSprites = [];
    this.pavilionAuras = [];
    this.pavilionLabels = [];
    this.selectedSpotId = null;
    this.hoveredSpotId = null;
    this.rallyTowerId = null;
    this.radialMenuContainer = null;
    this.motes = [];
    this.mistLayers = [];
    this.pineLeaves = [];
    this.audio?.setIntenseMode(false);

    this.roads = this.levelCfg.paths.map((pts) => new InkRoadPath(pts));
    this.vfx = new InkVfx(this);

    this.cameras.main.setBackgroundColor('#F3ECE0');
    this.input.mouse?.disableContextMenu();

    // 1. Xuan paper background scroll
    const { worldWidth, worldHeight } = this.levelCfg;
    const bg = this.add.image(worldWidth / 2, worldHeight / 2, 'bg_scroll');
    bg.setDisplaySize(worldWidth, worldHeight);
    bg.setDepth(0);

    // 1a. Cached Xuan paper fiber texture + antique hanging-scroll corner vignette
    this.createScrollPaperOverlay();

    // 1b. Level-specific ink-wash landscape accents
    this.drawLevelScenery();

    // 2. Winding ink-wash mountain paths
    this.drawInkRoads();

    // 2b. Spawn-point next-wave vermilion beast-seal preview markers
    this.createSpawnMarkers();

    // 3. Pavilion 「文心亭」 at path convergence
    this.createPavilion();

    // 3b. Movable Ink-Wash Hero (水墨主将)
    this.createHero();

    // 4. Buildable ink-circle spots & Chapter 4 interactive mist lanterns
    this.createBuildSpots();
    this.createLanterns();

    // 5. Range circle & skill targeting preview overlays
    this.rangeCircleGfx = this.add.graphics();
    this.rangeCircleGfx.setDepth(14);

    this.skillPreviewGfx = this.add.graphics();
    this.skillPreviewGfx.setDepth(37);

    // 5b. Zhulong 「瞑目入夜」 eclipse twilight overlay
    this.nightOverlay = this.add.rectangle(
      worldWidth / 2,
      worldHeight / 2,
      worldWidth + 240,
      worldHeight + 240,
      0x101422,
      0
    );
    this.nightOverlay.setDepth(38);

    // 6. Subtle floating Xuan mist/ink motes
    this.createAmbientMotes();

    // 7. Pointer interactions (skill targeting, hero move mode, rally point, right-click cancel, menu dismiss)
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorldX = pointer.worldX;
      this.pointerWorldY = pointer.worldY;
      if (this.activeSkill || this.heroMoveMode || this.rallyTowerId !== null) {
        this.drawSkillPreview();
      }
    });

    this.input.on(
      'pointerdown',
      (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
        this.audio?.unlockAndStartBgm();
        this.pointerWorldX = pointer.worldX;
        this.pointerWorldY = pointer.worldY;

        // Right-click cancels rally mode, skill targeting, hero move mode, or closes menu
        if (pointer.rightButtonDown()) {
          if (this.rallyTowerId !== null) {
            this.cancelRallyMode();
          } else if (this.heroMoveMode) {
            this.toggleHeroMoveMode(false);
          } else if (this.activeSkill) {
            this.activateSkill(null);
          } else if (this.selectedSpotId !== null) {
            this.closeMenu();
          }
          return;
        }

        // If in rally-point setting mode, place vermilion command flag on path within range
        if (this.rallyTowerId !== null && this.isTacticalInteractive()) {
          const tower = this.towers.find((t) => t.id === this.rallyTowerId);
          if (tower) {
            this.setTowerRallyPoint(tower.spotId, pointer.worldX, pointer.worldY);
          } else {
            this.cancelRallyMode();
          }
          return;
        }

        // If in hero move-target mode, command hero to move to path point (works in tactical pause too!)
        if (this.heroMoveMode && this.isTacticalInteractive()) {
          this.moveHero(pointer.worldX, pointer.worldY);
          return;
        }

        // If in active skill targeting mode, cast skill at pointer world coords
        if (this.activeSkill && this.screen === 'playing') {
          this.castSkill(this.activeSkill, pointer.worldX, pointer.worldY);
          return;
        }

        if (currentlyOver.length === 0 && this.selectedSpotId !== null) {
          this.closeMenu();
        }
      }
    );

    // Keyboard shortcuts: Space = 战术暂停, 1 = 点墨成兵, 2 = 泼墨天降, H = 主将移动, Escape = cancel
    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        if (this.screen === 'playing' || this.screen === 'paused') {
          const tag = (e.target as HTMLElement | null)?.tagName;
          if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
            e.preventDefault();
            this.togglePause();
          }
        }
        return;
      }
      if (!this.isTacticalInteractive()) return;
      if (e.key === '1' && this.screen === 'playing') {
        this.activateSkill(this.activeSkill === 'summon' ? null : 'summon');
      } else if (e.key === '2' && this.screen === 'playing') {
        this.activateSkill(this.activeSkill === 'thunder' ? null : 'thunder');
      } else if (e.key === 'h' || e.key === 'H') {
        this.toggleHeroMoveMode();
      } else if (e.key === 'Escape') {
        if (this.rallyTowerId !== null) this.cancelRallyMode();
        else if (this.heroMoveMode) this.toggleHeroMoveMode(false);
        else if (this.activeSkill) this.activateSkill(null);
        else if (this.selectedSpotId !== null) this.closeMenu();
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    // 8. Responsive camera framing
    this.applyCameraLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyCameraLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      if (this.keydownHandler) {
        window.removeEventListener('keydown', this.keydownHandler);
        this.keydownHandler = undefined;
      }
    });

    this.emitHud();
    void this.hydrateProgress();
  }

  private applyCameraLayout(viewW: number, viewH: number): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const { worldWidth, worldHeight } = this.levelCfg;
    const zoom = Math.min(viewW / worldWidth, viewH / worldHeight);
    cam.setZoom(Math.max(0.22, zoom));
    cam.centerOn(worldWidth / 2, worldHeight / 2);
  }

  private createScrollPaperOverlay(): void {
    const { worldWidth: w, worldHeight: h } = this.levelCfg;

    // 1. Cached offscreen Xuan paper fiber & mulberry grain layer (computed once per map size)
    const grainKey = `scroll_xuan_grain_${w}x${h}`;
    if (!this.textures.exists(grainKey)) {
      const tex = this.textures.createCanvas(grainKey, w, h);
      if (tex) {
        const ctx = tex.getContext();
        // Deterministic pseudo-random generator so texture is consistent across restarts
        let seed = 1337 + w * 7 + h * 13;
        const rand = () => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        };

        // Faint horizontal laid-paper screen lines (竹帘纸纹)
        ctx.strokeStyle = 'rgba(138, 120, 92, 0.032)';
        ctx.lineWidth = 1;
        for (let y = 4; y < h; y += 7) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }

        // Delicate curved Xuan mulberry paper fibers (宣纸长纤维)
        ctx.lineCap = 'round';
        const fiberCount = Math.min(480, Math.floor((w * h) / 2200));
        for (let i = 0; i < fiberCount; i++) {
          const fx = rand() * w;
          const fy = rand() * h;
          const len = 10 + rand() * 24;
          const ang = rand() * Math.PI * 2;
          const bend = (rand() - 0.5) * 8;
          const isLight = rand() > 0.45;
          ctx.strokeStyle = isLight
            ? `rgba(255, 250, 238, ${(0.07 + rand() * 0.09).toFixed(3)})`
            : `rgba(116, 98, 74, ${(0.035 + rand() * 0.055).toFixed(3)})`;
          ctx.lineWidth = 0.6 + rand() * 0.85;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.quadraticCurveTo(
            fx + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend,
            fy + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend,
            fx + Math.cos(ang) * len,
            fy + Math.sin(ang) * len
          );
          ctx.stroke();
        }

        // Subtle organic paper pulp flecks (宣纸斑点)
        const fleckCount = Math.min(340, Math.floor((w * h) / 3000));
        for (let i = 0; i < fleckCount; i++) {
          const px = rand() * w;
          const py = rand() * h;
          const r = 0.6 + rand() * 1.4;
          ctx.fillStyle = `rgba(98, 82, 62, ${(0.03 + rand() * 0.05).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }

        tex.refresh();
      }
    }
    const grainImg = this.add.image(w / 2, h / 2, grainKey);
    grainImg.setDepth(1.5);

    // 2. Cached antique hanging-scroll corner vignette & delicate silk mounting hairline
    const vigKey = `scroll_antique_vignette_${w}x${h}`;
    if (!this.textures.exists(vigKey)) {
      const tex = this.textures.createCanvas(vigKey, w, h);
      if (tex) {
        const ctx = tex.getContext();
        const cx = w / 2;
        const cy = h / 2;
        const maxR = Math.hypot(cx, cy);
        const vig = ctx.createRadialGradient(cx, cy, maxR * 0.52, cx, cy, maxR * 1.03);
        vig.addColorStop(0, 'rgba(68, 54, 38, 0)');
        vig.addColorStop(0.68, 'rgba(68, 54, 38, 0.05)');
        vig.addColorStop(0.88, 'rgba(54, 42, 28, 0.16)');
        vig.addColorStop(1, 'rgba(38, 28, 18, 0.30)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        // Soft antique brocade inner mounting frame hairline
        ctx.strokeStyle = 'rgba(130, 104, 72, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.strokeStyle = 'rgba(182, 139, 76, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(15, 15, w - 30, h - 30);

        tex.refresh();
      }
    }
    const vigImg = this.add.image(w / 2, h / 2, vigKey);
    vigImg.setDepth(37.5);
  }

  private drawLevelScenery(): void {
    const lvl = this.levelCfg;
    if (lvl.id === 1) return; // Level 1 preserves the pristine original scroll look

    const key = `level_scenery_${lvl.id}`;
    if (!this.textures.exists(key)) {
      const canvasTex = this.textures.createCanvas(key, lvl.worldWidth, lvl.worldHeight);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        const w = lvl.worldWidth;
        const h = lvl.worldHeight;

        const drawMistyPeak = (cx: number, baseY: number, peakW: number, peakH: number, alpha: number) => {
          ctx.save();
          const grad = ctx.createLinearGradient(cx, baseY - peakH, cx, baseY);
          grad.addColorStop(0, `rgba(45, 43, 40, ${alpha})`);
          grad.addColorStop(0.6, `rgba(75, 71, 65, ${alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(243, 236, 224, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(cx - peakW * 0.55, baseY);
          ctx.quadraticCurveTo(cx - peakW * 0.18, baseY - peakH * 0.85, cx, baseY - peakH);
          ctx.quadraticCurveTo(cx + peakW * 0.22, baseY - peakH * 0.72, cx + peakW * 0.55, baseY);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        const drawInkRock = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
          ctx.save();
          ctx.translate(cx, cy);
          const grad = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 4, 0, 0, Math.max(rx, ry));
          grad.addColorStop(0, `rgba(48, 45, 41, ${alpha})`);
          grad.addColorStop(0.65, `rgba(72, 68, 62, ${alpha * 0.55})`);
          grad.addColorStop(1, 'rgba(72, 68, 62, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(-rx, ry * 0.35);
          ctx.quadraticCurveTo(-rx * 0.6, -ry, rx * 0.1, -ry * 0.85);
          ctx.quadraticCurveTo(rx * 0.9, -ry * 0.45, rx, ry * 0.3);
          ctx.quadraticCurveTo(0, ry * 0.65, -rx, ry * 0.35);
          ctx.fill();
          ctx.restore();
        };

        const drawBambooSprig = (x: number, y: number, scale: number, flip = 1) => {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(flip * scale, scale);
          ctx.strokeStyle = 'rgba(38, 40, 36, 0.24)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(10, -45, 22, -92);
          ctx.stroke();

          ctx.fillStyle = 'rgba(42, 48, 42, 0.22)';
          const leaves = [
            [8, -28, -0.5, 22],
            [12, -32, 0.4, 24],
            [14, -56, -0.6, 26],
            [17, -60, 0.35, 20],
            [20, -82, -0.45, 24],
            [22, -88, 0.25, 20],
          ];
          for (const [lx, ly, ang, len] of leaves) {
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.ellipse(len * 0.5, 0, len * 0.5, 3.2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        };

        if (lvl.chapterId === 1) {
          // Chapter 1 《初墨溪》: serene ink-stream peaks & waterside bamboo
          drawMistyPeak(w * 0.28, 200, 360, 130, 0.12);
          drawMistyPeak(w * 0.72, 185, 340, 120, 0.11);
          drawBambooSprig(58, 250, 0.9, 1);
          drawBambooSprig(w - 66, 210, 0.85, -1);
          if (lvl.stageIndex === 3) {
            // Subtle poison-marsh mist wash for 1-3 相柳镇溪
            const mist = ctx.createRadialGradient(620, 380, 30, 620, 380, 190);
            mist.addColorStop(0, 'rgba(78, 140, 120, 0.10)');
            mist.addColorStop(1, 'rgba(78, 140, 120, 0)');
            ctx.fillStyle = mist;
            ctx.beginPath();
            ctx.arc(620, 380, 190, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (lvl.chapterId === 2) {
          // Chapter 2 《双涧图》: twin misty ridges + central gorge rock + celadon stream mist
          drawMistyPeak(w * 0.34, 210, 360, 140, 0.14);
          drawMistyPeak(w * 0.68, 195, 340, 130, 0.12);
          drawInkRock(315, 362, 68, 36, 0.22);
          drawInkRock(482, 362, 46, 24, 0.16);
          drawBambooSprig(62, 395, 0.95, 1);
          drawBambooSprig(82, 405, 0.72, 1);
          drawBambooSprig(w - 64, 215, 0.85, -1);
          const mist = ctx.createRadialGradient(740, 360, 20, 740, 360, 145);
          mist.addColorStop(0, 'rgba(123, 168, 159, 0.10)');
          mist.addColorStop(1, 'rgba(123, 168, 159, 0)');
          ctx.fillStyle = mist;
          ctx.beginPath();
          ctx.arc(740, 360, 145, 0, Math.PI * 2);
          ctx.fill();
        } else if (lvl.chapterId === 3) {
          // Chapter 3 《三叠山卷》: three-tiered misty peaks + cloud bands + crags
          drawMistyPeak(w * 0.25, 215, 420, 165, 0.15);
          drawMistyPeak(w * 0.54, 185, 460, 175, 0.17);
          drawMistyPeak(w * 0.82, 225, 380, 145, 0.14);
          drawInkRock(275, 255, 48, 22, 0.16);
          drawInkRock(285, 520, 54, 25, 0.18);
          drawInkRock(875, 290, 44, 20, 0.15);
          drawInkRock(885, 495, 48, 22, 0.16);
          drawBambooSprig(58, 285, 0.9, 1);
          drawBambooSprig(66, 525, 0.95, 1);
          drawBambooSprig(w - 75, 210, 0.9, -1);
          drawBambooSprig(w - 80, 660, 0.85, -1);
        } else if (lvl.chapterId === 4) {
          // Chapter 4 《青丘雾林》: misty fox-forest peaks, drifting celadon-violet mist & bamboo groves
          drawMistyPeak(w * 0.28, 195, 400, 150, 0.13);
          drawMistyPeak(w * 0.62, 180, 440, 160, 0.14);
          const mistClouds = [
            [490, 388, 160],
            [700, 388, 185],
            [520, 220, 120],
            [520, 555, 120],
          ];
          for (const [mx, my, mr] of mistClouds) {
            const g = ctx.createRadialGradient(mx, my, 18, mx, my, mr);
            g.addColorStop(0, 'rgba(123, 168, 159, 0.14)');
            g.addColorStop(0.6, 'rgba(145, 138, 162, 0.08)');
            g.addColorStop(1, 'rgba(243, 236, 224, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.fill();
          }
          drawBambooSprig(56, 360, 1.05, 1);
          drawBambooSprig(82, 378, 0.82, 1);
          drawBambooSprig(420, 420, 0.78, 1);
          drawBambooSprig(w - 64, 195, 0.92, -1);
          drawBambooSprig(w - 72, 650, 0.88, -1);
        } else if (lvl.chapterId === 5) {
          // Chapter 5 《不周山阙》: fractured mountain crags + high-ground stone terrace
          drawMistyPeak(w * 0.36, 210, 420, 165, 0.16);
          drawMistyPeak(w * 0.66, 200, 440, 175, 0.17);
          drawInkRock(165, 388, 52, 34, 0.18);
          drawInkRock(910, 388, 42, 24, 0.14);
        } else if (lvl.chapterId === 6) {
          // Chapter 6 《昆仑终卷》: towering Kunlun triple peaks + twin pavilion cloud halos
          drawMistyPeak(w * 0.22, 200, 440, 175, 0.16);
          drawMistyPeak(w * 0.52, 178, 500, 190, 0.18);
          drawMistyPeak(w * 0.82, 205, 420, 165, 0.15);
          drawInkRock(480, 400, 60, 32, 0.16);
          drawInkRock(760, 400, 52, 28, 0.15);
          for (const pPos of lvl.pavilionPositions ?? [lvl.pavilionPos]) {
            const g = ctx.createRadialGradient(pPos.x, pPos.y, 24, pPos.x, pPos.y, 150);
            g.addColorStop(0, 'rgba(182, 139, 76, 0.14)');
            g.addColorStop(0.6, 'rgba(123, 168, 159, 0.08)');
            g.addColorStop(1, 'rgba(243, 236, 224, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(pPos.x, pPos.y, 150, 0, Math.PI * 2);
            ctx.fill();
          }
          drawBambooSprig(60, 300, 0.95, 1);
          drawBambooSprig(60, 560, 0.95, 1);
        }

        // Dynamic high-ground stone pedestals for any high-ground build spots
        const highSpots = lvl.buildSpots.filter((s) => s.isHighGround);
        if (highSpots.length > 0) {
          for (const hs of highSpots) {
            ctx.save();
            ctx.fillStyle = 'rgba(72, 66, 58, 0.12)';
            ctx.strokeStyle = 'rgba(42, 38, 34, 0.28)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(hs.x - 42, hs.y - 34, 84, 68, 12);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(182, 139, 76, 0.36)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(hs.x - 36, hs.y - 28, 72, 56, 8);
            ctx.stroke();
            ctx.restore();
          }
        }

        canvasTex.refresh();
      }
    }

    const sceneryImg = this.add.image(lvl.worldWidth / 2, lvl.worldHeight / 2, key);
    sceneryImg.setDepth(1);
  }

  private drawInkRoads(): void {
    const lvl = this.levelCfg;
    const airOnlySet = new Set(lvl.airOnlyPaths ?? []);
    const key = `ink_road_layer_${lvl.id}`;
    if (!this.textures.exists(key)) {
      const canvasTex = this.textures.createCanvas(key, lvl.worldWidth, lvl.worldHeight);
      if (canvasTex) {
        const ctx = canvasTex.getContext();

        const strokeGroundPaths = (width: number, color: string, blur = 0) => {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = width;
          ctx.strokeStyle = color;
          if (blur > 0) {
            ctx.shadowColor = color;
            ctx.shadowBlur = blur;
          }
          this.roads.forEach((road, idx) => {
            if (airOnlySet.has(idx)) return;
            ctx.beginPath();
            for (let i = 0; i < road.samples.length; i++) {
              const s = road.samples[i];
              if (i === 0) ctx.moveTo(s.x, s.y);
              else ctx.lineTo(s.x, s.y);
            }
            ctx.stroke();
          });
          ctx.restore();
        };

        // Layered ink-wash road fills across all ground paths so merges & crossings blend cleanly
        strokeGroundPaths(70, 'rgba(65, 60, 54, 0.08)', 13);
        strokeGroundPaths(48, 'rgba(56, 51, 46, 0.19)', 6);
        strokeGroundPaths(32, 'rgba(237, 229, 212, 0.80)', 2);
        strokeGroundPaths(22, 'rgba(85, 79, 72, 0.10)', 3);

        // Check if a point lies inside another ground path's road surface
        const isInsideOtherRoad = (px: number, py: number, selfIdx: number): boolean => {
          for (let r = 0; r < this.roads.length; r++) {
            if (r === selfIdx || airOnlySet.has(r)) continue;
            const nearest = this.roads[r].getNearestSample(px, py);
            if (nearest.distance < 21) return true;
          }
          return false;
        };

        // Hand-brushed calligraphic ink border strokes along both sides of each ground path
        ctx.save();
        ctx.lineCap = 'round';
        this.roads.forEach((road, roadIdx) => {
          const samples = road.samples;

          if (airOnlySet.has(roadIdx)) {
            // Aerial-only shortcut corridor (e.g. Level 5 《不周山阙》空中近道)
            ctx.save();
            ctx.strokeStyle = 'rgba(78, 134, 125, 0.16)';
            ctx.lineWidth = 44;
            ctx.beginPath();
            for (let i = 0; i < samples.length; i++) {
              if (i === 0) ctx.moveTo(samples[i].x, samples[i].y);
              else ctx.lineTo(samples[i].x, samples[i].y);
            }
            ctx.stroke();

            // Dashed celadon-ink wind currents
            ctx.strokeStyle = 'rgba(78, 134, 125, 0.52)';
            ctx.lineWidth = 2.4;
            ctx.setLineDash([16, 12]);
            ctx.beginPath();
            for (let i = 0; i < samples.length; i++) {
              if (i === 0) ctx.moveTo(samples[i].x, samples[i].y);
              else ctx.lineTo(samples[i].x, samples[i].y);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // Subtle cloud wind chevrons along the corridor
            ctx.strokeStyle = 'rgba(78, 134, 125, 0.45)';
            ctx.lineWidth = 2;
            for (let d = 140; d < road.totalLength - 120; d += 145) {
              const pt = road.getPointAtDistance(d);
              ctx.save();
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.angle);
              ctx.beginPath();
              ctx.moveTo(-8, -11);
              ctx.lineTo(6, 0);
              ctx.lineTo(-8, 11);
              ctx.stroke();
              ctx.restore();
            }

            // Antique ink watermark label
            const midPt = road.getPointAtDistance(road.totalLength * 0.48);
            ctx.fillStyle = 'rgba(46, 92, 84, 0.58)';
            ctx.font = 'bold 14px "Noto Serif SC", "Songti SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('— 空中近道 · 仅飞兽通行 —', midPt.x, midPt.y - 16);
            ctx.restore();
            return;
          }

          for (const side of [-1, 1]) {
            for (let i = 0; i < samples.length - 2; i += 2) {
              const s0 = samples[i];
              const s1 = samples[i + 2];
              const nx0 = -Math.sin(s0.angle) * side;
              const ny0 = Math.cos(s0.angle) * side;
              const nx1 = -Math.sin(s1.angle) * side;
              const ny1 = Math.cos(s1.angle) * side;

              // Multi-frequency hand-brush wobble (顿笔/提笔起伏)
              const wobble0 =
                Math.sin(i * 0.28 + side * 1.4 + roadIdx) * 2.6 +
                Math.cos(i * 0.67 - side + roadIdx * 2) * 1.25;
              const wobble1 =
                Math.sin((i + 2) * 0.28 + side * 1.4 + roadIdx) * 2.6 +
                Math.cos((i + 2) * 0.67 - side + roadIdx * 2) * 1.25;

              const bx0 = s0.x + nx0 * (22 + wobble0);
              const by0 = s0.y + ny0 * (22 + wobble0);
              const bx1 = s1.x + nx1 * (22 + wobble1);
              const by1 = s1.y + ny1 * (22 + wobble1);

              if (this.roads.length > 1 && (isInsideOtherRoad(bx0, by0, roadIdx) || isInsideOtherRoad(bx1, by1, roadIdx))) {
                continue;
              }

              // Expressive brush pressure variation (1.0px ~ 4.5px)
              const pressWave =
                (Math.sin(i * 0.16 + side * 1.9 + roadIdx) + 1) * 0.55 +
                (Math.cos(i * 0.43 + side * 0.7) + 1) * 0.45;
              const mainWidth = 1.05 + pressWave * 2.15;
              const mainAlpha = 0.24 + pressWave * 0.26;

              // Primary calligraphic brush edge
              ctx.strokeStyle = `rgba(30, 27, 24, ${mainAlpha.toFixed(2)})`;
              ctx.lineWidth = mainWidth;
              ctx.beginPath();
              ctx.moveTo(bx0, by0);
              ctx.lineTo(bx1, by1);
              ctx.stroke();

              // 飞白 (Dry-brush flying-white split bristle streaks along outer/inner rim)
              const hash = Math.abs(Math.sin(i * 12.9898 + side * 78.233 + roadIdx * 37.719) * 43758.5453) % 1;
              if (hash > 0.26) {
                const offOut = 2.1 + (hash - 0.26) * 2.8;
                ctx.strokeStyle = `rgba(36, 33, 29, ${(0.12 + pressWave * 0.16).toFixed(2)})`;
                ctx.lineWidth = 0.75 + hash * 0.75;
                ctx.beginPath();
                ctx.moveTo(bx0 + nx0 * offOut, by0 + ny0 * offOut);
                ctx.lineTo(bx1 + nx1 * (offOut + 0.4), by1 + ny1 * (offOut + 0.4));
                ctx.stroke();
              }
              if (hash < 0.62) {
                const offIn = -(1.8 + hash * 2.4);
                ctx.strokeStyle = `rgba(48, 44, 38, ${(0.1 + pressWave * 0.12).toFixed(2)})`;
                ctx.lineWidth = 0.65 + (0.62 - hash) * 0.9;
                ctx.beginPath();
                ctx.moveTo(bx0 + nx0 * offIn, by0 + ny0 * offIn);
                ctx.lineTo(bx1 + nx1 * offIn, by1 + ny1 * offIn);
                ctx.stroke();
              }

              // Occasional dry-ink fly-speck (枯笔飞墨微点)
              if (hash > 0.86) {
                ctx.fillStyle = 'rgba(34, 31, 27, 0.22)';
                ctx.beginPath();
                ctx.arc(
                  bx0 + nx0 * (4.5 + (hash - 0.86) * 18),
                  by0 + ny0 * (4.5 + (hash - 0.86) * 18),
                  0.8 + (hash - 0.86) * 6,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
            }
          }

          // Subtle ink wash dabs along the path
          ctx.fillStyle = 'rgba(55, 50, 44, 0.12)';
          for (let i = 10; i < samples.length - 10; i += 14) {
            const s = samples[i];
            const nx = -Math.sin(s.angle);
            const ny = Math.cos(s.angle);
            const off = ((i % 3) - 1) * 7;
            ctx.beginPath();
            ctx.ellipse(s.x + nx * off, s.y + ny * off, 6.5, 2.0, s.angle, 0, Math.PI * 2);
            ctx.fill();
          }

          // Start marker arrow on left edge of every path
          const startPt = samples[Math.min(6, samples.length - 1)];
          ctx.save();
          ctx.translate(startPt.x + 14, startPt.y);
          ctx.rotate(startPt.angle);
          ctx.fillStyle = 'rgba(200, 60, 43, 0.62)';
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(-6, -8);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-6, 8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
        ctx.restore();

        canvasTex.refresh();
      }
    }

    const roadImg = this.add.image(lvl.worldWidth / 2, lvl.worldHeight / 2, key);
    roadImg.setDepth(2);
  }

  private createSpawnMarkers(): void {
    this.spawnMarkers = [];
    // Group paths that share the same physical left entrance (e.g. Level 4 & Level 6 branching paths)
    const groups: Array<{ x: number; y: number; pathIndices: number[] }> = [];
    this.roads.forEach((road, pathIndex) => {
      const pt = road.getPointAtDistance(64);
      const x = Math.max(42, pt.x);
      const y = pt.y;
      const existing = groups.find((g) => Math.hypot(g.x - x, g.y - y) < 32);
      if (existing) {
        existing.pathIndices.push(pathIndex);
      } else {
        groups.push({ x, y, pathIndices: [pathIndex] });
      }
    });

    groups.forEach((grp) => {
      const primaryPathIdx = grp.pathIndices[0];
      const { x, y } = grp;

      const gfx = this.add.graphics();
      gfx.setDepth(34);

      const label = this.add.text(x, y + 32, '', {
        fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#C83C2B',
        backgroundColor: 'rgba(247, 241, 229, 0.92)',
        padding: { x: 5, y: 2 },
      });
      label.setOrigin(0.5);
      label.setDepth(35);

      const zone = this.add.zone(x, y, 56, 56).setInteractive({ useHandCursor: true });
      zone.setDepth(36);

      const marker: SpawnPreviewMarker = {
        pathIndex: primaryPathIdx,
        pathIndices: grp.pathIndices,
        x,
        y,
        gfx,
        label,
        zone,
        hovered: false,
      };

      zone.on('pointerover', () => {
        if (this.screen !== 'playing' || !this.canCallNextWaveNow()) return;
        marker.hovered = true;
        this.hoveredSpawnPathIndex = primaryPathIdx;
        this.emitSpawnPreviewForPath(primaryPathIdx);
      });

      zone.on('pointerout', () => {
        marker.hovered = false;
        if (this.hoveredSpawnPathIndex === primaryPathIdx) {
          this.hoveredSpawnPathIndex = null;
          this.onSpawnPreview?.(null);
        }
      });

      zone.on(
        'pointerdown',
        (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
          if (pointer.rightButtonDown()) return;
          if (this.screen !== 'playing' || this.activeSkill) return;
          if (!this.canCallNextWaveNow()) return;
          ev.stopPropagation();
          this.callNextWaveEarly();
        }
      );

      this.spawnMarkers.push(marker);
    });
  }

  private canCallNextWaveNow(): boolean {
    if (this.screen !== 'playing') return false;
    if (!this.isEndlessMode() && this.currentWave >= this.levelCfg.waves.length) return false;
    if (!this.waveActive) return true;
    // Allow early-calling the next wave once all enemies of the current wave have spawned
    return this.spawnQueue.length === 0;
  }

  private getEarlyCallBonusInk(): number {
    if (this.currentWave === 0 || !this.canCallNextWaveNow()) return 0;
    if (this.nextWaveCountdown > 0.1) {
      return Math.max(8, Math.round(this.nextWaveCountdown * 2.4));
    }
    // Calling early while stragglers of current wave are still alive
    return 18;
  }

  private getNextWaveEnemiesForPaths(pathIndices: number[]): SpawnPreviewEnemyItem[] {
    const nextWaveCfg = this.getWaveConfigForNumber(this.currentWave + 1);
    if (!nextWaveCfg) return [];

    const numPaths = this.roads.length;
    const matchSet = new Set(pathIndices);
    let altCounter = 0;
    const counts = new Map<EnemyType, number>();

    for (const grp of nextWaveCfg.groups) {
      for (let i = 0; i < grp.count; i++) {
        let pIdx = 0;
        if (typeof grp.pathIndex === 'number') {
          pIdx = grp.pathIndex % numPaths;
        } else {
          pIdx = altCounter % numPaths;
          altCounter++;
        }
        if (matchSet.has(pIdx)) {
          counts.set(grp.enemyType, (counts.get(grp.enemyType) ?? 0) + 1);
        }
      }
    }

    const items: SpawnPreviewEnemyItem[] = [];
    counts.forEach((count, enemyType) => {
      const cfg = ENEMY_CONFIGS[enemyType];
      items.push({
        enemyType,
        name: cfg.name,
        tag: cfg.tag,
        weaknessTip: cfg.weaknessTip,
        count,
        isBoss: cfg.isBoss,
        isElite: cfg.isElite,
        isFlying: cfg.isFlying,
      });
    });

    items.sort((a, b) => {
      const rankA = a.isBoss ? 3 : a.isElite ? 2 : a.isFlying ? 1 : 0;
      const rankB = b.isBoss ? 3 : b.isElite ? 2 : b.isFlying ? 1 : 0;
      if (rankB !== rankA) return rankB - rankA;
      return b.count - a.count;
    });
    return items;
  }

  private emitSpawnPreviewForPath(pathIndex: number): void {
    if (!this.canCallNextWaveNow()) {
      this.onSpawnPreview?.(null);
      return;
    }
    const nextWaveCfg = this.getWaveConfigForNumber(this.currentWave + 1);
    if (!nextWaveCfg) {
      this.onSpawnPreview?.(null);
      return;
    }
    const marker = this.spawnMarkers.find((m) => m.pathIndex === pathIndex);
    if (!marker) return;

    const enemies = this.getNextWaveEnemiesForPaths(marker.pathIndices);
    if (enemies.length === 0) {
      this.onSpawnPreview?.(null);
      return;
    }

    const cam = this.cameras.main;
    const rect = this.game.canvas.getBoundingClientRect();
    const screenX = rect.left + (marker.x - cam.worldView.x) * cam.zoom;
    const screenY = rect.top + (marker.y - cam.worldView.y) * cam.zoom;

    this.onSpawnPreview?.({
      pathIndex,
      pathName: this.levelCfg.pathNames[pathIndex] ?? `第${pathIndex + 1}道`,
      waveNumber: nextWaveCfg.waveNumber,
      maxWaves: this.isEndlessMode() ? 0 : this.levelCfg.waves.length,
      isEndless: this.isEndlessMode(),
      waveTitle: nextWaveCfg.title,
      screenX,
      screenY,
      earlyBonusInk: this.getEarlyCallBonusInk(),
      countdownRemaining: this.nextWaveCountdown,
      enemies,
    });
  }

  private updateSpawnMarkers(): void {
    const canShowAny = this.canCallNextWaveNow();
    const nextWaveNum = this.currentWave + 1;
    const bonusInk = this.getEarlyCallBonusInk();
    const pulse = 1 + Math.sin(this.ambientTime * 4.2) * 0.08;
    const ripple = (this.ambientTime * 0.85) % 1;

    for (const m of this.spawnMarkers) {
      const enemies = canShowAny ? this.getNextWaveEnemiesForPaths(m.pathIndices) : [];
      const visible = canShowAny && enemies.length > 0;

      m.gfx.clear();
      m.label.setVisible(visible);
      if (m.zone.input) {
        m.zone.input.enabled = visible;
      }

      if (!visible) {
        if (this.hoveredSpawnPathIndex === m.pathIndex) {
          this.hoveredSpawnPathIndex = null;
          this.onSpawnPreview?.(null);
        }
        continue;
      }

      const hasBoss = enemies.some((e) => e.isBoss);
      const r = (m.hovered ? 24 : 21) * pulse;

      // Expanding vermilion ink pulse ring
      m.gfx.lineStyle(2.2, hasBoss ? COLORS.GOLD_SEAL : COLORS.VERMILION, (1 - ripple) * 0.68);
      m.gfx.strokeCircle(m.x, m.y, r + ripple * 16);

      // Soft rice-paper halo behind seal
      m.gfx.fillStyle(0xf8f2e6, 0.94);
      m.gfx.fillCircle(m.x, m.y, r + 3.5);

      // Countdown progress ring around outer rim
      if (this.nextWaveCountdown > 0.05) {
        const ratio = Phaser.Math.Clamp(this.nextWaveCountdown / NEXT_WAVE_COUNTDOWN_DURATION, 0, 1);
        m.gfx.lineStyle(3.2, COLORS.GOLD_SEAL, 0.92);
        m.gfx.beginPath();
        m.gfx.arc(m.x, m.y, r + 3.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio, false);
        m.gfx.strokePath();
      } else {
        m.gfx.lineStyle(1.8, COLORS.INK_DEEP, 0.45);
        m.gfx.strokeCircle(m.x, m.y, r + 3.5);
      }

      // Vermilion seal medallion core (朱砂兽印)
      m.gfx.fillStyle(m.hovered ? 0xb43222 : COLORS.VERMILION, 0.96);
      m.gfx.fillCircle(m.x, m.y, r);
      m.gfx.lineStyle(1.5, hasBoss ? 0xf6d88c : 0xfbf5e9, 0.85);
      m.gfx.strokeCircle(m.x, m.y, r - 3);

      // Stylized carved ShanHai Taotie beast-mask emblem in ivory/gold
      const sx = m.x;
      const sy = m.y;
      const emblemCol = hasBoss ? 0xf6d88c : 0xfbf5e9;

      m.gfx.lineStyle(2.2, emblemCol, 0.96);
      m.gfx.beginPath();
      m.gfx.moveTo(sx - 5, sy - 5);
      m.gfx.lineTo(sx - 11, sy - 11);
      m.gfx.lineTo(sx - 12, sy - 5);
      m.gfx.moveTo(sx + 5, sy - 5);
      m.gfx.lineTo(sx + 11, sy - 11);
      m.gfx.lineTo(sx + 12, sy - 5);
      m.gfx.strokePath();

      m.gfx.fillStyle(emblemCol, 0.96);
      m.gfx.fillRoundedRect(sx - 8.5, sy - 5.5, 17, 10, 3);
      m.gfx.fillTriangle(sx - 6.5, sy + 4.5, sx - 4, sy + 9.5, sx - 1.5, sy + 4.5);
      m.gfx.fillTriangle(sx + 6.5, sy + 4.5, sx + 4, sy + 9.5, sx + 1.5, sy + 4.5);
      m.gfx.fillRoundedRect(sx - 2.5, sy + 4, 5, 4, 1);

      m.gfx.fillStyle(COLORS.INK_DEEP, 0.95);
      m.gfx.fillTriangle(sx - 6.5, sy - 2.5, sx - 2, sy - 0.5, sx - 5.5, sy + 1.5);
      m.gfx.fillTriangle(sx + 6.5, sy - 2.5, sx + 2, sy - 0.5, sx + 5.5, sy + 1.5);
      m.gfx.fillTriangle(sx, sy + 0.5, sx - 1.6, sy + 3.5, sx + 1.6, sy + 3.5);

      if (hasBoss) {
        m.gfx.fillStyle(0xf6d88c, 0.98);
        m.gfx.fillTriangle(sx, sy - 13, sx + 3.2, sy - 9.5, sx, sy - 6.5);
        m.gfx.fillTriangle(sx, sy - 13, sx - 3.2, sy - 9.5, sx, sy - 6.5);
      }

      if (bonusInk > 0) {
        m.label.setText(`+${bonusInk}墨`);
      } else if (hasBoss) {
        m.label.setText(`神兽·第${nextWaveNum}波`);
      } else {
        m.label.setText(`兽印·第${nextWaveNum}波`);
      }
    }

    if (this.hoveredSpawnPathIndex !== null) {
      this.emitSpawnPreviewForPath(this.hoveredSpawnPathIndex);
    }
  }

  private getPavilionPositions(): Array<{ x: number; y: number }> {
    return this.levelCfg.pavilionPositions && this.levelCfg.pavilionPositions.length > 0
      ? this.levelCfg.pavilionPositions
      : [this.levelCfg.pavilionPos];
  }

  private createPavilion(): void {
    const positions = this.getPavilionPositions();
    this.pavilionAuras = [];
    this.pavilionSprites = [];
    this.pavilionLabels = [];

    positions.forEach((pos, idx) => {
      const aura = this.add.graphics();
      aura.setDepth(8);
      this.pavilionAuras.push(aura);

      const sprite = this.add.image(pos.x, pos.y - 12, 'pavilion');
      const disp = positions.length > 1 ? 148 : 164;
      sprite.setDisplaySize(disp, disp);
      sprite.setDepth(16);
      this.pavilionSprites.push(sprite);

      const labelText = positions.length > 1 ? (idx === 0 ? '文心亭·北' : '文心亭·南') : '文心亭';
      const label = this.add.text(pos.x, pos.y + (positions.length > 1 ? 58 : 66), labelText, {
        fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#C83C2B',
        backgroundColor: 'rgba(245, 239, 226, 0.85)',
        padding: { x: 6, y: 2 },
      });
      label.setOrigin(0.5);
      label.setDepth(17);
      this.pavilionLabels.push(label);
    });

    this.drawPavilionAura(0);
  }

  private drawPavilionAura(t: number): void {
    const positions = this.getPavilionPositions();
    const pulse = 1 + Math.sin(t * 2.2) * 0.04;
    positions.forEach((pos, idx) => {
      const g = this.pavilionAuras[idx];
      if (!g) return;
      g.clear();
      g.lineStyle(2, COLORS.VERMILION, 0.28);
      g.strokeEllipse(pos.x, pos.y + 18, 128 * pulse, 64 * pulse);
      g.lineStyle(1.2, COLORS.VERMILION, 0.16);
      g.strokeEllipse(pos.x, pos.y + 18, 146 * pulse, 74 * pulse);
    });
  }

  private createBuildSpots(): void {
    for (const spot of this.levelCfg.buildSpots) {
      const g = this.add.graphics();
      g.setDepth(9);
      this.drawSpotCircle(g, spot, false, false, 0);
      this.spotGraphics.set(spot.id, g);

      const zone = this.add.zone(spot.x, spot.y, 72, 72).setInteractive({ useHandCursor: true });
      zone.setDepth(10);
      zone.on('pointerover', () => {
        if (this.isTacticalInteractive() && !this.activeSkill && !this.heroMoveMode && this.rallyTowerId === null) {
          this.hoveredSpotId = spot.id;
          this.drawSpotCircle(g, spot, true, this.hasTowerAt(spot.id), this.ambientTime * 0.9);
        }
      });
      zone.on('pointerout', () => {
        if (this.hoveredSpotId === spot.id) {
          this.hoveredSpotId = null;
        }
        this.drawSpotCircle(
          g,
          spot,
          this.selectedSpotId === spot.id,
          this.hasTowerAt(spot.id),
          this.selectedSpotId === spot.id ? this.ambientTime * 0.9 : 0
        );
      });
      zone.on(
        'pointerdown',
        (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
          this.audio?.unlockAndStartBgm();
          if (!this.isTacticalInteractive()) return;
          if (this.rallyTowerId !== null) {
            if (pointer.rightButtonDown()) {
              ev.stopPropagation();
              this.cancelRallyMode();
            }
            return;
          }
          if (this.heroMoveMode) {
            if (pointer.rightButtonDown()) {
              ev.stopPropagation();
              this.toggleHeroMoveMode(false);
            }
            return;
          }
          if (this.activeSkill) {
            if (pointer.rightButtonDown()) {
              ev.stopPropagation();
              this.activateSkill(null);
            }
            return;
          }
          if (pointer.rightButtonDown()) return;
          ev.stopPropagation();
          this.onSpotClicked(spot);
        }
      );
      this.spotZones.set(spot.id, zone);
    }
  }

  /** Chapter 4 《青丘雾林》: Interactive unlit cinnabar lanterns that dispel mist & reveal stealth Jiuwei */
  private createLanterns(): void {
    const lanternConfigs: LanternSpotData[] = this.levelCfg.lanterns ?? [];
    for (const cfg of lanternConfigs) {
      const mistGfx = this.add.graphics();
      mistGfx.setDepth(16);

      const lanternGfx = this.add.graphics();
      lanternGfx.setDepth(24);

      const label = this.add.text(cfg.x, cfg.y - 34, `朱砂灯 · ${cfg.cost}墨点亮`, {
        fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#FBF5E9',
        backgroundColor: 'rgba(42, 36, 32, 0.86)',
        padding: { x: 6, y: 2 },
      });
      label.setOrigin(0.5);
      label.setDepth(25);

      const zone = this.add.zone(cfg.x, cfg.y, 64, 64).setInteractive({ useHandCursor: true });
      zone.setDepth(26);

      const entity: LanternEntity = {
        id: cfg.id,
        x: cfg.x,
        y: cfg.y,
        revealRadius: cfg.revealRadius,
        cost: cfg.cost,
        lit: false,
        mistGfx,
        lanternGfx,
        label,
        zone,
      };
      this.lanterns.push(entity);
      this.drawLantern(entity);

      zone.on('pointerdown', (pointer: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        if (pointer.rightButtonDown() || !this.isTacticalInteractive()) return;
        if (this.activeSkill || this.heroMoveMode || this.rallyTowerId !== null) return;
        ev.stopPropagation();
        this.lightLantern(entity.id);
      });
    }
  }

  private drawLantern(l: LanternEntity): void {
    l.mistGfx.clear();
    l.lanternGfx.clear();

    if (!l.lit) {
      // Lingering misty veil around unlit lantern
      l.mistGfx.fillStyle(0xdbe3e0, 0.24);
      l.mistGfx.fillCircle(l.x, l.y, l.revealRadius * 0.72);
      l.mistGfx.fillStyle(0xc5d2ce, 0.16);
      l.mistGfx.fillCircle(l.x - 28, l.y + 14, l.revealRadius * 0.55);
      l.mistGfx.fillCircle(l.x + 32, l.y - 12, l.revealRadius * 0.52);

      // Extinguished dark-ink lantern post
      const g = l.lanternGfx;
      g.fillStyle(COLORS.INK_DEEP, 0.18);
      g.fillEllipse(l.x, l.y + 18, 34, 12);
      g.lineStyle(2.5, COLORS.INK_DEEP, 0.78);
      g.beginPath();
      g.moveTo(l.x, l.y + 18);
      g.lineTo(l.x, l.y - 14);
      g.strokePath();
      g.fillStyle(0x4a4742, 0.9);
      g.fillRoundedRect(l.x - 10, l.y - 16, 20, 22, 6);
      g.lineStyle(1.6, COLORS.VERMILION, 0.65);
      g.strokeRoundedRect(l.x - 10, l.y - 16, 20, 22, 6);
      // Small unlit clickable pulse ring
      g.lineStyle(1.4, COLORS.VERMILION, 0.45);
      g.strokeCircle(l.x, l.y - 5, 22);
    } else {
      // Warm permanent vermilion glow & dispel boundary
      const g = l.lanternGfx;
      g.fillStyle(COLORS.VERMILION, 0.06);
      g.fillCircle(l.x, l.y, l.revealRadius);
      g.lineStyle(1.5, COLORS.VERMILION, 0.28);
      const segs = 36;
      for (let i = 0; i < segs; i += 2) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        g.beginPath();
        g.arc(l.x, l.y, l.revealRadius, a0, a1, false);
        g.strokePath();
      }
      // Lit glowing vermilion lantern
      g.fillStyle(0xff8c42, 0.26);
      g.fillCircle(l.x, l.y - 5, 28);
      g.lineStyle(2.5, COLORS.INK_DEEP, 0.85);
      g.beginPath();
      g.moveTo(l.x, l.y + 18);
      g.lineTo(l.x, l.y - 14);
      g.strokePath();
      g.fillStyle(COLORS.VERMILION, 0.96);
      g.fillRoundedRect(l.x - 10, l.y - 16, 20, 22, 6);
      g.fillStyle(0xfff1c1, 0.92);
      g.fillCircle(l.x, l.y - 5, 5.5);
      g.lineStyle(1.6, COLORS.GOLD_SEAL, 0.95);
      g.strokeRoundedRect(l.x - 10, l.y - 16, 20, 22, 6);
    }
  }

  public lightLantern(lanternId: number): boolean {
    const l = this.lanterns.find((x) => x.id === lanternId);
    if (!l || l.lit) return false;
    if (this.ink < l.cost) {
      this.vfx.spawnFloatingText(l.x, l.y - 42, `墨韵不足（需 ${l.cost}）`, '#C83C2B', 13);
      return false;
    }
    this.ink -= l.cost;
    l.lit = true;
    l.label.setText('驱雾显形中');
    l.label.setBackgroundColor('rgba(182, 48, 32, 0.85)');
    l.zone.disableInteractive();
    this.drawLantern(l);

    this.vfx.spawnBuildEffect(l.x, l.y - 4, COLORS.VERMILION);
    this.vfx.spawnRevealBurst(l.x, l.y);
    this.vfx.spawnFloatingText(l.x, l.y - 46, '朱砂明灯 · 雾散狐显！', '#C83C2B', 15);
    this.audio?.playBuild(true);

    // Immediately reveal any stealthed Jiuwei in radius
    for (const e of this.enemies) {
      if (e.alive && e.stealthed && Phaser.Math.Distance.Between(l.x, l.y, e.x, e.y) <= l.revealRadius) {
        this.revealJiuwei(e);
      }
    }
    this.emitHud();
    return true;
  }

  private drawSpotCircle(
    g: Phaser.GameObjects.Graphics,
    spot: BuildSpotData,
    highlighted: boolean,
    occupied: boolean,
    rotAngle = 0
  ): void {
    g.clear();
    const r = 30;
    if (occupied) {
      // Soft grounded shadow under occupied tower
      g.fillStyle(COLORS.INK_DEEP, 0.13);
      g.fillEllipse(spot.x, spot.y + 15, 64, 28);
      if (spot.isHighGround) {
        g.lineStyle(1.8, COLORS.GOLD_SEAL, 0.62);
        g.strokeEllipse(spot.x, spot.y + 13, 74, 36);
      } else if (spot.isDragonVein) {
        g.lineStyle(1.8, COLORS.CELADON, 0.68);
        g.strokeEllipse(spot.x, spot.y + 13, 74, 36);
      }
      if (highlighted) {
        const pulse = 0.55 + Math.sin(this.ambientTime * 5) * 0.2;
        g.lineStyle(2.6, COLORS.VERMILION, pulse);
        g.strokeEllipse(spot.x, spot.y + 13, 72, 36);
        g.lineStyle(1.4, COLORS.GOLD_SEAL, pulse * 0.85);
        g.strokeEllipse(spot.x, spot.y + 13, 78, 40);
      }
      return;
    }

    if (spot.isHighGround) {
      // 第5卷《不周山阙》淡金色「高地阵纹」 (+20% 射程)
      g.fillStyle(0xe8c77b, 0.2);
      g.fillCircle(spot.x, spot.y, r + 8);
      g.lineStyle(1.9, COLORS.GOLD_SEAL, 0.72);
      g.strokeCircle(spot.x, spot.y, r + 8);
      g.lineStyle(1.2, 0xd4a84f, 0.58);
      for (let i = 0; i < 4; i++) {
        const a = rotAngle * 0.5 + (i * Math.PI) / 2;
        const ax = spot.x + Math.cos(a) * (r + 11);
        const ay = spot.y + Math.sin(a) * (r + 11);
        g.fillStyle(COLORS.GOLD_SEAL, 0.75);
        g.fillCircle(ax, ay, 2.6);
      }
    }

    if (spot.isDragonVein) {
      // 第6卷《昆仑终卷》「龙脉墨眼」 (建塔后每波+25墨韵)
      g.fillStyle(COLORS.CELADON, 0.18);
      g.fillCircle(spot.x, spot.y, r + 9);
      g.lineStyle(2.0, COLORS.CELADON, 0.76);
      g.strokeCircle(spot.x, spot.y, r + 8);
      g.lineStyle(1.4, COLORS.GOLD_SEAL, 0.66);
      g.beginPath();
      g.arc(spot.x, spot.y, r + 4, rotAngle, rotAngle + Math.PI * 1.15, false);
      g.strokePath();
      g.beginPath();
      g.arc(spot.x, spot.y, r + 4, rotAngle + Math.PI, rotAngle + Math.PI * 2.15, false);
      g.strokePath();
    }

    // Hover/Selected luminous vermilion-gold outer glow
    if (highlighted) {
      const glowPulse = 0.18 + Math.sin(this.ambientTime * 5.2) * 0.07;
      g.fillStyle(COLORS.VERMILION, glowPulse);
      g.fillCircle(spot.x, spot.y, r + 8);
      g.fillStyle(COLORS.GOLD_SEAL, glowPulse * 0.85);
      g.fillCircle(spot.x, spot.y, r + 3);
    }

    // Xuan-paper recessed inner disk
    g.fillStyle(COLORS.XUAN_BG, highlighted ? 0.86 : 0.54);
    g.fillCircle(spot.x, spot.y, r);

    const alpha = highlighted ? 0.88 : 0.48;
    const primaryCol = highlighted
      ? COLORS.VERMILION
      : spot.isDragonVein
      ? COLORS.CELADON
      : spot.isHighGround
      ? COLORS.GOLD_SEAL
      : COLORS.INK_DEEP;
    const accentCol = highlighted ? COLORS.GOLD_SEAL : COLORS.VERMILION;

    // Outer calligraphic broken circle (墨圈阵环)
    g.lineStyle(highlighted ? 2.8 : 2.1, primaryCol, alpha);
    g.beginPath();
    g.arc(spot.x, spot.y, r, rotAngle - Math.PI * 0.82, rotAngle + Math.PI * 0.88, false);
    g.strokePath();

    // Inner octagon Bagua frame (八卦八边阵纹)
    const octR = r - 4.5;
    g.lineStyle(highlighted ? 1.7 : 1.25, primaryCol, alpha * 0.72);
    g.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = rotAngle + (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = spot.x + Math.cos(a) * octR;
      const py = spot.y + Math.sin(a) * octR;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();

    // 8 authentic Bagua trigram glyphs around the ring (乾兑离震巽坎艮坤)
    const trigramRadius = r - 9.5;
    for (let i = 0; i < 8; i++) {
      const a = rotAngle + (i / 8) * Math.PI * 2;
      const cx = spot.x + Math.cos(a) * trigramRadius;
      const cy = spot.y + Math.sin(a) * trigramRadius;
      const tx = -Math.sin(a);
      const ty = Math.cos(a);
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      const halfW = 3.6;

      g.lineStyle(highlighted ? 1.5 : 1.15, i % 2 === 0 ? primaryCol : accentCol, alpha * (highlighted ? 0.92 : 0.68));
      for (let line = -1; line <= 1; line++) {
        const bit = (i >> (line + 1)) & 1;
        const ox = cx + nx * (line * 2.3);
        const oy = cy + ny * (line * 2.3);
        g.beginPath();
        if (bit === 0) {
          // Yang solid bar
          g.moveTo(ox - tx * halfW, oy - ty * halfW);
          g.lineTo(ox + tx * halfW, oy + ty * halfW);
        } else {
          // Yin broken bar
          g.moveTo(ox - tx * halfW, oy - ty * halfW);
          g.lineTo(ox - tx * 1.1, oy - ty * 1.1);
          g.moveTo(ox + tx * 1.1, oy + ty * 1.1);
          g.lineTo(ox + tx * halfW, oy + ty * halfW);
        }
        g.strokePath();
      }
    }

    // Inner delicate circle & center vermilion dot/crosshair
    g.lineStyle(1.3, accentCol, alpha * 0.72);
    g.strokeCircle(spot.x, spot.y, 12.5);

    const cross = highlighted ? 5.5 : 4.5;
    g.lineStyle(1.6, accentCol, alpha * 0.82);
    g.beginPath();
    g.moveTo(spot.x - cross, spot.y);
    g.lineTo(spot.x + cross, spot.y);
    g.moveTo(spot.x, spot.y - cross);
    g.lineTo(spot.x, spot.y + cross);
    g.strokePath();
  }

  private createAmbientMotes(): void {
    const { worldWidth, worldHeight } = this.levelCfg;

    // 1. Subtle floating Xuan ink motes
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * worldWidth;
      const y = Math.random() * worldHeight;
      const r = 1.4 + Math.random() * 2.2;
      const baseA = 0.07 + Math.random() * 0.1;
      const arc = this.add.circle(x, y, r, COLORS.INK_MID, baseA);
      arc.setDepth(3);
      this.motes.push({
        obj: arc,
        vx: 4 + Math.random() * 6,
        vy: -2 + Math.random() * 4,
        baseA,
      });
    }

    // 2. Cached translucent ink-wash mist wisps drifting slowly across the scroll
    const mistKey = 'ambient_ink_mist';
    if (!this.textures.exists(mistKey)) {
      const tex = this.textures.createCanvas(mistKey, 360, 120);
      if (tex) {
        const ctx = tex.getContext();
        const lobes = [
          [110, 62, 100, 42, 0.34],
          [190, 54, 120, 48, 0.4],
          [258, 66, 86, 36, 0.3],
        ] as const;
        for (const [lx, ly, rx, ry, a] of lobes) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.scale(1, ry / rx);
          const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
          g.addColorStop(0, `rgba(248, 243, 232, ${a})`);
          g.addColorStop(0.52, `rgba(116, 128, 124, ${(a * 0.36).toFixed(3)})`);
          g.addColorStop(1, 'rgba(243, 236, 224, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        tex.refresh();
      }
    }

    for (let i = 0; i < 5; i++) {
      const mx = (i / 5) * worldWidth + Math.random() * 140;
      const my = 95 + (i % 4) * ((worldHeight - 180) / 3.2) + (Math.random() - 0.5) * 40;
      const mist = this.add.image(mx, my, mistKey);
      mist.setScale(1.25 + Math.random() * 0.9, 0.9 + Math.random() * 0.55);
      const baseA = 0.24 + Math.random() * 0.16;
      mist.setAlpha(baseA);
      mist.setDepth(3.5);
      this.mistLayers.push({
        obj: mist,
        vx: 7 + Math.random() * 9,
        baseY: my,
        amp: 10 + Math.random() * 14,
        freq: 0.25 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        baseA,
      });
    }

    // 3. Cached faint-ink pine needle cluster texture (零星飘落的淡墨松叶)
    const leafKey = 'ambient_pine_leaf';
    if (!this.textures.exists(leafKey)) {
      const tex = this.textures.createCanvas(leafKey, 28, 20);
      if (tex) {
        const ctx = tex.getContext();
        ctx.strokeStyle = 'rgba(42, 48, 42, 0.72)';
        ctx.lineCap = 'round';
        ctx.lineWidth = 1.6;
        // Three delicate ink pine needles fanning from a tiny stem
        ctx.beginPath();
        ctx.moveTo(4, 12);
        ctx.quadraticCurveTo(14, 4, 24, 5);
        ctx.moveTo(4, 12);
        ctx.quadraticCurveTo(15, 11, 25, 12);
        ctx.moveTo(4, 12);
        ctx.quadraticCurveTo(14, 16, 22, 18);
        ctx.stroke();
        tex.refresh();
      }
    }

    for (let i = 0; i < 12; i++) {
      const lx = Math.random() * worldWidth;
      const ly = Math.random() * worldHeight;
      const leaf = this.add.image(lx, ly, leafKey);
      leaf.setScale(0.62 + Math.random() * 0.45);
      leaf.setAlpha(0.24 + Math.random() * 0.22);
      leaf.setRotation(Math.random() * Math.PI * 2);
      leaf.setDepth(36);
      this.pineLeaves.push({
        obj: leaf,
        vx: 10 + Math.random() * 14,
        vy: 8 + Math.random() * 10,
        rotSpeed: (Math.random() - 0.5) * 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 6 + Math.random() * 10,
      });
    }
  }

  private hasTowerAt(spotId: number): boolean {
    return this.towers.some((t) => t.spotId === spotId);
  }

  private getTowerAt(spotId: number): TowerEntity | undefined {
    return this.towers.find((t) => t.spotId === spotId);
  }

  private onSpotClicked(spot: BuildSpotData): void {
    if (this.selectedSpotId === spot.id) {
      this.closeMenu();
      return;
    }
    this.audio?.playClick();
    this.openMenuForSpot(spot);
  }

  public selectSpotByIndex(spotId: number): void {
    const spot = this.levelCfg.buildSpots.find((s) => s.id === spotId);
    if (!spot || !this.isTacticalInteractive()) return;
    this.openMenuForSpot(spot);
  }

  public closeTowerMenu(): void {
    this.closeMenu();
  }

  private closeMenu(): void {
    if (this.radialMenuContainer) {
      this.radialMenuContainer.destroy();
      this.radialMenuContainer = null;
    }
    this.rangeCircleGfx.clear();
    const prevId = this.selectedSpotId;
    this.selectedSpotId = null;
    if (prevId !== null) {
      const spot = this.levelCfg.buildSpots.find((s) => s.id === prevId);
      const g = this.spotGraphics.get(prevId);
      if (spot && g) {
        this.drawSpotCircle(g, spot, false, this.hasTowerAt(prevId));
      }
      this.emitHud();
    }
  }

  private openMenuForSpot(spot: BuildSpotData): void {
    this.cancelRallyMode(false);
    this.closeMenu();
    this.selectedSpotId = spot.id;

    const g = this.spotGraphics.get(spot.id);
    if (g) this.drawSpotCircle(g, spot, true, this.hasTowerAt(spot.id));

    const existing = this.getTowerAt(spot.id);
    if (existing) {
      this.openUpgradeMenu(existing);
    } else {
      this.openBuildMenu(spot);
    }
    this.emitHud();
  }

  private getTowerBuildCost(type: TowerType): number {
    const base = TOWER_CONFIGS[type].cost;
    const tribMult = this.hasTribulation('ink_shortage') ? 1.15 : 1;
    return Math.max(10, Math.round(base * this.metaBonuses.towerCostMult * tribMult));
  }

  private getTowerUpgradeCost(type: TowerType, nextLevelIndex: number): number {
    const base = TOWER_CONFIGS[type].levels[nextLevelIndex].upgradeCost;
    return Math.max(10, Math.round(base * this.metaBonuses.towerCostMult));
  }

  private getBranchCost(_type: TowerType, branchId: TowerBranchId): number {
    const base = TOWER_BRANCH_CONFIGS[branchId].cost;
    return Math.max(20, Math.round(base * this.metaBonuses.towerCostMult));
  }

  private applyTalentStats(_type: TowerType, raw: TowerLevelStats, isHighGround = false): TowerLevelStats {
    const b = this.metaBonuses;
    const rapidStacks = this.countScroll('rapid_brushstrokes');
    const speedMult = b.globalSpeedMult * (1 + rapidStacks * 0.2);
    const highGroundMult = isHighGround ? 1.2 : 1;
    const rangeMult = b.globalRangeMult * (this.hasScroll('thunder_calligraphy') ? 1.15 : 1) * highGroundMult;
    const out: TowerLevelStats = { ...raw };
    out.damage = Math.max(1, Math.round(raw.damage * b.globalDamageMult));
    out.range = Math.round(raw.range * rangeMult);
    out.cooldown = Number((raw.cooldown / speedMult).toFixed(3));
    if (raw.slowDuration !== undefined) {
      out.slowDuration = Number((raw.slowDuration * b.ccDurationMult).toFixed(2));
    }
    if (raw.stunDuration !== undefined) {
      out.stunDuration = Number((raw.stunDuration * b.ccDurationMult).toFixed(2));
    }
    return out;
  }

  private getTowerAttackAuraBonus(tower: TowerEntity): { atkBonus: number; critBonus: number } {
    let bestAtk = 0;
    let bestCrit = 0;
    for (const other of this.towers) {
      if (other.id === tower.id || other.sealTimer > 0) continue;
      if (other.type !== 'guqin') continue;
      const otherStats = this.getTowerStats(other);
      const d = Phaser.Math.Distance.Between(other.x, other.y, tower.x, tower.y);
      if (d <= otherStats.range) {
        let atk = otherStats.auraAtkBonus ?? 0;
        let crit = 0;
        if (other.branchId === 'guqin_fuxi' && other.skillLevels[1] > 0) {
          atk = other.skillLevels[1] >= 2 ? 0.48 : 0.32;
          crit = other.skillLevels[1] >= 2 ? 0.2 : 0.1;
        }
        if (atk > bestAtk) bestAtk = atk;
        if (crit > bestCrit) bestCrit = crit;
      }
    }
    // 九天玄女被动：仙阵增伤光环（周围215px内友塔增伤）
    if (this.hero && this.hero.alive && this.hero.id === 'xuannv') {
      if (Phaser.Math.Distance.Between(this.hero.x, this.hero.y, tower.x, tower.y) <= 215) {
        bestAtk += 0.18 + this.hero.level * 0.02;
      }
    }
    return { atkBonus: bestAtk, critBonus: bestCrit };
  }

  private getTowerStats(tower: TowerEntity): TowerLevelStats {
    const spot = this.levelCfg.buildSpots.find((s) => s.id === tower.spotId);
    const raw =
      tower.level >= 4 && tower.branchId
        ? TOWER_BRANCH_CONFIGS[tower.branchId].stats
        : TOWER_CONFIGS[tower.type].levels[Math.min(2, Math.max(0, tower.level - 1))];
    return this.applyTalentStats(tower.type, raw, Boolean(spot?.isHighGround));
  }

  private canTowerRally(tower: TowerEntity): boolean {
    if (tower.type === 'altar' && tower.branchId !== 'altar_houyi') return true;
    if (tower.branchId === 'seal_yangjian') return true;
    if (tower.branchId === 'inkstone_mengpo' && tower.skillLevels[1] > 0) return true;
    return false;
  }

  public cycleTowerPriority(spotId: number): TargetPriority | null {
    const tower = this.getTowerAt(spotId);
    if (!tower || !this.isTacticalInteractive()) return null;
    const idx = TARGET_PRIORITY_ORDER.indexOf(tower.targetPriority);
    tower.targetPriority = TARGET_PRIORITY_ORDER[(idx + 1) % TARGET_PRIORITY_ORDER.length];
    this.audio?.playClick();
    this.emitHud();
    return tower.targetPriority;
  }

  public toggleTowerRallyMode(spotId: number): boolean {
    const tower = this.getTowerAt(spotId);
    if (!tower || !this.canTowerRally(tower) || !this.isTacticalInteractive()) return false;
    if (this.rallyTowerId === tower.id) {
      this.cancelRallyMode();
      return false;
    }
    this.heroMoveMode = false;
    this.activeSkill = null;
    this.rallyTowerId = tower.id;
    const stats = this.getTowerStats(tower);
    this.drawRangeCircle(tower.x, tower.y, stats.range, COLORS.VERMILION);
    this.drawSkillPreview();
    this.audio?.playClick();
    this.emitHud();
    return true;
  }

  private cancelRallyMode(emit = true): void {
    if (this.rallyTowerId === null) return;
    this.rallyTowerId = null;
    this.skillPreviewGfx?.clear();
    if (emit) this.emitHud();
  }

  public setTowerRallyPoint(spotId: number, worldX: number, worldY: number): boolean {
    const tower = this.getTowerAt(spotId);
    if (!tower || !this.canTowerRally(tower) || !this.isTacticalInteractive()) return false;
    const stats = this.getTowerStats(tower);
    const nearest = this.findNearestPathPoint(worldX, worldY);
    const distFromTower = Phaser.Math.Distance.Between(tower.x, tower.y, nearest.x, nearest.y);
    if (distFromTower > stats.range + 28 || nearest.dist > 120) {
      this.vfx.spawnFloatingText(worldX, worldY - 24, '请在射程内墨道插旗集结', '#C83C2B', 13);
      return false;
    }

    tower.rallyPoint = { x: nearest.x, y: nearest.y };
    this.drawTowerRallyFlag(tower);
    this.rallyTowerId = null;
    this.skillPreviewGfx?.clear();
    this.audio?.playClick();

    const owned = this.swordsmen.filter((s) => s.alive && s.ownerTowerId === tower.id);
    const nx = -Math.sin(nearest.angle);
    const ny = Math.cos(nearest.angle);
    const tx = Math.cos(nearest.angle);
    const ty = Math.sin(nearest.angle);
    const offsets = [
      { dx: nx * 14 - tx * 12, dy: ny * 14 - ty * 12 },
      { dx: -nx * 14 + tx * 12, dy: -ny * 14 + ty * 12 },
      { dx: tx * 22, dy: ty * 22 },
      { dx: -tx * 22, dy: -ty * 22 },
    ];
    owned.forEach((s, idx) => {
      const off = offsets[idx % offsets.length];
      s.homeX = nearest.x + off.dx;
      s.homeY = nearest.y + off.dy;
      this.releaseSwordsmanEnemies(s);
    });

    this.vfx.spawnFloatingText(
      nearest.x,
      nearest.y - 34,
      this.screen === 'paused' ? '朱砂令旗已立（解除暂停即集结）' : '朱砂令旗 · 召唤兵集结！',
      '#C83C2B',
      13
    );
    this.emitHud();
    return true;
  }

  private drawTowerRallyFlag(tower: TowerEntity): void {
    const g = tower.rallyFlagGfx;
    g.clear();
    if (!tower.rallyPoint) return;
    const { x, y } = tower.rallyPoint;
    g.fillStyle(COLORS.VERMILION, 0.14);
    g.fillEllipse(x, y + 6, 30, 14);
    g.lineStyle(1.4, COLORS.VERMILION, 0.65);
    g.strokeEllipse(x, y + 6, 32, 15);
    g.lineStyle(2.2, COLORS.INK_DEEP, 0.9);
    g.beginPath();
    g.moveTo(x, y + 6);
    g.lineTo(x, y - 22);
    g.strokePath();
    g.fillStyle(COLORS.VERMILION, 0.95);
    g.beginPath();
    g.moveTo(x, y - 22);
    g.lineTo(x + 17, y - 16);
    g.lineTo(x, y - 10);
    g.closePath();
    g.fillPath();
    g.lineStyle(1, COLORS.GOLD_SEAL, 0.9);
    g.strokePath();
  }

  private getTowerPortraitUrl(tower: TowerEntity): string {
    if (tower.level >= 4 && tower.branchId) {
      return `assets/sprites/${TOWER_BRANCH_CONFIGS[tower.branchId].textureKey}.png`;
    }
    return `assets/sprites/${TOWER_CONFIGS[tower.type].textureKey}.png`;
  }

  private ensureHeroLedgerEntry(): void {
    if (!this.hero) return;
    const cfg = HERO_CONFIGS[this.hero.id];
    const key = `hero_${this.hero.id}`;
    const existing = this.matchStats.get(key);
    if (existing) {
      existing.name = cfg.name;
      existing.subtitle = `主将 · Lv.${this.hero.level}`;
      existing.portraitUrl = `assets/sprites/${cfg.textureKey}.png`;
      existing.accentHex = cfg.accentHex;
    } else {
      this.matchStats.set(key, {
        key,
        name: cfg.name,
        subtitle: `主将 · Lv.${this.hero.level}`,
        portraitUrl: `assets/sprites/${cfg.textureKey}.png`,
        isHero: true,
        damage: this.hero.totalDamage,
        kills: this.hero.killCount,
        accentHex: cfg.accentHex,
      });
    }
  }

  private syncTowerLedgerEntry(tower: TowerEntity): void {
    const key = `tower_${tower.id}`;
    const isDeity = tower.level >= 4 && Boolean(tower.branchId);
    const bCfg = isDeity && tower.branchId ? TOWER_BRANCH_CONFIGS[tower.branchId] : null;
    const baseCfg = TOWER_CONFIGS[tower.type];
    const name = bCfg ? bCfg.name : baseCfg.name;
    const subtitle = bCfg ? bCfg.deityTitle : `${LEVEL_NAMES[Math.min(2, tower.level - 1)]}防御塔`;
    const portraitUrl = this.getTowerPortraitUrl(tower);
    const accentHex = bCfg ? bCfg.accentHex : baseCfg.accentHex;
    const existing = this.matchStats.get(key);
    if (existing) {
      existing.name = name;
      existing.subtitle = subtitle;
      existing.portraitUrl = portraitUrl;
      existing.accentHex = accentHex;
      existing.damage = tower.totalDamage;
      existing.kills = tower.killCount;
    } else {
      this.matchStats.set(key, {
        key,
        name,
        subtitle,
        portraitUrl,
        isHero: false,
        damage: tower.totalDamage,
        kills: tower.killCount,
        accentHex,
      });
    }
  }

  private recordContribution(
    sourceTower: TowerEntity | undefined,
    fromHero: boolean | undefined,
    damageDealt: number,
    isKill: boolean
  ): void {
    const dmg = Math.max(0, Math.round(damageDealt));
    if (sourceTower) {
      sourceTower.totalDamage += dmg;
      if (isKill) sourceTower.killCount += 1;
      this.syncTowerLedgerEntry(sourceTower);
    } else if (fromHero && this.hero) {
      this.hero.totalDamage += dmg;
      if (isKill) this.hero.killCount += 1;
      this.ensureHeroLedgerEntry();
      const rec = this.matchStats.get(`hero_${this.hero.id}`);
      if (rec) {
        rec.damage = this.hero.totalDamage;
        rec.kills = this.hero.killCount;
      }
    }
  }

  private getMvpBoard(): MatchContributionSnapshot[] {
    const entries = Array.from(this.matchStats.values()).filter((e) => e.damage > 0 || e.kills > 0);
    if (entries.length === 0) return [];
    entries.sort((a, b) => b.damage - a.damage || b.kills - a.kills);
    const totalDamage = Math.max(1, entries.reduce((sum, e) => sum + e.damage, 0));
    return entries.slice(0, 4).map((e, idx) => ({
      key: e.key,
      name: e.name,
      subtitle: e.subtitle,
      portraitUrl: e.portraitUrl,
      isHero: e.isHero,
      damage: e.damage,
      kills: e.kills,
      sharePct: Math.max(1, Math.round((e.damage / totalDamage) * 100)),
      isMvp: idx === 0,
      accentHex: e.accentHex,
    }));
  }

  private getTowerEffectiveDamage(tower: TowerEntity, baseDamage: number): number {
    const aura = this.getTowerAttackAuraBonus(tower);
    return Math.round(baseDamage * (1 + aura.atkBonus));
  }

  private getTowerAccentColor(tower: TowerEntity): number {
    if (tower.level >= 4 && tower.branchId) {
      return TOWER_BRANCH_CONFIGS[tower.branchId].accentColor;
    }
    return TOWER_CONFIGS[tower.type].accentColor;
  }

  private getTowerHasteBonus(tower: TowerEntity): number {
    let best = 0;
    for (const other of this.towers) {
      if (other.id === tower.id || other.sealTimer > 0) continue;
      if (other.branchId !== 'fan_feilian') continue;
      const lv = other.skillLevels[1]; // 风伯神佑
      if (lv <= 0) continue;
      const range = this.getTowerStats(other).range;
      const d = Phaser.Math.Distance.Between(other.x, other.y, tower.x, tower.y);
      if (d <= range) {
        const bonus = lv >= 2 ? 0.44 : 0.24;
        if (bonus > best) best = bonus;
      }
    }
    if (tower.frenzyTimer > 0 && this.metaBonuses.killFrenzyBonus > 0) {
      best += this.metaBonuses.killFrenzyBonus;
    }
    return best;
  }

  private drawRangeCircle(
    x: number,
    y: number,
    radius: number,
    color = COLORS.INK_DEEP,
    baseRadius?: number
  ): void {
    this.rangeCircleGfx.clear();
    if (baseRadius !== undefined && baseRadius > 0 && Math.abs(baseRadius - radius) > 3) {
      this.rangeCircleGfx.lineStyle(1.4, COLORS.INK_MID, 0.25);
      this.rangeCircleGfx.strokeCircle(x, y, baseRadius);
    }
    this.rangeCircleGfx.fillStyle(color, 0.055);
    this.rangeCircleGfx.fillCircle(x, y, radius);

    const segments = 56;
    this.rangeCircleGfx.lineStyle(2, color, 0.48);
    for (let i = 0; i < segments; i += 2) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      this.rangeCircleGfx.beginPath();
      this.rangeCircleGfx.arc(x, y, radius, a0, a1, false);
      this.rangeCircleGfx.strokePath();
    }
  }

  private openBuildMenu(spot: BuildSpotData): void {
    const { worldWidth, worldHeight } = this.levelCfg;
    const cx = Phaser.Math.Clamp(spot.x, 152, worldWidth - 152);
    const cy = Phaser.Math.Clamp(spot.y, 156, worldHeight - 138);

    const container = this.add.container(cx, cy);
    container.setDepth(40);
    this.radialMenuContainer = container;

    const ringRadius = 94;

    const ringGfx = this.add.graphics();
    ringGfx.fillStyle(0xf6efe2, 0.16);
    ringGfx.fillCircle(0, 0, ringRadius);
    ringGfx.lineStyle(2, COLORS.INK_DEEP, 0.35);
    ringGfx.strokeCircle(0, 0, ringRadius);
    ringGfx.lineStyle(1, COLORS.GOLD_SEAL, 0.26);
    ringGfx.strokeCircle(0, 0, ringRadius - 6);
    container.add(ringGfx);

    const count = TOWER_ORDER.length;

    TOWER_ORDER.forEach((towerType, idx) => {
      const cfg = TOWER_CONFIGS[towerType];
      const unlocked = this.isTowerUnlocked(towerType);
      const cost = this.getTowerBuildCost(towerType);
      const previewRange = this.applyTalentStats(towerType, cfg.levels[0], Boolean(spot.isHighGround)).range;
      const ang = -Math.PI / 2 + (idx / count) * Math.PI * 2;
      const nx = Math.cos(ang) * ringRadius;
      const ny = Math.sin(ang) * ringRadius;
      const affordable = unlocked && this.ink >= cost;

      const node = this.add.container(nx, ny);
      const nodeR = 29;

      const bg = this.add.graphics();
      const drawNodeBg = (hover: boolean) => {
        bg.clear();
        bg.fillStyle(
          !unlocked ? 0xe5dfd3 : hover ? 0xefe5d2 : 0xf7f1e5,
          !unlocked ? 0.86 : affordable ? 0.97 : 0.8
        );
        bg.fillCircle(0, 0, nodeR);
        bg.lineStyle(
          hover ? 2.6 : 1.9,
          !unlocked ? COLORS.INK_LIGHT : affordable ? cfg.accentColor : COLORS.INK_LIGHT,
          !unlocked ? 0.55 : affordable ? 0.92 : 0.45
        );
        bg.strokeCircle(0, 0, nodeR);
      };
      drawNodeBg(false);
      node.add(bg);

      const icon = this.add.image(0, -8, cfg.textureKey);
      icon.setDisplaySize(29, 29);
      icon.setAlpha(!unlocked ? 0.28 : affordable ? 1 : 0.42);
      node.add(icon);

      if (!unlocked) {
        // Crisp drawn lock icon (锁头)
        const lockGfx = this.add.graphics();
        lockGfx.lineStyle(2, COLORS.INK_DEEP, 0.85);
        lockGfx.beginPath();
        lockGfx.arc(0, -13, 4.5, Math.PI, 0, false);
        lockGfx.strokePath();
        lockGfx.fillStyle(COLORS.INK_DEEP, 0.9);
        lockGfx.fillRoundedRect(-6, -13, 12, 9, 2);
        lockGfx.fillStyle(0xf7f1e5, 0.95);
        lockGfx.fillCircle(0, -8.5, 1.8);
        node.add(lockGfx);
      }

      const nameTxt = this.add.text(0, 12, cfg.name, {
        fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: !unlocked ? '#6B655D' : affordable ? '#1E1D1B' : '#8A847A',
      });
      nameTxt.setOrigin(0.5);
      node.add(nameTxt);

      const costBg = this.add.graphics();
      const pillW = unlocked ? 36 : 52;
      costBg.fillStyle(!unlocked ? 0x5c564e : affordable ? COLORS.INK_DEEP : COLORS.INK_LIGHT, 0.92);
      costBg.fillRoundedRect(-pillW / 2, 21, pillW, 14, 7);
      node.add(costBg);

      const costTxt = this.add.text(0, 28, unlocked ? `${cost}` : `第${cfg.unlockLevel}卷解锁`, {
        fontFamily: '"Noto Serif SC", "Songti SC", serif',
        fontSize: unlocked ? '10px' : '8.5px',
        fontStyle: 'bold',
        color: '#F7F1E5',
      });
      costTxt.setOrigin(0.5);
      node.add(costTxt);

      const hit = this.add.circle(0, 0, nodeR + 3, 0x000000, 0).setInteractive({ useHandCursor: unlocked });
      node.add(hit);

      hit.on('pointerover', () => {
        drawNodeBg(true);
        if (unlocked) {
          this.drawRangeCircle(spot.x, spot.y, previewRange, cfg.accentColor);
        }
      });
      hit.on('pointerout', () => {
        drawNodeBg(false);
        this.rangeCircleGfx.clear();
      });
      hit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        if (!unlocked) {
          this.vfx.spawnFloatingText(
            spot.x,
            spot.y - 38,
            `${cfg.name} · 第${cfg.unlockLevel}卷解锁`,
            '#8A5E1E',
            13
          );
          return;
        }
        if (this.buildTower(spot.id, towerType)) {
          this.closeMenu();
        } else {
          this.vfx.spawnFloatingText(spot.x, spot.y - 36, '墨韵不足', '#C83C2B', 14);
        }
      });

      container.add(node);
    });

    container.setScale(0.72);
    container.setAlpha(0);
    this.tweens.add({
      targets: container,
      scale: 1,
      alpha: 1,
      duration: 150,
      ease: 'Back.easeOut',
    });
  }

  private addSellRadialNode(
    container: Phaser.GameObjects.Container,
    tower: TowerEntity,
    nx: number,
    ny: number
  ): void {
    const refund = Math.round(tower.totalInvested * this.metaBonuses.sellRefundRatio);
    const sellNode = this.add.container(nx, ny);
    const sellBg = this.add.graphics();
    const drawSell = (hover: boolean) => {
      sellBg.clear();
      sellBg.fillStyle(hover ? 0xefe5d2 : 0xf7f1e5, 0.96);
      sellBg.fillCircle(0, 0, 30);
      sellBg.lineStyle(2, this.metaBonuses.sellExplodeDamage > 0 ? COLORS.VERMILION : COLORS.INK_DEEP, 0.78);
      sellBg.strokeCircle(0, 0, 30);
    };
    drawSell(false);
    sellNode.add(sellBg);

    const sellLabel = this.add.text(0, -7, this.metaBonuses.sellExplodeDamage > 0 ? '拆爆' : '拆除', {
      fontFamily: '"Noto Serif SC", "Songti SC", serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: this.metaBonuses.sellExplodeDamage > 0 ? '#C83C2B' : '#1E1D1B',
    });
    sellLabel.setOrigin(0.5);
    sellNode.add(sellLabel);

    const sellValTxt = this.add.text(0, 10, `+${refund}`, {
      fontFamily: '"Noto Serif SC", "Songti SC", serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#4A4742',
    });
    sellValTxt.setOrigin(0.5);
    sellNode.add(sellValTxt);

    const sellHit = this.add.circle(0, 0, 33, 0x000000, 0).setInteractive({ useHandCursor: true });
    sellNode.add(sellHit);
    sellHit.on('pointerover', () => drawSell(true));
    sellHit.on('pointerout', () => drawSell(false));
    sellHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      this.sellTower(tower);
      this.closeMenu();
    });
    container.add(sellNode);
  }

  private openUpgradeMenu(tower: TowerEntity): void {
    const { worldWidth, worldHeight } = this.levelCfg;
    const cfg = TOWER_CONFIGS[tower.type];
    const stats = this.getTowerStats(tower);
    const accentColor = this.getTowerAccentColor(tower);
    this.drawRangeCircle(tower.x, tower.y, stats.range, accentColor);

    const cx = Phaser.Math.Clamp(tower.x, 148, worldWidth - 148);
    const cy = Phaser.Math.Clamp(tower.y, 146, worldHeight - 122);

    const container = this.add.container(cx, cy);
    container.setDepth(40);
    this.radialMenuContainer = container;

    const ringGfx = this.add.graphics();
    ringGfx.lineStyle(1.8, accentColor, 0.34);
    ringGfx.strokeCircle(0, 0, 68);
    container.add(ringGfx);

    const titleLabel =
      tower.level >= 4 && tower.branchId
        ? `${TOWER_BRANCH_CONFIGS[tower.branchId].name} · 神祇`
        : `${cfg.name} · ${LEVEL_NAMES[tower.level - 1]}`;
    const pillW = tower.level >= 4 ? 168 : 132;
    const titlePill = this.add.graphics();
    titlePill.fillStyle(0xf6efe2, 0.96);
    titlePill.fillRoundedRect(-pillW / 2, -104, pillW, 26, 6);
    titlePill.lineStyle(1.6, tower.level >= 4 ? COLORS.VERMILION : COLORS.INK_DEEP, 0.65);
    titlePill.strokeRoundedRect(-pillW / 2, -104, pillW, 26, 6);
    container.add(titlePill);

    const titleTxt = this.add.text(0, -91, titleLabel, {
      fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
      fontSize: '12.5px',
      fontStyle: 'bold',
      color: tower.level >= 4 ? '#C83C2B' : '#1E1D1B',
    });
    titleTxt.setOrigin(0.5);
    container.add(titleTxt);

    const spotData = this.levelCfg.buildSpots.find((s) => s.id === tower.spotId);
    const isHigh = Boolean(spotData?.isHighGround);
    if (tower.level < 3) {
      const nextStats = this.applyTalentStats(tower.type, cfg.levels[tower.level], isHigh);
      const upgCost = this.getTowerUpgradeCost(tower.type, tower.level);
      const affordable = this.ink >= upgCost;

      const upgNode = this.add.container(-62, 24);
      const upgBg = this.add.graphics();
      const drawUpg = (hover: boolean) => {
        upgBg.clear();
        upgBg.fillStyle(hover && affordable ? 0xefe5d2 : 0xf7f1e5, 0.96);
        upgBg.fillCircle(0, 0, 34);
        upgBg.lineStyle(2.4, affordable ? COLORS.VERMILION : COLORS.INK_LIGHT, affordable ? 0.95 : 0.5);
        upgBg.strokeCircle(0, 0, 34);
      };
      drawUpg(false);
      upgNode.add(upgBg);

      const upgLabel = this.add.text(0, -8, `升至${LEVEL_NAMES[tower.level]}`, {
        fontFamily: '"Noto Serif SC", "Songti SC", serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: affordable ? '#C83C2B' : '#7A746B',
      });
      upgLabel.setOrigin(0.5);
      upgNode.add(upgLabel);

      const upgCostTxt = this.add.text(0, 11, `${upgCost} 墨`, {
        fontFamily: '"Noto Serif SC", "Songti SC", serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: affordable ? '#1E1D1B' : '#8A847A',
      });
      upgCostTxt.setOrigin(0.5);
      upgNode.add(upgCostTxt);

      const upgHit = this.add.circle(0, 0, 36, 0x000000, 0).setInteractive({ useHandCursor: true });
      upgNode.add(upgHit);
      upgHit.on('pointerover', () => {
        drawUpg(true);
        this.drawRangeCircle(tower.x, tower.y, nextStats.range, COLORS.VERMILION, stats.range);
      });
      upgHit.on('pointerout', () => {
        drawUpg(false);
        this.drawRangeCircle(tower.x, tower.y, stats.range, accentColor);
      });
      upgHit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
        ev.stopPropagation();
        if (this.upgradeTower(tower)) {
          this.refreshOpenMenu(tower);
        } else {
          this.vfx.spawnFloatingText(tower.x, tower.y - 42, '墨韵不足', '#C83C2B', 14);
        }
      });
      container.add(upgNode);

      this.addSellRadialNode(container, tower, 62, 24);
    } else if (tower.level === 3) {
      const branchPositions = [
        { x: -78, y: -32 },
        { x: 78, y: -32 },
      ];

      cfg.branches.forEach((branchId, idx) => {
        const bCfg = TOWER_BRANCH_CONFIGS[branchId];
        const branchCost = this.getBranchCost(tower.type, branchId);
        const branchRange = this.applyTalentStats(tower.type, bCfg.stats, isHigh).range;
        const pos = branchPositions[idx];
        const affordable = this.ink >= branchCost;

        const node = this.add.container(pos.x, pos.y);
        const bg = this.add.graphics();
        const drawBg = (hover: boolean) => {
          bg.clear();
          bg.fillStyle(hover && affordable ? 0xefe5d2 : 0xf8f3e8, affordable ? 0.97 : 0.8);
          bg.fillCircle(0, 0, 40);
          bg.lineStyle(hover ? 3 : 2.2, affordable ? bCfg.accentColor : COLORS.INK_LIGHT, affordable ? 0.95 : 0.45);
          bg.strokeCircle(0, 0, 40);
          if (affordable) {
            bg.lineStyle(1.2, COLORS.GOLD_SEAL, 0.72);
            bg.strokeCircle(0, 0, 35);
          }
        };
        drawBg(false);
        node.add(bg);

        const icon = this.add.image(0, -12, bCfg.textureKey);
        icon.setDisplaySize(40, 40);
        icon.setAlpha(affordable ? 1 : 0.45);
        node.add(icon);

        const shortDeityName = bCfg.name.length > 4 ? bCfg.name.slice(-2) : bCfg.name;
        const nameTxt = this.add.text(0, 15, shortDeityName, {
          fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
          fontSize: '11.5px',
          fontStyle: 'bold',
          color: affordable ? '#1E1D1B' : '#8A847A',
        });
        nameTxt.setOrigin(0.5);
        node.add(nameTxt);

        const costBg = this.add.graphics();
        costBg.fillStyle(affordable ? COLORS.VERMILION : COLORS.INK_LIGHT, 0.92);
        costBg.fillRoundedRect(-25, 28, 50, 16, 8);
        node.add(costBg);

        const costTxt = this.add.text(0, 36, `${branchCost} 墨`, {
          fontFamily: '"Noto Serif SC", "Songti SC", serif',
          fontSize: '10.5px',
          fontStyle: 'bold',
          color: '#FBF6EC',
        });
        costTxt.setOrigin(0.5);
        node.add(costTxt);

        const hit = this.add.circle(0, 0, 42, 0x000000, 0).setInteractive({ useHandCursor: true });
        node.add(hit);

        hit.on('pointerover', () => {
          drawBg(true);
          this.drawRangeCircle(tower.x, tower.y, branchRange, bCfg.accentColor);
        });
        hit.on('pointerout', () => {
          drawBg(false);
          this.drawRangeCircle(tower.x, tower.y, stats.range, accentColor);
        });
        hit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
          ev.stopPropagation();
          if (this.evolveTower(tower, branchId)) {
            this.refreshOpenMenu(tower);
          } else {
            this.vfx.spawnFloatingText(tower.x, tower.y - 46, '墨韵不足', '#C83C2B', 14);
          }
        });
        container.add(node);
      });

      this.addSellRadialNode(container, tower, 0, 68);
    } else if (tower.level >= 4 && tower.branchId) {
      const bCfg = TOWER_BRANCH_CONFIGS[tower.branchId];
      const skillPositions = [
        { x: -74, y: -30 },
        { x: 74, y: -30 },
      ];

      bCfg.skills.forEach((sk, rawIdx) => {
        const idx = rawIdx as 0 | 1;
        const pos = skillPositions[idx];
        const curLv = tower.skillLevels[idx];
        const isMax = curLv >= sk.maxLevel;
        const cost = isMax ? 0 : sk.costs[curLv];
        const affordable = !isMax && this.ink >= cost;

        const node = this.add.container(pos.x, pos.y);
        const bg = this.add.graphics();
        const drawBg = (hover: boolean) => {
          bg.clear();
          bg.fillStyle(hover && affordable ? 0xefe5d2 : 0xf8f3e8, isMax ? 0.95 : affordable ? 0.97 : 0.8);
          bg.fillCircle(0, 0, 36);
          const strokeC = isMax ? COLORS.CELADON : affordable ? sk.accentColor : COLORS.INK_LIGHT;
          bg.lineStyle(hover ? 3 : 2.2, strokeC, isMax || affordable ? 0.95 : 0.45);
          bg.strokeCircle(0, 0, 36);
        };
        drawBg(false);
        node.add(bg);

        const iconIdx = getDeitySkillIcon(sk.id);
        const iconFrameGfx = this.add.graphics();
        iconFrameGfx.fillStyle(
          isMax ? COLORS.CELADON : curLv > 0 ? COLORS.VERMILION : 0x26211c,
          isMax || affordable || curLv > 0 ? 0.22 : 0.14
        );
        iconFrameGfx.fillCircle(0, -13, 17);
        node.add(iconFrameGfx);

        const skillIcon = this.add.image(0, -13, ICON_ATLAS_KEY, iconIdx);
        skillIcon.setDisplaySize(34, 34);
        if (!isMax && !affordable && curLv === 0) {
          skillIcon.setAlpha(0.55);
          skillIcon.setTint(0x9b968e);
        }
        node.add(skillIcon);

        const nameTxt = this.add.text(0, 10, sk.name, {
          fontFamily: '"Noto Serif SC", "Songti SC", serif',
          fontSize: '10.5px',
          fontStyle: 'bold',
          color: affordable || curLv > 0 ? '#1E1D1B' : '#8A847A',
        });
        nameTxt.setOrigin(0.5);
        node.add(nameTxt);

        const pipGfx = this.add.graphics();
        for (let p = 0; p < sk.maxLevel; p++) {
          const px = (p - 0.5) * 10;
          pipGfx.fillStyle(p < curLv ? COLORS.VERMILION : COLORS.INK_LIGHT, p < curLv ? 1 : 0.4);
          pipGfx.fillCircle(px, 20, 3);
        }
        node.add(pipGfx);

        const costBg = this.add.graphics();
        costBg.fillStyle(isMax ? COLORS.CELADON : affordable ? COLORS.INK_DEEP : COLORS.INK_LIGHT, 0.92);
        costBg.fillRoundedRect(-24, 27, 48, 16, 8);
        node.add(costBg);

        const costTxt = this.add.text(0, 35, isMax ? '已满重' : `${cost} 墨`, {
          fontFamily: '"Noto Serif SC", "Songti SC", serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#FBF6EC',
        });
        costTxt.setOrigin(0.5);
        node.add(costTxt);

        const hit = this.add.circle(0, 0, 38, 0x000000, 0).setInteractive({ useHandCursor: !isMax });
        node.add(hit);
        hit.on('pointerover', () => drawBg(true));
        hit.on('pointerout', () => drawBg(false));
        hit.on('pointerdown', (_p: Phaser.Input.Pointer, _lx: number, _ly: number, ev: Phaser.Types.Input.EventData) => {
          ev.stopPropagation();
          if (isMax) return;
          if (this.upgradeTowerSkill(tower, idx)) {
            this.refreshOpenMenu(tower);
          } else {
            this.vfx.spawnFloatingText(tower.x, tower.y - 46, '墨韵不足', '#C83C2B', 14);
          }
        });
        container.add(node);
      });

      this.addSellRadialNode(container, tower, 0, 68);
    }

    container.setScale(0.76);
    container.setAlpha(0);
    this.tweens.add({
      targets: container,
      scale: 1,
      alpha: 1,
      duration: 140,
      ease: 'Back.easeOut',
    });
  }

  private refreshOpenMenu(tower: TowerEntity): void {
    if (this.selectedSpotId !== tower.spotId) return;
    if (this.radialMenuContainer) {
      this.radialMenuContainer.destroy();
      this.radialMenuContainer = null;
    }
    this.openUpgradeMenu(tower);
    this.emitHud();
  }

  public addInk(amount: number): void {
    this.ink = Math.max(0, this.ink + amount);
    this.emitHud();
  }

  public buildTower(spotId: number, type: TowerType): boolean {
    const spot = this.levelCfg.buildSpots.find((s) => s.id === spotId);
    if (!spot || this.hasTowerAt(spotId)) return false;
    if (!this.isTowerUnlocked(type)) return false;

    const cfg = TOWER_CONFIGS[type];
    const cost = this.getTowerBuildCost(type);
    if (this.ink < cost) return false;

    this.ink -= cost;

    const baseGlow = this.add.graphics();
    baseGlow.setDepth(11);

    const sprite = this.add.image(spot.x, spot.y - 6, cfg.textureKey);
    sprite.setDisplaySize(66, 66);
    sprite.setDepth(15 + Math.floor(spot.y / 100));

    const ornamentGfx = this.add.graphics();
    ornamentGfx.setDepth(16 + Math.floor(spot.y / 100));

    const deityAnimGfx = this.add.graphics();
    deityAnimGfx.setDepth(14 + Math.floor(spot.y / 100));

    const beamGfx = this.add.graphics();
    beamGfx.setDepth(27);

    const levelBadge = this.add.graphics();
    levelBadge.setDepth(21);

    const sealGfx = this.add.graphics();
    sealGfx.setDepth(26);

    const rallyFlagGfx = this.add.graphics();
    rallyFlagGfx.setDepth(17);

    const tower: TowerEntity = {
      id: this.nextEntityId++,
      spotId,
      type,
      level: 1,
      branchId: null,
      skillLevels: [0, 0],
      totalInvested: cost,
      x: spot.x,
      y: spot.y,
      cooldownTimer: 0.15,
      skillTimer: 1.5,
      paperRespawnTimer: 0,
      sealTimer: 0,
      frenzyTimer: 0,
      castAnimTimer: 0,
      facingLeft: false,
      windupProgress: 0,
      attackAnimTimer: 0,
      attackAnimDuration: 0.28,
      attackAimAngle: 0,
      attackStyle: 'brush',
      beamTargetId: null,
      beamLockTime: 0,
      targetPriority: 'first',
      rallyPoint: null,
      rallyFlagGfx,
      totalDamage: 0,
      killCount: 0,
      sprite,
      levelBadge,
      baseGlow,
      ornamentGfx,
      sealGfx,
      beamGfx,
      deityAnimGfx,
    };

    this.towers.push(tower);
    this.syncTowerLedgerEntry(tower);
    this.refreshTowerVisual(tower);

    // 聚灵神坛 immediately summons patrolling Taoist soldiers
    if (type === 'altar') {
      this.maintainBarracksSoldiers(tower, true);
    }

    const targetScale = sprite.scaleX;
    sprite.setScale(targetScale * 0.45);
    this.tweens.add({
      targets: sprite,
      scale: targetScale,
      duration: 210,
      ease: 'Back.easeOut',
    });

    const g = this.spotGraphics.get(spotId);
    if (g) this.drawSpotCircle(g, spot, false, true);

    this.vfx.spawnBuildEffect(spot.x, spot.y, cfg.accentColor);
    const bonusNote = spot.isHighGround ? '（高地射程+20%）' : spot.isDragonVein ? '（龙脉每波+25墨）' : '';
    this.vfx.spawnFloatingText(spot.x, spot.y - 42, `落成 · ${cfg.name}${bonusNote}`, '#1E1D1B', 13);
    this.audio?.playBuild(false);
    this.emitHud();
    return true;
  }

  public upgradeTowerAtSpot(spotId: number): boolean {
    const tower = this.getTowerAt(spotId);
    if (!tower) return false;
    const ok = this.upgradeTower(tower);
    if (ok && this.selectedSpotId === spotId) {
      this.refreshOpenMenu(tower);
    }
    return ok;
  }

  public evolveTowerAtSpot(spotId: number, branchId: TowerBranchId): boolean {
    const tower = this.getTowerAt(spotId);
    if (!tower) return false;
    const ok = this.evolveTower(tower, branchId);
    if (ok && this.selectedSpotId === spotId) {
      this.refreshOpenMenu(tower);
    }
    return ok;
  }

  public upgradeTowerSkillAtSpot(spotId: number, skillIndex: 0 | 1): boolean {
    const tower = this.getTowerAt(spotId);
    if (!tower) return false;
    const ok = this.upgradeTowerSkill(tower, skillIndex);
    if (ok && this.selectedSpotId === spotId) {
      this.refreshOpenMenu(tower);
    }
    return ok;
  }

  private upgradeTower(tower: TowerEntity): boolean {
    if (tower.level >= 3) return false;
    const cost = this.getTowerUpgradeCost(tower.type, tower.level);
    if (this.ink < cost) return false;

    this.ink -= cost;
    tower.totalInvested += cost;
    tower.level += 1;
    this.syncTowerLedgerEntry(tower);

    this.refreshTowerVisual(tower);
    if (tower.type === 'altar') {
      this.maintainBarracksSoldiers(tower, true);
    }
    this.vfx.spawnUpgradePillar(tower.x, tower.y, `${LEVEL_NAMES[tower.level - 1]}成`);
    this.audio?.playBuild(true);
    this.emitHud();
    return true;
  }

  private evolveTower(tower: TowerEntity, branchId: TowerBranchId): boolean {
    if (tower.level !== 3) return false;
    const cfg = TOWER_CONFIGS[tower.type];
    if (!cfg.branches.includes(branchId)) return false;

    const bCfg = TOWER_BRANCH_CONFIGS[branchId];
    const cost = this.getBranchCost(tower.type, branchId);
    if (this.ink < cost) return false;

    this.ink -= cost;
    tower.totalInvested += cost;
    tower.level = 4;
    tower.branchId = branchId;
    tower.skillLevels = [0, 0];
    tower.skillTimer = 1.2;
    tower.paperRespawnTimer = 0.2;
    tower.beamTargetId = null;
    tower.beamLockTime = 0;
    tower.beamGfx.clear();

    // If altar evolves to Houyi (sniper), dismiss old melee daobing & rally flag; if Wukong, upgrade to monkey clones
    if (tower.type === 'altar') {
      this.removeTowerOwnedAllies(tower.id);
      if (branchId === 'altar_houyi') {
        tower.rallyPoint = null;
        tower.rallyFlagGfx.clear();
      } else if (branchId === 'altar_wukong') {
        this.maintainBarracksSoldiers(tower, true);
      }
    }

    this.syncTowerLedgerEntry(tower);
    this.refreshTowerVisual(tower);
    const targetScale = tower.sprite.scaleX;
    tower.sprite.setScale(targetScale * 0.58);
    this.tweens.add({
      targets: tower.sprite,
      scale: targetScale,
      duration: 280,
      ease: 'Back.easeOut',
    });

    this.vfx.spawnDeityDescent(
      tower.x,
      tower.y,
      bCfg.accentColor,
      bCfg.name,
      bCfg.deityTitle,
      DEITY_DESCENT_CALLOUTS[branchId]
    );
    this.recordCompendiumDeity(branchId);
    this.refreshDeityBonds(true);
    this.audio?.playBuild(true);
    this.emitHud();
    return true;
  }

  private upgradeTowerSkill(tower: TowerEntity, skillIndex: 0 | 1): boolean {
    if (tower.level < 4 || !tower.branchId) return false;
    const bCfg = TOWER_BRANCH_CONFIGS[tower.branchId];
    const sk = bCfg.skills[skillIndex];
    const curLv = tower.skillLevels[skillIndex];
    if (curLv >= sk.maxLevel) return false;

    const cost = sk.costs[curLv];
    if (this.ink < cost) return false;

    this.ink -= cost;
    tower.totalInvested += cost;
    tower.skillLevels[skillIndex] = curLv + 1;

    if (tower.branchId === 'seal_yangjian' && skillIndex === 0) {
      this.maintainYangjianTroops(tower, true);
    }
    if (tower.branchId === 'altar_wukong') {
      this.maintainBarracksSoldiers(tower, true);
    }
    if (
      (tower.branchId === 'inkstone_aoguang' && skillIndex === 1) ||
      (tower.branchId === 'brush_zhongkui' && skillIndex === 0) ||
      (tower.branchId === 'fan_tieshan' && skillIndex === 0) ||
      (tower.branchId === 'guqin_nuwa' && skillIndex === 1) ||
      (tower.branchId === 'furnace_nezha' && skillIndex === 1) ||
      (tower.branchId === 'altar_houyi' && skillIndex === 1)
    ) {
      tower.skillTimer = Math.min(tower.skillTimer, 1.2);
    }

    this.refreshTowerVisual(tower);
    this.vfx.spawnBuildEffect(tower.x, tower.y, sk.accentColor);
    this.vfx.spawnFloatingText(
      tower.x,
      tower.y - 48,
      `【${sk.name}】${curLv + 1 === 2 ? '二重满' : '一重成'}`,
      '#C83C2B',
      14
    );
    this.audio?.playBuild(true);
    this.emitHud();
    return true;
  }

  private removeTowerOwnedAllies(towerId: number): void {
    for (let i = this.swordsmen.length - 1; i >= 0; i--) {
      const s = this.swordsmen[i];
      if (s.ownerTowerId === towerId && s.permanent) {
        this.releaseSwordsmanEnemies(s);
        s.alive = false;
        s.sprite.destroy();
        s.hpBar.destroy();
        s.auraGfx.destroy();
        this.swordsmen.splice(i, 1);
      }
    }
  }

  private sellTower(tower: TowerEntity): void {
    const refund = Math.round(tower.totalInvested * this.metaBonuses.sellRefundRatio);
    this.ink += refund;

    this.removeTowerOwnedAllies(tower.id);

    // 文心系「破阵归墨」: 拆塔引爆范围伤害
    if (this.metaBonuses.sellExplodeDamage > 0) {
      const blastR = 148;
      const blastDmg = this.metaBonuses.sellExplodeDamage;
      const isTrue = this.metaBonuses.sellRefundRatio >= 0.99;
      this.vfx.spawnTowerRecycleBlast(tower.x, tower.y, blastR);
      this.audio?.playSealStamp();
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Phaser.Math.Distance.Between(tower.x, tower.y, e.x, e.y) <= blastR) {
          if (isTrue) {
            e.stunTimer = Math.max(e.stunTimer, 1.2 * this.metaBonuses.ccDurationMult);
          }
          this.damageEnemy(e, blastDmg, { ignoreArmor: true, trueDamage: isTrue });
        }
      }
    }

    if (this.rallyTowerId === tower.id) {
      this.cancelRallyMode(false);
    }
    tower.rallyFlagGfx.destroy();
    tower.sprite.destroy();
    tower.levelBadge.destroy();
    tower.baseGlow.destroy();
    tower.ornamentGfx.destroy();
    tower.sealGfx.destroy();
    tower.beamGfx.destroy();
    tower.deityAnimGfx.destroy();
    this.towers = this.towers.filter((t) => t.id !== tower.id);

    const spot = this.levelCfg.buildSpots.find((s) => s.id === tower.spotId);
    const g = this.spotGraphics.get(tower.spotId);
    if (spot && g) {
      this.drawSpotCircle(g, spot, false, false);
    }

    this.vfx.spawnInkBloom(tower.x, tower.y, 0.55);
    this.vfx.spawnFloatingText(
      tower.x,
      tower.y - 32,
      this.metaBonuses.sellExplodeDamage > 0 ? `破阵归墨 +${refund}` : `+${refund} 墨韵`,
      this.metaBonuses.sellExplodeDamage > 0 ? '#C83C2B' : '#4A4742',
      14
    );
    this.refreshDeityBonds(false);
    this.audio?.playSell();
    this.emitHud();
  }

  private refreshTowerVisual(tower: TowerEntity): void {
    const cfg = TOWER_CONFIGS[tower.type];
    const texKey = tower.level >= 4 && tower.branchId ? TOWER_BRANCH_CONFIGS[tower.branchId].textureKey : cfg.textureKey;
    if (tower.sprite.texture.key !== texKey) {
      tower.sprite.setTexture(texKey);
    }

    const isIllustratedDeity = tower.level >= 4 && hasDeitySpriteAsset(tower.branchId);
    const size = isIllustratedDeity ? 104 : tower.level >= 4 ? 94 : 66 + (tower.level - 1) * 7;
    tower.sprite.setDisplaySize(size, size);
    tower.sprite.setPosition(
      tower.x,
      isIllustratedDeity ? tower.y - 16 : tower.level >= 4 ? tower.y - 12 : tower.y - 6
    );

    const bg = tower.baseGlow;
    bg.clear();
    const og = tower.ornamentGfx;
    og.clear();

    if (tower.level === 2) {
      bg.fillStyle(COLORS.GOLD_SEAL, 0.08);
      bg.fillEllipse(tower.x, tower.y + 14, 70, 32);
      bg.lineStyle(2, COLORS.GOLD_SEAL, 0.65);
      bg.strokeEllipse(tower.x, tower.y + 14, 70, 32);
      og.fillStyle(COLORS.GOLD_SEAL, 0.85);
      og.fillCircle(tower.x - 32, tower.y + 14, 2.5);
      og.fillCircle(tower.x + 32, tower.y + 14, 2.5);
    } else if (tower.level === 3) {
      bg.fillStyle(COLORS.VERMILION, 0.1);
      bg.fillEllipse(tower.x, tower.y + 14, 80, 38);
      bg.lineStyle(2.4, COLORS.VERMILION, 0.78);
      bg.strokeEllipse(tower.x, tower.y + 14, 76, 36);
      bg.lineStyle(1.6, COLORS.GOLD_SEAL, 0.82);
      bg.strokeEllipse(tower.x, tower.y + 14, 84, 40);

      og.fillStyle(COLORS.GOLD_SEAL, 0.9);
      const pts = [
        [tower.x - 38, tower.y + 14],
        [tower.x + 38, tower.y + 14],
        [tower.x, tower.y - 38],
      ];
      for (const [px, py] of pts) {
        og.fillTriangle(px, py - 4, px + 3.5, py, px, py + 4);
        og.fillTriangle(px, py - 4, px - 3.5, py, px, py + 4);
      }
    } else if (tower.level >= 4 && tower.branchId) {
      const bCfg = TOWER_BRANCH_CONFIGS[tower.branchId];
      bg.fillStyle(bCfg.accentColor, 0.16);
      bg.fillEllipse(tower.x, tower.y + 15, 96, 44);
      bg.lineStyle(2.8, bCfg.accentColor, 0.9);
      bg.strokeEllipse(tower.x, tower.y + 15, 90, 40);
      bg.lineStyle(1.8, COLORS.GOLD_SEAL, 0.92);
      bg.strokeEllipse(tower.x, tower.y + 15, 100, 46);

      if (tower.branchId === 'fan_feilian' && tower.skillLevels[1] > 0) {
        bg.lineStyle(1.5, COLORS.CELADON, 0.32);
        bg.strokeCircle(tower.x, tower.y, this.getTowerStats(tower).range);
      }
      if (tower.branchId === 'guqin_fuxi' && tower.skillLevels[0] > 0) {
        bg.lineStyle(1.5, COLORS.GOLD_SEAL, 0.32);
        bg.strokeCircle(tower.x, tower.y, this.getTowerStats(tower).range);
      }
      if (tower.branchId === 'seal_yangjian' && tower.skillLevels[1] > 0) {
        og.lineStyle(1.6, COLORS.GOLD_SEAL, 0.65);
        og.strokeCircle(tower.x, tower.y - 6, 44);
      }
    }

    const lb = tower.levelBadge;
    lb.clear();
    const pipY = tower.y + 30;
    if (tower.level < 4) {
      const pipSpacing = 11;
      const startX = tower.x - ((tower.level - 1) * pipSpacing) / 2;
      for (let i = 0; i < tower.level; i++) {
        lb.fillStyle(0xf6efe2, 0.96);
        lb.fillCircle(startX + i * pipSpacing, pipY, 4.5);
        lb.fillStyle(COLORS.VERMILION, 0.96);
        lb.fillCircle(startX + i * pipSpacing, pipY, 3.2);
      }
    } else {
      const bCfg = TOWER_BRANCH_CONFIGS[tower.branchId!];
      lb.fillStyle(0xf6efe2, 0.98);
      lb.fillRoundedRect(tower.x - 24, pipY - 6, 48, 12, 6);
      lb.lineStyle(1.5, bCfg.accentColor, 0.95);
      lb.strokeRoundedRect(tower.x - 24, pipY - 6, 48, 12, 6);

      lb.fillStyle(COLORS.VERMILION, 1);
      lb.fillTriangle(tower.x, pipY - 4.5, tower.x + 4.5, pipY, tower.x, pipY + 4.5);
      lb.fillTriangle(tower.x, pipY - 4.5, tower.x - 4.5, pipY, tower.x, pipY + 4.5);

      for (let s0 = 0; s0 < 2; s0++) {
        const active = s0 < tower.skillLevels[0];
        lb.fillStyle(active ? COLORS.GOLD_SEAL : COLORS.INK_LIGHT, active ? 1 : 0.35);
        lb.fillCircle(tower.x - 16 + s0 * 6, pipY, 2.5);
      }
      for (let s1 = 0; s1 < 2; s1++) {
        const active = s1 < tower.skillLevels[1];
        lb.fillStyle(active ? COLORS.CELADON : COLORS.INK_LIGHT, active ? 1 : 0.35);
        lb.fillCircle(tower.x + 10 + s1 * 6, pipY, 2.5);
      }
    }
  }

  // --- Active Player Skills ---

  public activateSkill(skill: SkillType | null): void {
    this.audio?.unlockAndStartBgm();
    if (skill === null || this.activeSkill === skill) {
      this.activeSkill = null;
      this.skillPreviewGfx?.clear();
      this.emitHud();
      return;
    }
    if (this.screen !== 'playing') return;
    if (this.hasTribulation('seal_arts')) {
      this.vfx.spawnFloatingText(
        this.levelCfg.worldWidth / 2,
        this.levelCfg.worldHeight - 105,
        '天劫【禁绝墨术】生效 · 全局墨术已封印',
        '#C83C2B',
        15
      );
      return;
    }
    if (this.skillCooldowns[skill] > 0.01) {
      this.vfx.spawnFloatingText(
        this.levelCfg.worldWidth / 2,
        this.levelCfg.worldHeight - 105,
        `${SKILL_CONFIGS[skill].name} 冷却中`,
        '#C83C2B',
        15
      );
      return;
    }

    this.closeMenu();
    this.heroMoveMode = false;
    this.activeSkill = skill;
    this.audio?.playClick();
    this.drawSkillPreview();
    this.emitHud();
  }

  private getSkillMaxCooldown(skill: SkillType): number {
    const base = SKILL_CONFIGS[skill].cooldown;
    const scrollMult = this.hasScroll('swift_edict') ? 0.5 : 1;
    return Math.max(3, Number((base * this.metaBonuses.globalSkillCdMult * scrollMult).toFixed(1)));
  }

  private findNearestPathPoint(x: number, y: number): { x: number; y: number; angle: number; dist: number } {
    const airOnlySet = new Set(this.levelCfg.airOnlyPaths ?? []);
    let best = { x, y, angle: 0, dist: Infinity };
    this.roads.forEach((road, idx) => {
      if (airOnlySet.has(idx)) return;
      const res = road.getNearestSample(x, y);
      if (res.distance < best.dist) {
        best = { x: res.sample.x, y: res.sample.y, angle: res.sample.angle, dist: res.distance };
      }
    });
    return best;
  }

  private drawSkillPreview(): void {
    const g = this.skillPreviewGfx;
    g.clear();
    if (!this.isTacticalInteractive()) return;

    const px = this.pointerWorldX;
    const py = this.pointerWorldY;

    if (this.rallyTowerId !== null) {
      const tower = this.towers.find((t) => t.id === this.rallyTowerId);
      if (!tower) return;
      const stats = this.getTowerStats(tower);
      const nearest = this.findNearestPathPoint(px, py);
      const distFromTower = Phaser.Math.Distance.Between(tower.x, tower.y, nearest.x, nearest.y);
      const valid = distFromTower <= stats.range + 28 && nearest.dist <= 120;
      const cx = valid ? nearest.x : px;
      const cy = valid ? nearest.y : py;
      const col = valid ? COLORS.VERMILION : COLORS.INK_LIGHT;

      g.lineStyle(1.8, col, valid ? 0.65 : 0.3);
      g.beginPath();
      g.moveTo(tower.x, tower.y);
      g.lineTo(cx, cy);
      g.strokePath();

      g.fillStyle(col, valid ? 0.16 : 0.08);
      g.fillCircle(cx, cy, 26);
      g.lineStyle(2.2, col, valid ? 0.92 : 0.45);
      g.strokeCircle(cx, cy, 26);

      // Preview mini vermilion flag
      g.lineStyle(2, COLORS.INK_DEEP, valid ? 0.9 : 0.4);
      g.beginPath();
      g.moveTo(cx, cy + 6);
      g.lineTo(cx, cy - 18);
      g.strokePath();
      g.fillStyle(col, valid ? 0.95 : 0.45);
      g.beginPath();
      g.moveTo(cx, cy - 18);
      g.lineTo(cx + 15, cy - 13);
      g.lineTo(cx, cy - 8);
      g.closePath();
      g.fillPath();
      return;
    }

    if (this.heroMoveMode && this.hero && this.hero.alive) {
      const nearest = this.findNearestPathPoint(px, py);
      const valid = nearest.dist <= 110;
      const cx = valid ? nearest.x : px;
      const cy = valid ? nearest.y : py;
      const col = valid ? HERO_CONFIGS[this.hero.id].accentColor : COLORS.INK_LIGHT;

      // Dashed line from hero to target
      g.lineStyle(2, col, valid ? 0.65 : 0.3);
      g.beginPath();
      g.moveTo(this.hero.x, this.hero.y);
      g.lineTo(cx, cy);
      g.strokePath();

      g.fillStyle(col, valid ? 0.18 : 0.08);
      g.fillCircle(cx, cy, 34);
      g.lineStyle(2.4, valid ? COLORS.VERMILION : COLORS.INK_LIGHT, valid ? 0.9 : 0.45);
      g.strokeCircle(cx, cy, 34);
      g.lineStyle(1.5, COLORS.GOLD_SEAL, valid ? 0.85 : 0.3);
      g.strokeCircle(cx, cy, 20);
      return;
    }

    if (!this.activeSkill || this.screen !== 'playing') return;

    if (this.activeSkill === 'summon') {
      const nearest = this.findNearestPathPoint(px, py);
      const valid = nearest.dist <= 75;
      const cx = valid ? nearest.x : px;
      const cy = valid ? nearest.y : py;
      const col = valid ? COLORS.CELADON : COLORS.INK_LIGHT;
      const borderCol = valid ? COLORS.VERMILION : COLORS.INK_LIGHT;

      g.fillStyle(col, valid ? 0.16 : 0.08);
      g.fillCircle(cx, cy, 44);
      g.lineStyle(2.4, borderCol, valid ? 0.85 : 0.45);
      g.strokeCircle(cx, cy, 44);

      const count = 2 + this.metaBonuses.extraSummonCount;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const ox = cx + Math.cos(ang) * 16;
        const oy = cy + Math.sin(ang) * 14;
        g.fillStyle(COLORS.INK_DEEP, valid ? 0.72 : 0.3);
        g.fillCircle(ox, oy, 7);
        g.lineStyle(1.6, COLORS.VERMILION, valid ? 0.9 : 0.35);
        g.strokeCircle(ox, oy, 11);
      }
    } else if (this.activeSkill === 'thunder') {
      const r = SKILL_CONFIGS.thunder.radius ?? 148;
      g.fillStyle(COLORS.VERMILION, 0.11);
      g.fillCircle(px, py, r);

      const segs = 40;
      g.lineStyle(2.8, COLORS.VERMILION, 0.82);
      for (let i = 0; i < segs; i += 2) {
        const a0 = (i / segs) * Math.PI * 2 + this.ambientTime * 0.4;
        const a1 = ((i + 1) / segs) * Math.PI * 2 + this.ambientTime * 0.4;
        g.beginPath();
        g.arc(px, py, r, a0, a1, false);
        g.strokePath();
      }
      g.lineStyle(1.6, COLORS.INK_DEEP, 0.55);
      g.strokeCircle(px, py, r * 0.45);

      g.lineStyle(2, COLORS.VERMILION, 0.85);
      g.beginPath();
      g.moveTo(px - 14, py);
      g.lineTo(px + 14, py);
      g.moveTo(px, py - 14);
      g.lineTo(px, py + 14);
      g.strokePath();
    }
  }

  public castSkill(skill: SkillType, worldX: number, worldY: number, isFreeOracle = false): boolean {
    if (this.screen !== 'playing') return false;
    if (!isFreeOracle && this.hasTribulation('seal_arts')) return false;
    if (!isFreeOracle && this.skillCooldowns[skill] > 0.01) return false;

    if (skill === 'summon') {
      const nearest = this.findNearestPathPoint(worldX, worldY);
      if (nearest.dist > 75) {
        this.vfx.spawnFloatingText(worldX, worldY - 22, '请点击地面墨道释放', '#C83C2B', 14);
        return false;
      }

      const cfg = SKILL_CONFIGS.summon;
      if (!isFreeOracle) {
        this.skillCooldowns.summon = this.getSkillMaxCooldown('summon');
      }
      this.activeSkill = null;
      this.skillPreviewGfx.clear();

      const count = 2 + this.metaBonuses.extraSummonCount;
      this.vfx.spawnSwordsmanSummon(nearest.x, nearest.y);
      this.vfx.spawnFloatingText(
        nearest.x,
        nearest.y - 44,
        count >= 3 ? `点墨成兵·${count}剑！` : '点墨成兵！',
        '#C83C2B',
        16
      );
      this.audio?.playSkillSummon();

      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        this.spawnSwordsman(
          nearest.x + Math.cos(ang) * 16,
          nearest.y + Math.sin(ang) * 14,
          cfg.summonDuration ?? 12
        );
      }

      this.emitHud();
      return true;
    }

    if (skill === 'thunder') {
      const cfg = SKILL_CONFIGS.thunder;
      const radius = cfg.radius ?? 148;
      const damage = Math.round((cfg.damage ?? 260) * this.metaBonuses.globalDamageMult);
      const stunDur = (cfg.stunDuration ?? 2.0) * this.metaBonuses.ccDurationMult;

      if (!isFreeOracle) {
        this.skillCooldowns.thunder = this.getSkillMaxCooldown('thunder');
        this.activeSkill = null;
        this.skillPreviewGfx.clear();
      }

      this.audio?.playHeavenlyThunder();
      this.vfx.spawnFloatingText(
        worldX,
        worldY - 56,
        isFreeOracle ? '天降神谕 · 泼墨天降！' : '泼墨天降！',
        '#C83C2B',
        18
      );

      this.vfx.spawnHeavenlyThunder(worldX, worldY, radius, () => {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const d = Phaser.Math.Distance.Between(worldX, worldY, e.x, e.y);
          if (d <= radius) {
            if (e.type === 'jiuwei') this.revealJiuwei(e);
            e.stunTimer = Math.max(e.stunTimer, stunDur);
            this.damageEnemy(e, damage, { ignoreArmor: true });
          }
        }
      });

      this.emitHud();
      return true;
    }

    return false;
  }

  private spawnSwordsman(x: number, y: number, duration: number): void {
    const mult = this.getSummonStatMult();
    this.spawnAllyUnit({
      kind: 'swordsman',
      x,
      y,
      hp: Math.round(150 * mult),
      damage: Math.round(24 * mult),
      duration,
      permanent: false,
      patrolRadius: 68,
    });
  }

  private getAllyBaseTint(kind: AllyUnitKind): number | null {
    if (kind === 'puppet') return 0x4b5c62;
    if (kind === 'paper') return 0xd85a46;
    if (kind === 'daobing') return 0x4e8c78;
    if (kind === 'monkey') return 0xe5a230;
    if (kind === 'hound') return 0xb8863c;
    return null;
  }

  private spawnAllyUnit(opts: {
    kind: AllyUnitKind;
    x: number;
    y: number;
    hp: number;
    damage: number;
    duration: number;
    permanent?: boolean;
    ownerTowerId?: number;
    patrolRadius?: number;
    wukongHavocLv?: number;
  }): void {
    const {
      kind,
      x,
      y,
      hp,
      damage,
      duration,
      permanent = false,
      ownerTowerId,
      patrolRadius = 72,
      wukongHavocLv = 0,
    } = opts;
    const auraGfx = this.add.graphics();
    auraGfx.setDepth(18);

    const texKey = kind === 'tiger' ? 'unit_ink_tiger' : 'unit_swordsman';
    const sprite = this.add.image(x, y - 10, texKey);
    const dispSize =
      kind === 'tiger'
        ? 58
        : kind === 'monkey'
        ? 56
        : kind === 'hound'
        ? 50
        : kind === 'puppet'
        ? 48
        : kind === 'daobing'
        ? 52
        : 54;
    sprite.setDisplaySize(dispSize, dispSize);
    sprite.setDepth(21 + Math.floor(y / 60));
    sprite.setFlipX(kind !== 'tiger');

    const baseTint = this.getAllyBaseTint(kind);
    if (baseTint !== null) {
      sprite.setTint(baseTint);
    }

    const hpBar = this.add.graphics();
    hpBar.setDepth(33);

    const unit: SwordsmanEntity = {
      id: this.nextEntityId++,
      kind,
      dispSize,
      ownerTowerId,
      permanent,
      x,
      y,
      homeX: x,
      homeY: y,
      patrolRadius,
      wukongHavocLv,
      hp,
      maxHp: hp,
      lifeRemaining: duration,
      maxLife: duration,
      damage,
      attackCooldown: 0.25,
      hitFlashTimer: 0,
      facingLeft: kind !== 'tiger',
      moveBobPhase: Math.random() * Math.PI * 2,
      prevMoveSin: 0,
      attackAnimTimer: 0,
      attackAnimDuration: 0.26,
      attackAimAngle: 0,
      engagedEnemyIds: [],
      alive: true,
      sprite,
      hpBar,
      auraGfx,
    };

    const targetScale = sprite.scaleX;
    sprite.setScale(targetScale * 0.4);
    sprite.setAlpha(0.2);
    this.tweens.add({
      targets: sprite,
      scale: targetScale,
      alpha: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });

    this.swordsmen.push(unit);
  }

  private maintainYangjianTroops(tower: TowerEntity, immediate = false): void {
    if (tower.branchId !== 'seal_yangjian') return;
    const lv = tower.skillLevels[0]; // 哮天巡阵
    if (lv <= 0) return;

    const mult = this.metaBonuses.summonStatMult;
    const aliveOwned = this.swordsmen.filter(
      (s) => s.alive && (s.kind === 'hound' || s.kind === 'paper') && s.ownerTowerId === tower.id
    );
    const maxCount = 2 + Math.min(1, this.metaBonuses.extraSummonCount);
    const desiredHp = Math.round((lv >= 2 ? 390 : 260) * mult);
    const desiredDmg = Math.round((lv >= 2 ? 54 : 34) * mult);

    if (immediate) {
      for (const s of aliveOwned) {
        if (s.maxHp < desiredHp) {
          s.maxHp = desiredHp;
          s.hp = desiredHp;
          s.damage = desiredDmg;
        }
      }
    }

    if (aliveOwned.length >= maxCount) return;

    const anchor = tower.rallyPoint
      ? this.findNearestPathPoint(tower.rallyPoint.x, tower.rallyPoint.y)
      : this.findNearestPathPoint(tower.x, tower.y);
    const nx = -Math.sin(anchor.angle);
    const ny = Math.cos(anchor.angle);
    const tx = Math.cos(anchor.angle);
    const ty = Math.sin(anchor.angle);
    const slots = [
      { x: anchor.x + nx * 14 - tx * 14, y: anchor.y + ny * 14 - ty * 14 },
      { x: anchor.x - nx * 14 + tx * 14, y: anchor.y - ny * 14 + ty * 14 },
      { x: anchor.x + tx * 24, y: anchor.y + ty * 24 },
    ];

    const toSpawn = immediate ? maxCount - aliveOwned.length : 1;
    for (let k = 0; k < toSpawn; k++) {
      const slotIdx = (aliveOwned.length + k) % slots.length;
      const pt = slots[slotIdx];
      this.spawnAllyUnit({
        kind: slotIdx === 0 ? 'hound' : 'paper',
        ownerTowerId: tower.id,
        permanent: true,
        x: pt.x,
        y: pt.y,
        hp: desiredHp,
        damage: desiredDmg,
        duration: 9999,
        patrolRadius: 95,
      });
      this.vfx.spawnSwordsmanSummon(pt.x, pt.y);
    }
    if (immediate) {
      this.vfx.spawnFloatingText(anchor.x, anchor.y - 38, '哮天巡阵！', '#C83C2B', 14);
    }
  }

  private maintainBarracksSoldiers(tower: TowerEntity, immediate = false): void {
    if (tower.type !== 'altar') return;
    if (tower.branchId === 'altar_houyi') return; // 后羿 is a long-range sniper, no melee barracks

    const stats = this.getTowerStats(tower);
    const isWukong = tower.branchId === 'altar_wukong';
    const cloneLv = isWukong ? tower.skillLevels[0] : 0;
    const havocLv = isWukong ? tower.skillLevels[1] : 0;
    const mult = this.metaBonuses.summonStatMult;

    const baseCount = stats.soldierCount ?? 2;
    const maxCount = baseCount + (this.metaBonuses.extraSummonCount > 0 ? 1 : 0);
    const baseHp = isWukong ? (cloneLv >= 2 ? 680 : cloneLv === 1 ? 520 : 380) : stats.soldierHp ?? 180;
    const baseDmg = isWukong ? (cloneLv >= 2 ? 105 : cloneLv === 1 ? 76 : 56) : stats.soldierDamage ?? 24;
    const desiredHp = Math.round(baseHp * mult);
    const desiredDmg = Math.round(baseDmg * mult);
    const unitKind: AllyUnitKind = isWukong ? 'monkey' : 'daobing';

    const aliveOwned = this.swordsmen.filter(
      (s) => s.alive && s.permanent && s.ownerTowerId === tower.id
    );

    if (immediate) {
      for (const s of aliveOwned) {
        s.maxHp = Math.max(s.maxHp, desiredHp);
        s.hp = Math.min(s.maxHp, Math.max(s.hp, desiredHp));
        s.damage = Math.max(s.damage, desiredDmg);
        s.wukongHavocLv = havocLv;
      }
    }

    if (aliveOwned.length >= maxCount) return;

    const anchor = tower.rallyPoint
      ? this.findNearestPathPoint(tower.rallyPoint.x, tower.rallyPoint.y)
      : this.findNearestPathPoint(tower.x, tower.y);
    const nx = -Math.sin(anchor.angle);
    const ny = Math.cos(anchor.angle);
    const tx = Math.cos(anchor.angle);
    const ty = Math.sin(anchor.angle);
    const slots = [
      { x: anchor.x + nx * 16 - tx * 16, y: anchor.y + ny * 16 - ty * 16 },
      { x: anchor.x - nx * 16 + tx * 16, y: anchor.y - ny * 16 + ty * 16 },
      { x: anchor.x + tx * 28, y: anchor.y + ty * 28 },
      { x: anchor.x - tx * 28, y: anchor.y - ty * 28 },
    ];

    const toSpawn = immediate ? maxCount - aliveOwned.length : 1;
    for (let k = 0; k < toSpawn; k++) {
      const slotIdx = (aliveOwned.length + k) % slots.length;
      const pt = slots[slotIdx];
      this.spawnAllyUnit({
        kind: unitKind,
        ownerTowerId: tower.id,
        permanent: true,
        x: pt.x,
        y: pt.y,
        hp: desiredHp,
        damage: desiredDmg,
        duration: 9999,
        patrolRadius: isWukong ? 135 : 112,
        wukongHavocLv: havocLv,
      });
      this.vfx.spawnSwordsmanSummon(pt.x, pt.y);
    }
    if (immediate) {
      this.vfx.spawnFloatingText(
        anchor.x,
        anchor.y - 40,
        isWukong ? '身外化身 · 猴兵出击！' : '聚灵召道兵！',
        isWukong ? '#D89028' : '#4E8C78',
        14
      );
    }
  }

  private updateSwordsmen(dt: number): void {
    let anyRemoved = false;
    const wanlingExplode = this.isWanlingActive();

    for (let i = this.swordsmen.length - 1; i >= 0; i--) {
      const s = this.swordsmen[i];
      if (!s.alive) {
        this.swordsmen.splice(i, 1);
        continue;
      }

      if (!s.permanent) {
        s.lifeRemaining -= dt;
      } else if (s.engagedEnemyIds.length === 0 && s.hp < s.maxHp) {
        s.hp = Math.min(s.maxHp, s.hp + (s.kind === 'monkey' ? 32 : 20) * dt);
      }

      if (s.hitFlashTimer > 0) {
        s.hitFlashTimer = Math.max(0, s.hitFlashTimer - dt);
        if (s.hitFlashTimer === 0) {
          const baseTint = this.getAllyBaseTint(s.kind);
          if (baseTint !== null) {
            s.sprite.setTint(baseTint).setTintMode(Phaser.TintModes.MULTIPLY);
          } else {
            s.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
          }
        }
      }

      if (s.attackAnimTimer > 0) {
        s.attackAnimTimer = Math.max(0, s.attackAnimTimer - dt);
      }

      // Expire or die -> dissolve in ink (+ 万灵护法 summon self-destruct!)
      if ((!s.permanent && s.lifeRemaining <= 0) || s.hp <= 0) {
        this.releaseSwordsmanEnemies(s);
        s.alive = false;
        if (wanlingExplode) {
          const blastR = 115;
          const blastDmg = Math.round(s.maxHp * 0.65 + 75);
          this.vfx.spawnTowerRecycleBlast(s.x, s.y, blastR);
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (Phaser.Math.Distance.Between(s.x, s.y, e.x, e.y) <= blastR) {
              this.damageEnemy(e, blastDmg, { trueDamage: true });
            }
          }
        } else {
          this.vfx.spawnInkBloom(s.x, s.y, 0.72);
        }
        s.sprite.destroy();
        s.hpBar.destroy();
        s.auraGfx.destroy();
        this.swordsmen.splice(i, 1);
        anyRemoved = true;
        continue;
      }

      // Prune dead, stealthed, flying, or out-of-range engaged enemies
      s.engagedEnemyIds = s.engagedEnemyIds.filter((eid) => {
        const e = this.enemies.find((en) => en.id === eid && en.alive);
        if (!e || e.isFlying || e.stealthed) {
          if (e && e.blockedById === s.id) e.blockedById = null;
          return false;
        }
        const d = Phaser.Math.Distance.Between(s.x, s.y, e.x, e.y);
        if (d > 82) {
          if (e.blockedById === s.id) e.blockedById = null;
          return false;
        }
        return true;
      });

      // Patrol & intercept movement for barracks / monkey / hound units when idle
      const maxEngage = s.kind === 'monkey' ? 3 : 2;
      let isMoving = false;
      if (s.engagedEnemyIds.length === 0 && s.patrolRadius > 0) {
        let chaseTarget: EnemyEntity | null = null;
        let bestDist = s.patrolRadius;
        for (const e of this.enemies) {
          if (!e.alive || e.isFlying || e.stealthed || e.blockedById !== null) continue;
          const dHome = Phaser.Math.Distance.Between(s.homeX, s.homeY, e.x, e.y);
          if (dHome <= bestDist) {
            bestDist = dHome;
            chaseTarget = e;
          }
        }
        const destX = chaseTarget ? chaseTarget.x : s.homeX;
        const destY = chaseTarget ? chaseTarget.y : s.homeY;
        const distToDest = Phaser.Math.Distance.Between(s.x, s.y, destX, destY);
        if (distToDest > 8) {
          isMoving = true;
          const moveSpeed = s.kind === 'monkey' ? 115 : s.kind === 'hound' ? 125 : 88;
          const step = Math.min(distToDest, moveSpeed * dt);
          const ang = Math.atan2(destY - s.y, destX - s.x);
          s.x += Math.cos(ang) * step;
          s.y += Math.sin(ang) * step;
          if (Math.cos(ang) < -0.05) s.facingLeft = true;
          else if (Math.cos(ang) > 0.05) s.facingLeft = false;
          s.moveBobPhase += dt * 14;
          const curSin = Math.sin(s.moveBobPhase);
          if (s.prevMoveSin * curSin <= 0 && s.prevMoveSin !== 0) {
            this.vfx.spawnFootstepInkDust(s.x, s.y + 12, 0.7);
          }
          s.prevMoveSin = curSin;
        } else {
          s.prevMoveSin = 0;
        }
      }

      // Engage unblocked ground, non-stealthed enemies within 60px
      if (s.engagedEnemyIds.length < maxEngage) {
        for (const e of this.enemies) {
          if (s.engagedEnemyIds.length >= maxEngage) break;
          if (!e.alive || e.blockedById !== null || e.isFlying || e.stealthed) continue;
          const d = Phaser.Math.Distance.Between(s.x, s.y, e.x, e.y);
          if (d <= 60) {
            e.blockedById = s.id;
            s.engagedEnemyIds.push(e.id);
          }
        }
      }

      // Melee attack engaged enemy
      s.attackCooldown -= dt;
      if (s.engagedEnemyIds.length > 0 && s.attackCooldown <= 0) {
        const target = this.enemies.find((en) => en.id === s.engagedEnemyIds[0] && en.alive);
        if (target) {
          const baseCd =
            s.kind === 'tiger'
              ? 0.54
              : s.kind === 'monkey'
              ? 0.56
              : s.kind === 'hound'
              ? 0.58
              : s.kind === 'paper'
              ? 0.65
              : 0.72;
          // 天庭战神羁绊：召唤兵攻速 +50%
          const finalCd = this.hasBond('bond_tianting') ? baseCd / 1.5 : baseCd;
          s.attackCooldown = finalCd;
          const ang = Math.atan2(target.y - s.y, target.x - s.x);
          if (Math.cos(ang) < -0.05) s.facingLeft = true;
          else if (Math.cos(ang) > 0.05) s.facingLeft = false;
          s.attackAimAngle = ang;
          s.attackAnimDuration = Math.min(0.26, finalCd * 0.68);
          s.attackAnimTimer = s.attackAnimDuration;

          const hitX = (s.x + target.x) * 0.5;
          const hitY = (s.y + target.y) * 0.5 - 6;
          this.vfx.spawnSwordSlash(hitX, hitY, ang);
          this.vfx.spawnMeleeClashSparks(
            hitX,
            hitY,
            ang,
            s.kind === 'monkey' ? COLORS.GOLD_SEAL : s.kind === 'daobing' ? COLORS.JADE_SPIRIT : COLORS.VERMILION
          );
          this.audio?.playSwordSlash();

          // If monkey clone belongs to Wukong tower, pulse Wukong's heroic stance
          if (s.kind === 'monkey' && s.ownerTowerId !== undefined) {
            const ownerTower = this.towers.find((t) => t.id === s.ownerTowerId);
            if (ownerTower && ownerTower.attackAnimTimer <= 0) {
              this.triggerTowerAttackAnim(ownerTower, target.x, target.y, 'wukong_pulse', 0.24);
            }
          }

          const ownerTower =
            s.ownerTowerId !== undefined ? this.towers.find((t) => t.id === s.ownerTowerId) : undefined;
          const isHeroSummon = s.kind === 'tiger';

          // 孙悟空猴兵「大闹天宫」: AoE golden cudgel crit + stun
          const havocLv = s.wukongHavocLv ?? 0;
          const havocChance = havocLv >= 2 ? 0.48 : havocLv === 1 ? 0.3 : 0;
          if (s.kind === 'monkey' && havocChance > 0 && Math.random() <= havocChance) {
            const slamR = havocLv >= 2 ? 105 : 80;
            const slamDmg = s.damage * (havocLv >= 2 ? 2.8 : 2.2);
            const stunDur = (havocLv >= 2 ? 1.1 : 0.7) * this.metaBonuses.ccDurationMult;
            this.vfx.spawnWukongCudgelSlam(target.x, target.y, slamR);
            for (const e of this.enemies) {
              if (!e.alive || e.isFlying) continue;
              if (Phaser.Math.Distance.Between(target.x, target.y, e.x, e.y) <= slamR) {
                const eCfg = ENEMY_CONFIGS[e.type];
                e.stunTimer = Math.max(e.stunTimer, stunDur * (1 - eCfg.stunResist));
                this.damageEnemy(e, slamDmg, {
                  isCrit: e.id === target.id,
                  impactAngle: ang,
                  sourceTower: ownerTower,
                  fromHero: isHeroSummon,
                });
              }
            }
          } else {
            this.damageEnemy(target, s.damage, {
              impactAngle: ang,
              sourceTower: ownerTower,
              fromHero: isHeroSummon,
            });
            // 大闹天宫羁绊：悟空分身普攻附带范围溅射伤害
            if (s.kind === 'monkey' && this.hasBond('bond_tiangong')) {
              const splashR = 82;
              const splashDmg = Math.round(s.damage * 0.58);
              this.vfx.spawnInkBloom(target.x, target.y, 0.55);
              for (const other of this.enemies) {
                if (!other.alive || other.id === target.id || other.isFlying) continue;
                if (Phaser.Math.Distance.Between(target.x, target.y, other.x, other.y) <= splashR) {
                  this.damageEnemy(other, splashDmg, {
                    impactAngle: ang,
                    sourceTower: ownerTower,
                    fromHero: isHeroSummon,
                  });
                }
              }
            }
          }
        }
      }

      // Apply lively breathing idle, walking bounce, and melee dash-lunge + recoil transform
      const baseSX = s.dispSize / Math.max(1, s.sprite.frame.width);
      const baseSY = s.dispSize / Math.max(1, s.sprite.frame.height);
      const idleSin = Math.sin(this.ambientTime * 3.6 + s.id * 1.1);
      let ox = 0;
      let oy = idleSin * 1.6;
      let rot = idleSin * 0.03;
      let mx = 1 - idleSin * 0.025;
      let my = 1 + idleSin * 0.03;

      if (isMoving) {
        const hop = Math.abs(Math.sin(s.moveBobPhase));
        oy = -hop * 7.5;
        rot = Math.sin(s.moveBobPhase) * 0.11;
        const sq = (hop - 0.45) * 0.2;
        mx = 1 - sq * 0.7;
        my = 1 + sq;
      }

      if (s.attackAnimTimer > 0 && s.attackAnimDuration > 0) {
        const p = 1 - s.attackAnimTimer / s.attackAnimDuration;
        const cosA = Math.cos(s.attackAimAngle);
        const sinA = Math.sin(s.attackAimAngle);
        const dirSign = cosA >= 0 ? 1 : -1;
        if (p < 0.22) {
          // Wind-up crouch back
          const w = p / 0.22;
          ox -= cosA * 5.5 * w;
          oy -= sinA * 3.5 * w;
          rot -= dirSign * 0.24 * w;
          mx *= 1 + 0.1 * w;
          my *= 1 - 0.1 * w;
        } else if (p < 0.56) {
          // Rapid dash lunge forward
          const l = Math.sin(((p - 0.22) / 0.34) * Math.PI);
          ox += cosA * 16.5 * l;
          oy += sinA * 11 * l - 4.5 * l;
          rot += dirSign * 0.34 * l;
          mx *= 1 + 0.16 * l;
          my *= 1 - 0.1 * l;
        } else {
          // Elastic recoil settle
          const r = 1 - (p - 0.56) / 0.44;
          ox -= cosA * 2.5 * r;
          rot -= dirSign * 0.08 * r;
        }
      }

      s.sprite.setFlipX(s.facingLeft);
      s.sprite.setPosition(s.x + ox, s.y - 10 + oy);
      s.sprite.setScale(baseSX * mx, baseSY * my);
      s.sprite.setRotation(rot);
      s.sprite.setDepth(21 + Math.floor(s.y / 60));

      if (!s.permanent && s.lifeRemaining < 1.2) {
        s.sprite.setAlpha(Math.max(0.25, s.lifeRemaining / 1.2));
      }

      // Draw unit aura, HP bar & optional duration bar
      const ag = s.auraGfx;
      ag.clear();
      const auraCol =
        s.kind === 'tiger'
          ? COLORS.GOLD_SEAL
          : s.kind === 'monkey'
          ? COLORS.GOLD_SEAL
          : s.kind === 'hound'
          ? COLORS.AMBER_FLAME
          : s.kind === 'daobing'
          ? COLORS.JADE_SPIRIT
          : s.kind === 'paper'
          ? COLORS.VERMILION
          : s.kind === 'puppet'
          ? COLORS.INDIGO_SWAMP
          : COLORS.CELADON;
      ag.fillStyle(COLORS.INK_DEEP, 0.14);
      ag.fillEllipse(s.x, s.y + 15, 40, 16);
      ag.lineStyle(1.6, auraCol, 0.72);
      ag.strokeEllipse(s.x, s.y + 15, 44, 18);

      const hb = s.hpBar;
      hb.clear();
      const barW = 36;
      const bx = s.x - barW / 2;
      const by = s.y - 36 + oy * 0.5;
      const hpRatio = Phaser.Math.Clamp(s.hp / s.maxHp, 0, 1);

      hb.fillStyle(0xf5efe2, 0.92);
      hb.fillRect(bx - 1, by - 1, barW + 2, 6);
      hb.fillStyle(COLORS.INK_DEEP, 0.25);
      hb.fillRect(bx, by, barW, 4);
      hb.fillStyle(auraCol, 0.95);
      hb.fillRect(bx, by, barW * hpRatio, 4);

      if (!s.permanent) {
        const lifeRatio = Phaser.Math.Clamp(s.lifeRemaining / s.maxLife, 0, 1);
        hb.fillStyle(COLORS.INK_DEEP, 0.22);
        hb.fillRect(bx, by + 5, barW, 2.5);
        hb.fillStyle(COLORS.GOLD_SEAL, 0.9);
        hb.fillRect(bx, by + 5, barW * lifeRatio, 2.5);
      }
    }

    if (anyRemoved) this.emitHud();
  }

  private releaseSwordsmanEnemies(s: SwordsmanEntity): void {
    for (const eid of s.engagedEnemyIds) {
      const e = this.enemies.find((en) => en.id === eid);
      if (e && e.blockedById === s.id) {
        e.blockedById = null;
      }
    }
    s.engagedEnemyIds = [];
  }

  // --- Level, Wave & Lifecycle Controls ---

  public selectLevel(levelId: number, autoPlay = true, force = false): boolean {
    if (levelId === ENDLESS_LEVEL_ID) {
      this.startEndless();
      return true;
    }
    const target = LEVELS.find((l) => l.id === levelId);
    if (!target || (!force && !this.unlockedLevels.includes(levelId))) return false;

    this.audio?.unlockAndStartBgm();
    this.audio?.playClick();
    this.currentLevelId = levelId;
    this.pendingStartPlaying = autoPlay;
    this.scene.restart();
    return true;
  }

  public startEndless(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playClick();
    this.currentLevelId = ENDLESS_LEVEL_ID;
    this.pendingStartPlaying = true;
    this.scene.restart();
  }

  public retireEndless(): void {
    if (!this.isEndlessMode()) return;
    if (this.screen !== 'playing' && this.screen !== 'paused') return;
    this.settleEndlessRun();
  }

  private settleEndlessRun(): void {
    const wavesCleared = this.waveActive ? Math.max(0, this.currentWave - 1) : this.currentWave;
    const prevBestWave = this.endlessInitialBestWave;
    const isNewRecord = wavesCleared > prevBestWave;
    if (wavesCleared > (this.metaSave.endlessBestWave ?? 0)) {
      this.metaSave.endlessBestWave = wavesCleared;
    }

    const tribCount = this.metaSave.activeTribulations.length;
    const tribMult = getTribulationCoinMultiplier(this.metaSave.activeTribulations);
    const baseCoinsEarned = calculateEndlessCoins(wavesCleared, 1);
    const coinsEarned = calculateEndlessCoins(wavesCleared, tribMult);
    this.metaSave.ancientCoins += coinsEarned;

    this.lastVictoryReward = {
      levelId: ENDLESS_LEVEL_ID,
      starsEarned: 0,
      prevBestStars: 0,
      newWenxinPoints: 0,
      coinsEarned,
      baseCoinsEarned,
      hpRatioPct: Math.round((this.lives / Math.max(1, this.maxLives)) * 100),
      tribulationCount: tribCount,
      tribulationMult: tribMult,
      isEndless: true,
      wavesCleared,
      prevBestWave,
      isNewRecord,
    };

    this.nightPhaseRemaining = 0;
    this.screen = 'gameover';
    this.closeMenu();
    this.activateSkill(null);
    this.toggleHeroMoveMode(false);
    this.onSpawnPreview?.(null);
    this.persistProgress();
    this.audio?.playResult(wavesCleared >= 5);
    this.emitHud();
  }

  public startGame(levelId?: number): void {
    this.audio?.unlockAndStartBgm();
    if (levelId === ENDLESS_LEVEL_ID) {
      this.startEndless();
      return;
    }
    if (typeof levelId === 'number' && levelId !== this.currentLevelId && this.unlockedLevels.includes(levelId)) {
      this.selectLevel(levelId, true);
      return;
    }
    if (this.screen === 'title') {
      this.screen = 'playing';
      this.audio?.playClick();
      this.emitHud();
    }
  }

  public startNextWave(): void {
    this.callNextWaveEarly();
  }

  public callNextWaveEarly(): number {
    this.audio?.unlockAndStartBgm();
    if (!this.canCallNextWaveNow()) return 0;

    const bonusInk = this.getEarlyCallBonusInk();
    this.closeMenu();
    this.hoveredSpawnPathIndex = null;
    this.onSpawnPreview?.(null);

    if (bonusInk > 0) {
      this.ink += bonusInk;
      this.score += bonusInk * 5;
      for (const m of this.spawnMarkers) {
        if (this.getNextWaveEnemiesForPaths(m.pathIndices).length > 0) {
          this.vfx.spawnFloatingText(m.x + 28, m.y - 26, `提前召怪 +${bonusInk} 墨韵`, '#C83C2B', 15);
          break;
        }
      }
    }

    this.currentWave += 1;
    const waveCfg = this.getWaveConfigForNumber(this.currentWave);
    if (!waveCfg) return bonusInk;
    const baseTime = this.waveActive ? this.waveElapsed : 0;
    this.waveActive = true;
    this.nextWaveCountdown = 0;
    if (baseTime === 0) {
      this.waveElapsed = 0;
      this.spawnQueue = [];
    }

    const numPaths = this.roads.length;
    let altCounter = 0;
    let cursor = baseTime;

    for (const grp of waveCfg.groups) {
      cursor += grp.delayBefore;
      for (let i = 0; i < grp.count; i++) {
        let pathIndex = 0;
        if (typeof grp.pathIndex === 'number') {
          pathIndex = grp.pathIndex % numPaths;
        } else {
          pathIndex = altCounter % numPaths;
          altCounter++;
        }
        this.spawnQueue.push({
          enemyType: grp.enemyType,
          pathIndex,
          spawnTime: cursor + i * grp.interval,
        });
      }
      cursor += grp.count * grp.interval;
    }
    this.spawnQueue.sort((a, b) => a.spawnTime - b.spawnTime);

    this.audio?.playWaveStart();
    this.onWaveBanner?.(waveCfg.title, waveCfg.subtitle);
    this.updateSpawnMarkers();
    this.emitHud();
    return bonusInk;
  }

  public toggleSpeed(): void {
    this.audio?.unlockAndStartBgm();
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : this.speedMultiplier === 2 ? 3 : 1;
    this.audio?.playClick();
    this.emitHud();
  }

  public togglePause(): void {
    this.audio?.unlockAndStartBgm();
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.activateSkill(null);
      this.onSpawnPreview?.(null);
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
    }
    this.audio?.playClick();
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.activateSkill(null);
      this.onSpawnPreview?.(null);
      this.emitHud();
    }
  }

  public resumeGame(): void {
    if (this.screen === 'paused') {
      this.screen = 'playing';
      this.emitHud();
    }
  }

  public toggleMute(): void {
    this.audio?.toggleMute();
    this.emitHud();
  }

  public restartGame(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playClick();
    this.pendingStartPlaying = true;
    this.scene.restart();
  }

  // --- Main Simulation Step ---

  public update(_time: number, delta: number): void {
    const dtRaw = Math.min(delta / 1000, 0.05);
    let simScale = 1;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dtRaw);
      simScale = 0.16; // 0.2s dramatic slow-motion hit-stop on Boss defeat
    }
    this.updateAmbient(dtRaw * simScale);

    if (
      (this.activeSkill && this.screen === 'playing') ||
      ((this.heroMoveMode || this.rallyTowerId !== null) && this.isTacticalInteractive())
    ) {
      this.drawSkillPreview();
    }

    if (this.screen !== 'playing') return;
    this.stepSimulation(dtRaw * this.speedMultiplier * simScale);
  }

  public sim(seconds: number): void {
    const fixedDt = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const step = Math.min(fixedDt, remaining);
      if (this.hitStopTimer > 0) {
        this.hitStopTimer = Math.max(0, this.hitStopTimer - step);
      }
      this.updateAmbient(step);
      if (this.screen === 'playing') {
        this.stepSimulation(step * this.speedMultiplier);
      }
      remaining -= step;
    }
  }

  private updateAmbient(dt: number): void {
    this.ambientTime += dt;
    this.drawPavilionAura(this.ambientTime);
    this.updateSpawnMarkers();
    this.updateDeityAmbientVisuals(dt);

    // Smoothly rotate & pulse hovered or selected Bagua build spots
    const activeSpots = new Set<number>();
    if (this.hoveredSpotId !== null) activeSpots.add(this.hoveredSpotId);
    if (this.selectedSpotId !== null) activeSpots.add(this.selectedSpotId);
    for (const sid of activeSpots) {
      const spot = this.levelCfg.buildSpots.find((s) => s.id === sid);
      const g = this.spotGraphics.get(sid);
      if (spot && g) {
        this.drawSpotCircle(g, spot, true, this.hasTowerAt(sid), this.ambientTime * 0.9);
      }
    }

    const { worldWidth, worldHeight } = this.levelCfg;
    for (const m of this.motes) {
      m.obj.x += m.vx * dt;
      m.obj.y += m.vy * dt + Math.sin(this.ambientTime + m.obj.x * 0.01) * 3 * dt;
      if (m.obj.x > worldWidth + 10) m.obj.x = -10;
      if (m.obj.y < -10) m.obj.y = worldHeight + 10;
      if (m.obj.y > worldHeight + 10) m.obj.y = -10;
    }

    // Translucent ink-wash mist wisps drifting across the scroll
    for (const mist of this.mistLayers) {
      mist.obj.x += mist.vx * dt;
      mist.obj.y = mist.baseY + Math.sin(this.ambientTime * mist.freq + mist.phase) * mist.amp;
      mist.obj.setAlpha(mist.baseA * (0.86 + Math.sin(this.ambientTime * 0.4 + mist.phase) * 0.14));
      if (mist.obj.x > worldWidth + 260) {
        mist.obj.x = -260;
      }
    }

    // Drifting faint-ink pine needle clusters
    for (const leaf of this.pineLeaves) {
      leaf.obj.x += (leaf.vx + Math.sin(this.ambientTime * 1.4 + leaf.swayPhase) * leaf.swayAmp) * dt;
      leaf.obj.y += leaf.vy * dt;
      leaf.obj.rotation += leaf.rotSpeed * dt;
      if (leaf.obj.x > worldWidth + 24 || leaf.obj.y > worldHeight + 24) {
        if (Math.random() < 0.55) {
          leaf.obj.x = Math.random() * worldWidth * 0.85;
          leaf.obj.y = -18;
        } else {
          leaf.obj.x = -18;
          leaf.obj.y = Math.random() * worldHeight * 0.75;
        }
      }
    }
  }

  private updateDeityAmbientVisuals(dt: number): void {
    const t = this.ambientTime;
    for (const tower of this.towers) {
      const g = tower.deityAnimGfx;
      g.clear();

      if (tower.castAnimTimer > 0) {
        tower.castAnimTimer = Math.max(0, tower.castAnimTimer - dt);
      }
      if (tower.attackAnimTimer > 0) {
        tower.attackAnimTimer = Math.max(0, tower.attackAnimTimer - dt);
      }

      const isDeity = tower.level >= 4 && Boolean(tower.branchId);
      const isIllustratedDeity = isDeity && hasDeitySpriteAsset(tower.branchId);
      const isSealed = tower.sealTimer > 0;
      const size = isIllustratedDeity ? 104 : isDeity ? 94 : 66 + (tower.level - 1) * 7;
      const baseSX = size / Math.max(1, tower.sprite.frame.width);
      const baseSY = size / Math.max(1, tower.sprite.frame.height);

      const phase = t * (isDeity ? 2.75 : 2.3) + tower.id * 1.13;
      const breathSin = Math.sin(phase);
      const castFrac = tower.castAnimTimer > 0 ? Math.sin((tower.castAnimTimer / 0.34) * Math.PI) : 0;
      const bobAmp = isSealed ? 0.3 : isIllustratedDeity ? 3.0 : isDeity ? 2.8 : 1.7;
      let ox = 0;
      let oy = breathSin * bobAmp;
      let rot = isSealed ? 0 : Math.sin(phase * 0.65) * (isIllustratedDeity ? 0.028 : isDeity ? 0.025 : 0.018);
      let mx = isSealed ? 1 : 1 - breathSin * (isIllustratedDeity ? 0.024 : isDeity ? 0.026 : 0.022);
      let my = isSealed ? 1 : 1 + breathSin * (isIllustratedDeity ? 0.03 : isDeity ? 0.032 : 0.028);

      const cosA = Math.cos(tower.attackAimAngle);
      const sinA = Math.sin(tower.attackAimAngle);
      const dirSign = cosA >= 0 ? 1 : -1;

      // Predictive pre-windup right before firing (蓄力微缩后仰前摇)
      if (!isSealed && tower.windupProgress > 0.01 && tower.attackAnimTimer <= 0) {
        const w = tower.windupProgress;
        if (isIllustratedDeity) {
          ox -= cosA * 5.5 * w;
          oy -= sinA * 2.5 * w;
          rot -= dirSign * 0.14 * w;
          mx *= 1 - 0.07 * w;
          my *= 1 - 0.05 * w;
        } else if (tower.attackStyle === 'seal_slam') {
          oy -= 15 * w;
          mx *= 1 - 0.1 * w;
          my *= 1 + 0.14 * w;
        } else if (tower.attackStyle === 'fan_sweep') {
          ox -= cosA * 5 * w;
          rot -= dirSign * 0.32 * w;
          mx *= 1 + 0.06 * w;
          my *= 1 - 0.05 * w;
        } else if (tower.attackStyle === 'sword_volley') {
          ox -= cosA * 4 * w;
          rot -= dirSign * 0.12 * w;
          oy -= 3.5 * w;
        } else {
          ox -= cosA * 5.5 * w;
          oy -= sinA * 3 * w;
          rot -= dirSign * 0.2 * w;
          mx *= 1 + 0.07 * w;
          my *= 1 - 0.06 * w;
        }
      }

      // 3-phase Attack Animation: Wind-up -> Rapid Forward Strike -> Elastic Recoil
      if (!isSealed && tower.attackAnimTimer > 0 && tower.attackAnimDuration > 0) {
        const p = 1 - tower.attackAnimTimer / tower.attackAnimDuration; // 0 -> 1
        const style = tower.attackStyle;

        if (isIllustratedDeity) {
          // 8大核心神话人物统一活体打击: 蓄力微缩后仰 → 快速朝目标前倾冲刺放大 → 弹性弹回
          if (p < 0.22) {
            const w = p / 0.22;
            ox -= cosA * 7.5 * w;
            oy -= sinA * 3.5 * w - 2.0 * w;
            rot -= dirSign * 0.16 * w;
            mx *= 1 - 0.09 * w;
            my *= 1 - 0.07 * w;
          } else if (p < 0.58) {
            const s = Math.sin(((p - 0.22) / 0.36) * Math.PI);
            const lunge =
              style === 'nezha_ring' || style === 'wukong_pulse'
                ? 15
                : style === 'fan_sweep' || style === 'seal_slam'
                  ? 13
                  : 12;
            ox += cosA * lunge * s;
            oy += sinA * (lunge * 0.58) * s - 4.5 * s;
            rot += dirSign * 0.22 * s;
            mx *= 1 + 0.19 * s;
            my *= 1 + 0.15 * s;
          } else {
            const tRec = (p - 0.58) / 0.42;
            const bounce = Math.sin(tRec * Math.PI) * (1 - tRec * 0.45);
            ox -= cosA * 4.2 * bounce;
            oy -= sinA * 2.0 * bounce;
            rot -= dirSign * 0.08 * bounce;
            mx *= 1 - 0.05 * bounce;
            my *= 1 + 0.04 * bounce;
          }
        } else if (style === 'seal_slam') {
          // 朱砂印 / 李靖: 高高抬起蓄力 → 猛然重砸地面 → 弹性回弹
          if (p < 0.25) {
            const w = p / 0.25;
            oy -= 18 * w;
            mx *= 1 - 0.12 * w;
            my *= 1 + 0.18 * w;
          } else if (p < 0.56) {
            const s = Math.sin(((p - 0.25) / 0.31) * Math.PI);
            oy += 9 * s;
            mx *= 1 + 0.24 * s;
            my *= 1 - 0.22 * s;
          } else {
            const r = 1 - (p - 0.56) / 0.44;
            oy -= 3 * Math.sin(r * Math.PI);
            mx *= 1 - 0.06 * r;
            my *= 1 + 0.06 * r;
          }
        } else if (style === 'sword_volley') {
          // 吕洞宾 / 后羿: 蓄力微升 → 激射而出人物微后仰 → 回位
          if (p < 0.22) {
            const w = p / 0.22;
            ox += cosA * 4 * w;
            oy -= 4 * w;
            rot += dirSign * 0.1 * w;
          } else if (p < 0.62) {
            const s = Math.sin(((p - 0.22) / 0.4) * Math.PI);
            ox -= cosA * 8.5 * s;
            oy -= sinA * 4 * s;
            rot -= dirSign * 0.22 * s;
            mx *= 1 - 0.06 * s;
            my *= 1 + 0.08 * s;
          } else {
            const r = 1 - (p - 0.62) / 0.38;
            ox += cosA * 2 * r;
            rot += dirSign * 0.05 * r;
          }
        } else if (style === 'fan_sweep') {
          // 水墨扇 / 铁扇公主: 大幅后拉 → 暴力前挥横扫 → 弹性回摆
          if (p < 0.24) {
            const w = p / 0.24;
            ox -= cosA * 7 * w;
            rot -= dirSign * 0.38 * w;
            mx *= 1 + 0.08 * w;
          } else if (p < 0.58) {
            const s = Math.sin(((p - 0.24) / 0.34) * Math.PI);
            ox += cosA * 12 * s;
            oy += sinA * 7 * s;
            rot += dirSign * 0.44 * s;
            mx *= 1 + 0.14 * s;
            my *= 1 - 0.08 * s;
          } else {
            const r = 1 - (p - 0.58) / 0.42;
            ox -= cosA * 3.5 * r;
            rot -= dirSign * 0.14 * r;
          }
        } else if (style === 'brush' || style === 'nezha_ring' || style === 'wukong_pulse') {
          // 狼毫 / 钟馗 / 哪吒 / 悟空: 后仰蓄力 → 迅猛前倾挥击 → 弹回后坐力
          if (p < 0.22) {
            const w = p / 0.22;
            ox -= cosA * 6.5 * w;
            oy -= sinA * 3.5 * w;
            rot -= dirSign * 0.25 * w;
            mx *= 1 - 0.06 * w;
            my *= 1 + 0.08 * w;
          } else if (p < 0.54) {
            const s = Math.sin(((p - 0.22) / 0.32) * Math.PI);
            const lunge = style === 'nezha_ring' ? 14 : 11;
            ox += cosA * lunge * s;
            oy += sinA * (lunge * 0.6) * s - 3 * s;
            rot += dirSign * 0.32 * s;
            mx *= 1 + 0.15 * s;
            my *= 1 - 0.1 * s;
          } else {
            const r = 1 - (p - 0.54) / 0.46;
            ox -= cosA * 4 * r;
            rot -= dirSign * 0.11 * r;
          }
        } else {
          // 端砚池 / 古琴台: 聚气微缩 → 释放膨胀震颤 → 回弹
          if (p < 0.25) {
            const w = p / 0.25;
            oy += 2.5 * w;
            mx *= 1 + 0.08 * w;
            my *= 1 - 0.08 * w;
          } else if (p < 0.58) {
            const s = Math.sin(((p - 0.25) / 0.33) * Math.PI);
            oy -= 6 * s;
            ox += cosA * 4 * s;
            rot += dirSign * 0.14 * s;
            mx *= 1 + 0.12 * s;
            my *= 1 + 0.1 * s;
          } else {
            const r = 1 - (p - 0.58) / 0.42;
            mx *= 1 - 0.04 * r;
            my *= 1 + 0.04 * r;
          }
        }
      }

      const baseY = isIllustratedDeity ? tower.y - 16 : isDeity ? tower.y - 12 : tower.y - 6;
      tower.sprite.setPosition(tower.x + ox, baseY + oy);
      tower.sprite.setScale(baseSX * mx, baseSY * my);
      tower.sprite.setRotation(rot);
      const spriteFlipX = tower.branchId === 'fan_feilian' ? !tower.facingLeft : tower.facingLeft;
      tower.sprite.setFlipX(spriteFlipX);

      // 1. Soft grounded ink shadow beneath every tower (scales inversely with levitation)
      const shadowScale = Phaser.Math.Clamp(1 - oy * -0.022, 0.72, 1.25);
      const shadowW = (isDeity ? 60 : 44 + (tower.level - 1) * 4) * shadowScale;
      const shadowH = (isDeity ? 22 : 17 + (tower.level - 1) * 1.5) * shadowScale;
      g.fillStyle(COLORS.INK_DEEP, isDeity ? 0.2 : 0.16);
      g.fillEllipse(tower.x + ox * 0.4, tower.y + 16, shadowW, shadowH);
      g.fillStyle(COLORS.INK_DEEP, 0.08);
      g.fillEllipse(tower.x + ox * 0.4, tower.y + 16, shadowW * 1.24, shadowH * 1.24);

      if (isSealed) continue;

      // 2. Rising spirit qi particles (灵气粒子) around every tower
      const accentColor = this.getTowerAccentColor(tower);
      const moteCount = isDeity ? 5 : tower.level + 1;
      for (let i = 0; i < moteCount; i++) {
        const cycle = (t * (0.42 + (i % 3) * 0.09) + tower.id * 0.37 + i / moteCount) % 1;
        const ang = t * 0.9 + i * ((Math.PI * 2) / moteCount) + tower.id;
        const orbR = (isDeity ? 30 : 20) + Math.sin(cycle * Math.PI) * 7;
        const px = tower.x + Math.cos(ang) * orbR;
        const py = tower.y + 12 - cycle * (isDeity ? 56 : 38);
        const alpha = Math.sin(cycle * Math.PI) * (isDeity ? 0.72 : 0.48);
        const rad = (isDeity ? 2.4 : 1.7) * (1 - cycle * 0.35);
        g.fillStyle(i % 2 === 0 ? accentColor : COLORS.GOLD_SEAL, alpha);
        g.fillCircle(px, py, rad);
      }

      if (!isDeity || !tower.branchId) continue;

      const bCfg = TOWER_BRANCH_CONFIGS[tower.branchId];
      const cx = tower.x + ox;
      const cy = baseY + oy;

      // 3. Rotating ink-wash & golden divine halo behind Lv4 deity (水墨光环)
      const haloR = (isIllustratedDeity ? 40 : 35) + Math.sin(phase * 1.3) * 2.5 + castFrac * 7;
      if (isIllustratedDeity) {
        // Outer soft ink brush-ring wash
        g.lineStyle(4.2, COLORS.INK_DEEP, 0.16 + castFrac * 0.22);
        g.beginPath();
        g.arc(cx, cy - 4, haloR + 3, -phase * 0.35, -phase * 0.35 + Math.PI * 1.35, false);
        g.strokePath();
        // Accent aura arc
        g.lineStyle(2.4, bCfg.accentColor, 0.36 + castFrac * 0.44);
        g.beginPath();
        g.arc(cx, cy - 4, haloR, phase * 0.55, phase * 0.55 + Math.PI * 0.92, false);
        g.strokePath();
        g.beginPath();
        g.arc(cx, cy - 4, haloR, phase * 0.55 + Math.PI, phase * 0.55 + Math.PI * 1.92, false);
        g.strokePath();
        // Inner golden divine filament
        g.lineStyle(1.6, COLORS.GOLD_SEAL, 0.52 + castFrac * 0.36);
        g.beginPath();
        g.arc(cx, cy - 4, haloR - 5, -phase * 0.7, -phase * 0.7 + Math.PI * 0.78, false);
        g.strokePath();
        g.beginPath();
        g.arc(cx, cy - 4, haloR - 5, -phase * 0.7 + Math.PI, -phase * 0.7 + Math.PI * 1.78, false);
        g.strokePath();
      } else {
        g.lineStyle(2.1, COLORS.GOLD_SEAL, 0.58 + castFrac * 0.32);
        g.beginPath();
        g.arc(cx, cy - 6, haloR, phase * 0.55, phase * 0.55 + Math.PI * 0.85, false);
        g.strokePath();
        g.beginPath();
        g.arc(cx, cy - 6, haloR, phase * 0.55 + Math.PI, phase * 0.55 + Math.PI * 1.85, false);
        g.strokePath();
      }

      // 4. Procedural ribbon/weapon overlays only for non-illustrated deities (avoid clashing with fine ink art)
      if (!isIllustratedDeity) {
        const isCape = tower.branchId === 'seal_lijing';
        const ribbonCol = bCfg.accentColor;
        const ribbonWidth = isCape ? 5.2 : 3.2;
        const waveAmp = isCape ? 7.5 : 7.0;
        const waveSpeed = 3.8;

        for (const side of [-1, 1]) {
          g.lineStyle(ribbonWidth, ribbonCol, 0.68);
          g.beginPath();
          for (let seg = 0; seg <= 7; seg++) {
            const frac = seg / 7;
            const rx =
              cx +
              side * (16 + frac * 21) +
              Math.sin(t * waveSpeed - seg * 0.72 + side * 1.2 + tower.id) * (waveAmp * frac);
            const ry =
              cy -
              2 +
              frac * (isCape ? 28 : 24) +
              Math.cos(t * (waveSpeed * 0.8) - seg * 0.65 + tower.id) * (4.2 * frac);
            if (seg === 0) g.moveTo(rx, ry);
            else g.lineTo(rx, ry);
          }
          g.strokePath();

          g.lineStyle(1.3, COLORS.GOLD_SEAL, 0.68);
          g.beginPath();
          for (let seg = 0; seg <= 7; seg++) {
            const frac = seg / 7;
            const rx =
              cx +
              side * (15 + frac * 19) +
              Math.sin(t * waveSpeed - seg * 0.72 + side * 1.2 + tower.id) * (waveAmp * frac);
            const ry =
              cy -
              3 +
              frac * (isCape ? 27 : 23) +
              Math.cos(t * (waveSpeed * 0.8) - seg * 0.65 + tower.id) * (4.2 * frac);
            if (seg === 0) g.moveTo(rx, ry);
            else g.lineTo(rx, ry);
          }
          g.strokePath();
        }

        if (tower.branchId === 'altar_houyi') {
          const tremble = tower.windupProgress > 0.05 ? Math.sin(t * 56) * (2.8 * tower.windupProgress) : 0;
          for (let s = -1; s <= 1; s++) {
            const sx = cx + s * 18 + tremble;
            const sy = cy - 30 + Math.abs(s) * 6 + Math.sin(t * 4 + s) * 3.5;
            g.lineStyle(2.4, COLORS.AMBER_FLAME, 0.85);
            g.beginPath();
            g.moveTo(sx, sy + 9);
            g.lineTo(sx, sy - 9);
            g.strokePath();
            g.fillStyle(0xfff0b2, 0.95);
            g.fillCircle(sx, sy - 9, 2.4);
          }
        } else if (tower.branchId === 'furnace_laojun') {
          g.lineStyle(2.0, 0xf2ece0, 0.72);
          for (const side of [-1, 1]) {
            g.beginPath();
            for (let seg = 0; seg <= 4; seg++) {
              const frac = seg / 4;
              const px = cx + side * (14 + frac * 14) + Math.sin(t * 4.4 - seg * 0.7 + side) * (4 * frac);
              const py = cy - 18 + frac * 16;
              if (seg === 0) g.moveTo(px, py);
              else g.lineTo(px, py);
            }
            g.strokePath();
          }
        }
      }

      // 5. 施法/攻击水墨光环爆发特效 (Expanding ink-wash & gold strike ring on attack/skill)
      if (castFrac > 0.02) {
        const castR = 24 + (1 - castFrac) * 28;
        g.lineStyle(3.0, bCfg.accentColor, castFrac * 0.82);
        g.strokeCircle(cx, cy - 2, castR);
        g.lineStyle(1.8, COLORS.GOLD_SEAL, castFrac * 0.92);
        g.beginPath();
        g.arc(cx, cy - 8, 28 + castFrac * 9, -Math.PI * 0.88, -Math.PI * 0.12, false);
        g.strokePath();
        g.fillStyle(0xfff5d6, castFrac * 0.86);
        g.fillCircle(cx + Math.cos(tower.attackAimAngle) * 24, cy - 6 + Math.sin(tower.attackAimAngle) * 14, 3.8 * castFrac);
      }
    }
  }

  private stepSimulation(dt: number): void {
    if (this.oracleThunderCooldown > 0) {
      this.oracleThunderCooldown = Math.max(0, this.oracleThunderCooldown - dt);
    }

    // 0. Tick skill cooldowns
    let anyCooling = false;
    let justFinishedCd = false;
    for (const sk of SKILL_ORDER) {
      if (this.skillCooldowns[sk] > 0) {
        anyCooling = true;
        this.skillCooldowns[sk] = Math.max(0, this.skillCooldowns[sk] - dt);
        if (this.skillCooldowns[sk] === 0) justFinishedCd = true;
      }
    }
    if (anyCooling || justFinishedCd) {
      this.skillHudEmitAccum += dt;
      if (justFinishedCd || this.skillHudEmitAccum >= 0.12) {
        this.skillHudEmitAccum = 0;
        this.emitHud();
      }
    }

    // 0b. Inter-wave countdown (auto-starts next wave when timer reaches 0)
    if (
      !this.waveActive &&
      this.currentWave > 0 &&
      (this.isEndlessMode() || this.currentWave < this.levelCfg.waves.length)
    ) {
      if (this.nextWaveCountdown > 0) {
        this.nextWaveCountdown = Math.max(0, this.nextWaveCountdown - dt);
        this.waveHudEmitAccum += dt;
        if (this.waveHudEmitAccum >= 0.25) {
          this.waveHudEmitAccum = 0;
          this.emitHud();
        }
        if (this.nextWaveCountdown <= 0) {
          this.nextWaveCountdown = 0;
          this.callNextWaveEarly();
        }
      }
    }

    // 1. Spawn enemies from wave queue
    if (this.waveActive) {
      this.waveElapsed += dt;
      const hadQueue = this.spawnQueue.length > 0;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].spawnTime <= this.waveElapsed) {
        const next = this.spawnQueue.shift()!;
        this.spawnEnemy(next.enemyType, next.pathIndex);
      }
      if (
        hadQueue &&
        this.spawnQueue.length === 0 &&
        (this.isEndlessMode() || this.currentWave < this.levelCfg.waves.length)
      ) {
        this.emitHud();
      }
    }

    // 2. Update summoned units (swordsmen, ink puppets, daobing, monkeys, hounds, tigers)
    this.updateSwordsmen(dt);

    // 2a. Update movable ink-wash hero & Ma Liang ink walls
    this.updateHero(dt);
    this.updateInkWalls(dt);

    // 2b. Update lingering cinnabar burn zones
    this.updateBurnZones(dt);

    // 2c. Update Xiangliu toxic haste ink puddles
    this.updatePoisonTrails(dt);

    // 2d. Update Zhulong night eclipse overlay
    if (this.nightPhaseRemaining > 0) {
      this.nightPhaseRemaining = Math.max(0, this.nightPhaseRemaining - dt);
    }
    const targetNightAlpha = this.nightPhaseRemaining > 0 ? 0.44 : 0;
    if (this.nightOverlay) {
      const curA = this.nightOverlay.fillAlpha;
      const nextA = curA + (targetNightAlpha - curA) * Math.min(1, dt * 4.5);
      this.nightOverlay.setFillStyle(0x101422, Math.abs(nextA) < 0.005 ? 0 : nextA);
    }

    // 2e. Lit Chapter 4 lanterns permanently reveal any stealthed Jiuwei in radius
    if (this.lanterns.length > 0) {
      for (const l of this.lanterns) {
        if (!l.lit) continue;
        for (const e of this.enemies) {
          if (e.alive && e.stealthed && Phaser.Math.Distance.Between(l.x, l.y, e.x, e.y) <= l.revealRadius) {
            this.revealJiuwei(e);
          }
        }
      }
    }

    // 3. Update enemies
    this.updateEnemies(dt);

    // 4. Update towers
    this.updateTowers(dt);

    // 5. Update projectiles
    this.updateProjectiles(dt);

    // 5b. Keep top Boss HP bar & dynamic BGM war-drum intensity smoothly synced
    const hasBossAlive = this.enemies.some((e) => e.alive && ENEMY_CONFIGS[e.type].isBoss);
    this.audio?.setIntenseMode(hasBossAlive || this.nightPhaseRemaining > 0);
    if (hasBossAlive || this.selectedSpotId !== null) {
      this.bossHudEmitAccum += dt;
      if (this.bossHudEmitAccum >= 0.18) {
        this.bossHudEmitAccum = 0;
        this.emitHud();
      }
    }

    // 6. Check wave clear / victory
    if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.waveActive = false;
      this.nightPhaseRemaining = 0;
      this.audio?.setIntenseMode(false);
      const waveCfg = this.getWaveConfigForNumber(this.currentWave);
      if (waveCfg) {
        // 第6卷《昆仑终卷》龙脉墨眼：每处已建塔的龙脉点每波额外产出 25 墨韵
        let dragonVeinBonus = 0;
        for (const t of this.towers) {
          const spot = this.levelCfg.buildSpots.find((s) => s.id === t.spotId);
          if (spot?.isDragonVein) {
            dragonVeinBonus += 25;
            this.vfx.spawnFloatingText(t.x, t.y - 52, '龙脉墨眼 +25 墨韵', '#3B6E68', 14);
          }
        }
        // 文心系「余墨生息」 + 奇遇画卷「墨海生息」: wave-end interest on remaining ink
        const maxInterest = this.metaBonuses.waveInterestRate >= 0.15 ? 140 : 80;
        const talentInterest =
          this.metaBonuses.waveInterestRate > 0
            ? Math.min(maxInterest, Math.round(this.ink * this.metaBonuses.waveInterestRate))
            : 0;
        const scrollInterest = this.hasScroll('ink_sea_interest')
          ? Math.min(240, Math.round(this.ink * 0.15))
          : 0;
        const interest = talentInterest + scrollInterest;
        const totalWaveInk = waveCfg.clearBonus + interest + dragonVeinBonus;
        this.ink += totalWaveInk;
        this.score += totalWaveInk * 5;
        const extraParts: string[] = [];
        if (interest > 0) extraParts.push(`生息 ${interest}`);
        if (dragonVeinBonus > 0) extraParts.push(`龙脉 ${dragonVeinBonus}`);
        this.vfx.spawnFloatingText(
          this.levelCfg.worldWidth / 2,
          130,
          extraParts.length > 0
            ? `波次已清 · 获 ${waveCfg.clearBonus} + ${extraParts.join(' + ')} 墨韵`
            : `波次已清 · 获 ${waveCfg.clearBonus} 墨韵`,
          '#1E1D1B',
          18
        );
      }

      // 上古创世羁绊：每波清场为文心亭回复 2 点生命值
      if (this.hasBond('bond_chuangshi') && this.lives < this.maxLives) {
        const healed = Math.min(2, this.maxLives - this.lives);
        this.lives += healed;
        const pav = this.levelCfg.pavilionPos;
        this.vfx.spawnFloatingText(pav.x, pav.y - 76, `上古创世 · 文心+${healed}`, '#B68B4C', 16);
      }

      // In Endless Mode, continuously update best wave record on wave clear
      if (this.isEndlessMode() && this.currentWave > (this.metaSave.endlessBestWave ?? 0)) {
        this.metaSave.endlessBestWave = this.currentWave;
        this.persistProgress();
      }

      if (!this.isEndlessMode() && this.currentWave >= this.levelCfg.waves.length) {
        this.screen = 'victory';
        this.closeMenu();
        this.activateSkill(null);
        this.onSpawnPreview?.(null);

        // Star rating (>=85% -> 3★, >=50% -> 2★, else 1★) + first-time Wenxin points + Ancient Ink Coins
        const starsEarned = calculateVictoryStars(this.lives, this.maxLives);
        const prevBestStars = this.metaSave.levelStars[this.currentLevelId] ?? 0;
        const newWenxinPoints = Math.max(0, starsEarned - prevBestStars);
        const tribCount = this.metaSave.activeTribulations.length;
        const tribMult = getTribulationCoinMultiplier(this.metaSave.activeTribulations);
        const baseCoinsEarned = calculateVictoryCoins(this.currentLevelId, starsEarned, 1);
        const coinsEarned = calculateVictoryCoins(this.currentLevelId, starsEarned, tribMult);

        if (starsEarned > prevBestStars) {
          this.metaSave.levelStars[this.currentLevelId] = starsEarned;
        }
        if (!this.metaSave.clearedLevels.includes(this.currentLevelId)) {
          this.metaSave.clearedLevels.push(this.currentLevelId);
          this.metaSave.clearedLevels.sort((a, b) => a - b);
        }

        // First-time clearing a chapter's 3rd sub-stage (Boss stage) grants 「大卷首通赏赐」
        let chapterFirstClear = false;
        let chapterFirstClearCoins = 0;
        let chapterFirstClearWenxin = 0;
        if (
          this.levelCfg.isBossStage &&
          !this.metaSave.firstClearedChapters.includes(this.levelCfg.chapterId)
        ) {
          chapterFirstClear = true;
          chapterFirstClearWenxin = 1;
          chapterFirstClearCoins = calculateChapterFirstClearCoins(this.levelCfg.chapterId);
          this.metaSave.firstClearedChapters.push(this.levelCfg.chapterId);
          this.metaSave.firstClearedChapters.sort((a, b) => a - b);
        }

        this.metaSave.ancientCoins += coinsEarned + chapterFirstClearCoins;
        this.unlockedLevels = this.computeUnlockedLevels();

        this.lastVictoryReward = {
          levelId: this.currentLevelId,
          stageCode: this.levelCfg.code,
          chapterId: this.levelCfg.chapterId,
          chapterName: this.levelCfg.chapterName,
          starsEarned,
          prevBestStars,
          newWenxinPoints,
          coinsEarned,
          baseCoinsEarned,
          hpRatioPct: Math.round((this.lives / Math.max(1, this.maxLives)) * 100),
          tribulationCount: tribCount,
          tribulationMult: tribMult,
          chapterFirstClear,
          chapterFirstClearWenxin,
          chapterFirstClearCoins,
        };

        this.persistProgress();
        this.audio?.playResult(true);
      } else {
        // Start inter-wave countdown for early-call bonus
        this.nextWaveCountdown = NEXT_WAVE_COUNTDOWN_DURATION;
        this.waveHudEmitAccum = 0;

        // 局内 Roguelike「奇遇画卷」三选一：每守完 3 波敌人后暂停弹出
        if (this.currentWave > 0 && this.currentWave % 3 === 0) {
          this.triggerScrollOffer(this.currentWave);
          return;
        }
      }
      this.emitHud();
    }
  }

  private spawnBurnZone(
    x: number,
    y: number,
    radius: number,
    dps: number,
    duration: number,
    opts?: { hitsFlying?: boolean; style?: 'burn' | 'thunder' }
  ): void {
    const gfx = this.add.graphics();
    gfx.setDepth(9);
    this.burnZones.push({
      x,
      y,
      radius,
      dps,
      remaining: duration,
      maxDuration: duration,
      tickTimer: 0.25,
      hitsFlying: opts?.hitsFlying,
      style: opts?.style ?? 'burn',
      gfx,
    });
  }

  private updateBurnZones(dt: number): void {
    for (let i = this.burnZones.length - 1; i >= 0; i--) {
      const z = this.burnZones[i];
      z.remaining -= dt;
      if (z.remaining <= 0) {
        z.gfx.destroy();
        this.burnZones.splice(i, 1);
        continue;
      }

      const fade = Math.min(1, z.remaining / 0.8);
      const pulse = 1 + Math.sin(this.ambientTime * 6 + i) * 0.04;
      const isThunder = z.style === 'thunder';
      z.gfx.clear();
      z.gfx.fillStyle(isThunder ? 0x241d2e : COLORS.VERMILION, (isThunder ? 0.18 : 0.14) * fade);
      z.gfx.fillCircle(z.x, z.y, z.radius * pulse);
      z.gfx.lineStyle(2.4, isThunder ? COLORS.GOLD_SEAL : COLORS.VERMILION, 0.72 * fade);
      z.gfx.strokeCircle(z.x, z.y, z.radius * pulse);
      z.gfx.lineStyle(1.4, isThunder ? COLORS.VERMILION : COLORS.GOLD_SEAL, 0.58 * fade);
      z.gfx.strokeCircle(z.x, z.y, z.radius * 0.68 * pulse);

      z.tickTimer -= dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.5;
        const dmg = z.dps * 0.5;
        for (const e of this.enemies) {
          if (!e.alive || (e.isFlying && !z.hitsFlying)) continue;
          const d = Phaser.Math.Distance.Between(z.x, z.y, e.x, e.y);
          if (d <= z.radius) {
            if (e.type === 'jiuwei') this.revealJiuwei(e);
            this.damageEnemy(e, dmg, { ignoreArmor: true });
          }
        }
      }
    }
  }

  /** 相柳: lingering toxic-ink haste puddle left along the path */
  private spawnPoisonTrail(x: number, y: number, radius = 54, duration = 6.5): void {
    const gfx = this.add.graphics();
    gfx.setDepth(6);
    this.poisonTrails.push({
      x,
      y,
      radius,
      remaining: duration,
      maxDuration: duration,
      gfx,
    });
    // Cap trail count for crisp performance
    if (this.poisonTrails.length > 14) {
      const oldest = this.poisonTrails.shift();
      oldest?.gfx.destroy();
    }
  }

  private updatePoisonTrails(dt: number): void {
    for (let i = this.poisonTrails.length - 1; i >= 0; i--) {
      const p = this.poisonTrails[i];
      p.remaining -= dt;
      if (p.remaining <= 0) {
        p.gfx.destroy();
        this.poisonTrails.splice(i, 1);
        continue;
      }
      const fade = Math.min(1, p.remaining / 1.2);
      const pulse = 1 + Math.sin(this.ambientTime * 4.5 + i) * 0.05;
      p.gfx.clear();
      p.gfx.fillStyle(0x284e4a, 0.24 * fade);
      p.gfx.fillEllipse(p.x, p.y + 4, p.radius * 2 * pulse, p.radius * 0.95 * pulse);
      p.gfx.lineStyle(1.8, 0x4ca896, 0.58 * fade);
      p.gfx.strokeEllipse(p.x, p.y + 4, p.radius * 1.85 * pulse, p.radius * 0.85 * pulse);
      p.gfx.fillStyle(0x182624, 0.28 * fade);
      p.gfx.fillEllipse(p.x, p.y + 4, p.radius * 1.15, p.radius * 0.52);
    }
  }

  private isInsidePoisonTrail(x: number, y: number): boolean {
    for (const p of this.poisonTrails) {
      if (Phaser.Math.Distance.Between(x, y, p.x, p.y) <= p.radius + 10) {
        return true;
      }
    }
    return false;
  }

  private spawnEnemy(
    type: EnemyType,
    pathIndex: number,
    opts?: { startDist?: number; overrideSpeed?: number; overrideHp?: number; overrideReward?: number }
  ): EnemyEntity {
    const cfg = ENEMY_CONFIGS[type];
    const road = this.roads[pathIndex] ?? this.roads[0];
    const startDist = Phaser.Math.Clamp(opts?.startDist ?? 0, 0, Math.max(0, road.totalLength - 10));
    const startPt = road.getPointAtDistance(startDist);

    const sprite = this.add.image(startPt.x, startPt.y, cfg.textureKey);
    sprite.setDisplaySize(cfg.displaySize, cfg.displaySize);
    sprite.setDepth(cfg.isFlying ? 28 : 20);

    const hpBar = this.add.graphics();
    hpBar.setDepth(32);

    const statusGfx = this.add.graphics();
    statusGfx.setDepth(cfg.isFlying ? 27 : 19);

    if (type === 'fox_clone') {
      sprite.setAlpha(0.76);
      sprite.setTint(0x9a8fb8).setTintMode(Phaser.TintModes.MULTIPLY);
    }

    let bossLabel: Phaser.GameObjects.Text | undefined;
    if (cfg.isBoss) {
      bossLabel = this.add.text(startPt.x, startPt.y - cfg.displaySize * 0.78, cfg.name, {
        fontFamily: '"Noto Serif SC", "Songti SC", "STSong", serif',
        fontSize: type === 'boss_zhulong' || type === 'boss_yinglong' ? '14px' : '12.5px',
        fontStyle: 'bold',
        color: '#FBF5E9',
        backgroundColor: 'rgba(182, 38, 24, 0.9)',
        padding: { x: 6, y: 1 },
      });
      bossLabel.setOrigin(0.5);
      bossLabel.setDepth(34);
    }

    let hp = opts?.overrideHp ?? cfg.hp;
    if (opts?.overrideHp === undefined && this.isEndlessMode()) {
      const waveCfg = this.getWaveConfigForNumber(this.currentWave);
      const scale = waveCfg?.hpScale ?? 1;
      const bossBoost = cfg.isBoss ? 1.15 : 1;
      hp = Math.max(1, Math.round(cfg.hp * scale * bossBoost));
    }
    const baseSpeed = opts?.overrideSpeed ?? cfg.speed;
    const speed = this.hasTribulation('swift_beasts') ? Math.round(baseSpeed * 1.2) : baseSpeed;

    const initialAbilityTimer =
      type === 'fuzhu'
        ? 3.5
        : type === 'qiongqi'
        ? 1.6
        : type === 'boss_zhulong'
        ? 6.5
        : type === 'boss_jiuwei_king'
        ? 5.0
        : type === 'boss_gonggong'
        ? 5.5
        : type === 'boss_yinglong'
        ? 6.0
        : 0;

    const enemy: EnemyEntity = {
      id: this.nextEntityId++,
      type,
      pathIndex,
      hp,
      maxHp: hp,
      armor: cfg.armor,
      armorShredTimer: 0,
      armorShredRatio: 0,
      vulnBonus: 0,
      poisonTimer: 0,
      poisonDps: 0,
      swampMarkTowerId: null,
      swampMarkTimer: 0,
      dist: startDist,
      x: startPt.x,
      y: startPt.y,
      speed,
      slowTimer: 0,
      slowFactor: 1,
      hasteTimer: 0,
      stunTimer: 0,
      blockedById: null,
      afterimageTimer: 0,
      hitFlashTimer: 0,
      hitRecoilTimer: 0,
      hitRecoilDirX: 0,
      hitRecoilDirY: 0,
      facingLeft: Math.cos(startPt.angle) < -0.05,
      bobPhase: Math.random() * Math.PI * 2,
      prevBobSin: 0,
      emberTimer: 0.12,
      isFlying: Boolean(cfg.isFlying),
      stealthed: false,
      stealthTimer: type === 'jiuwei' ? 4.0 : 0,
      revealLockTimer: 0,
      abilityTimer: initialAbilityTimer,
      devourStacks: 0,
      enraged: false,
      trailTimer: type === 'boss_xiangliu' ? 0.6 : 0,
      nightActiveTimer: 0,
      overrideReward: opts?.overrideReward,
      alive: true,
      sprite,
      hpBar,
      statusGfx,
      bossLabel,
    };

    this.enemies.push(enemy);

    // Record encountered 《山海经》 beast/boss in Compendium (localStorage)
    this.recordCompendiumBeast(type);

    // First-appearance Ancient Scroll Beast Debut Slip (古籍风小名帖)
    if (cfg.debutCard && !this.seenBeastTypes.has(type)) {
      this.seenBeastTypes.add(type);
      this.onBeastDebut?.(cfg.debutCard);
    }

    if (cfg.isBoss) {
      this.audio?.playBossWarDrum();
      this.audio?.setIntenseMode(true);
      this.vfx.spawnBossEntranceShockwave(startPt.x, startPt.y, cfg.name);
      this.onBossEntrance?.(cfg.name, cfg.bossTitle ?? cfg.tag);
      this.emitHud();
    }

    return enemy;
  }

  private revealJiuwei(e: EnemyEntity): void {
    if (e.type !== 'jiuwei' || !e.alive) return;
    const wasStealthed = e.stealthed;
    const lockDur = 4.0 + this.metaBonuses.revealExtraDuration;
    e.stealthed = false;
    e.revealLockTimer = Math.max(e.revealLockTimer, lockDur);
    e.stealthTimer = lockDur;
    if (this.metaBonuses.revealExtraDuration >= 6) {
      e.vulnBonus = Math.max(e.vulnBonus, 0.15);
      e.armorShredTimer = Math.max(e.armorShredTimer, lockDur);
    }
    e.sprite.setAlpha(1);
    if (wasStealthed) {
      this.vfx.spawnRevealBurst(e.x, e.y - 10);
    }
  }

  private triggerXingtianBerserk(e: EnemyEntity): void {
    if (e.type !== 'boss_xingtian' || e.enraged || !e.alive) return;
    e.enraged = true;
    this.vfx.spawnXingtianBerserk(e.x, e.y);
    this.audio?.playDragonRoar();
    this.emitHud();
  }

  private sealTower(tower: TowerEntity, duration: number): void {
    if (!this.towers.includes(tower)) return;
    tower.sealTimer = Math.max(tower.sealTimer, duration);
    this.audio?.playTowerSeal();
    this.vfx.spawnFloatingText(tower.x, tower.y - 46, `封印 ${duration.toFixed(0)}秒`, '#1E1D1B', 14);
    if (this.selectedSpotId === tower.spotId) {
      this.emitHud();
    }
  }

  private getClosestPavilionForPoint(x: number, y: number): { x: number; y: number } {
    const positions = this.getPavilionPositions();
    let best = positions[0];
    let bestDist = Infinity;
    for (const p of positions) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private updateEnemies(dt: number): void {
    let hudDirty = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        this.enemies.splice(i, 1);
        continue;
      }

      const cfg = ENEMY_CONFIGS[e.type];
      const road = this.roads[e.pathIndex] ?? this.roads[0];
      const effectiveSize = cfg.displaySize * (1 + e.devourStacks * 0.08);

      // Status timers
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - dt);
        if (e.slowTimer === 0) e.slowFactor = 1;
      }
      if (e.hasteTimer > 0) {
        e.hasteTimer = Math.max(0, e.hasteTimer - dt);
      }
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
      }
      if (e.armorShredTimer > 0) {
        e.armorShredTimer = Math.max(0, e.armorShredTimer - dt);
        if (e.armorShredTimer === 0) {
          e.armorShredRatio = 0;
          e.vulnBonus = 0;
        }
      }
      if (e.swampMarkTimer > 0) {
        e.swampMarkTimer = Math.max(0, e.swampMarkTimer - dt);
        if (e.swampMarkTimer === 0) e.swampMarkTowerId = null;
      }
      if (e.poisonTimer > 0) {
        e.poisonTimer = Math.max(0, e.poisonTimer - dt);
        const poisonDmg = e.poisonDps * dt;
        if (poisonDmg > 0) {
          this.damageEnemy(e, poisonDmg, { ignoreArmor: true, silentFlash: true });
          if (!e.alive) {
            this.enemies.splice(i, 1);
            continue;
          }
        }
        if (e.poisonTimer === 0) e.poisonDps = 0;
      }
      if (e.hitRecoilTimer > 0) {
        e.hitRecoilTimer = Math.max(0, e.hitRecoilTimer - dt);
      }
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        if (e.hitFlashTimer === 0) {
          if (e.type === 'boss_xingtian' && e.enraged) {
            e.sprite.setTint(0xe86b58).setTintMode(Phaser.TintModes.MULTIPLY);
          } else if (e.type === 'fox_clone') {
            e.sprite.setTint(0x9a8fb8).setTintMode(Phaser.TintModes.MULTIPLY);
          } else {
            e.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
          }
        }
      } else if (e.type === 'boss_xingtian' && e.enraged) {
        const pulseRed = Math.sin(this.ambientTime * 7) > 0 ? 0xf2725e : 0xd94836;
        e.sprite.setTint(pulseRed).setTintMode(Phaser.TintModes.MULTIPLY);
      }

      // 九尾墨狐: every 4.0s turns into semi-transparent ink smoke for 2.5s
      if (e.type === 'jiuwei') {
        if (e.revealLockTimer > 0) {
          e.revealLockTimer = Math.max(0, e.revealLockTimer - dt);
          e.stealthed = false;
          e.sprite.setAlpha(1);
        } else if (e.stunTimer <= 0) {
          e.stealthTimer -= dt;
          if (e.stealthTimer <= 0) {
            e.stealthed = !e.stealthed;
            e.stealthTimer = e.stealthed ? 2.5 : 4.0;
            if (e.stealthed) {
              e.blockedById = null;
              e.sprite.setAlpha(0.3);
            } else {
              e.sprite.setAlpha(1);
            }
          }
        }
      }

      // Check if currently blocked by an alive friendly unit, Hero, or Ink Wall
      let blocker: SwordsmanEntity | undefined;
      let heroBlocker: HeroEntity | undefined;
      let wallBlocker: InkWallEntity | undefined;
      if (e.blockedById !== null) {
        if (e.isFlying || e.stealthed) {
          e.blockedById = null;
        } else {
          blocker = this.swordsmen.find((s) => s.id === e.blockedById && s.alive);
          if (!blocker && this.hero && this.hero.alive && this.hero.entityId === e.blockedById) {
            heroBlocker = this.hero;
          }
          if (!blocker && !heroBlocker) {
            wallBlocker = this.inkWalls.find((w) => w.id === e.blockedById && w.alive);
          }
          if (!blocker && !heroBlocker && !wallBlocker) {
            e.blockedById = null;
          }
        }
      }

      // Special enemy active abilities
      if (e.type === 'boss_zhulong' && e.nightActiveTimer > 0) {
        e.nightActiveTimer -= dt;
        if (e.nightActiveTimer <= 0) {
          e.nightActiveTimer = 0;
          this.nightPhaseRemaining = 0;
          this.vfx.spawnZhulongDawnBurst(e.x, e.y);
          this.audio?.playSkillSummon();
          for (const off of [-42, -16, 12, 34]) {
            const child = this.spawnEnemy('spirit', e.pathIndex, {
              startDist: e.dist + off,
              overrideSpeed: 120,
              overrideHp: 56,
              overrideReward: 6,
            });
            this.vfx.spawnInkBloom(child.x, child.y, 0.58);
          }
          hudDirty = true;
        }
      }

      if (e.stunTimer <= 0) {
        if (e.type === 'fuzhu') {
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 5.0;
            const healRadius = 150;
            this.vfx.spawnHealWave(e.x, e.y, healRadius);
            this.audio?.playHealWave();
            for (const ally of this.enemies) {
              if (!ally.alive) continue;
              if (Phaser.Math.Distance.Between(e.x, e.y, ally.x, ally.y) <= healRadius) {
                const healAmt = Math.min(160, Math.round(ally.maxHp * 0.22));
                ally.hp = Math.min(ally.maxHp, ally.hp + healAmt);
              }
            }
            for (const off of [-18, 14]) {
              const child = this.spawnEnemy('drop', e.pathIndex, {
                startDist: e.dist + off,
                overrideHp: 48,
                overrideReward: 5,
              });
              this.vfx.spawnInkBloom(child.x, child.y, 0.55);
            }
          }
        } else if (e.type === 'qiongqi') {
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            let nearestTower: TowerEntity | null = null;
            let bestDist = 195;
            for (const t of this.towers) {
              if (t.sealTimer > 0.1) continue;
              const d = Phaser.Math.Distance.Between(e.x, e.y, t.x, t.y);
              if (d <= bestDist) {
                bestDist = d;
                nearestTower = t;
              }
            }
            if (nearestTower) {
              e.abilityTimer = 5.0;
              const targetTower = nearestTower;
              this.vfx.spawnSealMistBolt(e.x, e.y - 16, targetTower.x, targetTower.y - 8, () => {
                this.sealTower(targetTower, 3.0);
              });
            } else {
              e.abilityTimer = 0.45;
            }
          }
        } else if (e.type === 'boss_xiangliu') {
          if (!blocker) {
            e.trailTimer -= dt;
            if (e.trailTimer <= 0) {
              e.trailTimer = 1.15;
              this.spawnPoisonTrail(e.x, e.y, 54, 6.5);
            }
          }
        } else if (e.type === 'boss_zhulong' && e.nightActiveTimer <= 0) {
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 12.0;
            e.nightActiveTimer = 4.0;
            this.nightPhaseRemaining = 4.0;
            this.vfx.spawnZhulongNightBurst(e.x, e.y);
            this.audio?.playDragonRoar();

            const candidates = this.towers.filter((t) => t.sealTimer <= 0.1);
            const pool = candidates.length > 0 ? [...candidates] : [...this.towers];
            for (let k = 0; k < 2 && pool.length > 0; k++) {
              const idx = Math.floor(Math.random() * pool.length);
              const chosen = pool.splice(idx, 1)[0];
              this.vfx.spawnSealMistBolt(e.x, e.y - 26, chosen.x, chosen.y - 8, () => {
                this.sealTower(chosen, 4.0);
              });
            }
            hudDirty = true;
          }
        } else if (e.type === 'boss_jiuwei_king') {
          // 九尾天狐: every 10s spawns 2 low-HP illusion clones (幻影分身) ahead/beside to distract towers
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 10.0;
            this.vfx.spawnFoxIllusionBurst(e.x, e.y);
            this.audio?.playSkillSummon();
            for (const off of [28, -14]) {
              const clone = this.spawnEnemy('fox_clone', e.pathIndex, {
                startDist: e.dist + off,
              });
              this.vfx.spawnInkBloom(clone.x, clone.y, 0.55);
            }
          }
        } else if (e.type === 'boss_gonggong') {
          // 共工怒涛: every 9s unleashes ink tidal wave that wipes blocking swordsmen/paper soldiers & hastes enemies
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 9.0;
            const waveR = 230;
            this.vfx.spawnGonggongTidalWave(e.x, e.y, waveR);
            this.audio?.playDragonRoar();
            // Sweep away / eliminate blocking units in wave radius (天庭战神羁绊免疫击退/溃散)
            const immuneKb = this.hasBond('bond_tianting');
            for (const s of this.swordsmen) {
              if (!s.alive) continue;
              if (Phaser.Math.Distance.Between(e.x, e.y, s.x, s.y) <= waveR) {
                if (immuneKb) {
                  this.vfx.spawnFloatingText(s.x, s.y - 26, '战神免退', '#B68B4C', 11);
                } else {
                  s.hp = 0;
                }
              }
            }
            // Briefly speed up nearby enemies (+45% for 4s)
            for (const ally of this.enemies) {
              if (!ally.alive) continue;
              if (Phaser.Math.Distance.Between(e.x, e.y, ally.x, ally.y) <= waveR + 30) {
                ally.hasteTimer = Math.max(ally.hasteTimer, 4.0);
              }
            }
          }
        } else if (e.type === 'boss_yinglong') {
          // 玄渊应龙: every 10s unleashes Thunder-Ink Storm sealing 2~3 random towers & summoning ShanHai beasts
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 10.0;
            this.vfx.spawnYinglongStormBurst(e.x, e.y);
            this.audio?.playDragonRoar();
            this.audio?.playHeavenlyThunder();

            const candidates = this.towers.filter((t) => t.sealTimer <= 0.1);
            const pool = candidates.length > 0 ? [...candidates] : [...this.towers];
            const sealCount = Math.min(3, Math.max(2, Math.floor(this.towers.length * 0.25)));
            for (let k = 0; k < sealCount && pool.length > 0; k++) {
              const idx = Math.floor(Math.random() * pool.length);
              const chosen = pool.splice(idx, 1)[0];
              this.vfx.spawnSealMistBolt(e.x, e.y - 30, chosen.x, chosen.y - 8, () => {
                this.sealTower(chosen, 4.5);
              });
            }

            // Summon 3 Mountain-Sea beasts across paths
            const summonTypes: EnemyType[] = ['bifang', 'jiuwei', 'spirit'];
            summonTypes.forEach((st, idx) => {
              const targetPath = (e.pathIndex + idx) % this.roads.length;
              const child = this.spawnEnemy(st, targetPath, {
                startDist: Math.max(20, e.dist - 24 + idx * 18),
                overrideReward: 6,
              });
              this.vfx.spawnInkBloom(child.x, child.y, 0.65);
            });
            hudDirty = true;
          }
        }
      }

      // Advance along path if neither stunned nor blocked
      const inPoisonHaste = !e.isFlying && this.isInsidePoisonTrail(e.x, e.y);
      const isBlocked = Boolean(blocker || heroBlocker || wallBlocker);
      if (e.stunTimer <= 0) {
        if (blocker) {
          const meleeMult = e.type === 'boss_xingtian' && e.enraged ? 2.6 : 1;
          const prevBlockerHp = blocker.hp;
          blocker.hp -= cfg.meleeDps * meleeMult * dt;
          if (e.type === 'taotie' && prevBlockerHp > 0 && blocker.hp <= 0) {
            const healAmt = Math.round(e.maxHp * 0.15);
            e.hp = Math.min(e.maxHp, e.hp + healAmt);
            e.devourStacks = Math.min(4, e.devourStacks + 1);
            const grownSize = cfg.displaySize * (1 + e.devourStacks * 0.08);
            e.sprite.setDisplaySize(grownSize, grownSize);
            this.vfx.spawnTaotieDevour(e.x, e.y - 8);
          }
          e.bobPhase += dt * 11;
        } else if (heroBlocker) {
          const meleeMult = e.type === 'boss_xingtian' && e.enraged ? 2.6 : 1;
          heroBlocker.hp -= cfg.meleeDps * meleeMult * dt;
          heroBlocker.regenDelay = 2.5;
          e.bobPhase += dt * 11;
        } else if (wallBlocker) {
          const meleeMult = e.type === 'boss_xingtian' && e.enraged ? 2.6 : 1;
          wallBlocker.hp -= cfg.meleeDps * meleeMult * dt;
          e.bobPhase += dt * 11;
        } else {
          let speedMult = e.slowTimer > 0 ? e.slowFactor : 1;
          if (this.isWanlingActive()) speedMult *= 0.75;
          if (this.hasScroll('double_bounty_haste')) speedMult *= 1.2;
          if (inPoisonHaste) speedMult *= 1.45;
          if (e.hasteTimer > 0) speedMult *= 1.45;
          if (this.nightPhaseRemaining > 0) speedMult *= 1.4;
          if (e.type === 'boss_xingtian' && e.enraged) speedMult *= 1.22;
          const effSpeed = e.speed * speedMult;
          e.dist += effSpeed * dt;
          const gaitFreq =
            e.type === 'drop'
              ? 11.5
              : e.type === 'dijiang'
              ? 9.8
              : e.type === 'bifang'
              ? 9.2
              : e.type === 'spirit' || e.type === 'fuzhu'
              ? 8.4
              : e.type === 'taotie' || e.type === 'qiongqi'
              ? 7.2
              : 6.0;
          e.bobPhase += dt * gaitFreq * Math.max(0.45, speedMult);
        }
      }

      // Check arrival at 文心亭 (supports single or twin pavilions + 女娲护盾 + 天降神谕)
      if (e.dist >= road.totalLength) {
        const endSample = road.samples[road.samples.length - 1];
        const hitPavilion = this.getClosestPavilionForPoint(endSample.x, endSample.y);
        let dmgRemaining = cfg.pavilionDamage;

        if (this.pavilionShield > 0) {
          const absorbed = Math.min(this.pavilionShield, dmgRemaining);
          this.pavilionShield -= absorbed;
          dmgRemaining -= absorbed;
          this.vfx.spawnFloatingText(
            hitPavilion.x,
            hitPavilion.y - 68,
            `女娲护盾抵挡 -${absorbed}`,
            '#B5648A',
            15
          );
        }

        if (dmgRemaining > 0) {
          this.lives = Math.max(0, this.lives - dmgRemaining);
          this.audio?.playPavilionHit();
          this.cameras.main.shake(150, 0.005);
          this.vfx.spawnFloatingText(
            hitPavilion.x,
            hitPavilion.y - 54,
            `-${dmgRemaining} 文心`,
            '#C83C2B',
            16
          );

          // 文心系终极基石「天降神谕」: 文心亭扣血自动免费释放泼墨天降并赠 100 墨韵
          if (this.metaBonuses.keystoneOracleThunder && this.oracleThunderCooldown <= 0 && this.lives > 0) {
            this.oracleThunderCooldown = 12.0;
            this.ink += 100;
            const thunderPt = road.getPointAtDistance(Math.max(0, road.totalLength - 120));
            this.castSkill('thunder', thunderPt.x, thunderPt.y, true);
            this.vfx.spawnFloatingText(hitPavilion.x, hitPavilion.y - 84, '天降神谕 +100墨', '#B68B4C', 16);
          }
        }
        hudDirty = true;
        if (e.type === 'boss_zhulong') {
          this.nightPhaseRemaining = 0;
        }
        this.destroyEnemyObjects(e);
        this.enemies.splice(i, 1);

        if (this.lives <= 0) {
          this.lives = 0;
          if (this.isEndlessMode()) {
            this.settleEndlessRun();
            return;
          }
          this.nightPhaseRemaining = 0;
          this.screen = 'gameover';
          this.closeMenu();
          this.activateSkill(null);
          this.onSpawnPreview?.(null);
          this.audio?.playResult(false);
          this.emitHud();
          return;
        }
        continue;
      }

      const sample = road.getPointAtDistance(e.dist);
      e.x = sample.x;
      e.y = sample.y;

      // Auto horizontal flip strictly matching movement direction vx (with small hysteresis to avoid vertical jitter)
      const dirX = Math.cos(sample.angle);
      if (dirX < -0.08) e.facingLeft = true;
      else if (dirX > 0.08) e.facingLeft = false;

      const isSerpentine =
        e.type === 'boss_xiangliu' || e.type === 'boss_zhulong' || e.type === 'boss_yinglong';
      const isFloatingFox =
        e.type === 'jiuwei' || e.type === 'fox_clone' || e.type === 'boss_jiuwei_king';
      const isBifang = e.type === 'bifang';

      const baseSX = effectiveSize / Math.max(1, e.sprite.frame.width);
      const baseSY = effectiveSize / Math.max(1, e.sprite.frame.height);
      const flyLift = e.isFlying ? 32 : 0;

      let animOffX = 0;
      let animOffY = 0;
      let rot = 0;
      let multX = 1;
      let multY = 1;

      if (e.stunTimer > 0) {
        // Stunned wobble
        rot = Math.sin(this.ambientTime * 22 + e.id) * 0.08;
      } else if (isBifang) {
        // 毕方火鸟: 大幅度上下扇翼 + 机身俯仰 + 飘落火星
        const flap = Math.sin(e.bobPhase * 2.15);
        animOffY = Math.sin(e.bobPhase) * 8.5 - flap * 3.5;
        rot = flap * 0.14;
        multX = 1 - flap * 0.11;
        multY = 1 + flap * 0.22;

        e.emberTimer -= dt;
        if (e.emberTimer <= 0) {
          e.emberTimer = 0.15;
          this.vfx.spawnEmberSpark(
            e.x + (Math.random() - 0.5) * 14,
            e.y - flyLift + animOffY + 6,
            -dirX * 18
          );
        }
      } else if (isSerpentine) {
        // 相柳 / 烛龙 / 玄渊应龙: S 形正弦扭动游动 + 机身摆尾倾角
        const nx = -Math.sin(sample.angle);
        const ny = Math.cos(sample.angle);
        const slither = Math.sin(this.ambientTime * 5.2 + e.id);
        animOffX = nx * slither * 5.5;
        animOffY = ny * slither * 5.5 + Math.cos(this.ambientTime * 3.8 + e.id) * 3.5;
        rot = slither * 0.14;
        multX = 1 + Math.cos(this.ambientTime * 5.2 + e.id) * 0.06;
        multY = 1 - Math.cos(this.ambientTime * 5.2 + e.id) * 0.05;
      } else if (isFloatingFox) {
        // 九尾墨狐 / 九尾天狐: 灵动飘浮摆尾
        const glide = Math.sin(e.bobPhase * 0.95);
        animOffY = glide * 5.5 - 3;
        rot = Math.cos(e.bobPhase * 0.95) * 0.08;
        multX = 1 + glide * 0.05;
        multY = 1 - glide * 0.04;
      } else if (isBlocked) {
        // 近战交锋顿挫冲撞
        const clash = Math.max(0, Math.sin(e.bobPhase * 1.1));
        const targetX = blocker ? blocker.x : heroBlocker ? heroBlocker.x : wallBlocker ? wallBlocker.x : e.x;
        const targetY = blocker ? blocker.y : heroBlocker ? heroBlocker.y : wallBlocker ? wallBlocker.y : e.y;
        const angToB = Math.atan2(targetY - e.y, targetX - e.x);
        animOffX = Math.cos(angToB) * clash * 7;
        animOffY = Math.sin(angToB) * clash * 5 - clash * 2.5;
        rot = (Math.cos(angToB) >= 0 ? 1 : -1) * clash * 0.16;
        multX = 1 + clash * 0.09;
        multY = 1 - clash * 0.07;
      } else {
        // 步行/奔跑类异兽 (墨滴、饕餮、刑天、穷奇、帝江、夫诸、共工、小墨灵):
        // 明显上下弹跳步态 + 左右摇摆倾角 + Squash & Stretch 弹性变形 + 落地水墨烟尘
        const sinVal = Math.sin(e.bobPhase);
        const hop = Math.abs(sinVal);
        const isHeavy = e.type === 'taotie' || e.type === 'boss_xingtian' || e.type === 'boss_gonggong';
        const isBouncy = e.type === 'drop' || e.type === 'dijiang' || e.type === 'fuzhu';
        const hopAmp = isBouncy ? 9.5 : isHeavy ? 6.2 : 7.4;
        const tiltAmp = isHeavy ? 0.11 : 0.13;
        const squashAmp = isBouncy ? 0.22 : isHeavy ? 0.16 : 0.18;

        animOffY = -hop * hopAmp;
        rot = sinVal * tiltAmp;
        // Stretch vertically near hop peak, squash horizontally on landing
        const ss = (hop - 0.42) * squashAmp;
        multX = 1 - ss * 0.78;
        multY = 1 + ss;

        // Detect landing zero-crossing -> spawn subtle footstep ink dust
        if (e.prevBobSin * sinVal <= 0 && e.prevBobSin !== 0) {
          this.vfx.spawnFootstepInkDust(
            e.x,
            e.y + effectiveSize * 0.22,
            isHeavy ? 1.25 : isBouncy ? 0.75 : 0.9
          );
        }
        e.prevBobSin = sinVal;
      }

      // Hit recoil jolt & squash (受击瞬间轻微向后顿挫挤压)
      if (e.hitRecoilTimer > 0) {
        const rf = e.hitRecoilTimer / 0.11;
        animOffX += e.hitRecoilDirX * 6.5 * rf;
        animOffY += e.hitRecoilDirY * 4.5 * rf;
        multX *= 1 - 0.15 * rf;
        multY *= 1 + 0.18 * rf;
      }

      e.sprite.setPosition(e.x + animOffX, e.y - effectiveSize * 0.16 - flyLift + animOffY);
      e.sprite.setDepth((e.isFlying ? 28 : 20) + Math.floor(e.y / 60));
      e.sprite.setFlipX(e.facingLeft);
      e.sprite.setScale(baseSX * multX, baseSY * multY);
      e.sprite.setRotation(rot);

      if (e.bossLabel) {
        e.bossLabel.setPosition(e.x + animOffX * 0.3, e.y - effectiveSize * 0.74 - flyLift + animOffY * 0.4);
      }

      // Continuous fading ink afterimages for 小墨灵, 九尾墨狐, 九尾天狐, 相柳, 烛龙, 玄渊应龙
      const needsTrail =
        e.type === 'spirit' ||
        (e.type === 'jiuwei' && !e.stealthed) ||
        e.type === 'boss_jiuwei_king' ||
        isSerpentine;
      if (needsTrail && e.stunTimer <= 0 && !isBlocked) {
        e.afterimageTimer -= dt;
        if (e.afterimageTimer <= 0) {
          e.afterimageTimer = isSerpentine ? 0.11 : e.type === 'jiuwei' ? 0.16 : 0.12;
          const ghost = this.add.image(e.sprite.x, e.sprite.y, cfg.textureKey);
          ghost.setDisplaySize(effectiveSize * 0.94, effectiveSize * 0.94);
          ghost.setFlipX(e.sprite.flipX);
          ghost.setRotation(e.sprite.rotation);
          ghost.setAlpha(isSerpentine ? 0.24 : 0.26);
          if (isSerpentine) {
            ghost.setTint(COLORS.INK_DEEP).setTintMode(Phaser.TintModes.MULTIPLY);
          }
          ghost.setDepth(e.sprite.depth - 1);
          this.tweens.add({
            targets: ghost,
            alpha: 0,
            scaleX: ghost.scaleX * 0.84,
            scaleY: ghost.scaleY * 0.84,
            duration: isSerpentine ? 380 : 320,
            onComplete: () => ghost.destroy(),
          });
        }
      }

      this.drawEnemyStatusAndHp(e, effectiveSize, Boolean(cfg.isBoss), inPoisonHaste);
    }

    if (hudDirty) this.emitHud();
  }

  private drawEnemyStatusAndHp(e: EnemyEntity, size: number, isBoss: boolean, inPoisonHaste = false): void {
    const sg = e.statusGfx;
    sg.clear();
    const road = this.roads[e.pathIndex] ?? this.roads[0];
    const t = this.ambientTime;

    // 1. Multi-segment sinusoidal S-wave serpentine/dragon body & tail for 相柳 / 烛龙 / 玄渊应龙
    if (e.type === 'boss_xiangliu' || e.type === 'boss_zhulong' || e.type === 'boss_yinglong') {
      const segCount = 8;
      const stepDist = e.type === 'boss_xiangliu' ? 13 : 16;
      const bodyCol =
        e.type === 'boss_xiangliu'
          ? 0x264844
          : e.type === 'boss_zhulong'
          ? 0x7c261d
          : 0x1c2838;
      const ridgeCol =
        e.type === 'boss_xiangliu'
          ? 0x58baa8
          : e.type === 'boss_zhulong'
          ? 0xf4c868
          : 0x78c4d8;

      const pts: Array<{ x: number; y: number; r: number }> = [];
      for (let k = 1; k <= segCount; k++) {
        const d = Math.max(0, e.dist - k * stepDist);
        const pt = road.getPointAtDistance(d);
        const nx = -Math.sin(pt.angle);
        const ny = Math.cos(pt.angle);
        const wave = Math.sin(t * 5.2 - k * 0.78 + e.id) * (7.5 + k * 1.4);
        const frac = 1 - k / (segCount + 1);
        pts.push({
          x: pt.x + nx * wave,
          y: pt.y + ny * wave - size * 0.1,
          r: (size * 0.22) * (0.28 + frac * 0.72),
        });
      }
      // Draw tapering ink-wash S-wave segments from tail to neck
      for (let k = pts.length - 1; k >= 0; k--) {
        const p = pts[k];
        const a = 0.25 + (1 - k / pts.length) * 0.48;
        sg.fillStyle(bodyCol, a);
        sg.fillCircle(p.x, p.y, p.r);
        sg.lineStyle(1.6, ridgeCol, a * 0.9);
        sg.strokeCircle(p.x, p.y, p.r * 0.72);
      }
    }

    // 2. Dynamic flapping flame-ink wing arcs for 毕方火鸟
    if (e.type === 'bifang') {
      const flap = Math.sin(e.bobPhase * 2.15);
      const wx = e.sprite.x;
      const wy = e.sprite.y;
      const wingLift = -flap * 16;
      sg.lineStyle(3.2, COLORS.VERMILION, 0.72);
      sg.beginPath();
      sg.moveTo(wx - 6, wy);
      sg.lineTo(wx - 26, wy + wingLift - 4);
      sg.lineTo(wx - 34, wy + wingLift + 5);
      sg.moveTo(wx + 6, wy);
      sg.lineTo(wx + 26, wy + wingLift - 4);
      sg.lineTo(wx + 34, wy + wingLift + 5);
      sg.strokePath();
      sg.lineStyle(1.6, COLORS.GOLD_SEAL, 0.85);
      sg.beginPath();
      sg.moveTo(wx - 8, wy - 2);
      sg.lineTo(wx - 28, wy + wingLift - 2);
      sg.moveTo(wx + 8, wy - 2);
      sg.lineTo(wx + 28, wy + wingLift - 2);
      sg.strokePath();
    }

    // 3. Flowing sine-wave ink-smoke tails for 九尾墨狐 / 九尾天狐
    if ((e.type === 'jiuwei' || e.type === 'boss_jiuwei_king') && !e.stealthed) {
      const tailDir = e.facingLeft ? 1 : -1;
      const tx = e.sprite.x + tailDir * (size * 0.22);
      const ty = e.sprite.y + 4;
      const tailCount = e.type === 'boss_jiuwei_king' ? 5 : 3;
      for (let k = 0; k < tailCount; k++) {
        const spread = (k - (tailCount - 1) / 2) * 8;
        sg.lineStyle(2.4, k % 2 === 0 ? COLORS.INK_DEEP : COLORS.VERMILION, 0.45);
        sg.beginPath();
        for (let seg = 0; seg <= 4; seg++) {
          const f = seg / 4;
          const px = tx + tailDir * (f * 26);
          const py = ty + spread * f + Math.sin(t * 5.6 - seg * 0.9 + k * 1.1 + e.id) * (5.5 * f);
          if (seg === 0) sg.moveTo(px, py);
          else sg.lineTo(px, py);
        }
        sg.strokePath();
      }
    }

    // Ground shadow for flying 毕方火鸟
    if (e.isFlying) {
      const shadowPulse = 1 - Math.sin(e.bobPhase) * 0.08;
      sg.fillStyle(COLORS.INK_DEEP, 0.24);
      sg.fillEllipse(e.x, e.y + 8, size * 0.62 * shadowPulse, size * 0.22 * shadowPulse);
    }

    // Toxic haste ring when boosted by 相柳's trail
    if (inPoisonHaste) {
      sg.lineStyle(2, 0x4ca896, 0.75);
      sg.strokeEllipse(e.x, e.y + size * 0.22, size * 0.82, size * 0.3);
    }

    if (e.slowTimer > 0) {
      sg.fillStyle(e.poisonTimer > 0 ? COLORS.INDIGO_SWAMP : COLORS.INK_DEEP, 0.3);
      sg.fillEllipse(e.x, e.y + size * 0.24, size * 0.86, size * 0.34);
      sg.lineStyle(1.8, e.poisonTimer > 0 ? COLORS.CELADON : COLORS.INK_DEEP, 0.62);
      sg.strokeEllipse(e.x, e.y + size * 0.24, size * 0.94, size * 0.38);
    }

    if (e.armorShredTimer > 0) {
      sg.lineStyle(2, COLORS.GOLD_SEAL, 0.85);
      sg.strokeCircle(e.x, e.y - size * 0.14, size * 0.42);
    }

    if (e.stunTimer > 0) {
      sg.lineStyle(2.4, COLORS.VERMILION, 0.85);
      sg.strokeEllipse(e.x, e.y + size * 0.24, size * 0.78, size * 0.32);
    }

    // Enraged vermilion war-aura for 刑天
    if (e.type === 'boss_xingtian' && e.enraged) {
      const pulse = 1 + Math.sin(this.ambientTime * 8) * 0.08;
      sg.fillStyle(COLORS.VERMILION, 0.16);
      sg.fillEllipse(e.x, e.y + size * 0.14, size * 0.95 * pulse, size * 0.44 * pulse);
      sg.lineStyle(2.8, COLORS.VERMILION, 0.85);
      sg.strokeEllipse(e.x, e.y + size * 0.14, size * 0.95 * pulse, size * 0.44 * pulse);
    }

    // Subtle ghostly ink-smoke aura for 九尾墨狐
    if (e.stealthed) {
      sg.fillStyle(0x282624, 0.18);
      sg.fillCircle(e.x, e.y - size * 0.14, size * 0.38);
      sg.lineStyle(1.8, COLORS.INK_MID, 0.5);
      sg.strokeCircle(e.x, e.y - size * 0.14, size * 0.4);
    }

    const flyLift = e.isFlying ? 32 : 0;
    const hb = e.hpBar;
    hb.clear();
    const barW = e.type === 'boss_zhulong' ? 98 : isBoss ? 82 : Math.max(32, size * 0.68);
    const barH = e.type === 'boss_zhulong' ? 8 : isBoss ? 7 : 5;
    const bx = e.x - barW / 2;
    const by = e.y - size * 0.6 - flyLift;

    if (e.hp < e.maxHp || isBoss) {
      const ratio = Phaser.Math.Clamp(e.hp / e.maxHp, 0, 1);

      hb.fillStyle(0xf5efe2, 0.92);
      hb.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
      hb.fillStyle(COLORS.INK_DEEP, 0.28);
      hb.fillRect(bx, by, barW, barH);
      hb.fillStyle(COLORS.VERMILION, 0.95);
      hb.fillRect(bx, by, barW * ratio, barH);
      hb.lineStyle(1, COLORS.INK_DEEP, 0.6);
      hb.strokeRect(bx - 1, by - 1, barW + 2, barH + 2);
    }

    // Clean overhead status icons for the 6 ShanHai beasts & 3 Bosses
    const ix = e.x;
    const iy = by - 11;
    if (e.type === 'taotie') {
      // Shield icon (turns gold-cracked when armor-shredded)
      const shredded = e.armorShredTimer > 0;
      hb.fillStyle(shredded ? COLORS.GOLD_SEAL : 0x2c2a28, 0.94);
      hb.beginPath();
      hb.moveTo(ix, iy - 7);
      hb.lineTo(ix + 6.5, iy - 4);
      hb.lineTo(ix + 5.5, iy + 2.5);
      hb.lineTo(ix, iy + 7);
      hb.lineTo(ix - 5.5, iy + 2.5);
      hb.lineTo(ix - 6.5, iy - 4);
      hb.closePath();
      hb.fillPath();
      hb.lineStyle(1.4, shredded ? COLORS.VERMILION : 0xf6efe2, 0.95);
      hb.strokePath();
    } else if (e.type === 'dijiang') {
      // Three-droplet split cluster badge
      hb.fillStyle(0xf6efe2, 0.92);
      hb.fillCircle(ix, iy, 8);
      hb.fillStyle(COLORS.INK_DEEP, 0.95);
      hb.fillCircle(ix, iy - 2.5, 2.7);
      hb.fillCircle(ix - 3.2, iy + 2.5, 2.4);
      hb.fillCircle(ix + 3.2, iy + 2.5, 2.4);
    } else if (e.type === 'jiuwei') {
      // Stealth smoke / revealed vermilion eye icon
      hb.fillStyle(e.stealthed ? 0x2a2726 : 0xf6efe2, 0.92);
      hb.fillCircle(ix, iy, 7.5);
      hb.lineStyle(1.4, e.stealthed ? COLORS.INK_LIGHT : COLORS.VERMILION, 0.9);
      hb.strokeCircle(ix, iy, 7.5);
      if (e.stealthed) {
        hb.lineStyle(1.6, 0xf6efe2, 0.9);
        hb.beginPath();
        hb.moveTo(ix - 4.5, iy - 3.5);
        hb.lineTo(ix + 4.5, iy + 3.5);
        hb.strokePath();
      } else {
        hb.fillStyle(COLORS.VERMILION, 0.95);
        hb.fillCircle(ix, iy, 2.8);
      }
    } else if (e.type === 'bifang') {
      // Celadon-vermilion fire-bird wing emblem
      hb.fillStyle(0xf6efe2, 0.92);
      hb.fillCircle(ix, iy, 7.5);
      hb.lineStyle(1.8, 0x2e6b61, 0.95);
      hb.beginPath();
      hb.moveTo(ix - 6, iy + 1);
      hb.lineTo(ix - 2, iy - 3);
      hb.lineTo(ix, iy + 1);
      hb.lineTo(ix + 2, iy - 3);
      hb.lineTo(ix + 6, iy + 1);
      hb.strokePath();
      hb.fillStyle(COLORS.VERMILION, 0.95);
      hb.fillCircle(ix, iy - 3.2, 1.8);
    } else if (e.type === 'fuzhu') {
      // Celadon-green water healing cross badge
      hb.fillStyle(0xf6efe2, 0.94);
      hb.fillCircle(ix, iy, 7.5);
      hb.lineStyle(1.2, 0x2e7d60, 0.9);
      hb.strokeCircle(ix, iy, 7.5);
      hb.fillStyle(0x2e7d60, 0.96);
      hb.fillRect(ix - 1.6, iy - 4.8, 3.2, 9.6);
      hb.fillRect(ix - 4.8, iy - 1.6, 9.6, 3.2);
    } else if (e.type === 'qiongqi') {
      // Dark iron seal-lock emblem
      hb.fillStyle(0x1e1b1b, 0.95);
      hb.fillRoundedRect(ix - 6, iy - 3, 12, 9, 2);
      hb.lineStyle(1.6, COLORS.VERMILION, 0.95);
      hb.strokeRoundedRect(ix - 6, iy - 3, 12, 9, 2);
      hb.beginPath();
      hb.arc(ix, iy - 3, 3.6, Math.PI, 0, false);
      hb.strokePath();
    } else if (isBoss) {
      // Gold & vermilion imperial mythic crown crest
      hb.fillStyle(e.enraged ? COLORS.VERMILION : COLORS.GOLD_SEAL, 0.98);
      hb.beginPath();
      hb.moveTo(ix - 8, iy + 4);
      hb.lineTo(ix - 6, iy - 5);
      hb.lineTo(ix - 2, iy);
      hb.lineTo(ix, iy - 7);
      hb.lineTo(ix + 2, iy);
      hb.lineTo(ix + 6, iy - 5);
      hb.lineTo(ix + 8, iy + 4);
      hb.closePath();
      hb.fillPath();
      hb.lineStyle(1.2, e.enraged ? 0xf6d88c : COLORS.VERMILION, 0.95);
      hb.strokePath();
    }
  }

  private damageEnemy(
    enemy: EnemyEntity,
    rawDamage: number,
    opts?: {
      ignoreArmor?: boolean;
      trueDamage?: boolean;
      isCrit?: boolean;
      silentFlash?: boolean;
      sourceTower?: TowerEntity;
      isDot?: boolean;
      isSingleTarget?: boolean;
      fromHero?: boolean;
      noSplashRecursion?: boolean;
      impactAngle?: number;
    }
  ): void {
    if (!enemy.alive) return;

    const eCfg = ENEMY_CONFIGS[enemy.type];
    const baseArmorAfterShred = Math.max(0, enemy.armor * (1 - enemy.armorShredRatio));
    const scrollArmorPierce = this.hasScroll('armor_pierce_edge') ? 0.4 : 0;
    const totalPierce = Math.min(1, this.metaBonuses.globalArmorPierce + scrollArmorPierce);
    // 剑指苍穹羁绊：单体攻击 100% 破甲
    const bondIgnoreArmor = Boolean(opts?.isSingleTarget && this.hasBond('bond_jianzhi'));
    const effArmor =
      opts?.ignoreArmor || opts?.trueDamage || bondIgnoreArmor
        ? 0
        : Math.max(0, baseArmorAfterShred * (1 - totalPierce));
    const slowMult = enemy.slowTimer > 0 ? 1.15 + this.metaBonuses.slowedVulnBonus : 1;
    const vulnMult = 1 + enemy.vulnBonus;
    const dotMult = opts?.isDot ? this.metaBonuses.dotDamageMult : 1;
    // 剑指苍穹羁绊：对 Boss 增伤 40%
    const bossBonusMult = eCfg.isBoss && this.hasBond('bond_jianzhi') ? 1.4 : 1;

    // Global crit roll for towers that didn't already roll crit
    let critMult = 1;
    let isCrit = Boolean(opts?.isCrit);
    if (!isCrit && !opts?.isDot && opts?.sourceTower) {
      const aura = this.getTowerAttackAuraBonus(opts.sourceTower);
      const scrollCrit = this.hasScroll('crit_ink_blast') ? 0.1 : 0;
      const totalCrit = this.metaBonuses.globalCritChance + aura.critBonus + scrollCrit;
      if (totalCrit > 0 && Math.random() <= totalCrit) {
        isCrit = true;
        critMult = 2.0;
      }
    }

    const prevHp = Math.max(0, enemy.hp);
    const finalDmg = opts?.trueDamage
      ? rawDamage * dotMult * bossBonusMult
      : rawDamage * dotMult * critMult * (1 - effArmor) * slowMult * vulnMult * bossBonusMult;
    enemy.hp -= finalDmg;
    const actualDealt = Math.min(prevHp, Math.max(0, finalDmg));
    const isLethalHit = enemy.hp <= 0;
    this.recordContribution(opts?.sourceTower, opts?.fromHero, actualDealt, isLethalHit);

    if (!opts?.silentFlash) {
      // 0.08s 朱砂红 / 纯白受击闪白
      enemy.hitFlashTimer = 0.08;
      const flashCol = isCrit || Math.random() < 0.45 ? COLORS.VERMILION : 0xffffff;
      enemy.sprite.setTint(flashCol).setTintMode(Phaser.TintModes.FILL);

      if (!opts?.isDot) {
        // Compute hit knockback angle (away from attacker)
        let impAng = opts?.impactAngle;
        if (impAng === undefined) {
          if (opts?.sourceTower) {
            impAng = Math.atan2(enemy.y - opts.sourceTower.y, enemy.x - opts.sourceTower.x);
          } else if (opts?.fromHero && this.hero) {
            impAng = Math.atan2(enemy.y - this.hero.y, enemy.x - this.hero.x);
          } else {
            impAng = enemy.facingLeft ? 0 : Math.PI;
          }
        }
        // 轻微向后顿挫挤压
        enemy.hitRecoilTimer = 0.11;
        enemy.hitRecoilDirX = Math.cos(impAng);
        enemy.hitRecoilDirY = Math.sin(impAng);

        const hitAccent = opts?.sourceTower ? this.getTowerAccentColor(opts.sourceTower) : COLORS.INK_DEEP;
        this.vfx.spawnHitInkSplatter(
          enemy.x,
          enemy.y - (enemy.isFlying ? 28 : 4),
          hitAccent,
          isCrit,
          impAng
        );
      }
    }
    if (isCrit) {
      this.vfx.spawnCritCalligraphyNumber(enemy.x, enemy.y - 36, Math.round(finalDmg));
      // 奇遇画卷「暴击墨爆」：暴击引发水墨爆炸，对周围造成 65% 溅射伤害
      if (!opts?.noSplashRecursion && this.hasScroll('crit_ink_blast')) {
        const blastR = 92;
        const splashDmg = Math.round(finalDmg * 0.65);
        this.vfx.spawnInkBloom(enemy.x, enemy.y, 1.05);
        for (const other of this.enemies) {
          if (!other.alive || other.id === enemy.id) continue;
          if (Phaser.Math.Distance.Between(enemy.x, enemy.y, other.x, other.y) <= blastR) {
            this.damageEnemy(other, splashDmg, { ignoreArmor: true, noSplashRecursion: true });
          }
        }
      }
    }

    // 奇遇画卷「落笔惊雷」：塔攻击命中 14% 概率降下 95 点真实伤害朱砂墨雷
    if (
      !opts?.noSplashRecursion &&
      !opts?.isDot &&
      opts?.sourceTower &&
      this.hasScroll('thunder_calligraphy') &&
      Math.random() <= 0.14
    ) {
      this.vfx.spawnFloatingText(enemy.x, enemy.y - 44, '墨雷 -95', '#6B5B95', 12);
      if (enemy.alive) {
        this.damageEnemy(enemy, 95, { trueDamage: true, noSplashRecursion: true });
      }
    }

    // 刑天: <50% HP berserk trigger
    if (enemy.type === 'boss_xingtian' && !enemy.enraged && enemy.hp > 0 && enemy.hp / enemy.maxHp <= 0.5) {
      this.triggerXingtianBerserk(enemy);
    }

    if (enemy.hp <= 0) {
      enemy.alive = false;
      enemy.blockedById = null;
      const cfg = ENEMY_CONFIGS[enemy.type];

      // 锋芒系「杀意狂暴」: 击杀后 3 秒攻速提升
      if (opts?.sourceTower && this.metaBonuses.killFrenzyBonus > 0) {
        opts.sourceTower.frenzyTimer = 3.0;
      }

      if (enemy.type === 'boss_zhulong') {
        this.nightPhaseRemaining = 0;
      }

      // 水墨主将经验获取（附近击杀或主将击杀获得全额经验，远处获得35%）
      if (this.hero) {
        const baseXp = cfg.isBoss ? 180 : cfg.isElite ? 45 : 16;
        const nearHero =
          this.hero.alive && Phaser.Math.Distance.Between(this.hero.x, this.hero.y, enemy.x, enemy.y) <= 280;
        this.grantHeroXp(opts?.fromHero || nearHero ? baseXp : Math.max(5, Math.round(baseXp * 0.35)));
      }

      // 二郎神杨戬「天眼赏金」: +35% / +70% bonus ink when enemy dies in range
      let bountyMult = 1;
      for (const t of this.towers) {
        if (t.branchId !== 'seal_yangjian' || t.skillLevels[1] <= 0) continue;
        const range = this.getTowerStats(t).range;
        if (Phaser.Math.Distance.Between(t.x, t.y, enemy.x, enemy.y) <= range + 28) {
          const m = t.skillLevels[1] >= 2 ? 1.7 : 1.35;
          if (m > bountyMult) bountyMult = m;
        }
      }

      // 奇遇画卷「重赏之下」：掉落墨韵翻倍
      const scrollBountyMult = this.hasScroll('double_bounty_haste') ? 2 : 1;
      const baseReward = enemy.overrideReward ?? cfg.reward;
      const finalReward = Math.round(baseReward * bountyMult * scrollBountyMult * this.metaBonuses.killInkMult);
      this.ink += finalReward;
      this.score += finalReward * 10;
      this.defeatedCount += 1;

      // 0.35s 阵亡消散演出: 爆散成浓淡墨滴 + 宣纸水墨晕染渐隐
      const effSize = cfg.displaySize * (1 + enemy.devourStacks * 0.08);
      this.vfx.spawnEnemyDeathDissolve({
        x: enemy.sprite.x,
        y: enemy.sprite.y,
        textureKey: cfg.textureKey,
        displaySize: effSize,
        flipX: enemy.sprite.flipX,
        rotation: enemy.sprite.rotation,
        depth: enemy.sprite.depth,
        isBoss: cfg.isBoss,
        isElite: cfg.isElite,
      });

      const bloomScale = cfg.isBoss ? 1.95 : enemy.type === 'qiongqi' || enemy.type === 'taotie' ? 1.35 : 0.85;
      this.vfx.spawnInkBloom(enemy.x, enemy.y, bloomScale);

      // Boss 阵亡: 0.2 秒慢动作顿帧 + 全屏水墨散花特效
      if (cfg.isBoss) {
        this.hitStopTimer = 0.2;
        this.vfx.spawnBossDeathInkBlossom(
          enemy.x,
          enemy.y,
          this.levelCfg.worldWidth,
          this.levelCfg.worldHeight,
          cfg.name
        );
      }

      if (bountyMult > 1 || scrollBountyMult > 1) {
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 26, `+${finalReward} 赏墨`, '#B68B4C', 14);
      } else {
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 24, `+${finalReward}`, '#1E1D1B', 13);
      }
      this.audio?.playEnemyDefeat();

      // 帝江: splits immediately into 3 fast 「小墨灵」 upon death!
      if (enemy.type === 'dijiang') {
        this.audio?.playEnemySplit();
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 40, '浑敦分裂×3！', '#C83C2B', 14);
        for (const off of [-16, 0, 14]) {
          const child = this.spawnEnemy('spirit', enemy.pathIndex, {
            startDist: enemy.dist + off,
            overrideSpeed: 118,
            overrideHp: 44,
            overrideReward: 5,
          });
          this.vfx.spawnInkBloom(child.x, child.y, 0.52);
        }
      }

      // 幽冥判官羁绊（钟馗+孟婆）：毒墨区阵亡异兽水墨爆炸并产双倍墨傀
      const youmingActive = this.hasBond('bond_youming');
      const diedInPoison = enemy.swampMarkTimer > 0 || enemy.poisonTimer > 0;
      if (youmingActive && diedInPoison && !opts?.noSplashRecursion) {
        const expR = 108;
        const expDmg = 115 + Math.round(enemy.maxHp * 0.18);
        this.vfx.spawnTowerRecycleBlast(enemy.x, enemy.y, expR);
        this.vfx.spawnFloatingText(enemy.x, enemy.y - 52, '幽冥墨爆！', '#3B6E68', 14);
        for (const other of this.enemies) {
          if (!other.alive || other.id === enemy.id) continue;
          if (Phaser.Math.Distance.Between(enemy.x, enemy.y, other.x, other.y) <= expR) {
            this.damageEnemy(other, expDmg, { ignoreArmor: true, noSplashRecursion: true });
          }
        }
      }

      // 孟婆「奈何招魂」 + 玄奇系「招魂墨傀」 + 幽冥判官双倍墨傀
      let spawnedPuppet = false;
      const sumMult = this.getSummonStatMult();
      const puppetCopies = youmingActive && diedInPoison ? 2 : 1;
      const puppetCapBonus = youmingActive ? 3 : 0;
      if (!enemy.isFlying && enemy.swampMarkTimer > 0 && enemy.swampMarkTowerId !== null) {
        const mengpoTower = this.towers.find((t) => t.id === enemy.swampMarkTowerId && t.branchId === 'inkstone_mengpo');
        if (mengpoTower && (mengpoTower.skillLevels[1] > 0 || youmingActive)) {
          const skLv = Math.max(1, mengpoTower.skillLevels[1]);
          const maxPuppets = (skLv >= 2 ? 5 : 3) + this.metaBonuses.extraSummonCount + puppetCapBonus;
          const curPuppets = this.swordsmen.filter(
            (s) => s.alive && s.kind === 'puppet' && s.ownerTowerId === mengpoTower.id
          ).length;
          const chance = skLv >= 2 || youmingActive ? 1.0 : 0.6;
          if (curPuppets < maxPuppets && Math.random() <= chance) {
            const toMake = Math.min(puppetCopies, maxPuppets - curPuppets);
            for (let k = 0; k < toMake; k++) {
              this.spawnAllyUnit({
                kind: 'puppet',
                ownerTowerId: mengpoTower.id,
                permanent: false,
                x: enemy.x + (k === 0 ? -10 : 10),
                y: enemy.y,
                hp: Math.round((skLv >= 2 ? 200 : 135) * sumMult),
                damage: Math.round((skLv >= 2 ? 34 : 22) * sumMult),
                duration: skLv >= 2 ? 13 : 10,
              });
            }
            this.vfx.spawnFloatingText(
              enemy.x,
              enemy.y - 42,
              toMake >= 2 ? '幽冥双傀！' : '奈何招魂',
              '#3B4D52',
              13
            );
            spawnedPuppet = true;
          }
        }
      }
      if (
        !spawnedPuppet &&
        !enemy.isFlying &&
        (this.metaBonuses.necroPuppetChance > 0 || (youmingActive && diedInPoison)) &&
        (enemy.slowTimer > 0 || enemy.stunTimer > 0 || enemy.poisonTimer > 0)
      ) {
        const curGlobalPuppets = this.swordsmen.filter((s) => s.alive && s.kind === 'puppet').length;
        const cap = 6 + this.metaBonuses.extraSummonCount + puppetCapBonus;
        const chance = youmingActive && diedInPoison ? 1.0 : this.metaBonuses.necroPuppetChance;
        if (curGlobalPuppets < cap && Math.random() <= chance) {
          const toMake = Math.min(puppetCopies, cap - curGlobalPuppets);
          for (let k = 0; k < toMake; k++) {
            this.spawnAllyUnit({
              kind: 'puppet',
              permanent: false,
              x: enemy.x + (k === 0 ? -10 : 10),
              y: enemy.y,
              hp: Math.round(145 * sumMult),
              damage: Math.round(24 * sumMult),
              duration: 10,
            });
          }
          this.vfx.spawnFloatingText(enemy.x, enemy.y - 42, toMake >= 2 ? '幽冥双傀！' : '招魂墨傀', '#3B4D52', 13);
        }
      }

      this.destroyEnemyObjects(enemy);
      this.emitHud();
    }
  }

  private destroyEnemyObjects(e: EnemyEntity): void {
    e.sprite.destroy();
    e.hpBar.destroy();
    e.statusGfx.destroy();
    e.bossLabel?.destroy();
  }

  private getEnemyProgress(e: EnemyEntity): number {
    const road = this.roads[e.pathIndex] ?? this.roads[0];
    return road.totalLength > 0 ? e.dist / road.totalLength : 0;
  }

  private canTowerTargetEnemy(tower: TowerEntity, e: EnemyEntity): boolean {
    if (!e.alive) return false;
    // Flying enemies can be targeted by brush, fan, guqin, furnace, and altar_houyi
    if (e.isFlying) {
      const canHitAir =
        tower.type === 'brush' ||
        tower.type === 'fan' ||
        tower.type === 'guqin' ||
        tower.type === 'furnace' ||
        tower.branchId === 'altar_houyi';
      if (!canHitAir) return false;
    }
    // Stealthed enemies can be targeted by inkstone, Yangjian (with 天眼), Fuxi (with 八卦), or Zhongkui
    if (e.stealthed) {
      const canSeeStealth =
        tower.type === 'inkstone' ||
        (tower.branchId === 'seal_yangjian' && tower.skillLevels[1] > 0) ||
        tower.branchId === 'brush_zhongkui';
      if (!canSeeStealth) return false;
    }
    return true;
  }

  /** 锋芒系终极基石「剑意通神」: 任意神话人物放技能时，全图所有防御塔齐射追踪剑气！ */
  private triggerKeystoneSwordVolley(caster: TowerEntity): void {
    if (!this.metaBonuses.keystoneSwordVolley) return;
    const aliveEnemies = this.enemies.filter((e) => e.alive && !e.stealthed);
    if (aliveEnemies.length === 0) return;

    this.vfx.spawnFloatingText(caster.x, caster.y - 54, '剑意通神 · 全图齐射！', '#C83C2B', 15);
    for (const t of this.towers) {
      if (t.sealTimer > 0) continue;
      let nearest = aliveEnemies[0];
      let bestDist = Infinity;
      for (const e of aliveEnemies) {
        if (!e.alive) continue;
        const d = Phaser.Math.Distance.Between(t.x, t.y, e.x, e.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = e;
        }
      }
      if (!nearest || !nearest.alive) continue;
      const volleyDmg = Math.round(45 + t.level * 22);
      this.vfx.spawnKeystoneSwordVolley(t.x, t.y - 12, nearest.x, nearest.y - (nearest.isFlying ? 32 : 8));
      this.damageEnemy(nearest, volleyDmg, { ignoreArmor: true, sourceTower: t });
    }
  }

  private drawTowerSealEffect(tower: TowerEntity): void {
    const g = tower.sealGfx;
    g.clear();
    if (tower.sealTimer <= 0) {
      tower.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      return;
    }

    tower.sprite.setTint(0x706a68).setTintMode(Phaser.TintModes.MULTIPLY);

    const pulse = 1 + Math.sin(this.ambientTime * 7 + tower.id) * 0.08;
    const x = tower.x;
    const y = tower.y - 4;

    g.fillStyle(0x161414, 0.42);
    g.fillCircle(x, y, 34 * pulse);
    g.lineStyle(2.4, 0x1e1b1b, 0.85);
    g.strokeCircle(x, y, 32 * pulse);

    g.lineStyle(4.2, 0x141212, 0.92);
    g.beginPath();
    g.moveTo(x - 24, y - 20);
    g.lineTo(x + 24, y + 20);
    g.moveTo(x + 24, y - 20);
    g.lineTo(x - 24, y + 20);
    g.strokePath();

    g.lineStyle(1.4, COLORS.VERMILION, 0.72);
    g.beginPath();
    g.moveTo(x - 22, y - 18);
    g.lineTo(x + 22, y + 18);
    g.moveTo(x + 22, y - 18);
    g.lineTo(x - 22, y + 18);
    g.strokePath();

    g.fillStyle(0x1e1b1b, 0.96);
    g.fillRoundedRect(x - 8, y - 6, 16, 13, 3);
    g.lineStyle(1.8, COLORS.VERMILION, 0.95);
    g.strokeRoundedRect(x - 8, y - 6, 16, 13, 3);
    g.beginPath();
    g.arc(x, y - 6, 4.5, Math.PI, 0, false);
    g.strokePath();
  }

  private updateTowers(dt: number): void {
    for (const tower of this.towers) {
      if (tower.frenzyTimer > 0) {
        tower.frenzyTimer = Math.max(0, tower.frenzyTimer - dt);
      }

      if (tower.sealTimer > 0) {
        tower.sealTimer = Math.max(0, tower.sealTimer - dt);
        tower.beamGfx.clear();
        tower.beamTargetId = null;
        tower.beamLockTime = 0;
        this.drawTowerSealEffect(tower);
        if (tower.sealTimer === 0 && this.selectedSpotId === tower.spotId) {
          this.emitHud();
        }
        continue;
      } else {
        tower.sealGfx.clear();
      }

      const stats = this.getTowerStats(tower);
      const hasteBonus = this.getTowerHasteBonus(tower);
      const effectiveCooldown = stats.cooldown / (1 + hasteBonus);

      // Periodic respawn for 二郎神杨戬「哮天巡阵」
      if (tower.branchId === 'seal_yangjian' && tower.skillLevels[0] > 0) {
        const maxTroops = 2 + Math.min(1, this.metaBonuses.extraSummonCount);
        const aliveTroops = this.swordsmen.filter(
          (s) => s.alive && (s.kind === 'hound' || s.kind === 'paper') && s.ownerTowerId === tower.id
        ).length;
        if (aliveTroops < maxTroops) {
          tower.paperRespawnTimer -= dt;
          if (tower.paperRespawnTimer <= 0) {
            this.maintainYangjianTroops(tower, false);
            tower.paperRespawnTimer = tower.skillLevels[0] >= 2 ? 4.8 : 7.5;
          }
        }
      }

      // Passive stealth reveal for 二郎神杨戬「天眼赏金」
      if (tower.branchId === 'seal_yangjian' && tower.skillLevels[1] > 0) {
        const eyeRange = stats.range + (tower.skillLevels[1] >= 2 ? 60 : 20);
        for (const e of this.enemies) {
          if (e.alive && e.stealthed && Phaser.Math.Distance.Between(tower.x, tower.y, e.x, e.y) <= eyeRange) {
            this.revealJiuwei(e);
          }
        }
      }

      // Periodic respawn for 聚灵神坛 / 孙悟空兵营
      if (tower.type === 'altar' && tower.branchId !== 'altar_houyi') {
        const isWukong = tower.branchId === 'altar_wukong';
        const maxCount = (stats.soldierCount ?? 2) + (this.metaBonuses.extraSummonCount > 0 ? 1 : 0);
        const aliveOwned = this.swordsmen.filter(
          (s) => s.alive && s.permanent && s.ownerTowerId === tower.id
        ).length;
        if (aliveOwned < maxCount) {
          tower.paperRespawnTimer -= dt;
          if (tower.paperRespawnTimer <= 0) {
            this.maintainBarracksSoldiers(tower, false);
            tower.paperRespawnTimer = isWukong && tower.skillLevels[0] >= 1 ? 4.2 : 6.8;
          }
        }
      }

      // Passive Bagua debuff aura for 伏羲「先天八卦阵」
      if (tower.branchId === 'guqin_fuxi' && tower.skillLevels[0] > 0) {
        const bgLv = tower.skillLevels[0];
        const shred = bgLv >= 2 ? 1.0 : 0.5;
        const vuln = bgLv >= 2 ? 0.45 : 0.24;
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (Phaser.Math.Distance.Between(tower.x, tower.y, e.x, e.y) <= stats.range) {
            e.armorShredTimer = Math.max(e.armorShredTimer, 0.4);
            e.armorShredRatio = Math.max(e.armorShredRatio, shred);
            e.vulnBonus = Math.max(e.vulnBonus, vuln);
            if (this.metaBonuses.aoeRevealEnabled && e.stealthed) {
              this.revealJiuwei(e);
            }
          }
        }
      }

      // Tick periodic Tier-4 deity skills (上古创世羁绊：全塔技能冷却 -30%)
      if (tower.level >= 4 && tower.branchId) {
        const cdSpeed = (1 + hasteBonus * 0.5) * (this.hasBond('bond_chuangshi') ? 1 / 0.7 : 1);
        tower.skillTimer = Math.max(0, tower.skillTimer - dt * cdSpeed);
      }

      // 女娲「灵石护亭」: periodically grants pavilion shield even between bursts
      if (tower.branchId === 'guqin_nuwa' && tower.skillLevels[1] > 0 && tower.skillTimer <= 0 && this.waveActive) {
        const shLv = tower.skillLevels[1];
        const maxShield = shLv >= 2 ? 6 : 4;
        const gain = shLv >= 2 ? 2 : 1;
        if (this.pavilionShield < maxShield) {
          this.pavilionShield = Math.min(maxShield, this.pavilionShield + gain);
          const pav = this.levelCfg.pavilionPos;
          this.vfx.spawnFloatingText(pav.x, pav.y - 68, `女娲护盾 +${gain}`, '#B5648A', 15);
          this.vfx.spawnBaguaAuraPulse(tower.x, tower.y, 85);
          this.triggerKeystoneSwordVolley(tower);
          this.emitHud();
        }
        tower.skillTimer = shLv >= 2 ? 10.0 : 14.0;
      }

      const inRange = this.enemies.filter(
        (e) =>
          this.canTowerTargetEnemy(tower, e) &&
          Phaser.Math.Distance.Between(tower.x, tower.y, e.x, e.y) <= stats.range
      );

      // Periodic active deity skills when enemies are in range
      if (inRange.length > 0 && tower.level >= 4 && tower.branchId && tower.skillTimer <= 0) {
        if (tower.branchId === 'brush_zhongkui' && tower.skillLevels[0] > 0) {
          // 钟馗「朱笔驱邪」: 5 fan-spread vermilion sword-qi arcs
          const skLv = tower.skillLevels[0];
          inRange.sort((a, b) => this.getEnemyProgress(b) - this.getEnemyProgress(a));
          const lead = inRange[0];
          const aim = Math.atan2(lead.y - tower.y, lead.x - tower.x);
          const waveDmg = this.getTowerEffectiveDamage(tower, skLv >= 2 ? 155 : 95);
          this.vfx.spawnSwordFanWave(tower.x, tower.y - 10, aim, stats.range + 24);
          this.audio?.playSwordSlash();
          for (const e of inRange) {
            const angToE = Math.atan2(e.y - tower.y, e.x - tower.x);
            if (Math.abs(Phaser.Math.Angle.Wrap(angToE - aim)) <= 0.56) {
              if (e.type === 'jiuwei') this.revealJiuwei(e);
              this.damageEnemy(e, waveDmg, { ignoreArmor: true, sourceTower: tower });
            }
          }
          this.triggerKeystoneSwordVolley(tower);
          tower.skillTimer = skLv >= 2 ? 3.0 : 4.2;
        } else if (tower.branchId === 'inkstone_aoguang' && tower.skillLevels[1] > 0) {
          // 东海龙王敖广「墨龙吞噬」
          const skLv = tower.skillLevels[1];
          const killable = inRange.filter((e) => {
            const c = ENEMY_CONFIGS[e.type];
            return !c.isBoss && !c.immuneToInstakill;
          });
          if (killable.length > 0) {
            killable.sort((a, b) => b.maxHp - a.maxHp || b.hp - a.hp);
            const victim = killable[0];
            this.vfx.spawnDragonDevour(victim.x, victim.y);
            this.audio?.playSealStamp();
            this.damageEnemy(victim, victim.hp + 9999, { trueDamage: true, sourceTower: tower });
            this.triggerKeystoneSwordVolley(tower);
            tower.skillTimer = skLv >= 2 ? 10.0 : 15.0;
          } else if (skLv >= 2) {
            const boss = inRange[0];
            this.vfx.spawnDragonDevour(boss.x, boss.y);
            this.audio?.playSealStamp();
            this.damageEnemy(boss, 500, { trueDamage: true, sourceTower: tower });
            this.triggerKeystoneSwordVolley(tower);
            tower.skillTimer = 10.0;
          }
        } else if (tower.branchId === 'fan_tieshan' && (tower.skillLevels[0] > 0 || this.hasBond('bond_tiangong'))) {
          // 铁扇公主「芭蕉飓风」 (+ 大闹天宫羁绊落雷 + 风助火势)
          const skLv = Math.max(1, tower.skillLevels[0]);
          inRange.sort((a, b) => this.getEnemyProgress(b) - this.getEnemyProgress(a));
          const center = inRange[0];
          const vortexR = skLv >= 2 ? 126 : 106;
          const pushDist = skLv >= 2 ? 215 : 145;
          const vortexDmg = this.getTowerEffectiveDamage(tower, skLv >= 2 ? 145 : 85);
          this.vfx.spawnTornadoVortex(center.x, center.y, vortexR, skLv >= 2 ? 1400 : 1100);
          this.audio?.playFanWind();
          const hasLightning = this.hasBond('bond_tiangong');
          const hasWindFire = this.hasScroll('wind_fan_fire');
          if (hasLightning) {
            this.vfx.spawnHeavenlyThunder(center.x, center.y, vortexR * 0.72, () => {});
            this.vfx.spawnFloatingText(center.x, center.y - 52, '天宫落雷！', '#D89028', 15);
          }
          for (const e of this.enemies) {
            if (!e.alive || e.stealthed) continue;
            if (Phaser.Math.Distance.Between(center.x, center.y, e.x, e.y) <= vortexR) {
              if (this.metaBonuses.aoeRevealEnabled && e.type === 'jiuwei') this.revealJiuwei(e);
              const eCfg = ENEMY_CONFIGS[e.type];
              const isKbImmune = Boolean(eCfg.immuneToKnockback || (e.type === 'boss_xingtian' && e.enraged));
              if (!isKbImmune) {
                const actualPush = pushDist * (1 - eCfg.knockbackResist * 0.75);
                e.dist = Math.max(0, e.dist - actualPush);
              }
              const mult = e.isFlying ? 2.0 : 1.0;
              this.damageEnemy(e, vortexDmg * mult, { sourceTower: tower });
              if (hasLightning && e.alive) {
                e.stunTimer = Math.max(e.stunTimer, 0.6 * (1 - eCfg.stunResist));
                this.damageEnemy(e, 140, { ignoreArmor: true, sourceTower: tower });
              }
              if (hasWindFire && e.alive && this.isEnemyBurningOrPoisoned(e)) {
                this.vfx.spawnFloatingText(e.x, e.y - 40, '风助火势 -180', '#D96B27', 13);
                this.damageEnemy(e, 180, { trueDamage: true, sourceTower: tower });
              }
            }
          }
          this.triggerKeystoneSwordVolley(tower);
          tower.skillTimer = skLv >= 2 ? 3.8 : 5.2;
        } else if (tower.branchId === 'furnace_nezha' && tower.skillLevels[1] > 0) {
          // 哪吒「混天绫缚」: AoE bind/stun + fire damage
          const skLv = tower.skillLevels[1];
          inRange.sort((a, b) => this.getEnemyProgress(b) - this.getEnemyProgress(a));
          const center = inRange[0];
          const bindR = skLv >= 2 ? 132 : 102;
          const stunDur = (skLv >= 2 ? 2.6 : 1.8) * this.metaBonuses.ccDurationMult;
          const fireDmg = this.getTowerEffectiveDamage(tower, skLv >= 2 ? 160 : 90);
          this.vfx.spawnHuntianRibbonBind(center.x, center.y, bindR);
          this.audio?.playSealStamp();
          for (const e of this.enemies) {
            if (!e.alive) continue;
            if (Phaser.Math.Distance.Between(center.x, center.y, e.x, e.y) <= bindR) {
              if (e.type === 'jiuwei') this.revealJiuwei(e);
              const eCfg = ENEMY_CONFIGS[e.type];
              e.stunTimer = Math.max(e.stunTimer, stunDur * (1 - eCfg.stunResist));
              this.damageEnemy(e, fireDmg, { ignoreArmor: true, sourceTower: tower });
            }
          }
          this.triggerKeystoneSwordVolley(tower);
          tower.skillTimer = skLv >= 2 ? 3.5 : 5.0;
        } else if (tower.branchId === 'altar_houyi' && tower.skillLevels[1] > 0) {
          // 后羿「九日连珠」: multi-arrow global/long-range volley
          const skLv = tower.skillLevels[1];
          const arrowCount = skLv >= 2 ? 5 : 3;
          const arrowDmg = this.getTowerEffectiveDamage(tower, skLv >= 2 ? 260 : 180);
          const pool = this.enemies
            .filter((e) => e.alive && !e.stealthed)
            .sort((a, b) => {
              const pa = (ENEMY_CONFIGS[a.type].isBoss ? 100 : a.isFlying ? 50 : 0) + this.getEnemyProgress(a) * 20;
              const pb = (ENEMY_CONFIGS[b.type].isBoss ? 100 : b.isFlying ? 50 : 0) + this.getEnemyProgress(b) * 20;
              return pb - pa;
            });
          this.audio?.playBrushShoot();
          for (let k = 0; k < Math.min(arrowCount, pool.length); k++) {
            const tgt = pool[k];
            const tgtY = tgt.y - (tgt.isFlying ? 32 : 8);
            this.vfx.spawnHouyiSunArrow(tower.x, tower.y - 16, tgt.x, tgtY);
            const bonusMult = tgt.isFlying || ENEMY_CONFIGS[tgt.type].isBoss ? 1.5 : 1.0;
            this.damageEnemy(tgt, arrowDmg * bonusMult, { ignoreArmor: true, sourceTower: tower });
          }
          this.triggerKeystoneSwordVolley(tower);
          tower.skillTimer = skLv >= 2 ? 3.2 : 4.5;
        }
      }

      // 八卦丹炉 & 太上老君: continuous focused fire beam (ramping damage)
      if (tower.type === 'furnace' && tower.branchId !== 'furnace_nezha') {
        this.updateFurnaceBeam(tower, inRange, stats, dt, hasteBonus);
        continue;
      } else {
        tower.beamGfx.clear();
      }

      // 聚灵神坛 & 孙悟空: barracks tower (melee soldiers do the fighting, no ranged shots unless 后羿)
      if (tower.type === 'altar' && tower.branchId !== 'altar_houyi') {
        tower.windupProgress = 0;
        continue;
      }

      tower.cooldownTimer -= dt;

      // Predictive pre-windup during the final 0.14s before firing so every tower visually coils/charges before striking!
      const windupLead = Math.min(0.14, effectiveCooldown * 0.35);
      if (tower.cooldownTimer > 0) {
        if (inRange.length > 0 && tower.cooldownTimer <= windupLead) {
          const lead = inRange[0];
          const aim = Math.atan2(lead.y - tower.y, lead.x - tower.x);
          tower.attackAimAngle = aim;
          if (lead.x < tower.x - 4) tower.facingLeft = true;
          else if (lead.x > tower.x + 4) tower.facingLeft = false;
          tower.attackStyle = this.getTowerAttackStyle(tower);
          tower.windupProgress = Phaser.Math.Clamp(1 - tower.cooldownTimer / Math.max(0.01, windupLead), 0, 1);
        } else {
          tower.windupProgress = 0;
        }
        continue;
      }
      if (inRange.length === 0) {
        tower.windupProgress = 0;
        continue;
      }

      const effDamage = this.getTowerEffectiveDamage(tower, stats.damage);
      this.sortTargetsByPriority(tower, inRange);

      if (tower.type === 'brush') {
        this.fireBrushTower(tower, inRange[0], effDamage);
        tower.cooldownTimer = effectiveCooldown;
      } else if (tower.type === 'inkstone') {
        this.fireInkstoneTower(
          tower,
          inRange,
          effDamage,
          stats.range,
          stats.slowFactor ?? 0.5,
          stats.slowDuration ?? 3.0
        );
        tower.cooldownTimer = effectiveCooldown;
      } else if (tower.type === 'seal') {
        this.fireSealTower(tower, inRange[0], effDamage, stats.splashRadius ?? 80, stats.stunDuration ?? 1.2);
        tower.cooldownTimer = effectiveCooldown;
      } else if (tower.type === 'fan') {
        this.fireFanTower(
          tower,
          inRange[0],
          effDamage,
          stats.range,
          stats.coneAngle ?? Math.PI * 0.36,
          stats.knockback ?? 48
        );
        tower.cooldownTimer = effectiveCooldown;
      } else if (tower.type === 'guqin') {
        this.fireGuqinTower(tower, inRange[0], effDamage, stats.range);
        tower.cooldownTimer = effectiveCooldown;
      } else if (tower.branchId === 'furnace_nezha') {
        this.fireNezhaTower(tower, inRange[0], effDamage);
        tower.cooldownTimer = effectiveCooldown;
      } else if (tower.branchId === 'altar_houyi') {
        this.fireHouyiTower(tower, inRange[0], effDamage);
        tower.cooldownTimer = effectiveCooldown;
      }
    }
  }

  private sortTargetsByPriority(tower: TowerEntity, candidates: EnemyEntity[]): EnemyEntity[] {
    const prio = tower.targetPriority;
    candidates.sort((a, b) => {
      if (prio === 'strong') {
        if (Math.abs(b.hp - a.hp) > 0.5) return b.hp - a.hp;
        return this.getEnemyProgress(b) - this.getEnemyProgress(a);
      }
      if (prio === 'weak') {
        if (Math.abs(a.hp - b.hp) > 0.5) return a.hp - b.hp;
        return this.getEnemyProgress(b) - this.getEnemyProgress(a);
      }
      if (prio === 'air') {
        if (a.isFlying !== b.isFlying) return a.isFlying ? -1 : 1;
        return this.getEnemyProgress(b) - this.getEnemyProgress(a);
      }
      // Default 'first': closest to pavilion along path
      return this.getEnemyProgress(b) - this.getEnemyProgress(a);
    });
    return candidates;
  }

  private getTowerAttackStyle(tower: TowerEntity): TowerAttackStyle {
    if (tower.branchId === 'brush_ludongbin' || tower.branchId === 'altar_houyi') return 'sword_volley';
    if (tower.branchId === 'furnace_nezha') return 'nezha_ring';
    if (tower.branchId === 'altar_wukong') return 'wukong_pulse';
    if (tower.type === 'seal') return 'seal_slam';
    if (tower.type === 'fan') return 'fan_sweep';
    if (tower.type === 'guqin') return 'guqin_pluck';
    if (tower.type === 'inkstone') return 'inkstone_ripple';
    return 'brush';
  }

  private triggerTowerAttackAnim(
    tower: TowerEntity,
    targetX: number,
    targetY: number,
    style: TowerAttackStyle,
    duration = 0.28
  ): void {
    const aim = Math.atan2(targetY - tower.y, targetX - tower.x);
    if (targetX < tower.x - 4) tower.facingLeft = true;
    else if (targetX > tower.x + 4) tower.facingLeft = false;
    tower.attackAimAngle = aim;
    tower.attackStyle = style;
    tower.attackAnimDuration = duration;
    tower.attackAnimTimer = duration;
    tower.windupProgress = 0;
    tower.castAnimTimer = 0.34;

    // 全部14位4阶神话人物攻击瞬间专属水墨粒子特效 (飞白刀光 / 剑气 / 水浪 / 风卷 / 烈焰 / 灵音光环)
    if (tower.level >= 4 && tower.branchId && hasDeitySpriteAsset(tower.branchId)) {
      const fxX = tower.x + Math.cos(aim) * 22;
      const fxY = tower.y - 12 + Math.sin(aim) * 14;
      switch (tower.branchId) {
        case 'brush_zhongkui':
          this.vfx.spawnBrushSweepArc(tower.x, tower.y - 12, aim, true);
          break;
        case 'brush_ludongbin':
          this.vfx.spawnSwordLaunchFlash(tower.x, tower.y - 14, aim, COLORS.GOLD_SEAL);
          break;
        case 'inkstone_mengpo':
          this.vfx.spawnDragonWave(tower.x, tower.y - 6, 52);
          this.vfx.spawnBrushSweepArc(tower.x, tower.y - 12, aim, false);
          break;
        case 'inkstone_aoguang':
          this.vfx.spawnDragonWave(tower.x, tower.y - 6, 58);
          break;
        case 'seal_lijing':
          this.vfx.spawnLocalGroundSlam(tower.x, tower.y + 8, COLORS.GOLD_SEAL);
          this.vfx.spawnEmberSpark(fxX, fxY, Math.cos(aim) * 20);
          break;
        case 'seal_yangjian':
          this.vfx.spawnSwordSlash(fxX, fxY, aim);
          this.vfx.spawnMeleeClashSparks(fxX, fxY, aim, COLORS.GOLD_SEAL);
          break;
        case 'fan_tieshan':
          this.vfx.spawnSpiralWindParticles(tower.x, tower.y - 12, aim, 90);
          break;
        case 'fan_feilian':
          this.vfx.spawnSpiralWindParticles(tower.x, tower.y - 12, aim, 96);
          break;
        case 'guqin_nuwa':
          this.vfx.spawnBaguaAuraPulse(tower.x, tower.y - 10, 56);
          break;
        case 'guqin_fuxi':
          this.vfx.spawnBaguaAuraPulse(tower.x, tower.y - 10, 62);
          break;
        case 'furnace_laojun':
          this.vfx.spawnBaguaAuraPulse(tower.x, tower.y - 10, 50);
          this.vfx.spawnEmberSpark(fxX, fxY, Math.cos(aim) * 24);
          break;
        case 'furnace_nezha':
          this.vfx.spawnBrushSweepArc(tower.x, tower.y - 12, aim, true);
          this.vfx.spawnEmberSpark(fxX, fxY, Math.cos(aim) * 22);
          break;
        case 'altar_wukong':
          this.vfx.spawnSwordSlash(fxX, fxY, aim);
          this.vfx.spawnLocalGroundSlam(tower.x, tower.y + 8, COLORS.GOLD_SEAL);
          break;
        case 'altar_houyi':
          this.vfx.spawnSwordLaunchFlash(tower.x, tower.y - 14, aim, COLORS.VERMILION);
          this.vfx.spawnEmberSpark(fxX, fxY, Math.cos(aim) * 28);
          break;
        default:
          break;
      }
    }
  }

  /** 八卦丹炉 / 太上老君: continuous focused fire beam that ramps up DPS over lock time */
  private updateFurnaceBeam(
    tower: TowerEntity,
    inRange: EnemyEntity[],
    stats: TowerLevelStats,
    dt: number,
    hasteBonus: number
  ): void {
    const g = tower.beamGfx;
    g.clear();

    if (inRange.length === 0) {
      tower.beamTargetId = null;
      tower.beamLockTime = 0;
      tower.windupProgress = 0;
      return;
    }

    let target = inRange.find((e) => e.id === tower.beamTargetId);
    if (!target) {
      inRange.sort((a, b) => b.maxHp - a.maxHp || this.getEnemyProgress(b) - this.getEnemyProgress(a));
      target = inRange[0];
      tower.beamTargetId = target.id;
      tower.beamLockTime = 0;
    }

    // Auto-face beam target while channeling
    if (target.x < tower.x - 4) tower.facingLeft = true;
    else if (target.x > tower.x + 4) tower.facingLeft = false;
    tower.attackAimAngle = Math.atan2(target.y - tower.y, target.x - tower.x);

    tower.beamLockTime = Math.min(6.0, tower.beamLockTime + dt * (1 + hasteBonus * 0.5));
    const isLaojun = tower.branchId === 'furnace_laojun';
    const samadhiLv = isLaojun ? tower.skillLevels[0] : 0;
    const pillLv = isLaojun ? tower.skillLevels[1] : 0;

    const maxMult = isLaojun
      ? samadhiLv >= 2
        ? 6.0
        : samadhiLv === 1
        ? 4.6
        : stats.beamMaxMult ?? 3.6
      : stats.beamMaxMult ?? 2.6;
    const rampRatio = Math.min(1, tower.beamLockTime / 4.0);
    const curMult = 1 + (maxMult - 1) * rampRatio;

    // Draw vibrant ink-flame beam whose thickness grows with focus time
    const startX = tower.x;
    const startY = tower.y - 18;
    const endX = target.x;
    const endY = target.y - (target.isFlying ? 32 : 8);
    const width = 3 + rampRatio * 7;

    g.lineStyle(width + 5, COLORS.VERMILION, 0.3 + rampRatio * 0.35);
    g.beginPath();
    g.moveTo(startX, startY);
    g.lineTo(endX, endY);
    g.strokePath();

    g.lineStyle(width, isLaojun ? 0xff9838 : COLORS.AMBER_FLAME, 0.88);
    g.beginPath();
    g.moveTo(startX, startY);
    g.lineTo(endX, endY);
    g.strokePath();

    g.lineStyle(Math.max(1.5, width * 0.42), 0xfff3c4, 0.96);
    g.beginPath();
    g.moveTo(startX, startY);
    g.lineTo(endX, endY);
    g.strokePath();

    g.fillStyle(0xff7b29, 0.72);
    g.fillCircle(endX, endY, 6 + rampRatio * 9);

    // Apply continuous DPS every 0.2s tick
    tower.cooldownTimer -= dt;
    if (tower.cooldownTimer <= 0) {
      tower.cooldownTimer = 0.2;
      const baseDps = this.getTowerEffectiveDamage(tower, stats.damage);
      const tickDmg = baseDps * curMult * 0.2 * (1 + hasteBonus);
      this.damageEnemy(target, tickDmg, {
        ignoreArmor: isLaojun && samadhiLv > 0,
        silentFlash: true,
        sourceTower: tower,
        isDot: true,
      });

      // 太上老君「兜率丹焰」: stacking burn & splash true damage
      if (isLaojun && pillLv > 0 && target.alive) {
        const burnDps = pillLv >= 2 ? 78 : 42;
        target.poisonDps = Math.max(target.poisonDps, burnDps);
        target.poisonTimer = Math.max(target.poisonTimer, 3.0);
        const splashR = pillLv >= 2 ? 96 : 68;
        for (const other of this.enemies) {
          if (!other.alive || other.id === target.id) continue;
          if (Phaser.Math.Distance.Between(target.x, target.y, other.x, other.y) <= splashR) {
            this.damageEnemy(other, burnDps * 0.22, { ignoreArmor: true, silentFlash: true, isDot: true });
          }
        }
      }
    }
  }

  private fireBrushTower(tower: TowerEntity, target: EnemyEntity, damage: number): void {
    const aim = Math.atan2(target.y - tower.y, target.x - tower.x);
    this.audio?.playBrushShoot();

    // Branch B: 吕洞宾 — instant pure-yang golden sword snipe beam with armor shred & execute
    if (tower.branchId === 'brush_ludongbin') {
      this.triggerTowerAttackAnim(tower, target.x, target.y, 'sword_volley', 0.3);
      this.vfx.spawnSwordLaunchFlash(tower.x, tower.y - 16, aim, COLORS.GOLD_SEAL);

      const shredLv = tower.skillLevels[0]; // 纯阳破甲
      const execLv = tower.skillLevels[1]; // 御剑斩妖
      const eCfg = ENEMY_CONFIGS[target.type];

      if (shredLv > 0) {
        target.armorShredTimer = Math.max(target.armorShredTimer, shredLv >= 2 ? 6.0 : 5.0);
        target.armorShredRatio = Math.max(target.armorShredRatio, shredLv >= 2 ? 1.0 : 0.55);
        if (shredLv >= 2) {
          target.vulnBonus = Math.max(target.vulnBonus, 0.25);
        }
      }

      const execThreshold = execLv >= 2 ? 0.38 : execLv === 1 ? 0.24 : 0;
      const canExec = !eCfg.isBoss && !eCfg.immuneToInstakill;
      const shouldExecute = canExec && execThreshold > 0 && target.hp / target.maxHp <= execThreshold;

      this.vfx.spawnSealScriptBeam(tower.x, tower.y - 16, target.x, target.y - (target.isFlying ? 36 : 8), shouldExecute);

      if (shouldExecute) {
        this.damageEnemy(target, target.hp + 9999, { trueDamage: true, sourceTower: tower, impactAngle: aim });
      } else {
        this.damageEnemy(target, damage, { ignoreArmor: true, sourceTower: tower, impactAngle: aim });
        if (target.alive && canExec && execThreshold > 0 && target.hp / target.maxHp <= execThreshold) {
          this.vfx.spawnFloatingText(target.x, target.y - 30, '御剑斩妖！', '#C83C2B', 15);
          this.damageEnemy(target, target.hp + 9999, { trueDamage: true, sourceTower: tower, impactAngle: aim });
        }
      }
      return;
    }

    // Standard Brush or Branch A: 钟馗 (大幅挥笔横扫 + 弧形飞白残影)
    const isZhongkui = tower.branchId === 'brush_zhongkui';
    this.triggerTowerAttackAnim(tower, target.x, target.y, 'brush', isZhongkui ? 0.17 : 0.24);
    this.vfx.spawnBrushSweepArc(tower.x, tower.y - 12, aim, isZhongkui);

    let finalDmg = damage;
    let isCrit = false;
    let ignoreArmor = false;
    let trailColor = COLORS.INK_DEEP;

    if (isZhongkui) {
      trailColor = COLORS.VERMILION;
      const critLv = tower.skillLevels[1]; // 镇鬼点睛
      if (critLv > 0) {
        const critChance = critLv >= 2 ? 0.45 : 0.28;
        const critMult = critLv >= 2 ? 2.6 : 2.2;
        if (Math.random() <= critChance) {
          isCrit = true;
          ignoreArmor = true;
          finalDmg = damage * critMult;
        }
      }
    }

    const dart = this.add.image(tower.x + Math.cos(aim) * 12, tower.y - 14 + Math.sin(aim) * 8, 'vfx_brush_dart');
    dart.setDepth(28);
    dart.setScale(isZhongkui ? 1.05 : 0.75 + (tower.level - 1) * 0.12);
    if (isCrit) {
      dart.setTint(COLORS.VERMILION);
    }
    dart.setRotation(aim);

    this.projectiles.push({
      x: dart.x,
      y: dart.y,
      speed: isZhongkui ? 780 : 560,
      damage: finalDmg,
      target,
      sprite: dart,
      trailTimer: 0,
      alive: true,
      isCrit,
      ignoreArmor,
      trailColor,
      sourceTower: tower,
    });
  }

  private fireInkstoneTower(
    tower: TowerEntity,
    inRange: EnemyEntity[],
    damage: number,
    range: number,
    slowFactor: number,
    slowDuration: number
  ): void {
    const focus = inRange[0];
    this.triggerTowerAttackAnim(
      tower,
      focus ? focus.x : tower.x + 10,
      focus ? focus.y : tower.y,
      'inkstone_ripple',
      0.32
    );
    this.audio?.playInkRipple();

    if (tower.branchId === 'inkstone_mengpo') {
      this.vfx.spawnSwampRipple(tower.x, tower.y + 4, range);
    } else if (tower.branchId === 'inkstone_aoguang') {
      this.vfx.spawnDragonWave(tower.x, tower.y + 4, range);
    } else {
      this.vfx.spawnInkRipple(tower.x, tower.y + 4, range);
    }

    const isMengpo = tower.branchId === 'inkstone_mengpo';
    const isAoguang = tower.branchId === 'inkstone_aoguang';
    const poisonLv = isMengpo ? tower.skillLevels[0] : 0; // 忘川蚀毒
    const tidalLv = isAoguang ? tower.skillLevels[0] : 0; // 东海墨浪

    const bonusTrueDmg = tidalLv >= 2 ? 98 : tidalLv === 1 ? 48 : 0;
    const totalDmg = damage + bonusTrueDmg;

    for (const e of inRange) {
      if (!e.alive || e.isFlying) continue;
      e.slowTimer = Math.max(e.slowTimer, slowDuration);
      e.slowFactor = Math.min(e.slowFactor, slowFactor);

      if (e.type === 'jiuwei') {
        this.revealJiuwei(e);
      }

      if (isMengpo) {
        e.swampMarkTowerId = tower.id;
        e.swampMarkTimer = Math.max(e.swampMarkTimer, slowDuration + 0.5);
        if (poisonLv > 0) {
          e.poisonDps = Math.max(e.poisonDps, (poisonLv >= 2 ? 50 : 26) * this.metaBonuses.dotDamageMult);
          e.poisonTimer = Math.max(e.poisonTimer, poisonLv >= 2 ? 5.0 : 4.4);
        }
      }

      if (totalDmg > 0) {
        this.damageEnemy(e, totalDmg, {
          ignoreArmor: true,
          trueDamage: isAoguang && tidalLv > 0,
          sourceTower: tower,
        });
      }
    }
  }

  private fireSealTower(
    tower: TowerEntity,
    target: EnemyEntity,
    damage: number,
    splashRadius: number,
    stunDuration: number
  ): void {
    // 朱砂印 / 李靖 / 杨戬: 高高抬起蓄力 → 猛然重砸地面触发局部水墨冲击波与轻微震屏
    this.triggerTowerAttackAnim(tower, target.x, target.y, 'seal_slam', 0.38);
    this.vfx.spawnLocalGroundSlam(tower.x, tower.y, this.getTowerAccentColor(tower));

    const impactX = target.x;
    const impactY = target.y;

    let effSplash = splashRadius;
    let effStun = stunDuration;
    const isLijing = tower.branchId === 'seal_lijing';
    const isYangjian = tower.branchId === 'seal_yangjian';

    if (isLijing) {
      const quakeLv = tower.skillLevels[1]; // 天王镇压
      if (quakeLv === 1) {
        effSplash = Math.round(splashRadius * 1.35);
        effStun += 0.7;
      } else if (quakeLv >= 2) {
        effSplash = Math.round(splashRadius * 1.65);
        effStun += 1.2;
      }
    }

    const onImpact = () => {
      this.audio?.playSealStamp();
      for (const e of this.enemies) {
        if (!e.alive || e.isFlying) continue;
        const d = Phaser.Math.Distance.Between(impactX, impactY, e.x, e.y);
        if (d <= effSplash) {
          if (e.type === 'jiuwei') {
            this.revealJiuwei(e);
          }
          const cfg = ENEMY_CONFIGS[e.type];
          const actualStun = effStun * (1 - cfg.stunResist);
          e.stunTimer = Math.max(e.stunTimer, actualStun);
          const radialAng = Math.atan2(e.y - impactY, e.x - impactX);
          this.damageEnemy(e, damage, { ignoreArmor: true, sourceTower: tower, impactAngle: radialAng });
        }
      }

      if (isLijing && tower.skillLevels[0] > 0) {
        const burnLv = tower.skillLevels[0];
        this.spawnBurnZone(
          impactX,
          impactY,
          burnLv >= 2 ? 142 : 118,
          (burnLv >= 2 ? 84 : 46) * this.metaBonuses.dotDamageMult,
          burnLv >= 2 ? 6.0 : 4.5
        );
      }
    };

    if (isLijing) {
      this.vfx.spawnTier4SealStamp(impactX, impactY, effSplash, 'emperor', onImpact);
    } else if (isYangjian) {
      this.vfx.spawnTier4SealStamp(impactX, impactY, effSplash, 'gold', onImpact);
    } else {
      this.vfx.spawnSealStamp(impactX, impactY, effSplash, onImpact);
    }
  }

  private fireFanTower(
    tower: TowerEntity,
    nearest: EnemyEntity,
    damage: number,
    range: number,
    coneAngle: number,
    knockback: number
  ): void {
    // 水墨扇 / 铁扇公主 / 风伯飞廉: 巨扇大幅前后扇动 + 螺旋青风粒子
    this.triggerTowerAttackAnim(tower, nearest.x, nearest.y, 'fan_sweep', 0.34);
    this.audio?.playFanWind();

    const aimAngle = Math.atan2(nearest.y - tower.y, nearest.x - tower.x);
    this.vfx.spawnFanWindWave(tower.x, tower.y, aimAngle, range, coneAngle);
    this.vfx.spawnSpiralWindParticles(tower.x, tower.y - 6, aimAngle, range);

    const isTieshan = tower.branchId === 'fan_tieshan';
    const isFeilian = tower.branchId === 'fan_feilian';
    const antiFastLv = isTieshan ? tower.skillLevels[1] : 0; // 扇断飞翼
    const teleportLv = isFeilian ? tower.skillLevels[0] : 0; // 缩地传风

    const halfCone = coneAngle * 0.56;
    for (const e of this.enemies) {
      if (!e.alive || e.stealthed) continue;
      const dist = Phaser.Math.Distance.Between(tower.x, tower.y, e.x, e.y);
      if (dist > range + 14) continue;
      const angToE = Math.atan2(e.y - tower.y, e.x - tower.x);
      const diff = Math.abs(Phaser.Math.Angle.Wrap(angToE - aimAngle));
      if (diff <= halfCone) {
        if (this.metaBonuses.aoeRevealEnabled && e.type === 'jiuwei') {
          this.revealJiuwei(e);
        }
        const cfg = ENEMY_CONFIGS[e.type];
        const isFastTarget = Boolean(cfg.isFastOrFlying || cfg.isFlying || cfg.speed >= 100);

        let hitDmg = damage;
        let hitPush = knockback;
        if (isTieshan && (e.isFlying || isFastTarget)) {
          hitDmg *= antiFastLv >= 2 ? 3.2 : antiFastLv === 1 ? 2.2 : 1.6;
          hitPush *= antiFastLv >= 2 ? 1.7 : antiFastLv === 1 ? 1.4 : 1.2;
          if (antiFastLv >= 2) {
            e.stunTimer = Math.max(e.stunTimer, 1.3 * this.metaBonuses.ccDurationMult * (1 - cfg.stunResist));
          }
        }

        const isKbImmune = Boolean(cfg.immuneToKnockback || (e.type === 'boss_xingtian' && e.enraged));
        if (!isKbImmune) {
          const pushBack = hitPush * (1 - cfg.knockbackResist);
          e.dist = Math.max(0, e.dist - pushBack);

          if (teleportLv > 0 && e.dist > 90) {
            const baseChance = teleportLv >= 2 ? 0.44 : 0.26;
            const chance = cfg.isBoss ? baseChance * 0.5 : baseChance;
            if (Math.random() <= chance) {
              const fromX = e.x;
              const fromY = e.y;
              const warpBack = teleportLv >= 2 ? 380 : 250;
              e.dist = Math.max(0, e.dist - warpBack);
              const road = this.roads[e.pathIndex] ?? this.roads[0];
              const dest = road.getPointAtDistance(e.dist);
              e.x = dest.x;
              e.y = dest.y;
              this.vfx.spawnScrollTeleport(fromX, fromY, dest.x, dest.y);
            }
          }
        }

        this.damageEnemy(e, hitDmg, { sourceTower: tower, impactAngle: angToE });
        if (this.hasScroll('wind_fan_fire') && e.alive && this.isEnemyBurningOrPoisoned(e)) {
          this.vfx.spawnFloatingText(e.x, e.y - 38, '风助火势 -180', '#D96B27', 13);
          this.damageEnemy(e, 180, { trueDamage: true, sourceTower: tower, impactAngle: angToE });
        }
      }
    }
  }

  private isEnemyBurningOrPoisoned(e: EnemyEntity): boolean {
    if (e.poisonTimer > 0) return true;
    for (const z of this.burnZones) {
      if (Phaser.Math.Distance.Between(z.x, z.y, e.x, e.y) <= z.radius + 14) {
        return true;
      }
    }
    return false;
  }

  /** 古琴台 / 女娲 / 伏羲: piercing straight-line sonic wave hitting all enemies along ray */
  private fireGuqinTower(tower: TowerEntity, target: EnemyEntity, damage: number, range: number): void {
    this.triggerTowerAttackAnim(tower, target.x, target.y, 'guqin_pluck', 0.28);
    this.audio?.playInkRipple();

    const isNuwa = tower.branchId === 'guqin_nuwa';
    const isFuxi = tower.branchId === 'guqin_fuxi';
    const nuwaSonicLv = isNuwa ? tower.skillLevels[0] : 0;

    const aimAngle = Math.atan2(target.y - tower.y, target.x - tower.x);
    const waveLen = range + 45;
    this.vfx.spawnSonicLineWave(tower.x, tower.y - 10, aimAngle, waveLen, isNuwa);
    if (isFuxi && tower.skillLevels[0] > 0) {
      this.vfx.spawnBaguaAuraPulse(tower.x, tower.y, range);
    }

    const cos = Math.cos(aimAngle);
    const sin = Math.sin(aimAngle);
    const hitWidth = isNuwa ? 44 : 34;
    const bonusMult = nuwaSonicLv >= 2 ? 1.95 : nuwaSonicLv === 1 ? 1.5 : 1.0;

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = e.x - tower.x;
      const dy = e.y - tower.y;
      const proj = dx * cos + dy * sin;
      if (proj < -12 || proj > waveLen) continue;
      const perp = Math.abs(-dx * sin + dy * cos);
      if (perp <= hitWidth) {
        if ((nuwaSonicLv > 0 || this.metaBonuses.aoeRevealEnabled) && e.type === 'jiuwei') {
          this.revealJiuwei(e);
        }
        if (nuwaSonicLv >= 2) {
          const eCfg = ENEMY_CONFIGS[e.type];
          e.stunTimer = Math.max(e.stunTimer, 0.5 * this.metaBonuses.ccDurationMult * (1 - eCfg.stunResist));
        }
        this.damageEnemy(e, damage * bonusMult, {
          ignoreArmor: isNuwa && nuwaSonicLv > 0,
          sourceTower: tower,
          impactAngle: aimAngle,
        });
      }
    }
  }

  /** 哪吒: 乾坤圈多目标弹射 + 突进挥击火光 */
  private fireNezhaTower(tower: TowerEntity, firstTarget: EnemyEntity, damage: number): void {
    const aim = Math.atan2(firstTarget.y - tower.y, firstTarget.x - tower.x);
    this.triggerTowerAttackAnim(tower, firstTarget.x, firstTarget.y, 'nezha_ring', 0.28);
    this.vfx.spawnSwordSlash(tower.x + Math.cos(aim) * 18, tower.y - 12 + Math.sin(aim) * 14, aim);
    this.vfx.spawnMeleeClashSparks(firstTarget.x, firstTarget.y - 10, aim, COLORS.VERMILION);
    this.audio?.playSwordSlash();

    const ringLv = tower.skillLevels[0]; // 乾坤圈弹射
    const maxBounces = ringLv >= 2 ? 8 : ringLv === 1 ? 5 : 3;
    const hitSet = new Set<number>();
    const pts: Array<{ x: number; y: number }> = [{ x: tower.x, y: tower.y - 14 }];

    let cur: EnemyEntity | undefined = firstTarget;
    for (let b = 0; b < maxBounces && cur && cur.alive; b++) {
      hitSet.add(cur.id);
      pts.push({ x: cur.x, y: cur.y - (cur.isFlying ? 30 : 8) });
      const bounceDmg = damage * Math.max(0.6, 1 - b * 0.06);
      this.damageEnemy(cur, bounceDmg, {
        ignoreArmor: ringLv >= 2,
        sourceTower: tower,
        impactAngle: aim,
      });

      // Find next nearest unhit enemy within 190px
      let nextBest: EnemyEntity | undefined;
      let bestDist = 190;
      for (const cand of this.enemies) {
        if (!cand.alive || cand.stealthed || hitSet.has(cand.id)) continue;
        const d = Phaser.Math.Distance.Between(cur.x, cur.y, cand.x, cand.y);
        if (d <= bestDist) {
          bestDist = d;
          nextBest = cand;
        }
      }
      cur = nextBest;
    }

    this.vfx.spawnQiankunRingBounce(pts);
  }

  /** 后羿: 超远穿云神箭，专克飞行与Boss */
  private fireHouyiTower(tower: TowerEntity, target: EnemyEntity, damage: number): void {
    const aim = Math.atan2(target.y - tower.y, target.x - tower.x);
    this.triggerTowerAttackAnim(tower, target.x, target.y, 'sword_volley', 0.32);
    this.vfx.spawnSwordLaunchFlash(tower.x, tower.y - 16, aim, COLORS.AMBER_FLAME);
    this.audio?.playBrushShoot();

    const pierceLv = tower.skillLevels[0]; // 穿云射日
    const cfg = ENEMY_CONFIGS[target.type];
    const isPriority = Boolean(target.isFlying || cfg.isBoss);
    const mult = isPriority ? (pierceLv >= 2 ? 3.2 : pierceLv === 1 ? 2.2 : 1.6) : 1.0;

    this.vfx.spawnHouyiSunArrow(tower.x, tower.y - 16, target.x, target.y - (target.isFlying ? 34 : 8));
    this.damageEnemy(target, damage * mult, {
      ignoreArmor: true,
      isCrit: isPriority && pierceLv > 0,
      sourceTower: tower,
      impactAngle: aim,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.alive || !p.target.alive) {
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      const dx = p.target.x - p.x;
      const dy = p.target.y - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      const angle = Math.atan2(dy, dx);

      if (dist <= step + 12) {
        this.damageEnemy(p.target, p.damage, {
          ignoreArmor: p.ignoreArmor,
          isCrit: p.isCrit,
          sourceTower: p.sourceTower,
          isSingleTarget: true,
          impactAngle: angle,
        });
        const dot = this.add.circle(
          p.target.x,
          p.target.y,
          p.isCrit ? 9 : 6,
          p.isCrit ? COLORS.VERMILION : COLORS.INK_DEEP,
          0.6
        );
        dot.setDepth(27);
        this.tweens.add({
          targets: dot,
          scale: 2.1,
          alpha: 0,
          duration: 180,
          onComplete: () => dot.destroy(),
        });
        p.sprite.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      p.x += Math.cos(angle) * step;
      p.y += Math.sin(angle) * step;
      p.sprite.setPosition(p.x, p.y);
      p.sprite.setRotation(angle);

      p.trailTimer -= dt;
      if (p.trailTimer <= 0) {
        p.trailTimer = 0.025;
        const drop = this.add.circle(p.x, p.y, 3.2, p.trailColor ?? COLORS.INK_DEEP, 0.45);
        drop.setDepth(26);
        this.tweens.add({
          targets: drop,
          scale: 0.3,
          alpha: 0,
          duration: 200,
          onComplete: () => drop.destroy(),
        });
      }
    }
  }

  // --- HUD & Debug Snapshot ---

  private getLevelSummaries(): LevelSummary[] {
    return LEVELS.map((l) => ({
      id: l.id,
      chapterId: l.chapterId,
      stageIndex: l.stageIndex,
      code: l.code,
      chapterName: l.chapterName,
      name: l.name,
      subtitle: l.subtitle,
      routeDesc: l.routeDesc,
      bossName: l.bossName,
      isBossStage: l.isBossStage,
      waveCount: l.waves.length,
      unlocked: this.unlockedLevels.includes(l.id),
      cleared: this.metaSave.clearedLevels.includes(l.id),
      stars: this.metaSave.levelStars[l.id] ?? 0,
    }));
  }

  private getSkillSnapshot(skill: SkillType): SkillStateSnapshot {
    const maxCd = this.getSkillMaxCooldown(skill);
    const rem = this.skillCooldowns[skill];
    return {
      cooldownRemaining: rem,
      maxCooldown: maxCd,
      ready: rem <= 0.01,
      active: this.activeSkill === skill,
    };
  }

  private getSelectedTowerSnapshot(): SelectedTowerSnapshot | null {
    if (this.selectedSpotId === null) return null;
    const tower = this.getTowerAt(this.selectedSpotId);
    if (!tower) return null;

    const cfg = TOWER_CONFIGS[tower.type];
    const stats = this.getTowerStats(tower);
    const effDamage = this.getTowerEffectiveDamage(tower, stats.damage);
    const hasteBonus = this.getTowerHasteBonus(tower);
    const effCooldown = stats.cooldown / (1 + hasteBonus);
    const refund = Math.round(tower.totalInvested * this.metaBonuses.sellRefundRatio);

    let displayName = cfg.name;
    let tierLabel = LEVEL_NAMES[tower.level - 1] ?? `Lv${tower.level}`;
    let description = cfg.traitDesc;
    let traitLabel = '防御塔特性';
    let traitValue = cfg.shortDesc;

    if (tower.type === 'inkstone' && stats.slowFactor) {
      traitLabel = '湿墨迟滞';
      traitValue = `减速 ${Math.round((1 - stats.slowFactor) * 100)}% · 持续 ${stats.slowDuration ?? 3}秒`;
    } else if (tower.type === 'seal' && stats.splashRadius) {
      let sp = stats.splashRadius;
      let st = stats.stunDuration ?? 1.2;
      if (tower.branchId === 'seal_lijing' && tower.skillLevels[1] > 0) {
        sp = Math.round(sp * (tower.skillLevels[1] >= 2 ? 1.65 : 1.35));
        st += tower.skillLevels[1] >= 2 ? 1.2 : 0.7;
      }
      traitLabel = '重印溅射';
      traitValue = `半径 ${sp} · 眩晕 ${st.toFixed(1)}秒`;
    } else if (tower.type === 'fan' && stats.knockback) {
      traitLabel = '清风击退';
      traitValue = `击退 ${stats.knockback} · 扇面群体`;
    } else if (tower.type === 'brush') {
      traitLabel = tower.branchId === 'brush_ludongbin' ? '纯阳御剑' : '朱笔连射';
      traitValue = tower.branchId === 'brush_ludongbin' ? '超远破甲 · 斩妖秒杀' : '高攻速对空墨矢';
    } else if (tower.type === 'guqin') {
      const auraPct = Math.round((stats.auraAtkBonus ?? 0.1) * 100);
      traitLabel = '琴韵光环';
      traitValue = `直线穿透音波 · 友塔攻+${auraPct}%`;
    } else if (tower.type === 'furnace') {
      traitLabel = tower.branchId === 'furnace_nezha' ? '乾坤弹射' : '聚焦火线';
      traitValue =
        tower.branchId === 'furnace_nezha'
          ? '多目标弹射 + 混天绫定身'
          : `锁定越久越痛（最高${stats.beamMaxMult ?? 2.6}×）`;
    } else if (tower.type === 'altar') {
      traitLabel = tower.branchId === 'altar_houyi' ? '穿云神箭' : '召唤兵营';
      traitValue =
        tower.branchId === 'altar_houyi'
          ? '超远射程 · 专克飞行与Boss'
          : `常驻 ${stats.soldierCount ?? 2} 名近战拦敌`;
    }

    let branchOptions: SelectedTowerBranchOptionSnapshot[] | null = null;
    let skills: SelectedTowerSkillSnapshot[] | null = null;
    let nextLinearPreview: string | null = null;
    let linearUpgradeCost: number | null = null;

    if (tower.level < 3) {
      const nextSt = this.applyTalentStats(tower.type, cfg.levels[tower.level]);
      linearUpgradeCost = this.getTowerUpgradeCost(tower.type, tower.level);
      nextLinearPreview = `伤 ${nextSt.damage} · 程 ${nextSt.range} · ${linearUpgradeCost}墨`;
    } else if (tower.level === 3) {
      branchOptions = cfg.branches.map((bId) => {
        const b = TOWER_BRANCH_CONFIGS[bId];
        const bCost = this.getBranchCost(tower.type, bId);
        const bStats = this.applyTalentStats(tower.type, b.stats);
        return {
          branchId: b.id,
          slot: b.slot,
          name: b.name,
          deityTitle: b.deityTitle,
          shortDesc: b.shortDesc,
          cost: bCost,
          canAfford: this.ink >= bCost,
          damage: bStats.damage,
          range: bStats.range,
          cooldown: bStats.cooldown,
        };
      });
    } else if (tower.level >= 4 && tower.branchId) {
      const bCfg = TOWER_BRANCH_CONFIGS[tower.branchId];
      displayName = bCfg.name;
      tierLabel = `神祇 · ${bCfg.deityTitle}`;
      description = bCfg.shortDesc;
      skills = bCfg.skills.map((sk, idx) => {
        const lv = tower.skillLevels[idx as 0 | 1];
        const isMax = lv >= sk.maxLevel;
        const nextCost = isMax ? null : sk.costs[lv];
        return {
          index: idx as 0 | 1,
          id: sk.id,
          name: sk.name,
          shortTag: sk.shortTag,
          level: lv,
          maxLevel: sk.maxLevel,
          nextCost,
          canAfford: nextCost !== null && this.ink >= nextCost,
          desc: sk.desc,
          currentEffect: lv > 0 ? sk.levelEffects[lv - 1] : sk.desc,
          nextEffect: !isMax ? sk.levelEffects[lv] : null,
        };
      });
    }

    const spotData = this.levelCfg.buildSpots.find((s) => s.id === tower.spotId);
    return {
      id: tower.id,
      spotId: tower.spotId,
      type: tower.type,
      baseName: cfg.name,
      displayName,
      tierLabel,
      level: tower.level,
      branchId: tower.branchId,
      damage: effDamage,
      range: stats.range,
      cooldown: effCooldown,
      baseCooldown: stats.cooldown,
      hasteBonusPct: Math.round(hasteBonus * 100),
      sealedRemaining: tower.sealTimer,
      traitLabel,
      traitValue,
      description,
      refund,
      canLinearUpgrade: tower.level < 3,
      linearUpgradeCost,
      canAffordLinearUpgrade: linearUpgradeCost !== null && this.ink >= linearUpgradeCost,
      nextLinearPreview,
      branchOptions,
      skills,
      targetPriority: tower.targetPriority,
      canSetRally: this.canTowerRally(tower),
      hasRallyPoint: tower.rallyPoint !== null,
      rallySettingActive: this.rallyTowerId === tower.id,
      totalDamage: tower.totalDamage,
      killCount: tower.killCount,
      isHighGround: Boolean(spotData?.isHighGround),
      isDragonVein: Boolean(spotData?.isDragonVein),
    };
  }

  private getActiveBossSnapshot(): BossHudSnapshot | null {
    const boss = this.enemies.find((e) => e.alive && ENEMY_CONFIGS[e.type].isBoss);
    if (!boss) return null;
    const cfg = ENEMY_CONFIGS[boss.type];
    let statusTag = '免疫秒杀';
    if (boss.type === 'boss_xiangliu') {
      statusTag = '毒墨加速路径';
    } else if (boss.type === 'boss_xingtian') {
      statusTag = boss.enraged ? '干戚狂暴 · 免击退！' : '重甲50% · 半血狂暴';
    } else if (boss.type === 'boss_zhulong') {
      statusTag =
        boss.nightActiveTimer > 0
          ? `瞑目入夜中（${Math.ceil(boss.nightActiveTimer)}s）`
          : '瞑目司夜 · 免疫击退';
    } else if (boss.type === 'boss_jiuwei_king') {
      statusTag = '每10秒幻化双分身';
    } else if (boss.type === 'boss_gonggong') {
      statusTag = '怒涛巨浪 · 溃兵加速';
    } else if (boss.type === 'boss_yinglong') {
      statusTag = '雷墨风暴 · 封塔召兽';
    }
    return {
      enemyType: boss.type,
      name: cfg.name,
      title: cfg.bossTitle ?? cfg.tag,
      hp: boss.hp,
      maxHp: boss.maxHp,
      statusTag,
      enraged: boss.enraged,
      nightActive: boss.nightActiveTimer > 0,
    };
  }

  private getHeroSnapshot(): HeroStateSnapshot {
    const h = this.hero;
    const heroId: HeroId = h ? h.id : this.metaSave.selectedHero;
    const cfg = HERO_CONFIGS[heroId];
    const lv = h ? h.level : 1;
    const curThreshold = HERO_XP_THRESHOLDS[Math.min(HERO_XP_THRESHOLDS.length - 1, lv - 1)] ?? 0;
    const nextThreshold =
      lv < HERO_MAX_LEVEL ? HERO_XP_THRESHOLDS[lv] : HERO_XP_THRESHOLDS[HERO_XP_THRESHOLDS.length - 1];
    const xpInLevel = h ? Math.max(0, h.xp - curThreshold) : 0;
    const xpNeed = Math.max(1, nextThreshold - curThreshold);
    const maxCd = Number((cfg.skillCooldown * this.getHeroSkillCdMult()).toFixed(1));
    return {
      id: heroId,
      name: cfg.name,
      title: cfg.title,
      sealChar: cfg.sealChar,
      level: lv,
      maxLevel: HERO_MAX_LEVEL,
      xp: lv >= HERO_MAX_LEVEL ? xpNeed : xpInLevel,
      xpToNext: xpNeed,
      hp: h ? Math.max(0, Math.ceil(h.hp)) : cfg.baseHp,
      maxHp: h ? h.maxHp : cfg.baseHp,
      atk: h ? h.atk : cfg.baseAtk,
      alive: h ? h.alive : true,
      respawnRemaining: h ? h.respawnTimer : 0,
      moveMode: this.heroMoveMode,
      skillName: cfg.skillName,
      skillCooldownRemaining: h ? h.skillTimer : 0,
      skillMaxCooldown: maxCd,
      x: h ? Math.round(h.x) : Math.round(this.levelCfg.pavilionPos.x),
      y: h ? Math.round(h.y) : Math.round(this.levelCfg.pavilionPos.y),
      totalDamage: h ? h.totalDamage : 0,
      killCount: h ? h.killCount : 0,
    };
  }

  public getHudSnapshot(): HudSnapshot {
    const activeDeityCount = this.getActiveDeityCount();
    const bonds = this.getDeityBondSnapshots();
    const isEndless = this.isEndlessMode();
    return {
      screen: this.screen,
      levelId: this.levelCfg.id,
      levelName: isEndless ? this.levelCfg.name : `${this.levelCfg.code} ${this.levelCfg.name}`,
      isEndless,
      levels: this.getLevelSummaries(),
      ink: this.ink,
      lives: this.lives,
      maxLives: this.maxLives,
      pavilionShield: this.pavilionShield,
      wave: this.currentWave,
      maxWaves: isEndless ? 0 : this.levelCfg.waves.length,
      waveActive: this.waveActive,
      speedMultiplier: this.speedMultiplier,
      muted: this.audio ? this.audio.isMuted() : false,
      bgmVolume: this.audio ? this.audio.getBgmVolume() : 0.42,
      sfxVolume: this.audio ? this.audio.getSfxVolume() : 0.72,
      unlockAll: this.unlockAllMode,
      activeDeityCount,
      wanlingActive: this.isWanlingActive(),
      score: this.score,
      defeatedCount: this.defeatedCount,
      towersCount: this.towers.length,
      swordsmenCount: this.swordsmen.length,
      canStartNextWave: this.canCallNextWaveNow(),
      nextWaveCountdown: this.nextWaveCountdown,
      earlyCallBonus: this.getEarlyCallBonusInk(),
      activeSkill: this.activeSkill,
      skillsSealed: this.hasTribulation('seal_arts'),
      activeTribulations: [...this.metaSave.activeTribulations],
      skills: {
        summon: this.getSkillSnapshot('summon'),
        thunder: this.getSkillSnapshot('thunder'),
      },
      selectedTower: this.getSelectedTowerSnapshot(),
      rallySettingActive: this.rallyTowerId !== null,
      activeBoss: this.getActiveBossSnapshot(),
      isNightPhase: this.nightPhaseRemaining > 0,
      meta: getMetaProgressSnapshot(this.metaSave, this.unlockAllMode),
      lastVictoryReward: this.lastVictoryReward,
      mvpBoard: this.getMvpBoard(),
      bonds,
      hero: this.getHeroSnapshot(),
      activeScrolls: [...this.activeScrolls],
      pendingScrollOffer: this.pendingScrollOffer,
    };
  }

  public getDebugState() {
    const activeDeityCount = this.getActiveDeityCount();
    const bonds = this.getDeityBondSnapshots();
    const heroSnap = this.getHeroSnapshot();
    const isEndless = this.isEndlessMode();
    return {
      screen: this.screen,
      levelId: this.levelCfg.id,
      isEndless,
      unlockedLevels: [...this.unlockedLevels],
      unlockedTowers: this.getUnlockedTowers(),
      unlockAll: this.unlockAllMode,
      score: this.score,
      lives: this.lives,
      maxLives: this.maxLives,
      pavilionShield: this.pavilionShield,
      ink: this.ink,
      wave: this.currentWave,
      maxWaves: isEndless ? 0 : this.levelCfg.waves.length,
      towersCount: this.towers.length,
      enemiesCount: this.enemies.length,
      swordsmenCount: this.swordsmen.length,
      activeDeityCount,
      wanlingActive: this.isWanlingActive(),
      speed: this.speedMultiplier,
      activeSkill: this.activeSkill,
      skillsSealed: this.hasTribulation('seal_arts'),
      activeTribulations: [...this.metaSave.activeTribulations],
      skillCooldowns: { ...this.skillCooldowns },
      selectedTower: this.getSelectedTowerSnapshot(),
      activeBoss: this.getActiveBossSnapshot(),
      isNightPhase: this.nightPhaseRemaining > 0,
      meta: getMetaProgressSnapshot(this.metaSave, this.unlockAllMode),
      lastVictoryReward: this.lastVictoryReward,
      mvpBoard: this.getMvpBoard(),
      bonds,
      activeBonds: bonds.filter((b) => b.active).map((b) => b.id),
      hero: heroSnap,
      activeScrolls: [...this.activeScrolls],
      pendingScrollOffer: this.pendingScrollOffer,
      player: { x: heroSnap.x, y: heroSnap.y },
    };
  }

  private emitHud(): void {
    this.onHudChange?.(this.getHudSnapshot());
  }
}
