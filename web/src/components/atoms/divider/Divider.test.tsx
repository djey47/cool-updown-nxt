import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Divider from './Divider';

describe('Divider', () => {
  it('uses the default background and horizontal dimensions', () => {
    const { container } = render(<Divider />);
    const divider = container.firstElementChild;

    expect(divider?.classList.contains('bg-gray-300')).toBe(true);
    expect(divider?.classList.contains('w-[90%]')).toBe(true);
    expect(divider?.classList.contains('w-[2px]')).toBe(false);
  });

  it('uses vertical dimensions and accepts a custom background', () => {
    const { container } = render(<Divider direction="vertical" background="bg-indigo-500" />);
    const divider = container.firstElementChild;

    expect(divider?.classList.contains('bg-indigo-500')).toBe(true);
    expect(divider?.classList.contains('w-[2px]')).toBe(true);
    expect(divider?.classList.contains('h-[90%]')).toBe(true);
  });
});
