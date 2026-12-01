import { sampleCoverPixels } from './coverPalette'
import { createLruCache } from './lruCache'

const detailTintCache = createLruCache(80)
const HUE_BUCKET_COUNT = 24

export function getCachedDetailCoverTint(coverUrl) {
  return detailTintCache.get(normalizeUrl(coverUrl)) || ''
}

export async function sampleDetailCoverTint(coverUrl) {
  const key = normalizeUrl(coverUrl)
  const cachedTint = detailTintCache.get(key)
  if (cachedTint) return cachedTint

  // Share the existing decode, request queue and pixel cache with other consumers.
  const sample = await sampleCoverPixels(key)
  const tint = extractDetailCoverTint(sample?.data)
  if (!tint) throw new Error('Detail cover pixels unavailable')
  detailTintCache.set(key, tint)
  return tint
}

export function extractDetailCoverTint(pixels) {
  if (!pixels?.length) return ''

  const buckets = Array.from({ length: HUE_BUCKET_COUNT + 1 }, () => ({
    red: 0, green: 0, blue: 0, weight: 0
  }))

  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const alpha = pixels[index + 3] / 255
    if (alpha < 0.5) continue

    const red = pixels[index]
    const green = pixels[index + 1]
    const blue = pixels[index + 2]
    const { hue, lightness, chroma } = rgbToHsl(red, green, blue)
    const neutral = chroma < 0.055 || lightness < 0.08 || lightness > 0.95
    const bucketIndex = neutral ? HUE_BUCKET_COUNT : Math.floor(hue / 360 * HUE_BUCKET_COUNT)
    const weight = alpha * (0.25 + 1.8 * Math.sqrt(chroma)) * (0.6 + 0.4 * Math.sin(Math.PI * lightness))
    const bucket = buckets[bucketIndex]
    bucket.red += red * weight
    bucket.green += green * weight
    bucket.blue += blue * weight
    bucket.weight += weight
  }

  // Combine neighboring hues, never opposing colors that would average into gray.
  let dominant = buckets[HUE_BUCKET_COUNT]
  for (let index = 0; index < HUE_BUCKET_COUNT; index += 1) {
    const cluster = { ...buckets[index] }
    for (const offset of [-1, 1]) {
      const neighbor = buckets[(index + offset + HUE_BUCKET_COUNT) % HUE_BUCKET_COUNT]
      for (const channel of ['red', 'green', 'blue', 'weight']) {
        cluster[channel] += neighbor[channel] * 0.5
      }
    }
    if (cluster.weight > dominant.weight) dominant = cluster
  }

  if (!dominant.weight) return ''
  return ['red', 'green', 'blue']
    .map(channel => Math.round(dominant[channel] / dominant.weight))
    .join(', ')
}

export function createDetailCoverStyle(tintRgb) {
  const channels = String(tintRgb || '').match(/\d+(?:\.\d+)?/g)?.map(Number)
  if (channels?.length !== 3 || !channels.every(value => Number.isFinite(value) && value >= 0 && value <= 255)) return {}

  const { hue, saturation, chroma } = rgbToHsl(...channels)
  const strength = Math.min(1, chroma * 1.6)
  const lightSaturation = chroma < 0.025 ? 0 : clamp(saturation * 0.52, 0.1, 0.42)
  const darkSaturation = chroma < 0.025 ? 0 : clamp(saturation * 0.42, 0.06, 0.28)

  // Constrain surface brightness independently of the source image's exposure.
  return {
    '--detail-cover-tint': `rgb(${channels.join(', ')})`,
    '--detail-cover-bg-light': toHsl(hue, lightSaturation, 0.935 - strength * 0.025),
    '--detail-cover-bg-dark': toHsl(hue, darkSaturation, 0.14 + strength * 0.025)
  }
}

function normalizeUrl(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function rgbToHsl(red, green, blue) {
  const r = red / 255
  const g = green / 255
  const b = blue / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const chroma = max - min
  const lightness = (max + min) / 2
  if (!chroma) return { hue: 0, saturation: 0, lightness, chroma }

  let hue
  if (max === r) hue = ((g - b) / chroma) % 6
  else if (max === g) hue = (b - r) / chroma + 2
  else hue = (r - g) / chroma + 4

  return {
    hue: (hue * 60 + 360) % 360,
    saturation: chroma / (1 - Math.abs(2 * lightness - 1)),
    lightness,
    chroma
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function toHsl(hue, saturation, lightness) {
  return `hsl(${hue.toFixed(1)} ${(saturation * 100).toFixed(1)}% ${(lightness * 100).toFixed(1)}%)`
}
