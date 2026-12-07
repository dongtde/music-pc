export const THEME_PLAYLIST_CATEGORY = Object.freeze({
  id: 'theme-playlists',
  name: '主题'
})

export function getThemePlaylistId(value) {
  const match = /^theme_(\d+)$/.exec(String(value ?? ''))

  if (!match) {
    return null
  }

  const id = Number(match[1])

  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function isThemePlaylistId(value) {
  return getThemePlaylistId(value) !== null
}

export function createThemePlaylistId(value) {
  const rawId = String(value ?? '')
  const id = Number(rawId)

  return /^\d+$/.test(rawId) && Number.isSafeInteger(id) && id > 0
    ? `theme_${id}`
    : ''
}
