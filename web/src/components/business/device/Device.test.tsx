import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ScheduleInfo } from '../../../model/configuration';
import type { DeviceDiagnostics, DeviceInfo } from '../../../model/device';
import Device from './Device';

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(),
  useQueryClient: vi.fn(),
  mutate: vi.fn(),
  invalidateQueries: vi.fn(),
  postPowerOnForDevice: vi.fn(),
  postPowerOffForDevice: vi.fn(),
  showAlert: vi.fn(),
  queryData: {} as Record<string, unknown>,
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: mocks.useQuery,
  useMutation: mocks.useMutation,
  useQueryClient: mocks.useQueryClient,
}));
vi.mock('../../../api/power', () => ({
  postPowerOnForDevice: mocks.postPowerOnForDevice,
  postPowerOffForDevice: mocks.postPowerOffForDevice,
}));
vi.mock('tailwind-toastify', () => ({ showAlert: mocks.showAlert }));

const deviceInfo: DeviceInfo = {
  id: 'device-1',
  network: { hostname: 'Media server' },
};
const diagnostics: DeviceDiagnostics = {
  ping: { status: 'ok' },
  http: { status: 'ok', data: { statusCode: 200, url: 'https://media.example.test' } },
  ssh: { status: 'ok' },
  power: { state: 'off', lastStateChangeReason: 'none' },
};
const schedule: ScheduleInfo = {
  id: 'nightly',
  deviceIds: ['device-1'],
  enabled: true,
  powerOffCron: '0 23 * * *',
};
const onShowLogs = vi.fn();

const renderDevice = (schedules: ScheduleInfo[] = [schedule]) => render(
  <Device deviceInfo={deviceInfo} devices={[deviceInfo]} onShowLogs={onShowLogs} schedules={schedules} />,
);

describe('Device', () => {
  beforeEach(() => {
    mocks.queryData = {
      diags: diagnostics,
      stats: { uptimeSeconds: { current: 60, overall: 3600 } },
      'device-schedules': [],
    };
    mocks.useQuery.mockImplementation(({ queryKey }) => ({
      data: mocks.queryData[queryKey[0]],
      isFetching: false,
    }));
    mocks.useMutation.mockReturnValue({ mutate: mocks.mutate, isPending: false });
    mocks.useQueryClient.mockReturnValue({ invalidateQueries: mocks.invalidateQueries });
    mocks.postPowerOnForDevice.mockResolvedValue(undefined);
    mocks.postPowerOffForDevice.mockResolvedValue(undefined);
  });

  it('renders device health, uptime, and fallback schedule status', () => {
    const { container } = renderDevice();

    expect(screen.getByRole('button', { name: 'View details for Media server (device-1)' })).toBeTruthy();
    expect(screen.getByLabelText('Schedule status: schedule active')).toBeTruthy();
    expect(container.textContent).toContain('1 minute');
    expect(container.textContent).toContain('about 1 hour');
  });

  it('sends a power-on command when an off device power control is clicked', async () => {
    const { container } = renderDevice();
    const powerButton = container.querySelector('button:has(svg.device-power-cta)');

    expect(powerButton).toBeTruthy();
    fireEvent.click(powerButton as HTMLButtonElement);

    await waitFor(() => expect(mocks.postPowerOnForDevice).toHaveBeenCalledWith('device-1'));
    expect(mocks.showAlert).toHaveBeenCalledWith(
      'success',
      'Power ON',
      'Command has been sent to device Media server (device-1)',
    );
  });

  it('does not send a power-off command when an on device has no SSH connectivity', () => {
    mocks.queryData.diags = {
      ...diagnostics,
      ssh: { status: 'ko' },
      power: { state: 'on', lastStateChangeReason: 'none' },
    } satisfies DeviceDiagnostics;
    const { container } = renderDevice();
    const powerButton = container.querySelector('button:has(svg.device-power-cta)') as HTMLButtonElement;

    expect(powerButton.classList.contains('cursor-default')).toBe(true);
    fireEvent.click(powerButton);
    expect(mocks.postPowerOffForDevice).not.toHaveBeenCalled();
  });

  it('forwards device log selection from the menu', () => {
    renderDevice();
    fireEvent.click(document.querySelector('.dropdown-menu > button') as HTMLButtonElement);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Logs' }));

    expect(onShowLogs).toHaveBeenCalledWith(deviceInfo);
  });

  it('opens details and requests schedule state changes', () => {
    renderDevice();
    fireEvent.click(screen.getByRole('button', { name: 'View details for Media server (device-1)' }));

    expect(screen.getByRole('dialog', { name: 'Media server' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Schedule nightly' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Disable' }));
    expect(mocks.mutate).toHaveBeenCalledWith({ scheduleId: 'nightly', enabled: false });
  });
});
