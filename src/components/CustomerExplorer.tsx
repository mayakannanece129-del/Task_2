import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CustomerRecord } from '../types/churn';
import {
  CHARGE_BRACKET_ORDER,
  CONTRACT_ORDER,
  getChargeBracket,
  getTenureGroup,
  PAYMENT_ORDER,
  PivotDimensionId,
  TENURE_ORDER,
} from '../utils/churnAnalytics';

export interface ActiveSegmentFilter {
  contract: string;
  tenure: string;
  payment: string;
  charges: string;
  churn: 'All' | 'Yes' | 'No';
}

interface CustomerExplorerProps {
  records: CustomerRecord[];
  filter: ActiveSegmentFilter;
  onChangeFilter: (next: ActiveSegmentFilter) => void;
}

const PAGE_SIZE = 12;

export const CustomerExplorer: React.FC<CustomerExplorerProps> = ({
  records,
  filter,
  onChangeFilter,
}) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (q && !r.customerID.toLowerCase().includes(q)) return false;
      if (filter.churn !== 'All' && r.Churn !== filter.churn) return false;
      if (filter.contract !== 'All' && r.Contract !== filter.contract) return false;
      if (filter.tenure !== 'All' && getTenureGroup(r.tenure) !== filter.tenure)
        return false;
      if (filter.payment !== 'All' && r.PaymentMethod !== filter.payment)
        return false;
      if (
        filter.charges !== 'All' &&
        getChargeBracket(r.MonthlyCharges) !== filter.charges
      )
        return false;
      return true;
    });
  }, [records, search, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasActiveFilters =
    search.trim() !== '' ||
    filter.churn !== 'All' ||
    filter.contract !== 'All' ||
    filter.tenure !== 'All' ||
    filter.payment !== 'All' ||
    filter.charges !== 'All';

  const resetFilters = () => {
    setSearch('');
    setPage(1);
    onChangeFilter({
      contract: 'All',
      tenure: 'All',
      payment: 'All',
      charges: 'All',
      churn: 'All',
    });
  };

  const updateField = (key: PivotDimensionId | 'churn', value: string) => {
    setPage(1);
    onChangeFilter({
      ...filter,
      [key]: value,
    });
  };

  const filteredChurnCount = useMemo(
    () => filtered.filter((r) => r.Churn === 'Yes').length,
    [filtered]
  );

  return (
    <section id="explorer" className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Customer Records Explorer
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Inspect underlying customer-level records. Showing{' '}
            <span className="font-mono tabular-nums font-medium text-slate-900">
              {filtered.length.toLocaleString()}
            </span>{' '}
            matching customers (
            <span className="font-mono tabular-nums font-medium text-red-700">
              {filtered.length > 0
                ? ((filteredChurnCount / filtered.length) * 100).toFixed(1)
                : '0.0'}
              %
            </span>{' '}
            churn rate).
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID..."
            aria-label="Search customer ID"
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <select
          value={filter.churn}
          onChange={(e) => updateField('churn', e.target.value)}
          aria-label="Filter by Churn status"
          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="All">Status: All</option>
          <option value="Yes">Churned Only (Yes)</option>
          <option value="No">Retained Only (No)</option>
        </select>

        <select
          value={filter.contract}
          onChange={(e) => updateField('contract', e.target.value)}
          aria-label="Filter by Contract type"
          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="All">Contract: All</option>
          {CONTRACT_ORDER.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filter.tenure}
          onChange={(e) => updateField('tenure', e.target.value)}
          aria-label="Filter by Tenure group"
          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="All">Tenure: All</option>
          {TENURE_ORDER.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={filter.payment}
          onChange={(e) => updateField('payment', e.target.value)}
          aria-label="Filter by Payment method"
          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="All">Payment: All</option>
          {PAYMENT_ORDER.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={filter.charges}
          onChange={(e) => updateField('charges', e.target.value)}
          aria-label="Filter by Monthly Charges tier"
          className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="All">Monthly Bill: All</option>
          {CHARGE_BRACKET_ORDER.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">Customer ID</th>
                <th className="py-2.5 px-4">Contract</th>
                <th className="py-2.5 px-4 text-right">Tenure</th>
                <th className="py-2.5 px-4">Payment Method</th>
                <th className="py-2.5 px-4">Internet</th>
                <th className="py-2.5 px-4 text-right">Monthly Bill</th>
                <th className="py-2.5 px-4 text-right">Total Charges</th>
                <th className="py-2.5 px-4 text-right">Churn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 px-4 text-center text-sm text-slate-500"
                  >
                    No customer records match the selected filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => (
                  <tr
                    key={row.customerID}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {row.customerID}
                    </td>
                    <td className="py-2.5 px-4 text-slate-800 whitespace-nowrap">
                      {row.Contract}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {row.tenure} mo
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {row.PaymentMethod}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {row.InternetService}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      ${row.MonthlyCharges.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      ${row.TotalCharges.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <span
                        className={
                          row.Churn === 'Yes'
                            ? 'text-xs font-semibold text-red-700'
                            : 'text-xs font-medium text-teal-700'
                        }
                      >
                        {row.Churn === 'Yes' ? 'Churned' : 'Retained'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div className="font-mono tabular-nums">
            Page {safePage} of {totalPages} · {filtered.length.toLocaleString()} records
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 bg-white border border-slate-200 rounded-md font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 bg-white border border-slate-200 rounded-md font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
