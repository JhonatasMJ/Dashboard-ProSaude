import { dateOnlyToBrDateInput } from "@/shared/helpers/date.helper";
import { PAYMENT_TYPE_LABELS } from "@/shared/types/payment-type.types";
import { formatPeriodForFilename } from "@/pdf/build-pdf-filename";
import type {
  EmployeeExamsReportFilterLookups,
  EmployeeExamsReportListParams,
} from "@/pdf/employee-exams-report.types";

export function buildEmployeeExamsFilterSummary(
  params: EmployeeExamsReportListParams,
  lookups: EmployeeExamsReportFilterLookups
): string[] {
  const lines: string[] = [];

  if (params.professionalName) {
    lines.push(`Profissional: contém "${params.professionalName}"`);
  }

  if (params.companyId) {
    const company = lookups.companies.find((item) => item.id === params.companyId);
    lines.push(`Empresa: ${company?.name ?? params.companyId}`);
  }

  if (params.employeeId) {
    const employee = lookups.employees.find(
      (item) => item.id === params.employeeId
    );
    lines.push(`Funcionário: ${employee?.name ?? params.employeeId}`);
  }

  if (params.examId) {
    const exam = lookups.exams.find((item) => item.id === params.examId);
    lines.push(`Exame: ${exam?.name ?? params.examId}`);
  }

  if (params.examDateFrom) {
    lines.push(`Data do exame (de): ${dateOnlyToBrDateInput(params.examDateFrom)}`);
  }

  if (params.examDateTo) {
    lines.push(`Data do exame (até): ${dateOnlyToBrDateInput(params.examDateTo)}`);
  }

  if (params.paymentStatus === "PENDING") {
    lines.push("Status: Pendente");
  } else if (params.paymentStatus === "PAID") {
    lines.push("Status: Pago");
  }

  if (params.paymentType) {
    lines.push(
      `Tipo de pagamento: ${PAYMENT_TYPE_LABELS[params.paymentType] ?? params.paymentType}`
    );
  }

  if (lines.length === 0) {
    lines.push("Nenhum filtro aplicado (todos os vínculos)");
  }

  return lines;
}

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
