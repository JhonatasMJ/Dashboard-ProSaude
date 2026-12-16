/** Tupla RGB mutável exigida por jspdf-autotable. */
export type PdfRgbColor = [number, number, number];

/** Cores da marca ProSaúde para relatórios PDF (RGB 0–255). */
export const PDF_BRAND = {
  secondary: [0, 24, 74],
} satisfies Record<string, PdfRgbColor>;

/**
 * Paleta neutra de documento: texto quase preto, cinzas para rótulos,
 * linhas finas e preenchimentos discretos (padrão de documento corporativo).
 */
export const PDF_DOC = {
  ink: [33, 37, 41],
  muted: [108, 117, 125],
  rule: [206, 212, 218],
  ruleStrong: [73, 80, 87],
  headFill: [241, 243, 245],
  zebra: [245, 245, 245],
  white: [255, 255, 255],
} satisfies Record<string, PdfRgbColor>;

/** Cores dos valores monetários (tons escuros para leitura em impressão). */
export const PDF_AMOUNT_COLORS = {
  value: [0, 24, 74],
  cost: [185, 28, 28],
  profit: [21, 128, 61],
} satisfies Record<string, PdfRgbColor>;

/** Cores de status de pagamento. */
export const PDF_STATUS_COLORS = {
  paid: [21, 128, 61],
  pending: [180, 83, 9],
  overdue: [185, 28, 28],
  partial: [0, 24, 74],
} satisfies Record<string, PdfRgbColor>;

export const PDF_LAYOUT = {
  marginX: 14,
  marginTop: 12,
  footerHeight: 12,
  runningHeaderHeight: 16,
} as const;
