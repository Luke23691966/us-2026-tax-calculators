# LedgerKit v1.1 — Free 2026 US tax and rental calculators

[Open the calculator hub](https://luke23691966.github.io/us-2026-tax-calculators/) to compare business structures, plan retirement contributions, estimate quarterly taxes, or model a rental refinance. No sign-up required.

- [S-Corp vs LLC](https://luke23691966.github.io/us-2026-tax-calculators/scorp-vs-llc.html) — See how salary and annual fees affect estimated tax savings.
- [Solo 401(k) vs SEP IRA](https://luke23691966.github.io/us-2026-tax-calculators/solo-401k-vs-sep-ira.html) — Compare contributions and tax savings by age and business type.
- [Quarterly estimated tax](https://luke23691966.github.io/us-2026-tax-calculators/quarterly-tax.html) — Estimate quarterly payments and the percentage to reserve from each invoice.
- [BRRRR analyzer](https://luke23691966.github.io/us-2026-tax-calculators/brrrr-analyzer.html) — Compare monthly cash flow and cash left in a rental before and after refinancing.

## 2026 IRS and SSA assumptions

The [calculation code](./js/calculators.js) applies federal tax brackets and standard deductions of $16,100 for single filers and $32,200 for joint filers. It uses a $184,500 Social Security wage base, a $24,500 employee 401(k) deferral limit and a $72,000 annual contribution limit before eligible catch-ups. These simplified estimates are for planning only.

## Sharing and privacy

Calculations run in your browser with no analytics, tracking scripts, cookies or external libraries. **Copy scenario link** puts the current inputs in the URL. Anyone with the link can see those values, and opening it can leave them in browser history and server logs. **Reset example** restores defaults and clears the query from the current address.

[Optional Excel workbooks](https://luke901.gumroad.com/)

## Local use

Serve the repository over HTTP with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000/). Run `node --test tests/*.test.mjs` with Node.js 24. No build step is required.
