const MS_PER_MINUTE = 60_000
const MINUTES_PER_HOUR = 60

export const formatFreshness = (fetchedAt: string | null, now: Date): string | null => {
  if (fetchedAt === null) return null
  const minutes = Math.floor((now.getTime() - new Date(fetchedAt).getTime()) / MS_PER_MINUTE)
  if (minutes < 1) return 'Precios recién actualizados'
  if (minutes < MINUTES_PER_HOUR) return `Precios de hace ${minutes} min`
  return `Precios de hace ${Math.floor(minutes / MINUTES_PER_HOUR)} h`
}
