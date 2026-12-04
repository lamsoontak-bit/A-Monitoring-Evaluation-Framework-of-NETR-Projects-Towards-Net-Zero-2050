import {
  INTERVENTION_STATUS_COUNT_LABELS,
  OUTCOME_LABELS,
  SCHEDULE_LABELS,
} from '../domain/format';
import type { InterventionStatus, OutcomeStatus, ScheduleStatus } from '../domain/types';
import styles from './StatusBadge.module.css';

export type Tone = 'ok' | 'warn' | 'bad' | 'na';

type Props =
  | { kind: 'schedule'; status: ScheduleStatus }
  | { kind: 'outcome'; status: OutcomeStatus }
  | { kind: 'intervention'; status: InterventionStatus; label?: string };

/** Icon shape + text + colour. Red ("bad") only for delayed (Architecture §12). */
const SCHEDULE: Record<ScheduleStatus, [string, Tone]> = {
  on_schedule: ['✓', 'ok'],
  at_risk: ['△', 'warn'],
  delayed: ['!', 'bad'],
  unknown: ['?', 'na'],
};
const OUTCOME: Record<OutcomeStatus, [string, Tone]> = {
  meets_target: ['✓', 'ok'],
  below_target: ['↓', 'warn'],
  at_risk: ['△', 'warn'],
  unknown: ['?', 'na'],
  not_applicable: ['–', 'na'],
};
const INTERVENTION: Record<InterventionStatus, [string, Tone]> = {
  open: ['●', 'warn'],
  in_review: ['◐', 'na'],
  closed: ['✓', 'ok'],
};

export function badgeParts(props: Props): { icon: string; tone: Tone; label: string } {
  switch (props.kind) {
    case 'schedule': {
      const [icon, tone] = SCHEDULE[props.status];
      return { icon, tone, label: SCHEDULE_LABELS[props.status] };
    }
    case 'outcome': {
      const [icon, tone] = OUTCOME[props.status];
      return { icon, tone, label: OUTCOME_LABELS[props.status] };
    }
    case 'intervention': {
      const [icon, tone] = INTERVENTION[props.status];
      return { icon, tone, label: props.label ?? INTERVENTION_STATUS_COUNT_LABELS[props.status] };
    }
  }
}

export function StatusBadge(props: Props) {
  const { icon, tone, label } = badgeParts(props);
  return (
    <span className={`${styles.badge} ${styles[tone]}`} data-tone={tone} data-kind={props.kind}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {label}
    </span>
  );
}
