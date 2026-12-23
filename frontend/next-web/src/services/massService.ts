import { cache } from "react";
import { apiGet, apiGetOrNull } from "@/lib/api";
import { MassDetail } from "@/types/event/massDetail";
import { WeeklyMassScheduleDay } from "@/types/event/weeklyMassSchedule";
import {
  ApiMass,
  ApiMassDetail,
  buildWeeklySchedule,
  getWeekRange,
  parseMassId,
  toMassDetail,
} from "@/services/massMappers";

const LIMIT = 100; // máximo que a API aceita por página

// Missas de hoje até daqui a 6 dias, já agrupadas por dia (fuso de SP).
export async function getWeeklyMassSchedule(): Promise<WeeklyMassScheduleDay[]> {
  const now = new Date();
  const { startDate, endDate } = getWeekRange(now);
  const result = await apiGet<{ data: ApiMass[] }>("/masses", {
    startDate,
    endDate,
    limit: LIMIT,
    order: "asc",
  });
  return buildWeeklySchedule(result.data, now);
}

// cache(): a página e os metadados usam a mesma resposta.
export const getMassDetail = cache(async (rawId: string): Promise<MassDetail | null> => {
  const id = parseMassId(rawId);
  if (id === null) return null;

  const mass = await apiGetOrNull<ApiMassDetail>(`/masses/${id}`);
  return mass && toMassDetail(mass);
});