/**
 * Draws small marks into the toolbar icon. Chrome's own badge has a fixed size that hides
 * most of the icon, so the time and the pause mark are drawn here instead.
 */

export type IconMark = { pause: true; color: string } | { text: string; color: string }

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

/** A rounded box in the bottom right corner, on whole pixels so its edges stay sharp. */
function box(
  context: OffscreenCanvasRenderingContext2D,
  size: number,
  width: number,
  height: number,
  color: string,
): void {
  context.fillStyle = color
  context.beginPath()
  context.roundRect(size - width, size - height, width, height, (2 * size) / 16)
  context.fill()
}

async function draw(size: number, path: string, mark: IconMark): Promise<ImageData> {
  const context = new OffscreenCanvas(size, size).getContext('2d')!
  context.drawImage(await loadImage(path), 0, 0, size, size)
  // Every measure below is in pixels of the 16px icon.
  const unit = size / 16

  if ('pause' in mark) {
    const side = Math.round(9 * unit)
    const bar = Math.round(2 * unit)
    const gap = Math.round(unit)
    const height = Math.round(5 * unit)
    const left = size - side + Math.round((side - 2 * bar - gap) / 2)
    const top = size - side + Math.round((side - height) / 2)
    box(context, size, side, side, mark.color)
    context.fillStyle = '#ffffff'
    context.fillRect(left, top, bar, height)
    context.fillRect(left + bar + gap, top, bar, height)
  } else {
    context.font = `600 ${7 * unit}px "Segoe UI", system-ui, sans-serif`
    const width = Math.min(size, Math.ceil(context.measureText(mark.text).width + 2 * unit))
    const height = Math.round(8 * unit)
    box(context, size, width, height, mark.color)
    context.fillStyle = '#ffffff'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(mark.text, size - width / 2, size - height / 2 + unit / 4, width)
  }

  return context.getImageData(0, 0, size, size)
}

/** Shows the icon with `mark` on it, or the plain icon for `null`. */
export async function setToolbarIcon(mark: IconMark | null): Promise<void> {
  if (!mark) {
    await chrome.action.setIcon({
      path: { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png' },
    })
    return
  }
  const images = await Promise.all(
    SIZES.map(async ([size, path]) => [size, await draw(size, path, mark)] as const),
  )
  await chrome.action.setIcon({ imageData: Object.fromEntries(images) })
}
