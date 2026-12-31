import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import PageContainer from './components/page/PageContainer';
import Dashboard from './components/page/Dashboard';
import Banner from './components/molecules/banner/Banner';
import type { DeviceInfo } from './model/device';

// Create a react-query client
const queryClient = new QueryClient();

const App = () => {
  const [activeSection, setActiveSection] = useState<'dashboard' | 'logs' | 'device-logs'>('dashboard');
  const [selectedDevice, setSelectedDevice] = useState<DeviceInfo | null>(null);

  return (
    <QueryClientProvider client={queryClient}>
      <PageContainer>
        <Banner
          activeSection={activeSection === 'logs' ? 'logs' : 'dashboard'}
          onDashboardClick={() => {
            setSelectedDevice(null);
            setActiveSection('dashboard');
          }}
          onLogsClick={() => {
            setSelectedDevice(null);
            setActiveSection('logs');
          }}
        />
        <Dashboard
          activeSection={activeSection}
          selectedDevice={selectedDevice}
          onDeviceLogsClick={(deviceInfo) => {
            setSelectedDevice(deviceInfo);
            setActiveSection('device-logs');
          }}
          onBackToDevices={() => {
            setSelectedDevice(null);
            setActiveSection('dashboard');
          }}
        />
      </PageContainer>
    </QueryClientProvider>
  );
};

export default App;
