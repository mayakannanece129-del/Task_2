import React, { useMemo, useState } from 'react';
import { CustomerRecord, DatasetAnalytics, GroupPivotRow } from '../types/churn';
import {
  computeCrossTab,
  getDimensionLabel,
  PivotDimensionId,
} from '../utils/churnAnalytics';

interface PivotTablesSectionProps {
  records: CustomerRecord[];
  analytics: DatasetAnalytics;
  onFilterSegment?: (dimension: PivotDimensionId, value: string) => void;
}

const DIMENSION_TABS: { id: PivotDimensionId | 'all'; label: string }[] = [
  { id: 'all', label: 'All 4 Group-Bys' },
  { id: 'contract', label: 'Contract Type' },
  { id: 'tenure', label: 'Tenure Group' },
  { id: 'payment', label: 'Payment Method' },
  { id: 'charges', label: 'Monthly Charges' },
];

function SinglePivotTable({
  title,
  dimension,
  rows,
  analytics,
  onFilterSegment,
}: {
  title: string;
  dimension: PivotDimensionId;
  rows: GroupPivotRow[];
  analytics: DatasetAnalytics;
  onFilterSegment?: (dimension: PivotDimensionId, value: string) => void;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <span className="text-xs text-slate-500 font-mono tabular-nums">
          {rows.length} groups · N={analytics.totalCustomers.toLocaleString()}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
              <th className="py-2.5 px-5">{title}</th>
              <th className="py-2.5 px-4 text-right">Customers</th>
              <th className="py-2.5 px-4 text-right">Retained</th>
              <th className="py-2.5 px-4 text-right">Churned</th>
              <th className="py-2.5 px-4 text-right">Churn Rate</th>
              <th className="py-2.5 px-4 text-right">Share of Churn</th>
              <th className="py-2.5 px-4 text-right">Avg Bill</th>
              <th className="py-2.5 px-5 text-right">Monthly Rev at Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rows.map((row) => {
              const isElevated = row.churnRate > analytics.overallChurnRate + 4;
              const isSafe = row.churnRate < analytics.overallChurnRate - 4;
              return (
                <tr
                  key={row.category}
                  onClick={() => onFilterSegment?.(dimension, row.category)}
                  className="hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <td className="py-2.5 px-5 font-medium text-slate-900 whitespace-nowrap">
                    {row.category}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.totalCustomers.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {row.retainedCustomers.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 font-medium">
                    {row.churnedCustomers.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    <span
                      className={
                        isElevated
                          ? 'text-red-700 font-semibold'
                          : isSafe
                            ? 'text-teal-700 font-semibold'
                            : 'text-slate-800 font-medium'
                      }
                    >
                      {row.churnRate.toFixed(2)}%
                    </span>
                    <span className="ml-1.5 text-[11px] text-slate-500">
                      {isElevated ? 'High' : isSafe ? 'Low' : 'Mid'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.shareOfAllChurn.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    ${row.avgMonthlyCharge.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-900">
                    ${Math.round(row.monthlyRevenueAtRisk).toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t border-slate-200 text-xs font-semibold text-slate-900">
              <td className="py-2.5 px-5">Total / Overall</td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                {analytics.totalCustomers.toLocaleString()}
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                {analytics.retainedCustomers.toLocaleString()}
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                {analytics.churnedCustomers.toLocaleString()}
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                {analytics.overallChurnRate.toFixed(2)}%
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                100.0%
              </td>
              <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                ${analytics.avgMonthlyChargeAll.toFixed(2)}
              </td>
              <td className="py-2.5 px-5 text-right font-mono tabular-nums">
                ${Math.round(analytics.monthlyRevenueAtRisk).toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

export const PivotTablesSection: React.FC<PivotTablesSectionProps> = ({
  records,
  analytics,
  onFilterSegment,
}) => {
  const [activeTab, setActiveTab] = useState<PivotDimensionId | 'all'>('all');
  const [rowDim, setRowDim] = useState<PivotDimensionId>('contract');
  const [colDim, setColDim] = useState<PivotDimensionId>('tenure');

  const crossTab = useMemo(
    () => computeCrossTab(records, rowDim, colDim),
    [records, rowDim, colDim]
  );

  const allTables: {
    id: PivotDimensionId;
    title: string;
    rows: GroupPivotRow[];
  }[] = [
    { id: 'contract', title: 'Contract Type', rows: analytics.byContract },
    { id: 'tenure', title: 'Tenure Group', rows: analytics.byTenure },
    { id: 'payment', title: 'Payment Method', rows: analytics.byPayment },
    { id: 'charges', title: 'Monthly Charges Tier', rows: analytics.byMonthlyCharges },
  ];

  const visibleTables = allTables.filter(
    (t) => activeTab === 'all' || t.id === activeTab
  );

  return (
    <section id="pivots" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Pivot Tables &amp; Group-By Breakdown
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Segmented customer volume, churn rate, share of cancellations, and monthly revenue at risk. Click any row to filter the customer explorer below.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Pivot table dimension filter"
        >
          {DIMENSION_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {visibleTables.map((tbl) => (
          <SinglePivotTable
            key={tbl.id}
            title={tbl.title}
            dimension={tbl.id}
            rows={tbl.rows}
            analytics={analytics}
            onFilterSegment={onFilterSegment}
          />
        ))}
      </div>

      {/* 2D Cross-Tab Pivot Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              2-Dimensional Cross-Tab Pivot Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare compound risk across any two customer attributes simultaneously
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-600">
              <span className="whitespace-nowrap">Rows:</span>
              <select
                value={rowDim}
                onChange={(e) => {
                  const next = e.target.value as PivotDimensionId;
                  if (next === colDim) {
                    setColDim(rowDim);
                  }
                  setRowDim(next);
                }}
                className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {(['contract', 'tenure', 'payment', 'charges'] as PivotDimensionId[]).map(
                  (d) => (
                    <option key={d} value={d}>
                      {getDimensionLabel(d)}
                    </option>
                  )
                )}
              </select>
            </label>

            <label className="flex items-center gap-2 text-slate-600">
              <span className="whitespace-nowrap">Columns:</span>
              <select
                value={colDim}
                onChange={(e) => {
                  const next = e.target.value as PivotDimensionId;
                  if (next === rowDim) {
                    setRowDim(colDim);
                  }
                  setColDim(next);
                }}
                className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {(['contract', 'tenure', 'payment', 'charges'] as PivotDimensionId[]).map(
                  (d) => (
                    <option key={d} value={d}>
                      {getDimensionLabel(d)}
                    </option>
                  )
                )}
              </select>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-5 whitespace-nowrap">
                  {crossTab.rowDimensionLabel} \ {crossTab.colDimensionLabel}
                </th>
                {crossTab.colKeys.map((ck) => (
                  <th key={ck} className="py-2.5 px-4 text-right whitespace-nowrap">
                    {ck}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {crossTab.rowKeys.map((rk) => (
                <tr key={rk}>
                  <td className="py-3 px-5 font-medium text-slate-900 whitespace-nowrap bg-slate-50/40">
                    {rk}
                  </td>
                  {crossTab.colKeys.map((ck) => {
                    const cell = crossTab.cells[rk]?.[ck];
                    if (!cell || cell.total === 0) {
                      return (
                        <td
                          key={ck}
                          className="py-3 px-4 text-right font-mono tabular-nums text-slate-400"
                        >
                          —
                        </td>
                      );
                    }
                    const rate = cell.churnRate;
                    const cellTint =
                      rate >= 45
                        ? 'bg-red-50 text-red-800'
                        : rate >= 30
                          ? 'bg-amber-50/70 text-amber-900'
                          : rate <= 12
                            ? 'bg-teal-50/60 text-teal-900'
                            : 'bg-white text-slate-800';
                    return (
                      <td
                        key={ck}
                        className={`py-3 px-4 text-right font-mono tabular-nums ${cellTint}`}
                      >
                        <div className="font-semibold text-[13px]">
                          {rate.toFixed(1)}%
                        </div>
                        <div className="text-[11px] opacity-75">
                          {cell.churned}/{cell.total}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
