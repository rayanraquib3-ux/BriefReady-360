import type { Item } from '../analyse'

export const COMMERCIAL_POINTS = [
  'Launch date', 'Platform', 'Budget', 'Payments', 'Content owner',
  'Shipping', 'GST invoicing', 'Third-party fees',
]

export const parseLines = (text: string): string[] => text.split('\n').map(l => l.trim()).filter(Boolean)
export const toLines = (items: string[]): string => items.join('\n')

export const detectRisks = (text: string): string[] => {
  const risks: string[] = []
  if (/\b(asap|soon|urgent|immediately)\b/i.test(text)) risks.push('Urgency is stated without a firm date.')
  if (!/\b\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i.test(text)) risks.push('No specific launch date found.')
  if (/\b(budget|cheap|affordable)\b/i.test(text) && !/(₹|rs\.?|inr)\s?\d/i.test(text)) risks.push('Budget mentioned without an amount.')
  if (!/\b(upi|cod|cash on delivery|razorpay|card|payment gateway|checkout)\b/i.test(text)) risks.push('Payment methods not specified.')
  if (!/\b(client|customer|i|we)\s+(will|'ll)\s+(provide|send|give|supply)/i.test(text)) risks.push('Content ownership not clearly assigned.')
  if (/\b(clean|modern|premium|minimal)\b/i.test(text) && !/\b(look|design|aesthetic|style|feel)\b/i.test(text)) risks.push('Design style is vague; ask for reference links.')
  return risks
}

export const commercialStats = (items: Item[]) => {
  const confirmed = items.filter(i => COMMERCIAL_POINTS.includes(i.label) && i.status === 'Confirmed').length
  return { confirmed, pct: Math.round((100 * confirmed) / COMMERCIAL_POINTS.length) }
}

export function diffText(a: string, b: string) {
  const aLines = a.split('\n')
  const bLines = b.split('\n')
  const n = aLines.length
  const m = bLines.length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = aLines[i] === bLines[j]
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const out: { mark: 'same' | 'add' | 'del'; text: string }[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (aLines[i] === bLines[j]) {
      out.push({ mark: 'same', text: aLines[i] })
      i += 1
      j += 1
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ mark: 'del', text: aLines[i] })
      i += 1
    } else {
      out.push({ mark: 'add', text: bLines[j] })
      j += 1
    }
  }
  while (i < n) { out.push({ mark: 'del', text: aLines[i] }); i += 1 }
  while (j < m) { out.push({ mark: 'add', text: bLines[j] }); j += 1 }
  return out
}