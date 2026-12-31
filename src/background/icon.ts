/**
 * Draws the pause mark into the toolbar icon. As badge text it was two letters, which
 * looked blurry.
 */

/** Toolbar sizes for 100%, 150% and 200% screens, each with the icon file it is drawn from. */
const SIZES = [
  [16, 'icons/icon-16.png'],
  [24, 'icons/icon-48.png'],
  [32, 'icons/icon-32.png'],
] as const

async function loadImage(path: string): Promise<ImageBitmap> {
  const response = await fetch(chrome.runtime.getURL(path))
  return createImageBitmap(await response.blob())
}

async function drawPause(size: number, path: string, color: string): Promise<ImageData> {
  const context = new OffscreenCanvas(size, size).getContext('2d')!
  context.drawImage(await loadImage(path), 0, 0, size, size)
  // Every measure is in pixels of the 16px icon, rounded so the edges stay sharp.
  const unit = size / 16
  const side = Math.round(9 * unit)
  const bar = Math.round(2 * unit)
  const gap = Math.round(unit)
  const height = Math.round(5 * unit)
  const left = size - side + Math.round((side - 2 * bar - gap) / 2)
  const top = size - side + Math.round((side - height) / 2)

  context.fillStyle = color
  context.beginPath()
  context.roundRect(size - side, size - side, side, side, 2 * unit)
  context.fill()
  context.fillStyle = '#ffffff'
  context.fillRect(left, top, bar, height)
  context.fillRect(left + bar + gap, top, bar, height)

  return context.getImageData(0, 0, size, size)
}

/** Shows the icon with a pause mark in `pauseColor`, or the plain icon for `null`. */
export async function setToolbarIcon(pauseColor: string | null): Promise<void> {
  if (!pauseColor) {
    await chrome.action.setIcon({
      path: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' },
    })
    return
  }
  const images = await Promise.all(
    SIZES.map(async ([size, path]) => [size, await drawPause(size, path, pauseColor)] as const),
  )
  await chrome.action.setIcon({ imageData: Object.fromEntries(images) })
}
