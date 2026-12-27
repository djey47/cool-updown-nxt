import type { ScheduleInfo } from '../model/configuration';

interface SchedulesResponse {
  schedules: Record<string, ScheduleInfo>;
}

export async function patchScheduleEnabled(scheduleId: string, enabled: boolean): Promise<void> {
  const response = await fetch(`/schedules/${encodeURIComponent(scheduleId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  });
  if (!response.ok) {
    throw new Error(`Unable to update schedule ${scheduleId}`);
  }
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
