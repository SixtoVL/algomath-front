import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'

export interface SessionUser {
  id: number
  email: string
  name: string
  avatar: string | null
  role: string
  must_change_password: boolean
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
  avatar?: string
}): Promise<{ user: SessionUser }> {
  return api.patch('/api/users/me', input)
}

export function changePassword(newPassword: string): Promise<{ ok: boolean }> {
  return api.post('/api/auth/change-password', { newPassword })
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
