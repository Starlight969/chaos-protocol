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
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import {
  AMBIENCE_TRACKS,
  attachAudioUnlock,
  playAmbience,
  playCue,
  SOUND_IDS
} from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  createAmbientCornerFrame,
  createBurstParticles,
  graphicsQualityLevel,
  particlesAllowed,
  prefersReducedMotion,
  triggerRipple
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

    this.createCreatorBadge();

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

  createCreatorBadge() {
    const entries = [
      { label: 'VIBECODED BY SHUBHAM', colour: COLOURS.cyan, hex: '#22d3ee' },
      { label: 'BUILT WITH CHAOS', colour: COLOURS.purple, hex: '#a78bfa' },
      { label: `${ALL_MUTATIONS.length} MUTATIONS // 0 MERCY`, colour: COLOURS.danger, hex: '#ff416c' },
      { label: 'SURVIVE THE PROTOCOL', colour: COLOURS.success, hex: '#35f2a6' },
      { label: 'PRESS PLAY. BREAK THE RULES.', colour: COLOURS.warning, hex: '#fbbf24' }
    ];

    let index = 0;
    let isHovered = false;
    const cx = 480;
    const cy = 684;
    const pillHeight = 28;
    const reduced = prefersReducedMotion();

    const leftLine = this.add.rectangle(cx - 170, cy, 48, 1, COLOURS.purple, 0.42);
    const rightLine = this.add.rectangle(cx + 170, cy, 48, 1, COLOURS.purple, 0.42);

    const glow = this.add
      .rectangle(cx, cy, 260, pillHeight + 8, COLOURS.cyan, 0)
      .setStrokeStyle(1, COLOURS.cyan, 0);

    const pill = this.add
      .rectangle(cx, cy, 250, pillHeight, COLOURS.backgroundSecondary, 0.86)
      .setStrokeStyle(1, COLOURS.purple, 0.55)
      .setInteractive({ useHandCursor: true });

    const statusDot = this.add.circle(cx - 104, cy, 3, COLOURS.cyan, 0.9);

    const ghostCyan = this.add.text(cx + 6, cy, entries[0].label, {
      fontFamily: 'monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#22d3ee',
      letterSpacing: 2
    }).setOrigin(0.5).setAlpha(0);

    const ghostRed = this.add.text(cx + 6, cy, entries[0].label, {
      fontFamily: 'monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ff416c',
      letterSpacing: 2
    }).setOrigin(0.5).setAlpha(0);

    const creditText = this.add.text(480, 684, 'VIBECODED BY SHUBHAM', {
      fontFamily: 'monospace',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#c7cada',
      letterSpacing: 2
    }).setOrigin(0.5).setX(cx + 6).setAlpha(0.92);

    const syncLayout = () => {
      const targetWidth = Math.max(248, Math.ceil((creditText.width ?? 180) + 50));
      pill.setSize(targetWidth, pillHeight);
      pill.input?.hitArea?.setTo?.(0, 0, targetWidth, pillHeight);
      glow.setSize(targetWidth + 10, pillHeight + 8);
      statusDot.x = cx - targetWidth / 2 + 16;
      leftLine.x = cx - targetWidth / 2 - 34;
      rightLine.x = cx + targetWidth / 2 + 34;
    };

    const flashGlitch = (strength = 1) => {
      if (reduced || !this.tweens || !creditText.active) return;
      const dx = Math.round(3 + 3 * strength);
      ghostCyan.setText(creditText.text).setPosition(cx + 6 - dx, cy).setAlpha(0.75);
      ghostRed.setText(creditText.text).setPosition(cx + 6 + dx, cy + 1).setAlpha(0.65);
      this.tweens.killTweensOf([ghostCyan, ghostRed]);
      this.tweens.add({
        targets: [ghostCyan, ghostRed],
        x: cx + 6,
        y: cy,
        alpha: 0,
        duration: 210,
        ease: 'Cubic.easeOut'
      });
    };

    syncLayout();

    if (!reduced && this.tweens) {
      this.tweens.add({
        targets: statusDot,
        alpha: { from: 0.4, to: 1 },
        scale: { from: 0.85, to: 1.3 },
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    const glitchTimer = !reduced && this.time?.addEvent
      ? this.time.addEvent({
        delay: 3400,
        loop: true,
        callback: () => flashGlitch(isHovered ? 1.3 : 0.9)
      })
      : null;

    const scaleGroup = [glow, pill, creditText, statusDot];
    const applyHover = (active) => {
      const current = entries[index];
      isHovered = active;
      pill.setFillStyle(active ? COLOURS.panel : COLOURS.backgroundSecondary, active ? 0.96 : 0.86);
      pill.setStrokeStyle(active ? 1.5 : 1, active ? current.colour : COLOURS.purple, active ? 0.95 : 0.55);
      glow.setFillStyle(current.colour, active ? 0.1 : 0);
      glow.setStrokeStyle(1, current.colour, active ? 0.55 : 0);
      creditText.setColor(active ? current.hex : '#c7cada');
      leftLine.setFillStyle(active ? current.colour : COLOURS.purple, active ? 0.8 : 0.42);
      rightLine.setFillStyle(active ? current.colour : COLOURS.purple, active ? 0.8 : 0.42);
      if (!reduced && this.tweens) {
        this.tweens.killTweensOf(scaleGroup);
        this.tweens.add({
          targets: scaleGroup,
          scale: active ? 1.06 : 1,
          duration: 140,
          ease: 'Back.easeOut'
        });
      }
    };

    pill.on('pointerover', () => {
      applyHover(true);
      flashGlitch(1.2);
      playCue(SOUND_IDS.uiMove);
    });

    pill.on('pointerout', () => {
      applyHover(false);
    });

    pill.on('pointerdown', (pointer) => {
      pointer?.event?.stopPropagation?.();
      index = (index + 1) % entries.length;
      const next = entries[index];
      creditText.setText(next.label);
      ghostCyan.setText(next.label);
      ghostRed.setText(next.label);
      statusDot.setFillStyle(next.colour, 0.95);
      syncLayout();
      applyHover(isHovered);
      flashGlitch(1.6);
      triggerRipple(this, cx, cy, next.colour, 120, 420);
      createBurstParticles(this, cx, cy, next.colour, 12);
      playCue(SOUND_IDS.uiSelect);
      if (!reduced && this.tweens) {
        creditText.setScale(1.14);
        this.tweens.add({
          targets: creditText,
          scale: isHovered ? 1.06 : 1,
          duration: 180,
          ease: 'Back.easeOut'
        });
      }
    });

    this.events?.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      glitchTimer?.remove?.(false);
      this.tweens?.killTweensOf?.([statusDot, ghostCyan, ghostRed, ...scaleGroup]);
    });
  }
}
