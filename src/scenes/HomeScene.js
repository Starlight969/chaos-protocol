import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS, MAX_CLASSIC_LEVEL } from '../config/constants.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';
import {
  AMBIENCE_TRACKS,
  attachAudioUnlock,
  playAmbience
} from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  particlesAllowed
} from '../ui/effects.js';

export class HomeScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.menu);
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);
    attachAudioUnlock(this);
    playAmbience(AMBIENCE_TRACKS.menu);
    createGridBackground(this, 0.32);
    this.createAmbientParticles();
    this.createHero();
    this.createNavigation();
    applySceneAtmosphere(this);
  }

  createAmbientParticles() {
    if (!particlesAllowed()) return;

    for (let index = 0; index < 16; index += 1) {
      const dot = this.add.circle(
        Phaser.Math.Between(36, this.scale.width - 36),
        Phaser.Math.Between(40, this.scale.height - 40),
        Phaser.Math.Between(1, 3),
        index % 2 === 0 ? COLOURS.cyan : COLOURS.purple,
        0.3
      );

      this.tweens.add({
        targets: dot,
        y: dot.y + Phaser.Math.Between(-18, 18),
        alpha: 0.08,
        duration: Phaser.Math.Between(2200, 4200),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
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

    this.add.rectangle(78, 278, 3, 270, COLOURS.cyan, 0.9);
    this.add.text(112, 172, 'INDEPENDENT RULE-MUTATION ARCADE', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#22d3ee',
      letterSpacing: 2
    });

    this.add.text(108, 220, 'CHAOS', {
      fontFamily: 'monospace',
      fontSize: '62px',
      fontStyle: 'bold',
      color: '#f5f5f7',
      letterSpacing: 3
    });

    this.add.text(112, 292, 'PROTOCOL', {
      fontFamily: 'monospace',
      fontSize: '43px',
      fontStyle: 'bold',
      color: '#22d3ee',
      letterSpacing: 2
    });

    this.add.text(116, 360, 'YOU CONTROL THE GAME.\nTHE GAME CONTROLS EVERYTHING ELSE.', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#85869a',
      lineSpacing: 8
    });

    this.add.rectangle(318, 505, 420, 112, COLOURS.backgroundSecondary, 0.88)
      .setStrokeStyle(1, COLOURS.purple, 0.62);

    this.add.text(126, 466, 'CAMPAIGN STATUS', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#8b5cf6',
      letterSpacing: 2
    });

    this.add.text(126, 500, `LEVEL ${formatLevelId(unlockedLevel)} / ${MAX_CLASSIC_LEVEL}  •  ${progression.completedCount} CLEARED`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      fontStyle: 'bold',
      color: '#f5f5f7'
    });

    this.add.text(126, 534, `RUNS ${progression.runs}   /   BEST ${formatScore(progression.bestScore)} ${progression.bestGrade ?? ''}`, {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#85869a'
    });

    this.add.text(126, 566, completedCampaign
      ? 'ALL LEVELS CLEARED / REPLAY ANY LEVEL'
      : 'NEXT OBJECTIVE READY / PROGRESS SAVED LOCALLY', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#22d3ee'
    });

    this.add.text(112, 654, 'VIBECODED BY SHUBHAM', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#85869a',
      letterSpacing: 2
    });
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

    this.add.rectangle(710, 365, 390, 548, COLOURS.backgroundSecondary, 0.78)
      .setStrokeStyle(1, COLOURS.purple, 0.45);

    this.add.text(710, 116, 'MAIN TERMINAL', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#85869a',
      letterSpacing: 3
    }).setOrigin(0.5);

    createButton(this, {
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

    createButton(this, {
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

    for (const item of shortcuts) {
      createButton(this, {
        x: item.x,
        y: item.y,
        width: 174,
        height: 54,
        label: item.label,
        accent: item.accent,
        onClick: () => this.scene.start(item.target)
      });
    }

    createButton(this, {
      x: 710,
      y: 532,
      width: 340,
      height: 54,
      label: 'CHALLENGE & SHARE',
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.share)
    });

    this.add.text(710, 620, 'PROGRESS SAVES AUTOMATICALLY', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#4c4d5c',
      letterSpacing: 1
    }).setOrigin(0.5);
  }
}
