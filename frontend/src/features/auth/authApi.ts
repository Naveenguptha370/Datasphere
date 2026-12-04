import { apiRequest } from '@/lib/apiClient';
import type {
  AuthTokenResponse,
  LoginPayload,
  RegisterPayload,
  User,
} from '@/types/api';

export const authApi = {
  login: (payload: LoginPayload) =>
    apiRequest<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  register: (payload: RegisterPayload) =>
    apiRequest<AuthTokenResponse>('/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    }),

  me: () => apiRequest<User>('/auth/me'),
};
