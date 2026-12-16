import { addYears, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PDF_DOC, type PdfRgbColor } from "@/pdf/brand-theme";
import {
  loadLogoForPdf,
  type LoadedPdfLogo,
} from "@/pdf/load-logo-for-pdf";
import { formatCpf, formatTaxId } from "@/shared/helpers/input-masks.helper";
import { formatDateBr, parseDateOnlyInput } from "@/shared/helpers/date.helper";
import { buildPdfFilename } from "@/pdf/build-pdf-filename";
import {
  createStageReporter,
  fetchAllReportPages,
  type PdfProgressCallbacks,
} from "@/pdf/report-progress";
import { drawPageFooter, setRgb } from "@/pdf/report-layout";
import type {
  IAso,
  IAsoExamRef,
  IAsoOccupationalRiskRef,
} from "@/shared/interfaces/https/aso";
import {
  ASO_TYPE_LABELS,
  type AsoType,
} from "@/shared/interfaces/https/aso";
import type { IEmployee } from "@/shared/interfaces/https/employee";
import { companyService } from "@/shared/services/company.service";
import type { OccupationalRiskCategory } from "@/shared/types/occupational-risk-category.types";

export interface AsoPdfData {
  aso: IAso;
  employeeName: string;
  employeeCpf: string;
  employeeBirthDate: string;
  employeeJobTitle: string;
  companyName: string;
  companyTaxId: string;
}

const MARGIN = 10;
const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM_LIMIT = PAGE_HEIGHT - 16;
const SECTION_GAP = 2.5;
const FIELD_HEIGHT = 10;
const BORDER_WIDTH = 0.25;

const LEGAL_TEXT =
  "Em cumprimento à Legislação Trabalhista Art. 168 e 169 da Seção V do Título II da CLT - Consolidação das Leis do Trabalho e Leis 7855-89 e 6514/77. Portaria 3214/78 (NR-7) e Portaria n° 24 de 29/12/1994 - PCMSO - Programa de Controle Médico e Saúde Ocupacional.";

const PHYSICIAN = {
  name: "DRA YASMIM TERSIGNI COSTA MELLO",
  role: "Médico Examinador",
  crm: "CRM 283083 - SP",
} as const;

const EXAM_TYPE_ORDER: AsoType[] = [
  "ADMISSIONAL",
  "PERIODICO",
  "RETORNO_AO_TRABALHO",
  "MUDANCA_DE_RISCO",
  "MONITORACAO_PONTUAL",
  "DEMISSIONAL",
];

const RISK_GROUP_LABELS: Record<OccupationalRiskCategory, string> = {
  FISICOS: "Grupo 1 - Riscos Físicos",
  QUIMICOS: "Grupo 2 - Riscos Químicos",
  BIOLOGICOS: "Grupo 3 - Riscos Biológicos",
  ERGONOMICOS: "Grupo 4 - Riscos Ergonômicos",
  ACIDENTES: "Grupo 5 - Riscos de Acidentes",
};

const INK: PdfRgbColor = [...PDF_DOC.ink];
const BORDER: PdfRgbColor = [...PDF_DOC.ruleStrong];

/** Ex.: "ASO Admissional - João da Silva - Empresa X - 08-12-2026.pdf" */
function buildAsoFilename(data: AsoPdfData): string {
  const { aso } = data;
  const parsed = parseDateOnlyInput(aso.date);
  const dateStamp = parsed
    ? format(parsed, "dd-MM-yyyy")
    : aso.date.replace(/\//g, "-");

  return buildPdfFilename([
    `ASO ${ASO_TYPE_LABELS[aso.type] ?? ""}`.trim(),
    data.employeeName,
    data.companyName,
    dateStamp,
  ]);
}

function getValidityDate(asoDate: string): string {
  const parsed = parseDateOnlyInput(asoDate);
  if (!parsed) return formatDateBr(asoDate);

  return format(addYears(parsed, 1), "dd/MM/yyyy", { locale: ptBR });
}

function drawBox(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  height: number,
  fill?: readonly [number, number, number]
) {
  setRgb(doc, BORDER, "draw");
  doc.setLineWidth(BORDER_WIDTH);
  if (fill) {
    setRgb(doc, fill);
    doc.rect(x, y, width, height, "FD");
    return;
  }
  doc.rect(x, y, width, height);
}

/** Garante espaço na página; se não houver, abre uma nova. */
function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed <= BOTTOM_LIMIT) return y;
  doc.addPage();
  return MARGIN;
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  return (
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? fallback
  );
}

function drawSectionHeader(doc: jsPDF, y: number, title: string): number {
  const height = 5.5;
  drawBox(doc, MARGIN, y, CONTENT_WIDTH, height, PDF_DOC.headFill);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setRgb(doc, INK, "text");
  doc.text(title, MARGIN + 2, y + 3.8);
  return y + height;
}

interface FieldSpec {
  label: string;
  value: string;
  /** Fração da largura da linha (a soma da linha deve dar 1). */
  ratio: number;
}

/** Linha de campos de formulário: rótulo pequeno acima do valor. */
function drawFieldRow(doc: jsPDF, y: number, fields: FieldSpec[]): number {
  let x = MARGIN;
  fields.forEach((field) => {
    const width = CONTENT_WIDTH * field.ratio;
    drawBox(doc, x, y, width, FIELD_HEIGHT);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    setRgb(doc, PDF_DOC.muted, "text");
    doc.text(field.label.toUpperCase(), x + 1.8, y + 3.2);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    setRgb(doc, INK, "text");
    const [firstLine] = doc.splitTextToSize(field.value, width - 3.6);
    doc.text(firstLine ?? "", x + 1.8, y + 7.8);

    x += width;
  });
  return y + FIELD_HEIGHT;
}

function drawDocumentHeader(
  doc: jsPDF,
  logo: LoadedPdfLogo,
  startY: number,
  asoDateFormatted: string,
  validityDate: string
): number {
  const logoCellWidth = 30;
  const dateCellWidth = 38;
  const titleCellWidth = CONTENT_WIDTH - logoCellWidth - dateCellWidth;
  const titleX = MARGIN + logoCellWidth;
  const dateX = titleX + titleCellWidth;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  const legalLines = doc.splitTextToSize(LEGAL_TEXT, titleCellWidth - 8);
  const height = Math.max(26, 15 + legalLines.length * 2.5);

  drawBox(doc, MARGIN, startY, logoCellWidth, height);
  drawBox(doc, titleX, startY, titleCellWidth, height);
  drawBox(doc, dateX, startY, dateCellWidth, height);

  const logoWidth = 16;
  const logoHeight = logoWidth * logo.aspectRatio;
  doc.addImage(
    logo.dataUrl,
    "PNG",
    MARGIN + (logoCellWidth - logoWidth) / 2,
    startY + (height - logoHeight) / 2,
    logoWidth,
    logoHeight
  );

  const titleCenterX = titleX + titleCellWidth / 2;
  setRgb(doc, INK, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("ATESTADO DE SAÚDE OCUPACIONAL", titleCenterX, startY + 6.5, {
    align: "center",
  });
  doc.setFontSize(8);
  setRgb(doc, PDF_DOC.muted, "text");
  doc.text("ASO · NR-7", titleCenterX, startY + 10.5, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.text(legalLines, titleCenterX, startY + 14.5, { align: "center" });

  const halfHeight = height / 2;
  doc.setLineWidth(BORDER_WIDTH);
  setRgb(doc, BORDER, "draw");
  doc.line(dateX, startY + halfHeight, dateX + dateCellWidth, startY + halfHeight);

  [
    { label: "DATA DO EXAME", value: asoDateFormatted, y: startY },
    { label: "VÁLIDO ATÉ", value: validityDate, y: startY + halfHeight },
  ].forEach((item) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    setRgb(doc, PDF_DOC.muted, "text");
    doc.text(item.label, dateX + dateCellWidth / 2, item.y + halfHeight / 2 - 1.2, {
      align: "center",
    });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    setRgb(doc, INK, "text");
    doc.text(item.value, dateX + dateCellWidth / 2, item.y + halfHeight / 2 + 3.4, {
      align: "center",
    });
  });

  return startY + height;
}

function drawCheckbox(
  doc: jsPDF,
  x: number,
  y: number,
  label: string,
  checked: boolean
) {
  const boxSize = 3;
  const boxTop = y - 2.5;
  setRgb(doc, BORDER, "draw");
  doc.setLineWidth(BORDER_WIDTH);
  doc.rect(x, boxTop, boxSize, boxSize);

  if (checked) {
    setRgb(doc, INK, "draw");
    doc.setLineWidth(0.45);
    doc.line(x + 0.6, boxTop + 0.6, x + boxSize - 0.6, boxTop + boxSize - 0.6);
    doc.line(x + boxSize - 0.6, boxTop + 0.6, x + 0.6, boxTop + boxSize - 0.6);
  }

  doc.setFont("helvetica", checked ? "bold" : "normal");
  doc.setFontSize(7.5);
  setRgb(doc, INK, "text");
  doc.text(label, x + boxSize + 1.5, y);
}

function drawExamTypeSection(doc: jsPDF, y: number, asoType: AsoType): number {
  y = drawSectionHeader(doc, y, "TIPO DE EXAME");
  const boxHeight = 13;
  drawBox(doc, MARGIN, y, CONTENT_WIDTH, boxHeight);

  const columnWidth = CONTENT_WIDTH / 3;
  EXAM_TYPE_ORDER.forEach((type, index) => {
    const column = index % 3;
    const row = Math.floor(index / 3);
    drawCheckbox(
      doc,
      MARGIN + 3 + column * columnWidth,
      y + 5 + row * 5,
      ASO_TYPE_LABELS[type],
      asoType === type
    );
  });

  return y + boxHeight;
}

function mapRiskRow(risk: IAsoOccupationalRiskRef): [string, string] {
  return [RISK_GROUP_LABELS[risk.category], risk.description];
}

function mapExamRow(exam: IAsoExamRef, asoDate: string): [string, string] {
  return [formatDateBr(asoDate), exam.name];
}

function splitInHalf<T>(items: T[]): [T[], T[]] {
  const midpoint = Math.ceil(items.length / 2);
  return [items.slice(0, midpoint), items.slice(midpoint)];
}

function drawDualColumnTable(
  doc: jsPDF,
  startY: number,
  leftRows: string[][],
  rightRows: string[][],
  head: [string, string],
  firstColumnRatio: number
): number {
  const columnWidth = CONTENT_WIDTH / 2;
  const leftX = MARGIN;
  const rightX = MARGIN + columnWidth;
  const startPage = doc.getCurrentPageInfo().pageNumber;

  const tableOptions = {
    theme: "grid" as const,
    tableWidth: columnWidth,
    styles: {
      font: "helvetica",
      fontSize: 7,
      cellPadding: { top: 1.4, right: 1.8, bottom: 1.4, left: 1.8 },
      lineColor: BORDER,
      lineWidth: 0.15,
      textColor: INK,
      overflow: "linebreak" as const,
      valign: "middle" as const,
    },
    headStyles: {
      fillColor: PDF_DOC.white,
      textColor: PDF_DOC.muted,
      fontStyle: "bold" as const,
      fontSize: 6.5,
    },
    columnStyles: {
      0: { cellWidth: columnWidth * firstColumnRatio },
      1: { cellWidth: columnWidth * (1 - firstColumnRatio) },
    },
  };

  autoTable(doc, {
    ...tableOptions,
    startY,
    margin: { left: leftX, right: PAGE_WIDTH - leftX - columnWidth, bottom: 16 },
    head: [head],
    body: leftRows.length > 0 ? leftRows : [["—", "—"]],
  });
  const leftFinalY = getLastTableY(doc, startY);
  const leftEndPage = doc.getCurrentPageInfo().pageNumber;

  doc.setPage(startPage);
  autoTable(doc, {
    ...tableOptions,
    startY,
    margin: { left: rightX, right: MARGIN, bottom: 16 },
    head: [head],
    body: rightRows.length > 0 ? rightRows : [["", ""]],
  });
  const rightFinalY = getLastTableY(doc, startY);
  const rightEndPage = doc.getCurrentPageInfo().pageNumber;

  const endPage = Math.max(leftEndPage, rightEndPage);
  doc.setPage(endPage);
  if (leftEndPage === rightEndPage) return Math.max(leftFinalY, rightFinalY);
  return leftEndPage > rightEndPage ? leftFinalY : rightFinalY;
}

function drawConclusionSection(doc: jsPDF, y: number): number {
  y = drawSectionHeader(doc, y, "CONCLUSÃO DO EXAME");
  const boxHeight = 16;
  drawBox(doc, MARGIN, y, CONTENT_WIDTH, boxHeight);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  setRgb(doc, INK, "text");
  const conclusionText =
    "Em cumprimento à NR-7, conforme item 7.5.19.1, letra 'e', atesto que o funcionário abaixo assinado foi examinado nesta data, sendo o resultado da avaliação considerado:";
  const lines = doc.splitTextToSize(conclusionText, CONTENT_WIDTH - 6);
  doc.text(lines, MARGIN + 3, y + 4.5);

  const checkboxY = y + boxHeight - 3.5;
  drawCheckbox(doc, MARGIN + 3, checkboxY, "APTO", false);
  drawCheckbox(doc, MARGIN + 35, checkboxY, "INAPTO", false);

  return y + boxHeight;
}

function drawSignatureSection(
  doc: jsPDF,
  y: number,
  employeeName: string,
  asoDateFormatted: string
): number {
  const cellWidth = CONTENT_WIDTH / 2;
  const headerY = y;
  drawBox(doc, MARGIN, headerY, cellWidth, 5.5, PDF_DOC.headFill);
  drawBox(doc, MARGIN + cellWidth, headerY, cellWidth, 5.5, PDF_DOC.headFill);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setRgb(doc, INK, "text");
  doc.text("MÉDICO EXAMINADOR", MARGIN + 2, headerY + 3.8);
  doc.text("RECIBO DO TRABALHADOR", MARGIN + cellWidth + 2, headerY + 3.8);

  y = headerY + 5.5;
  const bodyHeight = 34;
  drawBox(doc, MARGIN, y, cellWidth, bodyHeight);
  drawBox(doc, MARGIN + cellWidth, y, cellWidth, bodyHeight);

  const lineHalf = 32;
  const signatureY = y + 18;

  // Médico examinador
  const leftCenter = MARGIN + cellWidth / 2;
  setRgb(doc, INK, "draw");
  doc.setLineWidth(0.2);
  doc.line(leftCenter - lineHalf, signatureY, leftCenter + lineHalf, signatureY);
  setRgb(doc, INK, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text(PHYSICIAN.name, leftCenter, signatureY + 4, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text(`${PHYSICIAN.role} · ${PHYSICIAN.crm}`, leftCenter, signatureY + 8, {
    align: "center",
  });
  doc.text(`Data: ${asoDateFormatted}`, leftCenter, signatureY + 12, {
    align: "center",
  });

  // Recibo do trabalhador
  const rightX = MARGIN + cellWidth;
  const rightCenter = rightX + cellWidth / 2;
  doc.setFontSize(6.5);
  const receiptText =
    "Declaro para fins de direitos que fui clinicamente examinado(a) e recebi a 2ª via do ASO - Atestado de Saúde Ocupacional - Nesta Data.";
  doc.text(doc.splitTextToSize(receiptText, cellWidth - 6), rightX + 3, y + 4);

  doc.setLineWidth(0.2);
  doc.line(rightCenter - lineHalf, signatureY, rightCenter + lineHalf, signatureY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const [nameLine] = doc.splitTextToSize(employeeName, cellWidth - 6);
  doc.text(nameLine ?? "", rightCenter, signatureY + 4, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.text("Assinatura do Funcionário", rightCenter, signatureY + 8, {
    align: "center",
  });
  doc.text("Data: ____/____/________", rightCenter, signatureY + 12, {
    align: "center",
  });

  return y + bodyHeight;
}

export async function generateAsoPdf(
  aso: IAso,
  employees: IEmployee[],
  options: PdfProgressCallbacks = {}
): Promise<void> {
  const reportStage = createStageReporter(options.onStage);
  const employee =
    employees.find((item) => item.id === aso.employee.id) ?? null;

  const companies = await fetchAllReportPages(
    (page, pageSize) => companyService.list({ page, pageSize }),
    { onProgress: options.onFetchProgress }
  );

  await reportStage("preparing");
  const company = companies.find(
    (item) => item.id === aso.employee.company.id
  );

  const data: AsoPdfData = {
    aso,
    employeeName: employee?.name ?? aso.employee.name,
    employeeCpf: employee?.documentNumber
      ? formatCpf(employee.documentNumber)
      : "—",
    employeeBirthDate: employee?.birthDate
      ? formatDateBr(employee.birthDate)
      : "—",
    employeeJobTitle: employee?.jobTitle?.trim() || "—",
    companyName: company?.name ?? aso.employee.company.name,
    companyTaxId: company?.taxId ? formatTaxId(company.taxId) : "—",
  };

  const logo = await loadLogoForPdf();
  await reportStage("rendering");
  const generatedAt = new Date();
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const asoDateFormatted = formatDateBr(aso.date);
  const validityDate = getValidityDate(aso.date);

  let y = drawDocumentHeader(doc, logo, MARGIN, asoDateFormatted, validityDate);
  y += SECTION_GAP;

  y = drawSectionHeader(doc, y, "IDENTIFICAÇÃO DA EMPRESA");
  y = drawFieldRow(doc, y, [
    { label: "Razão social", value: data.companyName, ratio: 0.7 },
    { label: "CNPJ / CAEPF", value: data.companyTaxId, ratio: 0.3 },
  ]);
  y += SECTION_GAP;

  y = drawSectionHeader(doc, y, "IDENTIFICAÇÃO DO TRABALHADOR");
  y = drawFieldRow(doc, y, [
    { label: "Nome do funcionário(a)", value: data.employeeName, ratio: 0.7 },
    { label: "CPF", value: data.employeeCpf, ratio: 0.3 },
  ]);
  y = drawFieldRow(doc, y, [
    { label: "Função", value: data.employeeJobTitle, ratio: 0.7 },
    { label: "Data de nascimento", value: data.employeeBirthDate, ratio: 0.3 },
  ]);
  y += SECTION_GAP;

  y = ensureSpace(doc, y, 19);
  y = drawExamTypeSection(doc, y, aso.type);
  y += SECTION_GAP;

  y = ensureSpace(doc, y, 18);
  y = drawSectionHeader(doc, y, "RISCOS OCUPACIONAIS");
  const [leftRisks, rightRisks] = splitInHalf(aso.occupationalRisks);
  y = drawDualColumnTable(
    doc,
    y,
    leftRisks.map(mapRiskRow),
    rightRisks.map(mapRiskRow),
    ["GRUPO", "DESCRIÇÃO DO PERIGO"],
    0.42
  );
  y += SECTION_GAP;

  y = ensureSpace(doc, y, 18);
  y = drawSectionHeader(doc, y, "EXAMES COMPLEMENTARES REALIZADOS");
  const [leftExams, rightExams] = splitInHalf(aso.exams);
  y = drawDualColumnTable(
    doc,
    y,
    leftExams.map((exam) => mapExamRow(exam, aso.date)),
    rightExams.map((exam) => mapExamRow(exam, aso.date)),
    ["DATA", "PROCEDIMENTO"],
    0.26
  );
  y += SECTION_GAP;

  y = ensureSpace(doc, y, 22);
  y = drawConclusionSection(doc, y);
  y += SECTION_GAP;

  y = ensureSpace(doc, y, 40);
  drawSignatureSection(doc, y, data.employeeName, asoDateFormatted);

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    drawPageFooter(doc, {
      label: `ASO ${ASO_TYPE_LABELS[aso.type] ?? ""} · ${data.employeeName}`,
      generatedAt,
      page,
      pageCount,
    });
  }

  await reportStage("saving");
  doc.save(buildAsoFilename(data));
}
