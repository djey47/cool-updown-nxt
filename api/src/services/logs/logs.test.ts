import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import globalMocks from '../../../config/jest/globalMocks';
import { replyWithJson } from '../../common/api';
import { getFileStats, getMockedFastifyReply } from '../../helpers/testing/mockObjects';
import { logs } from './logs';
import { LogsResponse } from './models/logs';
import { getLoggerConfig } from '../../common/logger';
import { FastifyLoggerOptions } from 'fastify';

jest.mock('../../common/api');
jest.mock('../../common/logger');

const { node: { fsMock }} = globalMocks;
const replyWithJsonMock = replyWithJson as jest.Mock;
const getLoggerConfigMock = getLoggerConfig as jest.Mock;

describe('logs service', () => {
  const codeMock = jest.fn();
  const sendMock = jest.fn();
  const defaultReply = getMockedFastifyReply(codeMock, sendMock);
  const tempDir = mkdtempSync(path.join(tmpdir(), 'cool-updown-logs-'));
  const logFilePath = path.join(tempDir, 'app.log');

  afterAll(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  describe('logs async function', () => {
    const defaultLoggerConfig: FastifyLoggerOptions = {};
    const loggerConfigToFile: FastifyLoggerOptions = {
      ...defaultLoggerConfig,
      file: logFilePath,
    };

    it('should send logs from file', async () => {
      // given
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      const logContents = `{"level":30,"time":1697222344880,"pid":5493,"hostname":"host","reqId":"req-1","req":{"method":"GET","url":"/","hostname":"localhost:3000","remoteAddress":"127.0.0.1","remotePort":44316},"msg":"message1"}\n
      {"level":40,"time":1697222344882,"pid":5493,"hostname":"host","reqId":"req-1","res":{"statusCode":200},"responseTime":1.8060580000746995,"msg":"message2"}`;
      writeFileSync(logFilePath, logContents);

      // when
      await logs(undefined, defaultReply);

      // then
      const expectedOutput: LogsResponse = {
        entryCount: 2,
        totalEntryCount: 2,
        logs: [{
          time: 1697222344882,
          message: 'message2',
          responseTimeSeconds: 1.8060580000746995 as unknown as bigint,
          level: 'warn',
          request: undefined,
          requestId: 'req-1',
          response: {
            statusCode: 200,
          },
        }, {
          time: 1697222344880,
          message: 'message1',
          responseTimeSeconds: undefined,
          level: 'info',
          request: {
            hostname: 'localhost:3000',
            method: 'GET',
            remoteAddress: '127.0.0.1',
            remotePort: 44316,
            url: '/',
          },
          requestId: 'req-1',
          response: undefined,
        }],
        fileSizeBytes: 2500
      };
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expectedOutput);
    });

    it('should send logs from file, using event count limiter', async () => {
      // given
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      const logContents = `{"level":30,"time":1697222344880,"pid":5493,"hostname":"host","reqId":"req-1","req":{"method":"GET","url":"/","hostname":"localhost:3000","remoteAddress":"127.0.0.1","remotePort":44316},"msg":"message1"}\n
      {"level":40,"time":1697222344882,"pid":5493,"hostname":"host","reqId":"req-1","res":{"statusCode":200},"responseTime":1.8060580000746995,"msg":"message2"}`;
      writeFileSync(logFilePath, logContents);

      // when
      await logs(1, defaultReply);

      // then
      const expectedOutput: LogsResponse = {
        entryCount: 1,
        totalEntryCount: 2,
        logs: [{
          time: 1697222344882,
          message: 'message2',
          responseTimeSeconds: 1.8060580000746995 as unknown as bigint,
          level: 'warn',
          request: undefined,
          requestId: 'req-1',
          response: {
            statusCode: 200,
          },
        }],
        fileSizeBytes: 2500
      };
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expectedOutput);
    });

    it('should retain the newest entries and map supported Pino levels', async () => {
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      writeFileSync(logFilePath, [
        { level: 60, time: 600, msg: 'fatal' },
        { level: 50, time: 500, msg: 'error' },
        { level: 40, time: 400, msg: 'warn' },
        { level: 30, time: 300, msg: 'info' },
        { level: 20, time: 200, msg: 'debug' },
        { level: 10, time: 100, msg: 'old trace' },
        { level: 0, time: 50, msg: 'old unsupported' },
        { level: 10, time: 700, msg: 'trace' },
      ].map((entry) => JSON.stringify(entry)).join('\n'));

      await logs(6, defaultReply);

      const response = replyWithJsonMock.mock.calls.at(-1)?.[1] as LogsResponse;
      expect(response.totalEntryCount).toBe(8);
      expect(response.logs.map(({ time, level, message }) => [time, level, message])).toEqual([
        [700, 'trace', 'trace'],
        [600, 'fatal', 'fatal'],
        [500, 'error', 'error'],
        [400, 'warn', 'warn'],
        [300, 'info', 'info'],
        [200, 'debug', 'debug'],
      ]);
    });

    it('should ignore malformed records and use an empty message for non-string values', async () => {
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      writeFileSync(logFilePath, [
        'null',
        JSON.stringify({ level: 30, time: 'not-a-time', msg: 'invalid time' }),
        JSON.stringify({ level: 30, time: 100, msg: 42 }),
        '{incomplete json',
        '',
      ].join('\n'));

      await logs(undefined, defaultReply);

      const response = replyWithJsonMock.mock.calls.at(-1)?.[1] as LogsResponse;
      expect(response.totalEntryCount).toBe(1);
      expect(response.logs).toEqual([expect.objectContaining({ time: 100, message: '' })]);
    });

    it('should return no entries when the event limit is zero', async () => {
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      writeFileSync(logFilePath, JSON.stringify({ level: 30, time: 100, msg: 'message' }));

      await logs(0, defaultReply);

      const response = replyWithJsonMock.mock.calls.at(-1)?.[1] as LogsResponse;
      expect(response.entryCount).toBe(0);
      expect(response.totalEntryCount).toBe(1);
      expect(response.logs).toEqual([]);
    });

    it('should stream large log files and cap the default response', async () => {
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      const records = Array.from({ length: 1500 }, (_value, index) => JSON.stringify({
        level: 30,
        time: index,
        msg: `message${index}`,
      }));
      records.splice(750, 0, 'incomplete log line');
      writeFileSync(logFilePath, records.join('\n'));

      await logs(undefined, defaultReply);

      const response = (replyWithJsonMock.mock.calls.at(-1)?.[1]) as LogsResponse;
      expect(response.totalEntryCount).toBe(1500);
      expect(response.entryCount).toBe(100);
      expect(response.logs[0].time).toBe(1499);
      expect(response.logs.at(-1)?.time).toBe(1400);
    });

    it('should send logs from file with unsupported log level', async () => {
      // given
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      const logContents = '{"level":0,"time":1697222344880,"pid":5493,"hostname":"host","reqId":"req-1","req":{"method":"GET","url":"/","hostname":"localhost:3000","remoteAddress":"127.0.0.1","remotePort":44316},"msg":"message1"}\n';
      writeFileSync(logFilePath, logContents);

      // when
      await logs(undefined, defaultReply);

      // then
      const expectedOutput: LogsResponse = {
        entryCount: 1,
        totalEntryCount: 1,
        logs: [{
          time: 1697222344880,
          message: 'message1',
          responseTimeSeconds: undefined,
          level: 'silent',
          request: {
            hostname: 'localhost:3000',
            method: 'GET',
            remoteAddress: '127.0.0.1',
            remotePort: 44316,
            url: '/',
          },
          requestId: 'req-1',
          response: undefined,
        }],
        fileSizeBytes: 2500
      };
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expectedOutput);
    });

    it('should send without contents if no file available in logger config', async () => {
      // given
      getLoggerConfigMock.mockReturnValue(defaultLoggerConfig);

      // when
      await logs(undefined, defaultReply);

      // then
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply);
    });

    it('should only return logs associated with the requested device', async () => {
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      writeFileSync(logFilePath, [
        JSON.stringify({ level: 30, time: 100, reqId: 'req-0', req: { method: 'POST', url: '/power-on/0' }, msg: 'request' }),
        JSON.stringify({ level: 30, time: 101, reqId: 'req-0', deviceId: '0', action: 'power-on', result: 'success', msg: 'Power-on command sent' }),
        JSON.stringify({ level: 30, time: 102, reqId: 'req-0', res: { statusCode: 204 }, msg: 'response' }),
        JSON.stringify({ level: 30, time: 102, reqId: 'req-0', res: { statusCode: 204 }, msg: 'request completed' }),
        JSON.stringify({ level: 30, time: 103, reqId: 'req-1', req: { method: 'POST', url: '/power-on/1' }, msg: 'other device request' }),
        JSON.stringify({ level: 30, time: 104, reqId: 'diag-0', req: { method: 'GET', url: '/diags/0' }, msg: 'routine diagnostics' }),
        JSON.stringify({ level: 30, time: 105, reqId: 'logs-0', req: { method: 'GET', url: '/logs?maxNbEvents=100&deviceId=0' }, msg: 'logs API request' }),
        JSON.stringify({ level: 30, time: 106, reqId: 'action-1', deviceId: 1, action: 'power-off', msg: 'Other device action' }),
        JSON.stringify({ level: 30, time: 107, reqId: 'req-0', deviceId: '1', action: 'power-off', msg: 'Old event from other device' }),
      ].join('\n'));

      await logs(100, defaultReply, '0');

      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expect.objectContaining({
        entryCount: 3,
        totalEntryCount: 3,
        logs: expect.arrayContaining([
          expect.objectContaining({ request: expect.objectContaining({ url: '/power-on/0' }) }),
          expect.objectContaining({ deviceId: '0', action: 'power-on', result: 'success' }),
          expect.objectContaining({ response: expect.objectContaining({ statusCode: 204 }) }),
        ]),
      }));
      const lastReplyCall = replyWithJsonMock.mock.calls[replyWithJsonMock.mock.calls.length - 1];
      const response = lastReplyCall[1] as LogsResponse;
      expect(response.logs.some((entry) => entry.message.toLowerCase() === 'request completed')).toBe(false);
      expect(response.logs.some((entry) => entry.message === 'logs api request')).toBe(false);
      expect(response.logs.some((entry) => entry.message === 'other device action')).toBe(false);
      expect(response.logs.some((entry) => entry.message === 'Old event from other device')).toBe(false);
    });

    it('should match power-off requests when the request URL is malformed', async () => {
      getLoggerConfigMock.mockReturnValue(loggerConfigToFile);
      fsMock.stat.mockResolvedValue(getFileStats(2500));
      writeFileSync(logFilePath, [
        JSON.stringify({
          level: 30,
          time: 100,
          reqId: 'req-off',
          req: { method: 'POST', url: 'http://[invalid/power-off/0?source=test' },
          msg: 'power-off request',
        }),
        JSON.stringify({
          level: 30,
          time: 101,
          reqId: 'req-off',
          action: 'power-off',
          result: 'success',
          msg: 'Power-off command sent',
        }),
      ].join('\n'));

      await logs(undefined, defaultReply, '0');

      const response = replyWithJsonMock.mock.calls.at(-1)?.[1] as LogsResponse;
      expect(response.totalEntryCount).toBe(2);
      expect(response.logs.map(({ message }) => message)).toEqual([
        'Power-off command sent',
        'power-off request',
      ]);
    });
  });
});