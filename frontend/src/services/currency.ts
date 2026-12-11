export function rupeesToPaise(value: string): bigint | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim())
  if (!match) return null

  const rupees = BigInt(match[1])
  const paise = BigInt((match[2] ?? '').padEnd(2, '0'))
  return rupees * 100n + paise
}

export function formatPaise(value: bigint): string {
  const rupees = value / 100n
  const paise = String(value % 100n).padStart(2, '0')
  return `₹${rupees.toLocaleString('en-IN')}.${paise}`
}

export function formatRupees(value: string): string {
  const paise = rupeesToPaise(value)
  return paise === null ? `₹${value}` : formatPaise(paise)
}
