import { computed } from 'vue'
import { useAuthStore } from '../stores/auth'

// Same SVIP rules as SidebarNav and SettingsView: an svip entry in busi_vip
// that is flagged active or has a future end time.
export function useVipStatus() {
  const auth = useAuthStore()
  const hasAccount = computed(() => auth.state.isLoggedIn && !auth.isGuest.value)
  const svip = computed(() => {
    const list = auth.state.vip.raw?.data?.busi_vip

    return Array.isArray(list) ? list.find(isSvipItem) ?? null : null
  })
  const svipActive = computed(() =>
    Boolean(hasAccount.value && svip.value && (Number(svip.value.is_vip) > 0 || isFutureTime(svip.value.vip_end_time)))
  )
  const vipActive = computed(() => hasAccount.value && (svipActive.value || auth.state.vip.active))
  const svipExpireDate = computed(() =>
    svipActive.value ? String(svip.value.vip_end_time || '').trim().split(/\s+/)[0] : ''
  )
  const vipPending = computed(() => auth.state.vip.loading || auth.state.vip.claiming)

  return { hasAccount, svipActive, vipActive, svipExpireDate, vipPending }
}

function isSvipItem(item) {
  return Boolean(item && typeof item === 'object' && String(item.product_type || '').toLowerCase() === 'svip')
}

function isFutureTime(value) {
  if (!value) {
    return false
  }

  const time = new Date(String(value).replace(' ', 'T')).getTime()
  return Number.isFinite(time) && time > Date.now()
}
