import { dateOnlyToBrDateInput } from "@/shared/helpers/date.helper";
import {
  ACCOUNT_STATUS_LABELS,
  type AccountStatus,
} from "@/shared/types/account-status.types";
import {
  PAYMENT_TYPE_LABELS,
  type PaymentType,
} from "@/shared/types/payment-type.types";
import type { AccountsReportListParams } from "@/pdf/accounts-report.types";
import { formatPeriodForFilename } from "@/pdf/build-pdf-filename";

export function buildAccountsFilterSummary(
  params: AccountsReportListParams
): string[] {
  const lines: string[] = [];

  if (params.name) {
    lines.push(`Nome: contém "${params.name}"`);
  }

  if (params.status) {
    lines.push(
      `Status: ${ACCOUNT_STATUS_LABELS[params.status as AccountStatus] ?? params.status}`
    );
  }

  if (params.paymentType) {
    lines.push(
      `Tipo de pagamento: ${PAYMENT_TYPE_LABELS[params.paymentType as PaymentType] ?? params.paymentType}`
    );
  }

  if (params.dueDateFrom) {
    lines.push(
      `Vencimento (de): ${dateOnlyToBrDateInput(params.dueDateFrom)}`
    );
  }

  if (params.dueDateTo) {
    lines.push(
      `Vencimento (até): ${dateOnlyToBrDateInput(params.dueDateTo)}`
    );
  }

  if (params.paidAtFrom) {
    lines.push(
      `Pagamento (de): ${dateOnlyToBrDateInput(params.paidAtFrom)}`
    );
  }

  if (params.paidAtTo) {
    lines.push(
      `Pagamento (até): ${dateOnlyToBrDateInput(params.paidAtTo)}`
    );
  }

  if (lines.length === 0) {
    lines.push("Nenhum filtro aplicado (todas as contas)");
  }

  return lines;
}

const ACCOUNT_STATUS_FILENAME_LABELS: Record<AccountStatus, string> = {
  PENDING: "Pendentes",
  PAID: "Pagas",
  OVERDUE: "Vencidas",
};

/**
 * Partes do nome do arquivo a partir dos filtros mais relevantes.
 * Ex.: ["Vencidas", "Vencimento 01-12-2026 a 31-12-2026"]
 */
export function buildAccountsFilenameParts(
  params: AccountsReportListParams
): string[] {
  const parts: (string | null | undefined)[] = [
    params.name ? `"${params.name.trim()}"` : null,
    params.status
      ? (ACCOUNT_STATUS_FILENAME_LABELS[params.status as AccountStatus] ??
        params.status)
      : null,
    params.paymentType
      ? (PAYMENT_TYPE_LABELS[params.paymentType as PaymentType] ??
        params.paymentType)
      : null,
    formatPeriodForFilename(params.dueDateFrom, params.dueDateTo, "Vencimento"),
    formatPeriodForFilename(params.paidAtFrom, params.paidAtTo, "Pagamento"),
  ];

  return parts.filter((part): part is string => Boolean(part));
}
