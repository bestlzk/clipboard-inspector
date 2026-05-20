import { useLayoutEffect, useRef, useState } from 'react'

export function FitTruncateMiddleText({
  value,
  className,
  title,
  minTailChars = 6,
  maxTailChars = 14,
}: {
  value: string
  className?: string
  title?: string
  minTailChars?: number
  maxTailChars?: number
}) {
  const ref = useRef<HTMLSpanElement | null>(null)
  const [display, setDisplay] = useState<string>(value)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const ellipsis = '…'
    const measureEl = document.createElement('span')
    measureEl.style.position = 'fixed'
    measureEl.style.left = '-99999px'
    measureEl.style.top = '-99999px'
    measureEl.style.whiteSpace = 'nowrap'
    measureEl.style.visibility = 'hidden'
    document.body.appendChild(measureEl)

    let raf = 0
    const compute = () => {
      const width = Math.floor(el.getBoundingClientRect().width) - 2
      if (width <= 0) return

      const style = window.getComputedStyle(el)
      measureEl.style.font = style.font
      measureEl.style.letterSpacing = style.letterSpacing
      measureEl.style.textTransform = style.textTransform

      measureEl.textContent = value
      const fullWidth = Math.ceil(measureEl.getBoundingClientRect().width)
      if (fullWidth <= width) {
        setDisplay((prev) => (prev === value ? prev : value))
        return
      }

      measureEl.textContent = ellipsis
      const ellW = Math.ceil(measureEl.getBoundingClientRect().width)
      if (width <= ellW) {
        setDisplay((prev) => (prev === ellipsis ? prev : ellipsis))
        return
      }

      let lo = 1
      let hi = value.length - 1
      let best = ellipsis
      while (lo <= hi) {
        const keepLen = Math.floor((lo + hi) / 2)
        const tailLen = Math.min(maxTailChars, Math.max(minTailChars, Math.floor(keepLen * 0.35)))
        const headLen = Math.max(0, keepLen - tailLen)
        const next = `${value.slice(0, headLen)}${ellipsis}${value.slice(value.length - tailLen)}`
        measureEl.textContent = next
        const w = Math.ceil(measureEl.getBoundingClientRect().width)
        if (w <= width) {
          best = next
          lo = keepLen + 1
        } else {
          hi = keepLen - 1
        }
      }

      setDisplay((prev) => (prev === best ? prev : best))
    }

    const schedule = () => {
      if (raf) window.cancelAnimationFrame(raf)
      raf = window.requestAnimationFrame(() => compute())
    }

    schedule()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => schedule())
    ro.observe(el)
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      ro.disconnect()
      measureEl.remove()
    }
  }, [maxTailChars, minTailChars, value])

  return (
    <span ref={ref} className={className} title={title}>
      {display}
    </span>
  )
}

