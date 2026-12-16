import { formatPeriodForFilename } from "@/pdf/build-pdf-filename";
import type {
  EmployeeExamsReportFilterLookups,
  EmployeeExamsReportListParams,
} from "@/pdf/employee-exams-report.types";

/**
 * Partes do nome do arquivo a partir dos filtros mais relevantes.
 * Ex.: ["Empresa X", "João Silva", "Audiometria", "Pendentes", "01-12-2026 a 31-12-2026"]
 */
export function buildEmployeeExamsFilenameParts(
  params: EmployeeExamsReportListParams,
  lookups: EmployeeExamsReportFilterLookups
): string[] {
  const parts: (string | null | undefined)[] = [
    params.companyId
      ? lookups.companies.find((item) => item.id === params.companyId)?.name
      : null,
    params.employeeId
      ? lookups.employees.find((item) => item.id === params.employeeId)?.name
      : null,
    params.examId
      ? lookups.exams.find((item) => item.id === params.examId)?.name
      : null,
    params.professionalName ? `Prof. ${params.professionalName.trim()}` : null,
    params.paymentStatus === "PENDING"
      ? "Pendentes"
      : params.paymentStatus === "PAID"
        ? "Pagos"
        : null,
    formatPeriodForFilename(params.examDateFrom, params.examDateTo),
  ];

  return parts.filter((part): part is string => Boolean(part));
}
