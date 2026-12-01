<template>
  <p v-if="text" ref="descriptionRoot" v-bind="$attrs" class="detail-description">
    <button
      class="detail-description__trigger"
      type="button"
      :aria-label="`查看完整${title}`"
      aria-haspopup="dialog"
      :aria-controls="drawerId"
      :aria-expanded="visible"
      @click="openDescription"
    >{{ text }}</button>
  </p>

  <MobileDrawer
    v-if="isMobile"
    :open="visible"
    :title="title"
    :label="title"
    :panel-id="drawerId"
    :panel-class="{ 'detail-description-drawer': true, 'detail-description-drawer--cover': Boolean(coverTint) }"
    :panel-style="drawerStyle"
    @close="visible = false"
  >
    <div class="detail-description-drawer__body">
      <div class="detail-description-drawer__scroll" tabindex="0" role="document" :aria-label="title">
        <p class="detail-description-drawer__text">{{ text }}</p>
      </div>
    </div>
  </MobileDrawer>

  <NDrawer
    v-else
    :id="drawerId"
    v-model:show="visible"
    class="detail-description-drawer"
    :class="{ 'detail-description-drawer--cover': Boolean(coverTint) }"
    :style="drawerStyle"
    :aria-label="title"
    placement="bottom"
    height="min(72dvh, 640px)"
    :z-index="90"
    :mask-closable="true"
    :close-on-esc="true"
    :trap-focus="true"
    :block-scroll="true"
    to="body"
  >
    <div class="detail-description-drawer__body">
      <div class="detail-description-drawer__scroll" tabindex="0" role="document" :aria-label="title">
        <p class="detail-description-drawer__text">{{ text }}</p>
      </div>
    </div>
  </NDrawer>
</template>

<script setup>
import { computed, onDeactivated, ref, useId, watch } from 'vue'
import { useRouter } from 'vue-router'
import { NDrawer } from 'naive-ui'
import { useResponsiveLayout } from '../composables/useResponsiveLayout'
import MobileDrawer from './MobileDrawer.vue'
import '../styles/detail-description.css'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  text: { type: String, default: '' },
  title: { type: String, default: '简介' },
  subtitle: { type: String, default: '' }
})

const router = useRouter()
const { isMobile2D: isMobile } = useResponsiveLayout()
const descriptionRoot = ref(null)
const visible = ref(false)
const coverTint = ref('')
const drawerId = `detail-description-${useId()}`
const drawerStyle = computed(() => coverTint.value ? { '--detail-cover-tint': coverTint.value } : {})

function openDescription() {
  if (!descriptionRoot.value) return
  coverTint.value = window.getComputedStyle(descriptionRoot.value)
    .getPropertyValue('--detail-cover-tint').trim()
  visible.value = true
}

function closeDescription() {
  visible.value = false
}

watch([() => router.currentRoute.value.fullPath, () => props.text, () => props.subtitle], closeDescription)
onDeactivated(closeDescription)
</script>
