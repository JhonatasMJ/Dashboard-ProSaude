import type { IAccount, IAccountsListParams } from "@/shared/interfaces/https/account";
import { accountService } from "@/shared/services/account.service";
import type { AccountsReportListParams } from "@/pdf/accounts-report.types";
import {
  fetchAllReportPages,
  type ReportFetchProgress,
} from "@/pdf/report-progress";

export async function fetchAccountsForReport(
  params: AccountsReportListParams,
  options: { onProgress?: (progress: ReportFetchProgress) => void } = {}
): Promise<IAccount[]> {
  return fetchAllReportPages(
    (page, pageSize) =>
      accountService.list({
        ...params,
        page,
        pageSize,
      } satisfies IAccountsListParams),
    options
  );
}
