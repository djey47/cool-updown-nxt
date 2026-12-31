import appRootDir from 'app-root-dir';
import path from 'path';
import pino from 'pino';

import type { FastifyLoggerOptions } from 'fastify/types/logger';

const LOGGER_LEVEL = 'info';
const LOG_FILE_PATH = path.join(appRootDir.get(), 'logs', 'cool-updown-nxt.log');

/**
 * @returns common logger configuration
 */
export function getLoggerConfig(): FastifyLoggerOptions {
  return {
    level: LOGGER_LEVEL,
    file: LOG_FILE_PATH,
  };
}

/** Logs background/application events to the same file as Fastify request logs. */
export const coreLogger = pino({ level: LOGGER_LEVEL }, pino.destination(LOG_FILE_PATH));
