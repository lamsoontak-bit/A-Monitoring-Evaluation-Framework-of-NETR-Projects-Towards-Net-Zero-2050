# Walkthrough notes: representative user session

**Required by:** Architecture §13 (manual walkthrough) and decision D6 · **Copy this file** to `docs/walkthrough/YYYY-MM-DD-session.md` for each session.

## Session details

| Field | Entry |
|---|---|
| Date and time | |
| Participant role (no name needed) | e.g. Energy Division policy officer preparing a quarterly review |
| Facilitator | |
| Note-taker | |
| Build (footer SHA) | |
| Device and browser | |
| Consent to take notes | Yes / No |

Remind the participant before starting: the data is synthetic, the app is a prototype, and we are testing the dashboard, not them.

## Tasks

Ask each task without pointing to the answer. Record whether they finished it unaided, with a hint, or not at all.

| # | Task (read aloud) | Success looks like | Result | Time | Notes |
|---|---|---|---|---|---|
| 1 | "How is the pilot portfolio doing this quarter?" | Reads on-schedule count and outcome gaps as separate things | | | |
| 2 | "Which project most needs your attention, and why?" | Opens SOL; explains export shortfall and the grid dependency | | | |
| 3 | "How sure can you be about that figure?" | Finds source, result type, as-of date, validation status | | | |
| 4 | "What is being proposed, who owns it and when is it due?" | Opens INT-SOL; owner, decision authority, 15 Jan 2027 | | | |
| 5 | "How did things look in Q2?" | Switches period; understands "Not available for this period" | | | |
| 6 | "Does this tell you whether Malaysia is on track for Net Zero 2050?" | Says no: pilot portfolio, synthetic data | | | |

## Questions after the tasks

1. What, if anything, would you use this for in a real quarterly review?
2. What was confusing or easy to misread?
3. What is missing that you would need before trusting it?
4. Is the line between "on schedule" and "delivering outcomes" clear?
5. Would you expect the app to let you approve or assign actions? (It deliberately doesn't.)

## Findings

| # | Observation | Severity (blocker / major / minor) | Architecture § | Follow-up |
|---|---|---|---|---|
| | | | | |

## Outcome

- Overall: did the participant reach the three goals in Architecture §1 (on schedule vs outcomes, trace to evidence, find the response)?
- Changes proposed (each becomes a ticket citing a section; architecture changes follow §19):
