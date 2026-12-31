import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DropDownMenu from './DropDownMenu';

describe('DropDownMenu', () => {
  it('toggles its menu and calls the selected item handler once', () => {
    const onSelect = vi.fn();
    render(<DropDownMenu items={[{ label: 'View details', clickHandler: onSelect }]} />);
    const toggle = screen.getByRole('button');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('menuitem', { name: 'View details' })).toBeNull();

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('menuitem', { name: 'View details' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when clicking outside the menu', () => {
    render(
      <>
        <DropDownMenu items={[{ label: 'Logs', clickHandler: vi.fn() }]} />
        <button type="button">Outside</button>
      </>,
    );
    const toggle = screen.getByRole('button', { name: '' });

    fireEvent.click(toggle);
    expect(screen.getByRole('menuitem', { name: 'Logs' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Outside' }));

    expect(screen.queryByRole('menuitem', { name: 'Logs' })).toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});
