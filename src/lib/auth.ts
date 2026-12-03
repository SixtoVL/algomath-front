import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, apiRequest } from './api'

export interface SessionUser {
  id: number
  email: string
  name: string
  avatar: string | null
  role: string
  must_change_password: boolean
  plan: 'MONTHLY' | 'SEMESTRAL' | 'ANNUAL' | null
  notebooks_enabled: boolean
  status: 'ACTIVE' | 'DISABLED'
  created_at: string
}

export function login(input: { email: string; password: string }): Promise<{
  user: SessionUser
}> {
  return api.post('/api/auth/login', input)
}

export function getSession(): Promise<{ user: SessionUser }> {
  return api.get('/api/auth/me')
}

export function logout(): Promise<{ ok: boolean }> {
  return api.post('/api/auth/logout')
}

export function updateProfile(input: {
  name?: string
  avatar?: string | null
}): Promise<{ user: SessionUser }> {
  return api.patch('/api/users/me', input)
}

export function uploadAvatar(
  file: Blob,
  filename = 'avatar.jpg',
): Promise<{ user: SessionUser; url: string }> {
  const form = new FormData()
  form.append('file', file, filename)
  return apiRequest('/api/users/me/avatar', { method: 'POST', body: form })
}

export function changePassword(
  newPassword: string,
  currentPassword?: string,
): Promise<{ ok: boolean }> {
  return api.post('/api/auth/change-password', { newPassword, currentPassword })
}

export function useSession() {
  return useQuery({
    queryKey: ['session'],
    queryFn: getSession,
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return async () => {
    await logout()
    await queryClient.invalidateQueries({ queryKey: ['session'] })
  }
}
