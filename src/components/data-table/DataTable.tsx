import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { useAutoPageSize } from "@/components/data-table/use-auto-page-size";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTableSkeleton } from "@/components/data-table/DataTableSkeleton";

export interface DataTableEmptyState {
  title: string;
  description: ReactNode;
  action?: ReactNode;
}

export interface DataTableSelection {
  /** Quantidade de linhas selecionadas; a barra só aparece quando > 0. */
  count: number;
  label: (count: number) => string;
  /** Ações em lote (ex.: "Marcar como pagas"). */
  actions: ReactNode;
  onClear: () => void;
}

export interface DataTableProps {
  /** Barra flutuante de ações em lote, exibida com linhas selecionadas. */
  selection?: DataTableSelection;
  filters?: ReactNode;
  warning?: ReactNode;
  isLoading: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty: boolean;
  hasActiveFilters?: boolean;
  emptyState: DataTableEmptyState;
  filteredEmptyState?: DataTableEmptyState;
  skeleton?: ReactNode;
  skeletonColumns?: number;
  children: ReactNode;
  overlays?: ReactNode;
  /**
   * Recebe quantas linhas cabem na altura disponível da tela. Use para
   * ajustar o tamanho da página da listagem.
   */
  onPageSizeChange?: (pageSize: number) => void;
}

export function DataTable({
  selection,
  filters,
  warning,
  isLoading,
  error,
  onRetry,
  isEmpty,
  hasActiveFilters = false,
  emptyState,
  filteredEmptyState,
  skeleton,
  skeletonColumns,
  children,
  overlays,
  onPageSizeChange,
}: DataTableProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const skeletonRef = useRef<HTMLDivElement>(null);
  useAutoPageSize(contentRef, skeletonRef, onPageSizeChange);

  const filteredState = filteredEmptyState ?? {
    title: "Nenhum resultado encontrado",
    description: "Ajuste os filtros e tente novamente.",
  };

  return (
    <>
      <Card className="relative flex flex-col gap-0 overflow-hidden rounded-lg border border-border bg-card py-0 shadow-xs ring-0">
        {filters || warning ? (
          <div className="flex flex-col gap-3 border-b border-border px-5 py-4">
            {filters}
            {warning}
          </div>
        ) : null}


        {isLoading &&
          (skeleton ?? (
            <DataTableSkeleton
              ref={onPageSizeChange ? skeletonRef : undefined}
              columns={skeletonColumns}
              fill={Boolean(onPageSizeChange)}
            />
          ))}

        {!isLoading && error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-12 text-center">
            <p className="text-sm text-destructive">{error}</p>
            {onRetry ? (
              <Button
                variant="outline"
                size="sm"
                className="rounded-md"
                onClick={onRetry}
              >
                Tentar novamente
              </Button>
            ) : null}
          </div>
        )}

        {isEmpty && !hasActiveFilters && !isLoading && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-16 text-center">
            <div className="space-y-1">
              <p className="font-medium text-foreground">{emptyState.title}</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {emptyState.description}
              </p>
            </div>
            {emptyState.action}
          </div>
        )}

        {isEmpty && hasActiveFilters && !isLoading && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-16 text-center">
            <p className="font-medium text-foreground">{filteredState.title}</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {filteredState.description}
            </p>
            {filteredState.action}
          </div>
        )}

        {!isLoading && !error && !isEmpty && (
          <>
          {selection && selection.count > 0 ? (
            <div
              role="toolbar"
              aria-label="Ações em lote"
              className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-border bg-popover py-1.5 pr-1.5 pl-4 shadow-lg"
            >
              <p className="mr-2 text-sm font-medium whitespace-nowrap text-foreground">
                {selection.label(selection.count)}
              </p>
              {selection.actions}
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-md text-muted-foreground"
                onClick={selection.onClear}
                aria-label="Limpar seleção"
                title="Limpar seleção"
              >
                <X className="size-4" aria-hidden />
              </Button>
            </div>
          ) : null}

          <div
            ref={contentRef}
            className="flex flex-col [&_tbody_tr]:h-(--auto-row-height)"
          >
            {children}
          </div>
          </>
        )}
      </Card>

      {overlays}
    </>
  );
}
