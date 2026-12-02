# Options Payoff Diagram

Build any multi-leg options strategy and see the payoff at expiry, breakevens and max risk.

**Live demo: [essa-shakeel.github.io/options-payoff-diagram/](https://essa-shakeel.github.io/options-payoff-diagram/)**

[![Options Payoff Diagram screenshot](assets/preview.png)](https://essa-shakeel.github.io/options-payoff-diagram/)

[![tests](https://github.com/Essa-Shakeel/options-payoff-diagram/actions/workflows/test.yml/badge.svg)](https://github.com/Essa-Shakeel/options-payoff-diagram/actions/workflows/test.yml) ![license: MIT](https://img.shields.io/badge/license-MIT-blue) ![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen)

Tool #44 of **[Finance 100](https://github.com/Essa-Shakeel/finance-100)**: 100 free, open-source money tools by [Essa Shakeel](https://www.essashakeel.com). Category: Investing.

## Features

- Builds calls, puts and stock legs, long or short, with a contract multiplier switch
- Preset strategies: covered call, protective put, spreads, straddle, strangle, iron condor and butterfly
- Payoff chart at expiry with a zero line
- Breakevens, max profit, max loss and net premium, with unlimited sides flagged
- Saves your legs in the browser

## How it works

Each option leg pays `max(S - K, 0)` for a call or `max(K - S, 0)` for a put at expiry, minus its premium. Profit per leg is `sign x qty x 100 x (payoff - premium)`. Breakevens are found where the summed curve crosses zero, and max profit or loss is read from the curve, with a side marked unlimited when the curve keeps rising or falling past the last strike.

The full method, assumptions and limits are on the page under **How it works**.

## Run it locally

No build step and no dependencies. It is plain HTML, CSS and JavaScript modules.

```bash
git clone https://github.com/Essa-Shakeel/options-payoff-diagram.git
cd options-payoff-diagram
npx serve .            # or: python -m http.server 8000
```

Then open the URL it prints. Browsers block JavaScript modules on `file://`, so you need a local server rather than double-clicking `index.html`.

## Tests

```bash
node --test "test/*.test.mjs"
```

All the math lives in `js/calc.js` as pure functions with unit tests in `test/`. `js/app.js` connects them to the page, and GitHub Actions runs the tests on every push.

```
index.html        page and inputs
js/calc.js        the finance math (pure, tested)
js/app.js         UI wiring
js/fin.js         shared finance helpers (PMT, NPV, IRR, ...)
js/ui.js          formatting, forms, CSV, local storage
js/chart.js       tiny canvas charts, no libraries
test/             node:test unit tests
```

## Privacy

Everything runs in your browser. No accounts, no tracking, no server: nothing you type leaves your device.

## Disclaimer

This is an educational tool, not financial, tax, legal or investment advice. Check the results against official sources or a qualified professional before you make decisions.

## Contributing

Issues and pull requests are welcome. Keep the zero-dependency approach and add a test for any change to `js/calc.js`.

## License

[MIT](LICENSE) © 2026 [Essa Shakeel](https://www.essashakeel.com)
