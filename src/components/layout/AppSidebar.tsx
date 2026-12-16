import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import logo from "@/assets/logo.svg";
import { SidebarNavItem } from "@/components/layout/SidebarNavItem";
import { SidebarUserMenu } from "@/components/layout/SidebarUserMenu";
import { Button } from "@/components/ui/Button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { getDashboardNavSections } from "@/config/navigation";
import { useAuth } from "@/contexts/auth.context";
import { APP_VERSION } from "@/shared/constants/app-version";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
  /** Só ícones (desktop). No mobile a gaveta abre sempre completa. */
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export function AppSidebar({
  open,
  onClose,
  collapsed,
  onToggleCollapsed,
}: AppSidebarProps) {
  /** Classes aplicadas apenas no desktop quando a sidebar está recolhida. */
  const whenCollapsed = (classes: string) => (collapsed ? classes : "");

  const { user } = useAuth();
  const navSections = getDashboardNavSections(user?.role);

  return (
    <>
      <div
        aria-hidden={!open}
        className={cn(
          "fixed inset-0 z-40 bg-black/40 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-svh w-[min(100vw-3rem,16rem)] flex-col border-r border-border bg-white shadow-lg transition-transform duration-200 ease-out lg:static lg:z-auto lg:shrink-0 lg:translate-x-0 lg:shadow-none lg:transition-[width]",
          collapsed ? "lg:w-17" : "lg:w-68",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div
          className={cn(
            "relative flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-5 lg:pr-3",
            whenCollapsed("lg:justify-center lg:px-0")
          )}
        >
          <img
            src={logo}
            alt=""
            className="size-8 shrink-0 object-contain"
          />
          <span
            className={cn(
              "flex-1 truncate text-base font-semibold tracking-tight text-secondary",
              whenCollapsed("lg:hidden")
            )}
          >
            ProSaúde
          </span>
          {collapsed ? null : (
            <SidebarToggleButton collapsed={false} onToggle={onToggleCollapsed} />
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute right-2 top-1/2 -translate-y-1/2 lg:hidden"
            aria-label="Fechar menu"
            onClick={onClose}
          >
            <X className="size-5" />
          </Button>
        </div>

        <nav
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-4",
            whenCollapsed("lg:px-2.5")
          )}
        >
          {collapsed ? (
            <div className="hidden justify-center lg:flex">
              <SidebarToggleButton collapsed onToggle={onToggleCollapsed} />
            </div>
          ) : null}
          {navSections.map((section, sectionIndex) => (
            <div key={section.label ?? `section-${sectionIndex}`} className="space-y-1">
              {section.label ? (
                <p
                  className={cn(
                    "px-2.5 pb-1 text-xs font-medium text-muted-foreground",
                    whenCollapsed("lg:hidden")
                  )}
                >
                  {section.label}
                </p>
              ) : null}
              <div className="space-y-0.5">
                {section.items.map((item) => (
                  <SidebarNavItem
                    key={item.href}
                    item={item}
                    onNavigate={onClose}
                    collapsed={collapsed}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className={cn("border-t border-border px-3 py-2", whenCollapsed("lg:px-2.5"))}>
          <SidebarUserMenu collapsed={collapsed} />
        </div>

        <p className="border-t border-border py-2 text-center text-[11px] tabular-nums text-muted-foreground">
          <span className={cn(whenCollapsed("lg:hidden"))}>Versão </span>
          {APP_VERSION}
        </p>
      </aside>
    </>
  );
}

function SidebarToggleButton({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const label = collapsed ? "Expandir menu" : "Recolher menu";
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggle}
            aria-label={label}
            className="hidden size-9 rounded-md text-muted-foreground hover:text-foreground lg:inline-flex"
          >
            <Icon className="size-4.5" aria-hidden />
          </Button>
        }
      />
      <TooltipContent side={collapsed ? "right" : "bottom"}>{label}</TooltipContent>
    </Tooltip>
  );
}
