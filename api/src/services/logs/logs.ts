import { readFile, stat } from 'fs/promises';
import { replyWithJson } from '../../common/api';
import { getLoggerConfig } from '../../common/logger';

import type { FastifyReply } from 'fastify/types/reply';
import type { FastifyLoggerOptions } from 'fastify/types/logger';
import type { LogLevel } from 'fastify/types/logger';
import type { LogEntry, LogsResponse } from './models/logs';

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
  const logsContents = await readLogs(logFilePath);

  const logs = applyDeviceFilter(parseLogs(logsContents), deviceId);
  const limitedLogs = applyEventLimit(logs, maxNbEvents);

  // TODO filtering
  const output: LogsResponse = {
    entryCount: limitedLogs.length,
    totalEntryCount: logs.length,
    logs: limitedLogs,
    fileSizeBytes: logsFileStats.size,
  };

  replyWithJson(reply, output);
}

async function readLogs(logFilePath: string) {
  const contents = await readFile(logFilePath, { encoding: 'utf-8'});

  // console.log('logs::readLogs', { contents });

  return contents.split(/\r?\n/);
}

function parseLogs(contents: string[]) {
  return contents
    // Discard empty line at ending
    .filter((c) => c)
    .map((c): LogEntry => {
      const pinoLogEntry = JSON.parse(c);
      return {
        level: parsePinoLogLevel(pinoLogEntry.level),
        message: pinoLogEntry.msg,
        time: pinoLogEntry.time,
        responseTimeSeconds: pinoLogEntry.responseTime,
        requestId: pinoLogEntry.reqId,
        deviceId: pinoLogEntry.deviceId == null ? undefined : String(pinoLogEntry.deviceId),
        action: pinoLogEntry.action,
        result: pinoLogEntry.result,
        request: pinoLogEntry.req,
        response: pinoLogEntry.res,
      };
    })
    // Most recent events first
    .sort((parsed1, parsed2) => parsed2.time - parsed1.time);
}

function applyEventLimit(parsedLogs: LogEntry[], maxNbEvents?: number) {
  if (maxNbEvents === undefined) {
    return parsedLogs;
  }
  return parsedLogs
    // Apply event count limiter when specified
    .filter((_p, index) => index < maxNbEvents);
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

function applyDeviceFilter(parsedLogs: LogEntry[], deviceId?: string) {
  if (!deviceId) return parsedLogs;

  const relatedRequestIds = new Set(
    parsedLogs
      .filter((entry) => isRequestForDevice(entry, deviceId))
      .map((entry) => entry.requestId)
      .filter((requestId): requestId is string => Boolean(requestId)),
  );

  return parsedLogs.filter((entry) => {
    if (entry.message.trim().toLowerCase() === 'request completed') return false;

    return entry.deviceId === deviceId ||
      isRequestForDevice(entry, deviceId) ||
      Boolean(entry.requestId && relatedRequestIds.has(entry.requestId));
  });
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
