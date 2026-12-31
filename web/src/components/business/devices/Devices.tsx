import { useQuery } from '@tanstack/react-query';
import { getConfiguration } from '../../../api/configuration';
import Device from '../device/Device';
import type { DeviceInfo } from '../../../model/device';

interface DevicesProps {
  onShowLogs: (deviceInfo: DeviceInfo) => void;
}

const Devices = ({ onShowLogs }: DevicesProps) => {
  const { data: config, isLoading } = useQuery({
    queryKey: ['config'],
    queryFn: getConfiguration,
  });

  return (
    <div className="relative flex flex-wrap gap-4 justify-center md:justify-start">
      {isLoading && (
        <p>Retrieving configured devices, one moment please...</p>
      )}
      {config?.devices.map((deviceInfo) => {
        const deviceSchedules = config.defaultSchedules?.filter((schedule) => (
          schedule.deviceIds.includes(deviceInfo.id)
        )) || [];

        return (
          <Device
            deviceInfo={deviceInfo}
            devices={config.devices}
            key={deviceInfo.id}
            onShowLogs={onShowLogs}
            schedules={deviceSchedules}
          />
        );
      })}
    </div>
  );
};

export default Devices;
