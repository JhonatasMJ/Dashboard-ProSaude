import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

const MIN_ROWS = 5;
const MAX_ROWS = 50;
/** Altura usada até a primeira linha ser renderizada e medida. */
const FALLBACK_ROW_HEIGHT = 53;
/** Altura reservada para a paginação quando ela está escondida (1 página). */
const FALLBACK_PAGINATION_HEIGHT = 51;
const RESIZE_DEBOUNCE_MS = 150;
/** Variável CSS lida pelas linhas da tabela (`[&_tbody_tr]:h-(--auto-row-height)`). */
const ROW_HEIGHT_VAR = "--auto-row-height";
/** Variável CSS lida pelas linhas do esqueleto de carregamento. */
const SKELETON_ROW_HEIGHT_VAR = "--skeleton-row-height";

function findScrollContainer(element: HTMLElement): HTMLElement {
  let current = element.parentElement;
  while (current) {
    const { overflowY } = getComputedStyle(current);
    if (overflowY === "auto" || overflowY === "scroll") return current;
    current = current.parentElement;
  }
  return document.documentElement;
}

function readPx(
  element: Element | null | undefined,
  property: "borderBottomWidth" | "paddingBottom"
) {
  if (!element) return 0;
  return parseFloat(getComputedStyle(element)[property]) || 0;
}

/**
 * Espaço vertical entre o topo de `start` e o fim da área visível,
 * descontando a borda inferior do card e o espaçamento inferior da página.
 * `wrapper` é o elemento filho direto do card.
 */
function getAvailableHeight(start: Element, wrapper: HTMLElement) {
  const scroller = findScrollContainer(wrapper);
  const scrollerTop =
    scroller === document.documentElement
      ? 0
      : scroller.getBoundingClientRect().top;
  const startTop =
    start.getBoundingClientRect().top - scrollerTop + scroller.scrollTop;
  const card = wrapper.parentElement;

  return (
    scroller.clientHeight -
    startTop -
    readPx(card, "borderBottomWidth") -
    readPx(card?.parentElement, "paddingBottom")
  );
}

/**
 * Calcula quantas linhas cabem entre o topo do corpo da tabela e o fim da
 * área visível (descontando a paginação) e chama `onPageSizeChange` quando o
 * número muda. Também estica as linhas para a página cheia ocupar o espaço
 * exato e faz o esqueleto de carregamento (`skeletonRef`) ocupar a mesma
 * altura que a tabela cheia, evitando o "pulo" ao terminar de carregar.
 */
export function useAutoPageSize(
  contentRef: RefObject<HTMLDivElement | null>,
  skeletonRef: RefObject<HTMLDivElement | null>,
  onPageSizeChange?: (pageSize: number) => void
) {
  const rowHeightRef = useRef(FALLBACK_ROW_HEIGHT);
  const stretchedRowHeightRef = useRef(FALLBACK_ROW_HEIGHT);
  const lastReportedRef = useRef<number | null>(null);
  const measureRef = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    measureRef.current = () => {
      if (!onPageSizeChange) return;

      const skeleton = skeletonRef.current;
      if (skeleton) {
        const available = getAvailableHeight(skeleton, skeleton);
        skeleton.style.height = `${Math.max(
          available,
          MIN_ROWS * stretchedRowHeightRef.current
        )}px`;
        skeleton.style.setProperty(
          SKELETON_ROW_HEIGHT_VAR,
          `${stretchedRowHeightRef.current}px`
        );
      }

      const content = contentRef.current;
      const tbody = content?.querySelector("tbody");
      if (!content || !tbody) return;

      // Mede a altura natural da linha (sem o esticamento aplicado abaixo).
      content.style.removeProperty(ROW_HEIGHT_VAR);
      const firstRow = tbody.querySelector("tr");
      if (firstRow) {
        rowHeightRef.current = firstRow.getBoundingClientRect().height;
      }

      const pagination = content.querySelector<HTMLElement>(
        '[data-slot="pagination"]'
      );
      const paginationHeight =
        pagination?.offsetHeight ?? FALLBACK_PAGINATION_HEIGHT;
      const available = getAvailableHeight(tbody, content) - paginationHeight;

      const rows = Math.min(
        MAX_ROWS,
        Math.max(MIN_ROWS, Math.floor(available / rowHeightRef.current))
      );

      // Estica as linhas para a página cheia ocupar exatamente o espaço,
      // deixando a paginação sempre colada no fim do card.
      const stretchedHeight = Math.max(rowHeightRef.current, available / rows);
      stretchedRowHeightRef.current = stretchedHeight;
      content.style.setProperty(ROW_HEIGHT_VAR, `${stretchedHeight}px`);

      if (rows !== lastReportedRef.current) {
        lastReportedRef.current = rows;
        onPageSizeChange(rows);
      }
    };

    measureRef.current();
  });

  useEffect(() => {
    let timer: number | undefined;
    const handleResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => measureRef.current(), RESIZE_DEBOUNCE_MS);
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", handleResize);
    };
  }, []);
}
