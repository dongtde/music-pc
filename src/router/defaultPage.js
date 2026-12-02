import { MOBILE_MAX_WIDTH } from '../composables/useResponsiveLayout'

export function isPhoneViewport() {
  const width = typeof window === 'undefined'
    ? 1440
    : document.documentElement.clientWidth || window.innerWidth
  return width <= MOBILE_MAX_WIDTH
}

export function getDefaultPagePath() {
  return isPhoneViewport() ? '/discover/recommend' : '/home'
}
