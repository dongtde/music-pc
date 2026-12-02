<template>
  <header
    class="topbar"
    ref="topbarRoot"
    :class="{
      'topbar--search-page': isMobileSearchPage,
      'topbar--detail': isMobileDetail,
      'topbar--settings': isMobile && route.name === 'settings',
      'topbar--library': isMobile && route.name === 'library-home',
      'topbar--playlist': isMobilePlaylist,
      'topbar--playlist-title-visible': isMobilePlaylist && currentPlaylistHeader.visible,
      'topbar--playlist-collapsed': isMobilePlaylist && currentPlaylistHeader.collapsed,
    }"
    :style="playlistHeaderStyle"
  >
    <div v-if="isMobile && !isMobileSearchPage" class="mobile-topbar-title" :aria-hidden="isMobilePlaylist && !currentPlaylistHeader.visible">
      <h1 v-if="isMobilePlaylist">
        <OverflowMarquee :text="currentPlaylistHeader.title || mobilePageTitle" :active="currentPlaylistHeader.visible" />
      </h1>
      <h1 v-else>{{ isMobileDetail ? mobilePageTitle : '澜音' }}</h1>
    </div>
    <div v-if="!isMobileSearchPage" class="history-actions">
      <button type="button" title="后退" aria-label="后退" @click="goBack"><ArrowLeft v-if="isMobile && route.name === 'settings'" :size="24" /><ChevronLeft v-else :size="20" /></button>
      <button type="button" title="前进" aria-label="前进" @click="router.forward()"><ChevronRight :size="20" /></button>
    </div>

    <div
      v-if="!isMobilePlaylist && !(isMobile && route.name === 'settings')"
      ref="searchWrap"
      class="top-search"
      :class="{ 'top-search--open': !isMobile && searchExpanded }"
      @focusout="handleSearchFocusOut"
      @pointerdown.capture="handleSearchPointerDown"
    >
      <button v-if="isMobile && !isMobileSearchPage" class="mobile-search-trigger" type="button" aria-label="打开搜索" @click="openMobileSearch">
        <Search :size="18" />
        <span>{{ searchPlaceholder }}</span>
      </button>
      <div v-else class="search-content" :style="isMobileSearchPage ? searchViewportStyle : undefined">
      <n-input
        ref="searchInput"
        aria-label="搜索音乐、歌手或专辑"
        v-model:value="searchKeyword"
        round
        clearable
        :placeholder="searchPlaceholder"
        class="search-input"
        @focus="openSearchPanel"
        @clear="clearSearch"
        @keydown.enter.prevent="submitSearch()"
        @keydown.esc.prevent="closeMobileSearch"
      >
        <template #prefix>
          <Search :size="18" />
        </template>
      </n-input>
      <button v-if="isMobileSearchPage" class="mobile-search-cancel" type="button" @pointerdown.prevent @click="closeMobileSearch">取消</button>

      <Transition name="search-panel" :css="!isMobile" @after-leave="handleSearchPanelAfterLeave">
        <div v-if="isMobileSearchPage || searchPanelVisible" class="search-panel" @pointerdown="handlePanelPointerDown">
        <section v-if="!trimmedKeyword && !searchedKeyword" class="search-section search-section--default">
          <div v-if="searchHistory.length" class="search-history-block">
            <header class="search-section__head search-section__head--controls">
              <strong>历史搜索</strong>
              <button
                type="button"
                class="mini-action search-history-clear"
                aria-label="清空历史搜索"
                @click="clearSearchHistory"
              >
                <Trash2 :size="14" />
              </button>
            </header>
            <div class="search-history-list">
              <button
                v-for="item in searchHistory"
                :key="item"
                class="search-history-item"
                type="button"
                @click="pickKeyword(item)"
              >
                <Clock3 :size="14" />
                <span>{{ item }}</span>
              </button>
            </div>
          </div>
          <header class="search-section__head">
            <strong>热门搜索</strong>
          </header>
          <div class="hot-search-list">
            <button
              v-for="(item, index) in hotKeywords"
              :key="item.id"
              class="hot-search-item"
              type="button"
              @click="pickKeyword(item.keyword)"
            >
              <span :class="{ hot: index < 3 }">{{ index + 1 }}</span>
              <div>
                <strong>{{ item.keyword }}</strong>
              </div>
            </button>
          </div>
        </section>

        <section v-else-if="trimmedKeyword && !searchedKeyword" class="search-section">
          <header class="search-section__head">
            <strong>搜索建议</strong>
            <small>按 Enter 搜索“{{ trimmedKeyword }}”</small>
          </header>
          <div v-if="suggestLoading" class="search-empty">
            <Loader2 class="spin" :size="18" />
            <span>正在获取联想</span>
          </div>
          <template v-else>
            <button class="search-all-button" type="button" @click="submitSearch(trimmedKeyword)">
              <Search :size="16" />
              <span>搜索 “{{ trimmedKeyword }}”</span>
            </button>
            <div v-if="keywordSuggestions.length" class="keyword-suggest-list">
              <button
                v-for="item in keywordSuggestions"
                :key="item.id"
                type="button"
                @click="pickKeyword(item.title)"
              >
                <img
                  v-if="item.iconUrl"
                  :src="item.iconUrl"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <Search v-else :size="15" />
                <span>{{ item.title }}</span>
                <small>{{ item.subtitle }}</small>
              </button>
            </div>
            <div v-if="suggestMatches.length" class="suggest-chip-row">
              <button
                v-for="item in suggestMatches"
                :key="item.id"
                type="button"
                @click="pickKeyword(item.title)"
              >
                {{ item.title }}
              </button>
            </div>
            <SearchGroup title="单曲" :items="suggestions.songs" @select="handleSuggestionSelect" />
            <SearchGroup title="歌手" :items="suggestions.artists" @select="handleSuggestionSelect" />
            <SearchGroup title="专辑" :items="suggestions.albums" @select="handleSuggestionSelect" />
            <SearchGroup title="歌单" :items="suggestions.playlists" @select="handleSuggestionSelect" />
            <div v-if="!hasSuggestions" class="search-empty">
              <span>暂时没有联想结果</span>
            </div>
          </template>
        </section>

        <section v-else class="search-section search-section--results">
          <header class="search-section__head">
            <strong>搜索结果</strong>
            <small>{{ resultTotal ? `${resultTotal} 个结果` : `“${searchedKeyword}”` }}</small>
          </header>
          <nav class="search-tabs" aria-label="搜索分类">
            <button
              v-for="tab in searchTabs"
              :key="tab.type"
              type="button"
              :class="{ active: activeSearchType === tab.type }"
              @click="switchSearchType(tab.type)"
            >
              <component :is="tab.icon" :size="15" />
              <span>{{ tab.label }}</span>
            </button>
          </nav>
          <div v-if="resultLoading" class="search-empty">
            <Loader2 class="spin" :size="18" />
            <span>正在搜索</span>
          </div>
          <div v-else-if="!searchResults.length" class="search-empty">
            <span>没有找到相关内容</span>
          </div>
          <div v-else-if="activeSearchType === 1" class="search-song-result-list">
            <SongListRow
              v-for="item in searchResults"
              :key="`song-${item.id}`"
              :track="item"
              compact
              :queue-layout="isMobileSearchPage"
              :show-play-icon="!isMobileSearchPage"
              @play="handleSearchSongPlay"
            />
          </div>
          <div v-else class="search-result-list">
            <button
              v-for="item in searchResults"
              :key="`${activeSearchType}-${item.id}`"
              class="search-result-row"
              type="button"
              @click="handleResultSelect(item)"
            >
              <span class="search-cover">
                <img
                  v-if="item.coverUrl"
                  :src="item.coverUrl"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  @load="prepareSearchArtistCover(item)"
                />
                <component v-else :is="activeTabIcon" :size="18" />
              </span>
              <div>
                <strong>{{ item.title || item.name }}</strong>
                <small>{{ getResultSubtitle(item) }}</small>
              </div>
            </button>
          </div>
        </section>
        </div>
      </Transition>
        </div>
    </div>

    <EnvironmentSwitch v-if="props.showEnvironmentSwitch && !isMobileSearchPage && !isMobileDetail && !(isMobile && route.name === 'library-home')" :icon-only="isMobile" />
    <div
      class="topbar__spacer"
      :class="{ 'topbar__spacer--search-active': searchExpanded }"
      @pointerdown="handleTopbarSpacerPointerDown"
    />
    <button
      class="icon-button"
      type="button"
      title="消息"
      aria-label="消息"
      @click="featureModalVisible = true"
    >
      <Mail :size="18" />
    </button>
    <button
      class="icon-button"
      type="button"
      :title="theme.state.mode === 'dark' ? '切换浅色主题' : '切换深色主题'"
      :aria-label="theme.state.mode === 'dark' ? '切换浅色主题' : '切换深色主题'"
      @click="theme.toggleTheme"
    >
      <Sun v-if="theme.state.mode === 'dark'" :size="18" />
      <Moon v-else :size="18" />
    </button>
    <router-link v-if="!isMobile || route.name === 'library-home'" class="icon-button topbar-mobile-settings" to="/settings" title="设置" aria-label="设置">
      <Settings :size="isMobile ? 22 : 18" />
    </router-link>
    <WindowControls class="topbar__window-controls" />

    <n-modal
      v-model:show="featureModalVisible"
      preset="card"
      class="feature-modal"
      :bordered="false"
      :mask-closable="true"
      transform-origin="center"
    >
      <template #header>
        <div class="feature-modal__title">
          <span>项目功能总览</span>
          <small>当前版本已经开发的主要能力</small>
        </div>
      </template>

      <section class="feature-modal__intro">
        <strong>澜音音乐播放器</strong>
        <p>基于 Vue 3、Vite 和 Electron 构建的桌面音乐应用，覆盖发现、搜索、播放、账号与桌面体验。</p>
      </section>

      <div class="feature-modal__grid">
        <article
          v-for="section in featureModalSections"
          :key="section.title"
          class="feature-modal__section"
        >
          <header>
            <span class="feature-modal__icon" aria-hidden="true">
              <component :is="section.icon" :size="17" />
            </span>
            <strong>{{ section.title }}</strong>
          </header>
          <ul>
            <li v-for="item in section.items" :key="item">{{ item }}</li>
          </ul>
        </article>
      </div>

      <template #footer>
        <div class="feature-modal__footer">
          <span>后续功能可以继续补充到这里，作为项目进度入口。</span>
          <button type="button" class="feature-modal__close" @click="featureModalVisible = false">
            知道了
          </button>
        </div>
      </template>
    </n-modal>
  </header>
</template>

<script setup>
import { computed, defineComponent, h, nextTick, onActivated, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Flame,
  Clock3,
  ListMusic,
  Loader2,
  Mail,
  Moon,
  Music,
  Search,
  Settings,
  Sun,
  Trash2,
  User,
  Video
} from 'lucide-vue-next'
import { useMessage } from 'naive-ui'
import SongListRow from './SongListRow.vue'
import OverflowMarquee from './OverflowMarquee.vue'
import WindowControls from './WindowControls.vue'
import EnvironmentSwitch from './EnvironmentSwitch.vue'
import {
  useSearchBoot,
  useSearchHistory,
  useSearchSuggestions
} from '../composables/useSearch'
import { getSearchResultData } from '../services/netease'
import { usePlayerStore } from '../stores/player'
import { useThemeStore } from '../stores/theme'
import { prepareArtistCover } from '../utils/artistPreview'
import { getPlaybackErrorDisplay } from '../utils/playbackError'
import { isAbortError } from '../utils/request'
import { useResponsiveLayout } from '../composables/useResponsiveLayout'
import { useDetailBackContrast } from '../composables/useDetailBackContrast'

const props = defineProps({
  back: { type: Function, default: null },
  showEnvironmentSwitch: { type: Boolean, default: false },
  playlistHeader: {
    type: Object,
    default: () => ({ title: '', progress: 0, visible: false, collapsed: false })
  }
})

const SearchGroup = defineComponent({
  name: 'SearchGroup',
  props: {
    title: { type: String, required: true },
    items: { type: Array, default: () => [] }
  },
  emits: ['select'],
  setup(props, { emit }) {
    return () => props.items.length
      ? h('div', { class: 'suggest-group' }, [
          h('strong', { class: 'suggest-group__title' }, props.title),
          ...props.items.map((item) =>
            h('button', {
              key: `${item.type}-${item.id}`,
              class: 'suggest-row',
              type: 'button',
              onClick: () => emit('select', item)
            }, [
              h('span', { class: 'suggest-row__dot' }),
              h('span', { class: 'suggest-row__main' }, item.title || item.name),
              h('small', item.artist || item.subtitle || item.album || '')
            ])
          )
        ])
      : null
  }
})

const SEARCH_INPUT_TRANSITION_MS = 320
const SEARCH_PANEL_LEAVE_MS = 220

const searchTabs = [
  { label: '单曲', type: 1, icon: Music },
  { label: '歌手', type: 100, icon: User },
  { label: '专辑', type: 10, icon: Disc3 },
  { label: '歌单', type: 1000, icon: ListMusic },
  { label: '用户', type: 1002, icon: User },
  { label: 'MV', type: 1004, icon: Video }
]

const featureModalSections = [
  {
    title: '发现与搜索',
    icon: Search,
    items: [
      '首页音乐流、视频流和热门内容推荐',
      '搜索历史、热门搜索、联想建议和分类结果',
      '发现页推荐、歌单、榜单、新歌、歌手与专辑'
    ]
  },
  {
    title: '播放体验',
    icon: Music,
    items: [
      '底部播放器、播放队列、播放模式和音质切换',
      '歌词滚动、全屏播放、弹幕开关与评论入口',
      '播放进度、音量控制、视觉效果和状态缓存'
    ]
  },
  {
    title: '内容详情',
    icon: ListMusic,
    items: [
      '歌单、专辑、歌手详情页',
      '歌曲评论、MV 评论和分页加载',
      'MV / 视频播放与酷狗 MV 通道'
    ]
  },
  {
    title: '账号与资料库',
    icon: User,
    items: [
      '扫码登录、验证码登录和账号资料展示',
      '喜欢、最近播放、本地与下载入口',
      '用户创建歌单、收藏歌单同步与新建歌单'
    ]
  },
  {
    title: '桌面与应用能力',
    icon: Settings,
    items: [
      'Electron 桌面窗口控制、任务栏控制和接口代理',
      '桌面歌词独立窗口与沉浸式首页布局',
      '深浅色主题切换、PWA、Service Worker 和更新提示'
    ]
  }
]

const theme = useThemeStore()
const player = usePlayerStore()
const router = useRouter()
const route = useRoute()
const message = useMessage()
const { isMobile2D: isMobile } = useResponsiveLayout()
const isMobileSearchPage = computed(() => isMobile.value && route.name === 'search')
const isMobileDetail = computed(() => isMobile.value && /^\/(playlist|album|artist|settings|library\/[^/]+|podcast\/[^/]+|kugou-mv)(\/|$)/.test(route.path) && !['/podcast/rank', '/podcast/sleep', '/podcast/radio'].includes(route.path))
const isMobilePlaylist = computed(() => isMobile.value && Boolean(route.meta.coverDetail))
const currentPlaylistHeader = computed(() => props.playlistHeader?.path === route.path
  ? props.playlistHeader
  : { title: '', progress: 0, visible: false, collapsed: false })
const topbarRoot = ref(null)
const backContrastStyle = useDetailBackContrast(
  topbarRoot,
  isMobilePlaylist,
  () => currentPlaylistHeader.value.coverUrl,
  () => currentPlaylistHeader.value.progress ?? 0
)
const playlistHeaderStyle = computed(() => {
  if (!isMobilePlaylist.value) return undefined
  const progress = currentPlaylistHeader.value.progress ?? (currentPlaylistHeader.value.visible ? 1 : 0)
  return { '--playlist-header-opacity': Math.max(0, Math.min(1, progress)), ...backContrastStyle.value }
})
const LIBRARY_PAGE_TITLES = { liked: '我喜欢的音乐', recent: '最近播放', local: '本地与下载' }
const mobilePageTitle = computed(() => {
  const root = route.path.split('/')[1]
  if (root === 'library') return LIBRARY_PAGE_TITLES[route.params.type] || '我的'
  return { home: '现在就听', search: '搜索', discover: '发现', podcast: '电台', mv: '视频', video: '视频', settings: '设置', playlist: '歌单', album: '专辑', artist: '歌手', 'kugou-mv': '视频', friends: '朋友' }[root] || route.meta.title || '现在就听'
})

function goBack() {
  if (props.back) {
    props.back()
  } else if (isMobile.value && route.name === 'library' && !router.options.history.state.back) {
    // A list page opened directly has no in-app page to go back to.
    void router.replace('/library')
  } else {
    router.back()
  }
}

function openMobileSearch() {
  void router.push({ name: 'search' })
}
const searchInput = ref(null)
const searchWrap = ref(null)
const featureModalVisible = ref(false)
const searchExpanded = ref(false)
const searchViewportStyle = ref(null)
const searchPanelVisible = ref(false)

function openSearchRoute() {
  if (isMobile.value) {
    loadSearchHistory()
    updateSearchViewport()
    return
  }
  openSearchPanel()
  nextTick(() => searchInput.value?.focus())
}
const searchKeyword = ref('')
const searchedKeyword = ref('')
const activeSearchType = ref(1)
const searchResults = ref([])
const resultTotal = ref(0)
const resultLoading = ref(false)
let resultRequestId = 0
let resultController = null
let searchPanelTimer = 0
let searchPanelCloseTimer = 0
let searchPanelLeaving = false
let searchPointerDownInside = false

const trimmedKeyword = computed(() => searchKeyword.value.trim())
const { defaultKeyword, hotKeywords, loadSearchBoot } = useSearchBoot({ hotLimit: 10 })
const {
  clearSearchHistory,
  loadSearchHistory,
  rememberSearchHistory,
  searchHistory
} = useSearchHistory()
const { suggestions, suggestLoading } = useSearchSuggestions(trimmedKeyword)
const keywordSuggestions = computed(() => suggestions.value.keywordSuggestions.slice(0, 10))
const suggestMatches = computed(() => suggestions.value.matches.slice(0, 6))
const hasSuggestions = computed(() =>
  Boolean(
    keywordSuggestions.value.length ||
    suggestMatches.value.length ||
    suggestions.value.songs.length ||
    suggestions.value.artists.length ||
    suggestions.value.albums.length ||
    suggestions.value.playlists.length
  )
)
const searchPlaceholder = computed(() =>
  defaultKeyword.value ? `搜索 ${defaultKeyword.value}` : '搜索音乐、歌手、歌词、用户'
)
const activeTabIcon = computed(() =>
  searchTabs.find((tab) => tab.type === activeSearchType.value)?.icon ?? Search
)

watch(trimmedKeyword, (keyword) => {
  if (keyword === searchedKeyword.value) return
  searchedKeyword.value = ''

  if (!keyword) {
    cancelResultRequest()
  }
})

watch([() => route.name, isMobile], ([name]) => {
  if (name === 'search') openSearchRoute()
}, { immediate: true })

watch(() => route.name === 'search' ? route.query.keyword : undefined, (keyword) => {
  if (typeof keyword !== 'string' || !keyword.trim()) return
  const query = keyword.trim()
  if (query === searchKeyword.value) return

  searchKeyword.value = query
  nextTick(() => {
    if (route.name !== 'search' || searchKeyword.value !== query) return
    searchedKeyword.value = query
    activeSearchType.value = 1
    loadResults()
  })
}, { immediate: true })

watch(() => router.currentRoute.value.fullPath, () => {
  if (!isMobile.value && router.currentRoute.value.name !== 'search') closeSearchPanel()
})

function updateSearchViewport() {
  if (!isMobileSearchPage.value) return
  const viewport = window.visualViewport
  searchViewportStyle.value = {
    '--search-viewport-height': `${viewport?.height || window.innerHeight}px`,
    '--search-viewport-top': `${viewport?.offsetTop || 0}px`,
  }
}

function closeMobileSearch() {
  if (route.name === 'search') {
    if (props.back) props.back()
    else if (router.options.history.state.back) router.back()
    else void router.replace('/home')
    return
  }

  closeSearchPanel()
  searchInput.value?.blur()
}

function handlePanelPointerDown(event) {
  if (event.pointerType !== 'touch') event.preventDefault()
}

onMounted(() => {
  loadSearchBoot()
  document.addEventListener('pointerdown', handleOutsideClick)
  updateSearchViewport()
  window.visualViewport?.addEventListener('resize', updateSearchViewport)
  window.visualViewport?.addEventListener('scroll', updateSearchViewport)
})

onActivated(() => {
  if (route.name === 'search') openSearchRoute()
})

onUnmounted(() => {
  cancelResultRequest()
  window.clearTimeout(searchPanelTimer)
  window.clearTimeout(searchPanelCloseTimer)
  document.removeEventListener('pointerdown', handleOutsideClick)
  window.visualViewport?.removeEventListener('resize', updateSearchViewport)
  window.visualViewport?.removeEventListener('scroll', updateSearchViewport)
})

function openSearchPanel() {
  if (isMobile.value) return
  if (searchPanelVisible.value) {
    return
  }

  loadSearchHistory()

  if (searchPanelLeaving) {
    window.clearTimeout(searchPanelCloseTimer)
    searchPanelCloseTimer = 0
    searchPanelLeaving = false
    searchPanelVisible.value = true
    return
  }

  if (searchPanelTimer) {
    return
  }

  if (searchExpanded.value) {
    searchPanelVisible.value = true
    return
  }

  searchExpanded.value = true
  searchPanelTimer = window.setTimeout(() => {
    searchPanelVisible.value = true
    searchPanelTimer = 0
  }, SEARCH_INPUT_TRANSITION_MS)
}

function closeSearchPanel() {
  if (isMobile.value) return
  window.clearTimeout(searchPanelTimer)
  searchPanelTimer = 0

  if (searchPanelVisible.value) {
    searchPanelLeaving = true
    searchPanelVisible.value = false
    window.clearTimeout(searchPanelCloseTimer)
    searchPanelCloseTimer = window.setTimeout(finishSearchPanelClose, SEARCH_PANEL_LEAVE_MS)
    return
  }

  if (searchPanelLeaving) {
    return
  }

  searchExpanded.value = false
}

function handleSearchPanelAfterLeave() {
  if (isMobile.value || searchPanelCloseTimer) {
    return
  }

  finishSearchPanelClose()
}

function finishSearchPanelClose() {
  window.clearTimeout(searchPanelCloseTimer)
  searchPanelCloseTimer = 0
  searchPanelLeaving = false

  if (!searchPanelVisible.value) {
    searchExpanded.value = false
  }
}

function handleSearchPointerDown() {
  searchPointerDownInside = true
  window.setTimeout(() => {
    searchPointerDownInside = false
  }, 0)
}

function handleSearchFocusOut(event) {
  if (isMobile.value) return
  const relatedTarget = event.relatedTarget

  if (
    searchPointerDownInside ||
    (relatedTarget instanceof Element && searchWrap.value?.contains(relatedTarget))
  ) {
    return
  }

  window.requestAnimationFrame(() => {
    const activeElement = document.activeElement

    if (activeElement instanceof Element && searchWrap.value?.contains(activeElement)) {
      return
    }

    closeSearchPanel()
  })
}

function clearSearch() {
  cancelResultRequest()
  searchKeyword.value = ''
  searchedKeyword.value = ''
  searchResults.value = []
  resultTotal.value = 0

  if (route.name === 'search' && route.query.keyword) {
    void router.replace({ name: 'search' })
  }
}

function pickKeyword(keyword) {
  searchKeyword.value = keyword
  submitSearch(keyword)
}

function submitSearch(keyword = trimmedKeyword.value || defaultKeyword.value) {
  const query = String(keyword ?? '').trim()

  if (!query) {
    return
  }

  rememberSearchHistory(query)
  openSearchPanel()
  searchKeyword.value = query
  searchedKeyword.value = query
  activeSearchType.value = 1

  if (route.name === 'search') {
    if (route.query.keyword !== query) {
      void router.replace({ name: 'search', query: { ...route.query, keyword: query } })
    }
  } else {
    void router.push({ name: 'search', query: { keyword: query } })
  }

  loadResults()
}

function switchSearchType(type) {
  if (activeSearchType.value === type) {
    return
  }

  activeSearchType.value = type
  loadResults()
}

async function loadResults() {
  const query = searchedKeyword.value

  if (!query) {
    return
  }

  cancelResultRequest()
  const requestId = ++resultRequestId
  const controller = new AbortController()
  resultController = controller
  resultLoading.value = true

  try {
    const data = await getSearchResultData({
      keyword: query,
      type: activeSearchType.value,
      limit: activeSearchType.value === 1 ? 30 : 20
    }, {
      signal: controller.signal
    })

    if (requestId !== resultRequestId || controller.signal.aborted) {
      return
    }

    searchResults.value = data.items
    resultTotal.value = data.total
  } catch (error) {
    if (isAbortError(error)) {
      return
    }

    if (requestId === resultRequestId) {
      searchResults.value = []
      resultTotal.value = 0
      message.error('搜索失败，请稍后再试')
    }
  } finally {
    if (resultController === controller) {
      resultController = null
    }

    if (requestId === resultRequestId && !controller.signal.aborted) {
      resultLoading.value = false
    }
  }
}

function cancelResultRequest() {
  resultRequestId += 1

  if (!resultController) {
    return
  }

  resultController.abort()
  resultController = null
  resultLoading.value = false
}

function prepareSearchArtistCover(item) {
  if (item.type !== 'artist' || !item.coverUrl || !item.to) return
  prepareArtistCover({ id: router.resolve(item.to).params.id, coverUrl: item.coverUrl })
}

function closeSearchBeforeNavigation() {
  if (!isMobile.value || route.name !== 'search') closeSearchPanel()
}

function handleSuggestionSelect(item) {
  if (item.type === 'song') {
    playSong(item, suggestions.value.songs)
    return
  }

  if (item.to) {
    prepareSearchArtistCover(item)
    closeSearchBeforeNavigation()
    router.push(item.to)
    return
  }

  pickKeyword(item.title || item.name)
}

function handleResultSelect(item) {
  if (item.to) {
    prepareSearchArtistCover(item)
    closeSearchBeforeNavigation()
    router.push(item.to)
    return
  }

  searchKeyword.value = item.title || item.name
  submitSearch(searchKeyword.value)
}

function handleSearchSongPlay(song) {
  playSong(song, searchResults.value)
}

async function playSong(song, queue = []) {
  const played = await player.playTrack(song)
  if (played) {
    player.appendToQueue(song, { type: 'topbar-search', id: searchKeyword.value })
  }

  if (!played) {
    message.error(getPlaybackErrorDisplay(player.state.error, '当前歌曲暂无可播放链接'))
  }
}

function getResultSubtitle(item) {
  if (activeSearchType.value === 1) {
    return [item.artist, item.album, item.duration].filter(Boolean).join(' · ')
  }

  return item.subtitle || ''
}

function handleOutsideClick(event) {
  if (isMobile.value) return
  const target = event.target

  if (!(target instanceof Element)) {
    return
  }

  if (searchWrap.value?.contains(target)) {
    return
  }

  closeSearchPanel()
}

function handleTopbarSpacerPointerDown(event) {
  if (event.button !== 0) {
    return
  }

  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur()
  }

  closeSearchPanel()
}
</script>
