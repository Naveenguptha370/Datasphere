import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/apiClient';
import type {
  DatasetCreatePayload,
  DatasetDetailResponse,
  DatasetListResponse,
  DataSourceCreatePayload,
  DataSourceItem,
  DataSourceListResponse,
  DataSourceTestResponse,
} from '@/types/api';

export function useDataSources(params?: { connector_type?: string; search?: string }) {
  const query = new URLSearchParams();
  if (params?.connector_type && params.connector_type !== 'all') {
    query.set('connector_type', params.connector_type);
  }
  if (params?.search?.trim()) {
    query.set('search', params.search.trim());
  }
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return useQuery({
    queryKey: ['sources', params ?? {}],
    queryFn: () => apiRequest<DataSourceListResponse>(`/sources${suffix}`),
  });
}

export function useCreateDataSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DataSourceCreatePayload) =>
      apiRequest<DataSourceItem>('/sources', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sources'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useTestDataSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sourceId: string) =>
      apiRequest<DataSourceTestResponse>(`/sources/${sourceId}/test`, {
        method: 'POST',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sources'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteDataSource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sourceId: string) =>
      apiRequest<void>(`/sources/${sourceId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sources'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDatasetsCatalog(params: { search?: string; status?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params.limit) query.set('limit', String(params.limit));
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.status && params.status !== 'all') query.set('status', params.status);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return useQuery({
    queryKey: ['datasets', params],
    queryFn: () => apiRequest<DatasetListResponse>(`/datasets${suffix}`),
  });
}

export function useDatasetDetail(datasetId: string | null) {
  return useQuery({
    queryKey: ['datasets', 'detail', datasetId],
    queryFn: () => apiRequest<DatasetDetailResponse>(`/datasets/${datasetId}`),
    enabled: Boolean(datasetId),
  });
}

export function useCreateDataset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DatasetCreatePayload) =>
      apiRequest<DatasetDetailResponse>('/datasets', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['datasets'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUploadDataset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      file: File;
      name?: string;
      description?: string;
      source?: string;
    }) => {
      const formData = new FormData();
      formData.append('file', payload.file);
      if (payload.name?.trim()) formData.append('name', payload.name.trim());
      if (payload.description?.trim()) formData.append('description', payload.description.trim());
      if (payload.source?.trim()) formData.append('source', payload.source.trim());
      return apiRequest<DatasetDetailResponse>('/datasets/upload', {
        method: 'POST',
        body: formData,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['datasets'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateDataset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { name?: string; description?: string; status?: string };
    }) =>
      apiRequest<DatasetDetailResponse>(`/datasets/${id}`, {
        method: 'PATCH',
        body: payload,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['datasets'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteDataset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datasetId: string) =>
      apiRequest<void>(`/datasets/${datasetId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['datasets'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
