import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Card from './Card';

describe('Card', () => {
  it('renders its children inside the card container', () => {
    const { container } = render(<Card><span>Device summary</span></Card>);

    expect(screen.getByText('Device summary')).toBeTruthy();
    expect(container.firstElementChild?.classList.contains('rounded')).toBe(true);
    expect(container.firstElementChild?.classList.contains('flex-col')).toBe(true);
  });
});
