VIRTUALWORKS TASK 2 — CUSTOMER CHURN ANALYSIS
================================================

DELIVERABLES
- completed_churn_analysis_report.docx: completed report based on the supplied template
- churn_analysis_workbook.xlsx: executive summary, group comparison sheets and cleaned data
- cleaned_telecom_customers.csv: cleaned dataset with tenure_group and monthly_charge_band
- completed_churn_analysis.ipynb: reproducible analysis notebook
- charts/: four PNG charts used in the report

KEY RESULTS
- Dataset: 7,043 customers; 1,855 churned; overall churn rate 26.34%
- Month-to-month contract: 41.92% churn (1,658/3,955)
- Tenure 0–12 months: 42.75% churn (1,366/3,195)
- Fiber internet: 38.81% churn (1,202/3,097)

CLEANING DECISIONS
- No duplicate rows found.
- 1,537 blank internet_service values were recoded to None because their related
  add-on columns consistently state No internet service.
- 13 blank total_charges_inr values were retained. All 13 have tenure_months = 0,
  so these are new customers and the values were not imputed.

HOW TO USE
1. Open the DOCX report for the written findings and recommendations.
2. Open the XLSX workbook for pivot-style group comparisons and cleaned records.
3. Run the notebook in Jupyter/Google Colab. Place telecom_customers.csv in the
   same folder, or update the DATA path in the first code cell.
4. The data is synthetic and for internship practice only.

INTERPRETATION
The strongest observed churn differences are contract type, tenure and internet
service. These are descriptive associations, not evidence that any one factor
causes churn.
