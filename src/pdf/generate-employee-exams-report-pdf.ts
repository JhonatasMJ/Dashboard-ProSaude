import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PDF_BRAND, PDF_LAYOUT } from "@/pdf/brand-theme";
import { loadLogoForPdf } from "@/pdf/load-logo-for-pdf";
import { createStageReporter } from "@/pdf/report-progress";
import {
  buildPdfFilename,
  formatGeneratedDateForFilename,
} from "@/pdf/build-pdf-filename";
import type {
  EmployeeExamsReportExamValueMode,
  GenerateEmployeeExamsReportPdfInput,
} from "@/pdf/employee-exams-report.types";
import { formatDateBr } from "@/shared/helpers/date.helper";
import { formatCurrency } from "@/shared/helpers/format-currency.helper";
import type { IEmployeeExam } from "@/shared/interfaces/https/employee-exam";

const REPORT_TITLE = "Relatório de Vínculos";
const BRAND_NAME = "ProSaúde";

const TABLE_HEAD_BASE = [
  "Data",
  "Status",
  "Exame",
  "Funcionário",
  "Profissional",
  "Empresa",
] as const;

function getExamValueColumnLabel(mode: EmployeeExamsReportExamValueMode): string {
  return mode === "cost" ? "Custo exame" : "Valor exame";
}

function getExamValueTotalLabel(mode: EmployeeExamsReportExamValueMode): string {
  return mode === "cost" ? "Total custo exames" : "Total dos exames";
}

function getExamValue(
  link: IEmployeeExam,
  mode: EmployeeExamsReportExamValueMode
): number {
  return mode === "cost" ? link.exam.cost : link.exam.price;
}

function formatPaymentStatusCell(link: IEmployeeExam): string {
  const hasInstallments = link.installments.length > 0;
  const installmentSuffix = hasInstallments
    ? `\nParcelado (${link.installments.filter((installment) => installment.status === "PAID").length}/${link.installments.length})`
    : "";

  if (link.paymentStatus === "PAID") {
    const base = link.paidAt ? `Pago\n${formatDateBr(link.paidAt)}` : "Pago";
    return `${base}${installmentSuffix}`;
  }

  return `Pendente${installmentSuffix}`;
}

function buildTableHead(
  mode: EmployeeExamsReportExamValueMode,
  includeProfessionalColumn: boolean
): string[] {
  const columns = TABLE_HEAD_BASE.filter(
    (column) => includeProfessionalColumn || column !== "Profissional"
  );
  return [...columns, getExamValueColumnLabel(mode)];
}

function getColumnWidthRatios(includeProfessionalColumn: boolean): number[] {
  const ratios = includeProfessionalColumn
    ? [...COLUMN_WIDTH_RATIOS_WITH_PROFESSIONAL]
    : COLUMN_WIDTH_RATIOS_WITH_PROFESSIONAL.filter((_, index) => index !== 4);
  const sum = ratios.reduce((total, ratio) => total + ratio, 0);
  return ratios.map((ratio) => ratio / sum);
}

const COLUMN_WIDTH_RATIOS_WITH_PROFESSIONAL = [
  0.09, 0.1, 0.18, 0.17, 0.16, 0.18, 0.12,
] as const;

const LOGO_DISPLAY = { width: 22, height: 18.6 };

function buildReportFilename(generatedAt: Date, parts: string[] = []): string {
  return buildPdfFilename([
    "Relatório de Vínculos",
    ...parts,
    formatGeneratedDateForFilename(generatedAt),
  ]);
}

function getContentWidth(doc: jsPDF): number {
  return doc.internal.pageSize.getWidth() - PDF_LAYOUT.marginX * 2;
}

function getColumnStyles(tableWidth: number, includeProfessionalColumn: boolean) {
  const ratios = getColumnWidthRatios(includeProfessionalColumn);
  const valueColumnIndex = ratios.length - 1;

  return Object.fromEntries(
    ratios.map((ratio, index) => [
      index,
      {
        cellWidth: tableWidth * ratio,
        ...(index === 1 ? { halign: "center" as const } : {}),
        ...(index === valueColumnIndex
          ? { halign: "right" as const, fontStyle: "bold" as const }
          : {}),
      },
    ])
  );
}

function sortLinksByEmployeeName(links: IEmployeeExam[]): IEmployeeExam[] {
  return [...links].sort((a, b) =>
    a.employee.name.localeCompare(b.employee.name, "pt-BR", {
      sensitivity: "base",
    })
  );
}

function mapLinkToRow(
  link: IEmployeeExam,
  examValueMode: EmployeeExamsReportExamValueMode,
  includeProfessionalColumn: boolean
): string[] {
  const row = [
    formatDateBr(link.examDate),
    formatPaymentStatusCell(link),
    link.exam.name,
    link.employee.name,
  ];

  if (includeProfessionalColumn) {
    row.push(link.professionalName);
  }

  row.push(
    link.employee.company.name,
    formatCurrency(getExamValue(link, examValueMode))
  );

  return row;
}

function buildTableFoot(
  columnCount: number,
  totalExamValue: number
): string[][] {
  const footRow = Array.from({ length: columnCount }, () => "");
  footRow[columnCount - 2] = "Total geral";
  footRow[columnCount - 1] = formatCurrency(totalExamValue);
  return [footRow];
}

function setRgb(
  doc: jsPDF,
  color: readonly [number, number, number],
  type: "fill" | "text" | "draw" = "fill"
) {
  if (type === "text") {
    doc.setTextColor(color[0], color[1], color[2]);
    return;
  }
  if (type === "draw") {
    doc.setDrawColor(color[0], color[1], color[2]);
    return;
  }
  doc.setFillColor(color[0], color[1], color[2]);
}

function drawReportHeader(doc: jsPDF, logoDataUrl: string) {
  const pageWidth = doc.internal.pageSize.getWidth();

  setRgb(doc, PDF_BRAND.secondary);
  doc.rect(0, 0, pageWidth, PDF_LAYOUT.headerHeight, "F");

  doc.addImage(
    logoDataUrl,
    "PNG",
    PDF_LAYOUT.marginX,
    5.5,
    LOGO_DISPLAY.width,
    LOGO_DISPLAY.height
  );

  setRgb(doc, PDF_BRAND.white, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text(REPORT_TITLE, pageWidth - PDF_LAYOUT.marginX, 13, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(BRAND_NAME, pageWidth - PDF_LAYOUT.marginX, 21, { align: "right" });

  setRgb(doc, PDF_BRAND.primary);
  doc.rect(0, PDF_LAYOUT.headerHeight, pageWidth, PDF_LAYOUT.accentHeight, "F");
}

function drawOutlinedCard(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number
) {
  setRgb(doc, PDF_BRAND.surface);
  setRgb(doc, PDF_BRAND.border, "draw");
  doc.setLineWidth(0.25);
  doc.rect(x, y, width, height, "FD");
}

function drawSectionTitle(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  fill: readonly [number, number, number]
) {
  setRgb(doc, fill);
  doc.rect(x, y, width, height, "F");
  setRgb(doc, PDF_BRAND.secondary, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(title, x + 5, y + 4.8);
}

function drawInfoSection(
  doc: jsPDF,
  generatedAt: Date,
  totalRecords: number,
  totalValue: number,
  totalValueLabel: string,
  filterSummary: string[]
): number {
  const contentWidth = getContentWidth(doc);
  const boxX = PDF_LAYOUT.marginX;
  let cursorY = PDF_LAYOUT.headerHeight + PDF_LAYOUT.accentHeight + 8;
  const innerPadding = 5;
  const textWidth = contentWidth - innerPadding * 2;

  const titleBandH = 7;
  const resumoBodyH = 14;
  const resumoCardH = titleBandH + resumoBodyH;

  drawOutlinedCard(doc, boxX, cursorY, contentWidth, resumoCardH);
  drawSectionTitle(
    doc,
    boxX,
    cursorY,
    contentWidth,
    titleBandH,
    "Resumo do relatório",
    PDF_BRAND.primaryLight
  );

  const kpiY = cursorY + titleBandH + 5;
  const kpiCenters = [
    boxX + contentWidth * 0.17,
    boxX + contentWidth * 0.5,
    boxX + contentWidth * 0.83,
  ];

  const kpiItems = [
    {
      label: "Gerado em",
      value: format(generatedAt, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }),
      emphasize: false,
    },
    { label: "Registros", value: String(totalRecords), emphasize: false },
    {
      label: totalValueLabel,
      value: formatCurrency(totalValue),
      emphasize: true,
    },
  ];

  kpiItems.forEach((item, index) => {
    const centerX = kpiCenters[index];

    setRgb(doc, PDF_BRAND.textMuted, "text");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(item.label, centerX, kpiY, { align: "center" });

    setRgb(doc, item.emphasize ? PDF_BRAND.primary : PDF_BRAND.text, "text");
    doc.setFont("helvetica", item.emphasize ? "bold" : "normal");
    doc.setFontSize(item.emphasize ? 9.5 : 8.5);
    doc.text(item.value, centerX, kpiY + 5, { align: "center" });
  });

  cursorY += resumoCardH + 4;

  const filterLines = filterSummary.flatMap((line) =>
    doc.splitTextToSize(line, textWidth)
  );
  const filtersBodyH = Math.max(filterLines.length * 4.2, 5);
  const filtersCardH = titleBandH + filtersBodyH + innerPadding;

  drawOutlinedCard(doc, boxX, cursorY, contentWidth, filtersCardH);
  drawSectionTitle(
    doc,
    boxX,
    cursorY,
    contentWidth,
    titleBandH,
    "Filtros aplicados",
    PDF_BRAND.secondaryLight
  );

  let filterTextY = cursorY + titleBandH + 5;
  setRgb(doc, PDF_BRAND.text, "text");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);

  filterLines.forEach((line) => {
    doc.text(line, boxX + innerPadding, filterTextY);
    filterTextY += 4.2;
  });

  return cursorY + filtersCardH + 6;
}

function drawCompactHeader(doc: jsPDF, logoDataUrl: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const compactHeight = 14;

  setRgb(doc, PDF_BRAND.secondary);
  doc.rect(0, 0, pageWidth, compactHeight, "F");

  doc.addImage(logoDataUrl, "PNG", PDF_LAYOUT.marginX, 2.5, 10, 8.5);

  setRgb(doc, PDF_BRAND.white, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(REPORT_TITLE, pageWidth - PDF_LAYOUT.marginX, 9, { align: "right" });

  setRgb(doc, PDF_BRAND.primary);
  doc.rect(0, compactHeight, pageWidth, 0.8, "F");
}

function drawPageFooter(doc: jsPDF, pageNumber: number, pageCount: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerY = pageHeight - PDF_LAYOUT.footerHeight;

  setRgb(doc, PDF_BRAND.border, "draw");
  doc.setLineWidth(0.3);
  doc.line(
    PDF_LAYOUT.marginX,
    footerY,
    pageWidth - PDF_LAYOUT.marginX,
    footerY
  );

  setRgb(doc, PDF_BRAND.textMuted, "text");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(
    `${BRAND_NAME} · Relatório de vínculos funcionário–exame`,
    PDF_LAYOUT.marginX,
    footerY + 5.5
  );
  doc.text(
    `Página ${pageNumber} de ${pageCount}`,
    pageWidth - PDF_LAYOUT.marginX,
    footerY + 5.5,
    { align: "right" }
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
  const examValueMode = options.examValueMode;
  const includeProfessionalColumn = options.includeProfessionalColumn ?? false;
  const totalExamValue = sortedLinks.reduce(
    (sum, link) => sum + getExamValue(link, examValueMode),
    0
  );

  drawReportHeader(doc, logo.dataUrl);
  const tableStartY = drawInfoSection(
    doc,
    generatedAt,
    sortedLinks.length,
    totalExamValue,
    getExamValueTotalLabel(examValueMode),
    options.filterSummary
  );

  await reportStage("rendering");
  autoTable(doc, {
    startY: tableStartY,
    tableWidth,
    head: [buildTableHead(examValueMode, includeProfessionalColumn)],
    body: sortedLinks.map((link) =>
      mapLinkToRow(link, examValueMode, includeProfessionalColumn)
    ),
    margin: {
      top: 18,
      left: PDF_LAYOUT.marginX,
      right: PDF_LAYOUT.marginX,
      bottom: PDF_LAYOUT.footerHeight + 4,
    },
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
      lineColor: PDF_BRAND.border,
      lineWidth: 0.15,
      textColor: PDF_BRAND.text,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      fillColor: PDF_BRAND.primary,
      textColor: PDF_BRAND.white,
      fontStyle: "bold",
      fontSize: 8.5,
      halign: "left",
    },
    alternateRowStyles: {
      fillColor: PDF_BRAND.surface,
    },
    columnStyles: getColumnStyles(tableWidth, includeProfessionalColumn),
    foot: buildTableFoot(
      buildTableHead(examValueMode, includeProfessionalColumn).length,
      totalExamValue
    ),
    footStyles: {
      fillColor: PDF_BRAND.primaryLight,
      textColor: PDF_BRAND.secondary,
      fontStyle: "bold",
      fontSize: 8.5,
    },
    showFoot: "lastPage",
    showHead: "everyPage",
  });

  await reportStage("saving");
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    if (page > 1) {
      drawCompactHeader(doc, logo.dataUrl);
    }
    drawPageFooter(doc, page, pageCount);
  }

  doc.save(buildReportFilename(generatedAt, options.filenameParts));
}
