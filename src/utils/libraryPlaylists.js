// Every KuGou account owns these two playlists; they get fixed artwork in 我的.
const ACCOUNT_PLAYLIST_KINDS = {
  我喜欢: 'liked',
  默认收藏: 'default'
}

export function getAccountPlaylistKind(playlist) {
  if (!playlist?.remote) {
    return ''
  }

  return ACCOUNT_PLAYLIST_KINDS[String(playlist.title ?? '').trim()] || ''
}

export function findAccountLikedPlaylist(playlists = []) {
  return playlists.find((playlist) => getAccountPlaylistKind(playlist) === 'liked') || null
}

// Stable per playlist, so fallback art does not change when the list order does.
export function getPlaylistArtVariant(playlist, variants = 2) {
  let hash = 0

  for (const char of String(playlist?.id ?? playlist?.title ?? '')) {
    hash = (hash * 31 + char.codePointAt(0)) >>> 0
  }

  return hash % variants
}
