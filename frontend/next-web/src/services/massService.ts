import { apiGet } from "@/lib/api";
import { WeeklyMassScheduleDay } from "@/types/event/weeklyMassSchedule";
import { ApiMass, buildWeeklySchedule, getWeekRange } from "@/services/massMappers";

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