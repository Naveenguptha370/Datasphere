import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatasetsPage } from '@/features/workspace/DatasetsPage';
import { useAuthStore } from '@/stores/authStore';

function renderDatasetsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DatasetsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DatasetsPage', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession('test-jwt-token', {
      id: 'u-1',
      email: 'analyst@datasphere.io',
      full_name: 'Arjun Mehta',
      role: 'analyst',
      workspace_name: 'Enterprise Analytics',
      is_active: true,
      created_at: new Date().toISOString(),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    useAuthStore.getState().clearSession();
  });

  it('renders dataset catalog and opens Upload Dataset modal', async () => {
    const user = userEvent.setup();
    const now = new Date().toISOString();

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          total: 1,
          items: [
            {
              id: 'ds-1',
              name: 'revenue_ledger',
              source: 'Direct File Upload',
              format: 'csv',
              record_count: 1500,
              size_bytes: 24576,
              status: 'validated',
              is_demo: false,
              updated_at: now,
              created_at: now,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderDatasetsPage();

    await waitFor(() => {
      expect(screen.getByText('revenue_ledger')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /upload dataset/i }));
    expect(screen.getByText('Upload Dataset File')).toBeInTheDocument();
  });
});
