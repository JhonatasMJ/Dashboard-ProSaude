import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { jsPDF } from "jspdf";
import type { UserOptions } from "jspdf-autotable";
import {
  PDF_BRAND,
  PDF_DOC,
  PDF_LAYOUT,
  type PdfRgbColor,
} from "@/pdf/brand-theme";
import type { LoadedPdfLogo } from "@/pdf/load-logo-for-pdf";

const PDF_BRAND_NAME = "ProSaúde";

export function setRgb(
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

export function formatIssuedAt(date: Date): string {
  return format(date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

function getPageSize(doc: jsPDF) {
  return {
    width: doc.internal.pageSize.getWidth(),
    height: doc.internal.pageSize.getHeight(),
  };
}

export function getContentWidth(doc: jsPDF): number {
  return getPageSize(doc).width - PDF_LAYOUT.marginX * 2;
}

interface ReportHeaderInput {
  logo: LoadedPdfLogo;
  title: string;
  subtitle: string;
  generatedAt: Date;
}

/**
 * Cabeçalho da primeira página: logo + razão à esquerda, título e data de
 * emissão à direita, fechado por uma régua escura.
 */
export function drawReportHeader(doc: jsPDF, input: ReportHeaderInput): number {
  const { width } = getPageSize(doc);
  const left = PDF_LAYOUT.marginX;
  const right = width - PDF_LAYOUT.marginX;
  const top = PDF_LAYOUT.marginTop;

  const logoWidth = 13;
  const logoHeight = logoWidth * input.logo.aspectRatio;
  doc.addImage(input.logo.dataUrl, "PNG", left, top, logoWidth, logoHeight);

  const brandX = left + logoWidth + 4;
  setRgb(doc, PDF_BRAND.secondary, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(PDF_BRAND_NAME, brandX, top + 5.5);

  setRgb(doc, PDF_DOC.muted, "text");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(input.subtitle, brandX, top + 10);

  setRgb(doc, PDF_DOC.ink, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(input.title.toUpperCase(), right, top + 5.5, { align: "right" });

  setRgb(doc, PDF_DOC.muted, "text");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(`Emitido em ${formatIssuedAt(input.generatedAt)}`, right, top + 10, {
    align: "right",
  });

  const ruleY = top + Math.max(logoHeight, 12) + 3;
  setRgb(doc, PDF_BRAND.secondary, "draw");
  doc.setLineWidth(0.6);
  doc.line(left, ruleY, right, ruleY);

  return ruleY + 6;
}

/** Cabeçalho resumido das páginas seguintes. */
function drawRunningHeader(doc: jsPDF, title: string) {
  const { width } = getPageSize(doc);
  const left = PDF_LAYOUT.marginX;
  const right = width - PDF_LAYOUT.marginX;
  const baseline = PDF_LAYOUT.marginTop + 1;

  setRgb(doc, PDF_BRAND.secondary, "text");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(PDF_BRAND_NAME, left, baseline);

  setRgb(doc, PDF_DOC.muted, "text");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(title, right, baseline, { align: "right" });

  setRgb(doc, PDF_DOC.rule, "draw");
  doc.setLineWidth(0.3);
  doc.line(left, baseline + 2.5, right, baseline + 2.5);
}

export function drawPageFooter(
  doc: jsPDF,
  input: { label: string; generatedAt: Date; page: number; pageCount: number }
) {
  const { width, height } = getPageSize(doc);
  const left = PDF_LAYOUT.marginX;
  const right = width - PDF_LAYOUT.marginX;
  const ruleY = height - PDF_LAYOUT.footerHeight;

  setRgb(doc, PDF_DOC.rule, "draw");
  doc.setLineWidth(0.3);
  doc.line(left, ruleY, right, ruleY);

  setRgb(doc, PDF_DOC.muted, "text");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(
    `${PDF_BRAND_NAME} · ${input.label} · Emitido em ${formatIssuedAt(input.generatedAt)}`,
    left,
    ruleY + 5
  );
  doc.text(`Página ${input.page} de ${input.pageCount}`, right, ruleY + 5, {
    align: "right",
  });
}

export interface SummaryItem {
  label: string;
  value: string;
  /** Cor do valor; padrão: cor do texto. */
  color?: readonly [number, number, number];
}

/** Bloco de resumo em grade: rótulo pequeno acima do valor. */
export function drawSummaryBlock(
  doc: jsPDF,
  startY: number,
  items: SummaryItem[]
): number {
  const left = PDF_LAYOUT.marginX;
  const contentWidth = getContentWidth(doc);
  const cellWidth = contentWidth / items.length;
  const cellHeight = 13;

  setRgb(doc, PDF_DOC.rule, "draw");
  doc.setLineWidth(0.25);
  doc.rect(left, startY, contentWidth, cellHeight);

  items.forEach((item, index) => {
    const x = left + index * cellWidth;
    if (index > 0) {
      doc.line(x, startY, x, startY + cellHeight);
    }

    setRgb(doc, PDF_DOC.muted, "text");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(item.label.toUpperCase(), x + 3.5, startY + 4.8);

    setRgb(doc, item.color ?? PDF_DOC.ink, "text");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(item.value, x + 3.5, startY + 10.2);
  });

  return startY + cellHeight + 6;
}

/**
 * Estilo de tabela "limpa": cabeçalho com régua escura, linhas alternadas em
 * cinza suave e réguas horizontais finas. Faixas e réguas são desenhadas de
 * ponta a ponta (preenchimento/borda por célula deixa falhas entre colunas).
 */
export function getReportTableStyles(): Pick<
  UserOptions,
  | "theme"
  | "styles"
  | "headStyles"
  | "footStyles"
  | "willDrawCell"
  | "didDrawCell"
> {
  const ink: PdfRgbColor = [...PDF_DOC.ink];
  return {
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8,
      cellPadding: { top: 1.7, right: 2.5, bottom: 1.7, left: 2.5 },
      textColor: ink,
      lineWidth: 0,
      overflow: "linebreak",
      valign: "middle",
    },
    headStyles: {
      textColor: [...PDF_DOC.muted],
      fontStyle: "bold",
      fontSize: 7,
      cellPadding: { top: 2.2, right: 2.5, bottom: 2.2, left: 2.5 },
    },
    footStyles: {
      textColor: ink,
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: { top: 2.4, right: 2.5, bottom: 2.4, left: 2.5 },
    },
    willDrawCell: (hook) => {
      if (
        hook.section !== "body" ||
        hook.column.index !== 0 ||
        hook.row.index % 2 === 0
      ) {
        return;
      }

      const doc = hook.doc as jsPDF;
      setRgb(doc, PDF_DOC.zebra);
      doc.rect(
        hook.cell.x,
        hook.cell.y,
        getContentWidth(doc),
        hook.cell.height,
        "F"
      );
    },
    didDrawCell: (hook) => {
      if (hook.column.index !== 0) return;

      const doc = hook.doc as jsPDF;
      const left = hook.cell.x;
      const right = left + getContentWidth(doc);
      const isStrong = hook.section !== "body";
      const y =
        hook.section === "foot" ? hook.cell.y : hook.cell.y + hook.cell.height;

      setRgb(doc, isStrong ? PDF_DOC.ruleStrong : PDF_DOC.rule, "draw");
      doc.setLineWidth(isStrong ? 0.4 : 0.15);
      doc.line(left, y, right, y);
    },
  };
}

export function getReportTableMargin() {
  return {
    top: PDF_LAYOUT.marginTop + PDF_LAYOUT.runningHeaderHeight - 6,
    left: PDF_LAYOUT.marginX,
    right: PDF_LAYOUT.marginX,
    bottom: PDF_LAYOUT.footerHeight + 4,
  };
}

/** Aplica cabeçalho resumido (página 2+) e rodapé em todas as páginas. */
export function decorateReportPages(
  doc: jsPDF,
  input: { title: string; footerLabel: string; generatedAt: Date }
) {
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    if (page > 1) {
      drawRunningHeader(doc, input.title);
    }
    drawPageFooter(doc, {
      label: input.footerLabel,
      generatedAt: input.generatedAt,
      page,
      pageCount,
    });
  }
}
