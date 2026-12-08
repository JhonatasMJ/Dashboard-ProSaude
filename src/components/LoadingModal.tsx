import { Check, CheckCircle2, FileTextIcon, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/AlertDialog";
import { cn } from "@/lib/utils";

export interface LoadingModalStep {
  key: string;
  label: string;
}

export interface LoadingModalProps {
  open: boolean;
  title?: string;
  description?: string;
  /** 0–100. Sem valor, a barra fica em modo indeterminado. */
  progress?: number;
  /** Texto curto acima da barra, ex.: "1.200 de 3.400 vínculos carregados". */
  detail?: string;
  steps?: LoadingModalStep[];
  currentStep?: string;
  /** Quando true, mostra o estado de sucesso (todas as etapas concluídas). */
  complete?: boolean;
  completeTitle?: string;
  completeDescription?: string;
}

type StepStatus = "done" | "active" | "pending";

/**
 * Modal bloqueante exibido durante operações demoradas.
 * Não pode ser fechado pelo usuário: fecha sozinho quando `open` vira false.
 */
export function LoadingModal({
  open,
  title = "Carregando...",
  description = "Isso pode levar alguns instantes. Não feche esta página.",
  progress,
  detail,
  steps,
  currentStep,
  complete = false,
  completeTitle = "Concluído!",
  completeDescription = "Tudo pronto.",
}: LoadingModalProps) {
  const isDeterminate = complete || typeof progress === "number";
  const clampedProgress = complete
    ? 100
    : isDeterminate
      ? Math.min(100, Math.max(0, progress ?? 0))
      : 0;
  const currentStepIndex = steps?.findIndex((step) => step.key === currentStep);

  const getStepStatus = (index: number): StepStatus => {
    if (complete) return "done";
    if (currentStepIndex === undefined || currentStepIndex < 0) return "pending";
    if (index < currentStepIndex) return "done";
    if (index === currentStepIndex) return "active";
    return "pending";
  };

  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="flex flex-col gap-0 overflow-hidden rounded-2xl p-0 data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-xl">
        <div className="flex items-center gap-5 px-8 pt-8 pb-6">
          <div
            className={cn(
              "relative flex size-16 shrink-0 items-center justify-center rounded-2xl transition-colors duration-500",
              complete ? "bg-emerald-100" : "bg-primary/10"
            )}
          >
            {complete ? (
              <CheckCircle2
                className="size-8 text-emerald-600 animate-in zoom-in-50 duration-300"
                aria-hidden
              />
            ) : (
              <>
                <span className="absolute inset-0 animate-ping rounded-2xl bg-primary/10 [animation-duration:2s]" />
                <FileTextIcon className="relative size-7 text-primary" aria-hidden />
              </>
            )}
          </div>
          <div className="min-w-0 space-y-1.5">
            <AlertDialogTitle className="text-lg font-semibold text-foreground">
              {complete ? completeTitle : title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {complete ? completeDescription : description}
            </AlertDialogDescription>
          </div>
        </div>

        <div className="space-y-2.5 px-8 pb-7">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate text-muted-foreground" aria-live="polite">
              {complete ? "Download iniciado" : (detail ?? "Processando...")}
            </span>
            {isDeterminate ? (
              <span className="text-base font-semibold tabular-nums text-foreground">
                {Math.round(clampedProgress)}%
              </span>
            ) : null}
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={isDeterminate ? Math.round(clampedProgress) : undefined}
            className="relative h-3 w-full overflow-hidden rounded-full bg-muted"
          >
            {isDeterminate ? (
              <div
                className={cn(
                  "relative h-full overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-out",
                  complete ? "bg-emerald-500" : "bg-primary"
                )}
                style={{ width: `${clampedProgress}%` }}
              >
                {!complete ? (
                  <span className="absolute inset-0 animate-progress-shimmer bg-linear-to-r from-transparent via-white/35 to-transparent" />
                ) : null}
              </div>
            ) : (
              <div className="absolute inset-y-0 left-0 w-2/5 animate-progress-indeterminate rounded-full bg-primary" />
            )}
          </div>
        </div>

        {steps && steps.length > 0 ? (
          <ol className="grid gap-3.5 border-t bg-muted/40 px-8 py-6">
            {steps.map((step, index) => {
              const status = getStepStatus(index);

              return (
                <li key={step.key} className="flex items-center gap-3.5 text-sm">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300",
                      status === "done" &&
                        "border-primary bg-primary text-primary-foreground",
                      status === "active" &&
                        "border-primary bg-background text-primary shadow-[0_0_0_4px] shadow-primary/15",
                      status === "pending" &&
                        "border-muted-foreground/25 bg-background text-muted-foreground/40"
                    )}
                  >
                    {status === "done" ? (
                      <Check className="size-3.5 animate-in zoom-in-50 duration-200" strokeWidth={3} />
                    ) : status === "active" ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <span className="text-xs font-semibold">{index + 1}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "transition-colors duration-300",
                      status === "done" && "text-muted-foreground",
                      status === "active" && "font-medium text-foreground",
                      status === "pending" && "text-muted-foreground/60"
                    )}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>
        ) : null}

        <p className="border-t px-8 py-3.5 text-center text-xs text-muted-foreground">
          {complete
            ? "Esta janela fechará automaticamente."
            : "Não feche nem recarregue esta página."}
        </p>
      </AlertDialogContent>
    </AlertDialog>
  );
}
