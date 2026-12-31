import { schedules, schedulesForDevice, setScheduleEnabled } from '../services/schedules/schedules';

import type { FastifyInstance } from 'fastify/types/instance';
import type { FastifyReply } from 'fastify/types/reply';
import type { ApiWithDeviceIdParameterRequest, ApiWithScheduleStateRequest } from '../models/api';

export function schedulesRoutes(app: FastifyInstance) {
  app.get('/schedules', (_req, reply) => {
    schedules(reply);
  });

  app.get('/device-schedules/:deviceId', (req: ApiWithDeviceIdParameterRequest, reply: FastifyReply) => {
    const { params: { deviceId } } = req;
    schedulesForDevice(deviceId, reply);
  });

  app.patch('/schedules/:scheduleId', (req: ApiWithScheduleStateRequest, reply: FastifyReply) => {
    const { params: { scheduleId }, body: { enabled } } = req;
    setScheduleEnabled(scheduleId, enabled, reply);
  });
}
