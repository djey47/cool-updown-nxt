import DeviceLogs from '../business/device-logs/DeviceLogs';
import Devices from '../business/devices/Devices';

interface DashboardProps {
  activeSection: 'dashboard' | 'logs';
}

const Dashboard = ({ activeSection }: DashboardProps) => {
  return (
    <div className="dashboard flex min-h-0 flex-1 flex-col">
      {activeSection === 'logs' ? <DeviceLogs /> : <Devices />}
    </div>
  );
};

export default Dashboard;
