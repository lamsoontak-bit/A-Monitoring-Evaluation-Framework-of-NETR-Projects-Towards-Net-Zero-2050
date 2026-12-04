import { useId } from 'react';
import type { TrendRow } from '../domain/selectors';
import styles from './TrendChart.module.css';

interface Props {
  rows: readonly TrendRow[];
  /** Plain-language summary read before the chart (Architecture §12). */
  summary: string;
  unitText: string;
}

const W = 640;
const H = 280;
const M = { top: 20, right: 116, bottom: 36, left: 48 };

/**
 * Hand-built SVG line chart (D3 decision): estimate vs demo target, shortfall shaded, selected
 * period marked. Always the whole portfolio, unfiltered (§9.1). The same figures follow in a
 * table, so nothing is shown only as a picture.
 */
export function TrendChart({ rows, summary, unitText }: Props) {
  const id = useId();
  const values = rows.flatMap((r) => [r.value, r.target]).filter((v): v is number => v !== null);
  const rawMax = Math.max(0.25, ...values);
  const step = rawMax > 1.5 ? 0.5 : rawMax > 0.75 ? 0.5 : 0.25;
  const yMax = Math.ceil(rawMax / step) * step;
  const x = (i: number) => M.left + (rows.length < 2 ? 0 : ((W - M.left - M.right) * i) / (rows.length - 1));
  const y = (v: number) => H - M.bottom - ((H - M.top - M.bottom) * v) / yMax;
  const ticks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);

  const both = rows.map((r, i) => ({ r, i })).filter(({ r }) => r.value !== null && r.target !== null);
  const shortfall =
    both.length > 1
      ? [
          ...both.map(({ r, i }) => `${x(i)},${y(r.value as number)}`),
          ...[...both].reverse().map(({ r, i }) => `${x(i)},${y(r.target as number)}`),
        ].join(' ')
      : null;
  const line = (key: 'value' | 'target') =>
    rows
      .map((r, i) => (r[key] === null ? null : `${x(i)},${y(r[key] as number)}`))
      .filter((p): p is string => p !== null)
      .join(' ');
  const selectedIndex = rows.findIndex((r) => r.selected);
  const last = rows[rows.length - 1];
  const lastIndex = rows.length - 1;

  return (
    <figure className={styles.figure}>
      <p id={`${id}-summary`} className={styles.summary}>
        {summary}
      </p>
      <p className={styles.caption}>
        Annualised rate estimate at each quarter end, {unitText}. Do not add quarters together. Whole portfolio,
        unfiltered.
      </p>
      <ul className={styles.legend} aria-hidden="true">
        <li>
          <span className={styles.keyEstimate} /> Estimate
        </li>
        <li>
          <span className={styles.keyTarget} /> Demo target
        </li>
        <li>
          <span className={styles.keyGap} /> Shortfall
        </li>
      </ul>
      <svg
        className={styles.svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-labelledby={`${id}-summary`}
        data-testid="trend-chart"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line className={styles.grid} x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} />
            <text className={styles.tick} x={M.left - 8} y={y(t) + 4} textAnchor="end">
              {t.toFixed(2)}
            </text>
          </g>
        ))}
        {shortfall ? <polygon className={styles.gap} points={shortfall} data-testid="trend-shortfall" /> : null}
        {selectedIndex >= 0 ? (
          <line
            className={styles.selectedLine}
            x1={x(selectedIndex)}
            x2={x(selectedIndex)}
            y1={M.top - 6}
            y2={H - M.bottom}
            data-testid="trend-selected"
          />
        ) : null}
        <polyline className={styles.target} points={line('target')} />
        <polyline className={styles.estimate} points={line('value')} />
        {rows.map((r, i) => (
          <g key={r.periodId} data-period={r.periodId}>
            {r.target !== null ? (
              <circle className={styles.targetDot} cx={x(i)} cy={y(r.target)} r={r.selected ? 5 : 3.5} />
            ) : null}
            {r.value !== null ? (
              <circle className={styles.estimateDot} cx={x(i)} cy={y(r.value)} r={r.selected ? 7 : 4.5} />
            ) : null}
            <text
              className={r.selected ? styles.axisSelected : styles.axis}
              x={x(i)}
              y={H - 12}
              textAnchor={i === 0 ? 'start' : i === lastIndex ? 'end' : 'middle'}
            >
              {i === 0 ? r.label : r.label.replace(/^\d{4} /, '')}
            </text>
          </g>
        ))}
        {last && last.target !== null ? (
          <text className={styles.endLabel} x={x(lastIndex) + 12} y={y(last.target) + 4}>
            Demo target {last.targetText}
          </text>
        ) : null}
        {last && last.value !== null ? (
          <text className={styles.endLabelEstimate} x={x(lastIndex) + 12} y={y(last.value) + 16}>
            Estimate {last.valueText}
          </text>
        ) : null}
      </svg>
      <TrendTable rows={rows} />
    </figure>
  );
}

/** The chart's data as a table (Architecture §10). */
export function TrendTable({ rows }: { rows: readonly TrendRow[] }) {
  return (
    <details className={styles.details}>
      <summary>Show chart data as a table</summary>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col" className={styles.num}>
              Estimate
            </th>
            <th scope="col" className={styles.num}>
              Demo target
            </th>
            <th scope="col" className={styles.num}>
              Attainment
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.periodId} aria-current={r.selected ? 'true' : undefined} className={r.selected ? styles.sel : undefined}>
              <th scope="row">{r.label}</th>
              <td className={styles.num}>{r.valueText}</td>
              <td className={styles.num}>{r.targetText}</td>
              <td className={styles.num}>{r.percentText}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
