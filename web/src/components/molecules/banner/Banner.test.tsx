import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Banner from './Banner';

describe('Banner', () => {
  it('marks the active section and forwards navigation clicks', () => {
    const onDashboardClick = vi.fn();
    const onLogsClick = vi.fn();
    render(
      <Banner
        activeSection="dashboard"
        onDashboardClick={onDashboardClick}
        onLogsClick={onLogsClick}
      />,
    );
    const dashboardButton = screen.getByRole('button', { name: 'Dashboard' });
    const logsButton = screen.getByRole('button', { name: 'Server logs' });

    expect(dashboardButton.classList.contains('bg-indigo-800')).toBe(true);
    expect(logsButton.classList.contains('bg-indigo-800')).toBe(false);
    fireEvent.click(dashboardButton);
    fireEvent.click(logsButton);

    expect(onDashboardClick).toHaveBeenCalledTimes(1);
    expect(onLogsClick).toHaveBeenCalledTimes(1);
  });

  it('marks the logs section as active', () => {
    render(<Banner activeSection="logs" onDashboardClick={vi.fn()} onLogsClick={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Server logs' }).classList.contains('bg-indigo-800')).toBe(true);
    expect(screen.getByRole('button', { name: 'Dashboard' }).classList.contains('bg-indigo-800')).toBe(false);
  });
});
