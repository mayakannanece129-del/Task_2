import React, { useState } from 'react';
import { DatasetAnalytics, GroupPivotRow } from '../types/churn';

interface ChurnChartsProps {
  analytics: DatasetAnalytics;
  onSelectCategory?: (dimension: 'contract' | 'tenure' | 'payment' | 'charges', category: string) => void;
}

interface TooltipData {
  category: string;
  churnRate: number;
  churnedCustomers: number;
  totalCustomers: number;
  shareOfAllChurn: number;
  monthlyRevenueAtRisk: number;
}

function VerticalBarChart({
  title,
  subtitle,
  xAxisLabel,
  yAxisLabel,
  rows,
  overallChurnRate,
  showTrendLine = false,
  dimension,
  onSelectCategory,
}: {
  title: string;
  subtitle: string;
  xAxisLabel: string;
  yAxisLabel: string;
  rows: GroupPivotRow[];
  overallChurnRate: number;
  showTrendLine?: boolean;
  dimension: 'contract' | 'tenure' | 'charges';
  onSelectCategory?: (dimension: 'contract' | 'tenure' | 'payment' | 'charges', category: string) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 540;
  const height = 310;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 64;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxRate = Math.max(55, Math.ceil(Math.max(...rows.map((r) => r.churnRate), overallChurnRate) / 10) * 10);
  const yTicks = [0, 15, 30, 45, 60].filter((t) => t <= maxRate + 5);
  const topTick = yTicks[yTicks.length - 1] || 60;

  const yPos = (rate: number) => padTop + plotH - (rate / topTick) * plotH;
  const barSlotW = plotW / Math.max(rows.length, 1);
  const barW = Math.min(62, barSlotW * 0.56);

  const benchmarkY = yPos(overallChurnRate);

  const activeRow: TooltipData | null =
    hoveredIdx !== null && rows[hoveredIdx] ? rows[hoveredIdx] : null;

  const trendPoints = rows
    .map((r, i) => {
      const cx = padLeft + i * barSlotW + barSlotW / 2;
      const cy = yPos(r.churnRate);
      return `${cx},${cy}`;
    })
    .join(' ');

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 tracking-tight">
            {title}
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="text-right shrink-0">
          {activeRow ? (
            <div className="text-xs font-mono tabular-nums text-slate-700">
              <span className="font-semibold text-slate-900">{activeRow.category}</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="text-rose-700 font-semibold">
                {activeRow.churnRate.toFixed(1)}%
              </span>
              <div className="text-[11px] text-slate-500">
                {activeRow.churnedCustomers.toLocaleString()} / {activeRow.totalCustomers.toLocaleString()} churned
              </div>
            </div>
          ) : (
            <div className="text-xs font-mono tabular-nums text-slate-500">
              Avg baseline: <span className="text-slate-800 font-medium">{overallChurnRate.toFixed(1)}%</span>
            </div>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[400px]"
          role="img"
          aria-label={title}
        >
          {/* Horizontal gridlines & Y-axis ticks */}
          {yTicks.map((tick) => {
            const y = yPos(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth={tick === 0 ? 1.25 : 1}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Y-axis title */}
          <text
            x={16}
            y={padTop + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${padTop + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            {yAxisLabel}
          </text>

          {/* Overall churn rate benchmark line */}
          <line
            x1={padLeft}
            y1={benchmarkY}
            x2={width - padRight}
            y2={benchmarkY}
            stroke="#64748B"
            strokeWidth={1.25}
            strokeDasharray="4 4"
          />
          <text
            x={width - padRight - 2}
            y={benchmarkY - 6}
            textAnchor="end"
            className="fill-slate-600 text-[10px] font-mono"
          >
            Overall {overallChurnRate.toFixed(1)}%
          </text>

          {/* Bars */}
          {rows.map((row, idx) => {
            const cx = padLeft + idx * barSlotW + barSlotW / 2;
            const x = cx - barW / 2;
            const y = yPos(row.churnRate);
            const barH = Math.max(2, padTop + plotH - y);
            const isHighRisk = row.churnRate > overallChurnRate + 5;
            const isHovered = hoveredIdx === idx;
            const fillColor = isHighRisk
              ? isHovered
                ? '#B91C1C'
                : '#DC2626'
              : row.churnRate >= overallChurnRate - 4
                ? isHovered
                  ? '#1D4ED8'
                  : '#2563EB'
                : isHovered
                  ? '#0F766E'
                  : '#0D9488';

            return (
              <g
                key={row.category}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => onSelectCategory?.(dimension, row.category)}
              >
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={fillColor}
                  opacity={hoveredIdx !== null && !isHovered ? 0.65 : 1}
                />
                <text
                  x={cx}
                  y={y - 7}
                  textAnchor="middle"
                  className="fill-slate-900 text-[11.5px] font-mono font-semibold"
                >
                  {row.churnRate.toFixed(1)}%
                </text>
                <text
                  x={cx}
                  y={padTop + plotH + 18}
                  textAnchor="middle"
                  className="fill-slate-800 text-[11.5px] font-medium"
                >
                  {row.category}
                </text>
                <text
                  x={cx}
                  y={padTop + plotH + 33}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  n={row.totalCustomers.toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Optional trend line across tenure cohorts */}
          {showTrendLine && rows.length > 1 && (
            <g pointerEvents="none">
              <polyline
                fill="none"
                stroke="#0F172A"
                strokeWidth={1.75}
                points={trendPoints}
              />
              {rows.map((r, i) => (
                <circle
                  key={r.category}
                  cx={padLeft + i * barSlotW + barSlotW / 2}
                  cy={yPos(r.churnRate)}
                  r={3.5}
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth={2}
                />
              ))}
            </g>
          )}

          {/* X-axis title */}
          <text
            x={padLeft + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            {xAxisLabel}
          </text>
        </svg>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" aria-hidden="true" />
            Above avg risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-teal-600 inline-block" aria-hidden="true" />
            Below avg risk
          </span>
        </div>
        <span>Click any bar to inspect customer records</span>
      </div>
    </div>
  );
}

function HorizontalPaymentChart({
  rows,
  overallChurnRate,
  onSelectCategory,
}: {
  rows: GroupPivotRow[];
  overallChurnRate: number;
  onSelectCategory?: (dimension: 'contract' | 'tenure' | 'payment' | 'charges', category: string) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const sortedRows = [...rows].sort((a, b) => b.churnRate - a.churnRate);

  const width = 540;
  const height = 310;
  const padLeft = 178;
  const padRight = 56;
  const padTop = 26;
  const padBottom = 56;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxRate = Math.max(55, Math.ceil(Math.max(...sortedRows.map((r) => r.churnRate), overallChurnRate) / 10) * 10);
  const xTicks = [0, 15, 30, 45, 60].filter((t) => t <= maxRate + 5);
  const topTick = xTicks[xTicks.length - 1] || 60;

  const xPos = (rate: number) => padLeft + (rate / topTick) * plotW;
  const rowSlotH = plotH / Math.max(sortedRows.length, 1);
  const barH = Math.min(30, rowSlotH * 0.56);
  const benchmarkX = xPos(overallChurnRate);

  const activeRow = hoveredIdx !== null ? sortedRows[hoveredIdx] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 tracking-tight">
            03. Churn Rate by Payment Method
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Manual electronic checks carry nearly 3× the churn of auto-pay channels
          </p>
        </div>
        <div className="text-right shrink-0">
          {activeRow ? (
            <div className="text-xs font-mono tabular-nums text-slate-700">
              <span className="font-semibold text-slate-900">{activeRow.churnRate.toFixed(1)}%</span>
              <div className="text-[11px] text-slate-500">
                {activeRow.churnedCustomers.toLocaleString()} / {activeRow.totalCustomers.toLocaleString()} churned
              </div>
            </div>
          ) : (
            <div className="text-xs font-mono tabular-nums text-slate-500">
              Avg baseline: <span className="text-slate-800 font-medium">{overallChurnRate.toFixed(1)}%</span>
            </div>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[400px]"
          role="img"
          aria-label="Churn Rate by Payment Method"
        >
          {/* Vertical gridlines & X-axis ticks */}
          {xTicks.map((tick) => {
            const x = xPos(tick);
            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + plotH}
                  stroke="#E2E8F0"
                  strokeWidth={tick === 0 ? 1.25 : 1}
                />
                <text
                  x={x}
                  y={padTop + plotH + 18}
                  textAnchor="middle"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Overall baseline vertical line */}
          <line
            x1={benchmarkX}
            y1={padTop}
            x2={benchmarkX}
            y2={padTop + plotH}
            stroke="#64748B"
            strokeWidth={1.25}
            strokeDasharray="4 4"
          />
          <text
            x={benchmarkX}
            y={padTop - 8}
            textAnchor="middle"
            className="fill-slate-600 text-[10px] font-mono"
          >
            Overall {overallChurnRate.toFixed(1)}%
          </text>

          {/* Horizontal bars */}
          {sortedRows.map((row, idx) => {
            const cy = padTop + idx * rowSlotH + rowSlotH / 2;
            const y = cy - barH / 2;
            const barW = Math.max(4, xPos(row.churnRate) - padLeft);
            const isHighRisk = row.churnRate > overallChurnRate + 5;
            const isHovered = hoveredIdx === idx;
            const fillColor = isHighRisk
              ? isHovered
                ? '#B91C1C'
                : '#DC2626'
              : isHovered
                ? '#0F766E'
                : '#0D9488';

            return (
              <g
                key={row.category}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => onSelectCategory?.('payment', row.category)}
              >
                <text
                  x={padLeft - 10}
                  y={cy - 1}
                  textAnchor="end"
                  className="fill-slate-800 text-[11.5px] font-medium"
                >
                  {row.category}
                </text>
                <text
                  x={padLeft - 10}
                  y={cy + 13}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {row.churnedCustomers.toLocaleString()} churned / {row.totalCustomers.toLocaleString()}
                </text>

                <rect
                  x={padLeft}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={fillColor}
                  opacity={hoveredIdx !== null && !isHovered ? 0.65 : 1}
                />
                <text
                  x={padLeft + barW + 8}
                  y={cy + 4}
                  textAnchor="start"
                  className="fill-slate-900 text-[11.5px] font-mono font-semibold"
                >
                  {row.churnRate.toFixed(1)}%
                </text>
              </g>
            );
          })}

          {/* Y-axis label */}
          <text
            x={14}
            y={padTop + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${padTop + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Payment Method
          </text>

          {/* X-axis label */}
          <text
            x={padLeft + plotW / 2}
            y={height - 10}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Customer Churn Rate (%)
          </text>
        </svg>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>
          Auto-pay methods average{' '}
          <strong className="text-slate-800 font-mono">
            {(
              sortedRows
                .filter((r) => r.category.includes('automatic'))
                .reduce((acc, r) => acc + r.churnedCustomers, 0) /
              Math.max(
                1,
                sortedRows
                  .filter((r) => r.category.includes('automatic'))
                  .reduce((acc, r) => acc + r.totalCustomers, 0)
              ) *
              100
            ).toFixed(1)}
            %
          </strong>{' '}
          churn
        </span>
        <span>Click any bar to inspect customer records</span>
      </div>
    </div>
  );
}

export const ChurnCharts: React.FC<ChurnChartsProps> = ({
  analytics,
  onSelectCategory,
}) => {
  return (
    <section id="charts" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Visual Churn Comparisons Across Key Segments
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Four analytical charts highlighting the sharpest churn rate disparities across contracts, tenure, billing channels, and price tiers.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          Dashed line = {analytics.overallChurnRate.toFixed(1)}% overall churn baseline
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VerticalBarChart
          title="01. Churn Rate by Contract Type"
          subtitle="Month-to-month plans exhibit 15× the churn rate of two-year contracts"
          xAxisLabel="Contract Type"
          yAxisLabel="Churn Rate (%)"
          rows={analytics.byContract}
          overallChurnRate={analytics.overallChurnRate}
          dimension="contract"
          onSelectCategory={onSelectCategory}
        />

        <VerticalBarChart
          title="02. Churn Rate by Tenure Group"
          subtitle="Cancellation risk drops sharply after customers pass the first 12 months"
          xAxisLabel="Customer Tenure Group"
          yAxisLabel="Churn Rate (%)"
          rows={analytics.byTenure}
          overallChurnRate={analytics.overallChurnRate}
          showTrendLine
          dimension="tenure"
          onSelectCategory={onSelectCategory}
        />

        <HorizontalPaymentChart
          rows={analytics.byPayment}
          overallChurnRate={analytics.overallChurnRate}
          onSelectCategory={onSelectCategory}
        />

        <VerticalBarChart
          title="04. Churn Rate by Monthly Charges Bracket"
          subtitle={`Churned customers pay $${analytics.avgMonthlyChargeChurned.toFixed(2)}/mo vs. $${analytics.avgMonthlyChargeRetained.toFixed(2)}/mo retained`}
          xAxisLabel="Monthly Charge Tier (USD)"
          yAxisLabel="Churn Rate (%)"
          rows={analytics.byMonthlyCharges}
          overallChurnRate={analytics.overallChurnRate}
          dimension="charges"
          onSelectCategory={onSelectCategory}
        />
      </div>
    </section>
  );
};
