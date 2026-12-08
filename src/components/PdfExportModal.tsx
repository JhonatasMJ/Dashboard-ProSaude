import { LoadingModal, type LoadingModalProps } from "@/components/LoadingModal";

/**
 * Modal de progresso para geração de PDF.
 * Use junto com `usePdfExport`: `<PdfExportModal {...pdfExport.modalProps} />`.
 */
export function PdfExportModal(props: LoadingModalProps) {
  return <LoadingModal {...props} />;
}
