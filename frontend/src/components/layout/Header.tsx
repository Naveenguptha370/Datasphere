import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Layers,
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
} from 'lucide-react';
import { ALL_NAV_ITEMS, findNavItemByPath } from '@/config/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const WORKSPACE_OPTIONS = [
  'Enterprise Analytics',
  'Customer Intelligence',
  'ML Operations',
];

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentNav = findNavItemByPath(location.pathname);

  const { user, clearSession } = useAuthStore();
  const {
    setMobileMenuOpen,
    activeWorkspace,
    setActiveWorkspace,
    globalSearch,
    setGlobalSearch,
    addToast,
  } = useUiStore();

  const [helpOpen, setHelpOpen] = useState(false);

  const workspaceChoices = Array.from(
    new Set([user?.workspace_name || 'Enterprise Analytics', ...WORKSPACE_OPTIONS]),
  );

  const matchingRoutes = globalSearch.trim()
    ? ALL_NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(globalSearch.trim().toLowerCase()),
      ).slice(0, 5)
    : [];

  const handleLogout = () => {
    clearSession();
    addToast({ title: 'Signed out', description: 'Your session has been closed.', variant: 'default' });
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg border border-border p-2 text-ink-muted hover:bg-primary-soft hover:text-ink lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[11px] text-ink-muted">
              <span>DataSphere</span>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span>{currentNav.group}</span>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span className="truncate font-medium text-primary-hover">{currentNav.label}</span>
            </nav>
            <h2 className="truncate text-sm font-semibold text-ink">{currentNav.label}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Global search */}
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search modules or datasets..."
              aria-label="Global search"
              className="h-9 w-56 rounded-lg border border-border bg-background pl-9 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-primary focus:bg-surface focus:outline-none lg:w-64"
            />
            {matchingRoutes.length > 0 ? (
              <div className="absolute left-0 right-0 z-40 mt-1.5 rounded-lg border border-border bg-surface p-1.5 shadow-elevated">
                <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                  Jump to module
                </p>
                {matchingRoutes.map((route) => {
                  const Icon = route.icon;
                  return (
                    <button
                      key={route.path}
                      type="button"
                      onClick={() => {
                        navigate(route.path);
                        setGlobalSearch('');
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-ink hover:bg-primary-soft"
                    >
                      <Icon className="h-3.5 w-3.5 text-primary" />
                      <span>{route.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Workspace selector */}
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                aria-label="Select workspace"
                className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-ink transition-colors hover:border-secondary hover:bg-primary-soft sm:inline-flex"
              >
                <Layers className="h-3.5 w-3.5 text-primary" />
                <span className="max-w-[130px] truncate">{activeWorkspace}</span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
              </button>
            }
          >
            <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Workspaces
            </p>
            {workspaceChoices.map((ws) => (
              <DropdownItem
                key={ws}
                active={activeWorkspace === ws}
                icon={<Layers className="h-3.5 w-3.5 text-primary" />}
                onClick={() => {
                  setActiveWorkspace(ws);
                  addToast({
                    title: 'Workspace switched',
                    description: `Active context set to ${ws}.`,
                    variant: 'default',
                  });
                }}
              >
                {ws}
              </DropdownItem>
            ))}
          </Dropdown>

          {/* Notifications */}
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink-muted transition-colors hover:bg-primary-soft hover:text-ink"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
              </button>
            }
          >
            <div className="w-64 px-2 py-1.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">Notifications</span>
                <Badge variant="primary">Live Feed</Badge>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">
                Pipeline statuses and workspace events appear in Recent Activity on your Dashboard.
              </p>
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className="mt-2.5 text-xs font-medium text-primary hover:text-primary-hover"
              >
                View Notifications Center →
              </button>
            </div>
          </Dropdown>

          {/* Help */}
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help and documentation"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-ink-muted transition-colors hover:bg-primary-soft hover:text-ink"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* User profile dropdown */}
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                aria-label="User profile menu"
                className="flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink transition-colors hover:bg-primary-soft"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary-soft text-[11px] font-semibold text-primary-hover">
                  {(user?.full_name ?? 'DS')
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </span>
                <span className="hidden max-w-[110px] truncate lg:inline">
                  {user?.full_name ?? 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
              </button>
            }
          >
            <div className="border-b border-border px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-ink">{user?.full_name}</p>
              <p className="truncate text-[11px] text-ink-muted">{user?.email}</p>
            </div>
            <div className="mt-1 space-y-0.5">
              <DropdownItem
                icon={<UserIcon className="h-3.5 w-3.5" />}
                onClick={() => navigate('/settings')}
              >
                Profile & Workspace
              </DropdownItem>
              <DropdownItem
                icon={<Settings className="h-3.5 w-3.5" />}
                onClick={() => navigate('/settings')}
              >
                Platform Settings
              </DropdownItem>
              <DropdownItem
                danger
                icon={<LogOut className="h-3.5 w-3.5" />}
                onClick={handleLogout}
              >
                Sign out
              </DropdownItem>
            </div>
          </Dropdown>
        </div>
      </header>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="DataSphere Help & Sprint 1 Reference"
        description="Transform Data. Discover Intelligence."
        footer={
          <Button variant="primary" size="sm" onClick={() => setHelpOpen(false)}>
            Got it
          </Button>
        }
      >
        <div className="space-y-3 text-xs leading-relaxed text-ink-muted">
          <p>
            Welcome to <span className="font-semibold text-ink">DataSphere Sprint 1</span>. All
            metrics displayed on your Dashboard are queried directly from the FastAPI + SQLAlchemy
            backend.
          </p>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="font-semibold text-ink">Quick Links</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>API Health Check: <code className="font-mono text-ink">/api/v1/health</code></li>
              <li>Interactive OpenAPI Docs: <code className="font-mono text-ink">/api/docs</code></li>
              <li>Architecture Overview: <code className="font-mono text-ink">docs/architecture/overview.md</code></li>
            </ul>
          </div>
        </div>
      </Modal>
    </>
  );
}
