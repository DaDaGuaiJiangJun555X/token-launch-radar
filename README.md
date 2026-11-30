[![Token Radar bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/DaDaGuaiJiangJun555X/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/DaDaGuaiJiangJun555X/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01)

# Token Launch Radar

Which protocol's token would be worth the most? This radar reads a sealed snapshot of
758 DeFi protocols, finds the ones that record no token yet, ranks 200 of them by an implied
value built only from the snapshot's own figures, and gives each one a concrete farm plan.
It is an entry for the [make.fun bounty "Build the best token launch radar"](https://make.fun/bounty/token-radar-01).

## The model (radar-2)

```
implied = TVL × 0.22 × (1 + growth × 0.6) × maturity × breadth × drawdown
```

- **Base.** TVL × 0.22: a token is worth a fraction of the value already locked in the protocol.
- **Growth.** Seven-day TVL change, clamped to −60%…+120%, weighted 0.6.
- **Maturity.** 0.55 + age ÷ 1460 days × 0.45: the longer a protocol has run with no token,
  the more overdue its launch. Unknown age counts as 365 days.
- **Breadth.** 1 + 0.03 per extra chain (up to four): value spread across chains is worth more.
- **Drawdown.** × 0.9 when the week fell more than 25%: capital leaving discounts the value.

The board covers all 40 protocols on the snapshot's watchlist, plus the 160 largest
pre-token protocols below the watchlist floor. Protocols whose token already trades are kept
apart and shown with the market's own capitalisation, never mixed into the ranking. No
protocol name is ever special-cased: the same function scores every row.

An implied value is this radar's claim, never a prediction that a token will launch.

## The dashboard

`dashboard/` is a static page with no network: the ranked board, a detail view for every
protocol (model breakdown plus farm plan), search, category and chain filters, sorting, and a
live-token view. Open `dashboard/index.html` with the generated `data.js` beside it.

## Run it

Node.js 22.18 or later, standard library only, nothing to install:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

`main.ts` reads the snapshot, writes the ranked board to `out/board.json`, the dashboard's
data to `out/data.js`, copies `dashboard/` and `screenshots/` to `out/`, and writes
`out/dossier.json` with the vendored make.fun library. Two runs write the same bytes.

## Layout

- `main.ts` — the runner: snapshot in, board + data + dashboard + dossier out.
- `lib/model.ts` — the radar-2 model, the farm plans, and the snapshot parser.
- `vendor/makefun-board.ts` — make.fun's dossier library (vendored, unchanged).
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`.
- `screenshots/` — the board, a detail view, and a filtered view.

## License

MIT — see [LICENSE](LICENSE).
