import { BULK_LIST_PAGE_SIZE } from "@/shared/constants/app.constants";
import type { IPaginationMeta } from "@/shared/interfaces/https/pagination";

/** Etapas de montagem de um PDF, reportadas pelos geradores. */
export type PdfReportStage = "preparing" | "rendering" | "saving";

export interface ReportFetchProgress {
  loaded: number;
  total: number;
}

export interface PdfProgressCallbacks {
  onFetchProgress?: (progress: ReportFetchProgress) => void;
  onStage?: (stage: PdfReportStage) => void;
}

/** Quantas páginas são buscadas ao mesmo tempo após a primeira. */
const REPORT_FETCH_CONCURRENCY = 4;

/**
 * A montagem do PDF é síncrona e trava a thread principal; cedemos um frame
 * antes de cada etapa pesada para a UI de progresso conseguir se atualizar.
 */
export function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });
}

/**
 * Tempo mínimo que cada etapa fica visível. A montagem costuma ser tão rápida
 * que, sem isso, as etapas passam direto e o usuário não as vê.
 */
const MIN_STAGE_VISIBLE_MS = 450;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Reporta a etapa, garante que a etapa anterior ficou visível pelo tempo
 * mínimo e cede um frame para a UI renderizar antes de continuar.
 */
export function createStageReporter(onStage?: (stage: PdfReportStage) => void) {
  let lastStageAt: number | null = null;

  return async (stage: PdfReportStage) => {
    if (onStage && lastStageAt !== null) {
      const remaining = MIN_STAGE_VISIBLE_MS - (performance.now() - lastStageAt);
      if (remaining > 0) await wait(remaining);
    }
    onStage?.(stage);
    lastStageAt = performance.now();
    await yieldToBrowser();
  };
}

/**
 * Busca todas as páginas de uma listagem paginada: a primeira sozinha (para
 * descobrir o total) e as demais em paralelo, mantendo a ordem original.
 */
export async function fetchAllReportPages<T>(
  fetchPage: (
    page: number,
    pageSize: number
  ) => Promise<{ data: T[]; meta: IPaginationMeta }>,
  options: {
    onProgress?: (progress: ReportFetchProgress) => void;
    pageSize?: number;
    concurrency?: number;
  } = {}
): Promise<T[]> {
  const {
    onProgress,
    pageSize = BULK_LIST_PAGE_SIZE,
    concurrency = REPORT_FETCH_CONCURRENCY,
  } = options;

  const first = await fetchPage(1, pageSize);
  const total = first.meta.total;
  const totalPages = first.meta.totalPages;
  const pages: T[][] = new Array(Math.max(totalPages, 1));
  pages[0] = first.data;

  let loaded = first.data.length;
  onProgress?.({ loaded, total });

  let nextPage = 2;
  const worker = async () => {
    while (nextPage <= totalPages) {
      const page = nextPage;
      nextPage += 1;
      const response = await fetchPage(page, pageSize);
      pages[page - 1] = response.data;
      loaded += response.data.length;
      onProgress?.({ loaded: Math.min(loaded, total), total });
    }
  };

  await Promise.all(
    Array.from(
      { length: Math.min(concurrency, Math.max(totalPages - 1, 0)) },
      worker
    )
  );

  return pages.flat();
}
