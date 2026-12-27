export type ServerLogLevel = 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal' | 'silent';

export interface ServerLogEntry {
  level?: ServerLogLevel;
  time: number;
  requestId?: string;
  request?: {
    method: string;
    url: string;
    hostname: string;
    remoteAddress: string;
    remotePort: number;
  };
  response?: {
    statusCode: number;
  };
  responseTimeSeconds?: number;
  message: string;
}

export interface ServerLogsResponse {
  entryCount: number;
  totalEntryCount: number;
  logs: ServerLogEntry[];
  fileSizeBytes: number;
}
