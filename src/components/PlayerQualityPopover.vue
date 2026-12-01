<template>
  <div class="control-popover-wrap quality-popover-wrap">
    <button
      class="icon-button quality-button"
      type="button"
      :aria-label="buttonLabel"
      :title="buttonLabel"
      :aria-expanded="open"
      :aria-controls="qualityId"
      :aria-haspopup="isMobile ? 'dialog' : undefined"
      :class="{ active: open }"
      @click="emit('toggle')"
    >
      <span
        class="quality-button__badge"
        :class="`quality-button__badge--${activeQuality.value}`"
      >
        {{ activeQuality.badgeLabel }}
      </span>
    </button>

    <MobileDrawer
      v-if="isMobile"
      :open="open"
      title="音质选择"
      label="音质选择"
      :panel-id="qualityId"
      :panel-class="['player-popover', 'quality-popover', 'quality-popover--drawer', { 'quality-popover--immersive': immersive }]"
      :panel-style="drawerStyle"
      @close="emit('close')"
    >
      <div class="quality-popover__options">
        <button
          v-for="option in options"
          :key="option.value"
          class="quality-option"
          type="button"
          :aria-pressed="option.value === activeValue"
          :class="{ active: option.value === activeValue }"
          :disabled="loading"
          @click="emit('select', option.value)"
        >
          <span class="quality-option__text">
            <strong>{{ option.label }}</strong>
            <small>{{ option.description }}</small>
          </span>
          <Check v-if="option.value === activeValue" class="quality-option__check" :size="21" aria-hidden="true" />
        </button>
      </div>
    </MobileDrawer>

    <Transition v-else name="quality-popover">
      <div v-if="open" :id="qualityId" class="player-popover quality-popover">
        <button
          v-for="option in options"
          :key="option.value"
          class="quality-option"
          type="button"
          :aria-pressed="option.value === activeValue"
          :class="{ active: option.value === activeValue }"
          :disabled="loading"
          @click="emit('select', option.value)"
        >
          <span class="quality-option__text">
            <strong>{{ option.label }}</strong>
            <small>{{ option.description }}</small>
          </span>
        </button>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, useId } from 'vue'
import { Check } from 'lucide-vue-next'
import { useResponsiveLayout } from '../composables/useResponsiveLayout'
import MobileDrawer from './MobileDrawer.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  buttonLabel: { type: String, required: true },
  activeQuality: { type: Object, required: true },
  activeValue: { type: String, required: true },
  options: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  immersive: { type: Boolean, default: false },
  coverStyle: { type: Object, default: () => ({}) },
  detailCoverStyle: { type: Object, default: null }
})
const emit = defineEmits(['toggle', 'close', 'select'])
const { isMobile2D: isMobile } = useResponsiveLayout()
const qualityId = useId()
const drawerStyle = computed(() => props.immersive ? props.coverStyle : props.detailCoverStyle || {})
</script>
