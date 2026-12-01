<template>
  <div class="view settings-view">
    <div class="settings-content">
      <header class="settings-page-header"><h1>设置</h1></header>

      <section class="settings-group" aria-labelledby="settings-account-title">
        <h2 id="settings-account-title" class="settings-group__title">账号</h2>
        <div class="settings-card">
          <button class="settings-item" type="button" aria-haspopup="dialog" @click="activeSetting = 'vip'">
            <span class="settings-item__label">概念版 VIP</span>
            <span class="settings-item__value" :title="vipStatusText">{{ vipStatusText }}</span>
            <ChevronRight class="settings-item__arrow" :size="19" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="settings-appearance-title">
        <h2 id="settings-appearance-title" class="settings-group__title">外观</h2>
        <div class="settings-card">
          <button class="settings-item" type="button" aria-haspopup="dialog" @click="activeSetting = 'theme'">
            <span class="settings-item__label">主题模式</span>
            <span class="settings-item__value">{{ theme.state.mode === 'dark' ? '深色' : '浅色' }}</span>
            <ChevronRight class="settings-item__arrow" :size="19" aria-hidden="true" />
          </button>
          <button class="settings-item" type="button" aria-haspopup="dialog" @click="activeSetting = 'color'">
            <span class="settings-item__label">主题色</span>
            <span class="settings-item__value settings-item__value--color"><i :style="{ background: theme.state.primaryColor }" aria-hidden="true" />{{ currentColorLabel }}</span>
            <ChevronRight class="settings-item__arrow" :size="19" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section class="settings-group" aria-labelledby="settings-motion-title">
        <h2 id="settings-motion-title" class="settings-group__title">播放与动效</h2>
        <div class="settings-card">
          <label class="settings-item settings-item--toggle">
            <span class="settings-item__label">减少动效</span>
            <span class="settings-switch">
              <input type="checkbox" role="switch" :checked="theme.state.reducedMotion" aria-label="减少动效" aria-describedby="settings-motion-description" @change="theme.setReducedMotion($event.target.checked)" />
              <span class="settings-switch__track" aria-hidden="true" />
            </span>
          </label>
          <button v-for="setting in animationSettings" :key="setting.id" class="settings-item" type="button" aria-haspopup="dialog" @click="activeSetting = setting.id">
            <span class="settings-item__label">{{ setting.label }}</span>
            <span class="settings-item__value">{{ selectedLabel(setting) }}</span>
            <ChevronRight class="settings-item__arrow" :size="19" aria-hidden="true" />
          </button>
          <button class="settings-item" type="button" aria-haspopup="dialog" @click="activeSetting = 'duration'">
            <span class="settings-item__label">动画时长</span>
            <span class="settings-item__value">{{ theme.state.transitionDuration }} 毫秒</span>
            <ChevronRight class="settings-item__arrow" :size="19" aria-hidden="true" />
          </button>
        </div>
        <span id="settings-motion-description" class="settings-sr-only">关闭主题、页面切换与播放器弹层的非必要动画。</span>
        <p v-if="theme.state.reducedMotion" class="settings-group__note" role="status">已减少动效，动画偏好仍会保留，关闭此模式后生效。</p>
      </section>

      <p class="settings-footer">设置自动保存，仅在当前设备生效</p>
    </div>

    <MobileDrawer
      :open="activeSetting !== null"
      :title="dialogTitle"
      label="设置"
      panel-class="settings-dialog"
      @close="activeSetting = null"
    >
      <div class="settings-dialog__body">
        <template v-if="activeChoice">
          <div class="settings-choice-list" role="group" :aria-label="dialogTitle">
            <button
              v-for="option in activeChoice.options"
              :key="option.value"
              class="settings-choice"
              type="button"
              :aria-pressed="activeChoice.value === option.value"
              @click="selectChoice(option.value)"
            >{{ option.label }}</button>
          </div>
        </template>

        <template v-else-if="activeSetting === 'color'">
          <div class="settings-color-options" role="group" aria-label="主题色">
            <button
              v-for="color in theme.colors"
              :key="color.value"
              class="settings-color-option"
              type="button"
              :aria-pressed="isSelectedColor(color.value)"
              :title="color.value"
              @click="selectColor(color.value)"
            >
              <span class="settings-color-swatch" :style="{ background: color.value }" aria-hidden="true" />
              <span>{{ color.label }}</span>
            </button>
          </div>
          <label class="settings-custom-color">
            <span>自定义颜色</span>
            <input type="color" :value="theme.state.primaryColor" aria-label="自定义主题色" @change="theme.setThemeColor($event.target.value)" />
          </label>
        </template>

        <template v-else-if="activeSetting === 'duration'">
          <div class="settings-duration">
            <input
              id="transition-duration-slider"
              class="settings-duration__slider"
              type="range"
              :min="TRANSITION_DURATION_LIMITS.min"
              :max="TRANSITION_DURATION_LIMITS.max"
              :step="TRANSITION_DURATION_LIMITS.step"
              :value="theme.state.transitionDuration"
              :aria-valuetext="`${theme.state.transitionDuration} 毫秒`"
              aria-label="动画时长"
              @input="theme.setTransitionDuration($event.target.value)"
            />
            <label class="settings-duration__input">
              <input
                type="number"
                inputmode="numeric"
                :min="TRANSITION_DURATION_LIMITS.min"
                :max="TRANSITION_DURATION_LIMITS.max"
                :step="TRANSITION_DURATION_LIMITS.step"
                :value="theme.state.transitionDuration"
                aria-label="过渡动画时间（毫秒）"
                @change="updateTransitionDuration"
              />
              <span>毫秒</span>
            </label>
          </div>
          <button class="settings-reset" type="button" @click="theme.setTransitionDuration(SETTINGS_DEFAULTS.theme.transitionDuration)">恢复默认</button>
        </template>

        <template v-else-if="activeSetting === 'vip'">
          <div class="settings-vip-status" role="status">
            <span>当前权益</span>
            <strong>{{ vipStatusText }}</strong>
            <span v-if="vipExpireText">{{ vipExpireText }}</span>
          </div>
        </template>
      </div>

      <footer v-if="['color', 'duration', 'vip'].includes(activeSetting)" class="settings-dialog__footer">
        <button v-if="activeSetting === 'vip'" class="settings-dialog__action" type="button" :disabled="vipActionDisabled" @click="handleVipClaimClick">{{ vipActionText }}</button>
        <button v-else class="settings-dialog__action" type="button" @click="activeSetting = null">完成</button>
      </footer>
    </MobileDrawer>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useMessage } from 'naive-ui'
import { ChevronRight } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { useThemeStore } from '../stores/theme'
import { SETTINGS_DEFAULTS, TRANSITION_DURATION_LIMITS } from '../config/app'
import MobileDrawer from '../components/MobileDrawer.vue'
import '../styles/settings.css'

const auth = useAuthStore()
const theme = useThemeStore()
const message = useMessage()
const activeSetting = ref(null)
const currentColorLabel = computed(() => theme.colors.find(color => isSelectedColor(color.value))?.label || '自定义')
const animationSettings = computed(() => [
  { id: 'theme-transition', label: '主题切换动效', value: theme.state.transition, options: theme.effects, update: theme.setTransition },
  { id: 'queue-transition', label: '播放列表动效', value: theme.state.queueTransition, options: theme.queueEffects, update: theme.setQueueTransition },
  { id: 'player-transition', label: '大播放器动效', value: theme.state.fullPlayerTransition, options: theme.fullPlayerEffects, update: theme.setFullPlayerTransition }
])
const choiceSettings = computed(() => [
  { id: 'theme', label: '主题模式', value: theme.state.mode, options: [{ value: 'dark', label: '深色主题' }, { value: 'light', label: '浅色主题' }], update: theme.setTheme },
  ...animationSettings.value
])
const activeChoice = computed(() => choiceSettings.value.find(setting => setting.id === activeSetting.value))
const dialogTitle = computed(() => activeChoice.value?.label || { color: '主题色', duration: '动画时长', vip: '概念版 VIP' }[activeSetting.value] || '设置')


function selectedLabel(setting) {
  return setting.options.find(option => option.value === setting.value)?.label || ''
}

function selectChoice(value) {
  activeChoice.value?.update(value)
  activeSetting.value = null
}

function selectColor(value) {
  theme.setThemeColor(value)
  activeSetting.value = null
}

function updateTransitionDuration(event) {
  theme.setTransitionDuration(event.target.value)
  event.target.value = String(theme.state.transitionDuration)
}

function isSelectedColor(value) {
  return theme.state.primaryColor.toLowerCase() === value.toLowerCase()
}

const vipActionDisabled = computed(() => auth.state.vip.loading || auth.state.vip.claiming || svipActive.value)
const vipActionText = computed(() => {
  if (auth.state.vip.claiming) {
    return '领取中'
  }

  if (auth.state.vip.loading) {
    return '检测中'
  }

  return svipActive.value ? 'SVIP已开通' : '领取并升级 VIP'
})
const busiVipList = computed(() => {
  const list = auth.state.vip.raw?.data?.busi_vip

  return Array.isArray(list) ? list : []
})
const svipBusiVip = computed(() => {
  return busiVipList.value.find((item) => isSvipBusiVip(item)) ?? null
})
const svipActive = computed(() => {
  const vip = svipBusiVip.value

  return Boolean(vip && (Number(vip.is_vip) > 0 || isFutureTime(vip.vip_end_time)))
})
const vipExpireTime = computed(() => {
  return svipBusiVip.value?.vip_end_time || ''
})
const vipStatusText = computed(() => {
  if (!auth.state.isLoggedIn || auth.isGuest.value) {
    return '未登录'
  }

  if (auth.state.vip.claiming) {
    return '正在领取并升级'
  }

  if (auth.state.vip.loading) {
    return '正在检测权益'
  }

  if (svipActive.value) {
    return 'SVIP 已开通'
  }

  if (auth.state.vip.active) {
    return '普通 VIP 已开通，可继续升级 SVIP'
  }

  return auth.state.vip.error || '未开通'
})
const vipExpireText = computed(() => {
  if (!svipActive.value || !vipExpireTime.value) {
    return ''
  }

  return `到期时间 ${vipExpireTime.value}`
})

onMounted(() => {
  if (auth.state.isLoggedIn && !auth.isGuest.value && !auth.state.vip.loaded && !auth.state.vip.loading) {
    auth.refreshVipStatus({ automatic: true })
  }
})

async function handleVipClaimClick() {
  if (!auth.state.isLoggedIn || auth.isGuest.value) {
    activeSetting.value = null
    auth.openLoginModal()
    message.info('请先登录酷狗账号')
    return
  }

  const result = await auth.claimDailyVip({ skipIfActive: false })

  if (result?.ok) {
    message.success(svipActive.value ? 'SVIP 已开通' : '已提交 VIP 领取请求')
  } else if (result?.reason !== 'login-required') {
    message.error(result?.error?.message || 'VIP 领取失败，请稍后再试')
  }
}

function isSvipBusiVip(item) {
  return isValidBusiVip(item) && String(item.product_type || '').toLowerCase() === 'svip'
}

function isValidBusiVip(item) {
  return Boolean(item && typeof item === 'object')
}

function isFutureTime(value) {
  if (!value) {
    return false
  }

  const time = new Date(String(value).replace(' ', 'T')).getTime()
  return Number.isFinite(time) && time > Date.now()
}
</script>
