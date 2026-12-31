import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Button from './Button';

describe('Button', () => {
  it('renders its content and forwards native button attributes', () => {
    render(<Button aria-label="Save changes" disabled>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save changes' });
    expect(button.textContent).toBe('Save');
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.getAttribute('type')).toBe('button');
  });

  it('applies clickable styles by default and forwards click events', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Power</Button>);

    const button = screen.getByRole('button', { name: 'Power' });
    expect(button.classList.contains('cursor-pointer')).toBe(true);
    expect(button.classList.contains('hover:bg-indigo-300/50')).toBe(true);

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('uses non-clickable styling when isClickable is false', () => {
    render(<Button isClickable={false}>Unavailable action</Button>);

    const button = screen.getByRole('button', { name: 'Unavailable action' });
    expect(button.classList.contains('cursor-default')).toBe(true);
    expect(button.classList.contains('cursor-pointer')).toBe(false);
    expect(button.classList.contains('hover:bg-indigo-300/50')).toBe(false);
  });
});
