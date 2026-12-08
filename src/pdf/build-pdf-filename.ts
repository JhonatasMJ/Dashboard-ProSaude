import { format } from "date-fns";
import { dateOnlyToBrDateInput } from "@/shared/helpers/date.helper";

/** Caracteres proibidos em nomes de arquivo no Windows/macOS/Linux. */
const INVALID_FILENAME_CHARS = /[\\/:*?"<>|]/g;
const MAX_PART_LENGTH = 40;
const MAX_FILENAME_LENGTH = 180;

type FilenamePart = string | null | undefined | false;

function sanitizePart(part: string): string {
  const clean = part
    .replace(INVALID_FILENAME_CHARS, " ")
    .replace(/\s+/g, " ")
    .trim();

  return clean.length > MAX_PART_LENGTH
    ? `${clean.slice(0, MAX_PART_LENGTH - 1).trimEnd()}…`
    : clean;
}

/**
 * Monta um nome de arquivo legível juntando as partes com " - ".
 * Ex.: ["Relatório de Vínculos", "Empresa X", "08-12-2026"]
 *   → "Relatório de Vínculos - Empresa X - 08-12-2026.pdf"
 */
export function buildPdfFilename(parts: FilenamePart[]): string {
  const name = parts
    .filter((part): part is string => typeof part === "string")
    .map(sanitizePart)
    .filter(Boolean)
    .join(" - ");

  const trimmed =
    name.length > MAX_FILENAME_LENGTH
      ? name.slice(0, MAX_FILENAME_LENGTH).trimEnd()
      : name;

  return `${trimmed || "documento"}.pdf`;
}

/** "2026-12-01" → "01-12-2026" (sem barras, que são inválidas em nomes de arquivo). */
export function formatDateForFilename(dateOnly: string): string {
  return dateOnlyToBrDateInput(dateOnly).replace(/\//g, "-");
}

/** "08-12-2026" */
export function formatGeneratedDateForFilename(date: Date): string {
  return format(date, "dd-MM-yyyy");
}

/**
 * Período legível:
 * - "01-12-2026 a 31-12-2026"
 * - "a partir de 01-12-2026"
 * - "até 31-12-2026"
 */
export function formatPeriodForFilename(
  from?: string,
  to?: string,
  prefix?: string
): string | null {
  let period: string | null = null;

  if (from && to) {
    period = `${formatDateForFilename(from)} a ${formatDateForFilename(to)}`;
  } else if (from) {
    period = `a partir de ${formatDateForFilename(from)}`;
  } else if (to) {
    period = `até ${formatDateForFilename(to)}`;
  }

  return period && prefix ? `${prefix} ${period}` : period;
}
