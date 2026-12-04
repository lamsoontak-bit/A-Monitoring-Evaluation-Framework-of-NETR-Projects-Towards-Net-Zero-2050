// T16 acceptance: Policy Interventions renders the selector's view-model (Architecture §9.3).
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { getBundledSeed } from '../../src/domain/bundledSeed';
import { selectInterventions } from '../../src/domain/selectors';
import { PolicyInterventions } from '../../src/views/PolicyInterventions/PolicyInterventions';

const seed = getBundledSeed();
const html = (el: ReactElement) => renderToStaticMarkup(el);
const text = (el: ReactElement) => html(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

describe('Q4 queue (artboard 5)', () => {
  const el = <PolicyInterventions vm={selectInterventions(seed, '2026-Q4', null)} />;
  const t = text(el);
  const out = html(el);

  it('status counts: Open 2 · In review 0 · Closed 0', () => {
    expect(t).toContain('Open 2 In review 0 Closed 0');
    expect(t).toContain('Two proposed responses await review, both due 15 Jan 2027');
  });

  it('each card: trigger, evidence with values, rule check, action, owner, authority, due date, status, follow-up', () => {
    expect(t).toContain('INT-SOL · Outcome below target');
    expect(t).toContain('Higher-is-better outcome below 90% of a positive, comparable period target (OUTCOME_BELOW_90)');
    expect(t).toContain('64 of 100 GWh = 64% of target · reported 31 Dec 2026 · unvalidated (SOL-Q4-EXP)');
    expect(t).toContain('INT-GRID · Critical milestone overdue');
    expect(t).toContain('Solar feeder connection planned 27 Sep 2026, not complete: 95 days overdue · at 31 Dec 2026 (GRID-M3)');
    expect(t.match(/Rule check Rule check confirms trigger/g)).toHaveLength(2);
    expect(t.match(/Decision authority Policy review lead \(demo role\)/g)).toHaveLength(2);
    expect(t.match(/Follow-up due 15 Jan 2027/g)).toHaveLength(2);
    expect(t.match(/Open \/ proposed/g)).toHaveLength(2);
    expect(t).toContain('Action owner Project lead, working with grid operator');
    expect(t).toContain('How follow-up is verified Operator confirmation of available export capacity');
  });

  it('permanent human-review note; nothing creates, sends or approves anything (P5)', () => {
    expect(t).toContain('Suggested actions for human review. Decisions are made outside this tool.');
    expect(out).not.toMatch(/<button|<form|<input|<select|<textarea/);
  });

  it('each card links back to its project', () => {
    expect(out).toContain('href="#projects/2026-Q4/SOL"');
    expect(out).toContain('href="#projects/2026-Q4/GRID"');
  });

  it('summary warning note', () => {
    expect(t).toContain('does not open a third intervention');
  });
});

describe('selection and earlier periods', () => {
  it('the selected card is marked', () => {
    const out = html(<PolicyInterventions vm={selectInterventions(seed, '2026-Q4', 'INT-GRID')} />);
    expect(out).toMatch(/<article[^>]*aria-labelledby="card-INT-GRID"[^>]*aria-current="true"/);
  });

  it('Q2: no counts, no cards', () => {
    const t = text(<PolicyInterventions vm={selectInterventions(seed, '2026-Q2', null)} />);
    expect(t).toContain('No review records for 2026 Q2');
    expect(t).toContain('Not available for this period');
    expect(t).not.toContain('INT-');
  });
});
