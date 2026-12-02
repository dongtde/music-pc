<template>
  <div ref="pageRoot" class="view library-view" @scroll.passive="scheduleLibraryRangeUpdate">
    <section
      class="library-head"
      :class="{
        'library-head--mobile': isMobileLibrary,
        'library-head--bare': isMobileLibrary && !tracks.length && !showLibraryActions
      }"
    >
      <div v-if="!isMobileLibrary">
        <span class="library-kicker">{{ activeMeta.kicker }}</span>
        <h1>{{ activeMeta.title }}</h1>
        <p>{{ activeMeta.description }}</p>
      </div>
      <!-- The phone top bar shows the page title, so this row leads with playback. -->
      <button v-else-if="tracks.length" class="library-play-all" type="button" @click="playAllTracks">
        <span class="library-play-all__icon" aria-hidden="true"><Play :size="15" fill="currentColor" /></span>
        <span class="library-play-all__label">播放全部</span>
        <small>{{ tracks.length }} 首</small>
      </button>

      <div v-if="showLibraryActions" class="library-actions">
        <button
          v-if="showImportAction"
          class="library-action"
          type="button"
          @click="openLocalPicker"
        >
          <Upload :size="17" />
          <span>导入音频</span>
        </button>
        <button
          v-if="showDownloadSync"
          class="library-action"
          type="button"
          :disabled="downloadSyncLoading"
          @click="syncDownloadedSongs"
        >
          <RotateCw :size="17" :class="{ 'library-action__spin': downloadSyncLoading }" />
          <span>同步下载</span>
        </button>
        <button
          v-if="showPlayAllAction"
          class="library-action library-action--primary"
          type="button"
          :disabled="!tracks.length"
          @click="playAllTracks"
        >
          <Play :size="17" fill="currentColor" />
          <span>播放全部</span>
        </button>
      </div>

      <input
        ref="fileInput"
        class="library-file-input"
        type="file"
        accept="audio/*"
        multiple
        @change="handleLocalFiles"
      />
    </section>

    <RouterLink
      v-if="accountLikedPlaylist"
      class="library-account-playlist"
      :to="`/playlist/${accountLikedPlaylist.id}`"
      @pointerdown="preparePlaylistCover(accountLikedPlaylist)"
      @click="preparePlaylistCover(accountLikedPlaylist)"
    >
      <span class="library-account-playlist__cover" aria-hidden="true"><Heart :size="20" fill="currentColor" :stroke-width="0" /></span>
      <span class="library-account-playlist__text">
        <strong>酷狗账号里的「我喜欢」</strong>
        <small>{{ accountLikedPlaylist.trackCount || 0 }} 首 · 和这里的本机喜欢分开保存</small>
      </span>
      <ChevronRight :size="18" aria-hidden="true" />
    </RouterLink>

    <section v-if="showLibraryStats" class="library-stats" aria-label="资料库统计">
      <article>
        <strong>{{ tracks.length }}</strong>
        <span>歌曲</span>
      </article>
      <article>
        <strong>{{ library.state.createdPlaylists.length }}</strong>
        <span>创建歌单</span>
      </article>
      <article>
        <strong>{{ library.state.collectedPlaylists.length }}</strong>
        <span>收藏歌单</span>
      </article>
    </section>

    <section v-if="tracks.length" class="playlist-table library-table" aria-label="歌曲列表">
      <header class="playlist-table__head">
        <span>标题</span>
        <span>专辑</span>
        <span>时长</span>
      </header>

      <div
        ref="trackVirtualList"
        class="playlist-virtual-list"
        :style="{ height: `${libraryVirtualTotalHeight}px` }"
      >
        <div
          class="playlist-virtual-window"
          :style="{ transform: `translateY(${libraryVirtualOffsetY}px)` }"
        >
          <SongListRow
            v-for="track in visibleRankedTracks"
            :key="track.id"
            :track="track"
            :show-play-icon="!isMobileLibrary"
            @play="playTrack"
          >
            <template v-if="isMobileLibrary" #actions>
              <button class="library-track-like" type="button" :class="{ 'is-liked': library.isTrackLiked(track) }" :aria-label="`${library.isTrackLiked(track) ? '取消喜欢' : '喜欢'} ${track.name}`" :aria-pressed="library.isTrackLiked(track)" :disabled="pendingLikes.has(String(track.id))" @click.stop="toggleTrackLike(track)">
                <Heart :size="18" :fill="library.isTrackLiked(track) ? 'currentColor' : 'none'" />
              </button>
              <n-dropdown trigger="click" placement="bottom-end" :options="trackMenuOptions" @select="handleTrackMenu($event, track)">
                <button class="library-track-more" type="button" :aria-label="`${track.name}的更多操作`" @click.stop><Ellipsis :size="18" /></button>
              </n-dropdown>
            </template>
          </SongListRow>
        </div>
      </div>
    </section>

    <section v-else class="library-empty">
      <component :is="activeMeta.icon" :size="42" />
      <strong>{{ activeMeta.emptyTitle }}</strong>
      <p>{{ emptyDescription }}</p>
      <button v-if="isLocalView" type="button" @click="openLocalPicker">选择音频文件</button>
      <RouterLink v-else-if="isMobileLibrary" class="library-empty__link" to="/discover/recommend">去发现音乐</RouterLink>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ChevronRight, CloudDownload, Ellipsis, Heart, History, Play, RotateCw, Upload } from 'lucide-vue-next'
import { NDropdown, useMessage } from 'naive-ui'
import SongListRow from '../components/SongListRow.vue'
import { useQueuePlayback } from '../composables/useQueuePlayback'
import { useResponsiveLayout } from '../composables/useResponsiveLayout'
import { useVirtualRows } from '../composables/useVirtualRows'
import { useLibraryStore } from '../stores/library'
import { useAuthStore } from '../stores/auth'
import { useEnvironmentStore } from '../stores/environment'
import { usePlayerStore } from '../stores/player'
import { getDownloadedSongsData, updateSongLikeStateData } from '../services/netease'
import { findAccountLikedPlaylist } from '../utils/libraryPlaylists'
import { preparePlaylistCover } from '../utils/playlistPreview'
import '../styles/library.css'
import '../styles/playlist.css'
import '../styles/mobile-library.css'

const { isMobile, songRowHeight } = useResponsiveLayout()

const route = useRoute()
const message = useMessage()
const library = useLibraryStore()
const auth = useAuthStore()
const environment = useEnvironmentStore()
const player = usePlayerStore()
const isMobileLibrary = computed(() => isMobile.value && environment.state.mode === '2d')
const pendingLikes = ref(new Set())
const trackMenuOptions = [
  { label: '播放', key: 'play' },
  { label: '加入播放队列', key: 'queue' }
]
const pageRoot = ref(null)
const fileInput = ref(null)
const trackVirtualList = ref(null)
const downloadSyncLoading = ref(false)

const viewType = computed(() => String(route.params.type || 'local'))
const isLocalView = computed(() => viewType.value === 'local')
const isLikedView = computed(() => viewType.value === 'liked')
const tracks = computed(() => {
  if (isLikedView.value) {
    return library.state.likedTracks
  }

  if (viewType.value === 'recent') {
    return library.state.recentTracks
  }

  return library.state.localTracks
})
const rankedTracks = computed(() =>
  tracks.value.map((track, index) => ({
    ...track,
    rank: String(index + 1).padStart(2, '0')
  }))
)
const {
  offsetY: libraryVirtualOffsetY,
  scheduleRangeUpdate: scheduleLibraryRangeUpdate,
  totalHeight: libraryVirtualTotalHeight,
  updateRange: updateLibraryVirtualRange,
  visibleItems: visibleRankedTracks
} = useVirtualRows(rankedTracks, {
  root: pageRoot,
  list: trackVirtualList,
  rowHeight: songRowHeight
})
const activeMeta = computed(() => {
  if (viewType.value === 'liked') {
    return {
      title: '我喜欢的音乐',
      kicker: '我的音乐',
      description: '收藏过的歌曲会聚合在这里，换设备前也能保留本地记录。',
      emptyTitle: '还没有喜欢的歌曲',
      emptyDescription: '在播放栏点击爱心后，歌曲会出现在这里。',
      icon: Heart
    }
  }

  if (viewType.value === 'recent') {
    return {
      title: '最近播放',
      kicker: '我的音乐',
      description: '按播放时间倒序记录最近听过的歌曲。',
      emptyTitle: '还没有播放记录',
      emptyDescription: '播放任意歌曲后，这里会自动更新。',
      icon: History
    }
  }

  return {
    title: '本地与下载',
    kicker: '我的音乐',
    description: '导入本地音频文件后可直接在播放器里播放。',
    emptyTitle: '还没有本地歌曲',
    emptyDescription: '选择电脑里的音频文件，立即加入本地列表。',
    icon: CloudDownload
  }
})
const showDownloadSync = computed(() => isLocalView.value && auth.state.isLoggedIn)
// Phones play from the row above the list; desktop keeps its header button.
const showPlayAllAction = computed(() => !isMobileLibrary.value && !isLikedView.value)
// An empty phone list offers import from its empty state instead.
const showImportAction = computed(() => isLocalView.value && (!isMobileLibrary.value || tracks.value.length > 0))
const showLibraryStats = computed(() => !isMobileLibrary.value && !isLikedView.value)
const showLibraryActions = computed(
  () => showImportAction.value || showDownloadSync.value || showPlayAllAction.value
)
const accountLikedPlaylist = computed(() =>
  isMobileLibrary.value && isLikedView.value && auth.state.isLoggedIn && !auth.isGuest.value
    ? findAccountLikedPlaylist(library.state.createdPlaylists)
    : null
)
const emptyDescription = computed(() =>
  isMobileLibrary.value && isLocalView.value
    ? '选择设备里的音频文件，立即加入本地列表。'
    : activeMeta.value.emptyDescription
)

const { playAll: playAllTracks, playTrack } = useQueuePlayback({
  queue: rankedTracks,
  queueSource: () => ({ type: 'library', id: viewType.value }),
  message,
  emptyMessage: '当前列表暂无可播放歌曲',
  errorMessage: '当前歌曲暂无可播放链接'
})

watch(
  () => [viewType.value, auth.state.isLoggedIn],
  ([type, loggedIn]) => {
    if (type === 'local' && loggedIn) {
      syncDownloadedSongs()
    }
  },
  { immediate: true }
)

watch(viewType, () => {
  nextTick(updateLibraryVirtualRange)
})

async function toggleTrackLike(track) {
  const id = String(track.id)
  if (pendingLikes.value.has(id)) return
  pendingLikes.value.add(id)
  const liked = library.toggleLikedTrack(track)
  try {
    if (auth.userId.value && (/^\d+$/.test(id) || /^[a-f0-9]{32}$/i.test(id))) {
      await updateSongLikeStateData({ id: track.id, uid: auth.userId.value, like: liked })
    }
    message.success(liked ? '已添加到我喜欢的音乐' : '已取消喜欢')
  } catch (error) {
    console.warn('Failed to sync library track like state:', error)
    message.warning('云端喜欢状态同步失败，已保留本地记录')
  } finally {
    pendingLikes.value.delete(id)
  }
}

function handleTrackMenu(action, track) {
  if (action === 'play') {
    playTrack(track)
  } else if (action === 'queue') {
    player.appendToQueue(track)
    message.success('已加入播放队列')
  }
}

function openLocalPicker() {
  fileInput.value?.click()
}

async function syncDownloadedSongs() {
  if (!showDownloadSync.value || downloadSyncLoading.value) {
    return
  }

  downloadSyncLoading.value = true

  try {
    const downloadedTracks = await getDownloadedSongsData({ limit: 100, offset: 0 })
    const addedTracks = library.addLocalTracks(
      downloadedTracks.map((track) => ({
        ...track,
        source: '下载记录'
      }))
    )

    if (addedTracks.length) {
      message.success(`已同步 ${addedTracks.length} 首下载歌曲`)
    }
  } catch (error) {
    console.warn('Failed to sync downloaded songs:', error)
    message.warning('下载歌曲同步失败')
  } finally {
    downloadSyncLoading.value = false
  }
}

function handleLocalFiles(event) {
  const addedTracks = library.addLocalFiles(event.target.files)

  if (addedTracks.length) {
    message.success(`已导入 ${addedTracks.length} 首本地歌曲`)
  } else {
    message.warning('没有可导入的音频文件')
  }

  event.target.value = ''
}
</script>
