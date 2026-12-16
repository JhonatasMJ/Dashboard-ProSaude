import { cn } from "@/lib/utils";

export const DATA_TABLE_HEAD_CLASS =
  "h-10 px-4 text-xs font-medium text-muted-foreground";

export const DATA_TABLE_CELL_CLASS = "px-4 py-3";

export const DATA_TABLE_COMPACT_CELL_CLASS = "px-3 py-2.5";

export const DATA_TABLE_HEADER_ROW_CLASS =
  "border-border bg-muted/50 hover:bg-muted/50";

export function getDataTableRowClassName(rowIndex: number) {
  return cn(
    "border-border/60 transition-colors hover:bg-muted/50",
    rowIndex % 2 === 0 ? "bg-background" : "bg-muted/20"
  );
}
