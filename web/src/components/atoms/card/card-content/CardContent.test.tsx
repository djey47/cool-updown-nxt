import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CardContent from './CardContent';

describe('CardContent', () => {
  it('renders children and combines optional layout classes', () => {
    const { container } = render(
      <CardContent alignment="right" justifyItems className="custom-layout">
        <span>Device name</span>
      </CardContent>,
    );
    const content = container.firstElementChild;

    expect(screen.getByText('Device name')).toBeTruthy();
    expect(content?.classList.contains('custom-layout')).toBe(true);
    expect(content?.classList.contains('flex-row-reverse')).toBe(true);
    expect(content?.classList.contains('justify-between')).toBe(true);
    expect(content?.classList.contains('items-center')).toBe(true);
  });
});
