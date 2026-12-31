import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import UptimeItem from './UptimeItem';

describe('UptimeItem', () => {
  it('shows placeholders when uptime statistics are missing', () => {
    const { container } = render(<UptimeItem />);

    expect(container.textContent).toContain('...');
    expect(container.textContent).toContain('in total');
  });

  it('formats current and total uptime values', () => {
    const { container } = render(<UptimeItem deviceUptimeStats={{ current: 3600, overall: 7200 }} />);

    expect(container.textContent).toContain('about 1 hour');
    expect(container.textContent).toContain('about 2 hours');
    expect(container.textContent).toContain('in total');
  });
});
