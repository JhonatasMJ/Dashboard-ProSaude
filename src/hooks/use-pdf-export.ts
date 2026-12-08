import { useCallback, useMemo, useRef, useState } from "react";
import type { LoadingModalStep } from "@/components/LoadingModal";
import type {
  PdfProgressCallbacks,
  PdfReportStage,
  ReportFetchProgress,
} from "@/pdf/report-progress";

export type PdfExportStep = "fetching" | PdfReportStage;

export interface UsePdfExportOptions {
  /** Título do modal. */
  title?: string;
  /** Descrição abaixo do título. */
  description?: string;
  /** Nome dos itens buscados, ex.: { singular: "vínculo", plural: "vínculos" }. */
  itemLabel?: { singular: string; plural: string };
  /** Rótulo da primeira etapa. Padrão: "Buscando {plural}". */
  fetchStepLabel?: string;
  completeTitle?: string;
  completeDescription?: string;
}

/** Quanto tempo o estado "concluído" fica na tela antes do modal fechar. */
const COMPLETE_VISIBLE_MS = 1200;
/** Tempo mínimo da última etapa antes de mostrar "concluído". */
const LAST_STAGE_VISIBLE_MS = 450;

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Busca ocupa até 75% da barra; as etapas do PDF completam o restante. */
const FETCH_PROGRESS_WEIGHT = 75;
const STAGE_PROGRESS: Record<PdfReportStage, number> = {
  preparing: 80,
  rendering: 86,
  saving: 96,
};

const numberFormatter = new Intl.NumberFormat("pt-BR");

/**
 * Controla o estado do modal de progresso de geração de PDF.
 *
 * Uso:
 * ```tsx
 * const pdfExport = usePdfExport({ itemLabel: { singular: "conta", plural: "contas" } });
 * await pdfExport.run(async ({ onFetchProgress, onStage }) => {
 *   // ...busca e gera o PDF; retorne `false` se nada foi gerado.
 * });
 * <PdfExportModal {...pdfExport.modalProps} />
 * ```
 */
export function usePdfExport(options: UsePdfExportOptions = {}) {
  const {
    title = "Gerando PDF",
    description = "Estamos reunindo os dados e montando o documento. Isso pode levar alguns instantes.",
    itemLabel,
    fetchStepLabel,
    completeTitle = "PDF gerado com sucesso!",
    completeDescription = "O download do arquivo foi iniciado.",
  } = options;

  const [isExporting, setIsExporting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [step, setStep] = useState<PdfExportStep>("fetching");
  const [progress, setProgress] = useState(0);
  const [detail, setDetail] = useState<string>();
  const totalRef = useRef<number | null>(null);

  const formatCount = useCallback(
    (count: number) => {
      const formatted = numberFormatter.format(count);
      if (!itemLabel) return formatted;
      return `${formatted} ${count === 1 ? itemLabel.singular : itemLabel.plural}`;
    },
    [itemLabel]
  );

  const callbacks = useMemo<Required<PdfProgressCallbacks>>(
    () => ({
      onFetchProgress: ({ loaded, total }: ReportFetchProgress) => {
        totalRef.current = total;
        setStep("fetching");
        setProgress(total > 0 ? (loaded / total) * FETCH_PROGRESS_WEIGHT : 0);
        setDetail(
          itemLabel
            ? `${numberFormatter.format(loaded)} de ${formatCount(total)} carregados`
            : "Carregando dados..."
        );
      },
      onStage: (stage: PdfReportStage) => {
        setStep(stage);
        setProgress(STAGE_PROGRESS[stage]);
        if (stage === "saving") {
          setDetail("Quase lá...");
        } else if (itemLabel && totalRef.current !== null) {
          setDetail(`Gerando PDF com ${formatCount(totalRef.current)}`);
        } else {
          setDetail("Montando o documento...");
        }
      },
    }),
    [itemLabel, formatCount]
  );

  const run = useCallback(
    async <T,>(
      task: (callbacks: Required<PdfProgressCallbacks>) => Promise<T>
    ): Promise<T> => {
      totalRef.current = null;
      setIsComplete(false);
      setStep("fetching");
      setProgress(0);
      setDetail("Conectando ao servidor...");
      setIsExporting(true);

      try {
        const result = await task(callbacks);
        // A tarefa retorna `false` quando não gerou nada (ex.: lista vazia).
        if (result !== false) {
          await wait(LAST_STAGE_VISIBLE_MS);
          setIsComplete(true);
          await wait(COMPLETE_VISIBLE_MS);
        }
        return result;
      } finally {
        setIsExporting(false);
      }
    },
    [callbacks]
  );

  const steps = useMemo<LoadingModalStep[]>(
    () => [
      {
        key: "fetching",
        label:
          fetchStepLabel ??
          (itemLabel ? `Buscando ${itemLabel.plural}` : "Buscando dados"),
      },
      { key: "preparing", label: "Preparando dados" },
      { key: "rendering", label: "Montando o documento" },
      { key: "saving", label: "Finalizando e salvando o arquivo" },
    ],
    [fetchStepLabel, itemLabel]
  );

  return {
    isExporting,
    run,
    modalProps: {
      open: isExporting,
      title,
      description,
      progress,
      detail,
      steps,
      currentStep: step,
      complete: isComplete,
      completeTitle,
      completeDescription,
    },
  };
}
