import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { DatasetAnalytics, GroupPivotRow } from '../types/churn';

interface ExportReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  analytics: DatasetAnalytics;
  captureRates: Record<string, number>;
}

function formatMarkdownTable(title: string, rows: GroupPivotRow[]): string {
  const header = `| ${title} | Customers | Retained | Churned | Churn Rate | Share of Churn | Avg Bill | Monthly Rev at Risk |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |`;
  const body = rows
    .map(
      (r) =>
        `| ${r.category} | ${r.totalCustomers.toLocaleString()} | ${r.retainedCustomers.toLocaleString()} | ${r.churnedCustomers.toLocaleString()} | ${r.churnRate.toFixed(2)}% | ${r.shareOfAllChurn.toFixed(1)}% | $${r.avgMonthlyCharge.toFixed(2)} | $${Math.round(r.monthlyRevenueAtRisk).toLocaleString()} |`
    )
    .join('\n');
  return `${header}\n${body}`;
}

export const ExportReportModal: React.FC<ExportReportModalProps> = ({
  isOpen,
  onClose,
  analytics,
  captureRates,
}) => {
  const [copied, setCopied] = useState(false);

  const reportMarkdown = useMemo(() => {
    const lines = [
      `# Telecom Customer Churn Analysis & Retention Plan`,
      ``,
      `**Data Source:** ${analytics.sourceCitation}`,
      `**Sample Size:** ${analytics.totalCustomers.toLocaleString()} customers (${analytics.churnedCustomers.toLocaleString()} churned, ${analytics.retainedCustomers.toLocaleString()} retained)`,
      ``,
      `## 1. Overall Churn Summary`,
      `- **Overall Churn Rate:** ${analytics.overallChurnRate.toFixed(2)}% (${analytics.churnedCustomers.toLocaleString()} / ${analytics.totalCustomers.toLocaleString()})`,
      `- **Monthly Revenue at Risk:** $${Math.round(analytics.monthlyRevenueAtRisk).toLocaleString()}/month ($${Math.round(analytics.annualRevenueAtRisk).toLocaleString()}/year)`,
      `- **Average Monthly Bill:** $${analytics.avgMonthlyChargeChurned.toFixed(2)} (Churned) vs. $${analytics.avgMonthlyChargeRetained.toFixed(2)} (Retained)`,
      `- **Average Customer Tenure:** ${analytics.avgTenureChurned.toFixed(1)} months (Churned) vs. ${analytics.avgTenureRetained.toFixed(1)} months (Retained)`,
      ``,
      `## 2. Group-By Pivot Comparisons`,
      ``,
      `### By Contract Type`,
      formatMarkdownTable('Contract Type', analytics.byContract),
      ``,
      `### By Tenure Group`,
      formatMarkdownTable('Tenure Group', analytics.byTenure),
      ``,
      `### By Payment Method`,
      formatMarkdownTable('Payment Method', analytics.byPayment),
      ``,
      `### By Monthly Charges`,
      formatMarkdownTable('Monthly Charges', analytics.byMonthlyCharges),
      ``,
      `## 3. Top 3 Strongest Churn Factors`,
      ...analytics.topFactors.map(
        (f) =>
          `${f.rank}. **${f.title} (${f.segmentName})**: ${f.churnRate.toFixed(1)}% churn rate (${f.churnedCount.toLocaleString()} of ${f.totalInSegment.toLocaleString()} customers), driving ${f.shareOfAllChurn.toFixed(1)}% of all cancellations—${f.riskMultiplier.toFixed(1)}x the rate of ${f.benchmarkLabel} (${f.benchmarkRate.toFixed(1)}%).`
      ),
      ``,
      `## 4. 3 Practical Retention Recommendations`,
      ...analytics.recommendations.map((rec) => {
        const rate = captureRates[rec.id] ?? rec.defaultCaptureRate;
        const saved = Math.round((rec.targetChurnedCount * rate) / 100);
        const revSaved = Math.round(((rec.monthlyRevenueAtRisk * rate) / 100) * 12);
        return [
          `### ${rec.priority}. ${rec.title}`,
          `- **Linked Finding:** ${rec.linkedFactorTitle}`,
          `- **Action:** ${rec.practicalAction}`,
          `- **Projected Impact (at ${rate}% reduction):** ~${saved.toLocaleString()} customers retained, saving $${revSaved.toLocaleString()}/year in recurring revenue.`,
        ].join('\n');
      }),
    ];
    return lines.join('\n');
  }, [analytics, captureRates]);

  if (!isOpen) return null;

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(reportMarkdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea copy
      const el = document.createElement('textarea');
      el.value = reportMarkdown;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadPivotCsv = () => {
    const sections = [
      { title: 'Contract Type', rows: analytics.byContract },
      { title: 'Tenure Group', rows: analytics.byTenure },
      { title: 'Payment Method', rows: analytics.byPayment },
      { title: 'Monthly Charges', rows: analytics.byMonthlyCharges },
    ];
    const csvLines: string[] = [
      `Dataset Source,${analytics.sourceCitation.replace(/,/g, ';')}`,
      `Overall Churn Rate,${analytics.overallChurnRate.toFixed(2)}%`,
      `Total Customers,${analytics.totalCustomers}`,
      `Churned Customers,${analytics.churnedCustomers}`,
      '',
    ];
    for (const sec of sections) {
      csvLines.push(
        `${sec.title},Total Customers,Retained,Churned,Churn Rate (%),Share of Churn (%),Avg Monthly Bill ($),Monthly Revenue at Risk ($)`
      );
      for (const r of sec.rows) {
        csvLines.push(
          `"${r.category}",${r.totalCustomers},${r.retainedCustomers},${r.churnedCustomers},${r.churnRate.toFixed(2)},${r.shareOfAllChurn.toFixed(2)},${r.avgMonthlyCharge.toFixed(2)},${r.monthlyRevenueAtRisk.toFixed(2)}`
        );
      }
      csvLines.push('');
    }
    const blob = new Blob([csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'telecom_churn_pivot_tables.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    onClose();
    setTimeout(() => window.print(), 150);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2
              id="export-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Export Analysis Report
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ready to paste into Google Docs, import into Google Sheets, or print to PDF
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-teal-400" />
                  Copied Report
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy for Google Docs
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadPivotCsv}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Pivot CSV
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-800 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-600">
              Report Preview (Markdown)
            </div>
            <pre className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs font-mono text-slate-700 overflow-auto max-h-72 whitespace-pre-wrap leading-relaxed">
              {reportMarkdown}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
