import { getDefaultPagePath, isPhoneViewport } from './defaultPage'

const PodcastView = () => import('../views/PodcastView.vue')

export const routes = [
  { path: '/', redirect: getDefaultPagePath },
  {
    path: '/space', name: 'space',
    component: () => import('../views/SpaceView.vue'),
    meta: { title: '声境音乐馆', environment: '3d' }
  },
  {
    path: '/home',
    name: 'home',
    component: () => import('../views/HomeView.vue'),
    meta: { title: '音乐流', icon: 'House', keepAlive: true },
    beforeEnter: to => getDefaultPagePath() === '/home'
      ? true
      : { path: getDefaultPagePath(), query: to.query, hash: to.hash, replace: true },
  },
  {
    path: '/player',
    name: 'player',
    component: () => import('../components/FullScreenPlayer.vue'),
    meta: { title: '正在播放', fullPlayer: true }
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('../views/SearchView.vue'),
    meta: { title: '搜索', icon: 'Search', detail: true }
  },
  {
    path: '/search/:keyword',
    redirect: to => ({ name: 'search', query: { keyword: to.params.keyword } })
  },
  {
    path: '/discover/:tab?',
    name: 'discover',
    component: () => import('../views/DiscoverView.vue'),
    meta: { title: '发现音乐', keepAlive: true }
  },
  {
    path: '/fm',
    redirect: '/home'
  },
  {
    path: '/podcast',
    name: 'podcast',
    component: PodcastView,
    meta: { title: '电台', icon: 'RadioTower', keepAlive: true }
  },
  {
    path: '/podcast/rank',
    name: 'podcast-rank',
    component: PodcastView,
    meta: { title: '电台榜单', icon: 'RadioTower', keepAlive: true }
  },
  {
    path: '/podcast/sleep',
    name: 'podcast-sleep',
    component: PodcastView,
    meta: { title: '乐库电台', icon: 'RadioTower', keepAlive: true }
  },
  {
    path: '/podcast/radio',
    name: 'podcast-radio',
    component: PodcastView,
    meta: { title: '全部电台', icon: 'RadioTower', keepAlive: true }
  },
  {
    path: '/podcast/:id',
    name: 'podcast-detail',
    component: () => import('../views/PodcastDetailView.vue'),
    meta: { title: '电台详情', icon: 'RadioTower', detail: true, coverDetail: true }
  },
  {
    path: '/mv',
    name: 'video',
    alias: '/video',
    component: () => import('../views/VideoView.vue'),
    meta: { title: '视频', icon: 'Video' }
  },
  {
    path: '/kugou-mv/:id?',
    name: 'kugou-video',
    component: () => import('../views/VideoView.vue'),
    meta: { title: '酷狗 MV', icon: 'Video', mvPlatform: 'kugou' }
  },
  {
    path: '/friends',
    name: 'friends',
    component: () => import('../views/SimpleView.vue'),
    meta: { title: '朋友', icon: 'Users' }
  },
  {
    // Phone-only account hub; larger layouts keep the sidebar library pages.
    path: '/library',
    name: 'library-home',
    component: () => import('../views/LibraryHomeView.vue'),
    meta: { title: '我的', icon: 'UserRound', keepAlive: true },
    beforeEnter: to => isPhoneViewport()
      ? true
      : { path: '/library/liked', query: to.query, hash: to.hash, replace: true },
  },
  {
    path: '/library/:type',
    name: 'library',
    component: () => import('../views/LibraryView.vue'),
    meta: { title: '我的音乐', icon: 'Music' }
  },
  {
    path: '/playlist/:id',
    name: 'playlist',
    component: () => import('../views/PlaylistDetailView.vue'),
    meta: { title: '歌单', icon: 'ListMusic', detail: true, coverDetail: true }
  },
  {
    path: '/album/:id',
    name: 'album',
    component: () => import('../views/AlbumDetailView.vue'),
    meta: { title: '专辑', icon: 'Disc3', detail: true }
  },
  {
    path: '/artist/:id',
    name: 'artist',
    component: () => import('../views/ArtistDetailView.vue'),
    meta: { title: '歌手', icon: 'User', detail: true, coverDetail: true }
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('../views/SettingsView.vue'),
    meta: { title: '设置', icon: 'Settings' }
  },
  {
    path: '/desktop-lyrics',
    name: 'desktop-lyrics',
    component: () => import('../views/DesktopLyricsView.vue'),
    meta: { title: '桌面歌词', desktopLyrics: true }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
    meta: { title: '页面不存在' }
  }
]
