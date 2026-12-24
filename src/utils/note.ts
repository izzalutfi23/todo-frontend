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
