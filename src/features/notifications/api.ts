import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getStoredAuthUser } from '@/lib/auth-session'
import { apiRequest } from '@/services/api-client'

export type NotificationItem = {
  id: string
  type: string
  title: string
  body: string
  createdAt: string
  readAt: string | null
}
export type NotificationDetail = NotificationItem & {
  targetUrl: string | null
}
export type NotificationPage = {
  data: NotificationItem[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}
export type PushConfig = {
  enabled: boolean
  pushEnabled: boolean
  publicKey: string | null
}

export function notificationKeys() {
  const user = getStoredAuthUser()
  return [
    'notifications',
    user?.id ?? 'anonymous',
    user?.tenantId,
    user?.role,
  ] as const
}
export function useNotifications(page: number, unreadOnly: boolean) {
  return useQuery({
    queryKey: [...notificationKeys(), 'list', page, unreadOnly],
    queryFn: ({ signal }) =>
      apiRequest<NotificationPage>(
        `/notifications?page=${page}&limit=20&unreadOnly=${unreadOnly}`,
        { signal },
      ),
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  })
}
export function useUnreadCount() {
  return useQuery({
    queryKey: [...notificationKeys(), 'unread-count'],
    queryFn: ({ signal }) =>
      apiRequest<{ count: number }>('/notifications/unread-count', { signal }),
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  })
}
export function usePushConfig() {
  return useQuery({
    queryKey: [...notificationKeys(), 'push-config'],
    queryFn: ({ signal }) =>
      apiRequest<PushConfig>('/notifications/push/config', { signal }),
    refetchOnWindowFocus: true,
  })
}
export function useReadNotifications() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string | null) =>
      apiRequest<void>(
        id
          ? `/notifications/${encodeURIComponent(id)}/read`
          : '/notifications/read-all',
        { method: 'PATCH' },
      ),
    onSuccess: () => client.invalidateQueries({ queryKey: notificationKeys() }),
  })
}
export function getNotification(id: string) {
  return apiRequest<NotificationDetail>(
    `/notifications/${encodeURIComponent(id)}`,
  )
}
