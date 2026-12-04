import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Bot, RotateCcw, ScrollText, Send } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { statusBadgeVariant } from '@/components/ui/badgeUtils';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAskAssistant,
  useDashboardActivity,
} from '@/features/dashboard/dashboardApi';
import { ApiError } from '@/lib/apiClient';
import { formatRelativeTime } from '@/lib/formatters';
import type { WorkspaceActivityItem } from '@/types/api';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

const INITIAL_PROMPTS = [
  'What is the DataSphere project?',
  'Which datasets need attention?',
  'List registered ML models',
  'Show recent pipeline runs',
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Ask me about DataSphere, your registered datasets, pipeline runs, ML models, audit activity, or SQL queries. Every response is grounded in live backend metadata.',
  },
];

export function AiAssistantPage() {
  const askAssistant = useAskAssistant();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [suggestions, setSuggestions] = useState<string[]>(INITIAL_PROMPTS);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, askAssistant.isPending]);

  const handleSend = (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || askAssistant.isPending) return;

    const history = messages.slice(-8).map((m) => ({ role: m.role, text: m.text }));
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');

    askAssistant.mutate(
      { message: query, history },
      {
        onSuccess: (res) => {
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'assistant', text: res.reply },
        ]);
        if (res.suggestions.length > 0) {
          setSuggestions(res.suggestions);
        }
      },
      onError: (err) => {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Unable to reach the DataSphere Assistant API.';
        setMessages((prev) => [
          ...prev,
          { id: `err-${Date.now()}`, role: 'assistant', text: message },
        ]);
      },
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Assistant"
        subtitle="Inspect live workspace metadata using natural-language queries without external API keys."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setMessages(INITIAL_MESSAGES);
              setSuggestions(INITIAL_PROMPTS);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear Chat
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Metadata Intelligence Assistant</CardTitle>
            <CardDescription>
              Powered by /api/v1/assistant/query over live workspace tables
            </CardDescription>
          </div>
          <Bot className="h-4 w-4 text-primary" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {suggestions.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={askAssistant.isPending}
                onClick={() => handleSend(prompt)}
                className="rounded-lg border border-border bg-primary-soft px-3 py-1.5 text-xs font-medium text-primary-hover transition-colors hover:border-secondary disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="max-h-[360px] space-y-3 overflow-y-auto rounded-lg border border-border bg-background p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg border p-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-auto max-w-xl border-secondary bg-primary-soft text-ink'
                    : 'mr-auto max-w-xl border-border bg-surface text-ink'
                }`}
              >
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  {msg.role === 'user' ? 'You' : 'DataSphere Assistant'}
                </p>
                <p>{msg.text}</p>
              </div>
            ))}
            {askAssistant.isPending ? (
              <div className="mr-auto max-w-xl rounded-lg border border-border bg-surface p-3 text-xs text-ink-muted">
                Inspecting live workspace metadata...
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about DataSphere, datasets, pipelines, or ML models..."
              aria-label="Ask AI Assistant"
              className="h-9 flex-1 rounded-lg border border-border bg-surface px-3 text-xs text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
            <Button type="submit" variant="primary" size="sm" isLoading={askAssistant.isPending}>
              <Send className="h-3.5 w-3.5" />
              Ask
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export function NotificationsPage() {
  const { data, isLoading } = useDashboardActivity(25);
  const [filter, setFilter] = useState('all');

  const items = useMemo(() => {
    const list = data?.items ?? [];
    if (filter === 'all') return list;
    return list.filter((i) => i.status.toLowerCase() === filter);
  }, [data, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Workspace alerts, pipeline warnings, and schema validation notices."
      />

      <Card>
        <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle>Notification Feed ({items.length})</CardTitle>
            <CardDescription>Live workspace events from workspace_activities</CardDescription>
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter notifications by severity"
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-ink focus:border-primary focus:outline-none"
          >
            <option value="all">All events</option>
            <option value="success">Success</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="error">Error</option>
          </select>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Bell className="h-5 w-5" />}
              title="No notifications to display"
              description="Pipeline alerts and validation notices will appear here as events occur."
            />
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/60 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-ink">{item.action}</span>
                      <Badge variant={statusBadgeVariant(item.status)}>{item.status}</Badge>
                      <Badge variant="neutral">{item.resource_type}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink">
                      {item.resource_name} <span className="text-ink-muted">• {item.actor_name}</span>
                    </p>
                    {item.details ? (
                      <p className="mt-0.5 text-[11px] text-ink-muted">{item.details}</p>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-muted">
                    {formatRelativeTime(item.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AuditLogsPage() {
  const { data, isLoading } = useDashboardActivity(50);

  const columns: ColumnDef<WorkspaceActivityItem>[] = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (row) => (
        <span className="font-mono text-xs text-ink-muted">
          {formatRelativeTime(row.created_at)}
        </span>
      ),
    },
    {
      key: 'actor_name',
      header: 'Actor',
      render: (row) => <span className="font-medium text-ink">{row.actor_name}</span>,
    },
    {
      key: 'action',
      header: 'Action',
      render: (row) => <span className="text-ink">{row.action}</span>,
    },
    {
      key: 'resource',
      header: 'Resource',
      render: (row) => (
        <div>
          <p className="text-xs font-medium text-ink">{row.resource_name}</p>
          <p className="text-[11px] uppercase text-ink-muted">{row.resource_type}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Outcome',
      align: 'right',
      render: (row) => <Badge variant={statusBadgeVariant(row.status)}>{row.status}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable governance trail of registrations, validations, and model promotions."
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Audit Event Trail ({data?.total ?? 0})</CardTitle>
            <CardDescription>Queried from /api/v1/dashboard/activity</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={data?.items ?? []}
              getRowKey={(row) => row.id}
              emptyState={
                <div className="p-6">
                  <EmptyState
                    icon={<ScrollText className="h-5 w-5" />}
                    title="No audit events recorded"
                    description="Account registrations and workspace actions are logged automatically."
                  />
                </div>
              }
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
