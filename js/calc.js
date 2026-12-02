// Options payoff at expiry for a set of legs. Pure math: no DOM, unit-tested in Node.
import { round2 } from './fin.js';

/** Shares per listed equity option contract. */
export const CONTRACT = 100;

const signOf = (leg) => (leg.side === 'short' ? -1 : 1);

/**
 * Profit or loss at expiry of one leg when the underlying finishes at s.
 * Option legs: `premium` is paid per share, `qty` is contracts. Stock legs: `premium` is the
 * entry price per share, `qty` is shares, and no multiplier applies.
 */
export function legValue(leg, s, mult = CONTRACT) {
  const q = Math.max(0, Number(leg.qty) || 0);
  const prem = Math.max(0, Number(leg.premium) || 0);
  const sign = signOf(leg);
  if (leg.type === 'stock') return sign * q * (s - prem);
  const k = Number(leg.strike) || 0;
  const intrinsic = leg.type === 'put' ? Math.max(k - s, 0) : Math.max(s - k, 0);
  return sign * q * mult * (intrinsic - prem);
}

/** Total profit or loss of all legs at underlying price s. */
export function payoffAt(legs, s, multiplier = true) {
  const mult = multiplier ? CONTRACT : 1;
  return (legs || []).reduce((t, l) => t + legValue(l, s, mult), 0);
}

// Uniform grid from 0 to 1.6x the highest strike or entry price, plus every strike, so
// kinks (and therefore max profit, max loss and breakevens) fall exactly on a point.
function grid(legs) {
  const refs = legs.map((l) => (l.type === 'stock' ? Number(l.premium) : Number(l.strike)) || 0);
  const top = Math.max(10, 1.6 * Math.max(0, ...refs));
  const xs = new Set([0, top]);
  for (let i = 1; i < 200; i++) xs.add((top * i) / 200);
  refs.forEach((r) => r > 0 && xs.add(r));
  return [...xs].sort((a, b) => a - b);
}

/**
 * Payoff curve plus summary numbers.
 * Returns xs/ys (the curve), breakevens, maxProfit and maxLoss (Infinity or -Infinity when the
 * curve keeps rising or falling past the last strike), and netPremium (cash received, negative
 * when you pay). Stock legs do not count toward netPremium.
 */
export function analyzeLegs(legs, multiplier = true) {
  const list = (legs || []).filter((l) => l && l.type);
  const xs = grid(list);
  const ys = xs.map((s) => payoffAt(list, s, multiplier));
  const breakevens = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const y0 = ys[i], y1 = ys[i + 1];
    if ((y0 < 0 && y1 >= 0) || (y0 >= 0 && y1 < 0)) {
      const x = xs[i] + ((0 - y0) * (xs[i + 1] - xs[i])) / (y1 - y0);
      if (!breakevens.length || Math.abs(x - breakevens[breakevens.length - 1]) > 1e-9) breakevens.push(round2(x));
    }
  }
  // Beyond the last strike the curve is a straight line; its slope says whether a side is open-ended.
  const n = xs.length, eps = 1e-9;
  const slope = (ys[n - 1] - ys[n - 2]) / (xs[n - 1] - xs[n - 2]);
  const mult = multiplier ? CONTRACT : 1;
  const netPremium = list.reduce((t, l) => (l.type === 'stock' ? t : t - signOf(l) * (Math.max(0, Number(l.qty) || 0) * mult * (Math.max(0, Number(l.premium) || 0)))), 0);
  return {
    xs,
    ys,
    breakevens,
    maxProfit: slope > eps ? Infinity : Math.max(...ys),
    maxLoss: slope < -eps ? -Infinity : Math.min(...ys),
    netPremium,
  };
}

const at = (s, m) => Math.round(s * m);
const px = (s, m) => round2(s * m);
const opt = (type, side, strike, premium, qty = 1) => ({ type, side, strike, premium, qty });
const stock = (cost, qty) => ({ type: 'stock', side: 'long', strike: 0, premium: cost, qty });

/** Preset builders. Strikes are rounded to whole dollars from the spot price; premiums are rough
 *  fractions of spot, meant as a starting point to edit. */
export const PRESETS = {
  'Long call': (s) => [opt('call', 'long', at(s, 1), px(s, 0.03))],
  'Covered call': (s) => [stock(s, 100), opt('call', 'short', at(s, 1.02), px(s, 0.015))],
  'Protective put': (s) => [stock(s, 100), opt('put', 'long', at(s, 0.95), px(s, 0.02))],
  'Bull call spread': (s) => [opt('call', 'long', at(s, 1), px(s, 0.03)), opt('call', 'short', at(s, 1.05), px(s, 0.012))],
  Straddle: (s) => [opt('call', 'long', at(s, 1), px(s, 0.03)), opt('put', 'long', at(s, 1), px(s, 0.028))],
  Strangle: (s) => [opt('call', 'long', at(s, 1.03), px(s, 0.015)), opt('put', 'long', at(s, 0.97), px(s, 0.014))],
  'Iron condor': (s) => [
    opt('put', 'short', at(s, 0.95), px(s, 0.012)),
    opt('put', 'long', at(s, 0.9), px(s, 0.005)),
    opt('call', 'short', at(s, 1.05), px(s, 0.012)),
    opt('call', 'long', at(s, 1.1), px(s, 0.005)),
  ],
  Butterfly: (s) => [opt('call', 'long', at(s, 0.95), px(s, 0.055)), opt('call', 'short', at(s, 1), px(s, 0.03), 2), opt('call', 'long', at(s, 1.05), px(s, 0.01))],
};

/** Legs for a named preset at spot price s. Unknown names fall back to a long call. */
export function presetLegs(name, spot) {
  const build = PRESETS[name] || PRESETS['Long call'];
  return build(Math.max(0, Number(spot) || 0));
}
