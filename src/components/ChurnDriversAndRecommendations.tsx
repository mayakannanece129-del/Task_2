import React, { useEffect, useState } from 'react';
import { DatasetAnalytics } from '../types/churn';

interface ChurnDriversAndRecommendationsProps {
  analytics: DatasetAnalytics;
  captureRates: Record<string, number>;
  onChangeCaptureRate: (recId: string, rate: number) => void;
}

export const ChurnDriversAndRecommendations: React.FC<
  ChurnDriversAndRecommendationsProps
> = ({ analytics, captureRates, onChangeCaptureRate }) => {
  const [totalSavedEstimate, setTotalSavedEstimate] = useState(0);

  useEffect(() => {
    const sum = analytics.recommendations.reduce((acc, rec) => {
      const rate = captureRates[rec.id] ?? rec.defaultCaptureRate;
      return acc + Math.round((rec.targetChurnedCount * rate) / 100);
    }, 0);
    // Cap unique customer saves below total churned since segments overlap
    setTotalSavedEstimate(Math.min(analytics.churnedCustomers, Math.round(sum * 0.72)));
  }, [analytics, captureRates]);

  const projectedMonthlySaved = analytics.recommendations.reduce((acc, rec) => {
    const rate = captureRates[rec.id] ?? rec.defaultCaptureRate;
    return acc + (rec.monthlyRevenueAtRisk * rate) / 100;
  }, 0) * 0.72;

  const projectedNewChurnRate =
    analytics.totalCustomers > 0
      ? ((analytics.churnedCustomers - totalSavedEstimate) /
          analytics.totalCustomers) *
        100
      : 0;

  return (
    <div className="space-y-12">
      {/* Section: Top 3 Strongest Churn Factors */}
      <section id="drivers" className="space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Top 3 Strongest Churn Factors
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Ranked by combined cancellation volume share and risk multiplier relative to the lowest-churn baseline in each dimension.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {analytics.topFactors.map((factor) => (
            <article
              key={factor.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-900">
                    Factor 0{factor.rank}
                  </span>
                  <span>
                    {factor.dimensionLabel} · {factor.riskMultiplier.toFixed(1)}× risk
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                    {factor.title}
                  </h3>
                  <div className="text-sm font-medium text-red-700 mt-0.5">
                    High-risk cohort: {factor.segmentName}
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {factor.explanation}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500">Segment Churn Rate</div>
                  <div className="text-xl font-mono font-semibold tabular-nums text-red-700 mt-0.5">
                    {factor.churnRate.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    vs. {factor.benchmarkRate.toFixed(1)}% ({factor.benchmarkLabel})
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-500">Share of All Churn</div>
                  <div className="text-xl font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {factor.shareOfAllChurn.toFixed(1)}%
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {factor.churnedCount.toLocaleString()} of {analytics.churnedCustomers.toLocaleString()} lost
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section: 3 Practical Retention Recommendations */}
      <section id="recommendations" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              3 Practical Retention Actions &amp; Impact Simulator
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Each recommendation targets one of the top 3 findings above. Adjust capture assumptions to model annual revenue preserved.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center gap-6 text-xs shrink-0">
            <div>
              <div className="text-slate-500">Projected Churn Rate</div>
              <div className="font-mono tabular-nums text-sm font-semibold text-teal-700">
                {analytics.overallChurnRate.toFixed(1)}% → {projectedNewChurnRate.toFixed(1)}%
              </div>
            </div>
            <div className="h-6 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
            <div>
              <div className="text-slate-500">Est. Customers Retained</div>
              <div className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                +{totalSavedEstimate.toLocaleString()} accounts
              </div>
            </div>
            <div className="h-6 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
            <div>
              <div className="text-slate-500">Est. Annual Revenue Saved</div>
              <div className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                ${Math.round(projectedMonthlySaved * 12).toLocaleString()}/yr
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {analytics.recommendations.map((rec) => {
            const captureRate = captureRates[rec.id] ?? rec.defaultCaptureRate;
            const savedAccounts = Math.round((rec.targetChurnedCount * captureRate) / 100);
            const monthlySaved = (rec.monthlyRevenueAtRisk * captureRate) / 100;

            return (
              <div
                key={rec.id}
                className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                <div className="lg:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900">
                      Action 0{rec.priority}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Backed by: {rec.linkedFactorTitle}</span>
                  </div>

                  <h3 className="text-lg font-semibold text-slate-900">
                    {rec.title}
                  </h3>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {rec.practicalAction}
                  </p>

                  <ul className="space-y-1.5 pt-1">
                    {rec.concreteTactics.map((tactic, idx) => (
                      <li
                        key={idx}
                        className="text-sm text-slate-600 flex items-start gap-2.5"
                      >
                        <span className="text-slate-400 font-mono text-xs mt-1 select-none">
                          {idx + 1}.
                        </span>
                        <span>{tactic}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      Target Churn Reduction
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-blue-700">
                      {captureRate}% of segment churn
                    </span>
                  </div>

                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={captureRate}
                    aria-label={`Target churn reduction percentage for ${rec.title}`}
                    onChange={(e) =>
                      onChangeCaptureRate(rec.id, Number(e.target.value))
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />

                  <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-200">
                    <div>
                      <div className="text-[11px] text-slate-500">
                        Customers Saved
                      </div>
                      <div className="text-base font-mono font-semibold tabular-nums text-slate-900">
                        {savedAccounts.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">
                        Annual Rev Saved
                      </div>
                      <div className="text-base font-mono font-semibold tabular-nums text-teal-700">
                        ${Math.round(monthlySaved * 12).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
