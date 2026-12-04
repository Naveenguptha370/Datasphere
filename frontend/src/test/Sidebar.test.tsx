import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Sidebar } from '@/components/layout/Sidebar';
import { ALL_NAV_ITEMS } from '@/config/navigation';

describe('Sidebar', () => {
  it('renders DataSphere brand and all 18 enterprise navigation items', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Sidebar />
      </MemoryRouter>,
    );

    expect(screen.getByText('DataSphere')).toBeInTheDocument();
    expect(screen.getByText('OVERVIEW')).toBeInTheDocument();
    expect(screen.getByText('DATA MANAGEMENT')).toBeInTheDocument();
    expect(screen.getByText('DATA ENGINEERING')).toBeInTheDocument();
    expect(screen.getByText('ANALYTICS')).toBeInTheDocument();
    expect(screen.getByText('MACHINE LEARNING')).toBeInTheDocument();
    expect(screen.getByText('PLATFORM')).toBeInTheDocument();

    for (const item of ALL_NAV_ITEMS) {
      expect(screen.getByRole('link', { name: item.label })).toBeInTheDocument();
    }
  });

  it('toggles collapsed state when collapse button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Sidebar />
      </MemoryRouter>,
    );

    const collapseBtn = screen.getByRole('button', { name: /collapse sidebar/i });
    await user.click(collapseBtn);

    expect(screen.getByRole('button', { name: /expand sidebar/i })).toBeInTheDocument();
  });
});
