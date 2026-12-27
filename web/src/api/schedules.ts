import type { ScheduleInfo } from '../model/configuration';

interface SchedulesResponse {
  schedules: Record<string, ScheduleInfo>;
}

export async function getSchedulesForDevice(deviceId: string): Promise<ScheduleInfo[]> {
  const response = await fetch(`/device-schedules/${encodeURIComponent(deviceId)}`);
  if (!response.ok) {
    throw new Error(`Unable to retrieve schedules for device ${deviceId}`);
  }

  const data = await response.json() as SchedulesResponse;
  return Object.entries(data.schedules || {}).map(([id, schedule]) => ({
    ...schedule,
    id,
  }));
}
