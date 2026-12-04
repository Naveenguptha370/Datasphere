import { useNavigate } from 'react-router-dom';
import { Cpu, GitBranch, TerminalSquare, Upload } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';

export function QuickActionsCard() {
  const navigate = useNavigate();

  const actions = [
    {
      label: 'Upload Dataset',
      description: 'Register or inspect catalog datasets',
      icon: Upload,
      path: '/datasets',
    },
    {
      label: 'Create Pipeline',
      description: 'Design an automated ETL workflow',
      icon: GitBranch,
      path: '/pipeline-builder',
    },
    {
      label: 'Open SQL Workspace',
      description: 'Query warehouse tables interactively',
      icon: TerminalSquare,
      path: '/sql-workspace',
    },
    {
      label: 'Train Model',
      description: 'Launch an ML experiment & register runs',
      icon: Cpu,
      path: '/ml-workbench',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Jump straight into core engineering workflows</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => navigate(action.path)}
              className="group flex items-start gap-3 rounded-lg border border-border bg-background/60 p-3.5 text-left transition-colors hover:border-secondary hover:bg-primary-soft"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary group-hover:border-secondary">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-ink">{action.label}</span>
                <span className="mt-0.5 block text-[11px] text-ink-muted">
                  {action.description}
                </span>
              </span>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
