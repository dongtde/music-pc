<template>
  <header class="mobile-library-header" aria-label="我的音乐与账号">
    <div class="mobile-library-header__account">
      <button class="mobile-library-profile__avatar-button" type="button" aria-label="账号资料" @click="auth.openLoginModal">
        <span class="mobile-library-profile__avatar" aria-hidden="true">
          <img v-if="avatarUrl" :src="avatarUrl" alt="" decoding="async" />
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
        <span class="mobile-library-profile__note" aria-hidden="true"><Music2 :size="12" /></span>
      </button>
      <div class="mobile-library-profile__text">
        <button class="mobile-library-profile__name" type="button" @click="auth.openLoginModal">{{ displayName }}</button>
        <RouterLink v-if="hasAccount" class="mobile-library-svip" to="/settings" aria-label="SVIP 会员设置">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 7 5.4 3.6L12 4l3.6 6.6L21 7l-2.2 10H5.2Z" /><rect x="5.2" y="19" width="13.6" height="2" rx="1" /></svg>
          <span>SVIP</span>
        </RouterLink>
      </div>
      <button class="mobile-library-profile__more" type="button" aria-label="账号资料" @click="auth.openLoginModal"><ChevronRight :size="18" /></button>
    </div>

    <nav class="mobile-library-shortcuts" aria-label="我的音乐">
      <RouterLink v-for="item in shortcuts" :key="item.key" :to="item.to" class="mobile-library-shortcut" :class="`mobile-library-shortcut--${item.key}`">
        <span class="mobile-library-shortcut__top">
          <component :is="item.icon" :size="24" aria-hidden="true" />
          <span class="mobile-library-shortcut__count">{{ item.count }}</span>
        </span>
        <span class="mobile-library-shortcut__label"><span>{{ item.label }}</span><ChevronRight :size="13" aria-hidden="true" /></span>
      </RouterLink>
    </nav>

    <section class="mobile-library-playlists" aria-labelledby="mobile-library-playlists-title">
      <div class="mobile-library-playlists__head">
        <h2 id="mobile-library-playlists-title">我的歌单</h2>
        <button class="mobile-library-create" type="button" :disabled="creatingPlaylist" :aria-expanded="showCreateForm" aria-controls="mobile-library-create-form" @click="openCreateForm">
          <Plus :size="15" aria-hidden="true" /><span>新建歌单</span>
        </button>
      </div>
      <div class="mobile-library-playlists__toolbar">
        <div class="mobile-library-playlist-tabs" role="tablist" aria-label="歌单分类">
          <button
            v-for="(group, index) in playlistGroups"
            :id="`mobile-library-tab-${group.key}`"
            :key="group.key"
            class="mobile-library-playlist-tab"
            type="button"
            role="tab"
            :aria-selected="activePlaylistGroup === group.key"
            aria-controls="mobile-library-playlist-panel"
            :tabindex="activePlaylistGroup === group.key ? 0 : -1"
            @click="activePlaylistGroup = group.key"
            @keydown="handlePlaylistTabKeydown($event, index)"
          >{{ group.label }}</button>
        </div>
        <button class="mobile-library-layout" type="button" :aria-label="playlistLayout === 'grid' ? '切换为列表布局' : '切换为网格布局'" @click="playlistLayout = playlistLayout === 'grid' ? 'list' : 'grid'">
          <List v-if="playlistLayout === 'grid'" :size="18" /><LayoutGrid v-else :size="18" />
        </button>
      </div>
      <div id="mobile-library-playlist-panel" role="tabpanel" :aria-labelledby="`mobile-library-tab-${activePlaylistGroup}`">
        <nav v-if="activePlaylists.length" :aria-label="activeGroup.label" class="mobile-library-playlist-grid" :class="{ 'mobile-library-playlist-grid--list': playlistLayout === 'list' }">
          <RouterLink
            v-for="(playlist, index) in activePlaylists"
            :key="playlist.id"
            :to="`/playlist/${playlist.id}`"
            class="mobile-library-playlist"
            @pointerdown="preparePlaylistCover(playlist)"
            @focus="preparePlaylistCover(playlist)"
            @click="preparePlaylistCover(playlist)"
          >
            <span class="mobile-library-playlist__cover" aria-hidden="true">
              <img v-if="playlist.coverUrl && !failedCoverUrls.has(playlist.coverUrl)" :src="playlist.coverUrl" alt="" loading="lazy" decoding="async" @load="preparePlaylistCover(playlist)" @error="failedCoverUrls.add(playlist.coverUrl)" />
              <svg v-else-if="index % 2 === 0" viewBox="0 0 320 260">
                <rect width="320" height="260" fill="#d9e0d8" />
                <path d="M224-18c39 42 68 70 66 122s-32 68-79 84S97 259 91 286h229V-18Z" fill="#c1cec5" />
                <ellipse cx="106" cy="122" rx="84" ry="100" fill="#f1ecdc" />
                <path d="M29 140q44-18 82-6t79-6v29q-32 29-67 16t-94 4Z" fill="#b8c6be" />
                <path d="M27 167q62-7 103 10t60-1v47H27Z" fill="#e5deca" />
                <path d="M105 170q26 8 16 23l-21 49" fill="none" stroke="#c9c1a9" stroke-width="4" />
                <path d="M70 145v45" stroke="#7d8a78" stroke-width="2" />
                <ellipse cx="70" cy="134" rx="24" ry="34" fill="#8e9d86" /><ellipse cx="61" cy="125" rx="13" ry="24" fill="#9da990" />
              </svg>
              <svg v-else viewBox="0 0 320 260">
                <rect width="320" height="260" fill="#536b9a" />
                <path d="M0 191q89-36 175-10t145-17v96H0" fill="#495f8a" />
                <circle cx="257" cy="153" r="121" fill="#405882" />
                <g fill="none" stroke="#6d80a3" opacity=".6"><circle v-for="radius in [106, 98, 90, 82, 74, 66]" :key="radius" cx="257" cy="153" :r="radius" /></g>
                <circle cx="257" cy="153" r="37" fill="#aab8c7" /><circle cx="257" cy="153" r="5" fill="#465c84" />
                <circle cx="120" cy="63" r="23" fill="#ebdfb1" /><circle cx="131" cy="52" r="23" fill="#536b9a" />
                <circle cx="286" cy="27" r="1.5" fill="#d2dcee" /><path d="M58 65v8m-4-4h8" stroke="#ced8eb" />
              </svg>
            </span>
            <span class="mobile-library-playlist__title">{{ playlist.title }}</span>
          </RouterLink>
        </nav>
        <p v-else class="mobile-library-playlists__empty">{{ hasAccount ? (activePlaylistGroup === 'created' ? '暂无创建的歌单' : '暂无收藏的歌单') : '登录后查看歌单' }}</p>
      </div>
    </section>

    <MobileDrawer
      :open="showCreateForm"
      :dismissible="!creatingPlaylist"
      title="新建歌单"
      label="新建歌单"
      panel-class="mobile-library-create-drawer"
      @close="closeCreateForm"
    >
      <form id="mobile-library-create-form" class="mobile-library-form" :aria-busy="creatingPlaylist" @submit.prevent="createPlaylist">
        <label for="mobile-library-playlist-name">歌单名称</label>
        <input id="mobile-library-playlist-name" ref="playlistNameInput" v-model="playlistName" type="text" autocomplete="off" placeholder="输入歌单名称" maxlength="64" :disabled="creatingPlaylist" required />
        <button class="mobile-library-form__submit" type="submit" :disabled="creatingPlaylist || !playlistName.trim()">{{ creatingPlaylist ? '创建中…' : '创建歌单' }}</button>
      </form>
    </MobileDrawer>
  </header>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ChevronRight, CloudDownload, Heart, History, LayoutGrid, List, Music2, Plus } from 'lucide-vue-next'
import { useMessage } from 'naive-ui'
import { useAuthStore } from '../stores/auth'
import { useLibraryStore } from '../stores/library'
import { createUserPlaylistData, getUserPlaylistLibraryData } from '../services/netease'
import { preparePlaylistCover } from '../utils/playlistPreview'
import MobileDrawer from './MobileDrawer.vue'

const emit = defineEmits(['layout-change'])
const auth = useAuthStore()
const library = useLibraryStore()
const message = useMessage()
const displayName = auth.displayName
const avatarUrl = auth.avatarUrl
const hasAccount = computed(() => auth.state.isLoggedIn && !auth.isGuest.value)
const creatingPlaylist = ref(false)
const showCreateForm = ref(false)
const playlistName = ref('')
const playlistNameInput = ref(null)
const activePlaylistGroup = ref('created')
const playlistLayout = ref('grid')
const failedCoverUrls = ref(new Set())
const shortcuts = computed(() => [
  { key: 'liked', label: '我喜欢', to: '/library/liked', icon: Heart, count: library.likedCount.value },
  { key: 'recent', label: '最近播放', to: '/library/recent', icon: History, count: library.state.recentTracks.length },
  { key: 'local', label: '本地与下载', to: '/library/local', icon: CloudDownload, count: library.state.localTracks.length }
])
const playlistGroups = computed(() => [
  { key: 'created', label: '我创建的', playlists: hasAccount.value ? library.state.createdPlaylists : [] },
  { key: 'collected', label: '我收藏的', playlists: hasAccount.value ? library.state.collectedPlaylists : [] }
])
const activeGroup = computed(() => playlistGroups.value.find(group => group.key === activePlaylistGroup.value))
const activePlaylists = computed(() => activeGroup.value.playlists)

watch(() => [activePlaylistGroup.value, activePlaylists.value.length, playlistLayout.value], () => {
  nextTick(() => emit('layout-change'))
})
watch(showCreateForm, visible => {
  if (!visible) playlistName.value = ''
})
watch(() => auth.userId.value, () => {
  showCreateForm.value = false
  activePlaylistGroup.value = 'created'
  failedCoverUrls.value.clear()
})

function handlePlaylistTabKeydown(event, index) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const groups = playlistGroups.value
  const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? groups.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + groups.length) % groups.length
  activePlaylistGroup.value = groups[nextIndex].key
  nextTick(() => document.getElementById(`mobile-library-tab-${activePlaylistGroup.value}`)?.focus())
}

async function openCreateForm() {
  if (!hasAccount.value || !auth.userId.value) {
    auth.openLoginModal()
    message.info('请先登录酷狗账号')
    return
  }
  showCreateForm.value = true
  await nextTick()
  focusPlaylistName()
}

function focusPlaylistName() {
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
    activePlaylistGroup.value = 'created'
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
.mobile-library-header { display: grid; min-width: 0; gap: 28px; margin-bottom: 30px; color: var(--mobile-text); }
.mobile-library-header a { color: inherit; text-decoration: none; }
.mobile-library-header :is(button, input) { box-sizing: border-box; font: inherit; }
.mobile-library-header button { cursor: pointer; }
.mobile-library-header button:disabled { cursor: default; opacity: .5; }
.mobile-library-header__account { display: flex; min-width: 0; align-items: center; gap: 16px; padding-block: 4px 0; }
.mobile-library-profile__avatar-button { position: relative; width: 70px; height: 70px; flex: 0 0 70px; padding: 0; border: 0; background: transparent; }
.mobile-library-profile__avatar { display: grid; width: 100%; height: 100%; place-items: center; overflow: hidden; border-radius: 50%; background: transparent; box-shadow: none; }
.mobile-library-profile__avatar :is(img, svg), .mobile-library-playlist__cover :is(img, svg) { display: block; width: 100%; height: 100%; object-fit: cover; }
.mobile-library-profile__note { position: absolute; right: -4px; bottom: -3px; display: grid; width: 23px; height: 23px; place-items: center; border: 3px solid var(--mobile-bg); border-radius: 50%; color: #fff; background: var(--accent); }
.mobile-library-profile__text { display: grid; min-width: 0; flex: 1; justify-items: start; gap: 5px; }
.mobile-library-header .mobile-library-header__account .mobile-library-profile__name { max-width: 100%; overflow: hidden; padding: 0; border: 0; color: var(--mobile-text); background: transparent; font-size: 27px; font-weight: 700; line-height: 1.45; letter-spacing: -.7px; text-overflow: ellipsis; white-space: nowrap; }
.mobile-library-profile__more { display: grid; width: 30px; height: 44px; flex: 0 0 30px; place-items: center; padding: 0; border: 0; color: var(--mobile-muted); background: transparent; }
.mobile-library-header .mobile-library-svip { display: inline-flex; height: 20px; align-items: center; gap: 4px; padding: 0 7px 0 5px; border: 1px solid rgba(var(--accent-rgb), .22); border-radius: 5px; color: var(--accent); background: rgba(var(--accent-rgb), .1); box-shadow: none; }
.mobile-library-svip svg { width: 13px; height: 13px; fill: currentColor; }
.mobile-library-svip span { font: italic 800 10px/1 Arial, sans-serif; letter-spacing: .7px; }
.mobile-library-shortcuts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.mobile-library-shortcut { position: relative; display: grid; min-width: 0; min-height: 92px; align-content: space-between; gap: 15px; overflow: hidden; padding: 15px 13px 14px; border: 1px solid var(--mobile-border); border-radius: 19px; color: var(--mobile-text); background: var(--mobile-surface); box-shadow: 0 6px 24px rgba(24, 39, 64, .02); transition: color 180ms ease, background-color 180ms ease, box-shadow 180ms ease; }
.mobile-library-shortcut__top { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 4px; }
.mobile-library-shortcut__top > svg { width: 24px; height: 24px; color: var(--accent); }
.mobile-library-shortcut--recent .mobile-library-shortcut__top > svg { color: #c89d6c; }
.mobile-library-shortcut--local .mobile-library-shortcut__top > svg { color: #7ba5a6; }
.mobile-library-shortcut__count { font-size: 22px; font-weight: 650; line-height: 1.2; letter-spacing: -.9px; font-variant-numeric: tabular-nums; }
.mobile-library-shortcut__label { display: flex; align-items: center; justify-content: space-between; gap: 2px; font-size: 12px; font-weight: 550; white-space: nowrap; }
.mobile-library-shortcut__label > svg { opacity: .4; }
.mobile-library-shortcut.router-link-active { border-color: transparent; color: #fff; background: linear-gradient(120deg, color-mix(in srgb, var(--accent) 86%, #fff), var(--accent)); box-shadow: 0 8px 18px rgba(var(--accent-rgb), .18); }
.mobile-library-shortcut.router-link-active::after { position: absolute; top: -44px; right: -58px; width: 110px; height: 110px; border: 16px solid #ffffff09; border-radius: 50%; content: ''; pointer-events: none; }
.mobile-library-shortcut.router-link-active .mobile-library-shortcut__top > svg { color: #fff; }
.mobile-library-shortcut.router-link-active .mobile-library-shortcut__label > svg { opacity: .8; }
.mobile-library-playlists { min-width: 0; }
.mobile-library-playlists__head { display: flex; min-height: 32px; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.mobile-library-playlists__head h2 { margin: 0; color: var(--mobile-text); font-size: 20px; font-weight: 700; letter-spacing: -.6px; }
.mobile-library-header .mobile-library-create { display: inline-flex; min-height: 32px; align-items: center; justify-content: center; gap: 4px; padding: 4px 10px 4px 7px; border: 0; border-radius: 9px; color: var(--accent); background: rgba(var(--accent-rgb), .07); font-size: 11px; font-weight: 550; }
.mobile-library-playlists__toolbar { display: flex; min-height: 32px; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.mobile-library-playlist-tabs { display: flex; min-width: 0; align-items: center; gap: 21px; }
.mobile-library-header .mobile-library-playlist-tab { position: relative; min-height: 32px; padding: 0 0 7px; border: 0; color: var(--mobile-muted); background: transparent; font-size: 12px; white-space: nowrap; }
.mobile-library-playlist-tab[aria-selected='true'] { color: var(--mobile-text); font-weight: 650; }
.mobile-library-playlist-tab[aria-selected='true']::after { position: absolute; left: 1px; bottom: 0; width: 16px; height: 3px; border-radius: 3px; background: var(--accent); content: ''; }
.mobile-library-layout { display: grid; width: 32px; height: 32px; flex: 0 0 32px; place-items: center; padding: 0; border: 0; color: var(--mobile-muted); background: transparent; }
.mobile-library-playlist-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 14px; }
.mobile-library-playlist { display: grid; min-width: 0; align-content: start; gap: 10px; padding: 0; }
.mobile-library-playlist__cover { display: block; width: 100%; aspect-ratio: 1.23; overflow: hidden; border-radius: 17px; background: var(--mobile-surface-soft); box-shadow: 0 5px 11px rgba(24, 39, 64, .04); }
.mobile-library-playlist__title { overflow: hidden; color: var(--mobile-text); font-size: 13px; font-weight: 600; line-height: 1.5; text-overflow: ellipsis; white-space: nowrap; }
.mobile-library-playlist-grid--list { grid-template-columns: minmax(0, 1fr); gap: 14px; }
.mobile-library-playlist-grid--list .mobile-library-playlist { grid-template-columns: 64px minmax(0, 1fr); align-items: center; gap: 14px; }
.mobile-library-playlist-grid--list .mobile-library-playlist__cover { width: 64px; height: 64px; border-radius: 12px; }
.mobile-library-playlists__empty { display: grid; min-height: 100px; place-items: center; margin: 0; color: var(--mobile-muted); font-size: 12px; }
.mobile-library-form { display: grid; gap: 12px; }
.mobile-library-form label { font-size: 12px; }
.mobile-library-form input { width: 100%; min-width: 0; min-height: 46px; padding: 0 13px; border: 1px solid var(--mobile-border-strong); border-radius: 12px; outline: 0; color: var(--mobile-text); background: var(--mobile-bg); font-size: 16px; }
.mobile-library-form input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(var(--accent-rgb), .08); }
.mobile-library-form .mobile-library-form__submit { min-height: 44px; margin-top: 6px; padding: 0 16px; border: 0; border-radius: 12px; color: #fff; background: var(--accent); font-size: 13px; font-weight: 550; }
.mobile-library-header :is(a, button):active { opacity: .75; }
@media (max-width: 359px) {
  .mobile-library-header__account { gap: 12px; }
  .mobile-library-header .mobile-library-header__account .mobile-library-profile__name { font-size: 24px; }
  .mobile-library-profile__more { width: 20px; flex-basis: 20px; }
  .mobile-library-shortcut { padding: 13px 10px; }
  .mobile-library-shortcut__count { font-size: 20px; }
  .mobile-library-shortcut__top > svg { width: 20px; height: 20px; }
  .mobile-library-shortcut__label { font-size: 11px; }
  .mobile-library-playlist-tabs { gap: 15px; }
}
@media (prefers-reduced-motion: reduce) { .mobile-library-shortcut { transition: none; } }
</style>
