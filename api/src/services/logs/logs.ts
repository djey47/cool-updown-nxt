import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import { createInterface } from 'readline';
import { replyWithJson } from '../../common/api';
import { getLoggerConfig } from '../../common/logger';

import type { FastifyReply } from 'fastify/types/reply';
import type { FastifyLoggerOptions } from 'fastify/types/logger';
import type { LogLevel } from 'fastify/types/logger';
import type { LogEntry, LogsResponse } from './models/logs';

const DEFAULT_MAX_EVENTS = 100;
const MAX_EVENTS = 1000;

/**
 * Logs service implementation
 */
export async function logs(maxNbEvents: number | undefined, reply: FastifyReply, deviceId?: string) {
  const loggerConfig = getLoggerConfig() as FastifyLoggerOptions;
  if (!loggerConfig.file) {
    replyWithJson(reply);
    return;
  }

  const logFilePath = loggerConfig.file;
  const logsFileStats = await stat(logFilePath);
  const maxEvents = normalizeEventLimit(maxNbEvents);
  const relatedRequestIds = new Set<string>();

  // Device-specific entries can refer to a request written earlier in the file.
  // Scan once for those request IDs, then stream again to build the response.
  if (deviceId) {
    for await (const entry of readLogs(logFilePath)) {
      if (isRequestForDevice(entry, deviceId) && entry.requestId) {
        relatedRequestIds.add(entry.requestId);
      }
    }
  }

  const newestLogs: LogEntry[] = [];
  let totalEntryCount = 0;
  for await (const entry of readLogs(logFilePath)) {
    if (deviceId && !isEntryForDevice(entry, deviceId, relatedRequestIds)) continue;
    totalEntryCount += 1;
    keepNewest(newestLogs, entry, maxEvents);
  }
  newestLogs.sort((first, second) => second.time - first.time);

  // TODO filtering
  const output: LogsResponse = {
    entryCount: newestLogs.length,
    totalEntryCount,
    logs: newestLogs,
    fileSizeBytes: logsFileStats.size,
  };

  replyWithJson(reply, output);
}

async function* readLogs(logFilePath: string): AsyncGenerator<LogEntry> {
  const lines = createInterface({
    input: createReadStream(logFilePath, { encoding: 'utf-8' }),
    crlfDelay: Infinity,
  });

  try {
    for await (const line of lines) {
      if (!line.trim()) continue;

      try {
        const rawEntry = JSON.parse(line);
        const time = Number(rawEntry?.time);
        if (!rawEntry || typeof rawEntry !== 'object' || !Number.isFinite(time)) continue;

        yield {
          level: parsePinoLogLevel(rawEntry.level),
          message: typeof rawEntry.msg === 'string' ? rawEntry.msg : '',
          time,
          responseTimeSeconds: rawEntry.responseTime,
          requestId: rawEntry.reqId,
          deviceId: rawEntry.deviceId == null ? undefined : String(rawEntry.deviceId),
          action: rawEntry.action,
          result: rawEntry.result,
          request: rawEntry.req,
          response: rawEntry.res,
        };
      } catch {
        // Ignore incomplete or malformed lines so one bad record cannot break /logs.
      }
    }
  } finally {
    lines.close();
  }
}

function normalizeEventLimit(maxNbEvents?: number) {
  if (maxNbEvents === undefined || !Number.isFinite(Number(maxNbEvents))) {
    return DEFAULT_MAX_EVENTS;
  }
  return Math.max(0, Math.min(Math.floor(Number(maxNbEvents)), MAX_EVENTS));
}

/** Keep only the newest entries in a min-heap, bounding memory use. */
function keepNewest(heap: LogEntry[], entry: LogEntry, limit: number) {
  if (limit === 0) return;

  if (heap.length < limit) {
    heap.push(entry);
    let index = heap.length - 1;
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (heap[parent].time <= heap[index].time) break;
      [heap[parent], heap[index]] = [heap[index], heap[parent]];
      index = parent;
    }
    return;
  }

  if (entry.time <= heap[0].time) return;
  heap[0] = entry;
  let index = 0;
  while (index < heap.length) {
    const left = index * 2 + 1;
    const right = left + 1;
    let smallest = index;
    if (left < heap.length && heap[left].time < heap[smallest].time) smallest = left;
    if (right < heap.length && heap[right].time < heap[smallest].time) smallest = right;
    if (smallest === index) break;
    [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
    index = smallest;
  }
}

function parsePinoLogLevel(level: number): LogLevel {
  switch (level) {
    case 10: 
      return 'trace';
    case 20: 
      return 'debug';
    case 30: 
      return 'info';
    case 40: 
      return 'warn';
    case 50: 
      return 'error';
    case 60: 
      return 'fatal';
    default:
      return 'silent';
  }
}

const DEVICE_LOG_ENDPOINTS = new Set(['power-on', 'power-off']);

function isEntryForDevice(entry: LogEntry, deviceId: string, relatedRequestIds: Set<string>) {
  if (entry.message.trim().toLowerCase() === 'request completed') return false;
  if (entry.deviceId !== undefined) return entry.deviceId === deviceId;
  return isRequestForDevice(entry, deviceId) ||
    Boolean(entry.requestId && relatedRequestIds.has(entry.requestId));
}

function isRequestForDevice(entry: LogEntry, deviceId: string) {
  if (!entry.request?.url) return false;

  let pathname: string;
  try {
    pathname = new URL(entry.request.url, 'http://localhost').pathname;
  } catch {
    pathname = entry.request.url.split('?')[0];
  }

  const pathSegments = pathname.split('/').filter(Boolean);
  const endpoint = pathSegments.at(-2);
  const requestedDeviceId = pathSegments.at(-1);
  return Boolean(endpoint && requestedDeviceId) &&
    DEVICE_LOG_ENDPOINTS.has(endpoint!) && requestedDeviceId === deviceId;
}
