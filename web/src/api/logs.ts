import { API_LOGS } from '../common/api';
import type { ServerLogsResponse } from '../model/logs';

export async function getServerLogs(maxNbEvents = 100): Promise<ServerLogsResponse> {
  const response = await fetch(`${API_LOGS}?maxNbEvents=${maxNbEvents}`);

  if (!response.ok) {
    throw new Error(`Unable to retrieve server logs (${response.status})`);
  }

  if (response.status === 204) {
    return {
      entryCount: 0,
      totalEntryCount: 0,
      logs: [],
      fileSizeBytes: 0,
    };
  }

  return response.json() as Promise<ServerLogsResponse>;
}
