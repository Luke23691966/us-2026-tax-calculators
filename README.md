# LedgerKit v1.3 — 10 calculators across 11 pages

[Open the calculator hub](https://luke23691966.github.io/us-2026-tax-calculators/) to compare business structures, plan retirement contributions, estimate quarterly taxes, compare job offers or plan a loan payoff. No sign-up required.

- [S-Corp vs LLC](https://luke23691966.github.io/us-2026-tax-calculators/scorp-vs-llc.html) — See how salary and annual fees affect estimated tax savings.
- [Solo 401(k) vs SEP IRA](https://luke23691966.github.io/us-2026-tax-calculators/solo-401k-vs-sep-ira.html) — Compare contributions and tax savings by age and business type.
- [Quarterly estimated tax](https://luke23691966.github.io/us-2026-tax-calculators/quarterly-tax.html) — Estimate quarterly payments and the percentage to reserve from each invoice.
- [BRRRR analyzer](https://luke23691966.github.io/us-2026-tax-calculators/brrrr-analyzer.html) — Compare monthly cash flow and cash left in a rental before and after refinancing.
- [W-2 vs 1099](https://luke23691966.github.io/us-2026-tax-calculators/w2-vs-1099.html) — Compare annual take-home pay and find the hourly rate that replaces salary after tax plus the employer match.
- [Mortgage refinance and PMI](https://luke23691966.github.io/us-2026-tax-calculators/mortgage-refi-pmi.html) — Compare P&I savings and closing costs with the change in equity at sale. Model extra payments and the 80% LTV milestone separately.
- [Debt snowball vs avalanche](https://luke23691966.github.io/us-2026-tax-calculators/debt-snowball-vs-avalanche.html) — Compare four debts under fixed minimums, smallest balance first and highest APR first. Unpaid balances at the 600-month limit display as 600+ months.
- [Schedule C](https://luke23691966.github.io/us-2026-tax-calculators/schedule-c-profit-tax-reserve.html) — Estimate net profit, set aside a share for taxes and see what remains after owner draws.
- [Airbnb / STR](https://luke23691966.github.io/us-2026-tax-calculators/airbnb-str-profit.html) — Compare annual cash flow from short-term stays and a long-term lease on the same property.
- [Renovation bids](https://luke23691966.github.io/us-2026-tax-calculators/renovation-budget-bid-comparison.html) — Compare three bids on the same scope and see how change orders affect your contingency reserve.

## 2026 IRS and SSA assumptions

The [calculation code](./js/calculators.js) applies federal tax brackets and standard deductions of $16,100 for single filers and $32,200 for joint filers. It uses a $184,500 Social Security wage base, a $24,500 employee 401(k) deferral limit and a $72,000 annual contribution limit before eligible catch-ups. These simplified estimates are for planning only.

## Sharing and privacy

Calculations run in your browser with no analytics, tracking scripts, cookies or external libraries. **Copy scenario link** puts the current inputs in the URL. Anyone with the link can see those values, and opening it can leave them in browser history and server logs. **Reset example** restores defaults and clears the query from the current address.

[Optional Excel workbooks](https://luke901.gumroad.com/)

## Local use

Serve the repository over HTTP with `python3 -m http.server 8000` and open [localhost:8000](http://localhost:8000/). Run `node --test tests/*.test.mjs` with Node.js 24. No build step is required.
