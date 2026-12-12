export type ContractType = 'Month-to-month' | 'One year' | 'Two year';
export type PaymentMethodType =
  | 'Electronic check'
  | 'Mailed check'
  | 'Bank transfer (automatic)'
  | 'Credit card (automatic)';

export type TenureGroupLabel = '0–12 mo' | '13–24 mo' | '25–48 mo' | '49–72 mo';
export type ChargeBracketLabel = '<$35' | '$35–$65' | '$65–$90' | '$90+';

export interface CustomerRecord {
  customerID: string;
  gender: 'Female' | 'Male';
  SeniorCitizen: 0 | 1;
  Partner: 'Yes' | 'No';
  Dependents: 'Yes' | 'No';
  tenure: number;
  PhoneService: 'Yes' | 'No';
  InternetService: 'Fiber optic' | 'DSL' | 'No';
  TechSupport: 'Yes' | 'No' | 'No internet service';
  Contract: ContractType;
  PaperlessBilling: 'Yes' | 'No';
  PaymentMethod: PaymentMethodType;
  MonthlyCharges: number;
  TotalCharges: number;
  Churn: 'Yes' | 'No';
}

export interface GroupPivotRow {
  category: string;
  totalCustomers: number;
  retainedCustomers: number;
  churnedCustomers: number;
  churnRate: number;
  shareOfTotalCustomers: number;
  shareOfAllChurn: number;
  avgMonthlyCharge: number;
  monthlyRevenueAtRisk: number;
}

export interface CrossTabCell {
  rowKey: string;
  colKey: string;
  total: number;
  churned: number;
  churnRate: number;
}

export interface CrossTabMatrix {
  rowDimensionLabel: string;
  colDimensionLabel: string;
  rowKeys: string[];
  colKeys: string[];
  cells: Record<string, Record<string, CrossTabCell>>;
}

export interface ChurnFactorSummary {
  id: 'contract' | 'tenure' | 'payment' | 'charges';
  rank: number;
  title: string;
  segmentName: string;
  dimensionLabel: string;
  churnRate: number;
  churnedCount: number;
  totalInSegment: number;
  shareOfAllChurn: number;
  benchmarkLabel: string;
  benchmarkRate: number;
  riskMultiplier: number;
  monthlyRevenueAtRisk: number;
  explanation: string;
}

export interface RetentionRecommendation {
  id: string;
  priority: number;
  title: string;
  linkedFactorTitle: string;
  targetSegment: string;
  targetCustomerCount: number;
  targetChurnedCount: number;
  segmentChurnRate: number;
  monthlyRevenueAtRisk: number;
  practicalAction: string;
  concreteTactics: string[];
  defaultCaptureRate: number;
}

export interface DatasetAnalytics {
  sourceName: string;
  sourceCitation: string;
  isCustomUpload: boolean;
  totalCustomers: number;
  churnedCustomers: number;
  retainedCustomers: number;
  overallChurnRate: number;
  avgMonthlyChargeAll: number;
  avgMonthlyChargeChurned: number;
  avgMonthlyChargeRetained: number;
  avgTenureAll: number;
  avgTenureChurned: number;
  avgTenureRetained: number;
  monthlyRevenueAtRisk: number;
  annualRevenueAtRisk: number;
  byContract: GroupPivotRow[];
  byTenure: GroupPivotRow[];
  byPayment: GroupPivotRow[];
  byMonthlyCharges: GroupPivotRow[];
  topFactors: ChurnFactorSummary[];
  recommendations: RetentionRecommendation[];
}
