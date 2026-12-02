import { onBeforeUnmount, watch } from 'vue'
import { recommendedSingles } from '../data/music'
import { getMusicFeedData } from '../services/netease'
import { usePlayerStore } from '../stores/player'
import { PLAYBACK_ERROR_CODES } from '../utils/playbackError'

export function useMobileListen({
  enabled,
  player = usePlayerStore(),
  loadSongs = () => getMusicFeedData({ limit: 80 }),
}) {
  let pending = null
  let disposed = false
  let waitingForGesture = false

  function clearGestureRetry() {
    waitingForGesture = false
    document.removeEventListener('pointerup', retryAfterGesture, true)
    document.removeEventListener('keydown', retryAfterGesture, true)
  }

  function retryAfterGesture(event) {
    if (!waitingForGesture || !enabled.value || player.state.isLoading) return
    // Transport buttons already handle playback; do not toggle them twice.
    if (event.target?.closest?.('button, a, input, textarea, select, [role="button"], [role="slider"]')) return
    if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.metaKey || event.altKey)) return
    void start()
  }

  async function play() {
    if (player.state.isPlaying || player.state.isLoading) return true
    if (player.state.currentTrack?.id) return player.togglePlay()

    if (!player.state.queue.length) {
      let songs = recommendedSingles
      try {
        const data = await loadSongs()
        if (data?.songs?.length) songs = data.songs
      } catch (error) {
        console.warn('Listen recommendations unavailable; retaining local recommendations.', error)
      }
      if (disposed || !enabled.value) return false
      // A song selected while recommendations load takes precedence.
      if (!player.state.currentTrack?.id && !player.state.queue.length) {
        player.setQueue(songs, { type: 'home-music', id: 'daily', label: '随听' })
      }
    }

    if (disposed || !enabled.value) return false
    if (player.state.isPlaying || player.state.isLoading) return true
    return player.togglePlay()
  }

  function start() {
    if (disposed) return Promise.resolve(false)
    if (pending) return pending
    clearGestureRetry()
    pending = play().then(played => {
      if (!played && !disposed && enabled.value && player.state.error?.code === PLAYBACK_ERROR_CODES.AUTOPLAY_BLOCKED) {
        waitingForGesture = true
        document.addEventListener('pointerup', retryAfterGesture, true)
        document.addEventListener('keydown', retryAfterGesture, true)
      }
      return played
    }).finally(() => { pending = null })
    return pending
  }

  watch(enabled, active => {
    if (!active) clearGestureRetry()
  }, { immediate: true })
  watch(() => player.state.isPlaying, playing => {
    if (playing) clearGestureRetry()
  })
  onBeforeUnmount(() => {
    disposed = true
    clearGestureRetry()
  })

  return { start }
}
