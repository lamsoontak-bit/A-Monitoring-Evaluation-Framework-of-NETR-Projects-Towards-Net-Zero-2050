import type { ReactNode } from 'react';
import { STATE_TEXT } from '../domain/format';
import styles from './ValueOrState.module.css';

export type ValueState = 'value' | 'not_available' | 'not_applicable' | 'unknown' | 'missing_evidence';

const DEFAULT_TEXT: Record<Exclude<ValueState, 'value'>, string> = {
  not_available: STATE_TEXT.notAvailable,
  not_applicable: STATE_TEXT.notApplicableEnabling,
  unknown: STATE_TEXT.unknown,
  missing_evidence: STATE_TEXT.missingEvidence,
};

interface Props {
  state: ValueState;
  /** The value, shown when state is "value". */
  children?: ReactNode;
  /** Override the default wording, e.g. "Not available for this period". */
  text?: string;
}

/**
 * Shows a value, or one of four distinct states with different wording and style
 * (Architecture §10, §11). A missing value is never shown as zero.
 */
export function ValueOrState({ state, children, text }: Props) {
  if (state === 'value') return <>{children}</>;
  return (
    <span className={`${styles.state} ${styles[state]}`} data-state={state}>
      {text ?? DEFAULT_TEXT[state]}
    </span>
  );
}
