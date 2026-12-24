import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import { createChallengeUrl } from '../systems/ChallengeManager.js';
import {
  challengeFromCustomConfig,
  challengeFromRunResult,
  describeChallenge
} from '../systems/ChallengeFactory.js';
import { copyTextToClipboard } from '../ui/clipboard.js';
import { createButton, createGridBackground, createHeading, formatScore } from '../ui/uiFactory.js';
import { applySceneAtmosphere } from '../ui/effects.js';

function wrapUrl(url) {
  const display = url.length > 180 ? `${url.slice(0, 177)}...` : url;
  return display.match(/.{1,60}/gu)?.join('\n') ?? display;
}

export class ShareChallengeScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.share);

    this.challenge = null;
    this.shareUrl = null;
    this.statusText = null;
    this.escapeKey = null;
    this.manualCopyInput = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);
    createGridBackground(this, 0.28);

    createHeading(
      this,
      'CHALLENGE SHARING',
      'SHARE A DUEL',
      'Deterministic link. Local scores only. No online leaderboard exists yet.'
    );

    const source = this.resolveSource();

    if (!source) {
      this.createEmptyState();
    } else {
      this.buildShareView(source);
    }

    applySceneAtmosphere(this);

    this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.removeManualCopyInput());
  }

  update() {
    if (this.escapeKey && Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.scene.start(SCENE_KEYS.menu);
    }
  }

  resolveSource() {
    const api = window.CHAOS_PROTOCOL ?? {};

    if (api.lastRun) {
      return { kind: 'run', data: api.lastRun };
    }

    if (api.challengeManager?.hasLoadedChallenge?.()) {
      return { kind: 'loaded', data: api.challengeManager.currentChallenge };
    }

    return null;
  }

  buildChallenge(source) {
    if (source.kind === 'loaded') {
      return source.data;
    }

    if (source.data.customConfig) {
      return challengeFromCustomConfig(source.data.customConfig, {
        levelId: source.data.levelId
      });
    }

    return challengeFromRunResult(source.data);
  }

  buildShareView(source) {
    try {
      this.challenge = this.buildChallenge(source);
      this.shareUrl = createChallengeUrl(this.challenge);
    } catch (error) {
      this.createErrorState(error instanceof Error ? error.message : 'Unknown error.');

      return;
    }

    this.add
      .rectangle(480, 288, 790, 230, COLOURS.backgroundSecondary, 0.96)
      .setStrokeStyle(1, COLOURS.cyan, 0.7);

    describeChallenge(this.challenge).forEach(([label, value], index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const x = column === 0 ? 120 : 520;
      const y = 212 + row * 46;

      this.add
        .text(x, y, label, {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a',
          letterSpacing: 1
        })
        .setOrigin(0, 0.5);

      this.add
        .text(x, y + 18, value, {
          fontFamily: 'monospace',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#f5f5f7'
        })
        .setOrigin(0, 0.5);
    });

    this.add
      .rectangle(480, 436, 790, 92, COLOURS.panel, 0.94)
      .setStrokeStyle(1, COLOURS.purple, 0.6);

    this.add
      .text(480, 436, wrapUrl(this.shareUrl), {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#22d3ee',
        align: 'center',
        lineSpacing: 4
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(480, 500, 'Press COPY LINK to copy the full URL to your clipboard.', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#85869a'
      })
      .setOrigin(0.5);

    this.createAttemptSummary();

    createButton(this, {
      x: 206,
      y: 648,
      width: 250,
      height: 50,
      label: 'COPY LINK',
      accent: COLOURS.cyan,
      onClick: () => this.handleCopy()
    });

    createButton(this, {
      x: 480,
      y: 648,
      width: 250,
      height: 50,
      label: 'PLAY THIS DUEL',
      accent: COLOURS.purple,
      onClick: () => this.handlePlay()
    });

    createButton(this, {
      x: 754,
      y: 648,
      width: 250,
      height: 50,
      label: 'BACK TO MENU',
      accent: COLOURS.muted,
      onClick: () => this.scene.start(SCENE_KEYS.menu)
    });
  }

  createAttemptSummary() {
    const history = window.CHAOS_PROTOCOL?.challengeHistory;
    const comparison = history?.getComparison(this.challenge.challengeId);

    if (!comparison || comparison.attemptCount === 0) {
      this.add
        .text(480, 552, 'NO LOCAL ATTEMPTS ON THIS CHALLENGE YET', {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#4c4d5c'
        })
        .setOrigin(0.5);

      return;
    }

    const rows = history.getRankedAttempts(this.challenge.challengeId).slice(0, 3);

    this.add
      .text(480, 540, `LOCAL ATTEMPTS ON THIS DEVICE: ${comparison.attemptCount}`, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fbbf24'
      })
      .setOrigin(0.5);

    rows.forEach((attempt, index) => {
      this.add
        .text(
          480,
          566 + index * 20,
          `${index + 1}.  ${formatScore(attempt.score)}  /  ${(attempt.survivalMs / 1000).toFixed(
            1
          )}s  /  GRADE ${attempt.grade}  /  HITS ${attempt.collisions}`,
          {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: index === 0 ? '#35f2a6' : '#85869a'
          }
        )
        .setOrigin(0.5);
    });
  }

  handlePlay() {
    const manager = window.CHAOS_PROTOCOL?.challengeManager;

    if (!manager) {
      return;
    }

    manager.setCurrentChallenge(this.challenge);
    this.scene.start(SCENE_KEYS.friendDuelBriefing);
  }

  handleCopy() {
    copyTextToClipboard(this.shareUrl).then((result) => {
      if (!this.statusText?.active) {
        return;
      }

      if (result.ok) {
        this.removeManualCopyInput();
        this.statusText
          .setText(`LINK COPIED (${result.method}). Send it to a friend.`)
          .setColor('#35f2a6');

        return;
      }

      this.showManualCopyInput();
      this.statusText.setText(`COPY BLOCKED: ${result.reason}`).setColor('#ff416c');
    });
  }

  showManualCopyInput() {
    if (!this.shareUrl || typeof document === 'undefined' || !document.body) {
      return;
    }

    this.removeManualCopyInput();

    const input = document.createElement('input');
    input.type = 'text';
    input.readOnly = true;
    input.value = this.shareUrl;
    input.setAttribute('aria-label', 'Challenge share URL');
    input.style.position = 'fixed';
    input.style.left = '50%';
    input.style.bottom = '18px';
    input.style.transform = 'translateX(-50%)';
    input.style.width = 'min(640px, calc(100vw - 32px))';
    input.style.padding = '8px 12px';
    input.style.zIndex = '20';
    input.style.background = '#151722';
    input.style.color = '#22d3ee';
    input.style.border = '1px solid #8b5cf6';
    input.style.borderRadius = '6px';
    input.style.fontFamily = 'monospace';
    input.style.fontSize = '12px';

    document.body.appendChild(input);
    input.focus();
    input.select();
    this.manualCopyInput = input;
  }

  removeManualCopyInput() {
    if (this.manualCopyInput) {
      this.manualCopyInput.remove();
      this.manualCopyInput = null;
    }
  }

  createEmptyState() {
    this.add
      .rectangle(480, 356, 720, 240, COLOURS.backgroundSecondary, 0.96)
      .setStrokeStyle(1, COLOURS.purple, 0.7);

    this.add
      .text(480, 288, 'NOTHING TO SHARE YET', {
        fontFamily: 'monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#8b5cf6',
        letterSpacing: 2
      })
      .setOrigin(0.5);

    this.add
      .text(
        480,
        352,
        'Finish one run, or build a Custom Chaos setup, then come back here to generate a deterministic challenge link.',
        {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#85869a',
          align: 'center',
          wordWrap: { width: 600 }
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: 340,
      y: 540,
      width: 280,
      height: 50,
      label: 'CUSTOM CHAOS',
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.customChaos)
    });

    createButton(this, {
      x: 620,
      y: 540,
      width: 280,
      height: 50,
      label: 'BACK TO MENU',
      accent: COLOURS.muted,
      onClick: () => this.scene.start(SCENE_KEYS.menu)
    });
  }

  createErrorState(message) {
    this.add
      .text(480, 320, 'CHALLENGE COULD NOT BE BUILT', {
        fontFamily: 'monospace',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ff416c'
      })
      .setOrigin(0.5);

    this.add
      .text(480, 368, message, {
        fontFamily: 'Arial',
        fontSize: '14px',
        color: '#85869a',
        align: 'center',
        wordWrap: { width: 600 }
      })
      .setOrigin(0.5);

    createButton(this, {
      x: 480,
      y: 540,
      width: 300,
      height: 50,
      label: 'BACK TO MENU',
      accent: COLOURS.muted,
      onClick: () => this.scene.start(SCENE_KEYS.menu)
    });
  }
}
