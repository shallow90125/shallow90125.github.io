import { computeCircle } from './computeCircle'
import { computeProgress } from './computeProgress'

export type Parts = Readonly<{
  behind: HTMLElement
  frame: HTMLElement
  icon: HTMLElement
  stage: HTMLElement
  track: HTMLElement
}>

export const startIris = (parts: Parts): void => {
  const { behind, frame, icon, stage, track } = parts
  const stillness = matchMedia('(prefers-reduced-motion: reduce)')

  const update = () => {
    const screen = stage.offsetHeight
    const scrolled = -track.getBoundingClientRect().top
    const settle = (progress: number) => (stillness.matches ? Math.round(progress) : progress)
    const shrunk = settle(computeProgress({ distance: screen * 2, hold: 0, scrolled }))
    const swapped = settle(
      computeProgress({ distance: screen * 2.7, hold: screen * 2.2, scrolled })
    )
    const { radius, scale } = computeCircle({
      iconSize: icon.offsetWidth,
      progress: shrunk,
      reach: Math.hypot(stage.offsetWidth, screen),
      side: frame.offsetWidth,
    })

    frame.style.transform = `scale(${scale})`
    frame.style.clipPath = `circle(${radius}px)`
    frame.style.visibility = swapped === 1 ? 'hidden' : 'visible'
    icon.style.opacity = `${swapped}`
    behind.style.opacity = `${swapped}`
    behind.style.visibility = swapped === 0 ? 'hidden' : 'visible'
  }

  addEventListener('scroll', update, { passive: true })
  stillness.addEventListener('change', update)
  new ResizeObserver(update).observe(stage)
  update()
}
