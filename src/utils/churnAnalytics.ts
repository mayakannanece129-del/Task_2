import {
  ChargeBracketLabel,
  ChurnFactorSummary,
  ContractType,
  CrossTabMatrix,
  CustomerRecord,
  DatasetAnalytics,
  GroupPivotRow,
  PaymentMethodType,
  RetentionRecommendation,
  TenureGroupLabel,
} from '../types/churn';

export const CONTRACT_ORDER: ContractType[] = [
  'Month-to-month',
  'One year',
  'Two year',
];

export const TENURE_ORDER: TenureGroupLabel[] = [
  '0–12 mo',
  '13–24 mo',
  '25–48 mo',
  '49–72 mo',
];

export const PAYMENT_ORDER: PaymentMethodType[] = [
  'Electronic check',
  'Mailed check',
  'Bank transfer (automatic)',
  'Credit card (automatic)',
];

export const CHARGE_BRACKET_ORDER: ChargeBracketLabel[] = [
  '<$35',
  '$35–$65',
  '$65–$90',
  '$90+',
];

export function getTenureGroup(tenure: number): TenureGroupLabel {
  if (tenure <= 12) return '0–12 mo';
  if (tenure <= 24) return '13–24 mo';
  if (tenure <= 48) return '25–48 mo';
  return '49–72 mo';
}

export function getChargeBracket(monthlyCharges: number): ChargeBracketLabel {
  if (monthlyCharges < 35) return '<$35';
  if (monthlyCharges < 65) return '$35–$65';
  if (monthlyCharges < 90) return '$65–$90';
  return '$90+';
}

function computeGroupPivot(
  records: CustomerRecord[],
  totalChurnCount: number,
  orderedKeys: string[],
  keyExtractor: (r: CustomerRecord) => string
): GroupPivotRow[] {
  const buckets = new Map<
    string,
    { total: number; churned: number; sumCharges: number; riskRevenue: number }
  >();

  for (const key of orderedKeys) {
    buckets.set(key, { total: 0, churned: 0, sumCharges: 0, riskRevenue: 0 });
  }

  for (const r of records) {
    const key = keyExtractor(r);
    const existing = buckets.get(key) ?? {
      total: 0,
      churned: 0,
      sumCharges: 0,
      riskRevenue: 0,
    };
    existing.total += 1;
    existing.sumCharges += r.MonthlyCharges;
    if (r.Churn === 'Yes') {
      existing.churned += 1;
      existing.riskRevenue += r.MonthlyCharges;
    }
    buckets.set(key, existing);
  }

  const totalCustomers = records.length || 1;
  const denomChurn = totalChurnCount || 1;

  return Array.from(buckets.entries())
    .filter(([, b]) => b.total > 0)
    .map(([category, b]) => ({
      category,
      totalCustomers: b.total,
      retainedCustomers: b.total - b.churned,
      churnedCustomers: b.churned,
      churnRate: (b.churned / b.total) * 100,
      shareOfTotalCustomers: (b.total / totalCustomers) * 100,
      shareOfAllChurn: (b.churned / denomChurn) * 100,
      avgMonthlyCharge: b.sumCharges / b.total,
      monthlyRevenueAtRisk: b.riskRevenue,
    }));
}

export type PivotDimensionId = 'contract' | 'tenure' | 'payment' | 'charges';

function extractDimensionValue(r: CustomerRecord, dim: PivotDimensionId): string {
  switch (dim) {
    case 'contract':
      return r.Contract;
    case 'tenure':
      return getTenureGroup(r.tenure);
    case 'payment':
      return r.PaymentMethod;
    case 'charges':
      return getChargeBracket(r.MonthlyCharges);
  }
}

function getDimensionOrder(dim: PivotDimensionId): string[] {
  switch (dim) {
    case 'contract':
      return CONTRACT_ORDER;
    case 'tenure':
      return TENURE_ORDER;
    case 'payment':
      return PAYMENT_ORDER;
    case 'charges':
      return CHARGE_BRACKET_ORDER;
  }
}

export function getDimensionLabel(dim: PivotDimensionId): string {
  switch (dim) {
    case 'contract':
      return 'Contract Type';
    case 'tenure':
      return 'Tenure Group';
    case 'payment':
      return 'Payment Method';
    case 'charges':
      return 'Monthly Charges';
  }
}

export function computeCrossTab(
  records: CustomerRecord[],
  rowDim: PivotDimensionId,
  colDim: PivotDimensionId
): CrossTabMatrix {
  const rowKeys = getDimensionOrder(rowDim);
  const colKeys = getDimensionOrder(colDim);
  const cells: CrossTabMatrix['cells'] = {};

  for (const rk of rowKeys) {
    cells[rk] = {};
    for (const ck of colKeys) {
      cells[rk][ck] = {
        rowKey: rk,
        colKey: ck,
        total: 0,
        churned: 0,
        churnRate: 0,
      };
    }
  }

  for (const r of records) {
    const rk = extractDimensionValue(r, rowDim);
    const ck = extractDimensionValue(r, colDim);
    if (!cells[rk]) {
      cells[rk] = {};
    }
    if (!cells[rk][ck]) {
      cells[rk][ck] = {
        rowKey: rk,
        colKey: ck,
        total: 0,
        churned: 0,
        churnRate: 0,
      };
    }
    cells[rk][ck].total += 1;
    if (r.Churn === 'Yes') {
      cells[rk][ck].churned += 1;
    }
  }

  for (const rk of Object.keys(cells)) {
    for (const ck of Object.keys(cells[rk])) {
      const c = cells[rk][ck];
      c.churnRate = c.total > 0 ? (c.churned / c.total) * 100 : 0;
    }
  }

  return {
    rowDimensionLabel: getDimensionLabel(rowDim),
    colDimensionLabel: getDimensionLabel(colDim),
    rowKeys: rowKeys.filter((rk) =>
      colKeys.some((ck) => (cells[rk]?.[ck]?.total ?? 0) > 0)
    ),
    colKeys: colKeys.filter((ck) =>
      rowKeys.some((rk) => (cells[rk]?.[ck]?.total ?? 0) > 0)
    ),
    cells,
  };
}

export function analyzeDataset(
  records: CustomerRecord[],
  meta: { sourceName: string; sourceCitation: string; isCustomUpload: boolean }
): DatasetAnalytics {
  const totalCustomers = records.length;
  let churnedCustomers = 0;
  let sumChargeAll = 0;
  let sumChargeChurned = 0;
  let sumChargeRetained = 0;
  let sumTenureAll = 0;
  let sumTenureChurned = 0;
  let sumTenureRetained = 0;

  for (const r of records) {
    sumChargeAll += r.MonthlyCharges;
    sumTenureAll += r.tenure;
    if (r.Churn === 'Yes') {
      churnedCustomers += 1;
      sumChargeChurned += r.MonthlyCharges;
      sumTenureChurned += r.tenure;
    } else {
      sumChargeRetained += r.MonthlyCharges;
      sumTenureRetained += r.tenure;
    }
  }

  const retainedCustomers = totalCustomers - churnedCustomers;
  const overallChurnRate =
    totalCustomers > 0 ? (churnedCustomers / totalCustomers) * 100 : 0;

  const avgMonthlyChargeAll = totalCustomers > 0 ? sumChargeAll / totalCustomers : 0;
  const avgMonthlyChargeChurned =
    churnedCustomers > 0 ? sumChargeChurned / churnedCustomers : 0;
  const avgMonthlyChargeRetained =
    retainedCustomers > 0 ? sumChargeRetained / retainedCustomers : 0;

  const avgTenureAll = totalCustomers > 0 ? sumTenureAll / totalCustomers : 0;
  const avgTenureChurned =
    churnedCustomers > 0 ? sumTenureChurned / churnedCustomers : 0;
  const avgTenureRetained =
    retainedCustomers > 0 ? sumTenureRetained / retainedCustomers : 0;

  const monthlyRevenueAtRisk = sumChargeChurned;
  const annualRevenueAtRisk = monthlyRevenueAtRisk * 12;

  const byContract = computeGroupPivot(
    records,
    churnedCustomers,
    CONTRACT_ORDER,
    (r) => r.Contract
  );
  const byTenure = computeGroupPivot(
    records,
    churnedCustomers,
    TENURE_ORDER,
    (r) => getTenureGroup(r.tenure)
  );
  const byPayment = computeGroupPivot(
    records,
    churnedCustomers,
    PAYMENT_ORDER,
    (r) => r.PaymentMethod
  );
  const byMonthlyCharges = computeGroupPivot(
    records,
    churnedCustomers,
    CHARGE_BRACKET_ORDER,
    (r) => getChargeBracket(r.MonthlyCharges)
  );

  // Compute the 4 candidate strongest drivers dynamically and rank top 3
  const pickWorstAndBest = (rows: GroupPivotRow[]) => {
    const sorted = [...rows].sort((a, b) => b.churnRate - a.churnRate);
    return { worst: sorted[0], best: sorted[sorted.length - 1] };
  };

  const contractPair = pickWorstAndBest(byContract);
  const tenurePair = pickWorstAndBest(byTenure);
  const paymentPair = pickWorstAndBest(byPayment);
  const chargePair = pickWorstAndBest(byMonthlyCharges);

  const buildFactor = (
    id: ChurnFactorSummary['id'],
    title: string,
    dimensionLabel: string,
    pair: { worst: GroupPivotRow; best: GroupPivotRow },
    explanationFn: (w: GroupPivotRow, b: GroupPivotRow, mult: number) => string
  ): ChurnFactorSummary & { impactScore: number } => {
    const w = pair.worst;
    const b = pair.best;
    const mult = b && b.churnRate > 0 ? w.churnRate / b.churnRate : w.churnRate;
    // Impact score balances absolute churn volume share and rate separation
    const impactScore =
      w.shareOfAllChurn * 0.65 + (w.churnRate - (b?.churnRate ?? 0)) * 0.85;
    return {
      id,
      rank: 0,
      title,
      segmentName: w.category,
      dimensionLabel,
      churnRate: w.churnRate,
      churnedCount: w.churnedCustomers,
      totalInSegment: w.totalCustomers,
      shareOfAllChurn: w.shareOfAllChurn,
      benchmarkLabel: b ? b.category : 'Lowest risk',
      benchmarkRate: b ? b.churnRate : 0,
      riskMultiplier: mult,
      monthlyRevenueAtRisk: w.monthlyRevenueAtRisk,
      explanation: explanationFn(w, b, mult),
      impactScore,
    };
  };

  const candidates = [
    contractPair.worst &&
      buildFactor(
        'contract',
        'Short-Term Contract Structure',
        'Contract Type',
        contractPair,
        (w, b, mult) =>
          `${w.category} accounts churn at ${w.churnRate.toFixed(1)}% (${w.churnedCustomers.toLocaleString()} of ${w.totalCustomers.toLocaleString()}), generating ${w.shareOfAllChurn.toFixed(1)}% of total cancellations—${mult.toFixed(1)}× the rate of ${b.category} plans (${b.churnRate.toFixed(1)}%).`
      ),
    tenurePair.worst &&
      buildFactor(
        'tenure',
        'First-Year Customer Onboarding',
        'Tenure Group',
        tenurePair,
        (w, b, mult) =>
          `Customers in the ${w.category} cohort churn at ${w.churnRate.toFixed(1)}% (${w.churnedCustomers.toLocaleString()} of ${w.totalCustomers.toLocaleString()}), representing ${w.shareOfAllChurn.toFixed(1)}% of all lost accounts vs. ${b.churnRate.toFixed(1)}% for ${b.category} subscribers (${mult.toFixed(1)}× risk).`
      ),
    paymentPair.worst &&
      buildFactor(
        'payment',
        'Manual Electronic Check Friction',
        'Payment Method',
        paymentPair,
        (w, b, mult) =>
          `${w.category} payers churn at ${w.churnRate.toFixed(1)}% (${w.churnedCustomers.toLocaleString()} of ${w.totalCustomers.toLocaleString()}), driving ${w.shareOfAllChurn.toFixed(1)}% of cancellations—${mult.toFixed(1)}× higher than ${b.category} (${b.churnRate.toFixed(1)}%).`
      ),
    chargePair.worst &&
      buildFactor(
        'charges',
        'High Monthly Bill Sensitivity',
        'Monthly Charges',
        chargePair,
        (w, b, mult) =>
          `Subscribers billed ${w.category} churn at ${w.churnRate.toFixed(1)}% (${w.churnedCustomers.toLocaleString()} of ${w.totalCustomers.toLocaleString()}), ${mult.toFixed(1)}× the ${b.churnRate.toFixed(1)}% churn rate seen in the ${b.category} bracket.`
      ),
  ].filter((x): x is ChurnFactorSummary & { impactScore: number } => Boolean(x));

  const topFactors = candidates
    .sort((a, b) => b.impactScore - a.impactScore)
    .slice(0, 3)
    .map(({ impactScore: _drop, ...factor }, idx) => ({
      ...factor,
      rank: idx + 1,
    }));

  const recommendations: RetentionRecommendation[] = topFactors.map((factor, idx) => {
    if (factor.id === 'contract') {
      return {
        id: 'rec-contract',
        priority: idx + 1,
        title: 'Convert High-Risk Month-to-Month Subscribers to Annual Plans',
        linkedFactorTitle: `${factor.segmentName} (${factor.churnRate.toFixed(1)}% churn · ${factor.shareOfAllChurn.toFixed(1)}% of all churn)`,
        targetSegment: factor.segmentName,
        targetCustomerCount: factor.totalInSegment,
        targetChurnedCount: factor.churnedCount,
        segmentChurnRate: factor.churnRate,
        monthlyRevenueAtRisk: factor.monthlyRevenueAtRisk,
        practicalAction: `Offer a 10–15% loyalty discount or free speed/tech-support bundle to ${factor.segmentName} subscribers at month 3–6 when upgrading to a 1-year agreement.`,
        concreteTactics: [
          `Target the ${factor.totalInSegment.toLocaleString()} ${factor.segmentName} subscribers (${factor.churnedCount.toLocaleString()} churned, $${Math.round(factor.monthlyRevenueAtRisk).toLocaleString()}/mo at risk).`,
          `Bridge the ${factor.churnRate.toFixed(1)}% → ${factor.benchmarkRate.toFixed(1)}% churn gap by bundling complimentary Tech Support on 12-month renewals.`,
          `Trigger automated upgrade offers right before billing cycle 4 when price sensitivity spikes.`,
        ],
        defaultCaptureRate: 25,
      };
    }
    if (factor.id === 'tenure') {
      return {
        id: 'rec-tenure',
        priority: idx + 1,
        title: 'Launch a 90-Day Concierge Onboarding & Bill-Shock Check-In',
        linkedFactorTitle: `${factor.segmentName} (${factor.churnRate.toFixed(1)}% churn · ${factor.shareOfAllChurn.toFixed(1)}% of all churn)`,
        targetSegment: factor.segmentName,
        targetCustomerCount: factor.totalInSegment,
        targetChurnedCount: factor.churnedCount,
        segmentChurnRate: factor.churnRate,
        monthlyRevenueAtRisk: factor.monthlyRevenueAtRisk,
        practicalAction: `Deploy proactive activation checks (day 7, day 30, day 90) and first-bill walkthroughs for new ${factor.segmentName} accounts before early dissatisfaction triggers cancellation.`,
        concreteTactics: [
          `Focus on the ${factor.totalInSegment.toLocaleString()} customers in the ${factor.segmentName} window where ${factor.churnedCount.toLocaleString()} cancellations occur.`,
          `Address early setup friction and unexpected installation/fee spikes before customers fall out of the funnel.`,
          `Reward reaching the 12-month milestone with an automatic rate lock to transition cohorts toward the ${factor.benchmarkRate.toFixed(1)}% veteran churn rate.`,
        ],
        defaultCaptureRate: 20,
      };
    }
    if (factor.id === 'payment') {
      return {
        id: 'rec-payment',
        priority: idx + 1,
        title: 'Incentivize Auto-Pay Migration for Electronic Check Users',
        linkedFactorTitle: `${factor.segmentName} (${factor.churnRate.toFixed(1)}% churn · ${factor.shareOfAllChurn.toFixed(1)}% of all churn)`,
        targetSegment: factor.segmentName,
        targetCustomerCount: factor.totalInSegment,
        targetChurnedCount: factor.churnedCount,
        segmentChurnRate: factor.churnRate,
        monthlyRevenueAtRisk: factor.monthlyRevenueAtRisk,
        practicalAction: `Provide a $5/month bill credit for 6 months when ${factor.segmentName} users enroll in automatic Credit Card or Bank Transfer billing.`,
        concreteTactics: [
          `Migrate ${factor.totalInSegment.toLocaleString()} ${factor.segmentName} payers (${factor.churnedCount.toLocaleString()} churned, $${Math.round(factor.monthlyRevenueAtRisk).toLocaleString()}/mo lost) away from manual monthly bill friction.`,
          `Eliminate monthly "re-purchase" decision moments where customers reconsider cancelling every invoice cycle.`,
          `Expect churn in migrated accounts to trend toward the ${factor.benchmarkRate.toFixed(1)}% ${factor.benchmarkLabel} baseline.`,
        ],
        defaultCaptureRate: 30,
      };
    }
    return {
      id: 'rec-charges',
      priority: idx + 1,
      title: 'Introduce Tiered Value Bundles for High Monthly Bill Cohorts',
      linkedFactorTitle: `${factor.segmentName} (${factor.churnRate.toFixed(1)}% churn · ${factor.shareOfAllChurn.toFixed(1)}% of all churn)`,
      targetSegment: factor.segmentName,
      targetCustomerCount: factor.totalInSegment,
      targetChurnedCount: factor.churnedCount,
      segmentChurnRate: factor.churnRate,
      monthlyRevenueAtRisk: factor.monthlyRevenueAtRisk,
      practicalAction: `Proactively right-size plans or include complimentary streaming/security add-ons for ${factor.segmentName} accounts before competitor price promos poach them.`,
      concreteTactics: [
        `Protect the ${factor.totalInSegment.toLocaleString()} subscribers in the ${factor.segmentName} tier ($${Math.round(factor.monthlyRevenueAtRisk).toLocaleString()}/mo at risk).`,
        `Audit Fiber Optic + multi-addon bills to ensure perceived value matches monthly spend.`,
        `Offer price-guarantee credits in exchange for 12-month commitment.`,
      ],
      defaultCaptureRate: 20,
    };
  });

  return {
    sourceName: meta.sourceName,
    sourceCitation: meta.sourceCitation,
    isCustomUpload: meta.isCustomUpload,
    totalCustomers,
    churnedCustomers,
    retainedCustomers,
    overallChurnRate,
    avgMonthlyChargeAll,
    avgMonthlyChargeChurned,
    avgMonthlyChargeRetained,
    avgTenureAll,
    avgTenureChurned,
    avgTenureRetained,
    monthlyRevenueAtRisk,
    annualRevenueAtRisk,
    byContract,
    byTenure,
    byPayment,
    byMonthlyCharges,
    topFactors,
    recommendations,
  };
}

// RFC-4180 compliant CSV line parser
function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeContract(val: string): ContractType {
  const v = val.toLowerCase();
  if (v.includes('two')) return 'Two year';
  if (v.includes('one')) return 'One year';
  return 'Month-to-month';
}

function normalizePayment(val: string): PaymentMethodType {
  const v = val.toLowerCase();
  if (v.includes('electronic')) return 'Electronic check';
  if (v.includes('mailed')) return 'Mailed check';
  if (v.includes('bank')) return 'Bank transfer (automatic)';
  if (v.includes('credit')) return 'Credit card (automatic)';
  return 'Electronic check';
}

export function parseTelcoCsv(csvText: string): {
  records: CustomerRecord[];
  error?: string;
} {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    return {
      records: [],
      error: 'CSV file must contain a header row and at least one customer record.',
    };
  }

  const rawHeaders = parseCsvRow(lines[0]).map((h) => h.toLowerCase().trim());
  const findCol = (aliases: string[]) =>
    rawHeaders.findIndex((h) => aliases.includes(h));

  const idxId = findCol(['customerid', 'customer_id', 'id']);
  const idxTenure = findCol(['tenure', 'tenure_months', 'months']);
  const idxContract = findCol(['contract', 'contract_type']);
  const idxPayment = findCol(['paymentmethod', 'payment_method', 'payment']);
  const idxMonthly = findCol(['monthlycharges', 'monthly_charges', 'monthly_charge']);
  const idxTotal = findCol(['totalcharges', 'total_charges', 'total_charge']);
  const idxChurn = findCol(['churn', 'churned', 'status']);
  const idxGender = findCol(['gender']);
  const idxSenior = findCol(['seniorcitizen', 'senior_citizen']);
  const idxPartner = findCol(['partner']);
  const idxDependents = findCol(['dependents']);
  const idxPhone = findCol(['phoneservice', 'phone_service']);
  const idxInternet = findCol(['internetservice', 'internet_service']);
  const idxTech = findCol(['techsupport', 'tech_support']);
  const idxPaperless = findCol(['paperlessbilling', 'paperless_billing']);

  if (
    idxTenure === -1 ||
    idxContract === -1 ||
    idxPayment === -1 ||
    idxMonthly === -1 ||
    idxChurn === -1
  ) {
    return {
      records: [],
      error:
        'Missing required columns. Expected Telco Churn headers: tenure, Contract, PaymentMethod, MonthlyCharges, and Churn.',
    };
  }

  const records: CustomerRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]);
    if (cols.length < 5) continue;

    const tenure = Number.parseFloat(cols[idxTenure]) || 0;
    const monthly = Number.parseFloat(cols[idxMonthly]) || 0;
    const totalRaw = idxTotal !== -1 ? Number.parseFloat(cols[idxTotal]) : NaN;
    const totalCharges = Number.isFinite(totalRaw) ? totalRaw : monthly * tenure;

    const churnRaw = (cols[idxChurn] ?? '').toLowerCase();
    const churn: 'Yes' | 'No' =
      churnRaw === 'yes' || churnRaw === '1' || churnRaw === 'true'
        ? 'Yes'
        : 'No';

    const internetRaw = (idxInternet !== -1 ? cols[idxInternet] : '').toLowerCase();
    const internetService: CustomerRecord['InternetService'] = internetRaw.includes('fiber')
      ? 'Fiber optic'
      : internetRaw.includes('dsl')
        ? 'DSL'
        : 'No';

    const techRaw = (idxTech !== -1 ? cols[idxTech] : '').toLowerCase();
    const techSupport: CustomerRecord['TechSupport'] =
      internetService === 'No'
        ? 'No internet service'
        : techRaw === 'yes'
          ? 'Yes'
          : 'No';

    records.push({
      customerID: idxId !== -1 && cols[idxId] ? cols[idxId] : `CUST-${i}`,
      gender:
        idxGender !== -1 && cols[idxGender]?.toLowerCase() === 'female'
          ? 'Female'
          : 'Male',
      SeniorCitizen:
        idxSenior !== -1 && cols[idxSenior] === '1' ? 1 : 0,
      Partner:
        idxPartner !== -1 && cols[idxPartner]?.toLowerCase() === 'yes'
          ? 'Yes'
          : 'No',
      Dependents:
        idxDependents !== -1 && cols[idxDependents]?.toLowerCase() === 'yes'
          ? 'Yes'
          : 'No',
      tenure,
      PhoneService:
        idxPhone !== -1 && cols[idxPhone]?.toLowerCase() === 'no'
          ? 'No'
          : 'Yes',
      InternetService: internetService,
      TechSupport: techSupport,
      Contract: normalizeContract(cols[idxContract] ?? ''),
      PaperlessBilling:
        idxPaperless !== -1 && cols[idxPaperless]?.toLowerCase() === 'yes'
          ? 'Yes'
          : 'No',
      PaymentMethod: normalizePayment(cols[idxPayment] ?? ''),
      MonthlyCharges: monthly,
      TotalCharges: totalCharges,
      Churn: churn,
    });
  }

  if (records.length === 0) {
    return {
      records: [],
      error: 'No valid customer rows could be parsed from the uploaded CSV.',
    };
  }

  return { records };
}
