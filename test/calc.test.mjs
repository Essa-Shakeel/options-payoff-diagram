import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeLegs, payoffAt, presetLegs } from '../js/calc.js';

const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `expected ${b}, got ${a}`);

const longCall = { type: 'call', side: 'long', strike: 100, premium: 5, qty: 1 };
const shortCall = { type: 'call', side: 'short', strike: 100, premium: 5, qty: 1 };
const stock100 = { type: 'stock', side: 'long', strike: 0, premium: 142.8, qty: 100 };
const coveredCallShort = { type: 'call', side: 'short', strike: 145, premium: 2.35, qty: 1 };

test('long call K100 premium 5: breakeven 105 and max loss -500', () => {
  const r = analyzeLegs([longCall]);
  assert.equal(r.breakevens.length, 1);
  near(r.breakevens[0], 105);
  near(r.maxLoss, -500); // premium 5 x 100 shares
  assert.equal(r.maxProfit, Infinity); // slope +100 past the strike
  near(r.netPremium, -500);
});

test('bull call spread 100/110, debit 6 and credit 2: max profit 600, max loss -400, breakeven 104', () => {
  const r = analyzeLegs([
    { type: 'call', side: 'long', strike: 100, premium: 6, qty: 1 },
    { type: 'call', side: 'short', strike: 110, premium: 2, qty: 1 },
  ]);
  near(r.maxProfit, 600);
  near(r.maxLoss, -400);
  assert.equal(r.breakevens.length, 1);
  near(r.breakevens[0], 104);
  near(r.netPremium, -400);
});

test('covered call on 100 shares at 142.80 with 145 call at 2.35: breakeven 140.45, max profit 455, max loss -14045', () => {
  const r = analyzeLegs([stock100, coveredCallShort]);
  assert.equal(r.breakevens.length, 1);
  near(r.breakevens[0], 140.45);
  near(r.maxProfit, 455); // (145 - 142.80 + 2.35) x 100
  near(r.maxLoss, -14045); // stock to zero, premium kept: -14280 + 235
  near(r.netPremium, 235); // short call collects 2.35 x 100
  near(payoffAt([stock100, coveredCallShort], 145), 455);
});

test('naked short call: max profit is the premium and the loss is unlimited', () => {
  const r = analyzeLegs([shortCall]);
  near(r.maxProfit, 500);
  assert.equal(r.maxLoss, -Infinity);
  near(r.breakevens[0], 105);
});

test('multiplier off: long call K100 premium 5 risks 5 per unit', () => {
  const r = analyzeLegs([longCall], false);
  near(r.maxLoss, -5);
  near(r.breakevens[0], 105);
});

test('no legs gives flat zero results, never NaN', () => {
  const r = analyzeLegs([]);
  assert.equal(r.maxProfit, 0);
  assert.equal(r.maxLoss, 0);
  assert.equal(r.breakevens.length, 0);
  assert.equal(r.netPremium, 0);
  assert.ok(r.ys.every((y) => Number.isFinite(y)));
});

test('iron condor preset: four legs at 95, 90, 105, 110 for spot 100', () => {
  const legs = presetLegs('Iron condor', 100);
  assert.deepEqual(legs.map((l) => l.strike), [95, 90, 105, 110]);
});
