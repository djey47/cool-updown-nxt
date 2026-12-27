import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import PageContainer from './components/page/PageContainer';
import Dashboard from './components/page/Dashboard';
import Banner from './components/molecules/banner/Banner';

// Create a react-query client
const queryClient = new QueryClient();

const App = () => {
  const [activeSection, setActiveSection] = useState<'dashboard' | 'logs'>('dashboard');

  return (
    <QueryClientProvider client={queryClient}>
      <PageContainer>
        <Banner
          activeSection={activeSection}
          onDashboardClick={() => setActiveSection('dashboard')}
          onLogsClick={() => setActiveSection('logs')}
        />
        <Dashboard activeSection={activeSection} />
      </PageContainer>
    </QueryClientProvider>
  );
};

export default App;
