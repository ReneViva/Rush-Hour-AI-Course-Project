import { formatNumber } from '../../solver/algorithms';

export type ChartSeries = { id: string; label: string };

/** Round an axis maximum up to a clean value: a power of ten on a log axis, else 1, 2, 4 or 8 × 10ⁿ (quarter ticks stay round). */
function niceCeiling(value: number, logScale: boolean) {
  const power = 10 ** Math.floor(Math.log10(value));
  if (logScale) return value <= power ? power : power * 10;
  const step = [1, 2, 4, 8, 10].find((factor) => value <= factor * power) ?? 10;
  return step * power;
}

/**
 * Grouped bar chart in plain SVG. Colors come from CSS classes per series,
 * and every bar has a text title, so the numbers stay available without color.
 */
export function BarChart({ figure, title, description, groups, series, value, logScale = false, unit = '', digits = 0 }: {
  /** Figure number shown in the caption. */
  figure: string;
  title: string;
  description: string;
  groups: readonly string[];
  series: readonly ChartSeries[];
  value(group: string, series: string): number | null;
  logScale?: boolean;
  unit?: string;
  digits?: number;
}) {
  const width = 640, height = 300, left = 58, right = 12, top = 16, bottom = 34;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const values = groups.flatMap((group) => series.map(({ id }) => value(group, id) ?? 0));
  const peak = niceCeiling(Math.max(...values, logScale ? 10 : 0.1), logScale);
  const logPeak = Math.log10(peak);
  const scale = (v: number) => logScale ? plotHeight * Math.log10(Math.max(v, 1)) / logPeak : plotHeight * v / peak;
  const ticks = logScale
    ? Array.from({ length: Math.round(logPeak) + 1 }, (_, power) => 10 ** power)
    : [0, 0.25, 0.5, 0.75, 1].map((fraction) => peak * fraction);
  const slot = plotWidth / groups.length;
  const bar = (slot * 0.78) / series.length;

  return (
    <figure className="bar-chart">
      <figcaption><strong>{title}</strong> <span><span className="figure-number">Fig. {figure}</span>{description}</span></figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}. ${description} Mean values per tier are in the results table.`}>
        {ticks.map((tick) => {
          const y = top + plotHeight - scale(tick);
          return <g key={tick} className="bar-chart-grid">
            <line x1={left} x2={left + plotWidth} y1={y} y2={y} />
            <text x={left - 8} y={y + 4} textAnchor="end">{formatNumber(tick, tick < 10 && !logScale ? digits : 0)}</text>
          </g>;
        })}
        {groups.map((group, groupIndex) => {
          const x0 = left + groupIndex * slot + slot * 0.11;
          return <g key={group}>
            {series.map(({ id, label }, seriesIndex) => {
              const v = value(group, id);
              if (v === null) return null;
              const h = scale(v);
              return <rect key={id} className={`bar-chart-bar algorithm-fill--${id}`} x={x0 + seriesIndex * bar}
                y={top + plotHeight - h} width={Math.max(bar - 3, 1)} height={h} rx={2}>
                <title>{`${group}, ${label}: ${formatNumber(v, digits)}${unit}`}</title>
              </rect>;
            })}
            <text className="bar-chart-label" x={left + groupIndex * slot + slot / 2} y={height - 12} textAnchor="middle">{group}</text>
          </g>;
        })}
        <line className="bar-chart-axis" x1={left} x2={left + plotWidth} y1={top + plotHeight} y2={top + plotHeight} />
      </svg>
      <ul className="chart-legend" aria-hidden="true">
        {series.map(({ id, label }) => <li key={id}><span className={`algorithm-key algorithm-key--${id}`} />{label}</li>)}
      </ul>
    </figure>
  );
}
