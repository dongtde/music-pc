import { computed, onBeforeUnmount, shallowRef } from 'vue'
import { loadRouteLocation } from 'vue-router'
import { getDefaultPagePath } from '../router/defaultPage'

const BACKGROUND_STATE_KEY = 'fullPlayerBackground'
const ROUTER_STATE_KEYS = ['back', 'current', 'forward', 'position', 'replaced', 'scroll']

export function useFullPlayerRoute(router) {
  const backgroundRoute = shallowRef(router.currentRoute.value)
  const open = computed(() => Boolean(router.currentRoute.value.meta.fullPlayer))
  const pageRoute = computed(() => open.value ? backgroundRoute.value : router.currentRoute.value)
  let backgroundRequest = 0

  function isBackgroundRoute(route) {
    return route?.name && !route.meta.fullPlayer && !route.meta.desktopLyrics && route.name !== 'not-found'
      && (route.name !== 'home' || getDefaultPagePath() === '/home')
  }

  function rememberBackground() {
    window.history.replaceState({
      ...window.history.state,
      [BACKGROUND_STATE_KEY]: backgroundRoute.value.fullPath,
    }, '')
  }

  async function restoreBackground(path) {
    const request = ++backgroundRequest
    let fallback = router.resolve(typeof path === 'string' && path.startsWith('/') ? path : getDefaultPagePath())
    if (!isBackgroundRoute(fallback)) fallback = router.resolve(getDefaultPagePath())
    // Keep lazy components out of RouterView until the background has loaded.
    backgroundRoute.value = { ...fallback, matched: [] }
    rememberBackground()
    try {
      const loaded = await loadRouteLocation(fallback)
      if (open.value && request === backgroundRequest) backgroundRoute.value = loaded
    } catch {
      // The player remains usable if its background cannot be loaded.
    }
  }

  function syncRoute(to, from, failure) {
    if (failure) return
    if (!to.meta.fullPlayer) {
      backgroundRequest += 1
      backgroundRoute.value = to
      return
    }

    const savedPath = window.history.state?.[BACKGROUND_STATE_KEY]
    if (isBackgroundRoute(from) && (!savedPath || savedPath === from.fullPath)) {
      backgroundRequest += 1
      backgroundRoute.value = from
      rememberBackground()
    } else if (isBackgroundRoute(backgroundRoute.value) && (!savedPath || savedPath === backgroundRoute.value.fullPath)) {
      rememberBackground()
    } else {
      void restoreBackground(savedPath)
    }
  }

  function show() {
    if (open.value) return
    // Preserve other overlay state without copying Vue Router's history fields.
    const state = { ...window.history.state }
    for (const key of ROUTER_STATE_KEYS) delete state[key]
    return router.push({
      name: 'player',
      state: { ...state, [BACKGROUND_STATE_KEY]: pageRoute.value.fullPath },
    })
  }

  function close() {
    if (!open.value) return
    const path = isBackgroundRoute(backgroundRoute.value) ? backgroundRoute.value.fullPath : getDefaultPagePath()
    if (router.options.history.state.back === path) router.back()
    else return router.replace(path)
  }

  const removeHook = router.afterEach(syncRoute)
  syncRoute(router.currentRoute.value)
  onBeforeUnmount(() => {
    backgroundRequest += 1
    removeHook()
  })

  return { pageRoute, open, show, close }
}
