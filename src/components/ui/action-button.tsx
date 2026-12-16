import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ActionButtonTone = "primary" | "secondary";

const TONE_CLASSES: Record<ActionButtonTone, { root: string; icon: string }> = {
  primary: {
    root: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
    icon: "bg-black/15",
  },
  secondary: {
    root: "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/90",
    icon: "bg-black/20",
  },
};

export interface ActionButtonProps extends ComponentProps<"button"> {
  icon: ReactNode;
  tone?: ActionButtonTone;
}

/**
 * Botão de ação do cabeçalho das páginas: o ícone fica num bloco próprio à
 * esquerda, separado do texto, com a mesma cor do botão um tom mais escuro.
 */
export function ActionButton({
  icon,
  tone = "secondary",
  className,
  children,
  type = "button",
  ...props
}: ActionButtonProps) {
  const toneClasses = TONE_CLASSES[tone];

  return (
    <button
      type={type}
      className={cn(
        "group/action inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-md text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
        toneClasses.root,
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "flex w-8 items-center justify-center [&_svg]:size-4 [&_svg]:shrink-0",
          toneClasses.icon
        )}
      >
        {icon}
      </span>
      <span className="flex items-center px-3">{children}</span>
    </button>
  );
}
