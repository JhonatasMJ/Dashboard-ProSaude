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
  type SummaryItem,
} from "@/pdf/report-layout";
import {
  showsCostColumn,
  showsProfitColumn,
  type EmployeeExamsReportFinancialView,
  type GenerateEmployeeExamsReportPdfInput,
} from "@/pdf/employee-exams-report.types";
import { formatDateBr } from "@/shared/helpers/date.helper";
import { formatCurrency } from "@/shared/helpers/format-currency.helper";
import type { IEmployeeExam } from "@/shared/interfaces/https/employee-exam";

const REPORT_TITLE = "Relatório de Vínculos";
const REPORT_SUBTITLE = "Controle de exames ocupacionais";

type ColumnAlign = "left" | "center" | "right";

interface ReportColumn {
  header: string;
  /** Peso relativo da largura (normalizado depois). */
  weight: number;
  align: ColumnAlign;
  cell: (link: IEmployeeExam) => string;
  /** Colunas monetárias somam no rodapé da tabela. */
  amount?: (link: IEmployeeExam) => number;
  amountKind?: AmountKind;
}

type AmountKind = keyof typeof PDF_AMOUNT_COLORS;

/** Lucro negativo aparece em vermelho, como custo. */
function getAmountColor(kind: AmountKind, amount: number): PdfRgbColor {
  if (kind === "profit" && amount < 0) return [...PDF_AMOUNT_COLORS.cost];
  return [...PDF_AMOUNT_COLORS[kind]];
}

const AMOUNT_COLUMN_WEIGHT = 0.085;

function getProfit(link: IEmployeeExam): number {
  return link.exam.price - link.exam.cost;
}

function formatPaymentStatusCell(link: IEmployeeExam): string {
  if (link.paymentStatus === "PAID") return "Pago";

  const totalInstallments = link.installments.length;
  if (totalInstallments > 0) {
    const paidInstallments = link.installments.filter(
      (installment) => installment.status === "PAID"
    ).length;
    return `Parcelado ${paidInstallments}/${totalInstallments}`;
  }

  return "Pendente";
}

function getPaymentStatusColor(link: IEmployeeExam): PdfRgbColor {
  if (link.paymentStatus === "PAID") return [...PDF_STATUS_COLORS.paid];
  if (link.installments.length > 0) return [...PDF_STATUS_COLORS.partial];
  return [...PDF_STATUS_COLORS.pending];
}

function formatPaymentDateCell(link: IEmployeeExam): string {
  return link.paymentStatus === "PAID" && link.paidAt
    ? formatDateBr(link.paidAt)
    : "—";
}

function amountColumn(
  header: string,
  amountKind: AmountKind,
  amount: (link: IEmployeeExam) => number
): ReportColumn {
  return {
    header,
    weight: AMOUNT_COLUMN_WEIGHT,
    align: "right",
    cell: (link) => formatCurrency(amount(link)),
    amount,
    amountKind,
  };
}

function buildColumns(
  financialView: EmployeeExamsReportFinancialView,
  includeProfessionalColumn: boolean
): ReportColumn[] {
  const columns: ReportColumn[] = [
    { header: "Data", weight: 0.075, align: "left", cell: (link) => formatDateBr(link.examDate) },
    { header: "Status", weight: 0.095, align: "center", cell: formatPaymentStatusCell },
    { header: "Pagamento", weight: 0.08, align: "center", cell: formatPaymentDateCell },
    { header: "Exame", weight: 0.16, align: "left", cell: (link) => link.exam.name },
    { header: "Funcionário", weight: 0.16, align: "left", cell: (link) => link.employee.name },
  ];

  if (includeProfessionalColumn) {
    columns.push({
      header: "Profissional",
      weight: 0.13,
      align: "left",
      cell: (link) => link.professionalName,
    });
  }

  columns.push(
    { header: "Empresa", weight: 0.15, align: "left", cell: (link) => link.employee.company.name },
    amountColumn("Valor", "value", (link) => link.exam.price)
  );

  if (showsCostColumn(financialView)) {
    columns.push(amountColumn("Custo", "cost", (link) => link.exam.cost));
  }
  if (showsProfitColumn(financialView)) {
    columns.push(amountColumn("Lucro", "profit", getProfit));
  }

  return columns;
}

function sumBy(
  links: IEmployeeExam[],
  amount: (link: IEmployeeExam) => number
): number {
  return links.reduce((total, link) => total + amount(link), 0);
}

function buildSummaryItems(
  links: IEmployeeExam[],
  financialView: EmployeeExamsReportFinancialView
): SummaryItem[] {
  const totalValue = sumBy(links, (link) => link.exam.price);
  const items: SummaryItem[] = [
    { label: "Registros", value: String(links.length) },
    {
      label: "Valor total",
      value: formatCurrency(totalValue),
      color: getAmountColor("value", totalValue),
    },
  ];

  if (showsCostColumn(financialView)) {
    const totalCost = sumBy(links, (link) => link.exam.cost);
    items.push({
      label: "Custo total",
      value: formatCurrency(totalCost),
      color: getAmountColor("cost", totalCost),
    });
  }
  if (showsProfitColumn(financialView)) {
    const totalProfit = sumBy(links, getProfit);
    items.push({
      label: "Lucro total",
      value: formatCurrency(totalProfit),
      color: getAmountColor("profit", totalProfit),
    });
  }

  return items;
}

function buildTableFoot(
  columns: ReportColumn[],
  links: IEmployeeExam[]
): string[][] {
  return [
    columns.map((column, index) => {
      if (column.amount) return formatCurrency(sumBy(links, column.amount));
      return index === 0 ? "Total geral" : "";
    }),
  ];
}

function getColumnStyles(columns: ReportColumn[], tableWidth: number) {
  const totalWeight = columns.reduce((total, column) => total + column.weight, 0);

  return Object.fromEntries(
    columns.map((column, index) => [
      index,
      {
        cellWidth: (tableWidth * column.weight) / totalWeight,
        halign: column.align,
      },
    ])
  );
}

function buildReportFilename(generatedAt: Date, parts: string[] = []): string {
  return buildPdfFilename([
    "Relatório de Vínculos",
    ...parts,
    formatGeneratedDateForFilename(generatedAt),
  ]);
}

function sortLinksByEmployeeName(links: IEmployeeExam[]): IEmployeeExam[] {
  return [...links].sort((a, b) =>
    a.employee.name.localeCompare(b.employee.name, "pt-BR", {
      sensitivity: "base",
    })
  );
}

export async function generateEmployeeExamsReportPdf(
  links: IEmployeeExam[],
  options: GenerateEmployeeExamsReportPdfInput
): Promise<void> {
  const reportStage = createStageReporter(options.onStage);

  await reportStage("preparing");
  const sortedLinks = sortLinksByEmployeeName(links);
  const generatedAt = options.generatedAt ?? new Date();
  const logo = await loadLogoForPdf();
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const tableWidth = getContentWidth(doc);
  const columns = buildColumns(
    options.financialView,
    options.includeProfessionalColumn ?? false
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
    buildSummaryItems(sortedLinks, options.financialView)
  );

  await reportStage("rendering");
  autoTable(doc, {
    ...getReportTableStyles(),
    startY: tableStartY,
    tableWidth,
    head: [columns.map((column) => column.header)],
    body: sortedLinks.map((link) => columns.map((column) => column.cell(link))),
    margin: getReportTableMargin(),
    columnStyles: getColumnStyles(columns, tableWidth),
    foot: buildTableFoot(columns, sortedLinks),
    didParseCell: (hook) => {
      const column = columns[hook.column.index];
      if (hook.section === "head" || hook.section === "foot") {
        hook.cell.styles.halign =
          hook.section === "foot" && hook.column.index === 0
            ? "left"
            : column.align;
      }

      if (hook.section === "body" && column.header === "Status") {
        hook.cell.styles.textColor = getPaymentStatusColor(
          sortedLinks[hook.row.index]
        );
        hook.cell.styles.fontStyle = "bold";
        return;
      }

      if (hook.section === "head" || !column.amount || !column.amountKind) {
        return;
      }
      const amount =
        hook.section === "foot"
          ? sumBy(sortedLinks, column.amount)
          : column.amount(sortedLinks[hook.row.index]);
      hook.cell.styles.textColor = getAmountColor(column.amountKind, amount);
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
