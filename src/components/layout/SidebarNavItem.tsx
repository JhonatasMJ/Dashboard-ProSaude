import { NavLink } from "react-router-dom";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/Tooltip";
import { SidebarIconBox } from "@/components/layout/SidebarIconBox";
import { useAnimatedIconHover } from "@/components/layout/SidebarAnimatedIcon";
import type { NavItem } from "@/config/navigation";
import { cn } from "@/lib/utils";

const NAV_ICON_SIZE = 18;

interface SidebarNavItemProps {
  item: NavItem;
  onNavigate?: () => void;
  /** Sidebar recolhida no desktop: só o ícone, com o nome em tooltip. */
  collapsed?: boolean;
}

export function SidebarNavItem({
  item,
  onNavigate,
  collapsed = false,
}: SidebarNavItemProps) {
  const { iconRef, rowHandlers } = useAnimatedIconHover();

  const link = (
    <NavLink
      to={item.href}
      end={item.end}
      onClick={onNavigate}
      {...rowHandlers}
      className={({ isActive }) =>
        cn(
          "group/nav flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors",
          isActive
            ? "bg-primary/10 font-medium text-primary"
            : "text-foreground/80 hover:bg-muted hover:text-foreground",
          collapsed && "lg:justify-center lg:px-0"
        )
      }
    >
      {({ isActive }) => (
        <>
          <SidebarIconBox active={isActive} className="size-5">
            <item.icon ref={iconRef} size={NAV_ICON_SIZE} />
          </SidebarIconBox>
          <span className={cn("truncate", collapsed && "lg:hidden")}>
            {item.title}
          </span>
        </>
      )}
    </NavLink>
  );

  if (!collapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right" sideOffset={8}>
        {item.title}
      </TooltipContent>
    </Tooltip>
  );
}
