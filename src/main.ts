import Phaser from 'phaser';
import { InkAudio } from './audio';
import { GameScene } from './scenes/GameScene';
import { InkHudUI } from './ui';
import type { SkillType, TowerType } from './types';

function bootstrap(): void {
  const container = document.getElementById('game-container');
  const uiRoot = document.getElementById('ui-root');
  if (!container || !uiRoot) return;

  const audio = new InkAudio();
  void audio.preload();

  const firstGestureUnlock = () => {
    audio.unlockAndStartBgm();
    window.removeEventListener('pointerdown', firstGestureUnlock);
    window.removeEventListener('keydown', firstGestureUnlock);
  };
  window.addEventListener('pointerdown', firstGestureUnlock, { passive: true });
  window.addEventListener('keydown', firstGestureUnlock, { passive: true });

  const gameScene = new GameScene();

  const hud = new InkHudUI(uiRoot, {
    onStartGame: (levelId) => gameScene.startGame(levelId),
    onStartEndless: () => gameScene.startEndless(),
    onRetireEndless: () => gameScene.retireEndless(),
    onToggleTribulation: (id) => gameScene.toggleTribulation(id),
    onStartNextWave: () => gameScene.startNextWave(),
    onToggleSpeed: () => gameScene.toggleSpeed(),
    onTogglePause: () => gameScene.togglePause(),
    onToggleMute: () => gameScene.toggleMute(),
    onSetBgmVolume: (vol) => gameScene.setBgmVolume(vol),
    onSetSfxVolume: (vol) => gameScene.setSfxVolume(vol),
    onResetSaveData: () => gameScene.resetSaveData(),
    onRestart: () => gameScene.restartGame(),
    onSelectLevel: (levelId) => gameScene.selectLevel(levelId, true),
    onToggleSkill: (skill) => gameScene.activateSkill(skill),
    onCloseTowerInfo: () => gameScene.closeTowerMenu(),
    onEvolveTower: (spotId, branchId) => gameScene.evolveTowerAtSpot(spotId, branchId),
    onUpgradeTowerSkill: (spotId, skillIndex) => gameScene.upgradeTowerSkillAtSpot(spotId, skillIndex),
    onCycleTowerPriority: (spotId) => gameScene.cycleTowerPriority(spotId),
    onToggleTowerRally: (spotId) => gameScene.toggleTowerRallyMode(spotId),
    onUpgradeTalent: (talentId) => gameScene.upgradeTalent(talentId),
    onResetTalents: () => gameScene.resetTalents(),
    onUpgradeSatchel: (satchelId) => gameScene.upgradeSatchel(satchelId),
    onToggleUnlockAll: () => gameScene.setUnlockAll(!gameScene.isUnlockAllEnabled()),
    onSelectHero: (heroId) => gameScene.selectHero(heroId),
    onUnlockHero: (heroId) => gameScene.unlockHero(heroId),
    onToggleHeroMove: () => gameScene.toggleHeroMoveMode(),
    onChooseScroll: (scrollId) => gameScene.chooseScroll(scrollId),
  });

  gameScene.bindExternal(
    audio,
    (snap) => hud.update(snap),
    (title, sub) => hud.showWaveBanner(title, sub),
    (preview) => hud.setSpawnPreviewTooltip(preview),
    (text) => hud.showBeastDebut(text),
    (ev) => hud.showCompendiumToast(ev),
    (bossName, bossTitle) => hud.showBossEntrance(bossName, bossTitle)
  );

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: container,
    backgroundColor: '#F3ECE0',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [gameScene],
  };

  const phaserGame = new Phaser.Game(config);

  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  window.game = {
    get state() {
      return gameScene.getDebugState();
    },
    sim(seconds: number) {
      gameScene.sim(seconds);
    },
    pause() {
      gameScene.pauseGame();
    },
    resume() {
      gameScene.resumeGame();
    },
    startGame(levelId?: number) {
      gameScene.startGame(levelId);
    },
    startEndless() {
      gameScene.startEndless();
    },
    retireEndless() {
      gameScene.retireEndless();
    },
    restart() {
      gameScene.restartGame();
    },
    startNextWave() {
      gameScene.startNextWave();
    },
    callNextWaveEarly() {
      return gameScene.callNextWaveEarly();
    },
    selectLevel(levelId: number, force = false) {
      return gameScene.selectLevel(levelId, true, force);
    },
    toggleTribulation(id) {
      return gameScene.toggleTribulation(id);
    },
    setUnlockAll(enabled: boolean) {
      gameScene.setUnlockAll(enabled);
    },
    buildTower(spotIndex: number, type: TowerType) {
      return gameScene.buildTower(spotIndex, type);
    },
    upgradeTower(spotIndex: number) {
      return gameScene.upgradeTowerAtSpot(spotIndex);
    },
    evolveTower(spotIndex: number, branchId) {
      return gameScene.evolveTowerAtSpot(spotIndex, branchId);
    },
    upgradeTowerSkill(spotIndex: number, skillIndex) {
      return gameScene.upgradeTowerSkillAtSpot(spotIndex, skillIndex);
    },
    cycleTowerPriority(spotIndex: number) {
      return gameScene.cycleTowerPriority(spotIndex);
    },
    toggleTowerRallyMode(spotIndex: number) {
      return gameScene.toggleTowerRallyMode(spotIndex);
    },
    setTowerRallyPoint(spotIndex: number, x: number, y: number) {
      return gameScene.setTowerRallyPoint(spotIndex, x, y);
    },
    lightLantern(lanternIndex: number) {
      return gameScene.lightLantern(lanternIndex);
    },
    resetSaveData() {
      gameScene.resetSaveData();
    },
    selectSpot(spotIndex: number) {
      gameScene.selectSpotByIndex(spotIndex);
    },
    activateSkill(skill: SkillType | null) {
      gameScene.activateSkill(skill);
    },
    castSkill(skill: SkillType, x: number, y: number) {
      return gameScene.castSkill(skill, x, y);
    },
    addInk(amount: number) {
      gameScene.addInk(amount);
    },
    upgradeTalent(talentId) {
      return gameScene.upgradeTalent(talentId);
    },
    resetTalents() {
      gameScene.resetTalents();
    },
    upgradeSatchel(satchelId) {
      return gameScene.upgradeSatchel(satchelId);
    },
    selectHero(heroId) {
      return gameScene.selectHero(heroId);
    },
    unlockHero(heroId) {
      return gameScene.unlockHero(heroId);
    },
    toggleHeroMoveMode(active?: boolean) {
      gameScene.toggleHeroMoveMode(active);
    },
    moveHero(x: number, y: number) {
      return gameScene.moveHero(x, y);
    },
    chooseScroll(scrollId) {
      return gameScene.chooseScroll(scrollId);
    },
    triggerScrollOffer() {
      return gameScene.triggerScrollOffer();
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
