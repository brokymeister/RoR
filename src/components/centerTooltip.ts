export function centerTooltip(tooltip: HTMLElement) {
  const trigger = tooltip.parentElement!
  function position() {
    const { left, width } = trigger.getBoundingClientRect()
    const center = left + width / 2
    tooltip.style.setProperty('--space-left', center - 12 + 'px')
    tooltip.style.setProperty('--space-right', document.documentElement.clientWidth - center - 12 + 'px')
  }
  trigger.addEventListener('pointerenter', position)
  trigger.addEventListener('focusin', position)
  return {
    destroy() {
      trigger.removeEventListener('pointerenter', position)
      trigger.removeEventListener('focusin', position)
    },
  }
}
