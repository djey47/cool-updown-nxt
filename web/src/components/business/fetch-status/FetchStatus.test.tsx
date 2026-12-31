import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import FetchStatus from './FetchStatus';

describe('FetchStatus', () => {
  it('shows the inactive color when neither query is fetching', () => {
    const { container } = render(<FetchStatus isFetchingDiags={false} isFetchingStats={false} />);
    const icon = container.querySelector('svg');

    expect(icon?.classList.contains('text-indigo-900')).toBe(true);
    expect(icon?.classList.contains('text-white')).toBe(false);
  });

  it.each([
    [true, false],
    [false, true],
    [true, true],
  ])('shows the active color when fetching flags are %s and %s', (isFetchingDiags, isFetchingStats) => {
    const { container } = render(
      <FetchStatus isFetchingDiags={isFetchingDiags} isFetchingStats={isFetchingStats} />,
    );

    expect(container.querySelector('svg')?.classList.contains('text-white')).toBe(true);
  });
});
