import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Buffer } from 'node:buffer'
import { APP_ICONS } from '../src/assets/appIcons.js'
import { inflateSync } from 'node:zlib'

const readPublic = path => readFileSync(new URL(`../public/${path}`, import.meta.url))
const manifest = JSON.parse(readPublic('manifest.webmanifest'))

// Decode these non-interlaced RGB/RGBA PNG assets without a runtime dependency.
function png(path) {
  const file = readPublic(path)
  assert.equal(file.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  const width = file.readUInt32BE(16), height = file.readUInt32BE(20)
  assert.equal(file[24], 8, '8-bit PNG')
  const channels = file[25] === 2 ? 3 : file[25] === 6 ? 4 : 0
  assert.ok(channels, 'RGB or RGBA PNG')
  assert.equal(file[28], 0, 'non-interlaced PNG')
  const data = []
  for (let offset = 8; offset < file.length;) {
    const size = file.readUInt32BE(offset)
    if (file.toString('ascii', offset + 4, offset + 8) === 'IDAT') data.push(file.subarray(offset + 8, offset + 8 + size))
    offset += size + 12
  }
  const raw = inflateSync(Buffer.concat(data))
  const stride = width * channels
  const pixels = Buffer.alloc(stride * height)
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c
  }
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    assert.ok(filter <= 4)
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x
      const a = x >= channels ? pixels[i - channels] : 0
      const b = y ? pixels[i - stride] : 0
      const c = y && x >= channels ? pixels[i - stride - channels] : 0
      const prediction = [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][filter]
      pixels[i] = (raw[y * (stride + 1) + 1 + x] + prediction) & 255
    }
  }
  return { width, height, channels, pixels }
}

test('manifest preserves the installed identity, calendar start and standalone display', () => {
  assert.equal(manifest.id, '/')
  assert.equal(manifest.name, 'KDEC Worship')
  assert.equal(manifest.short_name, 'KDEC Worship')
  assert.equal(manifest.start_url, '/schedule')
  assert.equal(manifest.scope, '/')
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.prefer_related_applications, false)
  for (const size of [192, 512]) assert.ok(manifest.icons.some(icon => icon.sizes === `${size}x${size}` && icon.purpose === 'any'))
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'))
})

// App icons: the official mark in white on a Dobara-blue tile (≈ rgb(7,95,143)).
const isOfficialBlue = (r, g, b) => r < 40 && g > 60 && g < 130 && b > 95 && b - r > 70
const isWhiteMark = (r, g, b) => r > 180 && g > 180 && b > 180

test('every manifest icon and the Apple touch icon is the white official mark on an opaque blue tile', () => {
  const icons = [...manifest.icons, { src: APP_ICONS.apple180, sizes: '180x180' }]
  for (const icon of icons) {
    const asset = png(new URL(icon.src, 'https://kdec.test').pathname.slice(1))
    assert.equal(`${asset.width}x${asset.height}`, icon.sizes)
    assert.ok(isOfficialBlue(...asset.pixels.subarray(0, 3)), `${icon.src} corner must be the blue tile`)
    let bluePixels = 0, whitePixels = 0
    for (let i = 0; i < asset.pixels.length; i += asset.channels) {
      if (isOfficialBlue(asset.pixels[i], asset.pixels[i + 1], asset.pixels[i + 2])) bluePixels++
      if (isWhiteMark(asset.pixels[i], asset.pixels[i + 1], asset.pixels[i + 2])) whitePixels++
    }
    assert.ok(bluePixels > asset.width * asset.height * .5, `${icon.src} must sit on the blue tile`)
    assert.ok(whitePixels > asset.width * asset.height * .04, `${icon.src} must show the white mark`)
    if (asset.channels === 4) {
      for (let i = 3; i < asset.pixels.length; i += 4) assert.equal(asset.pixels[i], 255)
    }
  }
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  assert.ok(html.includes(`rel="apple-touch-icon" sizes="180x180" href="${APP_ICONS.apple180}"`))
})

test('all maskable artwork fits inside the central 80 percent safe circle', () => {
  const icon = manifest.icons.find(icon => icon.purpose === 'maskable')
  const { width, height, channels, pixels } = png(new URL(icon.src, 'https://kdec.test').pathname.slice(1))
  let artworkPixels = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels
      if (!(pixels[i] > 160 && pixels[i + 1] > 160 && pixels[i + 2] > 160)) continue
      artworkPixels++
      assert.ok(Math.hypot(x + .5 - width / 2, y + .5 - height / 2) <= width * .4, `artwork clipped at ${x},${y}`)
    }
  }
  assert.ok(artworkPixels > width * height * .015, 'the icon contains visible artwork')
})

test('installation previews and metadata reference fresh, versioned official icon files', () => {
  assert.equal(manifest.icons.find(icon => icon.sizes === '192x192').src, APP_ICONS.app192)
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  assert.ok(html.includes(`href="${APP_ICONS.favicon}"`))
  // Keep the manifest's discovery URL stable for previously installed apps.
  assert.ok(html.includes('href="/manifest.webmanifest?v=pwa6"'))
  for (const icon of [...manifest.icons, { src: APP_ICONS.apple180 }]) {
    assert.ok(icon.src.startsWith('/icons/kdec-official-') && !icon.src.includes('?'))
    const { width, height, channels, pixels } = png(icon.src.slice(1))
    // The tower, the Arabic wordmark and the base rule form separated tiers.
    let bands = 0, inBand = false
    for (let y = 0; y < height; y++) {
      let visible = false
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * channels
        if (isWhiteMark(pixels[i], pixels[i + 1], pixels[i + 2])) { visible = true; break }
      }
      if (visible && !inBand) bands++
      inBand = visible
    }
    assert.ok(bands >= 3, `${icon.src} is missing part of the official mark`)
  }
})
