import { useEffect, useState } from "react";
import { fetchAllPaginated } from "@/shared/helpers/fetch-all-paginated.helper";
import type { IExam } from "@/shared/interfaces/https/exam";
import { examService } from "@/shared/services/exam.service";

const NO_EXAMS: IExam[] = [];

interface CompanyExamsResult {
  companyId: string;
  exams: IExam[];
}

/**
 * Carrega todos os exames do catálogo de uma empresa. Enquanto a resposta da
 * empresa atual não chega, `isLoading` é true e `exams` fica vazio.
 */
export function useCompanyExams(companyId: string | undefined) {
  const [result, setResult] = useState<CompanyExamsResult | null>(null);

  useEffect(() => {
    if (!companyId) return;

    let active = true;

    fetchAllPaginated((page, pageSize) =>
      examService.list({ page, pageSize, companyId })
    )
      .then((exams) => {
        if (active) setResult({ companyId, exams });
      })
      .catch(() => {
        if (active) setResult({ companyId, exams: NO_EXAMS });
      });

    return () => {
      active = false;
    };
  }, [companyId]);

  const isCurrent = Boolean(companyId) && result?.companyId === companyId;

  return {
    exams: isCurrent && result ? result.exams : NO_EXAMS,
    isLoading: Boolean(companyId) && !isCurrent,
  };
}
