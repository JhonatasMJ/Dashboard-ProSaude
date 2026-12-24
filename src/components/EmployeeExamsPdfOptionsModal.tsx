import { useState } from "react";
import {
  ChartColumn,
  Receipt,
  Send,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import {
  EMPLOYEE_EXAMS_REPORT_FINANCIAL_VIEW_LABELS,
  type EmployeeExamsReportFinancialView,
} from "@/pdf";
import { cn } from "@/lib/utils";

const OPTIONS: {
  value: EmployeeExamsReportFinancialView;
  icon: LucideIcon;
  columns: string;
  hint?: string;
}[] = [
  { value: "value-only", icon: Send, columns: "Valor", hint: "Para o cliente" },
  { value: "cost-and-profit", icon: ChartColumn, columns: "Valor, custo e lucro" },
  { value: "profit", icon: TrendingUp, columns: "Valor e lucro" },
  { value: "cost", icon: Receipt, columns: "Valor e custo" },
  { value: "cost-only", icon: Wallet, columns: "Custo" },
];

interface EmployeeExamsPdfOptionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (financialView: EmployeeExamsReportFinancialView) => void;
}

/** Escolha das colunas de valores antes de exportar o relatório de vínculos. */
export function EmployeeExamsPdfOptionsModal({
  open,
  onOpenChange,
  onConfirm,
}: EmployeeExamsPdfOptionsModalProps) {
  const [financialView, setFinancialView] =
    useState<EmployeeExamsReportFinancialView>("cost-and-profit");

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="flex flex-col gap-0 overflow-hidden rounded-md p-0 data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-lg">
        <AlertDialogHeader className="px-5 pt-5 pb-4 text-left">
          <AlertDialogTitle>Exportar PDF</AlertDialogTitle>
          <AlertDialogDescription>
            Escolha quais valores aparecem no relatório.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div
          role="radiogroup"
          aria-label="Valores do relatório"
          className="mx-5 mb-5 divide-y overflow-hidden rounded-md border"
        >
          {OPTIONS.map((option) => {
            const checked = financialView === option.value;
            const Icon = option.icon;

            return (
              <label
                key={option.value}
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors",
                  checked ? "bg-primary/5" : "hover:bg-muted/40"
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-md transition-colors",
                    checked
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block text-sm text-foreground",
                      checked && "font-medium"
                    )}
                  >
                    {EMPLOYEE_EXAMS_REPORT_FINANCIAL_VIEW_LABELS[option.value]}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {option.columns}
                  </span>
                </span>
                {option.hint ? (
                  <span className="text-xs text-muted-foreground">
                    {option.hint}
                  </span>
                ) : null}
                <input
                  type="radio"
                  name="employee-exams-pdf-financial-view"
                  value={option.value}
                  checked={checked}
                  onChange={() => setFinancialView(option.value)}
                  className="size-4 shrink-0 accent-primary"
                />
              </label>
            );
          })}
        </div>

        <div className="flex w-full gap-2 border-t border-border bg-muted/50 px-5 py-4">
          <AlertDialogCancel
            variant="destructive"
            className="h-9.5 min-w-0 flex-1 rounded-md"
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            className="h-9.5 min-w-0 flex-1 rounded-md"
            onClick={() => onConfirm(financialView)}
          >
            Exportar
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
