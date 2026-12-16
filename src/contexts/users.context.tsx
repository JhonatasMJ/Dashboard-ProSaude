import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRequestGeneration } from "@/hooks/use-request-generation";
import {
  FILTER_DEBOUNCE_MS,
  TABLE_PAGE_SIZE,
} from "@/shared/constants/app.constants";
import { getApiErrorMessage } from "@/shared/helpers/api-error.helper";
import {
  formToUserRegisterPayload,
  type UserRegisterFormData,
} from "@/schemas/user-register.schema";
import { removeItemFromPaginatedList } from "@/shared/helpers/paginated-list.helper";
import type { IUser } from "@/shared/interfaces/https/user";
import type { IPaginationMeta } from "@/shared/interfaces/https/pagination";
import { userService } from "@/shared/services/user.service";

export interface UsersContextValue {
  users: IUser[];
  meta: IPaginationMeta | null;
  isLoading: boolean;
  isSubmitting: boolean;
  error: string | null;
  nameFilter: string;
  page: number;
  setNameFilter: (value: string) => void;
  setPage: (page: number) => void;
  /** Linhas por página, calculadas pela tabela conforme a altura da tela. */
  pageSize: number;
  setPageSize: (pageSize: number) => void;
  refetch: () => Promise<void>;
  createUser: (data: UserRegisterFormData) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
}

const UsersContext = createContext<UsersContextValue | null>(null);

export function UsersProvider({ children }: { children: ReactNode }) {
  const { startRequest, isStaleRequest, invalidateRequests } =
    useRequestGeneration();
  const [users, setUsers] = useState<IUser[]>([]);
  const [meta, setMeta] = useState<IPaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(TABLE_PAGE_SIZE);
  const [nameFilter, setNameFilter] = useState("");
  const [debouncedName, setDebouncedName] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedName(nameFilter.trim());
      setPage(1);
      setIsLoading(true);
    }, FILTER_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [nameFilter]);

  const handlePageSizeChange = useCallback(
    (nextPageSize: number) => {
      if (nextPageSize === pageSize) return;
      setPageSizeState(nextPageSize);
      setPage(1);
      setIsLoading(true);
    },
    [pageSize]
  );

  const handlePageChange = useCallback((nextPage: number) => {
    setIsLoading(true);
    setPage(nextPage);
  }, []);

  const fetchUsers = useCallback(
    async (showLoading = false) => {
      const requestId = startRequest();

      if (showLoading) {
        setIsLoading(true);
      }

      try {
        const response = await userService.list({
          page,
          pageSize,
          ...(debouncedName ? { name: debouncedName } : {}),
        });

        if (isStaleRequest(requestId)) return;

        setUsers(response.data);
        setMeta(response.meta);
        setError(null);
      } catch (err) {
        if (isStaleRequest(requestId)) return;

        setUsers([]);
        setMeta(null);
        setError(
          getApiErrorMessage(err, "Não foi possível carregar os usuários.")
        );
      } finally {
        if (!isStaleRequest(requestId)) {
          setIsLoading(false);
        }
      }
    },
    [page, pageSize, debouncedName, startRequest, isStaleRequest]
  );

  useEffect(() => {
    let active = true;
    const requestId = startRequest();

    userService
      .list({
        page,
        pageSize,
        ...(debouncedName ? { name: debouncedName } : {}),
      })
      .then((response) => {
        if (!active || isStaleRequest(requestId)) return;
        setUsers(response.data);
        setMeta(response.meta);
        setError(null);
      })
      .catch((err) => {
        if (!active || isStaleRequest(requestId)) return;
        setUsers([]);
        setMeta(null);
        setError(
          getApiErrorMessage(err, "Não foi possível carregar os usuários.")
        );
      })
      .finally(() => {
        if (active && !isStaleRequest(requestId)) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page, pageSize, debouncedName, startRequest, isStaleRequest]);

  const createUser = useCallback(
    async (formData: UserRegisterFormData) => {
      setIsSubmitting(true);
      try {
        await userService.register(formToUserRegisterPayload(formData));
        invalidateRequests();
        if (page === 1) {
          await fetchUsers();
        } else {
          setIsLoading(true);
          setPage(1);
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [page, fetchUsers, invalidateRequests]
  );

  const deleteUser = useCallback(
    async (id: string) => {
      setIsSubmitting(true);
      try {
        await userService.delete(id);
        invalidateRequests();

        const isLastOnPage = users.length === 1;
        const { items, meta: nextMeta } = removeItemFromPaginatedList(
          users,
          id,
          meta
        );
        setUsers(items);
        setMeta(nextMeta);

        if (isLastOnPage && page > 1) {
          setIsLoading(true);
          setPage((current) => current - 1);
        } else {
          await fetchUsers();
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [users, meta, page, fetchUsers, invalidateRequests]
  );

  const value = useMemo<UsersContextValue>(
    () => ({
      users,
      meta,
      isLoading,
      isSubmitting,
      error,
      nameFilter,
      page,
      setNameFilter,
      setPage: handlePageChange,
      pageSize,
      setPageSize: handlePageSizeChange,
      refetch: () => fetchUsers(true),
      createUser,
      deleteUser,
    }),
    [
      users,
      meta,
      isLoading,
      isSubmitting,
      error,
      nameFilter,
      page,
      handlePageChange,
      pageSize,
      handlePageSizeChange,
      fetchUsers,
      createUser,
      deleteUser,
    ]
  );

  return (
    <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
  );
}

export function useUsers() {
  const context = useContext(UsersContext);

  if (!context) {
    throw new Error("useUsers deve ser usado dentro de UsersProvider");
  }

  return context;
}
