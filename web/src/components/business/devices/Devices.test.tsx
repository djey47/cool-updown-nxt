import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Config, ScheduleInfo } from '../../../model/configuration';
import type { DeviceInfo } from '../../../model/device';
import Devices from './Devices';

type MockDeviceProps = {
  deviceInfo: DeviceInfo;
  devices: DeviceInfo[];
  onShowLogs: (deviceInfo: DeviceInfo) => void;
  schedules: ScheduleInfo[];
};
const { mockUseQuery } = vi.hoisted(() => ({ mockUseQuery: vi.fn() }));

vi.mock('@tanstack/react-query', () => ({ useQuery: mockUseQuery }));
vi.mock('../device/Device', () => ({
  default: ({ deviceInfo, onShowLogs, schedules }: MockDeviceProps) => (
    <article data-testid={`device-${deviceInfo.id}`} data-schedules={schedules.map(({ id }) => id).join(',')}>
      {deviceInfo.network.hostname}
      <button onClick={() => onShowLogs(deviceInfo)}>Logs for {deviceInfo.id}</button>
    </article>
  ),
}));

const firstDevice: DeviceInfo = { id: 'media', network: { hostname: 'Media server' } };
const secondDevice: DeviceInfo = { id: 'backup', network: { hostname: 'Backup server' } };
const schedules: ScheduleInfo[] = [
  { id: 'media-night', deviceIds: ['media'], enabled: true, powerOffCron: '0 23 * * *' },
  { id: 'backup-morning', deviceIds: ['backup'], enabled: true, powerOnCron: '0 8 * * *' },
];

describe('Devices', () => {
  beforeEach(() => mockUseQuery.mockReset());

  it('shows a loading message while configuration is loading', () => {
    mockUseQuery.mockReturnValue({ data: undefined, isLoading: true });
    render(<Devices onShowLogs={vi.fn()} />);

    expect(screen.getByText('Retrieving configured devices, one moment please...')).toBeTruthy();
  });

  it('renders configured devices with only their assigned schedules', () => {
    const onShowLogs = vi.fn();
    const config: Config = { devices: [firstDevice, secondDevice], defaultSchedules: schedules };
    mockUseQuery.mockReturnValue({ data: config, isLoading: false });
    render(<Devices onShowLogs={onShowLogs} />);

    expect(screen.getByTestId('device-media').getAttribute('data-schedules')).toBe('media-night');
    expect(screen.getByTestId('device-backup').getAttribute('data-schedules')).toBe('backup-morning');
    fireEvent.click(screen.getByRole('button', { name: 'Logs for media' }));
    expect(onShowLogs).toHaveBeenCalledWith(firstDevice);
  });

  it('renders no schedules when the configuration has no defaults', () => {
    mockUseQuery.mockReturnValue({ data: { devices: [firstDevice] }, isLoading: false });
    render(<Devices onShowLogs={vi.fn()} />);

    expect(screen.getByTestId('device-media').getAttribute('data-schedules')).toBe('');
  });
});
