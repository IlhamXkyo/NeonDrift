const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateGear,
  calculateDriftMultiplier,
  calculateNearMissBonus,
  parseBestScore,
  selectSpawnLane,
  isNearMissCandidate,
  isCarCollision
} = require('../js/logic.js');

test('calculateGear maps speed thresholds accurately', () => {
  assert.equal(calculateGear(-10), 1);
  assert.equal(calculateGear(NaN), 1);
  assert.equal(calculateGear(0), 1);
  assert.equal(calculateGear(50), 1);
  assert.equal(calculateGear(51), 2);
  assert.equal(calculateGear(95), 2);
  assert.equal(calculateGear(96), 3);
  assert.equal(calculateGear(140), 3);
  assert.equal(calculateGear(141), 4);
  assert.equal(calculateGear(180), 4);
  assert.equal(calculateGear(181), 5);
  assert.equal(calculateGear(265), 5);
});

test('calculateDriftMultiplier grows linearly and caps at 5.0', () => {
  assert.equal(calculateDriftMultiplier(0), 1.0);
  assert.equal(calculateDriftMultiplier(-2), 1.0);
  assert.equal(calculateDriftMultiplier(NaN), 1.0);
  assert.ok(Math.abs(calculateDriftMultiplier(1.0) - 2.2) < 1e-9);
  assert.equal(calculateDriftMultiplier(10), 5.0);
});

test('calculateNearMissBonus scales with rounded drift multiplier', () => {
  assert.equal(calculateNearMissBonus(1.0), 500);
  assert.equal(calculateNearMissBonus(2.4), 1000);
  assert.equal(calculateNearMissBonus(2.6), 1500);
  assert.equal(calculateNearMissBonus(0), 500);
});

test('parseBestScore safely sanitizes localStorage strings', () => {
  assert.equal(parseBestScore(null), 0);
  assert.equal(parseBestScore(undefined), 0);
  assert.equal(parseBestScore(''), 0);
  assert.equal(parseBestScore('corrupted'), 0);
  assert.equal(parseBestScore('-42'), 0);
  assert.equal(parseBestScore('12500'), 12500);
});

test('selectSpawnLane avoids occupied lanes and keeps at least one lane open', () => {
  const lanes = [-6.5, -2.2, 2.2, 6.5];
  const existing = [
    { x: -6.5, z: -240 },
    { x: -2.2, z: -235 }
  ];

  const picked = selectSpawnLane(lanes, existing, -250, 45, () => 0);
  assert.equal(picked, 2.2);

  // Three lanes already occupied in the same Z band -> return null to leave one lane open.
  const wall = [
    { x: -6.5, z: -240 },
    { x: -2.2, z: -245 },
    { x: 2.2, z: -255 }
  ];
  assert.equal(selectSpawnLane(lanes, wall, -250, 45, () => 0), null);

  // Distant cars outside minGapZ do not block lanes.
  const far = [{ x: -6.5, z: -100 }];
  assert.equal(selectSpawnLane(lanes, far, -250, 45, () => 0), -6.5);
});

test('isNearMissCandidate matches lateral and Z overtake window', () => {
  assert.equal(isNearMissCandidate(0, 0, 2.0, 0), true);
  assert.equal(isNearMissCandidate(0, 0, -2.0, 1.5), true);
  assert.equal(isNearMissCandidate(0, 0, 1.4, 0), false);
  assert.equal(isNearMissCandidate(0, 0, 2.6, 0), false);
  assert.equal(isNearMissCandidate(0, 0, 2.0, 2.0), false);
});

test('isCarCollision detects bounding-box overlap matching WorldManager hitboxes', () => {
  assert.equal(isCarCollision(0, 0, 0, 0), true);
  assert.equal(isCarCollision(0, 0, 1.79, 3.79), true);
  assert.equal(isCarCollision(0, 0, 1.81, 0), false);
  assert.equal(isCarCollision(0, 0, 0, 3.81), false);
});
