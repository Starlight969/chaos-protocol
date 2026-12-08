# CHAOS PROTOCOL Release Checklist

Release candidate: 0.8.2  
Target: Desktop browser release on GitHub Pages.

Public URL: https://starlight969.github.io/chaos-protocol/  
Repository: https://github.com/Starlight969/chaos-protocol

## GO / NO-GO Rule

Do not publish the `1.0.0` tag unless every required item below is checked on the deployed GitHub Pages build. If any item fails, stop the release, fix the issue, re-run CI, and re-test the deployed page before reconsidering release.

## 1. CI Gate
- [ ] Latest GitHub Actions run on main completed successfully.
- [ ] `npm run check`, `npm test`, `npm run build`, and `npm run size-check` passed.
- [ ] Build and deploy jobs both completed.
- [ ] Deployed page was hard-refreshed after the latest successful deploy.

## 2. Load Gate
Open the public URL above.
- [ ] Page loads without a blank canvas; title is visible and Phaser canvas is centered.
- [ ] No console errors during normal gameplay.
- [ ] No missing JS, CSS, font, or asset requests.
- [ ] `window.CHAOS_PROTOCOL.version` is 0.8.2.
- [ ] `window.CHAOS_PROTOCOL.game`, `runtime`, `audio`, and `settings` exist.
- [ ] Hard-refresh the deployed page and confirm it still loads.

## 3. Menu Gate
- [ ] Main menu loads; button sounds and menu ambience work after a user gesture.
- [ ] QUICK START / 01 starts Level 1.
- [ ] HOW TO PLAY, STATISTICS, ACHIEVEMENTS, SHARE CHALLENGE LINK, and SETTINGS open their scenes.
- [ ] Survival, Mutation Roulette, and Boss Mode are clearly unavailable and cannot be started.

## 4. Classic Mode Gate
- [ ] Level Select and Level 1 start correctly; countdown begins the run.
- [ ] Mouse, WASD, and arrow-key movement work; arena boundaries contain the player.
- [ ] Hazards damage the player; mutation warning precedes activation.
- [ ] Mutations deactivate cleanly and controls remain usable.
- [ ] Pause/resume, results, and local progress saving work.

### Desktop smoke pass: all ten Classic levels

| Level | Required result |
|---|---|
| 01 THE BEGINNING | Starts and finishes or fails cleanly |
| 02 MIRROR WORLD | Starts and finishes or fails cleanly |
| 03 KEYBOARD CHAOS | Starts and finishes or fails cleanly |
| 04 GRAVITY SHIFT | Starts and finishes or fails cleanly |
| 05 SPIN CYCLE | Starts and finishes or fails cleanly |
| 06 BLIND SPOT | Starts and finishes or fails cleanly |
| 07 DOUBLE TROUBLE | Starts and finishes or fails cleanly |
| 08 TIME WARP | Starts and finishes or fails cleanly |
| 09 CONTROL ROULETTE | Starts and finishes or fails cleanly |
| 10 TOTAL CHAOS | Starts and finishes or fails cleanly |

## 5. Other Mode Gate
- [ ] Endless Chaos starts and difficulty rises after the first minute.
- [ ] Custom Chaos opens and creates a playable run.
- [ ] Daily Disaster uses the UTC-date seed and records a local result.
- [ ] Unavailable modes remain unavailable.

## 6. Friend Duel and Sharing Gate
- [ ] Share scene opens without a previous run and creates a challenge URL after a run.
- [ ] Clipboard API copy works; manual fallback appears when unavailable.
- [ ] Valid Friend Duel URLs load briefing and start gameplay from challenge data.
- [ ] Invalid challenge links show an invalid-link briefing, not a crash.
- [ ] Attempts are labelled local-device comparisons; no online synchronization is claimed.

## 7. Settings Gate
- [ ] Music and SFX sliders change their respective volumes; mute persists after reload.
- [ ] Screen shake, reduced motion, and particles toggles work.
- [ ] LOW removes atmosphere overlays; MEDIUM keeps vignette only; HIGH restores vignette and scanlines.
- [ ] Fullscreen works where supported.
- [ ] Reset progress asks for confirmation; confirmed reset clears progress, achievements, and challenge attempts.

## 8. Accessibility and Motion Gate
- [ ] Reduced-motion setting works; OS preference is respected when no explicit setting exists.
- [ ] Text remains readable; mutation warning does not obscure the arena.
- [ ] Gameplay remains understandable and playable with sound muted.

## 9. Persistence Gate
- [ ] Progress, settings, audio settings, and challenge attempts survive reload.
- [ ] Corrupted localStorage data falls back safely.
- [ ] Reset clears only CHAOS PROTOCOL local data.

## 10. Deployment Gate
- [ ] GitHub Pages serves under /chaos-protocol/ with no broken root-relative assets.
- [ ] Fonts and Vite-built JS load; challenge URL parameters survive refresh.
- [ ] Browser back and refresh do not corrupt runtime state.

## 11. Desktop Browser Smoke Matrix

| Browser | Required result |
|---|---|
| Chrome latest | Pass |
| Edge latest | Pass |
| Firefox latest | Pass |

Optional: Safari latest, pass if available.

Minimum widths: 1366px, 1440px, and 1920px. At each width the UI must remain readable and the game centered.

## 12. Release Decision

GO only when CI is green, the deployed Load Gate, Menu Gate, Classic Mode Gate, Other Mode Gate, Friend Duel and Sharing Gate, Settings Gate, Persistence Gate, and Deployment Gate pass, and no critical console error or gameplay-blocking bug remains.

NO-GO if build, tests, or Pages deployment fail; canvas does not load; controls break after mutation cleanup; scene transitions freeze; results fail; challenge links crash; reset breaks storage; or uncaught runtime errors occur during normal play.

## Rollback

If a deployed release candidate is bad:
- Revert the bad commit on main, or push a repair commit.
- Wait for GitHub Actions to deploy and hard-refresh the public URL.
- Re-run the failing checklist section.
- Do not publish or keep a 1.0.0 tag until the repaired build passes.
