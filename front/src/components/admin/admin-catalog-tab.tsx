'use client'

import { Edit3, FolderKanban, Hash, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import Skeleton from 'react-loading-skeleton'

import {
  FormField,
  FormInput,
  TextAreaField,
} from '@/components/form-primitives'
import {
  GlassButton,
  GlassCard,
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass'
import { useCategoryMutations, useTagMutations } from '@/hooks/use-admin'
import { useCategories, useTags } from '@/hooks/use-catalog'
import type { Category, Tag } from '@/lib/types'
import { getApiErrorMessage } from '@/utils/api-error'

const TAG_PATTERN = /^[a-z][a-z0-9]*$/

export function AdminCatalogTab() {
  const categoriesQuery = useCategories()
  const tagsQuery = useTags()
  const categoryMutations = useCategoryMutations()
  const tagMutations = useTagMutations()

  const [notice, setNotice] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [categoryDialog, setCategoryDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; item: Category } | null
  >(null)
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null,
  )

  const [tagDialog, setTagDialog] = useState<
    { mode: 'create' } | { mode: 'edit'; item: Tag } | null
  >(null)
  const [deletingTag, setDeletingTag] = useState<Tag | null>(null)

  const handleDeleteCategory = async (category: Category) => {
    setNotice(null)
    try {
      await categoryMutations.remove.mutateAsync(category.id)
      setNotice({
        type: 'success',
        text: `Категория «${category.name}» удалена`,
      })
      setDeletingCategory(null)
    } catch (error) {
      setNotice({
        type: 'error',
        text: getApiErrorMessage(
          error,
          'Не удалось удалить категорию (возможно, к ней привязаны заявки)',
        ),
      })
      setDeletingCategory(null)
    }
  }

  const handleDeleteTag = async (tag: Tag) => {
    setNotice(null)
    try {
      await tagMutations.remove.mutateAsync(tag.id)
      setNotice({ type: 'success', text: `Тег #${tag.name} удалён` })
      setDeletingTag(null)
    } catch (error) {
      setNotice({
        type: 'error',
        text: getApiErrorMessage(error, 'Не удалось удалить тег'),
      })
      setDeletingTag(null)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          className={
            notice.type === 'error'
              ? 'form-error-block py-3'
              : 'rounded-2xl bg-emerald-500/12 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300'
          }
        >
          {notice.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary grid size-10 place-items-center rounded-2xl">
                <FolderKanban size={19} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  Категории
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Всего: {categoriesQuery.data?.length ?? 0}
                </p>
              </div>
            </div>

            <GlassButton
              size="sm"
              material="tinted"
              className="bg-primary text-white"
              icon={<Plus size={15} />}
              iconPosition="start"
              onClick={() => setCategoryDialog({ mode: 'create' })}
            >
              Добавить
            </GlassButton>
          </div>

          {categoriesQuery.isLoading ? (
            <Skeleton
              count={4}
              height={54}
              borderRadius={14}
              baseColor="rgba(120, 130, 160, .14)"
            />
          ) : categoriesQuery.isError ? (
            <div className="form-error">
              {getApiErrorMessage(
                categoriesQuery.error,
                'Не удалось загрузить категории',
              )}
            </div>
          ) : !categoriesQuery.data?.length ? (
            <div className="rounded-2xl border border-dashed border-black/10 p-6 text-center text-sm text-neutral-500 dark:border-white/10">
              Категорий пока нет
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {categoriesQuery.data.map((category) => (
                <div
                  key={category.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-black/6 bg-white/40 px-4 py-3.5 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {category.name}
                      </span>
                      <span className="text-[11px] font-medium text-neutral-400 tabular-nums">
                        #{category.id}
                      </span>
                    </div>
                    {category.description && (
                      <p className="mt-1 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
                        {category.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title="Редактировать категорию"
                      className="icon-button"
                      onClick={() =>
                        setCategoryDialog({ mode: 'edit', item: category })
                      }
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      title="Удалить категорию"
                      className="icon-button hover:text-rose-500"
                      onClick={() => setDeletingCategory(category)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="flex flex-col gap-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
                <Hash size={19} />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  Теги
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Всего: {tagsQuery.data?.length ?? 0}
                </p>
              </div>
            </div>

            <GlassButton
              size="sm"
              material="tinted"
              className="bg-primary text-white"
              icon={<Plus size={15} />}
              iconPosition="start"
              onClick={() => setTagDialog({ mode: 'create' })}
            >
              Добавить
            </GlassButton>
          </div>

          {tagsQuery.isLoading ? (
            <Skeleton
              count={4}
              height={46}
              borderRadius={14}
              baseColor="rgba(120, 130, 160, .14)"
            />
          ) : tagsQuery.isError ? (
            <div className="form-error">
              {getApiErrorMessage(tagsQuery.error, 'Не удалось загрузить теги')}
            </div>
          ) : !tagsQuery.data?.length ? (
            <div className="rounded-2xl border border-dashed border-black/10 p-6 text-center text-sm text-neutral-500 dark:border-white/10">
              Тегов пока нет
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {tagsQuery.data.map((tag) => (
                <div
                  key={tag.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-black/6 bg-white/40 px-4 py-3 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="bg-primary/10 text-primary truncate rounded-full px-3 py-1 text-xs font-semibold">
                      #{tag.name}
                    </span>
                    <span className="text-[11px] font-medium text-neutral-400 tabular-nums">
                      ID #{tag.id}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title="Редактировать тег"
                      className="icon-button"
                      onClick={() => setTagDialog({ mode: 'edit', item: tag })}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      title="Удалить тег"
                      className="icon-button hover:text-rose-500"
                      onClick={() => setDeletingTag(tag)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {categoryDialog && (
        <CategoryFormDialog
          mode={categoryDialog.mode}
          initial={
            categoryDialog.mode === 'edit' ? categoryDialog.item : undefined
          }
          pending={
            categoryMutations.create.isPending ||
            categoryMutations.update.isPending
          }
          onClose={() => setCategoryDialog(null)}
          onSubmit={async (values) => {
            if (categoryDialog.mode === 'create') {
              await categoryMutations.create.mutateAsync(values)
              setNotice({
                type: 'success',
                text: `Категория «${values.name}» создана`,
              })
            } else {
              await categoryMutations.update.mutateAsync({
                id: categoryDialog.item.id,
                ...values,
              })
              setNotice({
                type: 'success',
                text: `Категория «${values.name}» обновлена`,
              })
            }
            setCategoryDialog(null)
          }}
        />
      )}

      {tagDialog && (
        <TagFormDialog
          mode={tagDialog.mode}
          initial={tagDialog.mode === 'edit' ? tagDialog.item : undefined}
          pending={
            tagMutations.create.isPending || tagMutations.update.isPending
          }
          onClose={() => setTagDialog(null)}
          onSubmit={async (name) => {
            if (tagDialog.mode === 'create') {
              await tagMutations.create.mutateAsync(name)
              setNotice({ type: 'success', text: `Тег #${name} создан` })
            } else {
              await tagMutations.update.mutateAsync({
                id: tagDialog.item.id,
                name,
              })
              setNotice({ type: 'success', text: `Тег #${name} обновлён` })
            }
            setTagDialog(null)
          }}
        />
      )}

      <GlassDialog
        alert
        open={deletingCategory !== null}
        onOpenChange={(open) => !open && setDeletingCategory(null)}
      >
        <GlassDialogContent>
          <GlassDialogTitle>Удалить категорию?</GlassDialogTitle>
          <GlassDialogDescription>
            Категория «{deletingCategory?.name}» будет удалена. Если с ней
            связаны заявки, сервер отклонит удаление.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>Отмена</GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              action={() =>
                deletingCategory
                  ? handleDeleteCategory(deletingCategory)
                  : undefined
              }
            >
              Удалить
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <GlassDialog
        alert
        open={deletingTag !== null}
        onOpenChange={(open) => !open && setDeletingTag(null)}
      >
        <GlassDialogContent>
          <GlassDialogTitle>Удалить тег?</GlassDialogTitle>
          <GlassDialogDescription>
            Тег #{deletingTag?.name} будет удалён из справочника.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>Отмена</GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              action={() =>
                deletingTag ? handleDeleteTag(deletingTag) : undefined
              }
            >
              Удалить
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}

function CategoryFormDialog({
  mode,
  initial,
  pending,
  onClose,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  initial?: Category
  pending: boolean
  onClose: () => void
  onSubmit: (values: {
    name: string
    description: string | null
  }) => Promise<void>
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [error, setError] = useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Укажите название категории')
      return
    }
    if (trimmedName.length > 100) {
      setError('Название должно быть не длиннее 100 символов')
      return
    }

    try {
      await onSubmit({
        name: trimmedName,
        description: description.trim() || null,
      })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить категорию'))
    }
  }

  return (
    <GlassDialog open onOpenChange={(open) => !open && onClose()}>
      <GlassDialogContent>
        <GlassDialogTitle>
          {mode === 'create' ? 'Новая категория' : 'Редактировать категорию'}
        </GlassDialogTitle>
        <GlassDialogDescription>
          Категории используются для группировки и фильтрации заявок.
        </GlassDialogDescription>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <FormField label="Название">
            <FormInput
              value={name}
              onValueChange={setName}
              maxLength={100}
              placeholder="Например, Оборудование"
              clearLabel="Очистить название"
              required
            />
          </FormField>

          <TextAreaField
            label="Описание (необязательно)"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Краткое описание категории..."
          />

          <GlassDialogFooter>
            <GlassDialogClose>Отмена</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid" disabled={pending}>
              {pending ? 'Сохранение...' : 'Сохранить'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}

function TagFormDialog({
  mode,
  initial,
  pending,
  onClose,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  initial?: Tag
  pending: boolean
  onClose: () => void
  onSubmit: (name: string) => Promise<void>
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [error, setError] = useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const trimmed = name.trim()
    if (!trimmed) {
      setError('Укажите название тега')
      return
    }
    if (trimmed.length > 50 || !TAG_PATTERN.test(trimmed)) {
      setError(
        'Тег должен начинаться со строчной латинской буквы и содержать только строчные буквы и цифры',
      )
      return
    }

    try {
      await onSubmit(trimmed)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Не удалось сохранить тег'))
    }
  }

  return (
    <GlassDialog open onOpenChange={(open) => !open && onClose()}>
      <GlassDialogContent>
        <GlassDialogTitle>
          {mode === 'create' ? 'Новый тег' : 'Редактировать тег'}
        </GlassDialogTitle>
        <GlassDialogDescription>
          Только строчные латинские буквы и цифры, начинается с буквы (например,
          urgent или bug2).
        </GlassDialogDescription>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {error && <div className="form-error">{error}</div>}

          <FormField label="Название тега">
            <FormInput
              value={name}
              onValueChange={setName}
              maxLength={50}
              start="#"
              placeholder="network"
              clearLabel="Очистить тег"
              required
            />
          </FormField>

          <GlassDialogFooter>
            <GlassDialogClose>Отмена</GlassDialogClose>
            <GlassDialogClose type="submit" variant="solid" disabled={pending}>
              {pending ? 'Сохранение...' : 'Сохранить'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </form>
      </GlassDialogContent>
    </GlassDialog>
  )
}
