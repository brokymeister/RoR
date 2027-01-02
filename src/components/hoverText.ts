export function hoverText(node: HTMLElement, text?: string) {
  const tip = document.createElement('span')
  tip.setAttribute('role', 'tooltip')
  tip.className = 'hover-text'
  tip.popover = 'manual'

  function hide() {
    window.removeEventListener('scroll', hide, true)
    window.removeEventListener('resize', hide)
    tip.remove()
  }

  function show() {
    if (!text) return
    tip.textContent = text
    if (!tip.isConnected) {
      document.body.append(tip)
      tip.showPopover()
      window.addEventListener('scroll', hide, true)
      window.addEventListener('resize', hide)
    }
    const rect = node.getBoundingClientRect()
    const left = rect.left + (rect.width - tip.offsetWidth) / 2
    tip.style.left = Math.max(8, Math.min(left, document.documentElement.clientWidth - tip.offsetWidth - 8)) + 'px'
    const above = rect.top - tip.offsetHeight - 6
    tip.style.top = (above >= 8 ? above : rect.bottom + 6) + 'px'
  }

  const controller = new AbortController()
  const { signal } = controller
  node.addEventListener('pointerenter', show, { signal })
  node.addEventListener('focus', () => {
    if (node.matches(':focus-visible')) show()
  }, { signal })
  for (const event of ['pointerleave', 'blur']) node.addEventListener(event, hide, { signal })
  return {
    update(value?: string) {
      text = value
      if (tip.isConnected) text ? show() : hide()
    },
    destroy() {
      controller.abort()
      hide()
    },
  }
}
