export const formatBytes = (bytes: number) => {
  if (!bytes) return '0 Б'
  const units = ['Б', 'КБ', 'МБ', 'ГБ']
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`
}

export const formatDate = (value: string, withTime = false) =>
  new Date(value).toLocaleString(
    'ru-RU',
    withTime ? undefined : { dateStyle: 'medium' },
  )
