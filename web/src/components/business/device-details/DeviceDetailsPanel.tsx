import { useEffect, type ReactNode } from 'react';
import { IoClose, IoPowerSharp } from 'react-icons/io5';
import { MdHttp, MdNetworkPing, MdTerminal } from 'react-icons/md';
import { POWER_STATE_CHANGE_REASON_LABELS, POWER_STATE_LABELS } from '../../../common/constants';
import { formatDurationInHours, prettyFormatDuration } from '../../../helpers/time';
import type { ScheduleInfo } from '../../../model/configuration';
import type {
  DeviceDiagnostics,
  DeviceInfo,
  DeviceStatistics,
  FeatureStatus,
} from '../../../model/device';

interface DeviceDetailsPanelProps {
  deviceInfo: DeviceInfo;
  devices: DeviceInfo[];
  diagnostics?: DeviceDiagnostics;
  statistics?: DeviceStatistics;
  schedules: ScheduleInfo[];
  onClose: () => void;
  onScheduleEnabledChange: (scheduleId: string, enabled: boolean) => void;
  isScheduleUpdating: boolean;
}

const DetailRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-white/10 py-3 last:border-0">
    <dt className="text-sm text-indigo-200/70">{label}</dt>
    <dd className="break-all text-right text-sm font-medium text-white">{value}</dd>
  </div>
);

const StatusBadge = ({ label, status }: { label: string; status: FeatureStatus }) => {
  const Icon = label === 'Ping'
    ? MdNetworkPing
    : label === 'HTTP'
      ? MdHttp
      : MdTerminal;

  const colorClass = status === 'ok'
    ? 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30'
    : status === 'ko'
      ? 'bg-rose-400/15 text-rose-300 ring-rose-400/30'
      : 'bg-slate-400/15 text-slate-300 ring-slate-400/30';
  const iconColorClass = status === 'ok'
    ? 'text-lime-400'
    : status === 'ko'
      ? 'text-red-500'
      : 'text-slate-400';

  return (
    <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3">
      <span className="flex items-center gap-2 text-sm text-indigo-100">
        <Icon aria-hidden="true" className={`text-lg ${iconColorClass}`} />
        {label}
      </span>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold uppercase ring-1 ${colorClass}`}>
        {status}
      </span>
    </div>
  );
};

const DeviceDetailsPanel = ({ deviceInfo, devices, diagnostics, statistics, schedules, onClose, onScheduleEnabledChange, isScheduleUpdating }: DeviceDetailsPanelProps) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const hostname = deviceInfo.network.hostname;
  const httpUrl = deviceInfo.http?.url || diagnostics?.http.data?.url || 'Not configured';
  const uptime = statistics?.uptimeSeconds;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        aria-labelledby="device-details-title"
        aria-modal="true"
        className="h-full w-full max-w-xl overflow-y-auto border-l border-white/10 bg-[#11152c] p-6 text-white shadow-2xl sm:p-8"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="mb-8 flex items-start justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">Device details</p>
            <h2 className="text-2xl font-semibold" id="device-details-title">{hostname}</h2>
            <p className="mt-1 text-sm text-indigo-200/60">Device ID: {deviceInfo.id}</p>
          </div>
          <button
            aria-label="Close device details"
            className="rounded-lg p-2 text-indigo-100/70 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
            onClick={onClose}
            type="button"
          >
            <IoClose aria-hidden="true" size={22} />
          </button>
        </header>

        <section className="mb-7" aria-labelledby="device-health-heading">
          <h3 className="mb-3 text-sm font-semibold text-white" id="device-health-heading">Health checks</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <StatusBadge label="Ping" status={diagnostics?.ping.status || 'n/a'} />
            <StatusBadge label="HTTP" status={diagnostics?.http.status || 'n/a'} />
            <StatusBadge label="SSH" status={diagnostics?.ssh.status || 'n/a'} />
          </div>
        </section>

        <section className="mb-7" aria-labelledby="device-network-heading">
          <h3 className="mb-2 text-sm font-semibold text-white" id="device-network-heading">Network</h3>
          <dl className="rounded-xl bg-white/[0.04] px-4">
            <DetailRow label="Hostname" value={hostname} />
            <DetailRow label="MAC address" value={deviceInfo.network.macAddress || 'Not provided'} />
            <DetailRow label="Broadcast address" value={deviceInfo.network.broadcastIpAddress || 'Not provided'} />
          </dl>
        </section>

        <section className="mb-7" aria-labelledby="device-services-heading">
          <h3 className="mb-2 text-sm font-semibold text-white" id="device-services-heading">Services</h3>
          <dl className="rounded-xl bg-white/[0.04] px-4">
            <DetailRow
              label="HTTP URL"
              value={httpUrl === 'Not configured' ? httpUrl : (
                <a
                  className="text-indigo-300 underline decoration-indigo-400/50 underline-offset-4 transition hover:text-white hover:decoration-indigo-200"
                  href={httpUrl}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {httpUrl}
                </a>
              )}
            />
            <DetailRow label="HTTP response" value={diagnostics?.http.data?.statusCode ?? 'Unavailable'} />
            <DetailRow label="SSH" value={deviceInfo.ssh ? 'Configured' : 'Not configured'} />
            {deviceInfo.ssh?.port && <DetailRow label="SSH port" value={deviceInfo.ssh.port} />}
          </dl>
        </section>

        <section aria-labelledby="device-runtime-heading">
          <h3 className="mb-2 text-sm font-semibold text-white" id="device-runtime-heading">Runtime</h3>
          <dl className="rounded-xl bg-white/[0.04] px-4">
            <DetailRow
              label="Power state"
              value={(() => {
                const powerState = diagnostics?.power.state || 'n/a';
                const powerIconClass = powerState === 'on'
                  ? 'text-lime-500'
                  : powerState === 'off'
                    ? 'text-red-500'
                    : 'text-slate-400';

                return (
                  <span className="inline-flex items-center gap-2">
                    <IoPowerSharp aria-hidden="true" className={`text-lg ${powerIconClass}`} />
                    {POWER_STATE_LABELS[powerState]}
                  </span>
                );
              })()}
            />
            <DetailRow
              label="Last power change"
              value={POWER_STATE_CHANGE_REASON_LABELS[diagnostics?.power.lastStateChangeReason || 'none']}
            />
            <DetailRow
              label="Current uptime"
              value={uptime ? (
                <span
                  aria-label={`${prettyFormatDuration(uptime.current)} (${formatDurationInHours(uptime.current)})`}
                  className="cursor-help"
                  tabIndex={0}
                  title={formatDurationInHours(uptime.current)}
                >
                  {prettyFormatDuration(uptime.current)}
                </span>
              ) : 'Unavailable'}
            />
            <DetailRow
              label="Total uptime"
              value={uptime ? (
                <span
                  aria-label={`${prettyFormatDuration(uptime.overall)} (${formatDurationInHours(uptime.overall)})`}
                  className="cursor-help"
                  tabIndex={0}
                  title={formatDurationInHours(uptime.overall)}
                >
                  {prettyFormatDuration(uptime.overall)}
                </span>
              ) : 'Unavailable'}
            />
          </dl>
        </section>

        <section className="mt-7" aria-labelledby="device-schedules-heading">
          <h3 className="mb-2 text-sm font-semibold text-white" id="device-schedules-heading">Schedules</h3>
          {schedules.length === 0 ? (
            <p className="inline-flex rounded-full bg-slate-400/15 px-3 py-1.5 text-xs font-semibold text-slate-300 ring-1 ring-slate-400/30">
              schedule not configured
            </p>
          ) : schedules.map((schedule, index) => {
            const isActive = schedule.enabled && Boolean(schedule.powerOnCron || schedule.powerOffCron);

            return (
              <div className="mb-3 rounded-xl bg-white/[0.04] px-4 py-2 last:mb-0" key={`${deviceInfo.id}-schedule-${index}`}>
                <div className="flex items-center justify-between gap-3 border-b border-white/10 py-3">
                  <h4 className="text-sm font-medium text-white">Schedule {schedule.id || index + 1}</h4>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${isActive
                      ? 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30'
                      : 'bg-amber-400/15 text-amber-300 ring-amber-400/30'}`}>
                      {isActive ? 'active' : 'temporarily disabled'}
                    </span>
                    {schedule.id && (
                      <button
                        type="button"
                        disabled={isScheduleUpdating}
                        className="rounded-lg px-3 py-1 text-xs font-semibold text-white ring-1 ring-indigo-300/40 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => onScheduleEnabledChange(schedule.id as string, !schedule.enabled)}
                      >
                        {schedule.enabled ? 'Disable' : 'Enable'}
                      </button>
                    )}
                  </div>
                </div>
                <dl>
                  <DetailRow
                    label="Assigned devices"
                    value={schedule.deviceIds.length > 0
                      ? schedule.deviceIds.map((deviceId) => (
                        devices.find((device) => device.id === deviceId)?.network.hostname || deviceId
                      )).join(', ')
                      : 'None'}
                  />
                  <DetailRow label="Power on cron" value={schedule.powerOnCron || 'Not configured'} />
                  <DetailRow label="Power off cron" value={schedule.powerOffCron || 'Not configured'} />
                  {schedule.powerOnExecDates && (
                    <>
                      <DetailRow label="Power on last run" value={schedule.powerOnExecDates.last || 'Never'} />
                      <DetailRow label="Power on next run" value={schedule.enabled ? (schedule.powerOnExecDates.next || 'Never') : 'Never'} />
                    </>
                  )}
                  {schedule.powerOffExecDates && (
                    <>
                      <DetailRow label="Power off last run" value={schedule.powerOffExecDates.last || 'Never'} />
                      <DetailRow label="Power off next run" value={schedule.enabled ? (schedule.powerOffExecDates.next || 'Never') : 'Never'} />
                    </>
                  )}
                </dl>
              </div>
            );
          })}
        </section>
      </aside>
    </div>
  );
};

export default DeviceDetailsPanel;