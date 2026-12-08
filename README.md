# Quorum

**Challenge code: I2**

Quorum walks a remote, multilingual student start-up team through one big decision and produces a decision record everyone acknowledges. The team uses one shared screen (a call with screenshare) and takes turns.

**Live link:** _add the Vercel URL here_

| Field | |
|---|---|
| App name | Quorum |
| Problem area | Group decision-making in remote, international teams |
| User | A student start-up team working across countries and languages |
| Problem | Big decisions happen in a group chat: messages are misread, the loudest voice wins, quiet members are not heard, and disagreement turns into conflict. |
| Tools used | Next.js (App Router), TypeScript, Tailwind CSS, Vercel. No database, no auth, no AI calls. |

## How it works

1. **Classify** - programmed or nonprogrammed; the question; certainty / risk / uncertainty; a deadline shown in every member's local time.
2. **Set up** - 2-6 members, one devil's advocate, the four lenses, 2-4 options, 3-6 weighted criteria (must total 100%), then **lock criteria**.
3. **Independent scoring** - one member at a time, scores hidden from everyone else. Reveal only when all have submitted.
4. **The read** - decision matrix, expected value (or a refusal), where you actually disagree, the devil's advocate case, and one decision.
5. **Decision record** - a one-pager, per-member acknowledgements, a plain-text copy for the group chat, and a share link.

Click **Load sample decision** on the first screen for the demo: a team in Lithuania, Portugal, Poland and Germany deciding where to launch. Two switches on screen 4 move it between the three demo states: R1 (team split on "Speed to launch"), R4 (commit), and Uncertainty (expected value refused).

## The engine

Every output comes from explicit rules in pure TypeScript. No AI anywhere.

- `lib/theory.ts` - every model name, definition, threshold and threshold label.
- `lib/scoring.ts` - computes means, weighted totals, spreads, disagreement shares, expected value. Missing data is `null` ("not scored"), never 0.
- `lib/decision.ts` - applies the rules, first match wins: **R0** not ready, **R1** settle the criterion first, **R2** criteria do not discriminate, **R3** commit provisionally, **R4** commit. Imports no UI.
- `components/` - renders. The decision card shows which rules were checked and why ("why you got this result").

Thresholds: `CLEAR_MARGIN = 15`, `TIE_BAND = 7`, `CONCENTRATION = 40`, `MATERIAL_WEIGHT = 20`, `MIN_MEMBERS = 2`, `MIN_CRITERIA = 3`. A lead between 7% and 15% is real but not clear, so it is handled as R3 (commit provisionally, confirm the lead first).

## The course model inside the app

| Model | Where the user sees it |
|---|---|
| Programmed vs nonprogrammed decisions | Screen 1 (a): two cards with definitions. Programmed stops the flow: write the rule, name an owner, finish. |
| Certainty, risk and uncertainty | Screen 1 (c); the condition chip in the header; Screen 3 (probability inputs shown / hidden / disabled); Screen 4 (b). |
| Expected value | Screen 4 (b): probability x payoff with the arithmetic visible under risk; "Not applicable" under certainty; a refusal panel under uncertainty. |
| The four lenses (Bolman & Deal's four frames) | Screen 2 (b): four cards, 0/4 progress, each needs a one-line answer before scoring. |
| Weighted decision matrix | Screen 2 (d, e): weights must total 100%, criteria locked before scoring. Screen 4 (a): matrix and diverging bar chart. |
| Groupthink | Screen 3: hidden, independent scoring, one member at a time, with the definition as caption. |
| Devil's advocate | Screen 2 (a): role assigned. Screen 4 (d): required case of 80+ characters; the decision stays blurred until it is filed. |
| Escalation of commitment | Screen 4 (e) and Screen 5: an editable escalation trigger with a number or date, on every outcome. |

## Run it locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

No environment variables, no API keys. State lives in React state and localStorage; the share link carries the whole decision as base64 JSON in the `?d=` query parameter.
