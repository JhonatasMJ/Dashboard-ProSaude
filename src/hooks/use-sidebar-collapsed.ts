import { useCallback, useState } from "react";

const STORAGE_KEY = "prosaude:sidebar-collapsed";

function readStoredValue(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

/** Estado "recolhido" da sidebar no desktop, lembrado entre visitas. */
export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(readStoredValue);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Sem localStorage (modo privado etc.): mantém só em memória.
      }
      return next;
    });
  }, []);

  return { collapsed, toggleCollapsed };
}
