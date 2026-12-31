import { schedules, schedulesForDevice, setScheduleEnabled } from './schedules';
import { replyWithJson } from '../../common/api';
import { AppContext } from '../../common/context';
import { getDefaultContext, getDefaultDeviceConfig, getMockedCronJob, getMockedFastifyReply } from '../../helpers/testing/mockObjects';
import { validateDeviceIdentifier } from '../common/validators';

import type { DeviceConfig } from '../../models/configuration';
import type { SchedulesResponse } from './models/schedules';
import type { Context, ScheduleContext } from '../../models/context';
import formatISO from 'date-fns/formatISO/index.js';

jest.mock('../common/validators');
jest.mock('../../common/api');
jest.mock('../../common/context');

const defaultJob = getMockedCronJob();
const lastDateMock = defaultJob.lastDate as jest.Mock<Date | null, []>;
const nextDateMock = defaultJob.nextDate as jest.Mock;
const replyWithJsonMock = replyWithJson as jest.Mock;
const mockGetContext = AppContext.get as jest.Mock<Context, []>;
const validateDeviceIdentifierMock = validateDeviceIdentifier as jest.Mock<DeviceConfig, [string]>;

const NOW = new Date();
const NOW_DATETIME = {
  toJSDate: () => NOW,
};

beforeEach(() => {
  replyWithJsonMock.mockReset();
  mockGetContext.mockReset();
  validateDeviceIdentifierMock.mockReset();
  lastDateMock.mockReset();
  nextDateMock.mockReset();

  lastDateMock.mockReturnValue(NOW);
  nextDateMock.mockReturnValue(NOW_DATETIME);

  defaultJob.running = true;
});

describe('Schedules service', () => {
  const codeMock = jest.fn();
  const sendMock = jest.fn();
  const defaultReply = getMockedFastifyReply(codeMock, sendMock);
  const defaultContext = getDefaultContext();
  const defaultDeviceConfiguration = getDefaultDeviceConfig();
  const scheduleForPowerOn: ScheduleContext = {
    id: 'sch-0',
    cronJobs: {
      powerOnJob: defaultJob,
    },
    deviceIds: ['0'],
    enabled: false,
    powerOnCron: '* * * * *',
    powerOffCron: '* * * * *',
  };
  const scheduleForPowerOff: ScheduleContext = {
    ...scheduleForPowerOn,
    cronJobs: {
      powerOffJob: defaultJob,
    },
  };

  describe('schedules function', () => {
    const contextWithSchedule: Context = {
      ...defaultContext,
      schedules: [{
        ...scheduleForPowerOn,
      }, {
        id: 'sch-1',
        cronJobs: {},
        deviceIds: ['1'],
        enabled: true,
        powerOnCron: '0 0 * * *',
        powerOffCron: '30 0 * * *',
      }],
    };

    it('should reply with all schedules as JSON', () => {
      // given
      mockGetContext.mockReturnValue({ ...contextWithSchedule });

      // when
      schedules(defaultReply);

      // then
      const expectedOutput: SchedulesResponse = {
        schedules: {
          'sch-0': {
            deviceIds: ['0'],
            enabled: false,
            powerOnCron: '* * * * *',
            powerOffCron: '* * * * *',
            powerOnExecDates: {
              last: formatISO(NOW),
              next: formatISO(NOW),
            },
          },
          'sch-1': {
            deviceIds: ['1'],
            enabled: true,
            powerOnCron: '0 0 * * *',
            powerOffCron: '30 0 * * *',
          },
        },
      };
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expectedOutput);
    });

    it('should omit the last execution date when a cron job has never run', () => {
      lastDateMock.mockReturnValue(null);
      mockGetContext.mockReturnValue({
        ...contextWithSchedule,
        schedules: [{ ...scheduleForPowerOn }],
      });

      schedules(defaultReply);

      const response = replyWithJsonMock.mock.calls.at(-1)?.[1] as SchedulesResponse;
      expect(response.schedules['sch-0'].powerOnExecDates).toEqual({
        last: undefined,
        next: formatISO(NOW),
      });
    });
  });

  describe('schedulesForDevice function', () => {
    const contextWithSchedule: Context = {
      ...defaultContext,
      schedules: [{
        ...scheduleForPowerOff,
      }, {
        id: 'sch-1',
        cronJobs: {},
        deviceIds: ['1'],
        enabled: true,
        powerOnCron: '0 0 * * *',
        powerOffCron: '30 0 * * *',
      }],
    };

    it('should provide schedules as JSON for existing device', () => {
      // given
      mockGetContext.mockReturnValue({ ...contextWithSchedule });
      validateDeviceIdentifierMock.mockReturnValue(defaultDeviceConfiguration);

      // when
      schedulesForDevice('0', defaultReply);

      // then
      const expectedOutput: SchedulesResponse = {
        schedules: {
          'sch-0': {
            deviceIds: ['0'],
            enabled: false,
            powerOnCron: '* * * * *',
            powerOffCron: '* * * * *',
            powerOffExecDates: {
              last: formatISO(NOW),
              next: formatISO(NOW),
            },
          },
        },
      };
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expectedOutput);
    });

    it('should provide schedules as JSON for existing device, having no schedule', () => {
      // given
      validateDeviceIdentifierMock.mockReturnValue(defaultDeviceConfiguration);
      mockGetContext.mockReturnValue({ ...defaultContext });

      // when
      schedulesForDevice('1', defaultReply);

      // then
      const expectedOutput: SchedulesResponse = {
        schedules: {},
      };
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply, expectedOutput);
    });

    it('should not reply when no config for specified device', () => {
      // given-when
      schedulesForDevice('0', defaultReply);

      // then
      expect(replyWithJsonMock).not.toHaveBeenCalled();
    });
  });

  describe('setScheduleEnabled function', () => {
    const contextWithSchedule: Context = {
      ...defaultContext,
      schedules: [{
        ...scheduleForPowerOff,
      }, {
        id: 'sch-1',
        cronJobs: {},
        deviceIds: ['1'],
        enabled: true,
        powerOnCron: '0 0 * * *',
        powerOffCron: '30 0 * * *',
      }],
    };

    it('should enable schedule and start its cron job', () => {
      const startSpy = jest.spyOn(defaultJob, 'start').mockImplementation(jest.fn());
      mockGetContext.mockReturnValue({ ...contextWithSchedule });

      setScheduleEnabled('sch-0', true, defaultReply);

      expect(contextWithSchedule.schedules[0].enabled).toBe(true);
      expect(startSpy).toHaveBeenCalled();
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply);
    });

    it('should disable schedule and stop its cron job', () => {
      const stopMock = jest.fn();
      (defaultJob as unknown as { stop: () => void }).stop = stopMock;
      mockGetContext.mockReturnValue({ ...contextWithSchedule });

      setScheduleEnabled('sch-0', false, defaultReply);

      expect(contextWithSchedule.schedules[0].enabled).toBe(false);
      expect(stopMock).toHaveBeenCalled();
      expect(replyWithJsonMock).toHaveBeenCalledWith(defaultReply);
    });

    it('should reject an unknown schedule', () => {
      mockGetContext.mockReturnValue({ ...defaultContext });

      setScheduleEnabled('unknown', false, defaultReply);

      expect(replyWithJsonMock).not.toHaveBeenCalled();
    });

    it('should reject an enabled value that is not a boolean', () => {
      codeMock.mockReset();
      sendMock.mockReset();
      codeMock.mockReturnValue(defaultReply);

      setScheduleEnabled('sch-0', 'yes' as unknown as boolean, defaultReply);

      expect(codeMock).toHaveBeenCalledWith(400);
      expect(sendMock).toHaveBeenCalledWith({ errorMessage: 'Enabled must be a boolean' });
      expect(replyWithJsonMock).not.toHaveBeenCalled();
    });
  });
});
