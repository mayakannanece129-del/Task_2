import React, { useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { ChurnCharts } from './components/ChurnCharts';
import { ChurnDriversAndRecommendations } from './components/ChurnDriversAndRecommendations';
import { ActiveSegmentFilter, CustomerExplorer } from './components/CustomerExplorer';
import { ExportReportModal } from './components/ExportReportModal';
import { PivotTablesSection } from './components/PivotTablesSection';
import { datasetToCsv, DEFAULT_TELCO_DATASET } from './data/telcoDataset';
import { CustomerRecord } from './types/churn';
import {
  analyzeDataset,
  parseTelcoCsv,
  PivotDimensionId,
} from './utils/churnAnalytics';

const DEFAULT_META = {
  sourceName: 'IBM / Kaggle Telco Customer Churn',
  sourceCitation:
    'Public "Telco Customer Churn" benchmark dataset (IBM Sample Data Sets / Kaggle, N = 7,043)',
  isCustomUpload: false,
};

export default function App() {
  const [records, setRecords] = useState<CustomerRecord[]>(DEFAULT_TELCO_DATASET);
  const [meta, setMeta] = useState(DEFAULT_META);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);

  const [captureRates, setCaptureRates] = useState<Record<string, number>>({
    'rec-contract': 25,
    'rec-tenure': 20,
    'rec-payment': 30,
    'rec-charges': 20,
  });

  const [explorerFilter, setExplorerFilter] = useState<ActiveSegmentFilter>({
    contract: 'All',
    tenure: 'All',
    payment: 'All',
    charges: 'All',
    churn: 'All',
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const analytics = useMemo(
    () => analyzeDataset(records, meta),
    [records, meta]
  );

  const handleUploadCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    try {
      const text = await file.text();
      const parsed = parseTelcoCsv(text);
      if (parsed.error) {
        setUploadError(parsed.error);
      } else {
        setRecords(parsed.records);
        setMeta({
          sourceName: file.name,
          sourceCitation: `Uploaded CSV file: ${file.name} (${parsed.records.length.toLocaleString()} records)`,
          isCustomUpload: true,
        });
        setExplorerFilter({
          contract: 'All',
          tenure: 'All',
          payment: 'All',
          charges: 'All',
          churn: 'All',
        });
      }
    } catch {
      setUploadError('Unable to read the selected CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetDataset = () => {
    setUploadError(null);
    setRecords(DEFAULT_TELCO_DATASET);
    setMeta(DEFAULT_META);
    setExplorerFilter({
      contract: 'All',
      tenure: 'All',
      payment: 'All',
      charges: 'All',
      churn: 'All',
    });
  };

  const handleDownloadSampleCsv = () => {
    const csv = datasetToCsv(records);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.isCustomUpload ? meta.sourceName : 'telecom_customers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDrillDownSegment = (
    dimension: PivotDimensionId,
    category: string
  ) => {
    setExplorerFilter({
      contract: dimension === 'contract' ? category : 'All',
      tenure: dimension === 'tenure' ? category : 'All',
      payment: dimension === 'payment' ? category : 'All',
      charges: dimension === 'charges' ? category : 'All',
      churn: 'All',
    });
    const el = document.getElementById('explorer');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ChurnLens
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Primary sections"
          >
            <a
              href="#overview"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#pivots"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Pivot Tables
            </a>
            <a
              href="#charts"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Charts
            </a>
            <a
              href="#drivers"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Top Factors
            </a>
            <a
              href="#recommendations"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Retention Plan
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export Report
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-14">
        {/* Hero & Workspace Dataset Toolbar */}
        <section id="overview" className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                <span>Source: {analytics.sourceName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {analytics.totalCustomers.toLocaleString()} customers
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {analytics.churnedCustomers.toLocaleString()} cancelled
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
                Telecom Customer Churn Analysis &amp; Retention Strategy
              </h1>
              <p className="text-base text-slate-600 leading-relaxed">
                Identify which subscriber cohorts cancel, quantify the revenue impact across contract, tenure, billing, and price tiers, and model practical interventions to keep them.
              </p>
            </div>

            {/* Dataset Controls in Workspace Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleUploadCsv}
                className="hidden"
                aria-label="Upload telecom customers CSV file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-slate-500" />
                Upload CSV
              </button>

              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                Download CSV
              </button>

              {meta.isCustomUpload && (
                <button
                  type="button"
                  onClick={handleResetDataset}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Benchmark
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-800 text-sm px-4 py-3 rounded-lg"
            >
              {uploadError}
            </div>
          )}

          {/* 4-Column Executive KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Overall Churn Rate
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="text-3xl font-mono font-semibold tabular-nums text-red-700">
                  {analytics.overallChurnRate.toFixed(2)}%
                </span>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {analytics.churnedCustomers.toLocaleString()} / {analytics.totalCustomers.toLocaleString()}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-600">
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {analytics.retainedCustomers.toLocaleString()}
                </span>{' '}
                retained ({(100 - analytics.overallChurnRate).toFixed(2)}%)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Monthly Revenue Lost
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-mono font-semibold tabular-nums text-slate-900">
                  ${Math.round(analytics.monthlyRevenueAtRisk).toLocaleString()}
                </span>
                <span className="text-xs text-slate-500">/ mo</span>
              </div>
              <div className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
                ${Math.round(analytics.annualRevenueAtRisk).toLocaleString()} annualized recurring loss
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Avg Monthly Bill Gap
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-mono font-semibold tabular-nums text-slate-900">
                  ${analytics.avgMonthlyChargeChurned.toFixed(2)}
                </span>
                <span className="text-xs text-slate-500">churned avg</span>
              </div>
              <div className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
                +${(analytics.avgMonthlyChargeChurned - analytics.avgMonthlyChargeRetained).toFixed(2)} higher than retained (${analytics.avgMonthlyChargeRetained.toFixed(2)})
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">
                Median Lifecycle Exposure
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-mono font-semibold tabular-nums text-slate-900">
                  {analytics.avgTenureChurned.toFixed(1)} mo
                </span>
                <span className="text-xs text-slate-500">churned avg</span>
              </div>
              <div className="mt-2 text-xs text-slate-600 font-mono tabular-nums">
                vs. {analytics.avgTenureRetained.toFixed(1)} mo average tenure for retained
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2">
            <span>Dataset citation: {analytics.sourceCitation}</span>
            <span>
              Tip: Upload your own <code className="font-mono text-slate-700">telecom_customers.csv</code> above to recalculate all pivots and charts live.
            </span>
          </div>
        </section>

        {/* Pivot Tables & 2D Cross-Tab */}
        <PivotTablesSection
          records={records}
          analytics={analytics}
          onFilterSegment={handleDrillDownSegment}
        />

        {/* 4 Interactive Charts with Labelled Axes */}
        <ChurnCharts
          analytics={analytics}
          onSelectCategory={handleDrillDownSegment}
        />

        {/* Top 3 Strongest Churn Factors & 3 Backed Retention Recommendations */}
        <ChurnDriversAndRecommendations
          analytics={analytics}
          captureRates={captureRates}
          onChangeCaptureRate={(recId, rate) =>
            setCaptureRates((prev) => ({ ...prev, [recId]: rate }))
          }
        />

        {/* Filterable Customer Records Grid */}
        <CustomerExplorer
          records={records}
          filter={explorerFilter}
          onChangeFilter={setExplorerFilter}
        />
      </main>

      <footer className="bg-white border-t border-slate-200 mt-16 no-print">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            ChurnLens · Data Source: {analytics.sourceName} ({analytics.totalCustomers.toLocaleString()} records)
          </span>
          <button
            type="button"
            onClick={() => setIsExportOpen(true)}
            className="text-slate-700 hover:text-slate-900 font-medium underline underline-offset-4 cursor-pointer"
          >
            Export Summary for Google Docs / Sheets
          </button>
        </div>
      </footer>

      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        analytics={analytics}
        captureRates={captureRates}
      />
    </div>
  );
}
