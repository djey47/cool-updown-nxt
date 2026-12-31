import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ScheduleInfo } from '../../../model/configuration';
import type { DeviceDiagnostics, DeviceInfo } from '../../../model/device';
import DeviceDetailsPanel from './DeviceDetailsPanel';

const deviceInfo: DeviceInfo = {
  id: 'device-1',
  network: { hostname: 'Media server', macAddress: 'AA:BB:CC', broadcastIpAddress: '192.168.1.255' },
  http: { url: 'https://media.example.test' },
  ssh: { port: 22 },
};
const devices = [deviceInfo, { id: 'device-2', network: { hostname: 'Backup server' } }];
const diagnostics: DeviceDiagnostics = {
  ping: { status: 'ok' },
  http: { status: 'ok', data: { statusCode: 200, url: 'https://media.example.test' } },
  ssh: { status: 'ko' },
  power: { state: 'off', lastStateChangeReason: 'scheduled' },
};
const schedule: ScheduleInfo = {
  id: 'morning',
  deviceIds: ['device-2'],
  enabled: true,
  powerOnCron: '0 8 * * *',
};

const renderPanel = (overrides: Partial<React.ComponentProps<typeof DeviceDetailsPanel>> = {}) => {
  const props: React.ComponentProps<typeof DeviceDetailsPanel> = {
    deviceInfo,
    devices,
    diagnostics,
    schedules: [schedule],
    onClose: vi.fn(),
    onScheduleEnabledChange: vi.fn(),
    isScheduleUpdating: false,
    ...overrides,
  };
  return { ...render(<DeviceDetailsPanel {...props} />), props };
};

describe('DeviceDetailsPanel', () => {
  it('renders device health, network, service, runtime, and schedule details', () => {
    renderPanel();

    expect(screen.getByRole('dialog', { name: 'Media server' })).toBeTruthy();
    expect(screen.getByText('AA:BB:CC')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'https://media.example.test' }).getAttribute('href'))
      .toBe('https://media.example.test');
    expect(screen.getByText('OFF')).toBeTruthy();
    expect(screen.getByText('cud-nxt scheduled operation')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Schedule morning' })).toBeTruthy();
    expect(screen.getByText('Backup server')).toBeTruthy();
  });

  it('disables schedule changes while updating and reports the requested enabled state', () => {
    const onScheduleEnabledChange = vi.fn();
    const { rerender, props } = renderPanel({ onScheduleEnabledChange, isScheduleUpdating: true });
    const disabledButton = screen.getByRole('button', { name: 'Disable' }) as HTMLButtonElement;

    expect(disabledButton.disabled).toBe(true);
    rerender(<DeviceDetailsPanel {...props} isScheduleUpdating={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Disable' }));

    expect(onScheduleEnabledChange).toHaveBeenCalledWith('morning', false);
  });

  it('closes from the close button and from the Escape key', () => {
    const onClose = vi.fn();
    renderPanel({ onClose });

    fireEvent.click(screen.getByRole('button', { name: 'Close device details' }));
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('does not close when clicking inside the panel but closes on the backdrop', () => {
    const onClose = vi.fn();
    const { container } = renderPanel({ onClose });
    const backdrop = container.firstElementChild as HTMLElement;
    const dialog = screen.getByRole('dialog');

    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
