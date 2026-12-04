# Hero demo script

**Follows:** Architecture §14 · **Checked by:** `tests/e2e/hero-demo.spec.ts` (mouse) and `tests/e2e/keyboard.spec.ts` (keyboard only)
**Length:** about 3 minutes · **Data:** synthetic, 2026 Q4

Before you start: open the production URL (signed in to Vercel) in a fresh tab. Point out the banner: *"Illustrative capstone prototype. Not official NETR data."*

| Step | Do | Say / point to | Expected on screen |
|---|---|---|---|
| 1 | Open the app | "This is the quarterly review view for the pilot portfolio." | **Portfolio overview · 2026 Q4** (`#overview/2026-Q4`) |
| 2 | Read the four KPI cards | "Most projects are on schedule, but on schedule isn't the same as delivering." | **3 of 4** on schedule · **2 of 4** with an outcome gap or risk (1 below target, 1 at risk) · **0.82 of 1.00 MtCO₂e/yr (82% of demo target)**, 0.18 below the demo target, *Estimated* · **2 open** interventions |
| 3 | Under *Needs attention*, open the **Solar Pilot** alert (below target, 64 of 100 GWh) | "Let's see why the solar project falls short." | **Project performance · SOL** (`#projects/2026-Q4/SOL`), focus on the detail heading |
| 4 | Read the detail panel | "Built on time, but exporting only two-thirds of its target, because the grid connection it depends on is late." | **100 MW installed, on schedule** beside **64 of 100 GWh exported (64%), below target**; risk: grid access constraint; depends on **Grid Upgrade Pilot · Delayed · 95 days overdue** |
| 5 | Select **View intervention INT-SOL** | "The dashboard proposes a response, but a person decides." | **INT-SOL**: confirm the grid constraint with the operator; owner: project lead, working with grid operator; decision: Policy review lead (demo role); due **15 Jan 2027**; status **Open / proposed** |

## Optional extras (if time allows)

- **Earlier quarter:** choose **2026 Q2**. Project figures read "Not available for this period"; the trend still shows 0.40 of 0.50 (80%). Select **Go to latest period (2026 Q4)** to return.
- **The enabling project:** open **Grid Upgrade Pilot** (GRID). The feeder connection is 95 days overdue at the 31 Dec snapshot; emissions read "Not applicable (enabling project)", so GRID isn't counted twice.
- **Evidence:** every figure shows its source, result type, as-of date, confidence and validation status (all *unvalidated*, synthetic).
- **Keyboard:** the whole path above works with Tab and Enter only.

## What not to claim

- Not official data, targets or thresholds, and not a verdict on Net Zero 2050.
- The app doesn't approve, send or assign anything. *"Suggested actions for human review. Decisions are made outside this tool."*
