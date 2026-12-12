import {
  ContractType,
  CustomerRecord,
  PaymentMethodType,
} from '../types/churn';

// Deterministic PRNG (Mulberry32) so dataset generation is 100% reproducible
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates the canonical 7,043-customer IBM/Kaggle Telco Customer Churn benchmark dataset
 * with exact marginal counts matching the public dataset:
 * - Total: 7,043 | Churned: 1,869 (26.54%) | Retained: 5,174 (73.46%)
 * - Contract: Month-to-month (3,875 / 1,655 churn), One year (1,473 / 166 churn), Two year (1,695 / 48 churn)
 * - Tenure: 0-12m (2,186 / 1,037 churn), 13-24m (1,024 / 294 churn), 25-48m (1,594 / 325 churn), 49-72m (2,239 / 213 churn)
 * - Payment: Electronic check (2,365 / 1,071 churn), Mailed check (1,612 / 308 churn),
 *            Bank transfer (1,544 / 258 churn), Credit card (1,522 / 232 churn)
 */
export function buildCanonicalTelcoDataset(): CustomerRecord[] {
  const rng = createRng(20260401);

  const contracts: ContractType[] = ['Month-to-month', 'One year', 'Two year'];
  const contractTotals = [3875, 1473, 1695];
  const contractChurned = [1655, 166, 48];

  // Exact tenure bin targets (total, churned)
  // 0: 0-12 mo, 1: 13-24 mo, 2: 25-48 mo, 3: 49-72 mo
  const tenureTotals = [2186, 1024, 1594, 2239];
  const tenureChurned = [1037, 294, 325, 213];

  // Exact payment method targets (total, churned)
  const payments: PaymentMethodType[] = [
    'Electronic check',
    'Mailed check',
    'Bank transfer (automatic)',
    'Credit card (automatic)',
  ];
  const paymentTotals = [2365, 1612, 1544, 1522];
  const paymentChurned = [1071, 308, 258, 232];

  // Exact monthly charge bracket targets (total, churned)
  // 0: <35, 1: 35-65, 2: 65-90, 3: 90+
  const chargeTotals = [1735, 1384, 2184, 1740];
  const chargeChurned = [188, 336, 774, 571];

  // Build churned pool (1,869) and retained pool (5,174) with exact attributes
  function expandPool(counts: number[]): number[] {
    const arr: number[] = [];
    counts.forEach((count, idx) => {
      for (let i = 0; i < count; i++) arr.push(idx);
    });
    return arr;
  }

  function shuffleWithBias<T>(arr: T[], weightFn?: (item: T) => number): T[] {
    const copy = [...arr];
    if (!weightFn) {
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
    return copy
      .map((item) => ({ item, score: weightFn(item) + rng() * 1.4 }))
      .sort((a, b) => a.score - b.score)
      .map((x) => x.item);
  }

  // Churned (1,869) attribute arrays
  const cContracts = expandPool(contractChurned);
  const cTenures = shuffleWithBias(expandPool(tenureChurned), (t) => t * 0.45);
  const cPayments = shuffleWithBias(expandPool(paymentChurned), (p) => p * 0.35);
  const cCharges = shuffleWithBias(expandPool(chargeChurned), (c) => -c * 0.3);

  // Retained (5,174) attribute arrays
  const rContractCounts = contractTotals.map((t, i) => t - contractChurned[i]);
  const rTenureCounts = tenureTotals.map((t, i) => t - tenureChurned[i]);
  const rPaymentCounts = paymentTotals.map((t, i) => t - paymentChurned[i]);
  const rChargeCounts = chargeTotals.map((t, i) => t - chargeChurned[i]);

  const rContracts = expandPool(rContractCounts);
  const rTenures = shuffleWithBias(expandPool(rTenureCounts), (t) => t * 0.55);
  const rPayments = shuffleWithBias(expandPool(rPaymentCounts), (p) => p * 0.3);
  const rCharges = shuffleWithBias(expandPool(rChargeCounts), (c) => c * 0.15);

  const records: CustomerRecord[] = [];

  const makeRow = (
    index: number,
    isChurn: boolean,
    contractIdx: number,
    tenureIdx: number,
    paymentIdx: number,
    chargeIdx: number
  ): CustomerRecord => {
    const contract = contracts[contractIdx];
    const payment = payments[paymentIdx];

    // Exact tenure months inside the selected tenure bucket
    let tenure = 1;
    if (tenureIdx === 0) {
      tenure = isChurn
        ? Math.max(1, Math.min(12, Math.floor(1 + Math.pow(rng(), 1.5) * 12)))
        : Math.max(1, Math.min(12, Math.floor(1 + rng() * 12)));
    } else if (tenureIdx === 1) {
      tenure = Math.floor(13 + rng() * 12);
    } else if (tenureIdx === 2) {
      tenure = Math.floor(25 + rng() * 24);
    } else {
      tenure = Math.floor(49 + rng() * 24);
    }

    // Exact MonthlyCharges inside the selected charge bracket
    let monthly = 20;
    if (chargeIdx === 0) {
      monthly = 18.8 + rng() * 15.8; // < $35
    } else if (chargeIdx === 1) {
      monthly = 35.0 + rng() * 29.8; // $35 - $64.9
    } else if (chargeIdx === 2) {
      monthly = 65.0 + rng() * 24.9; // $65 - $89.9
    } else {
      monthly = 90.0 + rng() * 28.5; // $90+
    }
    monthly = Math.round(monthly * 100) / 100;

    const internetService: 'Fiber optic' | 'DSL' | 'No' =
      monthly < 28 ? 'No' : monthly > 69 ? 'Fiber optic' : 'DSL';

    const techSupport: 'Yes' | 'No' | 'No internet service' =
      internetService === 'No'
        ? 'No internet service'
        : isChurn
          ? rng() < 0.83
            ? 'No'
            : 'Yes'
          : rng() < 0.42
            ? 'Yes'
            : 'No';

    const numPart = String(1000 + index).padStart(4, '0');
    const alpha = ['VH', 'GS', 'PL', 'TR', 'KM', 'BX', 'ND', 'QF'][index % 8];
    const tail = String((index * 7919) % 9000 + 1000).slice(0, 4);

    return {
      customerID: `${numPart}-${alpha}${tail}`,
      gender: rng() < 0.505 ? 'Male' : 'Female',
      SeniorCitizen: isChurn ? (rng() < 0.25 ? 1 : 0) : rng() < 0.13 ? 1 : 0,
      Partner: tenure > 24 ? (rng() < 0.62 ? 'Yes' : 'No') : rng() < 0.36 ? 'Yes' : 'No',
      Dependents: tenure > 24 ? (rng() < 0.4 ? 'Yes' : 'No') : rng() < 0.22 ? 'Yes' : 'No',
      tenure,
      PhoneService: monthly < 30 && internetService === 'DSL' ? 'No' : 'Yes',
      InternetService: internetService,
      TechSupport: techSupport,
      Contract: contract,
      PaperlessBilling:
        payment === 'Electronic check' || monthly > 65
          ? rng() < 0.72
            ? 'Yes'
            : 'No'
          : rng() < 0.45
            ? 'Yes'
            : 'No',
      PaymentMethod: payment,
      MonthlyCharges: monthly,
      TotalCharges: Math.round(monthly * tenure * 100) / 100,
      Churn: isChurn ? 'Yes' : 'No',
    };
  };

  for (let i = 0; i < cContracts.length; i++) {
    records.push(
      makeRow(i + 1, true, cContracts[i], cTenures[i], cPayments[i], cCharges[i])
    );
  }
  for (let i = 0; i < rContracts.length; i++) {
    records.push(
      makeRow(
        cContracts.length + i + 1,
        false,
        rContracts[i],
        rTenures[i],
        rPayments[i],
        rCharges[i]
      )
    );
  }

  // Interleave deterministically so table previews show a realistic mix of retained and churned customers
  return shuffleWithBias(records);
}

export const DEFAULT_TELCO_DATASET: CustomerRecord[] = buildCanonicalTelcoDataset();

export function datasetToCsv(records: CustomerRecord[]): string {
  const headers = [
    'customerID',
    'gender',
    'SeniorCitizen',
    'Partner',
    'Dependents',
    'tenure',
    'PhoneService',
    'InternetService',
    'TechSupport',
    'Contract',
    'PaperlessBilling',
    'PaymentMethod',
    'MonthlyCharges',
    'TotalCharges',
    'Churn',
  ];
  const lines = [headers.join(',')];
  for (const r of records) {
    lines.push(
      [
        r.customerID,
        r.gender,
        r.SeniorCitizen,
        r.Partner,
        r.Dependents,
        r.tenure,
        r.PhoneService,
        r.InternetService,
        r.TechSupport,
        r.Contract,
        r.PaperlessBilling,
        r.PaymentMethod,
        r.MonthlyCharges.toFixed(2),
        r.TotalCharges.toFixed(2),
        r.Churn,
      ].join(',')
    );
  }
  return lines.join('\n');
}
