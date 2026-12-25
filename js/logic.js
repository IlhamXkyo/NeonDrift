/**
 * Shared pure game logic helpers for NeonDrift.
 * Loaded directly by the browser and imported by Node's built-in test runner.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NeonDriftLogic = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function calculateGear(speedKmh) {
    if (!Number.isFinite(speedKmh) || speedKmh <= 0) return 1;
    if (speedKmh > 180) return 5;
    if (speedKmh > 140) return 4;
    if (speedKmh > 95) return 3;
    if (speedKmh > 50) return 2;
    return 1;
  }

  function calculateDriftMultiplier(driftDurationSec) {
    if (!Number.isFinite(driftDurationSec) || driftDurationSec <= 0) return 1.0;
    return Math.min(5.0, 1.0 + driftDurationSec * 1.2);
  }

  function calculateNearMissBonus(driftMultiplier) {
    const safeMult = Number.isFinite(driftMultiplier) && driftMultiplier >= 1 ? driftMultiplier : 1;
    return 500 * Math.round(safeMult);
  }

  function parseBestScore(raw) {
    if (raw === null || raw === undefined || raw === '') return 0;
    const parsed = Number.parseInt(String(raw), 10);
    if (!Number.isFinite(parsed) || parsed < 0) return 0;
    return parsed;
  }

  function selectSpawnLane(lanes, existingCars, spawnZ, minGapZ, randomFn) {
    if (!Array.isArray(lanes) || lanes.length === 0) return null;
    const rng = typeof randomFn === 'function' ? randomFn : Math.random;
    const occupiedLanes = new Set();

    for (let i = 0; i < existingCars.length; i++) {
      const car = existingCars[i];
      if (Math.abs(car.z - spawnZ) < minGapZ) {
        occupiedLanes.add(car.x);
      }
    }

    // Always keep at least one lane open in the spawn band to avoid impassable walls.
    if (occupiedLanes.size >= lanes.length - 1) return null;

    const freeLanes = lanes.filter((laneX) => !occupiedLanes.has(laneX));
    if (freeLanes.length === 0) return null;
    return freeLanes[Math.floor(rng() * freeLanes.length)];
  }

  function isNearMissCandidate(playerX, playerZ, trafficX, trafficZ) {
    if (trafficZ <= playerZ - 2 || trafficZ >= playerZ + 2) return false;
    const lateralDist = Math.abs(trafficX - playerX);
    return lateralDist < 2.6 && lateralDist > 1.4;
  }

  function isCarCollision(playerX, playerZ, trafficX, trafficZ) {
    const halfWidth = 0.9;
    const halfLength = 1.9;
    return (
      Math.abs(playerX - trafficX) < halfWidth * 2 &&
      Math.abs(playerZ - trafficZ) < halfLength * 2
    );
  }

  return {
    calculateGear,
    calculateDriftMultiplier,
    calculateNearMissBonus,
    parseBestScore,
    selectSpawnLane,
    isNearMissCandidate,
    isCarCollision
  };
});
