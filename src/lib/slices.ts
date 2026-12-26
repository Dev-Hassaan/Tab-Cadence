import { OTHER_COLOR, siteColor } from './siteColor'

export interface SliceItem {
  key: string
  name: string
  seconds: number
  percent: number
  fill: string
}

/** The five longest sites and the rest together. `sites` must be longest first. */
export function toSlices(sites: { domain: string; seconds: number }[], total: number): SliceItem[] {
  const sorted = sites.filter((entry) => entry.seconds > 0)
  const slice = (key: string, name: string, seconds: number, fill: string) => ({
    key,
    name,
    seconds,
    percent: Math.round((seconds / Math.max(1, total)) * 100),
    fill,
  })
  const items = sorted
    .slice(0, 5)
    .map((entry, i) => slice(`site-${i}`, entry.domain, entry.seconds, siteColor(entry.domain)))
  const rest = sorted.slice(5).reduce((sum, entry) => sum + entry.seconds, 0)
  if (rest > 0) items.push(slice('other', 'Other', rest, OTHER_COLOR))
  return items
}
