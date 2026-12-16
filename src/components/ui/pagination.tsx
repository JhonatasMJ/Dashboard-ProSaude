import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { IPaginationMeta } from "@/shared/interfaces/https/pagination";

export type PaginationProps = {
  onPageChange: (page: number) => void;
  disabled?: boolean;
  hideWhenSinglePage?: boolean;
  className?: string;
  previousLabel?: string;
  nextLabel?: string;
} & PaginationDataProps;

type PaginationDataProps =
  | { meta: IPaginationMeta }
  | {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    };

/** Quantidade fixa de posições na barra, para ela não "pular" ao navegar. */
const MAX_VISIBLE_SLOTS = 7;

const numberFormatter = new Intl.NumberFormat("pt-BR");

function resolvePaginationProps(props: PaginationDataProps): IPaginationMeta {
  if ("meta" in props) {
    return props.meta;
  }

  return {
    page: props.page,
    pageSize: props.pageSize,
    total: props.total,
    totalPages: props.totalPages,
  };
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

/**
 * Sempre devolve até 7 posições: primeira, última, vizinhas da atual e
 * reticências onde houver salto.
 */
function getVisiblePages(
  currentPage: number,
  totalPages: number
): (number | "ellipsis")[] {
  if (totalPages <= MAX_VISIBLE_SLOTS) {
    return range(1, totalPages);
  }

  if (currentPage <= 4) {
    return [...range(1, 5), "ellipsis", totalPages];
  }

  if (currentPage >= totalPages - 3) {
    return [1, "ellipsis", ...range(totalPages - 4, totalPages)];
  }

  return [
    1,
    "ellipsis",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis",
    totalPages,
  ];
}

const BASE_BUTTON_CLASS =
  "inline-flex size-7.5 shrink-0 cursor-pointer items-center justify-center rounded-md border text-xs shadow-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

const IDLE_BUTTON_CLASS =
  "border-border bg-background text-foreground hover:border-primary/40 hover:bg-muted";

function StepButton({
  direction,
  label,
  disabled,
  onClick,
}: {
  direction: "previous" | "next";
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(BASE_BUTTON_CLASS, IDLE_BUTTON_CLASS)}
    >
      <Icon className="size-3.5" aria-hidden />
    </button>
  );
}

export function Pagination({
  onPageChange,
  disabled = false,
  hideWhenSinglePage = true,
  className,
  previousLabel = "Anterior",
  nextLabel = "Próxima",
  ...props
}: PaginationProps) {
  const { page, pageSize, total, totalPages } = resolvePaginationProps(props);

  if (hideWhenSinglePage && totalPages <= 1) {
    return null;
  }

  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const visiblePages = getVisiblePages(page, totalPages);

  const goTo = (target: number) => {
    if (target >= 1 && target <= totalPages && target !== page && !disabled) {
      onPageChange(target);
    }
  };

  return (
    <div
      data-slot="pagination"
      className={cn(
        "flex w-full flex-col gap-3 border-t border-border px-5 py-2.5 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <p className="text-sm text-muted-foreground tabular-nums">
        Mostrando{" "}
        <span className="font-medium text-foreground">
          {numberFormatter.format(start)}–{numberFormatter.format(end)}
        </span>{" "}
        de{" "}
        <span className="font-medium text-foreground">
          {numberFormatter.format(total)}
        </span>{" "}
        {total === 1 ? "registro" : "registros"}
      </p>

      <nav
        aria-label="Paginação"
        className="flex items-center justify-between gap-1 sm:justify-end"
      >
        <StepButton
          direction="previous"
          label={previousLabel}
          disabled={disabled || page <= 1}
          onClick={() => goTo(page - 1)}
        />

        <span className="flex h-7.5 flex-1 items-center justify-center rounded-md border border-border px-3 text-xs text-muted-foreground tabular-nums sm:hidden">
          Página <span className="font-medium text-foreground">{page}</span> de{" "}
          {totalPages}
        </span>

        <ul className="hidden items-center gap-1 sm:flex">
          {visiblePages.map((item, index) =>
            item === "ellipsis" ? (
              <li
                key={`ellipsis-${index}`}
                aria-hidden
                className="flex size-7.5 items-center justify-center text-xs text-muted-foreground"
              >
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  aria-label={`Página ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  disabled={disabled}
                  onClick={() => goTo(item)}
                  className={cn(
                    BASE_BUTTON_CLASS,
                    "w-auto min-w-7.5 px-1.5 tabular-nums",
                    item === page
                      ? "border-primary bg-primary font-semibold text-primary-foreground"
                      : IDLE_BUTTON_CLASS
                  )}
                >
                  {item}
                </button>
              </li>
            )
          )}
        </ul>

        <StepButton
          direction="next"
          label={nextLabel}
          disabled={disabled || page >= totalPages}
          onClick={() => goTo(page + 1)}
        />
      </nav>
    </div>
  );
}
