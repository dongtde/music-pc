<template>
  <div class="view library-home">
    <button class="library-home__account" type="button" aria-haspopup="dialog" @click="auth.openLoginModal">
      <span class="library-home__avatar" aria-hidden="true">
        <img v-if="avatarUrl && !avatarFailed" :src="avatarUrl" alt="" decoding="async" @error="avatarFailed = true" />
        <svg v-else viewBox="0 0 80 80">
          <rect width="80" height="80" fill="#dce8f9" />
          <circle cx="61" cy="18" r="22" fill="#c9daf3" />
          <path d="M8 80c1-19 12-26 32-26s31 7 32 26" fill="#fff" />
          <path d="M34 48h12v12c-3 5-9 5-12 0Z" fill="#ecc8ad" />
          <ellipse cx="40" cy="34" rx="15" ry="19" fill="#f4d8c3" />
          <path d="M24 32c-3-14 6-23 16-23 14 0 19 10 16 25l-5-5-2-10c-5 8-13 11-25 13Z" fill="#384660" />
          <path d="M34 36h1m10 0h1" stroke="#47526a" stroke-width="2" stroke-linecap="round" />
          <path d="M37 45q3 2 6 0" fill="none" stroke="#c9967f" stroke-width="1.5" stroke-linecap="round" />
          <path d="m25 60 15 9 15-9M40 69v11" fill="none" stroke="#e0e9f6" stroke-width="2" />
        </svg>
      </span>
      <span class="library-home__identity">
        <strong class="library-home__name">{{ displayName }}</strong>
        <span class="library-home__status">
          <span v-if="vipBadge" class="library-home__vip" :class="{ 'library-home__vip--svip': svipActive }">
            <Crown :size="11" aria-hidden="true" /><span>{{ vipBadge }}</span>
          </span>
          <span class="library-home__status-text">{{ statusText }}</span>
        </span>
      </span>
      <ChevronRight class="library-home__account-arrow" :size="20" aria-hidden="true" />
    </button>

    <nav class="library-home__entries" aria-label="我的音乐">
      <RouterLink
        v-for="entry in entries"
        :key="entry.key"
        :to="entry.to"
        class="library-home__entry"
        :class="`library-home__entry--${entry.key}`"
        :aria-label="`${entry.label}，${entry.count} 首`"
      >
        <span class="library-home__entry-top" aria-hidden="true">
          <span class="library-home__entry-icon"><component :is="entry.icon" :size="18" /></span>
          <span class="library-home__entry-count">{{ entry.count }}</span>
        </span>
        <span class="library-home__entry-label" aria-hidden="true">
          <span>{{ entry.label }}</span><ChevronRight :size="14" />
        </span>
      </RouterLink>
    </nav>

    <section class="library-home__section" aria-labelledby="library-home-playlists-title">
      <div class="library-home__section-head">
        <h2 id="library-home-playlists-title">我的歌单</h2>
        <button
          class="library-home__create"
          type="button"
          :disabled="creatingPlaylist"
          aria-haspopup="dialog"
          :aria-expanded="showCreateForm"
          @click="openCreateForm"
        >
          <Plus :size="16" aria-hidden="true" /><span>新建歌单</span>
        </button>
      </div>

      <div class="library-home__toolbar">
        <div class="library-home__tabs" role="tablist" aria-label="歌单分类">
          <button
            v-for="(group, index) in playlistGroups"
            :id="`library-home-tab-${group.key}`"
            :key="group.key"
            class="library-home__tab"
            type="button"
            role="tab"
            :aria-selected="activeGroupKey === group.key"
            aria-controls="library-home-playlist-panel"
            :tabindex="activeGroupKey === group.key ? 0 : -1"
            @click="activeGroupKey = group.key"
            @keydown="handleTabKeydown($event, index)"
          >
            {{ group.label }}<span v-if="hasAccount" class="library-home__tab-count">{{ group.playlists.length }}</span>
          </button>
        </div>
        <button
          class="library-home__layout"
          type="button"
          :aria-label="playlistLayout === 'list' ? '切换为网格布局' : '切换为列表布局'"
          @click="togglePlaylistLayout"
        >
          <LayoutGrid v-if="playlistLayout === 'list'" :size="19" />
          <List v-else :size="19" />
        </button>
      </div>

      <div
        id="library-home-playlist-panel"
        role="tabpanel"
        :aria-labelledby="`library-home-tab-${activeGroupKey}`"
        :aria-busy="playlistsLoading"
      >
        <div v-if="playlistsLoading" class="library-home__playlists" aria-hidden="true">
          <span v-for="row in 3" :key="row" class="library-home__skeleton"><span /><span /></span>
        </div>
        <nav
          v-else-if="activePlaylists.length"
          class="library-home__playlists"
          :class="{ 'library-home__playlists--grid': playlistLayout === 'grid' }"
          :aria-label="activeGroup.label"
        >
          <RouterLink
            v-for="playlist in activePlaylists"
            :key="playlist.id"
            :to="`/playlist/${playlist.id}`"
            class="library-home__playlist"
            @pointerdown="preparePlaylistCover(playlist)"
            @focus="preparePlaylistCover(playlist)"
            @click="preparePlaylistCover(playlist)"
          >
            <span class="library-home__cover" :class="getCoverClass(playlist)" aria-hidden="true">
              <Heart v-if="getAccountPlaylistKind(playlist) === 'liked'" class="library-home__cover-icon" fill="currentColor" :stroke-width="0" />
              <Star v-else-if="getAccountPlaylistKind(playlist) === 'default'" class="library-home__cover-icon" fill="currentColor" :stroke-width="0" />
              <img v-else-if="hasCoverImage(playlist)" :src="playlist.coverUrl" alt="" loading="lazy" decoding="async" @load="preparePlaylistCover(playlist)" @error="failedCoverUrls.add(playlist.coverUrl)" />
              <svg v-else-if="getPlaylistArtVariant(playlist) === 0" class="library-home__art" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid slice">
                <rect width="320" height="260" fill="#d9e0d8" />
                <path d="M224-18c39 42 68 70 66 122s-32 68-79 84S97 259 91 286h229V-18Z" fill="#c1cec5" />
                <ellipse cx="106" cy="122" rx="84" ry="100" fill="#f1ecdc" />
                <path d="M29 140q44-18 82-6t79-6v29q-32 29-67 16t-94 4Z" fill="#b8c6be" />
                <path d="M27 167q62-7 103 10t60-1v47H27Z" fill="#e5deca" />
                <path d="M105 170q26 8 16 23l-21 49" fill="none" stroke="#c9c1a9" stroke-width="4" />
                <path d="M70 145v45" stroke="#7d8a78" stroke-width="2" />
                <ellipse cx="70" cy="134" rx="24" ry="34" fill="#8e9d86" /><ellipse cx="61" cy="125" rx="13" ry="24" fill="#9da990" />
              </svg>
              <svg v-else class="library-home__art" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid slice">
                <rect width="320" height="260" fill="#536b9a" />
                <path d="M0 191q89-36 175-10t145-17v96H0" fill="#495f8a" />
                <circle cx="257" cy="153" r="121" fill="#405882" />
                <g fill="none" stroke="#6d80a3" opacity=".6"><circle v-for="radius in [106, 98, 90, 82, 74, 66]" :key="radius" cx="257" cy="153" :r="radius" /></g>
                <circle cx="257" cy="153" r="37" fill="#aab8c7" /><circle cx="257" cy="153" r="5" fill="#465c84" />
                <circle cx="120" cy="63" r="23" fill="#ebdfb1" /><circle cx="131" cy="52" r="23" fill="#536b9a" />
                <circle cx="286" cy="27" r="1.5" fill="#d2dcee" /><path d="M58 65v8m-4-4h8" stroke="#ced8eb" />
              </svg>
            </span>
            <span class="library-home__playlist-text">
              <strong>{{ playlist.title }}</strong>
              <small>{{ formatTrackCount(playlist.trackCount) }}</small>
            </span>
            <ChevronRight v-if="playlistLayout === 'list'" class="library-home__playlist-arrow" :size="18" aria-hidden="true" />
          </RouterLink>
        </nav>
        <div v-else class="library-home__empty">
          <p>{{ emptyText }}</p>
          <button v-if="!hasAccount" type="button" @click="auth.openLoginModal">登录账号</button>
          <button v-else-if="activeGroupKey === 'created'" type="button" :disabled="creatingPlaylist" @click="openCreateForm">新建歌单</button>
        </div>
      </div>
    </section>

    <MobileDrawer
      :open="showCreateForm"
      :dismissible="!creatingPlaylist"
      title="新建歌单"
      label="新建歌单"
      panel-class="library-home-create-drawer"
      @close="closeCreateForm"
    >
      <form class="library-home-form" :aria-busy="creatingPlaylist" @submit.prevent="createPlaylist">
        <label for="library-home-playlist-name">歌单名称</label>
        <input
          id="library-home-playlist-name"
          ref="playlistNameInput"
          v-model="playlistName"
          type="text"
          autocomplete="off"
          placeholder="输入歌单名称"
          maxlength="64"
          :disabled="creatingPlaylist"
          required
        />
        <button class="library-home-form__submit" type="submit" :disabled="creatingPlaylist || !playlistName.trim()">
          {{ creatingPlaylist ? '创建中…' : '创建歌单' }}
        </button>
      </form>
    </MobileDrawer>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ChevronRight, CloudDownload, Crown, Heart, History, LayoutGrid, List, Plus, Star } from 'lucide-vue-next'
import { useMessage } from 'naive-ui'
import MobileDrawer from '../components/MobileDrawer.vue'
import { useResponsiveLayout } from '../composables/useResponsiveLayout'
import { useVipStatus } from '../composables/useVipStatus'
import { STORAGE_KEYS } from '../config/app'
import { createUserPlaylistData, getUserPlaylistLibraryData } from '../services/netease'
import { useAuthStore } from '../stores/auth'
import { useLibraryStore } from '../stores/library'
import { getAccountPlaylistKind, getPlaylistArtVariant } from '../utils/libraryPlaylists'
import { preparePlaylistCover } from '../utils/playlistPreview'
import { readStorage, writeStorage } from '../utils/storage'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const auth = useAuthStore()
const library = useLibraryStore()
const { isMobile2D } = useResponsiveLayout()
const { hasAccount, svipActive, vipActive, svipExpireDate, vipPending } = useVipStatus()
const displayName = auth.displayName
const avatarUrl = auth.avatarUrl
const avatarFailed = ref(false)
const creatingPlaylist = ref(false)
const showCreateForm = ref(false)
const playlistName = ref('')
const playlistNameInput = ref(null)
const activeGroupKey = ref('created')
const playlistLayout = ref(readStorage(STORAGE_KEYS.libraryPlaylistLayout) === 'grid' ? 'grid' : 'list')
const failedCoverUrls = reactive(new Set())

const vipBadge = computed(() => (svipActive.value ? 'SVIP' : vipActive.value ? 'VIP' : ''))
const statusText = computed(() => {
  if (!hasAccount.value) return '登录后同步歌单和会员'
  if (svipActive.value) return svipExpireDate.value ? `${svipExpireDate.value} 到期` : '会员生效中'
  if (vipActive.value) return '可在设置中升级 SVIP'
  if (vipPending.value) return '正在获取会员状态'
  return auth.state.vip.error ? '会员状态获取失败' : '未开通会员'
})
const entries = computed(() => [
  { key: 'liked', label: '我喜欢', to: '/library/liked', icon: Heart, count: library.likedCount.value },
  { key: 'recent', label: '最近播放', to: '/library/recent', icon: History, count: library.state.recentTracks.length },
  { key: 'local', label: '本地与下载', to: '/library/local', icon: CloudDownload, count: library.state.localTracks.length }
])
const playlistGroups = computed(() => [
  { key: 'created', label: '我创建的', playlists: hasAccount.value ? library.state.createdPlaylists : [] },
  { key: 'collected', label: '我收藏的', playlists: hasAccount.value ? library.state.collectedPlaylists : [] }
])
const activeGroup = computed(() => playlistGroups.value.find((group) => group.key === activeGroupKey.value) ?? playlistGroups.value[0])
const activePlaylists = computed(() => activeGroup.value.playlists)
// Only while SidebarNav is fetching and nothing is cached yet; never "empty" during a load.
const playlistsLoading = computed(() => hasAccount.value && library.state.remotePlaylistsLoading && !activePlaylists.value.length)
const emptyText = computed(() => {
  if (!hasAccount.value) return '登录酷狗账号后查看你的歌单'
  return activeGroupKey.value === 'created' ? '还没有创建歌单' : '还没有收藏歌单'
})

// The hub only exists on phones; a kept-alive copy must not redirect other pages.
watch([isMobile2D, () => route.name], ([mobile, name]) => {
  if (!mobile && name === 'library-home') void router.replace('/library/liked')
}, { immediate: true })
watch(showCreateForm, (visible) => {
  if (!visible) playlistName.value = ''
})
watch(avatarUrl, () => {
  avatarFailed.value = false
})
watch(() => auth.userId.value, () => {
  showCreateForm.value = false
  activeGroupKey.value = 'created'
  failedCoverUrls.clear()
})

onMounted(() => {
  if (hasAccount.value && !auth.state.vip.loaded && !auth.state.vip.loading) {
    void auth.refreshVipStatus({ automatic: true })
  }
})

function hasCoverImage(playlist) {
  return Boolean(playlist.coverUrl && !failedCoverUrls.has(playlist.coverUrl))
}

function getCoverClass(playlist) {
  const kind = getAccountPlaylistKind(playlist)
  return kind ? `library-home__cover--${kind}` : ''
}

function formatTrackCount(count) {
  return `${(Number(count) || 0).toLocaleString('zh-CN')} 首`
}

function togglePlaylistLayout() {
  playlistLayout.value = playlistLayout.value === 'list' ? 'grid' : 'list'
  writeStorage(STORAGE_KEYS.libraryPlaylistLayout, playlistLayout.value)
}
function handleTabKeydown(event, index) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const groups = playlistGroups.value
  const nextIndex = event.key === 'Home'
    ? 0
    : event.key === 'End'
      ? groups.length - 1
      : (index + (event.key === 'ArrowRight' ? 1 : -1) + groups.length) % groups.length
  activeGroupKey.value = groups[nextIndex].key
  nextTick(() => document.getElementById(`library-home-tab-${activeGroupKey.value}`)?.focus())
}

async function openCreateForm() {
  if (!hasAccount.value || !auth.userId.value) {
    auth.openLoginModal()
    message.info('请先登录酷狗账号')
    return
  }
  showCreateForm.value = true
  await nextTick()
  playlistNameInput.value?.focus()
}

function closeCreateForm() {
  if (!creatingPlaylist.value) showCreateForm.value = false
}

async function createPlaylist() {
  if (creatingPlaylist.value || !playlistName.value.trim()) return
  if (!hasAccount.value || !auth.userId.value) {
    await openCreateForm()
    return
  }
  const uid = auth.userId.value
  const name = playlistName.value.trim()
  let created = false
  creatingPlaylist.value = true
  try {
    await createUserPlaylistData({ name })
    created = true
    if (!isCurrentAccount(uid)) return
    showCreateForm.value = false
    activeGroupKey.value = 'created'
    // SidebarNav owns account synchronization; refresh after this mutation.
    const data = await getUserPlaylistLibraryData(uid, { throwOnError: true })
    if (isCurrentAccount(uid)) {
      library.replaceRemotePlaylists(data)
      message.success('歌单已创建')
    }
  } catch (error) {
    console.warn('Failed to create user playlist:', error)
    if (isCurrentAccount(uid)) message[created ? 'warning' : 'error'](created ? '歌单已创建，列表刷新失败' : error?.message || '歌单创建失败')
  } finally {
    creatingPlaylist.value = false
  }
}

function isCurrentAccount(uid) {
  return hasAccount.value && String(auth.userId.value) === String(uid)
}
</script>

<style scoped>
/* Phone-only 我的 hub. Follows the mobile pages contract in mobile-pages.css:
   semantic mobile colors, 20px inline space, 16/12px radii, 44px targets. */
.library-home { min-width: 0; padding-top: 6px; padding-inline: var(--mobile-inline, 20px); color: var(--mobile-text); }
.library-home a { color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }
.library-home :is(button, input) { box-sizing: border-box; font: inherit; }
.library-home button { cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
.library-home button:disabled { cursor: default; opacity: .5; }
.library-home :is(a, button):focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }

/* Account: one target for avatar, name and status. */
.library-home__account { display: flex; width: 100%; min-width: 0; min-height: 76px; align-items: center; gap: 14px; padding: 4px 0; border: 0; border-radius: 20px; color: inherit; background: transparent; text-align: left; }
.library-home__avatar { display: block; width: 64px; height: 64px; flex: 0 0 64px; overflow: hidden; border-radius: 50%; background: var(--mobile-surface-soft); box-shadow: 0 0 0 3px var(--mobile-surface), 0 8px 22px rgba(24, 39, 64, .1); transition: transform 160ms cubic-bezier(.2, .8, .2, 1); }
.library-home__avatar :is(img, svg) { display: block; width: 100%; height: 100%; object-fit: cover; }
.library-home__account:active .library-home__avatar { transform: scale(.96); }
.library-home__identity { display: grid; min-width: 0; flex: 1; gap: 5px; }
.library-home__name { overflow: hidden; font-size: 22px; font-weight: 700; line-height: 1.3; letter-spacing: -.4px; text-overflow: ellipsis; white-space: nowrap; }
.library-home__status { display: flex; min-width: 0; align-items: center; gap: 8px; color: var(--mobile-muted); font-size: 12px; line-height: 20px; }
.library-home__status-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.library-home__vip { display: inline-flex; height: 20px; flex: 0 0 auto; align-items: center; gap: 3px; padding: 0 7px 0 6px; border-radius: 6px; color: var(--accent); background: rgba(var(--accent-rgb), .12); }
.library-home__vip span { font: italic 800 10px/1 Arial, sans-serif; letter-spacing: .6px; }
.library-home__vip--svip { color: #6b4410; background: linear-gradient(120deg, #fbe3ac, #ecb866); }
.library-home__account-arrow { flex: 0 0 auto; color: var(--mobile-muted); opacity: .7; }

/* Entries: each opens its own list page. */
.library-home__entries { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 20px; }
.library-home__entry { position: relative; display: grid; min-width: 0; min-height: 100px; align-content: space-between; gap: 14px; overflow: hidden; padding: 14px 12px 13px 14px; border: 1px solid var(--mobile-border); border-radius: 18px; background: var(--mobile-surface); box-shadow: 0 6px 22px rgba(24, 39, 64, .035); transition: transform 160ms cubic-bezier(.2, .8, .2, 1); }
.library-home__entry:active { transform: scale(.97); }
.library-home__entry-top { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 6px; }
.library-home__entry-icon { display: grid; width: 34px; height: 34px; flex: 0 0 34px; place-items: center; border-radius: 50%; color: var(--entry-color); background: color-mix(in srgb, var(--entry-color) 15%, transparent); }
.library-home__entry-count { min-width: 0; overflow: hidden; font-size: 22px; font-weight: 700; line-height: 1.1; letter-spacing: -.6px; font-variant-numeric: tabular-nums; text-overflow: ellipsis; }
.library-home__entry-label { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 2px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.library-home__entry-label span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.library-home__entry-label svg { flex: 0 0 auto; opacity: .4; }
.library-home__entry--liked { --entry-color: #fff; border-color: transparent; color: #fff; background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 78%, #fff), var(--accent)); box-shadow: 0 10px 24px rgba(var(--accent-rgb), .22); }
.library-home__entry--liked::after { position: absolute; top: -46px; right: -52px; width: 112px; height: 112px; border: 16px solid rgba(255, 255, 255, .08); border-radius: 50%; content: ''; pointer-events: none; }
.library-home__entry--liked .library-home__entry-icon { background: rgba(255, 255, 255, .2); }
.library-home__entry--liked .library-home__entry-label svg { opacity: .75; }
.library-home__entry--recent { --entry-color: #c48d55; }
.library-home__entry--local { --entry-color: #4f9a9c; }
/* Playlists */
.library-home__section { min-width: 0; margin-top: 30px; }
.library-home__section-head { display: flex; min-height: 44px; align-items: center; justify-content: space-between; gap: 12px; }
.library-home__section-head h2 { margin: 0; color: var(--mobile-text); font-size: 20px; font-weight: 700; line-height: 1.3; letter-spacing: -.5px; }
.library-home__create { position: relative; display: inline-flex; height: 34px; align-items: center; gap: 4px; padding: 0 13px 0 10px; border: 0; border-radius: 999px; color: var(--accent); background: rgba(var(--accent-rgb), .1); font-size: 13px; font-weight: 600; }
.library-home__create::after { position: absolute; inset: -5px -2px; content: ''; }
.library-home__toolbar { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 12px; margin-top: 4px; }
.library-home__tabs { display: flex; min-width: 0; align-items: center; gap: 22px; }
.library-home__tab { position: relative; display: inline-flex; min-height: 44px; align-items: center; gap: 5px; padding: 0; border: 0; color: var(--mobile-muted); background: transparent; font-size: 15px; font-weight: 500; white-space: nowrap; }
.library-home__tab[aria-selected='true'] { color: var(--mobile-text); font-weight: 650; }
.library-home__tab[aria-selected='true']::after { position: absolute; left: 0; bottom: 5px; width: 18px; height: 3px; border-radius: 3px; background: var(--accent); content: ''; }
.library-home__tab-count { color: var(--mobile-muted); font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; }
.library-home__layout { display: grid; width: 44px; height: 44px; flex: 0 0 44px; place-items: center; margin-right: -10px; padding: 0; border: 0; border-radius: 12px; color: var(--mobile-muted); background: transparent; }
.library-home__layout:active { background: var(--mobile-surface-soft); }

.library-home__playlists { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr); margin-top: 4px; }
.library-home__playlist { display: grid; min-width: 0; min-height: 72px; grid-template-columns: 56px minmax(0, 1fr) 18px; align-items: center; gap: 14px; margin-inline: -8px; padding: 8px; border-radius: 16px; transition: background-color 140ms ease; }
.library-home__playlist:active { background: var(--mobile-surface-soft); }
.library-home__cover { display: grid; width: 56px; height: 56px; place-items: center; overflow: hidden; border-radius: 12px; background: var(--mobile-surface-soft); box-shadow: 0 4px 12px rgba(24, 39, 64, .06); }
.library-home__cover :is(img, .library-home__art) { display: block; width: 100%; height: 100%; object-fit: cover; }
.library-home__cover--liked { color: #fff; background: linear-gradient(145deg, color-mix(in srgb, var(--accent) 58%, #fff), var(--accent)); }
.library-home__cover--default { color: #fff; background: linear-gradient(145deg, #ffd98f, #ee9f45); }
.library-home__cover-icon { width: 44%; height: 44%; filter: drop-shadow(0 2px 4px rgba(0, 0, 0, .12)); }
.library-home__playlist-text { display: grid; min-width: 0; gap: 3px; }
.library-home__playlist-text strong { overflow: hidden; color: var(--mobile-text); font-size: 15px; font-weight: 600; line-height: 1.4; text-overflow: ellipsis; white-space: nowrap; }
.library-home__playlist-text small { color: var(--mobile-muted); font-size: 12px; line-height: 1.4; font-variant-numeric: tabular-nums; }
.library-home__playlist-arrow { color: var(--mobile-muted); opacity: .55; }

.library-home__playlists--grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 14px; margin-top: 8px; }
.library-home__playlists--grid .library-home__playlist { min-height: 0; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 10px; margin: 0; padding: 0; border-radius: 0; }
.library-home__playlists--grid .library-home__playlist:active { background: transparent; opacity: .8; }
.library-home__playlists--grid .library-home__cover { width: 100%; height: auto; aspect-ratio: 1; border-radius: 16px; box-shadow: 0 8px 20px rgba(24, 39, 64, .07); }
.library-home__playlists--grid .library-home__cover-icon { width: 32%; height: 32%; }
.library-home__playlists--grid .library-home__playlist-text strong { font-size: 14px; }

.library-home__skeleton { display: grid; min-height: 72px; grid-template-columns: 56px minmax(0, 1fr); align-items: center; gap: 14px; }
.library-home__skeleton > span { display: block; border-radius: 12px; background: var(--mobile-surface-soft); animation: library-home-pulse 1.1s ease-in-out infinite alternate; }
.library-home__skeleton > span:first-child { width: 56px; height: 56px; }
.library-home__skeleton > span:last-child { width: 46%; height: 14px; border-radius: 7px; }

.library-home__empty { display: grid; min-height: 132px; place-items: center; align-content: center; gap: 12px; margin-top: 8px; padding: 20px 16px; border: 1px dashed var(--mobile-border-strong); border-radius: 18px; color: var(--mobile-muted); font-size: 13px; text-align: center; }
.library-home__empty p { margin: 0; }
.library-home__empty button { min-height: 40px; padding: 0 18px; border: 0; border-radius: 999px; color: #fff; background: var(--accent); font-size: 13px; font-weight: 600; }
/* Create drawer (teleported, still scoped to this view). */
.library-home-form { display: grid; gap: 12px; }
.library-home-form label { font-size: 12px; }
.library-home-form input { width: 100%; min-width: 0; min-height: 46px; padding: 0 13px; border: 1px solid var(--mobile-border-strong); border-radius: 12px; outline: 0; color: var(--mobile-text); background: var(--mobile-bg); font-size: 16px; }
.library-home-form input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .08); }
.library-home-form .library-home-form__submit { min-height: 44px; margin-top: 6px; padding: 0 16px; border: 0; border-radius: 12px; color: #fff; background: var(--accent); font-size: 13px; font-weight: 550; cursor: pointer; }
.library-home-form .library-home-form__submit:disabled { cursor: default; opacity: .5; }

@keyframes library-home-pulse { to { opacity: .45; } }

@media (max-width: 389px) {
  .library-home__account { gap: 12px; }
  .library-home__name { font-size: 20px; }
  .library-home__entries { gap: 8px; }
  .library-home__entry { padding: 13px 10px 12px 11px; }
  .library-home__entry-icon { width: 30px; height: 30px; flex-basis: 30px; }
  .library-home__entry-count { font-size: 20px; }
  .library-home__entry-label { font-size: 12px; }
  .library-home__tabs { gap: 16px; }
}

@media (prefers-reduced-motion: reduce) {
  .library-home__avatar, .library-home__entry, .library-home__playlist { transition: none; }
  .library-home__skeleton > span { animation: none; }
}
</style>
