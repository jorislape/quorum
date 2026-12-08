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
| Tools used | Next.js (App Router), TypeScript, Tailwind CSS, Vercel; Geist Sans, Geist Serif and Geist Mono fonts (editorial "evidence brief" design: paper, ink, one accent), Motion (animation) and NumberFlow (animated numbers). Charts are our own inline SVG - no chart library. No database, no auth, no AI calls. |

## How it works

1. **Set up the merger** - two company names, 4-8 participants (at least 2 per company, at least 1 leader), 6-8 practices. Limits are defined once in `lib/theory.ts` (`LIMITS`) and checked in `lib/validation.ts`, which gives a specific message, e.g. "Add one more participant from Brenner Software." Every practice has a named 1 and a named 5, so "culture" becomes measurable.
2. **Leaders predict** - leaders only, one at a time, before anyone scores: the two practices they expect to clash most, and their confidence 1-5. Sealed until the reveal.
3. **Everyone scores** - one person at a time, hidden from everyone else: how each practice works here today (1-5, both anchors shown), how much it matters (1-5), and the evidence behind the answer (certainty / risk / uncertainty).
4. **The read** - the clash map (practical headline, a dumbbell chart of where each company sits on every practice's own 1-5 scale, both companies' scores with their scale descriptions, share of the weighted gap, what the ratings were based on), the prediction check, the evidence condition, and one finding with an editable next step: an action, an owner (required) and a review date or trigger. Without an owner, "Write the record" moves focus to the Owner field with "Choose who will run this next step.", and Step 5 (opened directly or from a saved session) shows no record, chat copy or share link until an owner is chosen. Rule codes and thresholds sit in a collapsed "Why this result?" section.
5. **The record** - a one-pager with the same sentences as the read (finding, scores, prediction verdict, evidence, next step, owner, review, what not to integrate yet), acknowledgements per person, a plain-text copy for the group chat under 900 characters, and a share link.

Click **Load sample merger** for the demo: Kodas, a 20-person Lithuanian software company, acquired by Brenner Software, a German firm. Both leaders put "how deadlines are treated" in their top two with confidence 4. Deadlines did rank second, but neither leader predicted that decision approvals would rank first (72% of the weighted gap). Three switches on screen 4 show: clear evidence (a pilot on decision approvals), mostly assumed (ranking withheld, one cheap experiment instead, prediction verdict withheld) and spread out (no single winner).

## The engine

Every output comes from explicit rules in pure TypeScript. No AI anywhere.

- `lib/theory.ts` - every model name, definition, threshold and threshold label.
- `lib/scoring.ts` - gap = |mean A - mean B|, weighted clash = gap x mean importance, share = weighted clash / total. Evidence counts per practice. Missing data is `null` ("not scored"), never 0.
- `lib/decision.ts` - first match wins: **R0** not ready, **R3** too uncertain to rank, **R4** evidence-based finding, **R1** one clash dominates, **R2** broadly spread. Imports no UI.
- `components/` - renders. The finding card shows every rule checked and why ("why you got this result").

Thresholds: `MIN_PER_SIDE = 2`, `MIN_PRACTICES = 6` (changed from 5 so the engine matches the 6-8 practice setup), `CONCENTRATION = 40`, `MATERIAL_IMPORTANCE = 3.5`, `UNCERTAIN_MAJORITY = 50`.

R3 is checked before anything is ranked. Ties share a rank, both on the clash map and when leader predictions are checked ("ranked first" and "in the top two" are reported separately). R4 is checked before R1: a dominant clash (40%+ share, importance 3.5+) whose raters mostly tag it CERTAINTY or RISK (50%+) gets one committed action; a dominant clash with mixed evidence can only be named as the place to start (R1).

## The course model inside the app

| Model | Where the user sees it |
|---|---|
| Overconfidence | Screen 2: leaders seal a prediction and a confidence before any evidence. Screen 4 (b): each leader's picks against the actual ranking - whether they named the largest gap, and how many picks made the top two - with one verdict, repeated in the record and the chat copy. Withheld when the evidence is too uncertain to rank. |
| Groupthink | Screen 3: hidden, one-at-a-time scoring so the acquiring side's leaders cannot anchor the room. |
| Decisions under uncertainty | Screen 3: an evidence tag on every practice. Screen 4 (c): evidence counts with a flag at 50%+ uncertainty. |
| Hypotheses and cheap experiments | Screen 4 (a): when the top practice is mostly assumed (R3), the clash chart is replaced by one experiment with a hypothesis, a test and a success condition, which becomes the next step. |
| Evidence-based decisions | Screen 4 (a, d): what the ratings were based on ("1 cited evidence, 4 estimated from experience, and 1 was unsure"), and the R4 pilot that follows from it. |
| Escalation of commitment | Screen 4 (d) and Screen 5: every next step has an owner and an editable review date or trigger. |

## Run it locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

No environment variables, no API keys. State lives in React state and localStorage; the share link carries the whole merger as base64 JSON in the `?d=` query parameter.
