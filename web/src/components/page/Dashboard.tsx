import DeviceLogs from '../business/device-logs/DeviceLogs';
import Devices from '../business/devices/Devices';
import type { DeviceInfo } from '../../model/device';

interface DashboardProps {
  activeSection: 'dashboard' | 'logs' | 'device-logs';
  selectedDevice: DeviceInfo | null;
  onDeviceLogsClick: (deviceInfo: DeviceInfo) => void;
  onBackToDevices: () => void;
}

const Dashboard = ({ activeSection, selectedDevice, onDeviceLogsClick, onBackToDevices }: DashboardProps) => {
  return (
    <div className="dashboard flex min-h-0 flex-1 flex-col">
      {activeSection === 'logs' ? (
        <DeviceLogs />
      ) : activeSection === 'device-logs' && selectedDevice ? (
        <DeviceLogs
          deviceId={selectedDevice.id}
          deviceName={selectedDevice.network.hostname}
          onBackToDevices={onBackToDevices}
        />
      ) : (
        <Devices onShowLogs={onDeviceLogsClick} />
      )}
    </div>
  );
};

export default Dashboard;
