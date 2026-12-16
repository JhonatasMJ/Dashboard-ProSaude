import type { AccountStatus } from "@/shared/types/account-status.types";
import {
  PAYMENT_TYPE_LABELS,
  type PaymentType,
} from "@/shared/types/payment-type.types";
import type { AccountsReportListParams } from "@/pdf/accounts-report.types";
import { formatPeriodForFilename } from "@/pdf/build-pdf-filename";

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
