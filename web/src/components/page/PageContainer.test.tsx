import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PageContainer from './PageContainer';

describe('PageContainer', () => {
  it('renders its children inside the page layout', () => {
    const { container } = render(<PageContainer><h1>Dashboard</h1></PageContainer>);

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy();
    expect(container.firstElementChild?.classList.contains('page-container')).toBe(true);
  });
});
