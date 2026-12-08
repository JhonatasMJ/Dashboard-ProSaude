import type { PdfReportStage } from "@/pdf/report-progress";
import type { IAccountsListParams } from "@/shared/interfaces/https/account";

export type AccountsReportListParams = Omit<
  IAccountsListParams,
  "page" | "pageSize"
>;

export interface GenerateAccountsReportPdfInput {
  filterSummary: string[];
  onStage?: (stage: PdfReportStage) => void;
  /** Partes extras do nome do arquivo (filtros), ver `buildAccountsFilenameParts`. */
  filenameParts?: string[];
  generatedAt?: Date;
}
