import formatISO from 'date-fns/formatISO/index.js';
import { replyWithItemNotFound, replyWithJson } from '../../common/api';
import { AppContext } from '../../common/context';
import { validateDeviceIdentifier } from '../common/validators';

import type { FastifyReply } from 'fastify/types/reply';
import type { CronJobsContext, ScheduleContext } from '../../models/context';
import type { ScheduleEntries, PowerExecutionDates, SchedulesResponse } from './models/schedules';
import { CronJob } from 'cron';
import { ApiItem } from '../../models/api';

/**
 * Provides all registered schedules 
 */
export function schedules(reply: FastifyReply) {
  const { schedules } = AppContext.get();

  replyWithScheduleEntries(schedules, reply);
}

/**
 * Provides schedules for device with provided deviceId
 */
export function schedulesForDevice(deviceId: string, reply: FastifyReply) {
  const deviceConfig = validateDeviceIdentifier(deviceId, reply);
  if (!deviceConfig) {
    return;
  }

  const { schedules } = AppContext.get();
  const schedulesForThisDevice = schedules.filter((sch) => sch.deviceIds.includes(deviceId));

  replyWithScheduleEntries(schedulesForThisDevice, reply);
}

function replyWithScheduleEntries(schedules: ScheduleContext[], reply: FastifyReply) {
  const output: SchedulesResponse = {
    schedules: scheduleContextToEntries(schedules),
  };
  replyWithJson(reply, output);
}

function scheduleContextToEntries(schedules: ScheduleContext[]) {
  return schedules
    .sort(({ id: id1 }, { id: id2 }) => id1.localeCompare(id2))
    .reduce<ScheduleEntries>((entries, sch) => {
      const { id, cronJobs, ...entry } = sch;
      entries[id] = {
        ...entry,
        ...extractPowerDates(cronJobs),
      };
      return entries;
    }, {});
}

function extractPowerDates(cronJobs: CronJobsContext) {
  const { powerOnJob, powerOffJob} = cronJobs;

  return {
    powerOnExecDates: powerOnJob && extractScheduleDates(powerOnJob),
    powerOffExecDates: powerOffJob && extractScheduleDates(powerOffJob),
  };
}

function extractScheduleDates(cronJob: CronJob): PowerExecutionDates {
  const lastDateValue = cronJob.lastDate();
  const nextDateValue = cronJob.nextDate();

  return {
    last: !!lastDateValue && formatISO(lastDateValue) || undefined,
    next: formatISO(nextDateValue.toJSDate()),
  };
}

/**
 * Starts or stops the CronJob of a schedule without persisting its configuration.
 */
export function setScheduleEnabled(scheduleId: string, enabled: boolean, reply: FastifyReply) {
  const { log: logger } = reply;

  if (typeof enabled !== 'boolean') {
    logger.error({ action: 'schedule-state', scheduleId, enabled, result: 'invalid' }, 'Schedule state must be a boolean');
    reply.code(400).send({ errorMessage: 'Enabled must be a boolean' });
    return;
  }

  const match = /^sch-(\d+)$/.exec(scheduleId);
  const scheduleIndex = match ? Number(match[1]) : undefined;
  const schedule = scheduleIndex !== undefined
    ? AppContext.get().schedules[scheduleIndex]
    : undefined;

  if (!schedule) {
    logger.error({ action: 'schedule-state', scheduleId, scheduleIndex, enabled, result: 'not-found' }, 'Schedule not found');
    replyWithItemNotFound(reply, ApiItem.SCHEDULE_ID, scheduleId);
    return;
  }

  schedule.enabled = enabled;
  const { powerOnJob, powerOffJob } = schedule.cronJobs;

  if (enabled) {
    powerOnJob?.start();
    powerOffJob?.start();
  } else {
    powerOnJob?.stop();
    powerOffJob?.stop();
  }

  logger.info(
    { action: 'schedule-state', scheduleId, enabled, result: 'success', temporary: true },
    enabled ? 'Schedule enabled temporarily' : 'Schedule disabled temporarily',
  );
  replyWithJson(reply);
}