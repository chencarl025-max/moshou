import {
  SKILL_CONFIGS,
  SKILL_ORDER,
  TARGET_PRIORITY_LABELS,
  type CompendiumToastEvent,
  type DeityBondSnapshot,
  type HeroId,
  type HeroStateSnapshot,
  type HudSnapshot,
  type LevelSummary,
  type MatchContributionSnapshot,
  type ScrollId,
  type ScrollOfferSnapshot,
  type SelectedTowerSnapshot,
  type SkillType,
  type SpawnPreviewTooltipData,
  type TowerBranchId,
  type TribulationId,
} from './types';
import { HERO_CONFIGS, HERO_ORDER } from './systems';
import { CHAPTERS } from './mapData';
import { getHeroPortraitDataUrl } from './heroArt';
import { getDeityPortraitDataUrl } from './deityArt';
import {
  COMPENDIUM_BEAST_ENTRIES,
  COMPENDIUM_DEITY_ENTRIES,
  COMPENDIUM_TOTAL_COUNT,
} from './compendium';
import {
  canUpgradeTalentNode,
  getTribulationCoinMultiplier,
  SATCHEL_CONFIGS,
  SATCHEL_ORDER,
  TALENT_NODE_CONFIGS,
  TALENT_TREE_CONFIGS,
  TALENT_TREE_ORDER,
  TRIBULATION_CONFIGS,
  TRIBULATION_ORDER,
  type MetaProgressSnapshot,
  type SatchelId,
  type TalentId,
  type TalentNodeId,
  type TalentTreeId,
} from './progression';
import {
  DEITY_BOND_ICON_MAP,
  getDeitySkillIcon,
  GLOBAL_SKILL_ICON_MAP,
  HERO_SKILL_ICON_MAP,
  renderAtlasIconHtml,
  renderMenuIconHtml,
  SATCHEL_ICON_MAP,
  SCROLL_ICON_MAP,
  TALENT_NODE_ICON_MAP,
  TALENT_TREE_ICON_MAP,
  TRIBULATION_ICON_MAP,
} from './iconAtlas';

export interface UiCallbacks {
  onStartGame: (levelId?: number) => void;
  onStartEndless: () => void;
  onRetireEndless: () => void;
  onToggleTribulation: (id: TribulationId) => void;
  onStartNextWave: () => void;
  onToggleSpeed: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onSetBgmVolume: (vol: number) => void;
  onSetSfxVolume: (vol: number) => void;
  onResetSaveData: () => void;
  onRestart: () => void;
  onSelectLevel: (levelId: number) => void;
  onToggleSkill: (skill: SkillType) => void;
  onCloseTowerInfo: () => void;
  onEvolveTower: (spotId: number, branchId: TowerBranchId) => void;
  onUpgradeTowerSkill: (spotId: number, skillIndex: 0 | 1) => void;
  onCycleTowerPriority: (spotId: number) => void;
  onToggleTowerRally: (spotId: number) => void;
  onUpgradeTalent: (talentId: TalentId) => void;
  onResetTalents: () => void;
  onUpgradeSatchel: (satchelId: SatchelId) => void;
  onToggleUnlockAll: () => void;
  onSelectHero: (heroId: HeroId) => void;
  onUnlockHero: (heroId: HeroId) => void;
  onToggleHeroMove: () => void;
  onChooseScroll: (scrollId: ScrollId) => void;
}

const CIRCUMFERENCE = 2 * Math.PI * 24;
const TUTORIAL_STORAGE_KEY = 'moshou_tutorial_done_v1';

type CompendiumTab = 'all' | 'beasts' | 'deities';

export class InkHudUI {
  private root: HTMLElement;
  private cb: UiCallbacks;

  private topEl!: HTMLElement;
  private levelBtn!: HTMLButtonElement;
  private hudTribPillEl!: HTMLElement;
  private inkValEl!: HTMLElement;
  private livesValEl!: HTMLElement;
  private waveValEl!: HTMLElement;
  private nextWaveBtn!: HTMLButtonElement;
  private retireEndlessBtn!: HTMLButtonElement;
  private compendiumHudBtn!: HTMLButtonElement;
  private speedBtn!: HTMLButtonElement;
  private pauseBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private restartBtn!: HTMLButtonElement;
  private tacticalPauseBannerEl!: HTMLElement;
  private bondBarEl!: HTMLElement;
  private bottomTipEl!: HTMLElement;
  private waveBannerEl!: HTMLElement;
  private waveBannerTitleEl!: HTMLElement;
  private waveBannerSubEl!: HTMLElement;

  // Boss vertical calligraphy entrance & edge darken vignette
  private bossVignetteEl!: HTMLElement;
  private bossEntranceScrollEl!: HTMLElement;
  private bossEntranceNameEl!: HTMLElement;
  private bossEntranceSubEl!: HTMLElement;
  private bossEntranceTimer: number | null = null;

  // First-time 1-1 non-blocking 3-step tutorial bubble
  private tutorialBubbleEl!: HTMLElement;
  private tutorialStepBadgeEl!: HTMLElement;
  private tutorialTextEl!: HTMLElement;
  private tutorialSkipBtn!: HTMLButtonElement;
  private tutorialDone = false;
  private tutorialStep = 1;
  private tutorialHeroStartPos: { x: number; y: number } | null = null;

  // Settings / Seal modal (volume sliders, unlock-all test switch, reset save)
  private settingsModalEl!: HTMLElement;
  private settingsBgmRangeEl!: HTMLInputElement;
  private settingsBgmValEl!: HTMLElement;
  private settingsSfxRangeEl!: HTMLInputElement;
  private settingsSfxValEl!: HTMLElement;
  private settingsUnlockBtn!: HTMLButtonElement;
  private settingsResetBtn!: HTMLButtonElement;
  private settingsResetConfirmRowEl!: HTMLElement;
  private resultMvpBoardEl!: HTMLElement;

  // Skill bar & Hero HUD elements
  private skillBarEl!: HTMLElement;
  private skillBtns: Record<SkillType, HTMLButtonElement> = {} as Record<SkillType, HTMLButtonElement>;
  private skillCdRings: Record<SkillType, SVGCircleElement> = {} as Record<SkillType, SVGCircleElement>;
  private skillCdTexts: Record<SkillType, HTMLElement> = {} as Record<SkillType, HTMLElement>;
  private heroHudCardEl!: HTMLElement;
  private heroPortraitBtn!: HTMLButtonElement;
  private heroPortraitImg!: HTMLImageElement;
  private heroLvBadgeEl!: HTMLElement;
  private heroRespawnEl!: HTMLElement;
  private heroNameEl!: HTMLElement;
  private heroMoveTagEl!: HTMLElement;
  private heroHpFillEl!: HTMLElement;
  private heroXpFillEl!: HTMLElement;
  private heroHpTextEl!: HTMLElement;
  private heroSkillIconEl!: HTMLElement;
  private heroSkillTextEl!: HTMLElement;
  private heroStatsTextEl!: HTMLElement;

  // Overlays & modals
  private titleOverlayEl!: HTMLElement;
  private titleLevelGridEl!: HTMLElement;
  private titleEndlessBestEl!: HTMLElement;
  private titleTribGridEl!: HTMLElement;
  private titleTribMultEl!: HTMLElement;
  private titleHeroPickerEl!: HTMLElement;
  private titleTalentBtnEl!: HTMLButtonElement;
  private titleCompendiumBtnEl!: HTMLButtonElement;
  private titleCompendiumMetaEl!: HTMLElement;
  private levelModalEl!: HTMLElement;
  private modalLevelGridEl!: HTMLElement;
  private modalEndlessBestEl!: HTMLElement;
  private modalTribGridEl!: HTMLElement;
  private modalTribMultEl!: HTMLElement;
  private modalHeroPickerEl!: HTMLElement;
  private modalTalentBtnEl!: HTMLButtonElement;
  private modalCompendiumBtnEl!: HTMLButtonElement;
  private modalCompendiumMetaEl!: HTMLElement;
  private talentModalEl!: HTMLElement;
  private talentWenxinEl!: HTMLElement;
  private talentCoinsEl!: HTMLElement;
  private talentTreeListEl!: HTMLElement;
  private talentHoverDetailEl!: HTMLElement;
  private satchelListEl!: HTMLElement;
  private resetTalentsBtn!: HTMLButtonElement;
  private compendiumModalEl!: HTMLElement;
  private compendiumProgressTextEl!: HTMLElement;
  private compendiumProgressFillEl!: HTMLElement;
  private compendiumTabsEl!: HTMLElement;
  private compendiumGridEl!: HTMLElement;
  private compendiumToastEl!: HTMLElement;
  private compendiumToastTitleEl!: HTMLElement;
  private compendiumToastSubEl!: HTMLElement;
  private scrollModalEl!: HTMLElement;
  private scrollModalSubEl!: HTMLElement;
  private scrollModalGridEl!: HTMLElement;
  private resultOverlayEl!: HTMLElement;
  private resultTitleEl!: HTMLElement;
  private resultStampEl!: HTMLElement;
  private resultSubtitleEl!: HTMLElement;
  private resultStarsEl!: HTMLElement;
  private resultChapterBonusEl!: HTMLElement;
  private resultRewardsEl!: HTMLElement;
  private resultStatsEl!: HTMLElement;
  private resultTalentBtn!: HTMLButtonElement;
  private nextLevelBtn!: HTMLButtonElement;
  private towerInfoPanelEl!: HTMLElement;
  private spawnPreviewTooltipEl!: HTMLElement;
  private bossHpBarEl!: HTMLElement;
  private bossSealEl!: HTMLElement;
  private bossNameEl!: HTMLElement;
  private bossTitleEl!: HTMLElement;
  private bossStatusEl!: HTMLElement;
  private bossHpFillEl!: HTMLElement;
  private bossHpNumsEl!: HTMLElement;
  private beastDebutCardEl!: HTMLElement;
  private beastDebutTextEl!: HTMLElement;

  private bannerTimer: number | null = null;
  private debutTimer: number | null = null;
  private debutQueue: string[] = [];
  private debutShowing = false;
  private toastTimer: number | null = null;
  private toastQueue: CompendiumToastEvent[] = [];
  private toastShowing = false;
  private compendiumTab: CompendiumTab = 'all';
  private lastScreen = '';
  private selectedTitleChapterId = 1;
  private selectedModalChapterId = 1;
  private selectedTitleLevelId = 1;
  private latestSnap: HudSnapshot | null = null;
  private lastLevelsKey = '';
  private lastMetaKey = '';
  private lastTribKey = '__init__';
  private lastTowerPanelKey = '';
  private lastBondsKey = '';
  private lastHeroPickerKey = '';
  private lastScrollOfferKey = '';
  private lastHeroPortraitId: HeroId | null = null;
  private hoveredTalentId: TalentNodeId | null = null;

  constructor(root: HTMLElement, callbacks: UiCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.buildDom();
  }

  private renderStarSealsHtml(stars: number, size: 'sm' | 'lg' = 'sm'): string {
    const cls = size === 'lg' ? 'star-seal lg' : 'star-seal sm';
    let html = '';
    for (let i = 1; i <= 3; i++) {
      const earned = i <= stars;
      html += `<span class="${cls} ${earned ? 'earned' : 'empty'}" aria-hidden="true">${earned ? '★' : '☆'}</span>`;
    }
    return html;
  }

  private buildDom(): void {
    const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

    const skillButtonsHtml = SKILL_ORDER.map((sk) => {
      const cfg = SKILL_CONFIGS[sk];
      const iconIdx = GLOBAL_SKILL_ICON_MAP[sk];
      const hotkeyBadge = isCoarse ? '' : `<span class="skill-hotkey">${cfg.hotkey}</span>`;
      return `
        <div class="skill-slot" data-skill="${sk}">
          <button type="button" class="skill-seal-btn" id="btn-skill-${sk}" title="${cfg.tooltip}" aria-label="${cfg.name}">
            <span class="skill-seal-inner">
              ${renderAtlasIconHtml(iconIdx, 'skill-atlas-icon')}
            </span>
            <svg class="skill-cd-svg" viewBox="0 0 56 56" aria-hidden="true">
              <circle class="skill-cd-bg" cx="28" cy="28" r="24"></circle>
              <circle class="skill-cd-ring" id="skill-ring-${sk}" cx="28" cy="28" r="24"
                stroke-dasharray="${CIRCUMFERENCE.toFixed(2)}"
                stroke-dashoffset="${CIRCUMFERENCE.toFixed(2)}"></circle>
            </svg>
            <span class="skill-cd-text hidden" id="skill-cd-${sk}"></span>
            ${hotkeyBadge}
          </button>
          <span class="skill-label">${cfg.name}</span>
          <div class="skill-tooltip" role="tooltip">
            <strong>${cfg.name}</strong>
            <span>${cfg.tooltip}</span>
          </div>
        </div>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="hud-top hidden" id="hud-top">
        <div class="hud-bar" aria-label="战局状态">
          <button type="button" class="hud-level-pill" id="btn-level-select" title="切换六卷山河图或无尽墨劫">
            <span class="hud-level-badge">卷</span>
            <span id="hud-level-name">初墨溪</span>
            <span class="hud-level-caret">▾</span>
          </button>
          <span class="hud-trib-pill hidden" id="hud-trib-pill" title="已启用天劫词条">天劫×1</span>
          <div class="hud-divider"></div>
          <div class="hud-stat" title="剩余墨韵">
            <span class="hud-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="#1E1D1B">
                <path d="M12 2.5C12 2.5 5.5 10.2 5.5 14.8C5.5 18.5 8.4 21.5 12 21.5C15.6 21.5 18.5 18.5 18.5 14.8C18.5 10.2 12 2.5 12 2.5ZM10.2 17.8C8.8 17.2 8 15.8 8.3 14.2C8.5 13.4 9.1 12.6 9.5 12C9.3 13.7 9.9 15.3 11.2 16.3C11.6 16.6 11.4 17.9 10.2 17.8Z"/>
              </svg>
            </span>
            <span class="hud-label">墨韵</span>
            <span class="hud-val" id="hud-ink">160</span>
          </div>
          <div class="hud-divider"></div>
          <div class="hud-stat" title="文心亭生命值">
            <span class="hud-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="#C83C2B">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </span>
            <span class="hud-label">文心亭</span>
            <span class="hud-val vermilion" id="hud-lives">10/10</span>
          </div>
          <div class="hud-divider"></div>
          <div class="hud-stat" title="当前波次">
            <span class="hud-label">波次</span>
            <span class="hud-val" id="hud-wave">第 0/8 波</span>
          </div>
        </div>

        <div class="hud-controls">
          <button type="button" class="ink-btn seal-btn" id="btn-next-wave">开始第一波</button>
          <button type="button" class="ink-btn retire-endless-btn hidden" id="btn-retire-endless" title="提前结卷退守，按当前已清波次结算古墨币并记录最高波次">结卷退守</button>
          <button type="button" class="ink-btn" id="btn-speed">1× 倍速</button>
          <button type="button" class="ink-btn" id="btn-pause" title="空格键战术暂停（暂停时可自由布阵调遣）">暂停</button>
          <button type="button" class="ink-btn" id="btn-open-compendium-hud" title="查看《山海封神录》收集图鉴">图鉴</button>
          <button type="button" class="ink-btn" id="btn-restart">重开</button>
          <button type="button" class="ink-btn mute-seal-btn" id="btn-mute" title="静音 / 开启古风配乐与音效">♫ 音</button>
        </div>

        <!-- Top HUD Right: Deity Bonds Vermilion Seals (神祇羁绊朱砂小印) -->
        <div class="bond-bar" id="bond-bar" aria-label="神祇羁绊"></div>
      </div>

      <!-- Tactical Pause Banner -->
      <div class="tactical-pause-banner hidden" id="tactical-pause-banner" role="status">
        <span class="tp-seal">停</span>
        <span>战术暂停中 · 可自由建塔、升阶、切换目标、插旗集结与调遣主将（空格继续）</span>
      </div>

      <!-- Boss Entrance Edge Vignette + Right-Side Vertical Calligraphy Name Scroll -->
      <div class="boss-vignette" id="boss-vignette" aria-hidden="true"></div>
      <div class="boss-entrance-scroll" id="boss-entrance-scroll" aria-live="assertive">
        <div class="boss-scroll-cap"></div>
        <div class="boss-scroll-body">
          <div class="boss-scroll-name" id="boss-entrance-name">【玄渊应龙 · 破卷而出】</div>
          <div class="boss-scroll-sub" id="boss-entrance-sub">太古水神 · 镇卷首领</div>
        </div>
        <div class="boss-scroll-cap"></div>
      </div>

      <!-- First-Time 1-1 Non-Blocking 3-Step Ink Tutorial Bubble -->
      <div class="tutorial-bubble hidden" id="tutorial-bubble" role="status" aria-live="polite">
        <div class="tut-head">
          <span class="tut-step-badge" id="tutorial-step-badge">墨道初引 1/3</span>
          <button type="button" class="tut-skip-btn" id="btn-tutorial-skip">跳过引导</button>
        </div>
        <div class="tut-text" id="tutorial-text">① 点击地图上的墨圈点位，建造你的第一座水墨防御塔</div>
      </div>

      <!-- Top Boss Ink HP Bar -->
      <div class="boss-hp-bar hidden" id="boss-hp-bar" aria-label="首领血量">
        <div class="boss-hp-head">
          <div class="boss-hp-identity">
            <span class="boss-seal" id="boss-seal">首领</span>
            <span class="boss-name" id="boss-name">相柳</span>
            <span class="boss-title" id="boss-title">九首蛇妖 · 关底首领</span>
          </div>
          <span class="boss-status-pill" id="boss-status-pill">免疫秒杀</span>
        </div>
        <div class="boss-hp-track-row">
          <div class="boss-hp-track">
            <div class="boss-hp-fill" id="boss-hp-fill"></div>
          </div>
          <span class="boss-hp-nums" id="boss-hp-nums">1580/1580</span>
        </div>
      </div>

      <!-- Ancient Scroll First-Appearance Beast Debut Slip -->
      <div class="beast-debut-card" id="beast-debut-card" aria-live="polite">
        <span class="beast-debut-seal" aria-hidden="true">志</span>
        <span class="beast-debut-text" id="beast-debut-text"></span>
      </div>

      <!-- Subtle Compendium Unlock / Milestone Notification Toast -->
      <div class="compendium-toast" id="compendium-toast" aria-live="polite">
        <span class="compendium-toast-seal" aria-hidden="true">录</span>
        <div class="compendium-toast-body">
          <div class="compendium-toast-title" id="compendium-toast-title"></div>
          <div class="compendium-toast-sub" id="compendium-toast-sub"></div>
        </div>
      </div>

      <div class="wave-banner" id="wave-banner">
        <span id="wave-banner-title"></span>
        <span class="banner-sub" id="wave-banner-sub"></span>
      </div>

      <!-- Bottom-left Hero Portrait + Active Skills (水墨主将 + 朱砂方印) -->
      <div class="skill-bar hidden" id="skill-bar" aria-label="主将与主动墨术">
        <div class="hero-hud-card" id="hero-hud-card" aria-label="水墨主将">
          <button type="button" class="hero-portrait-btn" id="btn-hero-move" title="点击后选择墨道调遣主将 (快捷键 H)">
            <img class="hero-portrait-img" id="hero-portrait-img" alt="水墨主将" />
            <span class="hero-lv-badge" id="hero-lv-badge">Lv.1</span>
            <span class="hero-respawn-overlay hidden" id="hero-respawn-overlay">15s</span>
            ${isCoarse ? '' : '<span class="skill-hotkey">H</span>'}
          </button>
          <div class="hero-hud-meta">
            <div class="hero-hud-name-row">
              <span class="hero-hud-name" id="hero-hud-name">墨侠·李白</span>
              <span class="hero-hud-move-tag" id="hero-hud-move-tag">点击移防</span>
            </div>
            <div class="hero-bar-track" title="主将生命值">
              <div class="hero-bar-fill hp" id="hero-hp-fill" style="width:100%;"></div>
            </div>
            <div class="hero-bar-track xp" title="主将升级经验">
              <div class="hero-bar-fill xp" id="hero-xp-fill" style="width:0%;"></div>
            </div>
            <div class="hero-hud-sub">
              <span id="hero-hp-text">390/390</span>
              <span class="hero-skill-pill">
                <span class="atlas-icon hero-skill-icon" id="hero-skill-icon" aria-hidden="true"></span>
                <span id="hero-skill-text">青莲剑歌</span>
              </span>
            </div>
            <div class="hero-hud-combat" id="hero-stats-text">输出 0 · 击杀 0</div>
          </div>
        </div>
        ${skillButtonsHtml}
      </div>

      <!-- Bottom-right Selected Tower Info Panel (塔防信息笺) -->
      <div class="tower-info-panel hidden" id="tower-info-panel" aria-label="防御塔信息"></div>

      <!-- Spawn-point Next Wave Xuan-Paper Preview Tooltip -->
      <div class="spawn-preview-tooltip hidden" id="spawn-preview-tooltip" role="tooltip"></div>

      <div class="hud-bottom-tip hidden" id="hud-bottom-tip">
        点击空墨圈建造七大水墨塔 · 三阶后化灵降临中国神话神祇！
      </div>

      <!-- Title Overlay: 两级水墨山河选关图 + 无尽墨劫 + 天劫词条 + 出战主将 -->
      <div class="overlay-backdrop" id="title-overlay">
        <div class="scroll-panel scroll-panel-six">
          <div class="title-top-row">
            <div class="title-seal-row" style="margin-bottom: 0;">
              <h1 class="game-title">墨守</h1>
              <div class="vermilion-stamp" aria-hidden="true">神<br/>卷</div>
            </div>
            <div class="title-top-actions">
              <button type="button" class="talent-entry-btn compendium-entry-btn" id="btn-open-compendium-title" aria-label="打开山海封神录图鉴">
                <span class="talent-entry-seal compendium-seal">${renderMenuIconHtml('compendium')}</span>
                <span class="talent-entry-body">
                  <span class="talent-entry-title">山海封神录</span>
                  <span class="talent-entry-meta" id="title-compendium-meta">已录 0/${COMPENDIUM_TOTAL_COUNT}</span>
                </span>
              </button>
              <button type="button" class="talent-entry-btn" id="btn-open-talent-title" aria-label="打开天道墨典">
                <span class="talent-entry-seal">${renderMenuIconHtml('talent')}</span>
                <span class="talent-entry-body">
                  <span class="talent-entry-title">天道墨典</span>
                  <span class="talent-entry-meta" id="title-talent-meta">${renderMenuIconHtml('wenxin', 'menu-icon-xs')}<span>文心 0</span><span class="meta-dot">·</span>${renderMenuIconHtml('coins', 'menu-icon-xs')}<span>古墨 0</span></span>
                </span>
              </button>
              <button type="button" class="settings-seal-btn" id="btn-open-settings-title" title="设置 · 音量与存档管理" aria-label="打开设置">
                <span class="settings-seal-icon">${renderMenuIconHtml('settings')}</span>
              </button>
            </div>
          </div>
          <div class="panel-subtitle" style="margin-top: 3px; margin-bottom: 6px;">六大卷轴 × 十八水墨山河关 · 神祇羁绊 · 水墨主将 · 奇遇画卷</div>
          <div class="campaign-map-box" id="title-level-grid" aria-label="两级水墨山河选关图"></div>

          <!-- Endless Mode Entry + Tribulation Modifiers -->
          <div class="endless-trib-row">
            <button type="button" class="endless-entry-card" id="btn-start-endless-title" aria-label="开启无尽墨劫模式">
              <div class="endless-card-seal">${renderMenuIconHtml('endless')}</div>
              <div class="endless-card-body">
                <div class="endless-card-head">
                  <span class="endless-card-title">无尽墨劫</span>
                  <span class="endless-best-badge" id="title-endless-best">历史最高：第 0 波</span>
                </div>
                <div class="endless-card-desc">无限波次指数递增 · 每5波强敌首领 · 丰厚古墨币</div>
              </div>
              <span class="endless-card-go">启劫 ›</span>
            </button>

            <div class="trib-panel" aria-label="天劫词条自定义难度">
              <div class="trib-panel-head">
                <span class="trib-panel-title">天劫词条（每项古墨币 +40%）</span>
                <span class="trib-mult-pill" id="title-trib-mult">奖励 ×1.0</span>
              </div>
              <div class="trib-grid" id="title-trib-grid"></div>
            </div>
          </div>

          <div class="hero-picker-section">
            <div class="hero-picker-head">
              <span>出战水墨主将（可战场移防升级）</span>
              <span id="title-hero-coins" class="hero-coins-inline">${renderMenuIconHtml('coins', 'menu-icon-sm')}<span>古墨币 0</span></span>
            </div>
            <div class="hero-picker-grid" id="title-hero-picker" aria-label="选择出战主将"></div>
          </div>
          <div class="panel-actions panel-actions-campaign">
            <button type="button" class="primary-cta" id="btn-start-game" aria-label="Start 开始守墨">开始守墨</button>
          </div>
        </div>
      </div>

      <!-- In-Game Level Select Modal: 两级水墨山河选关图 + 无尽墨劫 + 天劫词条 + 主将切换 -->
      <div class="overlay-backdrop hidden" id="level-modal">
        <div class="scroll-panel scroll-panel-six">
          <div class="title-top-row">
            <div class="title-seal-row" style="margin-bottom: 0;">
              <h2 class="game-title" style="font-size: 28px;">水墨山河图</h2>
              <div class="vermilion-stamp" aria-hidden="true">选<br/>卷</div>
            </div>
            <div class="title-top-actions">
              <button type="button" class="talent-entry-btn compendium-entry-btn" id="btn-open-compendium-modal" aria-label="打开山海封神录图鉴">
                <span class="talent-entry-seal compendium-seal">${renderMenuIconHtml('compendium')}</span>
                <span class="talent-entry-body">
                  <span class="talent-entry-title">山海封神录</span>
                  <span class="talent-entry-meta" id="modal-compendium-meta">已录 0/${COMPENDIUM_TOTAL_COUNT}</span>
                </span>
              </button>
              <button type="button" class="talent-entry-btn" id="btn-open-talent-modal" aria-label="打开天道墨典">
                <span class="talent-entry-seal">${renderMenuIconHtml('talent')}</span>
                <span class="talent-entry-body">
                  <span class="talent-entry-title">天道墨典</span>
                  <span class="talent-entry-meta" id="modal-talent-meta">${renderMenuIconHtml('wenxin', 'menu-icon-xs')}<span>文心 0</span><span class="meta-dot">·</span>${renderMenuIconHtml('coins', 'menu-icon-xs')}<span>古墨 0</span></span>
                </span>
              </button>
              <button type="button" class="settings-seal-btn" id="btn-open-settings-modal" title="设置 · 音量与存档管理" aria-label="打开设置">
                <span class="settings-seal-icon">${renderMenuIconHtml('settings')}</span>
              </button>
            </div>
          </div>
          <div class="panel-subtitle" style="margin-top: 3px; margin-bottom: 6px;">6大卷轴 × 3小关共18关 · 第2/3/4卷依次解锁古琴台、八卦丹炉、聚灵神坛</div>
          <div class="campaign-map-box" id="modal-level-grid" aria-label="两级水墨山河选关图"></div>

          <div class="endless-trib-row">
            <button type="button" class="endless-entry-card" id="btn-start-endless-modal" aria-label="开启无尽墨劫模式">
              <div class="endless-card-seal">${renderMenuIconHtml('endless')}</div>
              <div class="endless-card-body">
                <div class="endless-card-head">
                  <span class="endless-card-title">无尽墨劫</span>
                  <span class="endless-best-badge" id="modal-endless-best">历史最高：第 0 波</span>
                </div>
                <div class="endless-card-desc">无限波次指数递增 · 每5波随机强化《山海经》首领 · 丰厚古墨币</div>
              </div>
              <span class="endless-card-go">启劫 ›</span>
            </button>

            <div class="trib-panel" aria-label="天劫词条自定义难度">
              <div class="trib-panel-head">
                <span class="trib-panel-title">天劫词条（每项古墨币 +40%）</span>
                <span class="trib-mult-pill" id="modal-trib-mult">奖励 ×1.0</span>
              </div>
              <div class="trib-grid" id="modal-trib-grid"></div>
            </div>
          </div>

          <div class="hero-picker-section">
            <div class="hero-picker-head">
              <span>切换出战水墨主将</span>
              <span id="modal-hero-coins" class="hero-coins-inline">${renderMenuIconHtml('coins', 'menu-icon-sm')}<span>古墨币 0</span></span>
            </div>
            <div class="hero-picker-grid" id="modal-hero-picker"></div>
          </div>
          <div class="panel-actions panel-actions-campaign">
            <button type="button" class="ink-btn" id="btn-close-level-modal" style="min-width: 112px; min-height: 44px;">返回战局</button>
          </div>
        </div>
      </div>

      <!-- Discreet Settings / Seal Modal (音量 / 全关自由解锁 / 重置存档) -->
      <div class="overlay-backdrop hidden" id="settings-modal" style="z-index: 48;">
        <div class="scroll-panel scroll-panel-settings">
          <div class="talent-modal-head">
            <div class="title-seal-row" style="margin-bottom: 0;">
              <h2 class="game-title" style="font-size: 26px;">画卷设置</h2>
              <div class="vermilion-stamp" aria-hidden="true">印<br/>匣</div>
            </div>
            <button type="button" class="ink-btn" id="btn-close-settings-modal" style="min-height: 36px;">关闭</button>
          </div>
          <div class="settings-list">
            <div class="settings-row">
              <div class="settings-label-group">
                <span class="settings-label">古琴背景乐音量</span>
                <span class="settings-val" id="settings-bgm-val">42%</span>
              </div>
              <input type="range" class="settings-slider" id="settings-bgm-range" min="0" max="100" value="42" />
            </div>
            <div class="settings-row">
              <div class="settings-label-group">
                <span class="settings-label">战斗音效音量</span>
                <span class="settings-val" id="settings-sfx-val">72%</span>
              </div>
              <input type="range" class="settings-slider" id="settings-sfx-range" min="0" max="100" value="72" />
            </div>
            <div class="settings-row settings-row-inline">
              <div>
                <div class="settings-label">全关自由解锁（测试模式）</div>
                <div class="settings-sub">解锁全部18关、7塔、3位主将与20点测试文心</div>
              </div>
              <button type="button" class="ink-btn unlock-toggle-btn" id="btn-unlock-all-settings">关闭</button>
            </div>
            <div class="settings-row settings-row-danger">
              <div>
                <div class="settings-label">重置全部存档</div>
                <div class="settings-sub">清空通关星级、天赋点、图鉴与新手引导记录</div>
              </div>
              <button type="button" class="ink-btn danger-btn" id="btn-reset-save">重置存档</button>
            </div>
            <div class="settings-confirm-row hidden" id="settings-reset-confirm-row">
              <span>确定清空全部存档并重新开始？此操作不可撤销。</span>
              <div class="settings-confirm-actions">
                <button type="button" class="ink-btn" id="btn-reset-save-cancel">取消</button>
                <button type="button" class="ink-btn danger-btn active" id="btn-reset-save-confirm">确认清空</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 《山海封神录》 Collection Compendium Modal -->
      <div class="overlay-backdrop hidden" id="compendium-modal" style="z-index: 44;">
        <div class="scroll-panel scroll-panel-compendium">
          <div class="talent-modal-head">
            <div class="title-seal-row" style="margin-bottom: 0;">
              <h2 class="game-title" style="font-size: 28px;">山海封神录</h2>
              <div class="vermilion-stamp" aria-hidden="true">图<br/>鉴</div>
            </div>
            <div class="compendium-head-right">
              <div class="compendium-progress-box">
                <div class="compendium-progress-text" id="compendium-progress-text">已点亮 0/${COMPENDIUM_TOTAL_COUNT} · 再解锁 5 个获 +1 文心点</div>
                <div class="compendium-progress-track">
                  <div class="compendium-progress-fill" id="compendium-progress-fill" style="width:0%;"></div>
                </div>
              </div>
              <button type="button" class="ink-btn" id="btn-close-compendium-modal" style="min-height: 36px;">关闭</button>
            </div>
          </div>

          <div class="compendium-tabs" id="compendium-tabs" role="tablist" aria-label="图鉴分类">
            <button type="button" class="compendium-tab active" data-tab="all">全部图鉴</button>
            <button type="button" class="compendium-tab" data-tab="beasts">山海异兽 (0/12)</button>
            <button type="button" class="compendium-tab" data-tab="deities">封神化灵 (0/14)</button>
          </div>

          <div class="compendium-grid" id="compendium-grid" aria-label="图鉴条目列表"></div>
        </div>
      </div>

      <!-- Roguelike Encounter Scroll Modal (奇遇画卷三选一) -->
      <div class="overlay-backdrop hidden" id="scroll-modal" style="z-index: 45;">
        <div class="scroll-panel scroll-panel-encounter">
          <div class="title-seal-row" style="margin-bottom: 6px;">
            <h2 class="game-title" style="font-size: 32px;">奇遇画卷</h2>
            <div class="vermilion-stamp" aria-hidden="true">奇<br/>缘</div>
          </div>
          <div class="panel-subtitle" id="scroll-modal-sub" style="margin-bottom: 6px;">第 3 波功成 · 择一古画灵韵本局永久生效</div>
          <div class="encounter-grid" id="scroll-modal-grid" aria-label="奇遇画卷三选一"></div>
        </div>
      </div>

      <!-- WoW-Style 3-Tree Free Talent Modal: 《天道墨典》 -->
      <div class="overlay-backdrop hidden" id="talent-modal" style="z-index: 42;">
        <div class="scroll-panel scroll-panel-wow-talent">
          <div class="talent-modal-head">
            <div class="title-seal-row" style="margin-bottom: 0;">
              <h2 class="game-title" style="font-size: 28px;">天道墨典</h2>
              <div class="vermilion-stamp" aria-hidden="true">三<br/>系</div>
            </div>
            <div class="talent-currency-bar">
              <span class="currency-pill wenxin">${renderMenuIconHtml('wenxin', 'menu-icon-sm')}可用文心点 <strong id="talent-wenxin-val">0</strong></span>
              <span class="currency-pill coins">${renderMenuIconHtml('coins', 'menu-icon-sm')}古墨币 <strong id="talent-coins-val">0</strong></span>
              <button type="button" class="ink-btn" id="btn-close-talent-modal" style="min-height: 36px;">关闭</button>
            </div>
          </div>

          <!-- 3-Column WoW Talent Trees -->
          <div class="wow-trees-grid" id="talent-tree-list" aria-label="天道墨典三系天赋树"></div>

          <!-- Hover Detail Inspector -->
          <div class="wow-detail-bar" id="talent-hover-detail">
            悬停或点击任意天赋节点查看详尽效果 · 每系投入 3 / 6 / 9 点解锁对应层数，支持跨系自由加点
          </div>

          <!-- Integrated Study Satchel + Free Reset Footer -->
          <div class="wow-bottom-row">
            <div class="wow-satchel-strip" id="satchel-list" aria-label="文房行囊"></div>
            <button type="button" class="ink-btn seal-btn" id="btn-reset-talents">一键洗点（免费退还）</button>
          </div>
        </div>
      </div>

      <!-- Victory / Defeat / Endless Settlement Overlay -->
      <div class="overlay-backdrop hidden" id="result-overlay">
        <div class="scroll-panel scroll-panel-result">
          <div class="title-seal-row">
            <h2 class="game-title" id="result-title" style="font-size: 38px;">文心永存</h2>
            <div class="vermilion-stamp" id="result-stamp">胜<br/>局</div>
          </div>
          <div class="panel-subtitle" id="result-subtitle">异兽尽退，山水重归清明</div>
          <div class="result-stars-wrap hidden" id="result-stars"></div>
          <div class="chapter-first-clear-banner hidden" id="result-chapter-bonus"></div>
          <div class="result-rewards-strip hidden" id="result-rewards"></div>
          <div class="panel-stats" id="result-stats"></div>
          <div class="mvp-board-wrap hidden" id="result-mvp-board" aria-label="本局功勋榜"></div>
          <div class="panel-actions">
            <button type="button" class="ink-btn seal-btn" id="btn-result-talent" style="min-height: 46px; padding: 0 18px;">天道墨典</button>
            <button type="button" class="primary-cta hidden" id="btn-next-level">下一小关</button>
            <button type="button" class="primary-cta" id="btn-play-again" aria-label="Restart 重玩">重玩</button>
            <button type="button" class="ink-btn" id="btn-result-levels" style="min-height: 46px; padding: 0 16px;">水墨山河图</button>
          </div>
        </div>
      </div>
    `;

    this.topEl = this.root.querySelector('#hud-top')!;
    this.levelBtn = this.root.querySelector('#btn-level-select')!;
    this.hudTribPillEl = this.root.querySelector('#hud-trib-pill')!;
    this.inkValEl = this.root.querySelector('#hud-ink')!;
    this.livesValEl = this.root.querySelector('#hud-lives')!;
    this.waveValEl = this.root.querySelector('#hud-wave')!;
    this.nextWaveBtn = this.root.querySelector('#btn-next-wave')!;
    this.retireEndlessBtn = this.root.querySelector('#btn-retire-endless')!;
    this.compendiumHudBtn = this.root.querySelector('#btn-open-compendium-hud')!;
    this.speedBtn = this.root.querySelector('#btn-speed')!;
    this.pauseBtn = this.root.querySelector('#btn-pause')!;
    this.muteBtn = this.root.querySelector('#btn-mute')!;
    this.restartBtn = this.root.querySelector('#btn-restart')!;
    this.tacticalPauseBannerEl = this.root.querySelector('#tactical-pause-banner')!;
    this.bondBarEl = this.root.querySelector('#bond-bar')!;
    this.bottomTipEl = this.root.querySelector('#hud-bottom-tip')!;
    this.waveBannerEl = this.root.querySelector('#wave-banner')!;
    this.waveBannerTitleEl = this.root.querySelector('#wave-banner-title')!;
    this.waveBannerSubEl = this.root.querySelector('#wave-banner-sub')!;
    this.bossVignetteEl = this.root.querySelector('#boss-vignette')!;
    this.bossEntranceScrollEl = this.root.querySelector('#boss-entrance-scroll')!;
    this.bossEntranceNameEl = this.root.querySelector('#boss-entrance-name')!;
    this.bossEntranceSubEl = this.root.querySelector('#boss-entrance-sub')!;
    this.tutorialBubbleEl = this.root.querySelector('#tutorial-bubble')!;
    this.tutorialStepBadgeEl = this.root.querySelector('#tutorial-step-badge')!;
    this.tutorialTextEl = this.root.querySelector('#tutorial-text')!;
    this.tutorialSkipBtn = this.root.querySelector('#btn-tutorial-skip')!;
    this.settingsModalEl = this.root.querySelector('#settings-modal')!;
    this.settingsBgmRangeEl = this.root.querySelector('#settings-bgm-range')!;
    this.settingsBgmValEl = this.root.querySelector('#settings-bgm-val')!;
    this.settingsSfxRangeEl = this.root.querySelector('#settings-sfx-range')!;
    this.settingsSfxValEl = this.root.querySelector('#settings-sfx-val')!;
    this.settingsUnlockBtn = this.root.querySelector('#btn-unlock-all-settings')!;
    this.settingsResetBtn = this.root.querySelector('#btn-reset-save')!;
    this.settingsResetConfirmRowEl = this.root.querySelector('#settings-reset-confirm-row')!;
    this.towerInfoPanelEl = this.root.querySelector('#tower-info-panel')!;
    this.spawnPreviewTooltipEl = this.root.querySelector('#spawn-preview-tooltip')!;
    this.bossHpBarEl = this.root.querySelector('#boss-hp-bar')!;
    this.bossSealEl = this.root.querySelector('#boss-seal')!;
    this.bossNameEl = this.root.querySelector('#boss-name')!;
    this.bossTitleEl = this.root.querySelector('#boss-title')!;
    this.bossStatusEl = this.root.querySelector('#boss-status-pill')!;
    this.bossHpFillEl = this.root.querySelector('#boss-hp-fill')!;
    this.bossHpNumsEl = this.root.querySelector('#boss-hp-nums')!;
    this.beastDebutCardEl = this.root.querySelector('#beast-debut-card')!;
    this.beastDebutTextEl = this.root.querySelector('#beast-debut-text')!;
    this.compendiumToastEl = this.root.querySelector('#compendium-toast')!;
    this.compendiumToastTitleEl = this.root.querySelector('#compendium-toast-title')!;
    this.compendiumToastSubEl = this.root.querySelector('#compendium-toast-sub')!;

    this.skillBarEl = this.root.querySelector('#skill-bar')!;
    this.heroHudCardEl = this.root.querySelector('#hero-hud-card')!;
    this.heroPortraitBtn = this.root.querySelector('#btn-hero-move')!;
    this.heroPortraitImg = this.root.querySelector('#hero-portrait-img')!;
    this.heroLvBadgeEl = this.root.querySelector('#hero-lv-badge')!;
    this.heroRespawnEl = this.root.querySelector('#hero-respawn-overlay')!;
    this.heroNameEl = this.root.querySelector('#hero-hud-name')!;
    this.heroMoveTagEl = this.root.querySelector('#hero-hud-move-tag')!;
    this.heroHpFillEl = this.root.querySelector('#hero-hp-fill')!;
    this.heroXpFillEl = this.root.querySelector('#hero-xp-fill')!;
    this.heroHpTextEl = this.root.querySelector('#hero-hp-text')!;
    this.heroSkillIconEl = this.root.querySelector('#hero-skill-icon')!;
    this.heroSkillTextEl = this.root.querySelector('#hero-skill-text')!;
    this.heroStatsTextEl = this.root.querySelector('#hero-stats-text')!;
    this.heroPortraitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onToggleHeroMove();
    });

    for (const sk of SKILL_ORDER) {
      this.skillBtns[sk] = this.root.querySelector(`#btn-skill-${sk}`)!;
      this.skillCdRings[sk] = this.root.querySelector(`#skill-ring-${sk}`)!;
      this.skillCdTexts[sk] = this.root.querySelector(`#skill-cd-${sk}`)!;
      this.skillBtns[sk].addEventListener('click', (e) => {
        e.stopPropagation();
        this.cb.onToggleSkill(sk);
      });
    }

    this.titleOverlayEl = this.root.querySelector('#title-overlay')!;
    this.titleLevelGridEl = this.root.querySelector('#title-level-grid')!;
    this.titleEndlessBestEl = this.root.querySelector('#title-endless-best')!;
    this.titleTribGridEl = this.root.querySelector('#title-trib-grid')!;
    this.titleTribMultEl = this.root.querySelector('#title-trib-mult')!;
    this.titleHeroPickerEl = this.root.querySelector('#title-hero-picker')!;
    this.titleTalentBtnEl = this.root.querySelector('#btn-open-talent-title')!;
    this.titleCompendiumBtnEl = this.root.querySelector('#btn-open-compendium-title')!;
    this.titleCompendiumMetaEl = this.root.querySelector('#title-compendium-meta')!;
    this.levelModalEl = this.root.querySelector('#level-modal')!;
    this.modalLevelGridEl = this.root.querySelector('#modal-level-grid')!;
    this.modalEndlessBestEl = this.root.querySelector('#modal-endless-best')!;
    this.modalTribGridEl = this.root.querySelector('#modal-trib-grid')!;
    this.modalTribMultEl = this.root.querySelector('#modal-trib-mult')!;
    this.modalHeroPickerEl = this.root.querySelector('#modal-hero-picker')!;
    this.modalTalentBtnEl = this.root.querySelector('#btn-open-talent-modal')!;
    this.modalCompendiumBtnEl = this.root.querySelector('#btn-open-compendium-modal')!;
    this.modalCompendiumMetaEl = this.root.querySelector('#modal-compendium-meta')!;
    this.talentModalEl = this.root.querySelector('#talent-modal')!;
    this.talentWenxinEl = this.root.querySelector('#talent-wenxin-val')!;
    this.talentCoinsEl = this.root.querySelector('#talent-coins-val')!;
    this.talentTreeListEl = this.root.querySelector('#talent-tree-list')!;
    this.talentHoverDetailEl = this.root.querySelector('#talent-hover-detail')!;
    this.satchelListEl = this.root.querySelector('#satchel-list')!;
    this.resetTalentsBtn = this.root.querySelector('#btn-reset-talents')!;
    this.compendiumModalEl = this.root.querySelector('#compendium-modal')!;
    this.compendiumProgressTextEl = this.root.querySelector('#compendium-progress-text')!;
    this.compendiumProgressFillEl = this.root.querySelector('#compendium-progress-fill')!;
    this.compendiumTabsEl = this.root.querySelector('#compendium-tabs')!;
    this.compendiumGridEl = this.root.querySelector('#compendium-grid')!;
    this.scrollModalEl = this.root.querySelector('#scroll-modal')!;
    this.scrollModalSubEl = this.root.querySelector('#scroll-modal-sub')!;
    this.scrollModalGridEl = this.root.querySelector('#scroll-modal-grid')!;
    this.resultOverlayEl = this.root.querySelector('#result-overlay')!;
    this.resultTitleEl = this.root.querySelector('#result-title')!;
    this.resultStampEl = this.root.querySelector('#result-stamp')!;
    this.resultSubtitleEl = this.root.querySelector('#result-subtitle')!;
    this.resultStarsEl = this.root.querySelector('#result-stars')!;
    this.resultChapterBonusEl = this.root.querySelector('#result-chapter-bonus')!;
    this.resultRewardsEl = this.root.querySelector('#result-rewards')!;
    this.resultStatsEl = this.root.querySelector('#result-stats')!;
    this.resultMvpBoardEl = this.root.querySelector('#result-mvp-board')!;
    this.resultTalentBtn = this.root.querySelector('#btn-result-talent')!;
    this.nextLevelBtn = this.root.querySelector('#btn-next-level')!;

    try {
      this.tutorialDone = window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === '1';
    } catch {
      this.tutorialDone = false;
    }

    const startBtn = this.root.querySelector('#btn-start-game') as HTMLButtonElement;
    const playAgainBtn = this.root.querySelector('#btn-play-again') as HTMLButtonElement;
    const closeLevelModalBtn = this.root.querySelector('#btn-close-level-modal') as HTMLButtonElement;
    const closeTalentModalBtn = this.root.querySelector('#btn-close-talent-modal') as HTMLButtonElement;
    const closeCompendiumBtn = this.root.querySelector('#btn-close-compendium-modal') as HTMLButtonElement;
    const closeSettingsBtn = this.root.querySelector('#btn-close-settings-modal') as HTMLButtonElement;
    const openSettingsTitleBtn = this.root.querySelector('#btn-open-settings-title') as HTMLButtonElement;
    const openSettingsModalBtn = this.root.querySelector('#btn-open-settings-modal') as HTMLButtonElement;
    const resetCancelBtn = this.root.querySelector('#btn-reset-save-cancel') as HTMLButtonElement;
    const resetConfirmBtn = this.root.querySelector('#btn-reset-save-confirm') as HTMLButtonElement;
    const resultLevelsBtn = this.root.querySelector('#btn-result-levels') as HTMLButtonElement;
    const startEndlessTitleBtn = this.root.querySelector('#btn-start-endless-title') as HTMLButtonElement;
    const startEndlessModalBtn = this.root.querySelector('#btn-start-endless-modal') as HTMLButtonElement;

    const openSettingsModal = () => {
      this.settingsResetConfirmRowEl.classList.add('hidden');
      this.settingsModalEl.classList.remove('hidden');
    };
    openSettingsTitleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openSettingsModal();
    });
    openSettingsModalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openSettingsModal();
    });
    closeSettingsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.settingsModalEl.classList.add('hidden');
      this.settingsResetConfirmRowEl.classList.add('hidden');
    });
    this.settingsModalEl.addEventListener('click', (e) => {
      if (e.target === this.settingsModalEl) {
        this.settingsModalEl.classList.add('hidden');
        this.settingsResetConfirmRowEl.classList.add('hidden');
      }
    });
    this.settingsBgmRangeEl.addEventListener('input', () => {
      const pct = Number(this.settingsBgmRangeEl.value);
      this.settingsBgmValEl.textContent = `${pct}%`;
      this.cb.onSetBgmVolume(pct / 100);
    });
    this.settingsSfxRangeEl.addEventListener('input', () => {
      const pct = Number(this.settingsSfxRangeEl.value);
      this.settingsSfxValEl.textContent = `${pct}%`;
      this.cb.onSetSfxVolume(pct / 100);
    });
    this.settingsUnlockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onToggleUnlockAll();
    });
    this.settingsResetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.settingsResetConfirmRowEl.classList.remove('hidden');
    });
    resetCancelBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.settingsResetConfirmRowEl.classList.add('hidden');
    });
    resetConfirmBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.settingsResetConfirmRowEl.classList.add('hidden');
      this.settingsModalEl.classList.add('hidden');
      this.tutorialDone = false;
      this.tutorialStep = 1;
      this.tutorialHeroStartPos = null;
      this.cb.onResetSaveData();
    });
    this.tutorialSkipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.completeTutorial();
    });

    const openTalentModal = () => {
      if (this.latestSnap) {
        this.renderTalentModal(this.latestSnap.meta, this.latestSnap.unlockAll);
      }
      this.talentModalEl.classList.remove('hidden');
    };

    const openCompendiumModal = () => {
      if (this.latestSnap) {
        this.renderCompendiumModal(this.latestSnap.meta);
      }
      this.compendiumModalEl.classList.remove('hidden');
    };

    this.titleTalentBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      openTalentModal();
    });
    this.modalTalentBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      openTalentModal();
    });
    this.resultTalentBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openTalentModal();
    });

    this.titleCompendiumBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      openCompendiumModal();
    });
    this.modalCompendiumBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      openCompendiumModal();
    });
    this.compendiumHudBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openCompendiumModal();
    });

    closeCompendiumBtn.addEventListener('click', () => {
      this.compendiumModalEl.classList.add('hidden');
    });
    this.compendiumModalEl.addEventListener('click', (e) => {
      if (e.target === this.compendiumModalEl) {
        this.compendiumModalEl.classList.add('hidden');
      }
    });

    this.compendiumTabsEl.querySelectorAll<HTMLButtonElement>('.compendium-tab').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tab = btn.dataset.tab as CompendiumTab | undefined;
        if (!tab || tab === this.compendiumTab) return;
        this.compendiumTab = tab;
        if (this.latestSnap) {
          this.renderCompendiumModal(this.latestSnap.meta);
        }
      });
    });

    startEndlessTitleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onStartEndless();
    });
    startEndlessModalBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.levelModalEl.classList.add('hidden');
      this.cb.onStartEndless();
    });
    this.retireEndlessBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onRetireEndless();
    });

    closeTalentModalBtn.addEventListener('click', () => {
      this.talentModalEl.classList.add('hidden');
    });
    this.talentModalEl.addEventListener('click', (e) => {
      if (e.target === this.talentModalEl) {
        this.talentModalEl.classList.add('hidden');
      }
    });

    this.resetTalentsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onResetTalents();
    });

    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onStartGame(this.selectedTitleLevelId);
    });

    this.titleOverlayEl.addEventListener('click', (e) => {
      if (
        e.target === this.titleOverlayEl &&
        this.talentModalEl.classList.contains('hidden') &&
        this.compendiumModalEl.classList.contains('hidden')
      ) {
        this.cb.onStartGame(this.selectedTitleLevelId);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.compendiumModalEl.classList.contains('hidden')) {
          this.compendiumModalEl.classList.add('hidden');
          return;
        }
        if (!this.talentModalEl.classList.contains('hidden')) {
          this.talentModalEl.classList.add('hidden');
          return;
        }
      }
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        !this.titleOverlayEl.classList.contains('hidden') &&
        this.talentModalEl.classList.contains('hidden') &&
        this.compendiumModalEl.classList.contains('hidden')
      ) {
        e.preventDefault();
        this.cb.onStartGame(this.selectedTitleLevelId);
      }
    });

    this.levelBtn.addEventListener('click', () => {
      if (this.latestSnap) {
        const curLvl = this.latestSnap.levels.find((l) => l.id === this.latestSnap?.levelId);
        if (curLvl) {
          this.selectedModalChapterId = curLvl.chapterId;
          this.renderLevelCards(this.modalLevelGridEl, this.latestSnap.levels, this.latestSnap.levelId, 'modal');
        }
      }
      this.levelModalEl.classList.remove('hidden');
    });

    closeLevelModalBtn.addEventListener('click', () => {
      this.levelModalEl.classList.add('hidden');
    });
    this.levelModalEl.addEventListener('click', (e) => {
      if (e.target === this.levelModalEl) {
        this.levelModalEl.classList.add('hidden');
      }
    });

    resultLevelsBtn.addEventListener('click', () => {
      if (this.latestSnap) {
        const curLvl = this.latestSnap.levels.find((l) => l.id === this.latestSnap?.levelId);
        if (curLvl) {
          this.selectedModalChapterId = curLvl.chapterId;
          this.renderLevelCards(this.modalLevelGridEl, this.latestSnap.levels, this.latestSnap.levelId, 'modal');
        }
      }
      this.levelModalEl.classList.remove('hidden');
    });

    this.nextLevelBtn.addEventListener('click', () => {
      const nextId = (this.latestSnap?.levelId ?? 1) + 1;
      this.cb.onSelectLevel(nextId);
    });

    playAgainBtn.addEventListener('click', () => this.cb.onRestart());
    this.nextWaveBtn.addEventListener('click', () => this.cb.onStartNextWave());
    this.speedBtn.addEventListener('click', () => this.cb.onToggleSpeed());
    this.pauseBtn.addEventListener('click', () => this.cb.onTogglePause());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
    this.restartBtn.addEventListener('click', () => this.cb.onRestart());
  }

  private renderLevelCards(container: HTMLElement, levels: LevelSummary[], activeId: number, mode: 'title' | 'modal'): void {
    const selectedChapterId = mode === 'title' ? this.selectedTitleChapterId : this.selectedModalChapterId;
    const activeChapter = CHAPTERS.find((c) => c.id === selectedChapterId) ?? CHAPTERS[0];

    const chapterTabsHtml = CHAPTERS.map((ch) => {
      const chLevels = levels.filter((l) => l.chapterId === ch.id);
      const earnedStars = chLevels.reduce((acc, l) => acc + l.stars, 0);
      const anyUnlocked = chLevels.some((l) => l.unlocked);
      const bossCleared = chLevels.some((l) => l.isBossStage && l.cleared);
      const isActive = ch.id === activeChapter.id;
      const cls = [
        'chapter-tab',
        isActive ? 'active' : '',
        !anyUnlocked ? 'chapter-locked' : '',
        bossCleared ? 'chapter-cleared' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `
        <button type="button" class="${cls}" data-chapter-id="${ch.id}" aria-selected="${isActive ? 'true' : 'false'}">
          <span class="chapter-tab-title">《${ch.title}》</span>
          <span class="chapter-tab-meta">
            <span class="chapter-tab-stars">${earnedStars}/9 星</span>
            ${bossCleared ? renderMenuIconHtml('cleared', 'chapter-tab-seal', '已通关') : !anyUnlocked ? renderMenuIconHtml('lock', 'chapter-tab-lock', '未解锁') : ''}
          </span>
        </button>
      `;
    }).join('');

    const stageLevels = levels
      .filter((l) => l.chapterId === activeChapter.id)
      .sort((a, b) => a.stageIndex - b.stageIndex);
    const activeChapterStars = stageLevels.reduce((acc, l) => acc + l.stars, 0);

    const nodesHtml = stageLevels
      .map((lvl) => {
        const isSelected = lvl.id === activeId;
        const cls = [
          'stage-node-card',
          isSelected ? 'selected' : '',
          lvl.isBossStage ? 'boss-stage' : '',
          !lvl.unlocked ? 'locked' : '',
          lvl.cleared ? 'cleared' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const bossRibbon = lvl.isBossStage
          ? `<div class="stage-boss-badge" aria-label="Boss镇卷"><span>Boss镇卷</span> · ${lvl.bossName}</div>`
          : `<div class="stage-elite-tag">${lvl.unlocked ? (lvl.cleared ? '已破阵' : '待破阵') : '需通关前关'}</div>`;

        return `
          <button
            type="button"
            class="${cls}"
            data-level-id="${lvl.id}"
            ${lvl.unlocked ? '' : 'disabled'}
            aria-label="${lvl.code} ${lvl.name}"
          >
            <div class="stage-node-head">
              <span class="stage-code-pill ${lvl.isBossStage ? 'boss' : ''}">${lvl.code}</span>
              <span class="level-stars" aria-label="${lvl.stars}星">${this.renderStarSealsHtml(lvl.stars, 'sm')}</span>
            </div>
            <div class="stage-node-title">${lvl.name}</div>
            <div class="stage-node-meta">${lvl.routeDesc}</div>
            ${bossRibbon}
          </button>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="chapter-tabs" role="tablist" aria-label="六大卷轴章节">
        ${chapterTabsHtml}
      </div>
      <div class="chapter-stage-map">
        <div class="chapter-stage-head">
          <div class="chapter-stage-title-wrap">
            <span class="chapter-stage-name">《${activeChapter.title}》</span>
            <span class="chapter-stage-sub">${activeChapter.subtitle}</span>
          </div>
          <div class="chapter-stage-badges">
            ${activeChapter.unlockHint ? `<span class="chapter-unlock-pill">${activeChapter.unlockHint}</span>` : ''}
            <span class="chapter-stars-pill">${activeChapterStars}/9 星印</span>
          </div>
        </div>
        <div class="stage-trail-canvas">
          <svg class="stage-trail-svg" viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M 150 62 C 265 24, 335 98, 450 60 C 565 22, 635 96, 750 58"
              fill="none"
              stroke="rgba(58, 52, 44, 0.42)"
              stroke-width="3.2"
              stroke-linecap="round"
              stroke-dasharray="9 8"
            />
            <circle cx="150" cy="62" r="5" fill="#1E1D1B" opacity="0.45" />
            <circle cx="450" cy="60" r="5" fill="#1E1D1B" opacity="0.45" />
            <circle cx="750" cy="58" r="6" fill="#C83C2B" opacity="0.72" />
          </svg>
          <div class="stage-nodes-row">
            ${nodesHtml}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll<HTMLButtonElement>('.chapter-tab').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const chId = Number(btn.dataset.chapterId);
        if (!Number.isFinite(chId)) return;
        if (mode === 'title') {
          this.selectedTitleChapterId = chId;
          const chStages = levels.filter((l) => l.chapterId === chId && l.unlocked);
          if (chStages.length > 0 && !chStages.some((l) => l.id === this.selectedTitleLevelId)) {
            const nextPlayable = chStages.find((l) => !l.cleared) ?? chStages[chStages.length - 1];
            this.selectedTitleLevelId = nextPlayable.id;
          }
          if (this.latestSnap) {
            this.renderLevelCards(this.titleLevelGridEl, this.latestSnap.levels, this.selectedTitleLevelId, 'title');
          }
        } else {
          this.selectedModalChapterId = chId;
          if (this.latestSnap) {
            this.renderLevelCards(this.modalLevelGridEl, this.latestSnap.levels, this.latestSnap.levelId, 'modal');
          }
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('.stage-node-card').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (btn.disabled) return;
        const id = Number(btn.dataset.levelId);
        if (!Number.isFinite(id)) return;
        if (mode === 'title') {
          this.selectedTitleLevelId = id;
          if (this.latestSnap) {
            this.renderLevelCards(this.titleLevelGridEl, this.latestSnap.levels, id, 'title');
          }
        } else {
          this.levelModalEl.classList.add('hidden');
          this.cb.onSelectLevel(id);
        }
      });
    });
  }

  private renderTalentHoverDetail(nodeId: TalentNodeId | null, meta: MetaProgressSnapshot): void {
    if (!nodeId) {
      this.talentHoverDetailEl.innerHTML =
        '<div>悬停或点击任意天赋节点查看详尽效果 · 每系累计投入 <strong>3 / 6 / 9</strong> 点解锁对应层数，支持跨系自由加点</div>';
      return;
    }
    const cfg = TALENT_NODE_CONFIGS[nodeId];
    const treeCfg = TALENT_TREE_CONFIGS[cfg.tree];
    const rank = meta.talents[nodeId] ?? 0;
    const treePts = meta.treePoints[cfg.tree] ?? 0;
    const tierUnlocked = treePts >= cfg.requiredTreePoints;
    const reqText =
      cfg.requiredTreePoints > 0
        ? tierUnlocked
          ? `已满足【${treeCfg.name}】${cfg.requiredTreePoints}点需求`
          : `需在【${treeCfg.name}】累计投入 ${cfg.requiredTreePoints} 点（当前 ${treePts} 点）`
        : '基础层 · 可直接研习';
    const curText = rank > 0 ? cfg.rankEffects[rank - 1] : '尚未点亮';
    const nextText = rank < cfg.maxRank ? cfg.rankEffects[rank] : '已达最高重';
    this.talentHoverDetailEl.innerHTML = `
      <div class="wow-detail-head">
        <strong>【${cfg.name}】</strong>
        <span class="wow-detail-rank">${rank}/${cfg.maxRank}</span>
        <span class="wow-detail-req ${tierUnlocked ? 'ok' : 'locked'}">${reqText}</span>
      </div>
      <div class="wow-detail-body">
        <span>当前：${curText}</span>
        ${rank < cfg.maxRank ? `<span class="wow-detail-next">下一级：${nextText}</span>` : ''}
      </div>
    `;
  }

  private renderTalentModal(meta: MetaProgressSnapshot, unlockAll: boolean): void {
    this.talentWenxinEl.textContent =
      meta.testBonusPoints > 0
        ? `${meta.availableWenxinPoints} (含测试+${meta.testBonusPoints})`
        : `${meta.availableWenxinPoints}`;
    this.talentCoinsEl.textContent = `${meta.ancientCoins}`;
    this.resetTalentsBtn.disabled = meta.spentWenxinPoints <= 0;

    // Build mock save object for canUpgradeTalentNode check
    const pseudoSave = {
      version: 8,
      levelStars: meta.levelStars,
      clearedLevels: [],
      firstClearedChapters: meta.firstClearedChapters ?? [],
      ancientCoins: meta.ancientCoins,
      talents: meta.talents,
      satchel: meta.satchel,
      unlockedHeroes: meta.unlockedHeroes,
      selectedHero: meta.selectedHero,
      endlessBestWave: meta.endlessBestWave,
      activeTribulations: meta.activeTribulations,
      encounteredBeasts: meta.encounteredBeasts,
      unlockedDeities: meta.unlockedDeities,
      compendiumRewardedPoints: meta.compendiumWenxinPoints,
    };

    this.talentTreeListEl.innerHTML = TALENT_TREE_ORDER.map((treeId: TalentTreeId) => {
      const tCfg = TALENT_TREE_CONFIGS[treeId];
      const treePts = meta.treePoints[treeId] ?? 0;
      const t2Lit = treePts >= 3;
      const t3Lit = treePts >= 6;
      const t4Lit = treePts >= 9;

      const nodesByTier: Record<number, TalentNodeId[]> = { 1: [], 2: [], 3: [], 4: [] };
      for (const nid of tCfg.nodes) {
        nodesByTier[TALENT_NODE_CONFIGS[nid].tier].push(nid);
      }

      const renderNode = (nid: TalentNodeId) => {
        const nCfg = TALENT_NODE_CONFIGS[nid];
        const rank = meta.talents[nid] ?? 0;
        const isMax = rank >= nCfg.maxRank;
        const isLit = rank > 0;
        const tierLocked = treePts < nCfg.requiredTreePoints;
        const canUp = canUpgradeTalentNode(pseudoSave, nid, unlockAll);
        const stateCls = isMax
          ? 'state-maxed'
          : canUp
          ? 'state-upgradable'
          : tierLocked || !isLit
          ? 'state-locked'
          : 'lit';
        const cls = [
          'wow-node',
          nCfg.isKeystone ? 'keystone' : '',
          isLit ? 'lit' : '',
          isMax ? 'maxed' : '',
          tierLocked ? 'tier-locked' : '',
          canUp ? 'upgradable' : '',
          stateCls,
        ]
          .filter(Boolean)
          .join(' ');
        return `
          <button type="button" class="${cls}" data-node-id="${nid}" title="${nCfg.name}：${nCfg.rankEffects[Math.min(rank, nCfg.maxRank - 1)]}">
            <span class="wow-node-icon-wrap" style="--tree-accent:${tCfg.accentHex};">
              ${renderAtlasIconHtml(TALENT_NODE_ICON_MAP[nid], 'wow-node-icon')}
              <span class="wow-node-rank">${rank}/${nCfg.maxRank}</span>
            </span>
            <span class="wow-node-name">${nCfg.name}</span>
          </button>
        `;
      };

      return `
        <section class="wow-tree-col" style="--tree-accent:${tCfg.accentHex};">
          <div class="wow-tree-head">
            <span class="wow-tree-badge">${renderAtlasIconHtml(TALENT_TREE_ICON_MAP[treeId], 'wow-tree-icon')}</span>
            <div class="wow-tree-titles">
              <div class="wow-tree-name">${tCfg.name} · ${tCfg.subtitle}</div>
              <div class="wow-tree-pts">已投入 <strong>${treePts}</strong> 点</div>
            </div>
          </div>

          <div class="wow-tree-body">
            <!-- SVG Calligraphic Ink Connector Lines -->
            <svg class="wow-tree-lines" viewBox="0 0 220 288" preserveAspectRatio="none" aria-hidden="true">
              <path d="M 60 36 L 60 106" class="ink-line ${t2Lit ? 'lit' : ''}" />
              <path d="M 160 36 L 160 106" class="ink-line ${t2Lit ? 'lit' : ''}" />
              <path d="M 60 106 L 60 176" class="ink-line ${t3Lit ? 'lit' : ''}" />
              <path d="M 160 106 L 160 176" class="ink-line ${t3Lit ? 'lit' : ''}" />
              <path d="M 60 176 Q 60 218 110 242" class="ink-line ${t4Lit ? 'lit' : ''}" />
              <path d="M 160 176 Q 160 218 110 242" class="ink-line ${t4Lit ? 'lit' : ''}" />
            </svg>

            <div class="wow-tier-row">
              ${nodesByTier[1].map(renderNode).join('')}
            </div>
            <div class="wow-tier-divider ${t2Lit ? 'unlocked' : ''}"><span>二层 · 需3点</span></div>
            <div class="wow-tier-row">
              ${nodesByTier[2].map(renderNode).join('')}
            </div>
            <div class="wow-tier-divider ${t3Lit ? 'unlocked' : ''}"><span>三层 · 需6点</span></div>
            <div class="wow-tier-row">
              ${nodesByTier[3].map(renderNode).join('')}
            </div>
            <div class="wow-tier-divider ${t4Lit ? 'unlocked' : ''}"><span>终极基石 · 需9点</span></div>
            <div class="wow-tier-row keystone-row">
              ${nodesByTier[4].map(renderNode).join('')}
            </div>
          </div>
        </section>
      `;
    }).join('');

    this.talentTreeListEl.querySelectorAll<HTMLButtonElement>('.wow-node').forEach((btn) => {
      const nid = btn.dataset.nodeId as TalentNodeId | undefined;
      if (!nid) return;
      btn.addEventListener('mouseenter', () => {
        this.hoveredTalentId = nid;
        this.renderTalentHoverDetail(nid, meta);
      });
      btn.addEventListener('focus', () => {
        this.hoveredTalentId = nid;
        this.renderTalentHoverDetail(nid, meta);
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.hoveredTalentId = nid;
        this.renderTalentHoverDetail(nid, meta);
        this.cb.onUpgradeTalent(nid);
      });
    });

    this.renderTalentHoverDetail(this.hoveredTalentId, meta);

    // Compact integrated 文房行囊 strip (古墨币)
    this.satchelListEl.innerHTML = SATCHEL_ORDER.map((sid) => {
      const cfg = SATCHEL_CONFIGS[sid];
      const lv = meta.satchel[sid] ?? 0;
      const isMax = lv >= cfg.maxLevel;
      const nextCost = isMax ? 0 : cfg.costs[lv];
      const canAfford = !isMax && meta.ancientCoins >= nextCost;
      return `
        <button type="button" class="wow-satchel-pill ${isMax ? 'maxed' : ''}" data-satchel-id="${sid}" ${
        canAfford ? '' : 'disabled'
      } title="${cfg.desc}（${cfg.perLevelLabel}）">
          <span class="satchel-mini-badge">${renderAtlasIconHtml(SATCHEL_ICON_MAP[sid], 'satchel-atlas-icon')}</span>
          <span class="satchel-mini-info">
            <strong>${cfg.name} ${lv}/${cfg.maxLevel}</strong>
            <span>${isMax ? '已满级' : `${nextCost}古墨币 · ${cfg.formatTotal(lv)}`}</span>
          </span>
        </button>
      `;
    }).join('');

    this.satchelListEl.querySelectorAll<HTMLButtonElement>('.wow-satchel-pill').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sid = btn.dataset.satchelId as SatchelId | undefined;
        if (sid) this.cb.onUpgradeSatchel(sid);
      });
    });
  }

  private renderBondBar(bonds: DeityBondSnapshot[]): void {
    const activeCount = bonds.filter((b) => b.active).length;
    const sealsHtml = bonds
      .map((b) => {
        const cls = b.active ? 'active' : b.presentCount > 0 ? 'partial' : '';
        const membersHtml = b.members
          .map(
            (m) =>
              `<span class="bond-member-chip ${m.present ? 'present' : ''}">${m.present ? '✓ ' : ''}${m.name}</span>`
          )
          .join('');
        const statusText = b.active ? '已共鸣' : `${b.presentCount}/${b.requiredCount}`;
        return `
          <div class="bond-seal-wrap" data-bond-id="${b.id}">
            <div class="bond-seal ${cls}" aria-label="${b.name} ${statusText}">
              ${renderAtlasIconHtml(DEITY_BOND_ICON_MAP[b.id], 'bond-atlas-icon')}
              <span class="bond-seal-count">${b.presentCount}/${b.requiredCount}</span>
            </div>
            <div class="bond-tooltip" role="tooltip">
              <div class="bond-tip-head">
                <span>【${b.name}】</span>
                <span class="bond-tip-status ${b.active ? 'active' : ''}">${statusText}</span>
              </div>
              <div class="bond-tip-members">${membersHtml}</div>
              <div class="bond-tip-effect">${b.fullEffect}</div>
            </div>
          </div>
        `;
      })
      .join('');
    this.bondBarEl.innerHTML = `<span class="bond-bar-label">仙阵 ${activeCount}/5</span>${sealsHtml}`;
  }

  private renderHeroPicker(container: HTMLElement, meta: MetaProgressSnapshot, unlockAll: boolean): void {
    const unlockedSet = new Set(meta.unlockedHeroes);
    container.innerHTML = HERO_ORDER.map((heroId) => {
      const cfg = HERO_CONFIGS[heroId];
      const unlocked = unlockAll || unlockedSet.has(heroId);
      const selected = meta.selectedHero === heroId;
      const canAfford = meta.ancientCoins >= cfg.unlockCost;
      const portraitUrl = getHeroPortraitDataUrl(heroId);
      const badgeHtml = selected
        ? '<span class="hero-pick-badge active">已出战</span>'
        : unlocked
        ? `<span class="hero-pick-badge">${cfg.roleTag}</span>`
        : `<span class="hero-pick-badge cost">${cfg.unlockCost}古墨币</span>`;
      const cardCls = `hero-pick-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
      const disabledAttr = !unlocked && !canAfford ? 'disabled' : '';
      return `
        <button type="button" class="${cardCls}" data-hero-id="${heroId}" data-unlocked="${unlocked ? '1' : '0'}" ${disabledAttr} title="${cfg.name} · ${cfg.skillName}：${cfg.skillDesc}">
          <img class="hero-pick-avatar" src="${portraitUrl}" alt="${cfg.name}" />
          <div class="hero-pick-info">
            <div class="hero-pick-top">
              <span class="hero-pick-name">${cfg.name}</span>
              ${badgeHtml}
            </div>
            <div class="hero-pick-skill-row">
              ${renderAtlasIconHtml(HERO_SKILL_ICON_MAP[heroId], 'hero-pick-skill-icon')}
              <span>${cfg.skillName}</span>
            </div>
            <div class="hero-pick-desc">${cfg.shortBio}</div>
          </div>
        </button>
      `;
    }).join('');

    container.querySelectorAll<HTMLButtonElement>('.hero-pick-card').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hid = btn.dataset.heroId as HeroId | undefined;
        if (!hid) return;
        if (btn.dataset.unlocked === '1') {
          this.cb.onSelectHero(hid);
        } else {
          this.cb.onUnlockHero(hid);
        }
      });
    });
  }

  private renderHeroHud(hero: HeroStateSnapshot, screen: HudSnapshot['screen']): void {
    if (this.lastHeroPortraitId !== hero.id) {
      this.lastHeroPortraitId = hero.id;
      this.heroPortraitImg.src = getHeroPortraitDataUrl(hero.id);
      const iconIdx = HERO_SKILL_ICON_MAP[hero.id];
      const col = iconIdx % 6;
      const row = Math.floor(iconIdx / 6);
      this.heroSkillIconEl.style.backgroundPosition = `${((col / 5) * 100).toFixed(4)}% ${((row / 3) * 100).toFixed(4)}%`;
    }
    this.heroHudCardEl.classList.toggle('move-mode', hero.moveMode);
    this.heroPortraitBtn.classList.toggle('dead', !hero.alive);
    this.heroPortraitBtn.disabled = (screen !== 'playing' && screen !== 'paused') || !hero.alive;
    this.heroLvBadgeEl.textContent = `Lv.${hero.level}`;
    this.heroNameEl.textContent = hero.name;
    this.heroMoveTagEl.textContent = !hero.alive
      ? '复活中'
      : hero.moveMode
      ? '请点墨道'
      : '点击移防';

    if (!hero.alive) {
      this.heroRespawnEl.textContent = `${Math.ceil(hero.respawnRemaining)}s`;
      this.heroRespawnEl.classList.remove('hidden');
    } else {
      this.heroRespawnEl.classList.add('hidden');
    }

    const hpPct = Math.max(0, Math.min(100, (hero.hp / Math.max(1, hero.maxHp)) * 100));
    const xpPct =
      hero.level >= hero.maxLevel
        ? 100
        : Math.max(0, Math.min(100, (hero.xp / Math.max(1, hero.xpToNext)) * 100));
    this.heroHpFillEl.style.width = `${hpPct.toFixed(1)}%`;
    this.heroXpFillEl.style.width = `${xpPct.toFixed(1)}%`;
    this.heroHpTextEl.textContent = hero.alive ? `${hero.hp}/${hero.maxHp}` : `复活 ${Math.ceil(hero.respawnRemaining)}s`;
    this.heroSkillTextEl.textContent =
      hero.skillCooldownRemaining > 0.5
        ? `${hero.skillName} ${Math.ceil(hero.skillCooldownRemaining)}s`
        : `${hero.skillName}·就绪`;
    this.heroStatsTextEl.textContent = `输出 ${hero.totalDamage.toLocaleString()} · 击杀 ${hero.killCount}`;
  }

  private renderScrollModal(offer: ScrollOfferSnapshot | null): void {
    if (!offer) {
      this.scrollModalEl.classList.add('hidden');
      this.lastScrollOfferKey = '';
      return;
    }
    const key = `${offer.waveCleared}:${offer.choices.map((c) => c.id).join(',')}`;
    if (key !== this.lastScrollOfferKey) {
      this.lastScrollOfferKey = key;
      this.scrollModalSubEl.textContent = `第 ${offer.waveCleared} 波功成 · 择一水墨古画词条，本局永久生效`;
      this.scrollModalGridEl.innerHTML = offer.choices
        .map(
          (c) => `
            <button type="button" class="encounter-card" data-scroll-id="${c.id}" style="--card-accent:${c.accentHex};">
              <div class="encounter-seal">${renderAtlasIconHtml(SCROLL_ICON_MAP[c.id], 'encounter-atlas-icon')}</div>
              <div class="encounter-tag">${c.tag}</div>
              <div class="encounter-title">${c.name}</div>
              <div class="encounter-desc">${c.desc}</div>
              <div class="encounter-cta">铭刻此卷</div>
            </button>
          `
        )
        .join('');
      this.scrollModalGridEl.querySelectorAll<HTMLButtonElement>('.encounter-card').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const sid = btn.dataset.scrollId as ScrollId | undefined;
          if (sid) this.cb.onChooseScroll(sid);
        });
      });
    }
    this.scrollModalEl.classList.remove('hidden');
  }

  private renderTribulationPicker(
    gridEl: HTMLElement,
    multEl: HTMLElement,
    active: TribulationId[]
  ): void {
    const activeSet = new Set(active);
    const mult = getTribulationCoinMultiplier(active);
    multEl.textContent = `古墨币 ×${mult.toFixed(1)}`;
    multEl.classList.toggle('boosted', active.length > 0);

    gridEl.innerHTML = TRIBULATION_ORDER.map((tid) => {
      const cfg = TRIBULATION_CONFIGS[tid];
      const on = activeSet.has(tid);
      return `
        <button type="button" class="trib-chip ${on ? 'active' : ''}" data-trib-id="${tid}" aria-pressed="${on ? 'true' : 'false'}" title="${cfg.desc}（通关古墨币 +${cfg.coinBonusPct}%）">
          <span class="trib-chip-check" aria-hidden="true">
            ${renderAtlasIconHtml(TRIBULATION_ICON_MAP[tid], 'trib-atlas-icon')}
            ${on ? '<span class="trib-check-pip">✓</span>' : ''}
          </span>
          <span class="trib-chip-text">
            <strong class="trib-chip-name">${cfg.name}</strong>
            <span class="trib-chip-tag">${cfg.shortTag}</span>
          </span>
        </button>
      `;
    }).join('');

    gridEl.querySelectorAll<HTMLButtonElement>('.trib-chip').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tid = btn.dataset.tribId as TribulationId | undefined;
        if (tid) this.cb.onToggleTribulation(tid);
      });
    });
  }

  private renderCompendiumModal(meta: MetaProgressSnapshot): void {
    const beastSet = new Set(meta.encounteredBeasts);
    const deitySet = new Set(meta.unlockedDeities);
    const unlockedBeasts = COMPENDIUM_BEAST_ENTRIES.filter((b) => beastSet.has(b.id)).length;
    const unlockedDeities = COMPENDIUM_DEITY_ENTRIES.filter((d) => deitySet.has(d.id)).length;
    const totalUnlocked = meta.compendiumUnlockedCount;
    const totalCount = meta.compendiumTotalCount;
    const pct = Math.min(100, Math.round((totalUnlocked / Math.max(1, totalCount)) * 100));

    if (totalUnlocked >= totalCount) {
      this.compendiumProgressTextEl.textContent = `全图鉴圆满 (${totalUnlocked}/${totalCount}) · 累计已获 +${meta.compendiumWenxinPoints} 永久文心点`;
    } else {
      this.compendiumProgressTextEl.textContent = `已点亮 ${totalUnlocked}/${totalCount} · 再解锁 ${meta.compendiumNextMilestoneRemaining} 个获 +1 文心点（已获 ${meta.compendiumWenxinPoints} 点）`;
    }
    this.compendiumProgressFillEl.style.width = `${pct}%`;

    const tabLabels: Record<CompendiumTab, string> = {
      all: `全部图鉴 (${totalUnlocked}/${totalCount})`,
      beasts: `山海异兽 (${unlockedBeasts}/${COMPENDIUM_BEAST_ENTRIES.length})`,
      deities: `封神化灵 (${unlockedDeities}/${COMPENDIUM_DEITY_ENTRIES.length})`,
    };
    this.compendiumTabsEl.querySelectorAll<HTMLButtonElement>('.compendium-tab').forEach((btn) => {
      const t = btn.dataset.tab as CompendiumTab | undefined;
      if (!t) return;
      btn.textContent = tabLabels[t];
      btn.classList.toggle('active', t === this.compendiumTab);
    });

    const cards: string[] = [];

    if (this.compendiumTab === 'all' || this.compendiumTab === 'beasts') {
      for (const b of COMPENDIUM_BEAST_ENTRIES) {
        const unlocked = beastSet.has(b.id);
        const typeLabel = b.category === 'boss' ? '山海首领' : '山海异兽';
        cards.push(`
          <article class="compendium-card ${unlocked ? 'unlocked' : 'locked'} ${b.category === 'boss' ? 'is-boss' : ''}">
            <div class="compendium-thumb-wrap" style="--entry-accent:${b.accentHex};">
              <img class="compendium-thumb" src="${b.imagePath}" alt="${unlocked ? b.name : '未收录异兽'}" loading="lazy" />
              ${unlocked ? `<span class="compendium-mini-seal">${b.sealChar}</span>` : '<span class="compendium-locked-seal">未录</span>'}
            </div>
            <div class="compendium-card-body">
              <div class="compendium-card-head">
                <strong class="compendium-entry-name">${unlocked ? b.name : '？？？'}</strong>
                <span class="compendium-entry-badge ${b.category === 'boss' ? 'boss' : ''}">${unlocked ? b.subtitle : typeLabel}</span>
              </div>
              ${
                unlocked
                  ? `
                    <div class="compendium-entry-lore"><strong>【典故】</strong>${b.lore}</div>
                    <div class="compendium-entry-mech"><strong>【机制】</strong>${b.mechanic}</div>
                  `
                  : `
                    <div class="compendium-entry-sealed">墨卷封印 · 在战局中遭遇此${typeLabel}后自动点亮图鉴。</div>
                  `
              }
            </div>
          </article>
        `);
      }
    }

    if (this.compendiumTab === 'all' || this.compendiumTab === 'deities') {
      for (const d of COMPENDIUM_DEITY_ENTRIES) {
        const unlocked = deitySet.has(d.id);
        const portraitUrl = getDeityPortraitDataUrl(d.id);
        cards.push(`
          <article class="compendium-card ${unlocked ? 'unlocked' : 'locked'} is-deity">
            <div class="compendium-thumb-wrap deity" style="--entry-accent:${d.accentHex};">
              <img class="compendium-thumb" src="${portraitUrl}" alt="${unlocked ? d.name : '未化灵神祇'}" />
              ${unlocked ? `<span class="compendium-mini-seal">${d.sealChar}</span>` : '<span class="compendium-locked-seal">未化</span>'}
            </div>
            <div class="compendium-card-body">
              <div class="compendium-card-head">
                <strong class="compendium-entry-name">${unlocked ? d.name : '？？？'}</strong>
                <span class="compendium-entry-badge deity">${unlocked ? `${d.title} · ${d.baseTowerName}` : d.baseTowerName}</span>
              </div>
              ${
                unlocked
                  ? `
                    <div class="compendium-entry-lore"><strong>【典故】</strong>${d.lore}</div>
                    <div class="compendium-entry-mech"><strong>【机制】</strong>${d.mechanic}</div>
                  `
                  : `
                    <div class="compendium-entry-sealed">神位未启 · 将「${d.baseTowerName.split(' · ')[0]}」升至四阶化灵后自动点亮。</div>
                  `
              }
            </div>
          </article>
        `);
      }
    }

    this.compendiumGridEl.innerHTML = cards.join('');
  }

  public update(snap: HudSnapshot): void {
    this.latestSnap = snap;
    const levelNameEl = this.root.querySelector('#hud-level-name');
    if (levelNameEl) levelNameEl.textContent = snap.levelName;

    // Active tribulation pill in top HUD
    if (snap.activeTribulations.length > 0) {
      const names = snap.activeTribulations.map((id) => TRIBULATION_CONFIGS[id].name).join('、');
      const mult = getTribulationCoinMultiplier(snap.activeTribulations);
      this.hudTribPillEl.textContent = `天劫×${snap.activeTribulations.length}`;
      this.hudTribPillEl.title = `已启用天劫：${names}（古墨币 ×${mult.toFixed(1)}）`;
      this.hudTribPillEl.classList.remove('hidden');
    } else {
      this.hudTribPillEl.classList.add('hidden');
    }

    this.inkValEl.textContent = `${snap.ink}`;
    this.livesValEl.textContent =
      snap.pavilionShield > 0
        ? `${snap.lives}/${snap.maxLives} (+${snap.pavilionShield}盾)`
        : `${snap.lives}/${snap.maxLives}`;
    this.waveValEl.textContent = snap.isEndless
      ? `第 ${snap.wave} 波 · 无尽`
      : `第 ${snap.wave}/${snap.maxWaves} 波`;

    // Show voluntary retire button only in Endless Mode during playing/paused
    const isPlayingOrPaused = snap.screen === 'playing' || snap.screen === 'paused';
    this.retireEndlessBtn.classList.toggle('hidden', !snap.isEndless || !isPlayingOrPaused);

    // Sync settings modal unlock-all toggle & volume sliders
    this.settingsUnlockBtn.textContent = snap.unlockAll ? '已开启' : '关闭';
    this.settingsUnlockBtn.classList.toggle('active', snap.unlockAll);
    const bgmPct = Math.round(snap.bgmVolume * 100);
    const sfxPct = Math.round(snap.sfxVolume * 100);
    if (document.activeElement !== this.settingsBgmRangeEl) {
      this.settingsBgmRangeEl.value = String(bgmPct);
      this.settingsBgmValEl.textContent = `${bgmPct}%`;
    }
    if (document.activeElement !== this.settingsSfxRangeEl) {
      this.settingsSfxRangeEl.value = String(sfxPct);
      this.settingsSfxValEl.textContent = `${sfxPct}%`;
    }

    // Sync top-right Deity Bonds vermilion seal bar
    const bondsKey = snap.bonds.map((b) => `${b.id}:${b.presentCount}/${b.requiredCount}`).join('|');
    if (bondsKey !== this.lastBondsKey) {
      this.lastBondsKey = bondsKey;
      this.renderBondBar(snap.bonds);
    }

    // Sync meta resource pills on title & level select & talent modal & compendium
    const meta = snap.meta;
    const metaKey = JSON.stringify([
      meta.availableWenxinPoints,
      meta.spentWenxinPoints,
      meta.compendiumWenxinPoints,
      meta.chapterClearWenxinPoints,
      meta.ancientCoins,
      meta.talents,
      meta.satchel,
      meta.unlockedHeroes,
      meta.selectedHero,
      meta.endlessBestWave,
      meta.compendiumUnlockedCount,
      snap.unlockAll,
    ]);
    if (metaKey !== this.lastMetaKey) {
      this.lastMetaKey = metaKey;
      const metaHtml = `${renderMenuIconHtml('wenxin', 'menu-icon-xs')}<span>文心 ${meta.availableWenxinPoints}</span><span class="meta-dot">·</span>${renderMenuIconHtml('coins', 'menu-icon-xs')}<span>古墨 ${meta.ancientCoins}</span>`;
      const titleMetaEl = this.root.querySelector('#title-talent-meta');
      const modalMetaEl = this.root.querySelector('#modal-talent-meta');
      if (titleMetaEl) titleMetaEl.innerHTML = metaHtml;
      if (modalMetaEl) modalMetaEl.innerHTML = metaHtml;

      const compText = `已录 ${meta.compendiumUnlockedCount}/${meta.compendiumTotalCount}`;
      this.titleCompendiumMetaEl.textContent = compText;
      this.modalCompendiumMetaEl.textContent = compText;

      const endlessBestText =
        meta.endlessBestWave > 0 ? `历史最高：第 ${meta.endlessBestWave} 波` : '尚未入劫';
      this.titleEndlessBestEl.textContent = endlessBestText;
      this.modalEndlessBestEl.textContent = endlessBestText;

      const heroCoinsHtml = `${renderMenuIconHtml('coins', 'menu-icon-sm')}<span>古墨币 ${meta.ancientCoins}</span>`;
      const titleHeroCoins = this.root.querySelector('#title-hero-coins');
      const modalHeroCoins = this.root.querySelector('#modal-hero-coins');
      if (titleHeroCoins) titleHeroCoins.innerHTML = heroCoinsHtml;
      if (modalHeroCoins) modalHeroCoins.innerHTML = heroCoinsHtml;
      this.titleTalentBtnEl.classList.toggle('has-points', meta.availableWenxinPoints > 0);
      this.modalTalentBtnEl.classList.toggle('has-points', meta.availableWenxinPoints > 0);
      this.renderTalentModal(meta, snap.unlockAll);
      if (!this.compendiumModalEl.classList.contains('hidden')) {
        this.renderCompendiumModal(meta);
      }
    }

    // Sync Tribulation modifier pickers in Title & Level Select Modal
    const tribKey = meta.activeTribulations.join(',');
    if (tribKey !== this.lastTribKey) {
      this.lastTribKey = tribKey;
      this.renderTribulationPicker(this.titleTribGridEl, this.titleTribMultEl, meta.activeTribulations);
      this.renderTribulationPicker(this.modalTribGridEl, this.modalTribMultEl, meta.activeTribulations);
    }

    // Sync Hero Pickers in Title & Level Select Modal
    const heroPickerKey = `${meta.selectedHero}:${meta.unlockedHeroes.join(',')}:${meta.ancientCoins}:${snap.unlockAll}`;
    if (heroPickerKey !== this.lastHeroPickerKey) {
      this.lastHeroPickerKey = heroPickerKey;
      this.renderHeroPicker(this.titleHeroPickerEl, meta, snap.unlockAll);
      this.renderHeroPicker(this.modalHeroPickerEl, meta, snap.unlockAll);
    }

    // Ensure selectedTitleLevelId stays valid & unlocked
    const selTitleLvl = snap.levels.find((l) => l.id === this.selectedTitleLevelId);
    if (!selTitleLvl || !selTitleLvl.unlocked) {
      const fallbackUnlocked = snap.levels.find((l) => l.unlocked) ?? snap.levels[0];
      if (fallbackUnlocked) {
        this.selectedTitleLevelId = fallbackUnlocked.id;
      }
    }

    // Sync level cards when stars/clear/unlock/chapter changes
    const levelsKey = `${snap.levelId}:${this.selectedTitleLevelId}:${this.selectedTitleChapterId}:${this.selectedModalChapterId}:${snap.unlockAll}:${snap.levels
      .map((l) => `${l.id}s${l.stars}${l.cleared ? 'c' : ''}${l.unlocked ? 'u' : ''}`)
      .join(',')}`;
    if (levelsKey !== this.lastLevelsKey) {
      this.lastLevelsKey = levelsKey;
      this.renderLevelCards(this.titleLevelGridEl, snap.levels, this.selectedTitleLevelId, 'title');
      this.renderLevelCards(this.modalLevelGridEl, snap.levels, snap.levelId, 'modal');
    }

    // Next wave button state
    const hasMoreWaves = snap.isEndless || snap.wave < snap.maxWaves;
    if (snap.wave === 0 && !snap.waveActive) {
      this.nextWaveBtn.textContent = snap.isEndless ? '开启无尽第1波' : '开始第一波';
      this.nextWaveBtn.disabled = false;
    } else if (snap.canStartNextWave && hasMoreWaves) {
      const cdText = snap.nextWaveCountdown > 0.2 ? ` (${Math.ceil(snap.nextWaveCountdown)}s)` : '';
      const bonusText = snap.earlyCallBonus > 0 ? ` +${snap.earlyCallBonus}墨` : '';
      this.nextWaveBtn.textContent = `提前召第${snap.wave + 1}波${bonusText}${cdText}`;
      this.nextWaveBtn.disabled = false;
    } else if (snap.waveActive) {
      this.nextWaveBtn.textContent = `第 ${snap.wave} 波来袭中`;
      this.nextWaveBtn.disabled = true;
    } else if (hasMoreWaves) {
      this.nextWaveBtn.textContent = snap.isEndless
        ? `下一波 (第${snap.wave + 1}波)`
        : `下一波 (${snap.wave + 1}/${snap.maxWaves})`;
      this.nextWaveBtn.disabled = !snap.canStartNextWave;
    } else {
      this.nextWaveBtn.textContent = '终波已启';
      this.nextWaveBtn.disabled = true;
    }

    // Speed (1x/2x/3x), tactical pause, mute buttons
    this.speedBtn.textContent = `${snap.speedMultiplier}× 倍速`;
    this.speedBtn.classList.toggle('active', snap.speedMultiplier > 1);
    this.pauseBtn.textContent = snap.screen === 'paused' ? '继续' : '暂停';
    this.pauseBtn.classList.toggle('active', snap.screen === 'paused');
    this.tacticalPauseBannerEl.classList.toggle('hidden', snap.screen !== 'paused');
    this.muteBtn.textContent = snap.muted ? '静音' : '♫ 音';
    this.muteBtn.classList.toggle('active', snap.muted);

    // First-time 1-1 non-blocking 3-step tutorial bubble
    this.updateTutorialBubble(snap);

    // Active skills + Hero HUD (bottom-left)
    this.skillBarEl.classList.toggle('hidden', !isPlayingOrPaused);
    if (isPlayingOrPaused) {
      this.renderHeroHud(snap.hero, snap.screen);
    }

    // Roguelike Encounter Scroll Modal (奇遇画卷三选一)
    this.renderScrollModal(snap.pendingScrollOffer);

    for (const sk of SKILL_ORDER) {
      const st = snap.skills[sk];
      const btn = this.skillBtns[sk];
      const ring = this.skillCdRings[sk];
      const cdText = this.skillCdTexts[sk];

      btn.classList.toggle('sealed-by-tribulation', snap.skillsSealed);
      if (snap.skillsSealed) {
        btn.classList.remove('targeting', 'on-cooldown');
        btn.disabled = true;
        btn.title = '天劫【禁绝墨术】生效 · 全局主动墨术已封印';
        ring.style.strokeDashoffset = `${CIRCUMFERENCE.toFixed(2)}`;
        cdText.textContent = '封印';
        cdText.classList.remove('hidden');
        continue;
      }

      btn.title = SKILL_CONFIGS[sk].tooltip;
      btn.classList.toggle('targeting', st.active);
      btn.classList.toggle('on-cooldown', !st.ready);
      btn.disabled = snap.screen !== 'playing' || !st.ready;

      if (!st.ready) {
        const progress = Math.min(1, Math.max(0, st.cooldownRemaining / st.maxCooldown));
        const offset = CIRCUMFERENCE * (1 - progress);
        ring.style.strokeDashoffset = `${offset.toFixed(2)}`;
        cdText.textContent = `${Math.ceil(st.cooldownRemaining)}s`;
        cdText.classList.remove('hidden');
      } else {
        ring.style.strokeDashoffset = `${CIRCUMFERENCE.toFixed(2)}`;
        cdText.classList.add('hidden');
      }
    }

    // Dynamic tip message when targeting a skill, moving hero, setting rally, or when 万灵护法 is active
    const hasSelectedTower = Boolean(snap.selectedTower && isPlayingOrPaused);
    const summonCount = 2 + (snap.meta.talents.arcane_extra_unit ?? 0);
    if (snap.rallySettingActive) {
      this.bottomTipEl.textContent = '【调遣集结】点击射程内任意地面墨道插下朱砂令旗，召唤兵将前往拦敌 · 右键取消';
      this.bottomTipEl.classList.remove('hidden');
    } else if (snap.hero.moveMode) {
      this.bottomTipEl.textContent = `【调遣主将 · ${snap.hero.name}】点击任意地面墨道移防拦敌 · 右键取消`;
      this.bottomTipEl.classList.remove('hidden');
    } else if (snap.activeSkill === 'summon') {
      this.bottomTipEl.textContent = `【点墨成兵】点击任意地面墨道召唤${summonCount}名水墨剑客 · 右键取消`;
      this.bottomTipEl.classList.remove('hidden');
    } else if (snap.activeSkill === 'thunder') {
      this.bottomTipEl.textContent = '【泼墨天降】点击目标区域降下朱砂天雷 · 右键取消';
      this.bottomTipEl.classList.remove('hidden');
    } else if (snap.wanlingActive && isPlayingOrPaused && !hasSelectedTower) {
      this.bottomTipEl.textContent = `【万灵护法已激活】场上 ${snap.activeDeityCount} 位神祇共鸣 · 全图减速25% + 召唤物阵亡自爆`;
      this.bottomTipEl.classList.remove('hidden');
    } else {
      this.bottomTipEl.textContent = snap.isEndless
        ? '无尽墨劫 · 每5波降临强化首领，可随时点「结卷退守」结算'
        : '点击空墨圈建造七大水墨塔 · 三阶后化灵降临中国神话神祇！';
      this.bottomTipEl.classList.toggle('hidden', !isPlayingOrPaused || snap.towersCount >= 2 || hasSelectedTower);
    }

    // Top Boss Ink HP Bar
    const showBoss = Boolean(snap.activeBoss && isPlayingOrPaused);
    this.bossHpBarEl.classList.toggle('hidden', !showBoss);
    this.beastDebutCardEl.classList.toggle('with-boss', showBoss);
    if (showBoss && snap.activeBoss) {
      const b = snap.activeBoss;
      this.bossSealEl.textContent =
        b.enemyType === 'boss_yinglong' ? '主宰' : b.enemyType === 'boss_zhulong' ? '神龙' : '首领';
      this.bossNameEl.textContent = b.name;
      this.bossTitleEl.textContent = b.title;
      this.bossStatusEl.textContent = b.statusTag ?? '免疫秒杀';
      const pct = Math.max(0, Math.min(100, (b.hp / Math.max(1, b.maxHp)) * 100));
      this.bossHpFillEl.style.width = `${pct.toFixed(1)}%`;
      this.bossHpNumsEl.textContent = `${Math.max(0, Math.ceil(b.hp))}/${b.maxHp}`;
      this.bossHpBarEl.classList.toggle('enraged', Boolean(b.enraged));
      this.bossHpBarEl.classList.toggle('night', Boolean(b.nightActive || snap.isNightPhase));
    }

    if (!isPlayingOrPaused && this.debutShowing) {
      this.clearBeastDebuts();
    }

    // Selected Tower Info Panel (bottom-right)
    if (hasSelectedTower && snap.selectedTower) {
      this.towerInfoPanelEl.classList.remove('hidden');
      const t = snap.selectedTower;
      const panelKey = JSON.stringify([
        t.id,
        t.level,
        t.branchId,
        t.damage,
        t.range,
        Math.round(t.cooldown * 100),
        t.hasteBonusPct,
        Math.ceil(t.sealedRemaining * 2),
        t.targetPriority,
        t.canSetRally,
        t.hasRallyPoint,
        t.rallySettingActive,
        t.totalDamage,
        t.killCount,
        t.isHighGround,
        t.isDragonVein,
        snap.ink,
        t.skills?.map((s) => `${s.level}:${s.canAfford}`),
        t.branchOptions?.map((b) => `${b.branchId}:${b.canAfford}`),
      ]);
      if (panelKey !== this.lastTowerPanelKey) {
        this.lastTowerPanelKey = panelKey;
        this.renderTowerInfoPanel(t);
      }
    } else {
      this.towerInfoPanelEl.classList.add('hidden');
      this.lastTowerPanelKey = '';
    }

    // Screen overlays
    this.topEl.classList.toggle('hidden', snap.screen === 'title');
    this.titleOverlayEl.classList.toggle('hidden', snap.screen !== 'title');
    if (snap.screen === 'playing' && this.lastScreen !== 'playing') {
      this.talentModalEl.classList.add('hidden');
      this.levelModalEl.classList.add('hidden');
      this.compendiumModalEl.classList.add('hidden');
    }

    if (snap.screen === 'victory' || snap.screen === 'gameover') {
      if (this.lastScreen !== snap.screen) {
        const isWin = snap.screen === 'victory';
        const rw = snap.lastVictoryReward;
        const isEndlessResult = Boolean(snap.isEndless && rw?.isEndless);

        if (isEndlessResult && rw) {
          const cleared = rw.wavesCleared ?? 0;
          const bestWave = Math.max(cleared, meta.endlessBestWave);
          const tribSuffix =
            (rw.tribulationCount ?? 0) > 0
              ? `（天劫 ×${(rw.tribulationMult ?? 1).toFixed(1)}）`
              : '';
          this.resultTitleEl.textContent = '无尽墨劫 · 结卷';
          this.resultStampEl.innerHTML = rw.isNewRecord ? '新<br/>纪' : '墨<br/>劫';
          this.resultSubtitleEl.textContent = rw.isNewRecord
            ? `破纪录！抵御 ${cleared} 波浊墨狂潮，古墨币已入囊中`
            : `本局抵御 ${cleared} 波浊墨狂潮 · 历史最高第 ${bestWave} 波`;
          this.nextLevelBtn.classList.add('hidden');
          this.resultStarsEl.classList.add('hidden');
          this.resultChapterBonusEl.classList.add('hidden');

          this.resultRewardsEl.innerHTML = `
            <div class="reward-chip wenxin">
              <span class="reward-chip-label">历史最高波次</span>
              <strong class="reward-chip-val">第 ${bestWave} 波${rw.isNewRecord ? ' · 新纪录!' : ''}</strong>
            </div>
            <div class="reward-chip coins">
              <span class="reward-chip-label">无尽赏赐${tribSuffix}</span>
              <strong class="reward-chip-val">+${rw.coinsEarned} 古墨币</strong>
            </div>
          `;
          this.resultRewardsEl.classList.remove('hidden');

          this.resultStatsEl.innerHTML = `
            <div class="panel-stat-item">
              <span class="panel-stat-label">本局清波</span>
              <span class="panel-stat-value">第 ${cleared} 波</span>
            </div>
            <div class="panel-stat-item">
              <span class="panel-stat-label">降伏异兽</span>
              <span class="panel-stat-value">${snap.defeatedCount}</span>
            </div>
            <div class="panel-stat-item">
              <span class="panel-stat-label">历史最高</span>
              <span class="panel-stat-value">第 ${bestWave} 波</span>
            </div>
          `;
        } else {
          const nextLvl = snap.levels.find((l) => l.id === snap.levelId + 1);
          const hasNext = isWin && Boolean(nextLvl);
          const curLvl = snap.levels.find((l) => l.id === snap.levelId);
          this.resultTitleEl.textContent = isWin ? '文心永存' : '墨染文心';
          this.resultStampEl.innerHTML = isWin ? '大<br/>胜' : '惜<br/>败';
          this.resultSubtitleEl.textContent = isWin
            ? hasNext && nextLvl
              ? `《${snap.levelName}》告捷，可前往天道墨典加点或续战下一小关（${nextLvl.code} ${nextLvl.name}）！`
              : `《${snap.levelName}》告捷，六大卷轴十八关尽归清明！`
            : `《${snap.levelName}》文心亭失守，可研习天道墨典后再战`;
          this.nextLevelBtn.classList.toggle('hidden', !hasNext);
          if (hasNext && nextLvl) {
            const isNextChapter = curLvl && nextLvl.chapterId > curLvl.chapterId;
            this.nextLevelBtn.textContent = isNextChapter
              ? `下一小关 (${nextLvl.code} 新卷)`
              : `下一小关 (${nextLvl.code})`;
          }

          if (isWin && rw) {
            this.resultStarsEl.innerHTML = `
              <div class="result-stars-row">${this.renderStarSealsHtml(rw.starsEarned, 'lg')}</div>
              <div class="result-stars-caption">朱砂星印 · 文心余韵 ${rw.hpRatioPct}%</div>
            `;
            this.resultStarsEl.classList.remove('hidden');

            if (rw.chapterFirstClear) {
              const chTitle = rw.chapterName ? `《${rw.chapterName}》` : '本大卷';
              this.resultChapterBonusEl.innerHTML = `
                <div class="chapter-bonus-seal">首通</div>
                <div class="chapter-bonus-body">
                  <div class="chapter-bonus-title">大卷首通赏赐 · 斩破${chTitle}镇卷Boss！</div>
                  <div class="chapter-bonus-val">额外赏赐 <strong>+${rw.chapterFirstClearWenxin ?? 1} 文心点</strong> 与 <strong>+${rw.chapterFirstClearCoins ?? 0} 古墨币</strong></div>
                </div>
              `;
              this.resultChapterBonusEl.classList.remove('hidden');
            } else {
              this.resultChapterBonusEl.classList.add('hidden');
            }

            const wenxinText =
              rw.newWenxinPoints > 0 ? `+${rw.newWenxinPoints} 文心点` : '本关已得此星';
            const tribSuffix =
              (rw.tribulationCount ?? 0) > 0
                ? ` (天劫×${(rw.tribulationMult ?? 1).toFixed(1)})`
                : '';
            this.resultRewardsEl.innerHTML = `
              <div class="reward-chip wenxin">
                <span class="reward-chip-label">星印文心点</span>
                <strong class="reward-chip-val">${wenxinText}</strong>
              </div>
              <div class="reward-chip coins">
                <span class="reward-chip-label">通关赏赐${tribSuffix}</span>
                <strong class="reward-chip-val">+${rw.coinsEarned} 古墨币</strong>
              </div>
            `;
            this.resultRewardsEl.classList.remove('hidden');
          } else {
            this.resultStarsEl.classList.add('hidden');
            this.resultChapterBonusEl.classList.add('hidden');
            this.resultRewardsEl.classList.add('hidden');
          }

          this.resultStatsEl.innerHTML = `
            <div class="panel-stat-item">
              <span class="panel-stat-label">抵御波次</span>
              <span class="panel-stat-value">${snap.wave}/${snap.maxWaves}</span>
            </div>
            <div class="panel-stat-item">
              <span class="panel-stat-label">降伏异兽</span>
              <span class="panel-stat-value">${snap.defeatedCount}</span>
            </div>
            <div class="panel-stat-item">
              <span class="panel-stat-label">文心余韵</span>
              <span class="panel-stat-value">${snap.lives}/${snap.maxLives}</span>
            </div>
          `;
        }
      }
      this.renderMvpBoard(snap.mvpBoard, snap.screen === 'victory' || snap.isEndless);
      this.resultOverlayEl.classList.remove('hidden');
    } else {
      this.resultOverlayEl.classList.add('hidden');
    }

    this.lastScreen = snap.screen;
  }

  private renderMvpBoard(entries: MatchContributionSnapshot[], show: boolean): void {
    if (!show || !entries || entries.length === 0) {
      this.resultMvpBoardEl.classList.add('hidden');
      this.resultMvpBoardEl.innerHTML = '';
      return;
    }
    const mvp = entries[0];
    const barsHtml = entries
      .map((item, idx) => {
        return `
          <div class="mvp-bar-row ${item.isMvp ? 'is-mvp' : ''}">
            <div class="mvp-bar-head">
              <span class="mvp-bar-name">${idx + 1}. ${item.name}<em>${item.subtitle}</em></span>
              <span class="mvp-bar-num">${item.damage.toLocaleString()} 伤 · ${item.kills} 杀 · <strong>${item.sharePct}%</strong></span>
            </div>
            <div class="mvp-bar-track">
              <div class="mvp-bar-fill" style="width:${Math.max(4, Math.min(100, item.sharePct))}%; background:${item.accentHex};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    this.resultMvpBoardEl.innerHTML = `
      <div class="mvp-board-title">
        <span>本局功勋榜</span>
        <span class="mvp-board-sub">输出占比前四</span>
      </div>
      <div class="mvp-board-body">
        <div class="mvp-hero-card">
          <div class="mvp-crown-seal">MVP</div>
          <img class="mvp-portrait" src="${mvp.portraitUrl}" alt="${mvp.name}" />
          <div class="mvp-hero-name">${mvp.name}</div>
          <div class="mvp-hero-sub">${mvp.subtitle}</div>
          <div class="mvp-hero-stat">${mvp.damage.toLocaleString()} 输出 · ${mvp.kills} 击杀</div>
        </div>
        <div class="mvp-bars-col">${barsHtml}</div>
      </div>
    `;
    this.resultMvpBoardEl.classList.remove('hidden');
  }

  private completeTutorial(): void {
    this.tutorialDone = true;
    this.tutorialBubbleEl.classList.add('hidden');
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  }

  private updateTutorialBubble(snap: HudSnapshot): void {
    if (this.tutorialDone || snap.levelId !== 1 || snap.isEndless || snap.screen !== 'playing') {
      this.tutorialBubbleEl.classList.add('hidden');
      return;
    }

    if (this.tutorialStep === 1 && snap.towersCount >= 1) {
      this.tutorialStep = 2;
    }
    if (this.tutorialStep === 2 && (snap.wave >= 1 || snap.waveActive)) {
      this.tutorialStep = 3;
      this.tutorialHeroStartPos = { x: snap.hero.x, y: snap.hero.y };
    }
    if (this.tutorialStep === 3) {
      if (!this.tutorialHeroStartPos) {
        this.tutorialHeroStartPos = { x: snap.hero.x, y: snap.hero.y };
      } else {
        const movedDist = Math.hypot(
          snap.hero.x - this.tutorialHeroStartPos.x,
          snap.hero.y - this.tutorialHeroStartPos.y
        );
        if (movedDist > 26) {
          this.completeTutorial();
          return;
        }
      }
    }

    this.tutorialBubbleEl.classList.remove('hidden');
    this.tutorialStepBadgeEl.textContent = `墨道初引 ${this.tutorialStep}/3`;
    if (this.tutorialStep === 1) {
      this.tutorialTextEl.textContent = '① 点击地图上的墨圈点位，建造你的第一座水墨防御塔';
      this.tutorialSkipBtn.textContent = '跳过引导';
    } else if (this.tutorialStep === 2) {
      this.tutorialTextEl.textContent = '② 点击出怪口红色兽印（或顶部开波按钮），提前开波可赚取额外墨韵';
      this.tutorialSkipBtn.textContent = '跳过引导';
    } else {
      this.tutorialTextEl.textContent = '③ 点击左下角主将头像或地图主将，再点击地面墨道即可移防拦敌';
      this.tutorialSkipBtn.textContent = '知道了';
    }
  }

  public showBossEntrance(bossName: string, bossTitle: string): void {
    this.bossEntranceNameEl.textContent = `【${bossName} · 破卷而出】`;
    this.bossEntranceSubEl.textContent = bossTitle || '镇卷首领';
    this.bossVignetteEl.classList.remove('show');
    this.bossEntranceScrollEl.classList.remove('show');
    void this.bossEntranceScrollEl.offsetWidth;
    this.bossVignetteEl.classList.add('show');
    this.bossEntranceScrollEl.classList.add('show');

    if (this.bossEntranceTimer !== null) {
      window.clearTimeout(this.bossEntranceTimer);
    }
    window.setTimeout(() => {
      this.bossVignetteEl.classList.remove('show');
    }, 1050);
    this.bossEntranceTimer = window.setTimeout(() => {
      this.bossEntranceScrollEl.classList.remove('show');
      this.bossEntranceTimer = null;
    }, 1850);
  }

  private renderTowerInfoPanel(t: SelectedTowerSnapshot): void {
    const atkSpeedStr = `${(1 / Math.max(0.05, t.cooldown)).toFixed(1)}/秒`;
    const hasteTag = t.hasteBonusPct > 0 ? ` (+${t.hasteBonusPct}%)` : '';
    const tier4Class = t.level >= 4 ? 'tier4' : '';

    let extraSection = '';
    if (t.branchOptions && t.branchOptions.length > 0) {
      const itemsHtml = t.branchOptions
        .map((b) => {
          const metaClass = b.canAfford ? '' : 'unaffordable';
          return `
            <button type="button" class="tip-branch-item" data-branch-id="${b.branchId}" ${b.canAfford ? '' : 'disabled'}>
              <div class="tip-item-top">
                <span class="tip-item-name">神祇${b.slot} · ${b.name}（${b.deityTitle}）</span>
                <span class="tip-item-meta ${metaClass}">${b.cost} 墨韵</span>
              </div>
              <div class="tip-item-desc">${b.shortDesc}（伤${b.damage} / 程${b.range}）</div>
            </button>
          `;
        })
        .join('');
      extraSection = `
        <div class="tip-section-title">
          <span>器物化灵 · 神祇降临</span>
          <span>择一飞升</span>
        </div>
        <div class="tip-branch-list">${itemsHtml}</div>
      `;
    } else if (t.skills && t.skills.length > 0) {
      const rankLabels = ['未习得', '一重', '二重满'];
      const itemsHtml = t.skills
        .map((sk) => {
          const isMax = sk.level >= sk.maxLevel;
          const metaText = isMax ? '已满重' : `${sk.nextCost} 墨韵`;
          const metaClass = isMax ? 'maxed' : sk.canAfford ? '' : 'unaffordable';
          const effectLine = sk.level > 0 ? sk.currentEffect : sk.desc;
          const nextHint = !isMax && sk.level > 0 && sk.nextEffect ? ` → 下重：${sk.nextEffect}` : '';
          return `
            <button type="button" class="tip-skill-item" data-skill-idx="${sk.index}" ${
              isMax || !sk.canAfford ? 'disabled' : ''
            }>
              <div class="tip-item-top">
                <span class="tip-skill-head-left">
                  ${renderAtlasIconHtml(getDeitySkillIcon(sk.id), 'tip-skill-icon')}
                  <span class="tip-item-name">【${sk.name}】${rankLabels[sk.level] ?? `${sk.level}/${sk.maxLevel}`}</span>
                </span>
                <span class="tip-item-meta ${metaClass}">${metaText}</span>
              </div>
              <div class="tip-item-desc">${effectLine}${nextHint}</div>
            </button>
          `;
        })
        .join('');
      extraSection = `
        <div class="tip-section-title">
          <span>神祇专属仙技</span>
          <span>点击可研习</span>
        </div>
        <div class="tip-skill-list">${itemsHtml}</div>
      `;
    } else if (t.nextLinearPreview) {
      extraSection = `
        <div class="tip-desc">${t.description}</div>
        <div class="tip-trait-row">
          <span>下一阶预览</span>
          <strong>${t.nextLinearPreview}</strong>
        </div>
      `;
    }

    const sealedHtml =
      t.sealedRemaining > 0.05
        ? `<div class="tip-sealed-alert">黑煞封印中 · 无法攻击（剩余 ${t.sealedRemaining.toFixed(1)}秒）</div>`
        : '';

    const terrainBadges: string[] = [];
    if (t.isHighGround) terrainBadges.push('<span class="tip-terrain-badge highland">高地 +20% 射程</span>');
    if (t.isDragonVein) terrainBadges.push('<span class="tip-terrain-badge dragon-vein">龙脉墨眼 · 每波+25墨韵</span>');
    const terrainHtml = terrainBadges.length > 0 ? `<div class="tip-terrain-row">${terrainBadges.join('')}</div>` : '';

    const prioLabel = TARGET_PRIORITY_LABELS[t.targetPriority] ?? '最前';
    const rallyBtnHtml = t.canSetRally
      ? `<button type="button" class="tip-tactical-btn ${t.rallySettingActive ? 'active' : ''}" id="btn-tower-rally">
           ${t.rallySettingActive ? '取消集结' : t.hasRallyPoint ? '重设集结旗' : '调遣集结'}
         </button>`
      : '';

    this.towerInfoPanelEl.innerHTML = `
      <div class="tip-head">
        <div class="tip-title-group">
          <span class="tip-name">${t.displayName}</span>
          <span class="tip-tier-badge ${tier4Class}">${t.tierLabel}</span>
        </div>
        <button type="button" class="tip-close-btn" id="btn-close-tower-info" aria-label="关闭塔信息">×</button>
      </div>
      ${sealedHtml}
      ${terrainHtml}
      <div class="tip-stats-grid">
        <div class="tip-stat-box">
          <span class="tip-stat-k">伤害</span>
          <span class="tip-stat-v">${t.damage}</span>
        </div>
        <div class="tip-stat-box">
          <span class="tip-stat-k">射程</span>
          <span class="tip-stat-v">${t.range}</span>
        </div>
        <div class="tip-stat-box">
          <span class="tip-stat-k">攻速</span>
          <span class="tip-stat-v ${t.hasteBonusPct > 0 ? 'hasted' : ''}">${atkSpeedStr}${hasteTag}</span>
        </div>
      </div>
      <div class="tip-combat-ledger">
        <span>累计输出 <strong>${t.totalDamage.toLocaleString()}</strong></span>
        <span>击杀数 <strong>${t.killCount}</strong></span>
      </div>
      <div class="tip-tactical-row">
        <button type="button" class="tip-tactical-btn" id="btn-tower-priority" title="循环切换优先攻击目标策略">
          目标：<strong>${prioLabel}</strong>
        </button>
        ${rallyBtnHtml}
      </div>
      <div class="tip-trait-row">
        <span>${t.traitLabel}</span>
        <strong>${t.traitValue}</strong>
      </div>
      ${extraSection}
    `;

    const closeBtn = this.towerInfoPanelEl.querySelector('#btn-close-tower-info');
    closeBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onCloseTowerInfo();
    });

    const prioBtn = this.towerInfoPanelEl.querySelector('#btn-tower-priority');
    prioBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onCycleTowerPriority(t.spotId);
    });

    const rallyBtn = this.towerInfoPanelEl.querySelector('#btn-tower-rally');
    rallyBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cb.onToggleTowerRally(t.spotId);
    });

    this.towerInfoPanelEl.querySelectorAll<HTMLButtonElement>('.tip-branch-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const branchId = btn.dataset.branchId as TowerBranchId | undefined;
        if (branchId) this.cb.onEvolveTower(t.spotId, branchId);
      });
    });

    this.towerInfoPanelEl.querySelectorAll<HTMLButtonElement>('.tip-skill-item').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.skillIdx) as 0 | 1;
        if (idx === 0 || idx === 1) this.cb.onUpgradeTowerSkill(t.spotId, idx);
      });
    });
  }

  public setSpawnPreviewTooltip(data: SpawnPreviewTooltipData | null): void {
    if (!data) {
      this.spawnPreviewTooltipEl.classList.add('hidden');
      return;
    }

    const rowsHtml = data.enemies
      .map((item) => {
        const cls = item.isBoss ? 'boss' : item.isElite ? 'elite' : item.isFlying ? 'flying' : '';
        return `
          <div class="spt-item-wrap ${cls}">
            <div class="spt-row ${cls}">
              <span class="spt-enemy-name">
                <span>${item.name}</span>
                <span class="spt-tag">${item.tag}</span>
              </span>
              <span class="spt-count">×${item.count}</span>
            </div>
            <div class="spt-weakness">${item.weaknessTip}</div>
          </div>
        `;
      })
      .join('');

    const bonusHtml =
      data.earlyBonusInk > 0
        ? `<span class="spt-bonus">提前召怪 +${data.earlyBonusInk} 墨韵</span>`
        : `<span class="spt-bonus">点击即刻开战</span>`;

    const waveTitleStr = data.isEndless
      ? `朱砂兽印 · 无尽第 ${data.waveNumber} 波`
      : `朱砂兽印 · 第 ${data.waveNumber}/${data.maxWaves} 波`;

    this.spawnPreviewTooltipEl.innerHTML = `
      <div class="spt-header">
        <span class="spt-title">${waveTitleStr}</span>
        <span class="spt-route">${data.pathName}</span>
      </div>
      <div class="spt-wave-name">${data.waveTitle}</div>
      <div class="spt-list">${rowsHtml}</div>
      <div class="spt-footer">
        <span>点击兽印提前开波</span>
        ${bonusHtml}
      </div>
    `;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.min(vw - 266, Math.max(12, data.screenX + 34));
    const top = Math.min(vh - 140, Math.max(120, data.screenY));
    this.spawnPreviewTooltipEl.style.left = `${Math.round(left)}px`;
    this.spawnPreviewTooltipEl.style.top = `${Math.round(top)}px`;
    this.spawnPreviewTooltipEl.classList.remove('hidden');
  }

  public showWaveBanner(title: string, subtitle: string): void {
    this.waveBannerTitleEl.textContent = title;
    this.waveBannerSubEl.textContent = subtitle;
    this.waveBannerEl.classList.add('show');
    if (this.bannerTimer !== null) {
      window.clearTimeout(this.bannerTimer);
    }
    this.bannerTimer = window.setTimeout(() => {
      this.waveBannerEl.classList.remove('show');
      this.bannerTimer = null;
    }, 2600);
  }

  public showBeastDebut(text: string): void {
    if (!text) return;
    if (this.debutShowing) {
      if (!this.debutQueue.includes(text)) {
        this.debutQueue.push(text);
      }
      return;
    }
    this.displayNextBeastDebut(text);
  }

  private displayNextBeastDebut(text: string): void {
    this.debutShowing = true;
    this.beastDebutTextEl.textContent = text;
    this.beastDebutCardEl.classList.add('show');

    if (this.debutTimer !== null) {
      window.clearTimeout(this.debutTimer);
    }
    this.debutTimer = window.setTimeout(() => {
      this.beastDebutCardEl.classList.remove('show');
      this.debutTimer = window.setTimeout(() => {
        this.debutShowing = false;
        this.debutTimer = null;
        const next = this.debutQueue.shift();
        if (next) {
          this.displayNextBeastDebut(next);
        }
      }, 320);
    }, 2000);
  }

  private clearBeastDebuts(): void {
    this.debutQueue = [];
    this.debutShowing = false;
    if (this.debutTimer !== null) {
      window.clearTimeout(this.debutTimer);
      this.debutTimer = null;
    }
    this.beastDebutCardEl.classList.remove('show');
  }

  public showCompendiumToast(ev: CompendiumToastEvent): void {
    if (this.toastShowing) {
      this.toastQueue.push(ev);
      return;
    }
    this.displayNextCompendiumToast(ev);
  }

  private displayNextCompendiumToast(ev: CompendiumToastEvent): void {
    this.toastShowing = true;
    this.compendiumToastTitleEl.textContent = ev.title;
    this.compendiumToastSubEl.textContent = ev.subtitle;
    this.compendiumToastEl.classList.toggle('milestone', Boolean(ev.isMilestone));
    this.compendiumToastEl.classList.add('show');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    const holdMs = ev.isMilestone ? 3200 : 2100;
    this.toastTimer = window.setTimeout(() => {
      this.compendiumToastEl.classList.remove('show');
      this.toastTimer = window.setTimeout(() => {
        this.toastShowing = false;
        this.toastTimer = null;
        const next = this.toastQueue.shift();
        if (next) {
          this.displayNextCompendiumToast(next);
        }
      }, 300);
    }, holdMs);
  }
}
