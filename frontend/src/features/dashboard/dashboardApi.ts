import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/apiClient';
import type {
  ActivityListResponse,
  AssistantQueryResponse,
  DashboardSummaryResponse,
  DatasetListResponse,
  MLModelListResponse,
  PipelineListResponse,
  SqlExecuteResponse,
} from '@/types/api';

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => apiRequest<DashboardSummaryResponse>('/dashboard/summary'),
  });
}

export function useDashboardDatasets(params: {
  search?: string;
  status?: string;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.status && params.status !== 'all') query.set('status', params.status);

  const suffix = query.toString() ? `?${query.toString()}` : '';
  return useQuery({
    queryKey: ['dashboard', 'datasets', params],
    queryFn: () => apiRequest<DatasetListResponse>(`/dashboard/datasets${suffix}`),
  });
}

export function useDashboardActivity(limit = 8) {
  return useQuery({
    queryKey: ['dashboard', 'activity', limit],
    queryFn: () => apiRequest<ActivityListResponse>(`/dashboard/activity?limit=${limit}`),
  });
}

export function useDashboardPipelines(limit = 25) {
  return useQuery({
    queryKey: ['dashboard', 'pipelines', limit],
    queryFn: () => apiRequest<PipelineListResponse>(`/dashboard/pipelines?limit=${limit}`),
  });
}

export function useDashboardModels(params?: { status?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.status && params.status !== 'all') query.set('status', params.status);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return useQuery({
    queryKey: ['dashboard', 'models', params ?? {}],
    queryFn: () => apiRequest<MLModelListResponse>(`/dashboard/models${suffix}`),
  });
}

export function useExecuteSql() {
  return useMutation({
    mutationFn: (query: string) =>
      apiRequest<SqlExecuteResponse>('/sql/execute', {
        method: 'POST',
        body: { query },
      }),
  });
}

export function useAskAssistant() {
  return useMutation({
    mutationFn: (payload: {
      message: string;
      history: Array<{ role: 'user' | 'assistant'; text: string }>;
    }) =>
      apiRequest<AssistantQueryResponse>('/assistant/query', {
        method: 'POST',
        body: payload,
      }),
  });
}
