import type { PdfReportStage } from "@/pdf/report-progress";
import type { IEmployeeExamsListParams } from "@/shared/interfaces/https/employee-exam";

export type EmployeeExamsReportListParams = Omit<
  IEmployeeExamsListParams,
  "page" | "pageSize"
>;

export interface EmployeeExamsReportFilterLookups {
  companies: { id: string; name: string }[];
  employees: { id: string; name: string }[];
  exams: { id: string; name: string }[];
}

/** Colunas financeiras extras do relatório (a coluna "Valor" sempre aparece). */
export type EmployeeExamsReportFinancialView =
  | "cost-and-profit"
  | "profit"
  | "cost"
  | "value-only";

export function showsCostColumn(view: EmployeeExamsReportFinancialView): boolean {
  return view === "cost-and-profit" || view === "cost";
}

export function showsProfitColumn(view: EmployeeExamsReportFinancialView): boolean {
  return view === "cost-and-profit" || view === "profit";
}

export const EMPLOYEE_EXAMS_REPORT_FINANCIAL_VIEW_LABELS: Record<
  EmployeeExamsReportFinancialView,
  string
> = {
  "cost-and-profit": "Custo e lucro",
  profit: "Somente lucro",
  cost: "Somente custo",
  "value-only": "Somente valor",
};

export interface GenerateEmployeeExamsReportPdfInput {
  onStage?: (stage: PdfReportStage) => void;
  /** Partes extras do nome do arquivo (filtros), ver `buildEmployeeExamsFilenameParts`. */
  filenameParts?: string[];
  financialView: EmployeeExamsReportFinancialView;
  includeProfessionalColumn?: boolean;
  generatedAt?: Date;
}
