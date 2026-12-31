import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Popup from './Popup';

describe('Popup', () => {
  it('does not render content while hidden', () => {
    render(<Popup isShown={false}>Popup content</Popup>);

    expect(screen.queryByText('Popup content')).toBeNull();
  });

  it('renders children when shown', () => {
    render(<Popup isShown>Popup content</Popup>);

    expect(screen.getByText('Popup content')).toBeTruthy();
  });
});
