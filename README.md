# Quorum

**Challenge code: I3 - When two company cultures meet**

After a merger, two ways of working collide. Leaders decide quickly and confidently, and find out what the cultures clash on only later. Quorum helps a company find out early, with evidence, where two cultures will clash - before it costs too much.

**Live link:** https://quorum-beta-five.vercel.app

**Repository:** https://github.com/jorislape/quorum

| Field | |
|---|---|
| App name | Quorum |
| Problem area | Post-merger culture integration |
| User | Leaders and staff from two merging companies, on one shared screen |
| Problem | Leaders confidently assume where the cultures will clash, integrate on that assumption, and discover the real clash only once it is expensive. |
| Tools used | Next.js (App Router), TypeScript, Tailwind CSS, Vercel. No database, no auth, no AI calls. |

## How it works

1. **Set up the merger** - two company names, 3-8 people (side A or B, leader or staff), 6-8 practices. Every practice has a named 1 and a named 5, so "culture" becomes measurable.
2. **Leaders predict** - leaders only, one at a time, before anyone scores: the two practices they expect to clash most, and their confidence 1-5. Sealed until the reveal.
3. **Everyone scores** - one person at a time, hidden from everyone else: how each practice works here today (1-5, both anchors shown), how much it matters (1-5), and the evidence behind the answer (certainty / risk / uncertainty).
4. **The read** - the clash map, the overconfidence panel (predictions against the evidence), the evidence condition, and one finding.
5. **The record** - a one-pager, acknowledgements per person, a plain-text copy for the group chat, and a share link.

Click **Load sample merger** for the demo: Kodas, a 20-person Lithuanian software company, acquired by Brenner Software, a German firm. Both leaders predicted "how deadlines are treated" with confidence 4; the real clash is "how decisions get approved" at 72%. Three switches on screen 4 show R4 (evidence-based finding), R3 (the top practice is assumed, so the app refuses and issues an experiment) and R2 (gaps are flat).

## The engine

Every output comes from explicit rules in pure TypeScript. No AI anywhere.

- `lib/theory.ts` - every model name, definition, threshold and threshold label.
- `lib/scoring.ts` - gap = |mean A - mean B|, weighted clash = gap x mean importance, share = weighted clash / total. Evidence counts per practice. Missing data is `null` ("not scored"), never 0.
- `lib/decision.ts` - first match wins: **R0** not ready, **R3** too uncertain to rank, **R4** evidence-based finding, **R1** one clash dominates, **R2** broadly spread. Imports no UI.
- `components/` - renders. The finding card shows every rule checked and why ("why you got this result").

Thresholds: `MIN_PER_SIDE = 2`, `MIN_PRACTICES = 5`, `CONCENTRATION = 40`, `MATERIAL_IMPORTANCE = 3.5`, `UNCERTAIN_MAJORITY = 50`.

R3 is checked before anything is ranked. R4 is checked before R1: a dominant clash (40%+ share, importance 3.5+) whose raters mostly tag it CERTAINTY or RISK (50%+) gets one committed action; a dominant clash with mixed evidence can only be named as the place to start (R1).

## The course model inside the app

| Model | Where the user sees it |
|---|---|
| Overconfidence | Screen 2: leaders seal a prediction and a confidence before any evidence. Screen 4 (b): the overconfidence panel compares each prediction with the real clash and gives a verdict. |
| Groupthink | Screen 3: hidden, one-at-a-time scoring so the acquiring side's leaders cannot anchor the room. |
| Decisions under uncertainty | Screen 3: an evidence tag on every practice. Screen 4 (c): evidence counts with a flag at 50%+ uncertainty. |
| Hypotheses and cheap experiments | Screen 4 (d): when the top practice is assumed (R3), the app refuses to rank and issues one experiment with a hypothesis, a test and a success condition. |
| Evidence-based decisions | Screen 4 (d): the R4 finding names the evidence it rests on. |
| Escalation of commitment | Screen 4 (d) and Screen 5: an editable revisit trigger on every outcome. |

## Run it locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

No environment variables, no API keys. State lives in React state and localStorage; the share link carries the whole merger as base64 JSON in the `?d=` query parameter.
