import { Tooltip } from '@base-ui/react/tooltip'
import type { ReactElement, ReactNode } from 'react'
import { TIP_CLASS } from '../../lib/tipClass'

// Every trigger shares one tooltip, so hundreds of heatmap squares stay cheap.
const handle = Tooltip.createHandle<ReactNode>()

/** Gives `children`, a single element, a tooltip. Needs one `TipLayer` on the page. */
export function Tip({ content, children }: { content: ReactNode; children: ReactElement }) {
  return (
    <Tooltip.Trigger handle={handle} payload={content} delay={80} render={children} />
  )
}

export function TipLayer() {
  return (
    <Tooltip.Root handle={handle}>
      {({ payload }) => (
        <Tooltip.Portal>
          <Tooltip.Positioner sideOffset={8} collisionPadding={8} className="z-[60]">
            <Tooltip.Popup
              className={`${TIP_CLASS} max-w-[260px] origin-[var(--transform-origin)] whitespace-pre-line tabular-nums transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none`}
            >
              {payload as ReactNode}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      )}
    </Tooltip.Root>
  )
}
