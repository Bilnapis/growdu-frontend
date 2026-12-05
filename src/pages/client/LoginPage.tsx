import { type FormEvent, lazy, Suspense, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ArrowRight, ChevronLeft, Eye, EyeOff } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import * as yup from 'yup'

import growduLogo from '@/assets/logo-long.png'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card'
import type {
  CrewMember,
  DoodleKind,
} from '@/components/ui/doodle-crew-footer.types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/services/api-client'
import { login } from '@/services/auth.service'
import {
  clearAuthSession,
  getDefaultAuthenticatedPath,
  storeAuthSession,
} from '@/lib/auth-session'
import { getYupValidationMessage } from '@/lib/yup-validation'
import './LoginPage.css'

function LoginIllustrationFallback() {
  return <div className="login-doodle" aria-hidden="true" />
}

const DoodleCrewFooter = lazy(() =>
  import('@/components/ui/doodle-crew-footer').catch(() => ({
    default: LoginIllustrationFallback,
  })),
)

const loginCrew: CrewMember[] = [
  {
    kind: 'yeti',
    letter: 0,
    seat: 'front',
    offset: -0.2,
    name: 'Gimo',
    says: 'Siap tumbuh bersama?',
  },
  {
    kind: 'bird',
    letter: 1,
    seat: 'top',
    name: 'Pipit',
    says: 'Jadwal belajar sudah siap!',
  },
  {
    kind: 'mushroom',
    letter: 2,
    seat: 'front',
    name: 'Momo',
    says: 'Sedikit demi sedikit, jadi hebat.',
  },
  {
    kind: 'kid',
    letter: 3,
    seat: 'top',
    name: 'Raka',
    says: 'Hari ini mau belajar apa?',
  },
  {
    kind: 'ghost',
    letter: 4,
    seat: 'behind',
    name: 'Bubu',
    says: 'Semangat belajarnya!',
  },
  {
    kind: 'cat',
    letter: 5,
    seat: 'front',
    flip: true,
    name: 'Milo',
    says: 'Selamat datang di GrowDu!',
  },
]
const loginDoodles: DoodleKind[] = ['star', 'plane', 'sparkle', 'heart', 'bolt']
const emptyFooterItems: [] = []
const loginPalette = {
  background: 'var(--color-brand-50)',
  ink: 'var(--color-brand-900)',
  accent: 'var(--color-primary)',
}

type LoginRedirectState = {
  from?: {
    pathname?: unknown
    search?: unknown
    hash?: unknown
  }
}

type LoginPageProps = {
  adminOnly?: boolean
}

const loginSchema = yup.object({
  email: yup
    .string()
    .trim()
    .email('Email wajib valid.')
    .required('Email wajib diisi.'),
  password: yup.string().required('Kata sandi wajib diisi.'),
})

export function LoginPage({ adminOnly = false }: LoginPageProps) {
  const location = useLocation()
  const [mobileStep, setMobileStep] = useState<'intro' | 'form'>(() =>
    isPasswordChangedState(location.state) ? 'form' : 'intro',
  )
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const navigate = useNavigate()
  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      if (adminOnly && response.user.role !== 'owner') {
        clearAuthSession()
        setFormError('Akun ini tidak memiliki akses ke area Super Admin.')
        return
      }

      storeAuthSession({
        accessToken: response.accessToken,
        user: response.user,
      })
      void navigate(
        getRedirectPath(
          location.state,
          getReturnPath(
            location.search,
            adminOnly ? '/admin' : getDefaultAuthenticatedPath(response.user),
          ),
          adminOnly ? '/admin/login' : '/login',
        ),
        { replace: true },
      )
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        setFormError('Email atau kata sandi tidak sesuai.')
        return
      }

      setFormError(
        error instanceof Error
          ? error.message
          : 'Login gagal. Silakan coba lagi.',
      )
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loginMutation.isPending) return
    setFormError(null)

    const formData = new FormData(event.currentTarget)
    const emailValue = formData.get('email')
    const passwordValue = formData.get('password')
    try {
      const input = loginSchema.validateSync(
        {
          email: typeof emailValue === 'string' ? emailValue : '',
          password: typeof passwordValue === 'string' ? passwordValue : '',
        },
        { abortEarly: false },
      )

      loginMutation.mutate(input)
    } catch (error) {
      setFormError(
        getYupValidationMessage(error, 'Periksa kembali email dan kata sandi.'),
      )
    }
  }

  function changeMobileStep(step: 'intro' | 'form') {
    setMobileStep(step)
    requestAnimationFrame(() => {
      document
        .getElementById(step === 'form' ? 'login-title' : 'login-story-title')
        ?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
  }

  return (
    <main className="login-page" data-mobile-step={mobileStep}>
      <div className="login-brand">
        <img
          src={growduLogo}
          alt="GrowDu — Helping Education Grow"
          width={5000}
          height={5000}
        />
      </div>
      <section className="login-form-panel" aria-labelledby="login-title">
        <Button
          type="button"
          variant="ghost"
          className="login-mobile-back"
          aria-label="Kembali ke pengantar"
          disabled={loginMutation.isPending}
          onClick={() => changeMobileStep('intro')}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Button>
        <Card className="login-form-card">
          <CardHeader className="px-0 pb-8 pt-0">
            <h1
              id="login-title"
              tabIndex={-1}
              className="text-3xl font-semibold tracking-tight"
            >
              {adminOnly ? 'Masuk Super Admin' : 'Selamat datang'}
            </h1>
            <CardDescription className="pt-2 text-base leading-7">
              {adminOnly
                ? 'Gunakan akun owner untuk mengelola pengguna bimbel.'
                : 'Masuk dengan akun Anda untuk melanjutkan.'}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            {isPasswordChangedState(location.state) ? (
              <p
                role="status"
                className="mb-4 rounded-md border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-sm text-[var(--color-success)]"
              >
                Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi
                baru. Semua sesi sebelumnya telah diakhiri.
              </p>
            ) : null}
            <form onSubmit={handleSubmit} aria-busy={loginMutation.isPending}>
              <div className="flex flex-col gap-5">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="nama@email.com"
                    required
                    disabled={loginMutation.isPending}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="password">Kata sandi</Label>
                  <div className="flex rounded-md border border-input bg-[var(--color-surface)] focus-within:ring-2 focus-within:ring-ring">
                    <Input
                      id="password"
                      name="password"
                      type={isPasswordVisible ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Masukkan kata sandi"
                      className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                      required
                      disabled={loginMutation.isPending}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-11 w-11 shrink-0 text-muted-foreground hover:text-foreground"
                      aria-label={
                        isPasswordVisible
                          ? 'Sembunyikan kata sandi'
                          : 'Tampilkan kata sandi'
                      }
                      aria-pressed={isPasswordVisible}
                      disabled={loginMutation.isPending}
                      onClick={() =>
                        setIsPasswordVisible((visible) => !visible)
                      }
                    >
                      {isPasswordVisible ? (
                        <EyeOff className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Eye className="h-5 w-5" aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              {formError ? (
                <p
                  className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  role="alert"
                >
                  {formError}
                </p>
              ) : null}

              <Button
                className="login-submit mt-7 h-12 w-full gap-3"
                type="submit"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? 'Memproses...' : 'Masuk'}
                {loginMutation.isPending ? null : (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>

              <div className="mt-7 flex flex-col items-center gap-1 border-t pt-5 text-center">
                <p className="text-xs text-muted-foreground">
                  Belum punya akun atau kesulitan masuk?
                </p>
                <strong className="text-xs">Hubungi admin bimbel Anda.</strong>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>
      <aside className="login-story-panel" aria-labelledby="login-story-title">
        <div className="login-story-intro">
          <h2 id="login-story-title" tabIndex={-1}>
            Operasional rapi.
            <br />
            Belajar lebih fokus.
          </h2>
        </div>
        <Suspense fallback={<LoginIllustrationFallback />}>
          <DoodleCrewFooter
            wordmark="GROWDU"
            brand=""
            blurb=""
            tagline="Helping education grow."
            columns={emptyFooterItems}
            actions={emptyFooterItems}
            legal={emptyFooterItems}
            socials={emptyFooterItems}
            copyright=""
            backToTop={false}
            crew={loginCrew}
            doodles={loginDoodles}
            doodleCount={6}
            showMotionControl={false}
            palette={loginPalette}
            serifFamily="var(--font-sans)"
            height="auto"
            className="login-doodle"
          />
        </Suspense>
        <Button
          type="button"
          className="login-mobile-next login-submit"
          onClick={() => changeMobileStep('form')}
        >
          Lanjut
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Button>
        <p className="login-copyright">&copy; 2026 GrowDu.</p>
      </aside>
    </main>
  )
}

function getReturnPath(search: string, fallback: string) {
  const value = new URLSearchParams(search).get('returnTo')
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\'))
    return fallback
  const url = new URL(value, window.location.origin)
  if (
    url.origin !== window.location.origin ||
    ['/login', '/admin/login', '/'].includes(url.pathname)
  )
    return fallback
  return url.pathname + url.search + url.hash
}

function getRedirectPath(
  state: unknown,
  fallbackPath: string,
  loginPath: string,
) {
  if (!isLoginRedirectState(state)) {
    return fallbackPath
  }

  const pathname =
    typeof state.from?.pathname === 'string'
      ? state.from.pathname
      : fallbackPath
  const search = typeof state.from?.search === 'string' ? state.from.search : ''
  const hash = typeof state.from?.hash === 'string' ? state.from.hash : ''

  if (pathname === loginPath || pathname === '/') {
    return fallbackPath
  }

  return `${pathname}${search}${hash}`
}

function isLoginRedirectState(state: unknown): state is LoginRedirectState {
  return typeof state === 'object' && state !== null && 'from' in state
}

function isPasswordChangedState(state: unknown) {
  return (
    typeof state === 'object' &&
    state !== null &&
    'passwordChanged' in state &&
    state.passwordChanged === true
  )
}
