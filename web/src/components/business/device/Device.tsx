import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { showAlert } from 'tailwind-toastify';
import Card from '../../atoms/card/Card';
import CardContent from '../../atoms/card/card-content/CardContent';
import { getDiagnosticsForDevice } from '../../../api/diagnostics';
import { getStatisticsForDevice } from '../../../api/statistics';
import { postPowerOffForDevice, postPowerOnForDevice } from '../../../api/power';
import { getSchedulesForDevice, patchScheduleEnabled } from '../../../api/schedules';
import DropDownMenu, { type DropDownMenuItem } from '../../atoms/dropdown-menu/DropDownMenu';
import DeviceDetailsPanel from '../device-details/DeviceDetailsPanel';
import PowerItemButton from '../power-item-button/PowerItemButton';
import UptimeItem from '../uptime-item/UptimeItem';
import FetchStatus from '../fetch-status/FetchStatus';
import DiagItems, { type DiagItemsProps } from '../diag-items/DiagItems';
import { POWER_STATE_CHANGE_REASON_LABELS, POWER_STATE_LABELS } from '../../../common/constants';

import { DiagItemType } from '../../../model/diagnostics';
import { STATUS_UNAVAIL, type DeviceInfo, PowerState, REASON_NONE } from '../../../model/device';
import type { ScheduleInfo } from '../../../model/configuration';

import './Device.css';

interface DeviceProps {
  deviceInfo: DeviceInfo;
  devices: DeviceInfo[];
  onShowLogs: (deviceInfo: DeviceInfo) => void;
  schedules: ScheduleInfo[];
}

const Device = ({ deviceInfo, devices, onShowLogs, schedules }: DeviceProps) => {
  const queryClient = useQueryClient();
  const [isDetailsPanelOpen, setDetailsPanelOpen] = useState(false);
  const [isPerformingPowerOn, setPerformingPowerOn] = useState(false);
  const [isPerformingPowerOff, setPerformingPowerOff] = useState(false);
  const [previousPowerState, setPreviousPowerState] = useState<PowerState>('n/a');

  const { id: deviceId, network: { hostname: deviceName } } = deviceInfo;
  const { data: diagsQueryData, isFetching: isFetchingDiags } = useQuery({
    queryKey: ['diags', deviceId],
    queryFn: ({ queryKey }) => getDiagnosticsForDevice(queryKey[1]),
    refetchInterval: 5000,
  });
  const { data: statsQueryData, isFetching: isFetchingStats } = useQuery({
    queryKey: ['stats', deviceId],
    queryFn: ({ queryKey }) => getStatisticsForDevice(queryKey[1]),
    refetchInterval: 5000,
  });
  const { data: runtimeSchedules } = useQuery({
    queryKey: ['device-schedules', deviceId],
    queryFn: ({ queryKey }) => getSchedulesForDevice(String(queryKey[1])),
  });

  const scheduleMutation = useMutation({
    mutationFn: ({ scheduleId, enabled }: { scheduleId: string; enabled: boolean }) => (
      patchScheduleEnabled(scheduleId, enabled)
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['device-schedules', deviceId] });
    },
    onError: () => {
      showAlert('error', 'Schedule', 'Unable to change schedule state');
    },
  });

  const devicePowerState = diagsQueryData?.power?.state || STATUS_UNAVAIL;
  const deviceLastPowerChangeReason = diagsQueryData?.power?.lastStateChangeReason || REASON_NONE;

  const deviceLabel = `${deviceName} (${deviceId})`;

  const handlePowerClick = async () => {
    const infoCommandMessage = `Operation is still in progress for ${deviceLabel}`;
    const successCommandMessage = `Command has been sent to device ${deviceLabel}`;

    if (devicePowerState === 'off') {
      if (isPerformingPowerOn) {
        showAlert('info', 'Power ON', infoCommandMessage);
      } else {
        showAlert('success', 'Power ON', successCommandMessage);

        setPerformingPowerOn(true);
        setPerformingPowerOff(false);

        await postPowerOnForDevice(deviceId);
      }
    } else if (devicePowerState === 'on') {
      if (isPerformingPowerOff) {
        showAlert('info', 'Power OFF', infoCommandMessage);
      } else {
        showAlert('success', 'Power OFF', successCommandMessage);

        setPerformingPowerOff(true);
        setPerformingPowerOn(false);

        await postPowerOffForDevice(deviceId);
      }
    }
  };

  const handleShowDetails = () => setDetailsPanelOpen(true);

  const handleEndedPowerOps = () => {
    if (isPerformingPowerOn && devicePowerState === 'on') {
      setPerformingPowerOn(false);
    }
    if (isPerformingPowerOff && devicePowerState === 'off') {
      setPerformingPowerOff(false);
    }
  };

  const handlePowerStateChange = () => {
    if (previousPowerState === devicePowerState || previousPowerState === 'n/a' || devicePowerState === 'n/a') {
      return;
    }

    setPreviousPowerState((powerState) => {
      const previousPowerStateLabel = POWER_STATE_LABELS[powerState];
      const newPowerStateLabel = POWER_STATE_LABELS[powerState];
      const changeReasonLabel = POWER_STATE_CHANGE_REASON_LABELS[deviceLastPowerChangeReason];
      const changeMessage = `Device ${deviceLabel}: ${previousPowerStateLabel} >> ${newPowerStateLabel}. Reason: ${changeReasonLabel}`;
      showAlert('info', 'Power state change detected', changeMessage);

      return devicePowerState;
    });
  };

  const handleShowLogs = () => onShowLogs(deviceInfo);

  handleEndedPowerOps();

  handlePowerStateChange();

  // console.log('Device::render', { diagsQueryData, statsQueryData });

  const menuItems: DropDownMenuItem[] = [{
    label: 'Details',
    clickHandler: handleShowDetails,
  }, {
    label: 'Logs',
    clickHandler: handleShowLogs,
  }];

  const diagItems: DiagItemsProps['items'] = [{
    type: DiagItemType.HTTP,
    status: diagsQueryData?.http.status || STATUS_UNAVAIL,
    data: diagsQueryData?.http.data,
  }, {
    type: DiagItemType.SSH,
    status: diagsQueryData?.ssh.status || STATUS_UNAVAIL,
  }, {
    type: DiagItemType.PING,
    status: diagsQueryData?.ping.status || STATUS_UNAVAIL,
  }];

  const sshDiagItem = diagItems.find((di) => di.type === DiagItemType.SSH);
  const isSSHAvailable = sshDiagItem && sshDiagItem.status === 'ok';
  const isPowerButtonClickable = devicePowerState === 'off' || (devicePowerState === 'on' && isSSHAvailable);
  const effectiveSchedules = runtimeSchedules && runtimeSchedules.length > 0
    ? runtimeSchedules
    : schedules;
  const activeScheduleCount = effectiveSchedules.filter((schedule) => (
    schedule.enabled && Boolean(schedule.powerOnCron || schedule.powerOffCron)
  )).length;
  const isScheduleActive = activeScheduleCount > 0;
  const isScheduleConfigured = effectiveSchedules.length > 0;
  const scheduleStatus = !isScheduleConfigured
    ? 'schedule not configured'
    : isScheduleActive
      ? 'schedule active'
      : 'schedule non active';
  const scheduleStatusClass = !isScheduleConfigured
    ? 'bg-slate-400/15 text-slate-300 ring-slate-400/30'
    : isScheduleActive
      ? 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30'
      : 'bg-amber-400/15 text-amber-300 ring-amber-400/30';

  return (
    <>
      <Card key={deviceId}>
        <CardContent justifyItems>
          <PowerItemButton
            isPerformingPowerOperation={isPerformingPowerOn || isPerformingPowerOff}
            onPowerAction={handlePowerClick}
            devicePowerState={devicePowerState}
            isClickable={isPowerButtonClickable}
          />
          <button
            aria-expanded={isDetailsPanelOpen}
            aria-haspopup="dialog"
            aria-label={`View details for ${deviceLabel}`}
            className="text-indigo-200 underline decoration-indigo-400/50 underline-offset-4 transition hover:text-white hover:decoration-indigo-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            onClick={handleShowDetails}
            type="button"
          >
            {deviceLabel}
          </button>
        </CardContent>
        <CardContent alignment="right">
          <DiagItems items={diagItems} />
        </CardContent>
        <CardContent>
          <UptimeItem deviceUptimeStats={statsQueryData?.uptimeSeconds} />
        </CardContent>
        <CardContent className="mt-2">
          <span
            aria-label={`Schedule status: ${scheduleStatus}`}
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${scheduleStatusClass}`}
          >
            {scheduleStatus}
          </span>
        </CardContent>
        <CardContent className="mt-auto pt-2" justifyItems>
          <DropDownMenu items={menuItems} />
          <FetchStatus isFetchingDiags={isFetchingDiags} isFetchingStats={isFetchingStats} />
        </CardContent>
      </Card>
      {isDetailsPanelOpen && (
        <DeviceDetailsPanel
          deviceInfo={deviceInfo}
          devices={devices}
          diagnostics={diagsQueryData}
          statistics={statsQueryData}
          schedules={effectiveSchedules}
          onClose={() => setDetailsPanelOpen(false)}
          onScheduleEnabledChange={(scheduleId, enabled) => scheduleMutation.mutate({ scheduleId, enabled })}
          isScheduleUpdating={scheduleMutation.isPending}
        />
      )}
    </>
  );
};

export default Device;
