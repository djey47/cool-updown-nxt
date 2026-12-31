import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DeviceInfo } from './model/device';
import App from './App';

type MockDashboardProps = {
  activeSection: 'dashboard' | 'logs' | 'device-logs';
  selectedDevice: DeviceInfo | null;
  onDeviceLogsClick: (deviceInfo: DeviceInfo) => void;
  onBackToDevices: () => void;
};

vi.mock('./components/page/Dashboard', () => ({
  default: ({ activeSection, selectedDevice, onDeviceLogsClick, onBackToDevices }: MockDashboardProps) => (
    <div>
      <output data-testid="active-section">{activeSection}</output>
      <output data-testid="selected-device">{selectedDevice?.id ?? 'none'}</output>
      <button onClick={() => onDeviceLogsClick({ id: 'device-1', network: { hostname: 'Media server' } })}>
        Open device logs
      </button>
      <button onClick={onBackToDevices}>Back to devices</button>
    </div>
  ),
}));

describe('App', () => {
  it('switches between the dashboard and global logs', () => {
    render(<App />);

    expect(screen.getByTestId('active-section').textContent).toBe('dashboard');
    fireEvent.click(screen.getByRole('button', { name: 'Server logs' }));
    expect(screen.getByTestId('active-section').textContent).toBe('logs');
    expect(screen.getByTestId('selected-device').textContent).toBe('none');
    fireEvent.click(screen.getByRole('button', { name: 'Dashboard' }));
    expect(screen.getByTestId('active-section').textContent).toBe('dashboard');
  });

  it('tracks the selected device and returns to the dashboard', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Open device logs' }));
    expect(screen.getByTestId('active-section').textContent).toBe('device-logs');
    expect(screen.getByTestId('selected-device').textContent).toBe('device-1');
    expect(screen.getByRole('button', { name: 'Server logs' }).classList.contains('bg-indigo-800')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Back to devices' }));
    expect(screen.getByTestId('active-section').textContent).toBe('dashboard');
    expect(screen.getByTestId('selected-device').textContent).toBe('none');
  });
});
