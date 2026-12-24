export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export function requiredMessage(label: string): string {
  return `${label} wajib diisi.`
}

export function passwordMessage(value: string, minimum = 8): string {
  if (!value) return 'Password wajib diisi.'
  if (value.length < minimum) return `Password minimal ${minimum} karakter.`
  return ''
}
