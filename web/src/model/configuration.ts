import { DeviceInfo } from './device';

export interface Config {
  devices: DeviceInfo[];
  defaultSchedules?: ScheduleInfo[];
}

export interface ScheduleExecutionDates {
  last?: string;
  next?: string;
}

export interface ScheduleInfo {
  id?: string;
  deviceIds: string[];
  enabled: boolean;
  powerOnCron?: string;
  powerOffCron?: string;
  powerOnExecDates?: ScheduleExecutionDates;
  powerOffExecDates?: ScheduleExecutionDates;
}
