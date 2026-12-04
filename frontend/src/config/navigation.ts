import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Cable,
  Cpu,
  Database,
  FileSpreadsheet,
  GitBranch,
  LayoutDashboard,
  LayoutGrid,
  PlayCircle,
  ScanSearch,
  ScrollText,
  Settings,
  Sparkles,
  TerminalSquare,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  group: string;
  description: string;
  icon: LucideIcon;
  sprintTarget: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: 'OVERVIEW',
    items: [
      {
        label: 'Dashboard',
        path: '/',
        group: 'Overview',
        description: 'Unified workspace metrics, pipeline runs, and recent datasets.',
        icon: LayoutDashboard,
        sprintTarget: 'Sprint 1',
      },
    ],
  },
  {
    title: 'DATA MANAGEMENT',
    items: [
      {
        label: 'Data Sources',
        path: '/data-sources',
        group: 'Data Management',
        description: 'Configure enterprise warehouse, lakehouse, and streaming connectors.',
        icon: Cable,
        sprintTarget: 'Sprint 2',
      },
      {
        label: 'Datasets',
        path: '/datasets',
        group: 'Data Management',
        description: 'Browse, search, and govern registered organizational datasets.',
        icon: Database,
        sprintTarget: 'Sprint 1–2',
      },
      {
        label: 'Data Profiling',
        path: '/data-profiling',
        group: 'Data Management',
        description: 'Inspect column distributions, null rates, cardinality, and anomalies.',
        icon: ScanSearch,
        sprintTarget: 'Sprint 3',
      },
      {
        label: 'Data Cleaning',
        path: '/data-cleaning',
        group: 'Data Management',
        description: 'Apply reproducible deduplication, standardization, and validation rules.',
        icon: Sparkles,
        sprintTarget: 'Sprint 3',
      },
    ],
  },
  {
    title: 'DATA ENGINEERING',
    items: [
      {
        label: 'Pipeline Builder',
        path: '/pipeline-builder',
        group: 'Data Engineering',
        description: 'Design directed acyclic ETL/ELT workflows visually.',
        icon: GitBranch,
        sprintTarget: 'Sprint 4',
      },
      {
        label: 'Pipeline Runs',
        path: '/pipeline-runs',
        group: 'Data Engineering',
        description: 'Track execution durations, throughput, and task logs.',
        icon: PlayCircle,
        sprintTarget: 'Sprint 4',
      },
      {
        label: 'SQL Workspace',
        path: '/sql-workspace',
        group: 'Data Engineering',
        description: 'Author and execute analytical SQL queries across registered datasets.',
        icon: TerminalSquare,
        sprintTarget: 'Sprint 5',
      },
    ],
  },
  {
    title: 'ANALYTICS',
    items: [
      {
        label: 'Analytics Studio',
        path: '/analytics-studio',
        group: 'Analytics',
        description: 'Perform exploratory data analysis and statistical comparisons.',
        icon: BarChart3,
        sprintTarget: 'Sprint 5',
      },
      {
        label: 'Dashboards',
        path: '/dashboards',
        group: 'Analytics',
        description: 'Compose interactive multi-widget executive intelligence views.',
        icon: LayoutGrid,
        sprintTarget: 'Sprint 6',
      },
      {
        label: 'Reports',
        path: '/reports',
        group: 'Analytics',
        description: 'Schedule and distribute formatted analytical summaries.',
        icon: FileSpreadsheet,
        sprintTarget: 'Sprint 6',
      },
    ],
  },
  {
    title: 'MACHINE LEARNING',
    items: [
      {
        label: 'ML Workbench',
        path: '/ml-workbench',
        group: 'Machine Learning',
        description: 'Train, tune, and evaluate predictive models with reproducible runs.',
        icon: Cpu,
        sprintTarget: 'Sprint 7',
      },
      {
        label: 'Model Registry',
        path: '/model-registry',
        group: 'Machine Learning',
        description: 'Version, approve, and promote models across staging and production.',
        icon: Boxes,
        sprintTarget: 'Sprint 7',
      },
      {
        label: 'Model Monitoring',
        path: '/model-monitoring',
        group: 'Machine Learning',
        description: 'Detect feature drift, latency shifts, and accuracy degradation.',
        icon: Activity,
        sprintTarget: 'Sprint 8',
      },
    ],
  },
  {
    title: 'PLATFORM',
    items: [
      {
        label: 'AI Assistant',
        path: '/ai-assistant',
        group: 'Platform',
        description: 'Ask natural-language analytical questions over governed metadata.',
        icon: Bot,
        sprintTarget: 'Sprint 8',
      },
      {
        label: 'Notifications',
        path: '/notifications',
        group: 'Platform',
        description: 'Review pipeline alerts, schema warnings, and workspace events.',
        icon: Bell,
        sprintTarget: 'Sprint 2',
      },
      {
        label: 'Audit Logs',
        path: '/audit-logs',
        group: 'Platform',
        description: 'Inspect immutable governance and user activity trails.',
        icon: ScrollText,
        sprintTarget: 'Sprint 2',
      },
      {
        label: 'Settings',
        path: '/settings',
        group: 'Platform',
        description: 'Manage your DataSphere profile, workspace, and security preferences.',
        icon: Settings,
        sprintTarget: 'Sprint 1',
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export function findNavItemByPath(pathname: string): NavItem {
  return ALL_NAV_ITEMS.find((item) => item.path === pathname) ?? ALL_NAV_ITEMS[0];
}
