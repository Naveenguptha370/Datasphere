export interface HealthResponse {
  status: 'healthy' | 'degraded';
  service: string;
  version: string;
  environment: string;
  database: 'connected' | 'disconnected';
  database_engine?: string;
  database_error: string | null;
  timestamp: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: string;
  workspace_name: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
  user: User;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
  workspace_name: string;
}

export interface DashboardKpis {
  total_datasets: number;
  active_pipelines: number;
  ml_models: number;
  data_processed_gb: number;
  total_records_processed: number;
  has_demo_data: boolean;
}

export interface ProcessingSeriesPoint {
  date: string;
  records_processed: number;
  volume_gb: number;
}

export interface PipelineActivityItem {
  id: string;
  pipeline_name: string;
  status: string;
  records_processed: number;
  duration_seconds: number;
  started_at: string;
  is_demo: boolean;
}

export interface DashboardSummaryResponse {
  kpis: DashboardKpis;
  processing_history: ProcessingSeriesPoint[];
  pipeline_activity: PipelineActivityItem[];
}

export interface DatasetItem {
  id: string;
  name: string;
  source: string;
  format: string;
  record_count: number;
  size_bytes: number;
  status: string;
  is_demo: boolean;
  updated_at: string;
  created_at: string;
}

export interface DatasetListResponse {
  items: DatasetItem[];
  total: number;
}

export interface WorkspaceActivityItem {
  id: string;
  action: string;
  resource_type: string;
  resource_name: string;
  actor_name: string;
  status: string;
  details: string | null;
  is_demo: boolean;
  created_at: string;
}

export interface ActivityListResponse {
  items: WorkspaceActivityItem[];
  total: number;
}

export interface PipelineItem {
  id: string;
  name: string;
  description: string | null;
  schedule: string;
  status: string;
  is_demo: boolean;
  updated_at: string;
  created_at: string;
}

export interface PipelineListResponse {
  items: PipelineItem[];
  total: number;
}

export interface MLModelItem {
  id: string;
  name: string;
  algorithm: string;
  version: string;
  status: string;
  accuracy: number | null;
  is_demo: boolean;
  updated_at: string;
  created_at: string;
}

export interface MLModelListResponse {
  items: MLModelItem[];
  total: number;
}

export interface SqlExecuteResponse {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  row_count: number;
  execution_ms: number;
  truncated: boolean;
}

export interface AssistantQueryResponse {
  intent: string;
  reply: string;
  suggestions: string[];
}

export interface DataSourceItem {
  id: string;
  name: string;
  connector_type: string;
  host: string | null;
  port: number | null;
  database_name: string | null;
  bucket_or_topic: string | null;
  sync_mode: string;
  status: string;
  last_tested_at: string | null;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface DataSourceListResponse {
  items: DataSourceItem[];
  total: number;
}

export interface DataSourceCreatePayload {
  name: string;
  connector_type: 'postgresql' | 'mysql' | 's3' | 'kafka' | 'snowflake' | 'csv_upload';
  host?: string;
  port?: number;
  database_name?: string;
  bucket_or_topic?: string;
  sync_mode: 'batch' | 'incremental' | 'streaming';
}

export interface DataSourceTestResponse {
  id: string;
  status: string;
  message: string;
  tested_at: string;
}

export interface DatasetColumnSchema {
  name: string;
  dtype: string;
  nullable: boolean;
}

export interface DatasetDetailResponse {
  id: string;
  name: string;
  source: string;
  format: string;
  description: string | null;
  record_count: number;
  size_bytes: number;
  status: string;
  data_source_id: string | null;
  is_demo: boolean;
  columns: DatasetColumnSchema[];
  preview_rows: Array<Record<string, unknown>>;
  created_at: string;
  updated_at: string;
}

export interface DatasetCreatePayload {
  name: string;
  source: string;
  format: string;
  description?: string;
  record_count: number;
  size_bytes: number;
  status: 'active' | 'validated' | 'processing' | 'error' | 'archived';
}
