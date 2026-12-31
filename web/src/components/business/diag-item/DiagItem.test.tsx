import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiagItemType } from '../../../model/diagnostics';
import DiagItem from './DiagItem';

describe('DiagItem', () => {
  it.each([
    ['ok', 'is-ok'],
    ['ko', 'is-ko'],
    ['n/a', 'is-na'],
  ] as const)('applies the %s status class', (status, expectedClass) => {
    const { container } = render(<DiagItem type={DiagItemType.PING} status={status} />);
    const icon = container.querySelector('svg.device-ping-status');

    expect(icon?.classList.contains(expectedClass)).toBe(true);
  });

  it('links HTTP diagnostics to their configured URL in a new tab', () => {
    render(
      <DiagItem
        type={DiagItemType.HTTP}
        status="ok"
        data={{ statusCode: 200, url: 'https://device.example.test' }}
      />,
    );
    const link = screen.getByRole('link');

    expect(link.getAttribute('href')).toBe('https://device.example.test');
    expect(link.getAttribute('target')).toBe('_blank');
  });
});
