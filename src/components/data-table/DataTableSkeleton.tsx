import type { Ref } from "react";
import { TABLE_PAGE_SIZE } from "@/shared/constants/app.constants";
import { cn } from "@/lib/utils";

/** Linhas renderizadas no modo `fill`; o excedente fica escondido. */
const FILL_ROW_COUNT = 50;

interface DataTableSkeletonProps {
  ref?: Ref<HTMLDivElement>;
  rowCount?: number;
  columns?: number;
  /**
   * Ocupa a altura definida pelo `useAutoPageSize` (mesma da tabela cheia),
   * com linhas da mesma altura das linhas reais.
   */
  fill?: boolean;
}

export function DataTableSkeleton({
  ref,
  rowCount = TABLE_PAGE_SIZE,
  columns = 4,
  fill = false,
}: DataTableSkeletonProps) {
  return (
    <div
      ref={ref}
      aria-busy="true"
      aria-label="Carregando"
      className={cn("divide-y divide-border", fill && "overflow-hidden")}
    >
      <div className="flex h-10 items-center gap-4 bg-muted/50 px-4">
        <div className="h-3 w-24 rounded-md bg-muted" />
      </div>
      {Array.from({ length: fill ? FILL_ROW_COUNT : rowCount }).map(
        (_, index) => (
          <div
            key={index}
            className={cn(
              "flex animate-pulse items-center gap-4 px-4",
              fill ? "h-(--skeleton-row-height,53px)" : "py-3.5"
            )}
          >
            <div className="h-4 w-40 flex-1 rounded-md bg-muted" />
            {columns > 1 && (
              <div className="hidden h-4 w-24 rounded-md bg-muted md:block" />
            )}
            {columns > 2 && (
              <div className="hidden h-4 w-28 rounded-md bg-muted lg:block" />
            )}
            {columns > 3 && (
              <div className="hidden h-4 w-32 rounded-md bg-muted xl:block" />
            )}
            <div className="h-8 w-16 rounded-md bg-muted" />
          </div>
        )
      )}
    </div>
  );
}
