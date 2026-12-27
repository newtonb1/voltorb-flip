export function animateFlip(tileEl: HTMLElement, onDone: () => void): void {
  const inner = tileEl.querySelector<HTMLElement>('.tile-inner')!
  const handleEnd = (event: TransitionEvent) => {
    if (event.propertyName !== 'transform') return
    inner.removeEventListener('transitionend', handleEnd)
    onDone()
  }
  inner.addEventListener('transitionend', handleEnd)
}
