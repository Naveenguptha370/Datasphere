import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { useAuthStore } from '@/stores/authStore';

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DashboardPage', () => {
  beforeEach(() => {
    useAuthStore.getState().setSession('test-jwt-token', {
      id: 'u-1',
      email: 'analyst@datasphere.io',
      full_name: 'Meera Nair',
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

  it('renders empty states cleanly when backend returns zero records', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('/dashboard/summary')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              kpis: {
                total_datasets: 0,
                active_pipelines: 0,
                ml_models: 0,
                data_processed_gb: 0,
                total_records_processed: 0,
                has_demo_data: false,
              },
              processing_history: [],
              pipeline_activity: [],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (url.includes('/dashboard/datasets')) {
        return Promise.resolve(
          new Response(JSON.stringify({ items: [], total: 0 }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ items: [], total: 0 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    renderDashboard();

    expect(screen.getByText('Good morning, Welcome to DataSphere.')).toBeInTheDocument();
    expect(
      screen.getByText('Your unified workspace for data intelligence and analytics.'),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('No processing history recorded')).toBeInTheDocument();
      expect(screen.getByText('No pipeline executions yet')).toBeInTheDocument();
      expect(screen.getByText('No datasets found')).toBeInTheDocument();
      expect(screen.getByText('No workspace activity yet')).toBeInTheDocument();
    });
  });

  it('renders live KPI metrics, datasets, and activities returned by backend', async () => {
    const now = new Date().toISOString();
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = String(input);
      if (url.includes('/dashboard/summary')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              kpis: {
                total_datasets: 5,
                active_pipelines: 3,
                ml_models: 2,
                data_processed_gb: 14.5,
                total_records_processed: 4200000,
                has_demo_data: true,
              },
              processing_history: [
                { date: '2026-12-03', records_processed: 1200000, volume_gb: 4.5 },
              ],
              pipeline_activity: [
                {
                  id: 'run-1',
                  pipeline_name: 'Customer 360 Daily Sync',
                  status: 'succeeded',
                  records_processed: 1200000,
                  duration_seconds: 125,
                  started_at: now,
                  is_demo: true,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (url.includes('/dashboard/datasets')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              total: 1,
              items: [
                {
                  id: 'ds-1',
                  name: 'customer_transactions_q4',
                  source: 'PostgreSQL Warehouse',
                  format: 'parquet',
                  record_count: 1842910,
                  size_bytes: 4294967296,
                  status: 'validated',
                  is_demo: true,
                  updated_at: now,
                  created_at: now,
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            total: 1,
            items: [
              {
                id: 'act-1',
                action: 'Dataset schema validated',
                resource_type: 'dataset',
                resource_name: 'customer_transactions_q4',
                actor_name: 'Meera Nair',
                status: 'success',
                details: 'Passed all assertions',
                is_demo: true,
                created_at: now,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    });

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('14.50 GB')).toBeInTheDocument();
      expect(screen.getByText('Customer 360 Daily Sync')).toBeInTheDocument();
      expect(screen.getAllByText('customer_transactions_q4').length).toBeGreaterThan(0);
      expect(screen.getByText('Demo Seed Active')).toBeInTheDocument();
    });
  });
});
