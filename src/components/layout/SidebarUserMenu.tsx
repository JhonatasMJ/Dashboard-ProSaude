import { useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ConfirmModal } from "@/components/ConfirmModal";
import { SidebarMenuItem } from "@/components/layout/SidebarMenuItem";
import { LogoutIcon } from "@/components/ui/Logout";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { useAuth } from "@/contexts/auth.context";
import {
  formatUserRole,
  getUserInitials,
} from "@/shared/helpers/user.helper";
import { cn } from "@/lib/utils";

interface SidebarUserMenuProps {
  /** Sidebar recolhida no desktop: mostra só o avatar. */
  collapsed?: boolean;
}

export function SidebarUserMenu({ collapsed = false }: SidebarUserMenuProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setLogoutModalOpen(false);
    navigate("/", { replace: true });
  };

  if (!user) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "group/nav flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-left outline-none",
            "transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary/30",
            collapsed && "lg:justify-center lg:px-0"
          )}
          title={collapsed ? user.name : undefined}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
            {getUserInitials(user.name)}
          </span>
          <span className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
            <span className="block truncate text-sm font-medium text-foreground">
              {user.name}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {formatUserRole(user.role)}
            </span>
          </span>
          <ChevronsUpDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground",
              collapsed && "lg:hidden"
            )}
          />
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side="top"
          align="start"
          sideOffset={6}
          className="w-52 p-1"
        >
          <SidebarMenuItem
            icon={LogoutIcon}
            variant="destructive"
            onClick={() => setLogoutModalOpen(true)}
          >
            Sair
          </SidebarMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmModal
        open={logoutModalOpen}
        onOpenChange={setLogoutModalOpen}
        title="Sair da conta"
        description={
          <>
            Tem certeza que deseja encerrar sua sessão
            {user.name ? (
              <>
                {" "}
                como <strong>{user.name}</strong>
              </>
            ) : null}
            ? Será necessário fazer login novamente para acessar o painel.
          </>
        }
        confirmLabel="Sair"
        cancelLabel="Cancelar"
        confirmVariant="destructive"
        onConfirm={handleLogout}
      />
    </>
  );
}
