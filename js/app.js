// UI wiring for Options Payoff Diagram.
import { $, money, kpis, table, rowEditor, readForm, onInput, ready } from './ui.js';
import { lineChart } from './chart.js';
import { analyzeLegs, payoffAt, presetLegs } from './calc.js';

const DEFAULT_LEGS = [
  { type: 'stock', side: 'long', strike: 0, premium: 142.8, qty: 100 },
  { type: 'call', side: 'short', strike: 145, premium: 2.35, qty: 1 },
];

const editor = rowEditor($('#legs'), {
  columns: [
    { key: 'type', label: 'Type', type: 'select', options: [['call', 'Call'], ['put', 'Put'], ['stock', 'Stock']] },
    { key: 'side', label: 'Side', type: 'select', options: [['long', 'Long'], ['short', 'Short']] },
    { key: 'strike', label: 'Strike', type: 'number', min: 0 },
    { key: 'premium', label: 'Premium or entry', type: 'number', min: 0 },
    { key: 'qty', label: 'Qty', type: 'number', min: 0 },
  ],
  rows: DEFAULT_LEGS,
  blank: { type: 'call', side: 'long', strike: 100, premium: 0, qty: 1 },
  addLabel: '+ Add leg',
  onChange: () => render(),
});

$('#preset').addEventListener('change', (e) => {
  editor.set(presetLegs(e.target.value, readForm($('#inputs')).spot));
});

function render() {
  const f = readForm($('#inputs'));
  const legs = editor.get();
  const r = analyzeLegs(legs, f.mult);
  const profit = r.maxProfit === Infinity ? 'Unlimited' : money(r.maxProfit);
  const loss = r.maxLoss === -Infinity ? 'Unlimited' : money(0 - r.maxLoss); // shown as a positive amount
  const be = r.breakevens.length ? r.breakevens.map((x) => money(x)).join(', ') : 'None';

  kpis($('#kpis'), [
    { label: 'Max profit', value: profit, tone: 'good' },
    { label: 'Max loss', value: loss, tone: 'bad' },
    { label: 'Breakeven at expiry', value: be, tone: 'main' },
    { label: 'Net premium received', value: money(r.netPremium) },
  ]);

  $('#verdict').textContent = legs.length
    ? `At expiry the position makes ${profit === 'Unlimited' ? 'unlimited profit' : profit + ' at most'} and loses ${loss === 'Unlimited' ? 'without limit' : loss + ' at most'}.`
    : 'Add a leg or load a preset to see the payoff.';

  lineChart($('#chart'), {
    labels: r.xs,
    series: [{ name: 'Profit or loss at expiry', data: r.ys }],
    x: (v) => money(Number(v), 0),
    y: (v) => money(v, 0),
  });

  // Payoff at each breakeven, each strike and the spot price: where the curve bends.
  const keys = [...new Set([f.spot, ...r.breakevens, ...legs.filter((l) => l.type !== 'stock').map((l) => Number(l.strike))])]
    .filter((x) => Number.isFinite(x) && x > 0)
    .sort((a, b) => a - b);
  table($('#table'), ['Price at expiry', 'Profit or loss'],
    keys.map((x) => [money(x), money(payoffAt(legs, x, f.mult))]),
    { num: [0, 1] });
}

onInput($('#inputs'), render);
render();
ready();
