'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, FileText, Paperclip, Send, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { ROUTES } from '@/config/routes'
import { useCategories, useTags } from '@/hooks/use-catalog'
import { useCreateTicketMutation } from '@/hooks/use-tickets'
import ProtectedLayout from '@/layouts/protected-layout'
import {
  FormField,
  FormInput,
  TextAreaField,
} from '@/components/form-primitives'
import { GlassButton, GlassCard, GlassSelect } from '@/components/liquid-glass'
import { getApiErrorMessage } from '@/utils/api-error'

const schema = z.object({
  name: z.string().min(1, 'Укажите тему'),
  text: z.string().min(1, 'Добавьте описание'),
  category_id: z.string().min(1, 'Выберите категорию'),
  priority: z.string(),
})
type NewTicketValues = z.infer<typeof schema>

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

export default function NewTicketPage() {
  const router = useRouter()
  const categories = useCategories()
  const tags = useTags()
  const createTicket = useCreateTicketMutation()
  const [selectedTags, setSelectedTags] = useState<number[]>([])
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<NewTicketValues>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 'medium' },
  })
  const selectedCategory = useWatch({ control, name: 'category_id' })
  const selectedPriority = useWatch({ control, name: 'priority' })

  const onSubmit = async (values: NewTicketValues) => {
    setServerError('')

    const oversizedFile = selectedFiles.find(
      (file) => file.size > MAX_ATTACHMENT_SIZE,
    )

    if (oversizedFile) {
      setServerError(`Файл «${oversizedFile.name}» больше 10 МБ`)
      return
    }

    const form = new FormData()
    form.set('name', values.name)
    form.set('text', values.text)
    form.set('category_id', values.category_id)
    form.set('priority', values.priority || 'medium')
    if (selectedTags.length) form.set('tag_ids', selectedTags.join(','))
    selectedFiles.forEach((file) =>
      form.append('attachments', file),
    )

    try {
      const ticket = await createTicket.mutateAsync(form)
      router.push(ROUTES.TICKET.create(ticket.id))
    } catch (error) {
      setServerError(getApiErrorMessage(error, 'Не удалось создать заявку'))
    }
  }

  return (
    <ProtectedLayout>
      <section className="mx-auto max-w-3xl">
        <Link
          href={ROUTES.TICKETS.create()}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-neutral-500 hover:text-neutral-950 dark:hover:text-white"
        >
          <ArrowLeft size={16} /> К заявкам
        </Link>
        <h1 className="page-title">Новая заявка</h1>
        <p className="page-subtitle">
          Опишите проблему — команда увидит её сразу после отправки.
        </p>
        <GlassCard className="mt-8 p-6 sm:p-8">
          <form
            className="flex flex-col gap-6"
            onSubmit={handleSubmit(onSubmit)}
          >
            <FormField label="Тема" error={errors.name?.message}>
              <FormInput
                placeholder="Например, не открывается VPN"
                {...register('name')}
              />
            </FormField>
            <TextAreaField
              label="Описание"
              placeholder="Что произошло и какой результат вы ожидали?"
              {...register('text')}
              error={errors.text?.message}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <GlassSelect
                label="Категория"
                value={selectedCategory}
                onValueChange={(value) =>
                  setValue('category_id', value ?? '', { shouldValidate: true })
                }
                placeholder="Выберите категорию"
                options={(categories.data ?? []).map((item) => ({
                  value: String(item.id),
                  label: item.name,
                }))}
                className="w-full"
              />
              <GlassSelect
                label="Приоритет"
                value={selectedPriority}
                onValueChange={(value) =>
                  setValue('priority', value ?? 'medium')
                }
                options={[
                  { value: 'low', label: 'Низкий' },
                  { value: 'medium', label: 'Средний' },
                  { value: 'high', label: 'Высокий' },
                  { value: 'critical', label: 'Критический' },
                ]}
                className="w-full"
              />
            </div>
            <div>
              <div className="mb-2 text-sm font-semibold">Теги</div>
              <div className="flex flex-wrap gap-2">
                {(tags.data ?? []).map((tag) => (
                  <button
                    type="button"
                    key={tag.id}
                    onClick={() =>
                      setSelectedTags((current) =>
                        current.includes(tag.id)
                          ? current.filter((id) => id !== tag.id)
                          : [...current, tag.id],
                      )
                    }
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${selectedTags.includes(tag.id) ? 'bg-primary text-white' : 'bg-black/6 text-neutral-600 hover:bg-black/10 dark:bg-white/10 dark:text-neutral-300 dark:hover:bg-white/15'}`}
                  >
                    #{tag.name}
                  </button>
                ))}
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-black/15 bg-white/30 px-4 py-4 text-sm font-semibold dark:border-white/15 dark:bg-white/5">
              <Paperclip size={17} className="text-primary" />
              <span className="flex-1">Приложить файлы</span>
              <input
                className="sr-only"
                type="file"
                name="attachments"
                multiple
                onChange={(event) => {
                  setSelectedFiles(Array.from(event.target.files ?? []))
                  event.target.value = ''
                }}
              />
              <span className="text-xs font-medium text-neutral-500">
                до 10 МБ
              </span>
            </label>
            {selectedFiles.length > 0 && (
              <div className="flex flex-col gap-2">
                {selectedFiles.map((file) => (
                  <div
                    key={`${file.name}-${file.lastModified}`}
                    className="flex items-center gap-3 rounded-2xl bg-black/4 px-4 py-3 text-sm dark:bg-white/6"
                  >
                    <FileText size={17} className="shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {file.name}
                    </span>
                    <span className="shrink-0 text-xs text-neutral-500">
                      {(file.size / 1024 / 1024).toFixed(2)} МБ
                    </span>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={`Удалить ${file.name}`}
                      onClick={() =>
                        setSelectedFiles((current) =>
                          current.filter((currentFile) => currentFile !== file),
                        )
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {serverError && <p className="form-error">{serverError}</p>}
            <div className="flex justify-end">
              <GlassButton
                type="submit"
                material="tinted"
                className="bg-primary text-white"
                icon={<Send size={17} />}
                disabled={createTicket.isPending}
              >
                Отправить заявку
              </GlassButton>
            </div>
          </form>
        </GlassCard>
      </section>
    </ProtectedLayout>
  )
}
