import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';
import { authApi } from '@/features/auth/authApi';
import { ApiError } from '@/lib/apiClient';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Enter a valid work email address'),
    workspace_name: z.string().min(2, 'Workspace name must be at least 2 characters'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string(),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const setActiveWorkspace = useUiStore((s) => s.setActiveWorkspace);
  const addToast = useUiStore((s) => s.addToast);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: '',
      email: '',
      workspace_name: 'Enterprise Analytics',
      password: '',
      confirm_password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const response = await authApi.register({
        full_name: values.full_name,
        email: values.email,
        workspace_name: values.workspace_name,
        password: values.password,
      });
      setSession(response.access_token, response.user);
      setActiveWorkspace(response.user.workspace_name);
      addToast({
        title: 'Workspace ready',
        description: `Signed in as ${response.user.full_name}.`,
        variant: 'success',
      });
      navigate('/', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError('Unable to reach the DataSphere backend API. Verify the server is running.');
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-surface shadow-card">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="8" />
              <ellipse cx="12" cy="12" rx="8" ry="3.2" transform="rotate(-24 12 12)" />
              <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">
            Create your DataSphere account
          </h1>
          <p className="mt-1 text-xs text-ink-muted">
            Provision your enterprise intelligence workspace in seconds.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface p-6 shadow-card">
          {serverError ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
            >
              {serverError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Full Name"
              type="text"
              placeholder="Aanya Sharma"
              autoComplete="name"
              error={errors.full_name?.message}
              {...register('full_name')}
            />

            <Input
              label="Work Email"
              type="email"
              placeholder="aanya@company.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Workspace Name"
              type="text"
              placeholder="Enterprise Analytics"
              error={errors.workspace_name?.message}
              {...register('workspace_name')}
            />

            <Input
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Input
              label="Confirm Password"
              type="password"
              placeholder="Re-enter your password"
              autoComplete="new-password"
              error={errors.confirm_password?.message}
              {...register('confirm_password')}
            />

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              <span>Create Account</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs">
            <span className="text-ink-muted">Already have an account?</span>
            <Link to="/login" className="font-medium text-primary hover:text-primary-hover">
              Sign in instead
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
