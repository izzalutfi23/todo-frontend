/**
 * Beberapa catatan lama menyimpan baris baru sebagai karakter literal "\n"
 * (backslash + n), bukan newline asli. Normalisasi ini hanya untuk tampilan,
 * bukan mengubah data yang tersimpan.
 */
export function normalizeNoteText(value: string | null | undefined): string {
  if (!value) return ''

  return value.replace(/\\r\\n|\\n|\\t/g, (match) =>
    match === '\\t' ? '\t' : '\n',
  )
}

export type NoteTextSegment =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; href: string }

// Mendeteksi URL dengan protokol (http/https), awalan www., atau domain polos
// seperti "google.com" / "bit.ly/abc".
const URL_PATTERN =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::\d+)?(?:\/[^\s<>"']*)?/gi

function countChar(value: string, char: string): number {
  let total = 0
  for (const item of value) {
    if (item === char) total += 1
  }
  return total
}

function trimTrailingPunctuation(value: string): string {
  let url = value
  let previous = ''

  while (url !== previous) {
    previous = url
    url = url.replace(/[.,;:!?]+$/, '')

    for (const [open, close] of [
      ['(', ')'],
      ['[', ']'],
      ['{', '}'],
    ]) {
      while (url.endsWith(close) && countChar(url, open) < countChar(url, close)) {
        url = url.slice(0, -1)
      }
    }
  }

  return url
}

// Hindari teks seperti nama file ("laporan.pdf") terdeteksi sebagai domain.
const FILE_EXTENSIONS = new Set([
  'csv',
  'doc',
  'docx',
  'gif',
  'jpeg',
  'jpg',
  'js',
  'json',
  'mp3',
  'mp4',
  'pdf',
  'png',
  'ppt',
  'pptx',
  'rar',
  'svg',
  'ts',
  'tsx',
  'txt',
  'webp',
  'xls',
  'xlsx',
  'xml',
  'zip',
])

function toHref(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null

  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^www\./i.test(trimmed)) return `https://${trimmed}`
  if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/.*)?$/i.test(trimmed)) {
    const host = trimmed.split('/')[0].split(':')[0]
    const tld = host.slice(host.lastIndexOf('.') + 1).toLowerCase()
    if (FILE_EXTENSIONS.has(tld)) return null
    return `https://${trimmed}`
  }

  return null
}

/**
 * Memecah teks catatan menjadi potongan teks biasa dan tautan yang aman
 * (hanya http/https). Dipakai untuk menampilkan URL sebagai link yang bisa diklik.
 */
export function splitNoteLinks(value: string): NoteTextSegment[] {
  if (!value) return []

  const segments: NoteTextSegment[] = []
  let cursor = 0

  URL_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = URL_PATTERN.exec(value))) {
    const start = match.index
    const raw = match[0]

    // Hindari salah deteksi bagian dari email atau kata seperti "a.b".
    if (start > 0 && /[\w@.-]/.test(value[start - 1])) continue

    const text = trimTrailingPunctuation(raw)
    const href = toHref(text)
    if (!text || !href) continue

    if (start > cursor) {
      segments.push({ type: 'text', text: value.slice(cursor, start) })
    }

    segments.push({ type: 'link', text, href })
    cursor = start + text.length
    URL_PATTERN.lastIndex = cursor
  }

  if (cursor < value.length) {
    segments.push({ type: 'text', text: value.slice(cursor) })
  }

  return segments
}

/**
 * Jika seluruh isi catatan (tanpa spasi di tepinya) adalah satu URL,
 * kembalikan href-nya. Dipakai agar klik kartu catatan langsung membuka URL.
 */
export function getSingleNoteUrl(value: string): string | null {
  const segments = splitNoteLinks(value)
  const links = segments.filter((segment) => segment.type === 'link')
  if (links.length !== 1) return null

  const hasOtherText = segments.some(
    (segment) => segment.type === 'text' && segment.text.trim() !== '',
  )

  return hasOtherText ? null : links[0].href
}
