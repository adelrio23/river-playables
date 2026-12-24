// ---------------------------------------------------------------------------
// Brick Brash — Studio KB §14 Tightened Economy Constants & Reward Rules
//  * Zero Coin-Inflation Rule (Dec 19, 2026 1 PM CT)
//  * Shared by runtime (src/game.js) and automated simulation (test/sim.mjs)
// ---------------------------------------------------------------------------

export const ECONOMY = {
  startingCoins: 15,
  startingPowerups: { splitter: 1, mega: 0, quake: 0 },
  reviveCost: 130,
  boosterCosts: { splitter: 80, mega: 90, quake: 100 },
  shopAdCoins: 35,
  stageClearReward: (stars, mode, prevBestStars = 0) => {
    const s = Math.max(1, Math.min(3, stars));
    if (mode === 'endless') {
      return { coins: 6 + s, kind: 'wave' };
    }
    const prev = Math.max(0, Math.min(3, prevBestStars || 0));
    if (prev === 0) {
      return { coins: 5 + 2 * s, kind: 'first' };
    }
    if (s > prev) {
      return { coins: 2 * (s - prev), kind: 'improved' };
    }
    return { coins: 1, kind: 'replay' };
  },
  stageClearCoins: (stars, mode, prevBestStars = 0) =>
    ECONOMY.stageClearReward(stars, mode, prevBestStars).coins,
};
