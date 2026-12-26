const SITE_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-7)',
  'var(--chart-8)',
  'var(--chart-9)',
  'var(--chart-10)',
]

export const OTHER_COLOR = 'var(--chart-6)'

/** A site keeps one color everywhere, because it comes from the name and not the rank. */
export function siteColor(domain: string): string {
  let hash = 0
  for (const char of domain) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return SITE_COLORS[hash % SITE_COLORS.length]
}
