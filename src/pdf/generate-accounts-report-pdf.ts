import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { loadLogoForPdf } from "@/pdf/load-logo-for-pdf";
import { createStageReporter } from "@/pdf/report-progress";
import {
  PDF_AMOUNT_COLORS,
  PDF_STATUS_COLORS,
  type PdfRgbColor,
} from "@/pdf/brand-theme";
import {
  buildPdfFilename,
  formatGeneratedDateForFilename,
} from "@/pdf/build-pdf-filename";
import {
  decorateReportPages,
  drawReportHeader,
  drawSummaryBlock,
  getContentWidth,
  getReportTableMargin,
  getReportTableStyles,
} from "@/pdf/report-layout";
import type { GenerateAccountsReportPdfInput } from "@/pdf/accounts-report.types";
import { formatDateBr } from "@/shared/helpers/date.helper";
import { formatCurrency } from "@/shared/helpers/format-currency.helper";
import {
  ACCOUNT_STATUS_LABELS,
  type AccountStatus,
} from "@/shared/types/account-status.types";
import type { IAccount } from "@/shared/interfaces/https/account";

const REPORT_TITLE = "Relatório de Contas";
const REPORT_SUBTITLE = "Gestão financeira";

const TABLE_HEAD = [
  "Nome",
  "Status",
  "Vencimento",
  "Pagamento",
  "Valor",
] as const;

const COLUMN_WIDTH_RATIOS = [0.44, 0.13, 0.14, 0.14, 0.15] as const;
const STATUS_COLUMN_INDEX = 1;
const VALUE_COLUMN_INDEX = TABLE_HEAD.length - 1;

const STATUS_COLORS: Record<AccountStatus, PdfRgbColor> = {
  PAID: PDF_STATUS_COLORS.paid,
  PENDING: PDF_STATUS_COLORS.pending,
  OVERDUE: PDF_STATUS_COLORS.overdue,
};

function getColumnAlign(index: number): "left" | "center" | "right" {
  if (index === VALUE_COLUMN_INDEX) return "right";
  return index === 0 ? "left" : "center";
}

function sumAmounts(accounts: IAccount[]): number {
  return accounts.reduce((sum, account) => sum + account.amount, 0);
}

function buildReportFilename(generatedAt: Date, parts: string[] = []): string {
  return buildPdfFilename([
    "Relatório de Contas",
    ...parts,
    formatGeneratedDateForFilename(generatedAt),
  ]);
}

function getColumnStyles(tableWidth: number) {
  return Object.fromEntries(
    COLUMN_WIDTH_RATIOS.map((ratio, index) => [
      index,
      { cellWidth: tableWidth * ratio, halign: getColumnAlign(index) },
    ])
  );
}

function mapAccountToRow(account: IAccount): string[] {
  return [
    account.name,
    ACCOUNT_STATUS_LABELS[account.status as AccountStatus] ?? account.status,
    formatDateBr(account.dueDate),
    account.paidAt ? formatDateBr(account.paidAt) : "—",
    formatCurrency(account.amount),
  ];
}

export async function generateAccountsReportPdf(
  accounts: IAccount[],
  options: GenerateAccountsReportPdfInput
): Promise<void> {
  const reportStage = createStageReporter(options.onStage);
  await reportStage("preparing");
  const generatedAt = options.generatedAt ?? new Date();
  const logo = await loadLogoForPdf();
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const tableWidth = getContentWidth(doc);
  const totalValue = sumAmounts(accounts);
  const totalPaid = sumAmounts(
    accounts.filter((account) => account.status === "PAID")
  );

  const headerEndY = drawReportHeader(doc, {
    logo,
    title: REPORT_TITLE,
    subtitle: REPORT_SUBTITLE,
    generatedAt,
  });
  const tableStartY = drawSummaryBlock(
    doc,
    headerEndY,
    [
      { label: "Registros", value: String(accounts.length) },
      {
        label: "Valor total",
        value: formatCurrency(totalValue),
        color: PDF_AMOUNT_COLORS.value,
      },
      {
        label: "Total pago",
        value: formatCurrency(totalPaid),
        color: PDF_STATUS_COLORS.paid,
      },
      {
        label: "Em aberto",
        value: formatCurrency(totalValue - totalPaid),
        color: PDF_STATUS_COLORS.overdue,
      },
    ]
  );

  await reportStage("rendering");
  autoTable(doc, {
    ...getReportTableStyles(),
    startY: tableStartY,
    tableWidth,
    head: [TABLE_HEAD as unknown as string[]],
    body: accounts.map(mapAccountToRow),
    margin: getReportTableMargin(),
    columnStyles: getColumnStyles(tableWidth),
    foot: [["Total geral", "", "", "", formatCurrency(totalValue)]],
    didParseCell: (hook) => {
      if (hook.section === "head" || hook.section === "foot") {
        hook.cell.styles.halign = getColumnAlign(hook.column.index);
        return;
      }
      if (hook.column.index === STATUS_COLUMN_INDEX) {
        const status = accounts[hook.row.index]?.status as AccountStatus;
        const color = STATUS_COLORS[status];
        if (color) {
          hook.cell.styles.textColor = [...color];
          hook.cell.styles.fontStyle = "bold";
        }
      }
    },
    showFoot: "lastPage",
    showHead: "everyPage",
  });

  await reportStage("saving");
  decorateReportPages(doc, {
    title: REPORT_TITLE,
    footerLabel: REPORT_TITLE,
    generatedAt,
  });

  doc.save(buildReportFilename(generatedAt, options.filenameParts));
}
