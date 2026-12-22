'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { ROUTES } from '@/config/routes'
import { FormField, FormInput } from '@/components/form-primitives'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { getAuthErrorMessage } from '@/services/auth.service'
import { useAuth } from '@/hooks/use-auth'

import styles from '../auth-form.module.scss'

const schema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
})
type LoginValues = z.infer<typeof schema>

export default function LoginPage() {
  const auth = useAuth()
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (auth.user) router.replace(ROUTES.TICKETS.create())
  }, [auth.user, router])

  const onSubmit = async (values: LoginValues) => {
    setServerError('')
    try {
      await auth.login(values.email, values.password)
      router.replace(ROUTES.TICKETS.create())
    } catch (error) {
      setServerError(getAuthErrorMessage(error, 'Не удалось войти'))
    }
  }

  return (
    <main className={styles.page}>
      <GlassCard className={`${styles.card} p-7 sm:p-10`}>
        <div className="mb-8 flex items-center justify-between">
          <div>

            <h1 className="mt-5 text-3xl font-semibold tracking-tight">
              С возвращением
            </h1>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              Войдите, чтобы продолжить работу с заявками.
            </p>
          </div>
          <ShieldCheck className="text-primary size-9" strokeWidth={1.5} />
        </div>
        <form className="flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
          <FormField label="Email" error={errors.email?.message}>
            <FormInput
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
            />
          </FormField>
          <FormField label="Пароль" error={errors.password?.message}>
            <FormInput
              type="password"
              placeholder="Не менее 8 символов"
              autoComplete="current-password"
              {...register('password')}
            />
          </FormField>
          {serverError && <p className="form-error">{serverError}</p>}
          <GlassButton
            type="submit"
            material="tinted"
            className="bg-primary text-white"
            icon={<ArrowRight size={17} />}
            disabled={auth.busy}
          >
            Войти
          </GlassButton>
        </form>
        <p className="mt-7 text-center text-sm text-neutral-500 dark:text-neutral-400">
          Нет аккаунта?{' '}
          <Link
            href={ROUTES.REGISTER.create()}
            className="text-primary font-semibold hover:underline"
          >
            Зарегистрироваться
          </Link>
        </p>
      </GlassCard>
    </main>
  )
}
