import type {
  IEmployeeExam,
  IEmployeeExamsListParams,
} from "@/shared/interfaces/https/employee-exam";
import { employeeExamService } from "@/shared/services/employee-exam.service";
import type { EmployeeExamsReportListParams } from "@/pdf/employee-exams-report.types";
import {
  fetchAllReportPages,
  type ReportFetchProgress,
} from "@/pdf/report-progress";

export async function fetchEmployeeExamsForReport(
  params: EmployeeExamsReportListParams,
  options: { onProgress?: (progress: ReportFetchProgress) => void } = {}
): Promise<IEmployeeExam[]> {
  return fetchAllReportPages(
    (page, pageSize) =>
      employeeExamService.list({
        ...params,
        page,
        pageSize,
      } satisfies IEmployeeExamsListParams),
    options
  );
}
