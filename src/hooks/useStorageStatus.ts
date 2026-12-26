import { useEffect, useState } from 'react'

export interface StorageStatus {
  bytesUsed: number
  quota: number
  saveError: string | null
}

const DEFAULT_QUOTA = 10_485_760

/** How full local storage is, and whether the last save failed. */
export function useStorageStatus(previewData: unknown): StorageStatus {
  const isExtension = typeof chrome !== 'undefined' && Boolean(chrome.storage?.local)
  const [status, setStatus] = useState<StorageStatus>({
    bytesUsed: 0,
    quota: DEFAULT_QUOTA,
    saveError: null,
  })

  useEffect(() => {
    if (!isExtension) return
    let cancelled = false

    const refresh = async () => {
      const [bytesUsed, session] = await Promise.all([
        chrome.storage.local.getBytesInUse(null),
        chrome.storage.session.get('saveError'),
      ])
      const saveError = (session.saveError as { message?: string } | undefined)?.message ?? null
      if (!cancelled) {
        setStatus({
          bytesUsed,
          quota: chrome.storage.local.QUOTA_BYTES ?? DEFAULT_QUOTA,
          saveError,
        })
      }
    }

    void refresh()
    const handleChange = () => void refresh()
    chrome.storage.onChanged.addListener(handleChange)
    return () => {
      cancelled = true
      chrome.storage.onChanged.removeListener(handleChange)
    }
  }, [isExtension])

  // The browser preview has no extension storage, so estimate from the sample data.
  return isExtension ? status : { ...status, bytesUsed: JSON.stringify(previewData).length }
}
