import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import DeviceLogs from './DeviceLogs';

const { mockUseQuery } = vi.hoisted(() => ({ mockUseQuery: vi.fn() }));

vi.mock('@tanstack/react-query', () => ({
  useQuery: mockUseQuery,
}));

describe('DeviceLogs text filter', () => {
  beforeEach(() => {
    mockUseQuery.mockReturnValue({
      data: {
        entryCount: 3,
        totalEntryCount: 3,
        fileSizeBytes: 1024,
        logs: [
          {
            time: 1,
            message: 'Unable to turn on device',
            level: 'info',
            request: { method: 'POST', url: '/api/power-on/device-1', hostname: 'server', remoteAddress: '192.168.1.10', remotePort: 1234 },
          },
          {
            time: 2,
            message: 'Configuration updated',
            request: { method: 'GET', url: '/api/config', hostname: 'server', remoteAddress: '10.0.0.2', remotePort: 5678 },
          },
          {
            time: 3,
            message: 'Background task completed',
            level: 'error',
          },
        ],
      },
      error: null,
      isLoading: false,
      isFetching: false,
      refetch: vi.fn(),
    });
  });

  it.each([
    ['message text', 'unable to TURN', 'Unable to turn on device'],
    ['request path', '/API/POWER-ON', 'Unable to turn on device'],
    ['client IP', '192.168.1.10', 'Unable to turn on device'],
  ])('filters entries by %s, without case sensitivity', (_field, query, expectedMessage) => {
    render(<DeviceLogs />);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Contains' }), { target: { value: query } });

    expect(screen.getByText(expectedMessage)).toBeTruthy();
    expect(screen.queryByText('Configuration updated')).toBeNull();
    expect(screen.queryByText('Background task completed')).toBeNull();
  });

  it('filters entries by the selected log level', () => {
    render(<DeviceLogs />);

    fireEvent.change(screen.getByLabelText('Level'), { target: { value: 'error' } });

    expect(screen.getByText('Background task completed')).toBeTruthy();
    expect(screen.queryByText('Unable to turn on device')).toBeNull();
    expect(screen.queryByText('Configuration updated')).toBeNull();
  });
});
