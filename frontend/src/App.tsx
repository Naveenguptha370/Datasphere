import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Toaster } from '@/components/ui/Toaster';
import { LoginPage } from '@/features/auth/LoginPage';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import {
  AnalyticsStudioPage,
  DashboardsPage,
  ReportsPage,
} from '@/features/workspace/AnalyticsPages';
import {
  PipelineBuilderPage,
  PipelineRunsPage,
  SqlWorkspacePage,
} from '@/features/workspace/DataEngineeringPages';
import {
  DataCleaningPage,
  DataProfilingPage,
  DataSourcesPage,
} from '@/features/workspace/DataManagementPages';
import { DatasetsPage } from '@/features/workspace/DatasetsPage';
import {
  MlWorkbenchPage,
  ModelMonitoringPage,
  ModelRegistryPage,
} from '@/features/workspace/MachineLearningPages';
import {
  AiAssistantPage,
  AuditLogsPage,
  NotificationsPage,
} from '@/features/workspace/PlatformPages';
import { SettingsPage } from '@/features/workspace/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="data-sources" element={<DataSourcesPage />} />
        <Route path="datasets" element={<DatasetsPage />} />
        <Route path="data-profiling" element={<DataProfilingPage />} />
        <Route path="data-cleaning" element={<DataCleaningPage />} />
        <Route path="pipeline-builder" element={<PipelineBuilderPage />} />
        <Route path="pipeline-runs" element={<PipelineRunsPage />} />
        <Route path="sql-workspace" element={<SqlWorkspacePage />} />
        <Route path="analytics-studio" element={<AnalyticsStudioPage />} />
        <Route path="dashboards" element={<DashboardsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="ml-workbench" element={<MlWorkbenchPage />} />
        <Route path="model-registry" element={<ModelRegistryPage />} />
        <Route path="model-monitoring" element={<ModelMonitoringPage />} />
        <Route path="ai-assistant" element={<AiAssistantPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="audit-logs" element={<AuditLogsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppRoutes />
          <Toaster />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
