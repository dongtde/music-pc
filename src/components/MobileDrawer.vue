<template>
  <Teleport to="body">
    <Transition name="mobile-drawer-backdrop" :duration="transitionDuration">
      <button
        v-if="open && dismissible"
        class="mobile-drawer-backdrop"
        type="button"
        tabindex="-1"
        :aria-label="`收起${label}`"
        @pointerdown.stop
        @click="emit('close')"
      />
    </Transition>
    <Transition
      name="mobile-drawer"
      :duration="transitionDuration"
      @after-enter="focusPanel"
      @after-leave="restoreFocus"
    >
      <section
        v-if="open"
        :id="panelId"
        ref="panel"
        class="mobile-drawer"
        :class="[panelClass, { 'mobile-drawer--dragging': dragging }]"
        :style="panelStyle"
        role="dialog"
        aria-modal="true"
        :aria-label="title ? undefined : label"
        :aria-labelledby="title ? `${panelId}-title` : undefined"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <div
          class="mobile-drawer__handle"
          aria-hidden="true"
          @pointerdown="startDrag"
          @pointermove="moveDrag"
          @pointerup="endDrag"
          @pointercancel="cancelDrag"
          @lostpointercapture="cancelDrag"
        ><span /></div>
        <header v-if="title || slots.header" class="mobile-drawer__header">
          <slot name="header" :title-id="`${panelId}-title`">
            <h2 :id="`${panelId}-title`">{{ title }}</h2>
          </slot>
        </header>
        <div class="mobile-drawer__body">
          <slot />
        </div>
      </section>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, useId, useSlots, watch } from 'vue'
import { useThemeStore } from '../stores/theme'

const props = defineProps({
  open: { type: Boolean, default: false },
  dismissible: { type: Boolean, default: true },
  title: { type: String, default: '' },
  label: { type: String, default: '抽屉' },
  panelId: { type: String, default: '' },
  panelClass: { type: [String, Array, Object], default: '' },
  panelStyle: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['close'])
const theme = useThemeStore()
const slots = useSlots()
const panelId = props.panelId || `mobile-drawer-${useId()}`
const panel = ref(null)
const dragging = ref(false)
let dragOffset = 0
let dragFrame = 0
let dragPointer = null
let returnFocus = null

const panelStyle = computed(() => ({ ...props.panelStyle }))
const transitionDuration = computed(() => theme.getTransitionDuration())

watch(() => props.open, open => {
  if (open) returnFocus = document.activeElement
}, { flush: 'sync' })

function focusPanel() {
  if (props.open) panel.value?.focus({ preventScroll: true })
}

function restoreFocus() {
  cancelDrag()
  if (props.open) return
  const target = returnFocus
  returnFocus = null
  if (target?.isConnected) target.focus({ preventScroll: true })
}

function startDrag(event) {
  if (!props.dismissible || !event.isPrimary || event.button > 0) return
  dragPointer = { id: event.pointerId, y: event.clientY, element: event.currentTarget }
  dragOffset = 0
  panel.value?.style.setProperty('--mobile-drawer-drag-offset', '0px')
  panel.value?.classList.add('mobile-drawer--dragging')
  dragging.value = true
  event.currentTarget.setPointerCapture(event.pointerId)
  event.preventDefault()
}

function moveDrag(event) {
  if (!dragPointer || event.pointerId !== dragPointer.id) return
  dragOffset = Math.max(0, event.clientY - dragPointer.y)
  if (dragFrame) return
  dragFrame = requestAnimationFrame(() => {
    dragFrame = 0
    if (!dragPointer) return
    panel.value?.style.setProperty('--mobile-drawer-drag-offset', `${dragOffset}px`)
  })
}

function flushDragOffset() {
  if (dragFrame) cancelAnimationFrame(dragFrame)
  dragFrame = 0
  if (dragPointer) {
    panel.value?.style.setProperty('--mobile-drawer-drag-offset', `${dragOffset}px`)
  }
}

function releaseDrag() {
  const previous = dragPointer
  dragPointer = null
  dragging.value = false
  panel.value?.classList.remove('mobile-drawer--dragging')
  if (previous?.element.hasPointerCapture?.(previous.id)) {
    previous.element.releasePointerCapture(previous.id)
  }
}

function resetDragOffset() {
  dragOffset = 0
  const currentPanel = panel.value
  if (!currentPanel) return
  nextTick(() => {
    if (panel.value === currentPanel && !dragPointer) {
      currentPanel.style.setProperty('--mobile-drawer-drag-offset', '0px')
    }
  })
}

function endDrag(event) {
  if (!dragPointer || event.pointerId !== dragPointer.id) return
  moveDrag(event)
  flushDragOffset()
  const shouldClose = dragOffset >= 72
  releaseDrag()
  if (shouldClose) emit('close')
  else resetDragOffset()
}

function cancelDrag(event) {
  if (!dragPointer || (event?.pointerId != null && event.pointerId !== dragPointer.id)) return
  flushDragOffset()
  releaseDrag()
  resetDragOffset()
}

function onKeydown(event) {
  if (event.key === 'Escape' && props.dismissible) {
    event.preventDefault()
    event.stopPropagation()
    emit('close')
    return
  }
  if (event.key !== 'Tab') return
  const focusable = [...panel.value.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.disabled && element.getClientRects().length)
  const first = focusable[0]
  const last = focusable.at(-1)
  if (!first || (event.shiftKey && (document.activeElement === first || document.activeElement === panel.value))) {
    event.preventDefault()
    ;(last ?? panel.value).focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

onBeforeUnmount(() => cancelDrag())
</script>

<style src="../styles/mobile-drawer.css"></style>
