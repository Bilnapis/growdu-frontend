import { ApiError, apiRequest } from '@/services/api-client'

export type AccountProfileInput = {
  name: string
  phoneNumber: string
  email: string
}

export type AccountProfile = AccountProfileInput & {
  id: string
  userId: string
}

function profilePath(role: string) {
  if (role === 'owner') return '/owners/me'
  if (role === 'operator') return '/operators/me'
  throw new ApiError('Profil akun tidak tersedia.', 403)
}

export function getAccountProfile(role: string, signal?: AbortSignal) {
  return apiRequest<AccountProfile>(profilePath(role), { signal })
}

export function updateAccountProfile(role: string, input: AccountProfileInput) {
  return apiRequest<AccountProfile>(profilePath(role), {
    method: 'PATCH',
    body: input,
  })
}
