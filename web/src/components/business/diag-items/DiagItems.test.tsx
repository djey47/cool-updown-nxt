import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DiagItemType } from '../../../model/diagnostics';
import DiagItems from './DiagItems';

describe('DiagItems', () => {
  it('renders one diagnostic icon with the corresponding status for each item', () => {
    const { container } = render(
      <DiagItems items={[
        { type: DiagItemType.HTTP, status: 'ok', data: { statusCode: 200, url: 'https://device.example.test' } },
        { type: DiagItemType.SSH, status: 'ko' },
        { type: DiagItemType.PING, status: 'n/a' },
      ]} />,
    );
    const icons = container.querySelectorAll('svg.device-ping-status');

    expect(icons).toHaveLength(3);
    expect(icons[0].classList.contains('is-ok')).toBe(true);
    expect(icons[1].classList.contains('is-ko')).toBe(true);
    expect(icons[2].classList.contains('is-na')).toBe(true);
  });
});
