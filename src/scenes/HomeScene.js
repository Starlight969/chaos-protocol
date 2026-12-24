import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS, MAX_CLASSIC_LEVEL } from '../config/constants.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import {
  addTitleGlitchLoop,
  animateEntrance,
  bindClickRipple,
  createAnimatedBar,
  createButton,
  createCursorHalo,
  createGridBackground,
  createSceneFadeIn,
  createSweepAccent,
  formatLevelId,
  formatScore,
  pulseButton
} from '../ui/uiFactory.js';
import {
  AMBIENCE_TRACKS,
  attachAudioUnlock,
  playAmbience
} from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  createAmbientCornerFrame,
  graphicsQualityLevel,
  particlesAllowed,
  prefersReducedMotion
} from '../ui/effects.js';

export class HomeScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.menu);
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);
    createSceneFadeIn(this, 200);
    attachAudioUnlock(this);
    playAmbience(AMBIENCE_TRACKS.menu);
    createGridBackground(this, 0.32);
    this.createHeroReactor();
    this.createAmbientParticles();
    this.createHero();
    this.createNavigation();
    createCursorHalo(this);
    bindClickRipple(this, COLOURS.cyan);
    applySceneAtmosphere(this);
    if (graphicsQualityLevel() !== 'low') createAmbientCornerFrame(this);
  }

  createHeroReactor() {
    if (prefersReducedMotion() || graphicsQualityLevel() === 'low') return;
    const cx = 292;
    const cy = 278;

    const outerRing = this.add.circle(cx, cy, 178, COLOURS.purple, 0.025)
      .setStrokeStyle(1.5, COLOURS.purple, 0.28);
    const orbitFrame = this.add.rectangle(cx, cy, 240, 240, COLOURS.cyan, 0)
      .setStrokeStyle(1, COLOURS.cyan, 0.22)
      .setAngle(45);
    const innerRing = this.add.rectangle(cx, cy, 168, 168, COLOURS.purple, 0)
      .setStrokeStyle(1.5, COLOURS.purple, 0.25)
      .setAngle(18);
    const pulseDot = this.add.circle(cx + 178, cy, 4, COLOURS.cyan, 0.85);

    this.tweens.add({
      targets: outerRing,
      scale: { from: 0.94, to: 1.07 },
      alpha: { from: 0.45, to: 0.9 },
      duration: 2800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    this.tweens.add({
      targets: orbitFrame,
      angle: 405,
      duration: 18000,
      repeat: -1,
      ease: 'Linear'
    });
    this.tweens.add({
      targets: innerRing,
      angle: -342,
      duration: 13000,
      repeat: -1,
      ease: 'Linear'
    });
    const orbitState = { t: 0 };
    this.tweens.add({
      targets: orbitState,
      t: Math.PI * 2,
      duration: 6400,
      repeat: -1,
      ease: 'Linear',
      onUpdate: () => {
        pulseDot.x = cx + Math.cos(orbitState.t) * 178;
        pulseDot.y = cy + Math.sin(orbitState.t) * 178;
      }
    });
  }

  createAmbientParticles() {
    if (!particlesAllowed()) return;

    const dots = [];
    for (let index = 0; index < 26; index += 1) {
      const dot = this.add.circle(
        Phaser.Math.Between(36, this.scale.width - 36),
        Phaser.Math.Between(40, this.scale.height - 40),
        Phaser.Math.Between(1.5, 3.5),
        index % 3 === 0 ? COLOURS.cyan : index % 3 === 1 ? COLOURS.purple : COLOURS.danger,
        0.42
      );
      dots.push({ dot, baseX: dot.x, baseY: dot.y, factor: (index % 4) + 1 });

      this.tweens.add({
        targets: dot,
        y: dot.y + Phaser.Math.Between(-30, 30),
        alpha: 0.08,
        duration: Phaser.Math.Between(1700, 3400),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    if (!prefersReducedMotion() && this.input?.on) {
      const onMove = (pointer) => {
        const nx = pointer.x / Math.max(1, this.scale.width) - 0.5;
        for (const item of dots) {
          item.dot.x = item.baseX + nx * item.factor * 12;
        }
      };
      this.input.on('pointermove', onMove);
      this.events?.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        this.input?.off?.('pointermove', onMove);
      });
    }
  }

  createHero() {
    const runtime = window.CHAOS_PROTOCOL?.runtime;
    const progression = runtime?.getProgressionSummary?.() ?? {
      completedCount: 0,
      totalLevels: MAX_CLASSIC_LEVEL,
      runs: 0,
      bestScore: 0,
      bestGrade: null
    };
    const unlockedLevel = Phaser.Math.Clamp(
      runtime?.unlockedLevel ?? 1,
      1,
      MAX_CLASSIC_LEVEL
    );
    const completedCampaign = progression.completedCount >= MAX_CLASSIC_LEVEL;

    const rail = this.add.rectangle(78, 278, 3, 270, COLOURS.cyan, 0.9);
    const eyebrow = this.add.text(112, 172, 'INDEPENDENT RULE-MUTATION ARCADE', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#22d3ee',
      letterSpacing: 2
    });

    const titleMain = this.add.text(108, 220, 'CHAOS', {
      fontFamily: 'monospace',
      fontSize: '62px',
      fontStyle: 'bold',
      color: '#f5f5f7',
      letterSpacing: 3
    });

    const titleSub = this.add.text(112, 292, 'PROTOCOL', {
      fontFamily: 'monospace',
      fontSize: '43px',
      fontStyle: 'bold',
      color: '#22d3ee',
      letterSpacing: 2
    });

    const tagline = this.add.text(116, 360, 'YOU CONTROL THE GAME.\nTHE GAME CONTROLS EVERYTHING ELSE.', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#85869a',
      lineSpacing: 8
    });

    const card = this.add.rectangle(318, 510, 420, 126, COLOURS.backgroundSecondary, 0.9)
      .setStrokeStyle(1, COLOURS.purple, 0.65);

    const statusSweep = createSweepAccent(this, 318, 448, 418, COLOURS.purple);

    const statusEyebrow = this.add.text(126, 462, 'CAMPAIGN STATUS', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#8b5cf6',
      letterSpacing: 2
    });

    const statusLevel = this.add.text(126, 492, `LEVEL ${formatLevelId(unlockedLevel)} / ${MAX_CLASSIC_LEVEL}  •  ${progression.completedCount} CLEARED`, {
      fontFamily: 'monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#f5f5f7'
    });

    const progressBar = createAnimatedBar(this, {
      x: 126,
      y: 522,
      width: 382,
      height: 6,
      ratio: progression.completedCount / Math.max(1, MAX_CLASSIC_LEVEL),
      fillColour: completedCampaign ? COLOURS.success : COLOURS.cyan,
      trackColour: COLOURS.grid,
      delay: 260,
      duration: 640
    });

    const statusRuns = this.add.text(126, 536, `RUNS ${progression.runs}   /   BEST ${formatScore(progression.bestScore)} ${progression.bestGrade ?? ''}`, {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#85869a'
    });

    const statusHint = this.add.text(126, 558, completedCampaign
      ? 'ALL LEVELS CLEARED / REPLAY ANY LEVEL'
      : 'NEXT OBJECTIVE READY / PROGRESS SAVED LOCALLY', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#22d3ee'
    });

    this.add.text(480, 684, 'VIBECODED BY SHUBHAM', {
      fontFamily: 'monospace',
      fontSize: '8px',
      color: '#85869a',
      letterSpacing: 2
    }).setOrigin(0.5).setAlpha(0.68);

    if (!prefersReducedMotion() && this.tweens) {
      rail.setScale(1, 0);
      this.tweens.add({
        targets: rail,
        scaleY: 1,
        duration: 460,
        ease: 'Cubic.easeOut'
      });

      this.tweens.add({
        targets: titleSub,
        alpha: { from: 0.78, to: 1 },
        duration: 1300,
        yoyo: true,
        repeat: -1,
        delay: 420,
        ease: 'Sine.easeInOut'
      });

      this.time?.delayedCall?.(480, () => {
        addTitleGlitchLoop(this, titleMain, 2400);
        addTitleGlitchLoop(this, titleSub, 3300);
      });
    }

    animateEntrance(this, [
      eyebrow,
      titleMain,
      titleSub,
      tagline,
      [card, statusSweep, statusEyebrow, statusLevel, progressBar.track, progressBar.fill, statusRuns, statusHint]
    ], { offsetX: -18, offsetY: 0, duration: 320, stagger: 52 });
  }

  createNavigation() {
    const runtime = window.CHAOS_PROTOCOL?.runtime;
    const progression = runtime?.getProgressionSummary?.() ?? {
      completedCount: 0
    };
    const unlockedLevel = Phaser.Math.Clamp(
      runtime?.unlockedLevel ?? 1,
      1,
      MAX_CLASSIC_LEVEL
    );
    const continueLabel = progression.completedCount >= MAX_CLASSIC_LEVEL
      ? 'REPLAY CAMPAIGN'
      : 'CONTINUE CAMPAIGN';

    const panel = this.add.rectangle(710, 365, 390, 548, COLOURS.backgroundSecondary, 0.84)
      .setStrokeStyle(1, COLOURS.purple, 0.5);

    const panelTopAccent = createSweepAccent(this, 710, 92, 388, COLOURS.cyan);

    const terminalTitle = this.add.text(710, 118, 'MAIN TERMINAL', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#85869a',
      letterSpacing: 3
    }).setOrigin(0.5);

    const continueBtn = createButton(this, {
      x: 710,
      y: 190,
      width: 340,
      height: 70,
      label: continueLabel,
      description: `RESUME AT LEVEL ${formatLevelId(unlockedLevel)}`,
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.game, {
        modeId: GAME_MODES.classic,
        levelId: unlockedLevel
      })
    });

    const newRunBtn = createButton(this, {
      x: 710,
      y: 278,
      width: 340,
      height: 66,
      label: 'NEW RUN',
      description: 'SELECT A GAME MODE',
      accent: COLOURS.purple,
      onClick: () => this.scene.start(SCENE_KEYS.play)
    });

    const shortcuts = [
      {
        x: 615,
        y: 382,
        label: 'SETTINGS',
        accent: COLOURS.success,
        target: SCENE_KEYS.settings
      },
      {
        x: 805,
        y: 382,
        label: 'STATISTICS',
        accent: COLOURS.cyan,
        target: SCENE_KEYS.stats
      },
      {
        x: 615,
        y: 452,
        label: 'ACHIEVEMENTS',
        accent: COLOURS.warning,
        target: SCENE_KEYS.achievements
      },
      {
        x: 805,
        y: 452,
        label: 'HOW TO PLAY',
        accent: COLOURS.purple,
        target: SCENE_KEYS.howToPlay
      }
    ];

    const shortcutButtons = shortcuts.map((item) => createButton(this, {
      x: item.x,
      y: item.y,
      width: 174,
      height: 54,
      label: item.label,
      accent: item.accent,
      onClick: () => this.scene.start(item.target)
    }));

    const shareBtn = createButton(this, {
      x: 710,
      y: 532,
      width: 340,
      height: 54,
      label: 'CHALLENGE & SHARE',
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.share)
    });

    animateEntrance(this, [
      [panel, panelTopAccent, terminalTitle],
      continueBtn,
      newRunBtn,
      ...shortcutButtons,
      shareBtn
    ], { offsetY: 16, duration: 290, stagger: 38, delay: 90 });

    if (!prefersReducedMotion() && this.time?.delayedCall) {
      this.time.delayedCall(520, () => {
        pulseButton(this, continueBtn, COLOURS.cyan);
      });
    }
  }
}
