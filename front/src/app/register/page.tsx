'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { ROUTES } from '@/config/routes'
import { FormField, FormInput } from '@/components/form-primitives'
import {
  GlassButton,
  GlassCard,
  GlassSelect,
} from '@/components/liquid-glass'
import { getAuthErrorMessage } from '@/services/auth.service'
import { useAuth } from '@/hooks/use-auth'

import styles from '../auth-form.module.scss'

const schema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(8, 'Минимум 8 символов'),
  role: z.enum(['applicant', 'executor']),
})
type RegisterValues = z.infer<typeof schema>

export default function RegisterPage() {
  const auth = useAuth()
  const router = useRouter()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'applicant' },
  })
  const selectedRole = useWatch({ control, name: 'role' })

  const onSubmit = async (values: RegisterValues) => {
    setServerError('')
    try {
      await auth.register(values)
      router.replace(`${ROUTES.LOGIN.create()}?registered=1`)
    } catch (error) {
      setServerError(
        getAuthErrorMessage(error, 'Не удалось зарегистрироваться'),
      )
    }
  }

  return (
    <main className={styles.page}>
      <GlassCard className={`${styles.card} p-7 sm:p-10`}>
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight">
              Создать аккаунт
            </h1>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              Выберите роль и начните работать с заявками.
            </p>
          </div>
          <UserPlus className="text-primary size-9" strokeWidth={1.5} />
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
              autoComplete="new-password"
              {...register('password')}
            />
          </FormField>
          <GlassSelect
            label="Роль"
            value={selectedRole}
            onValueChange={(value) =>
              value &&
              setValue('role', value as RegisterValues['role'], {
                shouldValidate: true,
              })
            }
            options={[
              { value: 'applicant', label: 'Заявитель' },
              { value: 'executor', label: 'Исполнитель' },
            ]}
            className="w-full"
          />
          {serverError && <p className="form-error">{serverError}</p>}
          <GlassButton
            type="submit"
            material="tinted"
            className="bg-primary text-white"
            icon={<ArrowRight size={17} />}
            disabled={auth.busy}
          >
            Создать аккаунт
          </GlassButton>
        </form>
        <p className="mt-7 text-center text-sm text-neutral-500 dark:text-neutral-400">
          Уже зарегистрированы?{' '}
          <Link
            href={ROUTES.LOGIN.create()}
            className="text-primary font-semibold hover:underline"
          >
            Войти
          </Link>
        </p>
      </GlassCard>
    </main>
  )
}
