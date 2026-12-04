> **Archived draft (superseded 4 Dec 2026).** This first brief scoped 3 energy-efficiency initiatives, one period and one indicator. The build follows [Architecture v0.3](../Architecture.md) instead: 4 projects across 2026 Q1–Q4. This brief's key case, an initiative with no reported result shown as "Not assessable", is carried forward as GRID's missing outcome value (`null`, shown as "Not available", never zero). Kept for the record only; do not build from it.

---

Your capstone asks whether NETR initiatives are collectively contributing enough to Malaysia’s Net Zero 2050 pathway. **The MVP demonstrates one step toward answering that question: can a policy officer tell whether an initiative is delivering its intended outcome, rather than just progressing on schedule?**

# NETR Monitoring Dashboard MVP

## 1. Purpose: Who is it for, and what hurts today?

**Ms. Fatimah**, the Energy Division policy officer in your capstone persona, can see which NETR projects are on schedule, but implementation status alone does not tell her whether they are delivering their intended outcomes or where she needs to follow up.

The MVP helps her distinguish **an outcome shortfall** from **a gap in reporting** before the next NETR portfolio review. Those two situations need different follow-up: ask why the target was missed, or ask for the missing result.

## 2. Scope: What is in Version 1, and what is deliberately out?

**In:** One read-only dashboard page with **three illustrative energy-efficiency initiatives, one reporting period and one indicator: electricity savings against target (MWh)**. All three initiatives are on schedule, but one meets its outcome target, one falls short and one has no reported result. Build it in **TypeScript**, keep the code in **GitHub** and deploy the demo on **Vercel**.

**Out:** User accounts, data uploads, a database, live agency integrations, full NETR coverage, emissions modelling and any verdict on whether Malaysia is on track for Net Zero 2050. The demo data is clearly labelled as illustrative.

## 3. Functionality: What can Ms. Fatimah actually do?

- **As Ms. Fatimah, I can see delivery status alongside target and reported electricity savings, so that** I don’t mistake “on schedule” for “meeting the outcome target.”
- **As Ms. Fatimah, I can select an initiative to see why it was marked “Target met,” “Below target” or “Not assessable,” so that** I know whether to ask about a performance shortfall or request missing data.

**MVP success test:** Given three initiatives that are all on schedule, a policy officer can identify the two that need follow-up and explain why each needs a different response.

This keeps `brief.md` centred on **one person, one decision and one testable workflow**, without asking the prototype to answer the full capstone question.
