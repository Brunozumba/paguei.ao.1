export const TAG_PATTERN = /^[a-z0-9_]{3,20}$/

export function normalizeTag(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase()
}

export function isValidTag(raw: string): boolean {
  return TAG_PATTERN.test(normalizeTag(raw))
}

export function deaccent(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

export function tagBaseFromIdentity(name: string, email: string): string {
  const nameParts = deaccent(name)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)

  let base = ''
  if (nameParts.length >= 2) {
    base = `${nameParts[0]}_${nameParts[nameParts.length - 1]}`
  } else if (nameParts.length === 1) {
    base = nameParts[0]
  } else {
    base = deaccent(email.split('@')[0] ?? 'paguei')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
  }

  base = base.replace(/_+/g, '_').replace(/^_+|_+$/g, '')
  if (base.length < 3) base = `paguei_${base || 'conta'}`.replace(/_+/g, '_')
  return base.slice(0, 16).replace(/_+$/g, '')
}
