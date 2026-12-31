import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DeviceInfo } from '../../model/device';
import Dashboard from './Dashboard';

type MockDeviceLogsProps = {
  deviceId?: string;
  deviceName?: string;
  onBackToDevices?: () => void;
};
type MockDevicesProps = { onShowLogs: (deviceInfo: DeviceInfo) => void };

vi.mock('../business/device-logs/DeviceLogs', () => ({
  default: ({ deviceId, deviceName, onBackToDevices }: MockDeviceLogsProps) => (
    <div data-testid="device-logs" data-device-id={deviceId} data-device-name={deviceName}>
      {onBackToDevices && <button onClick={onBackToDevices}>Back to devices</button>}
    </div>
  ),
}));

vi.mock('../business/devices/Devices', () => ({
  default: ({ onShowLogs }: MockDevicesProps) => (
    <button onClick={() => onShowLogs({ id: 'device-1', network: { hostname: 'Media server' } })}>
      Open device logs
    </button>
  ),
}));

const deviceInfo: DeviceInfo = { id: 'device-2', network: { hostname: 'Backup server' } };

describe('Dashboard', () => {
  it('renders global logs when the logs section is active', () => {
    render(
      <Dashboard
        activeSection="logs"
        selectedDevice={null}
        onDeviceLogsClick={vi.fn()}
        onBackToDevices={vi.fn()}
      />,
    );

    expect(screen.getByTestId('device-logs').getAttribute('data-device-id')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Back to devices' })).toBeNull();
  });

  it('renders selected-device logs and forwards the back action', () => {
    const onBackToDevices = vi.fn();
    render(
      <Dashboard
        activeSection="device-logs"
        selectedDevice={deviceInfo}
        onDeviceLogsClick={vi.fn()}
        onBackToDevices={onBackToDevices}
      />,
    );
    const logs = screen.getByTestId('device-logs');

    expect(logs.getAttribute('data-device-id')).toBe('device-2');
    expect(logs.getAttribute('data-device-name')).toBe('Backup server');
    fireEvent.click(screen.getByRole('button', { name: 'Back to devices' }));
    expect(onBackToDevices).toHaveBeenCalledTimes(1);
  });

  it('renders the device list for the dashboard and forwards device log selection', () => {
    const onDeviceLogsClick = vi.fn();
    render(
      <Dashboard
        activeSection="dashboard"
        selectedDevice={null}
        onDeviceLogsClick={onDeviceLogsClick}
        onBackToDevices={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open device logs' }));
    expect(onDeviceLogsClick).toHaveBeenCalledWith({ id: 'device-1', network: { hostname: 'Media server' } });
  });
});
