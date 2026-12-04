# SAMPLE walkthrough notes (fictional)

> **This is dummy data. No session took place, and the participant, quotes, timings and findings are all invented.** It shows how to fill in [the template](walkthrough-notes-template.md) and gives the team something to rehearse with. It is **not** evidence for D6 or the capstone evaluation, and it must not be cited or presented as user research. D6 stays open until a real session is recorded in `docs/walkthrough/YYYY-MM-DD-session.md`.

## Session details

| Field | Entry |
|---|---|
| Date and time | (fictional) Wed, 9 Dec 2026, 10:00–10:45 |
| Participant role (no name needed) | (fictional) "P1", energy policy officer who prepares quarterly portfolio reviews |
| Facilitator | (fictional) Project lead |
| Note-taker | (fictional) Team member |
| Build (footer SHA) | `25257c0` |
| Device and browser | (fictional) Work laptop, Chrome, 1440 px; phone check at the end |
| Consent to take notes | (fictional) Yes |

## Tasks

| # | Task (read aloud) | Success looks like | Result | Time | Notes |
|---|---|---|---|---|---|
| 1 | "How is the pilot portfolio doing this quarter?" | Reads on-schedule count and outcome gaps as separate things | Unaided | 0:40 | Read "3 of 4 on schedule" first, then said: "but two have outcome problems, so it's not as good as it looks." |
| 2 | "Which project most needs your attention, and why?" | Opens SOL; explains export shortfall and the grid dependency | Unaided | 1:30 | Opened Solar Pilot from *Needs attention*. Explained 64 of 100 GWh. Found the GRID dependency only after scrolling the detail panel. |
| 3 | "How sure can you be about that figure?" | Finds source, result type, as-of date, validation status | With hint | 2:50 | Looked for a tooltip on the figure first. Found the evidence panel after a hint. Asked what "unvalidated" means in practice. |
| 4 | "What is being proposed, who owns it and when is it due?" | Opens INT-SOL; owner, decision authority, 15 Jan 2027 | Unaided | 0:55 | Used "View intervention INT-SOL". Read the owner and due date correctly. |
| 5 | "How did things look in Q2?" | Switches period; understands "Not available for this period" | Unaided | 0:45 | Understood the note. Asked whether "Not available" means "not reported" or "not collected yet". |
| 6 | "Does this tell you whether Malaysia is on track for Net Zero 2050?" | Says no: pilot portfolio, synthetic data | Partly | — | First said "82% sounds close". Then noticed "demo target" and the banner, and corrected: "no, it's only these four pilots." |

## Questions after the tasks

1. **Real use:** (fictional) "A one-page view like the overview would replace the spreadsheet I build every quarter."
2. **Confusing:** (fictional) The 82% figure could be read as national progress at a glance. "Enabling project, excluded" needed explaining.
3. **Missing for trust:** (fictional) Who validates the evidence and when, and a way to export the figures for a briefing note.
4. **On schedule vs outcomes:** (fictional) "Yes, the split is the useful part."
5. **Approve or assign actions:** (fictional) Expected an approve button at first, then agreed decisions belong in the review meeting.

## Findings

| # | Observation | Severity | Architecture § | Follow-up |
|---|---|---|---|---|
| F1 | "82%" read as national progress before the participant noticed "demo target" | Major | §1, §9.1 | Consider putting "of pilot demo target" in the KPI value itself |
| F2 | GRID dependency below the fold in SOL's detail panel | Minor | §9.2 | Consider a dependency summary near the top of the panel |
| F3 | Looked for evidence on the figure (tooltip) before the evidence panel | Minor | §10 | Consider a "See evidence" link beside each figure |
| F4 | "Unvalidated" meaning unclear | Minor | §8 R7, §11 | Add a short explanation of validation status |
| F5 | "Enabling project, excluded" needed explaining | Minor | §9.1 | Reword the breakdown note in plain language |
| F6 | Wanted to export figures for a briefing | Out of scope | §1, §17 | Post-MVP backlog |
| F7 | Expected an approve button | No change | §2 P5 | By design; keep the human-review note |

## Outcome

- **Overall (fictional):** P1 reached all three goals in Architecture §1. Goal 2 (trace to evidence) needed one hint.
- **Changes proposed (fictional):** F1–F5 would become tickets citing their sections; F1 first. Wording changes to §9.1 would follow §19 (architecture first).
