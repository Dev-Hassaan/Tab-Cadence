import { siteColor } from '../lib/siteColor'

const isExtension = () => typeof chrome !== 'undefined' && Boolean(chrome.runtime?.id)

/**
 * The site's icon from Chrome's own local cache (the `favicon` permission), so nothing
 * is requested from the network. Outside the extension it shows the first letter.
 */
export function SiteIcon({ domain, size }: { domain: string; size: number }) {
  if (!isExtension()) {
    return (
      <span
        className="flex shrink-0 items-center justify-center rounded-full font-semibold text-[var(--surface)] uppercase"
        style={{
          width: size,
          height: size,
          fontSize: size * 0.55,
          backgroundColor: siteColor(domain),
        }}
        aria-hidden="true"
      >
        {domain[0]}
      </span>
    )
  }

  const page = encodeURIComponent(`https://${domain}`)
  return (
    <img
      src={chrome.runtime.getURL(`/_favicon/?pageUrl=${page}&size=64`)}
      width={size}
      height={size}
      alt=""
      className="shrink-0 rounded-[4px]"
    />
  )
}
