export type Status = 'Confirmed' | 'Unclear' | 'Missing'

export type Item = {
  label: string
  status: Status
  quote?: string
  question: string
  priority: 1 | 2 | 3
  weight: number
}

type Rule = [
  label: string,
  priority: 1 | 2 | 3,
  clear: RegExp | null,
  vague: RegExp | null,
  question: string
]

const rules: Rule[] = [
  [
    'Launch date',
    1,
    /\b\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i,
    /\b(asap|soon|urgent|next (week|month)|before \w+)\b/i,
    'What exact date must the store be live?'
  ],

  [
    'Platform',
    1,
    /\b(shopify|woocommerce)\b/i,
    /\b(website|online store)\b/i,
    'Should this be built on Shopify or WooCommerce?'
  ],

  [
    'Product count',
    1,
    /\b\d+\s+(products?|items?|skus?)\b/i,
    /\b(few|some|many)\s+(products|items)\b/i,
    'How many products and variants will there be?'
  ],

  [
    'Budget',
    1,
    /(₹|rs\.?|inr)\s?\d[\d,]*k?/i,
    /\b(budget|cheap|affordable)\b/i,
    'What budget have you set for this?'
  ],

  [
    'Payments',
    2,
    /\b(upi|cod|cash on delivery|razorpay|card)\b([^.\n]*?\b(upi|cod|card|checkout)\b)*/i,
    /\bpayments?\b/i,
    'Which payment methods should checkout accept?'
  ],

  [
    'Design style',
    2,
    /\b(clean|modern|premium|simple|minimal)(,?\s+(clean|modern|premium|simple|minimal))*\s+(look|design|aesthetic|style|feel)\b/i,
    /\b(clean|modern|premium|simple|minimal)(,?\s+(clean|modern|premium|simple|minimal))*\b/i,
    'Can you share two or three stores whose look you like?'
  ],

  [
    'Content owner',
    2,
    /\b(client|customer|i|we)\s+(will|'ll)\s+(provide|send|give|supply)[^.\n]*/i,
    /\b(photos?|images?|descriptions?|content)\b/i,
    'Who provides product photos and descriptions?'
  ],
[
  'Shipping',
  3,
  /\b(shipping|delivery|courier)\s+(integration|integrated|service|partner)\b/i,
  /\b(shipping|delivery|courier)\b/i,
  'Which courier will you use, and to which areas?'
],

  [
    'GST invoicing',
    3,
    /\bgst\s+invoices?\b/i,
    /\bgst\b|\binvoices?\b/i,
    'Do you need GST invoices? Please describe the format.'
  ],

  [
    'Third-party fees',
    3,
    /\b(client|customer|i|we)\s+(will|'ll)\s+pay\b[^.\n]*/i,
    /\b(plugins?|apps?|domain|hosting|subscription fees?)\b/i,
    'Who pays for the domain, hosting and paid apps?'
  ],
]

export function analyse(text: string): Item[] {
  return rules.map(([label, priority, clear, vague, question]) => {
    const sure = clear?.exec(text) ?? null
    const unclear = vague?.exec(text) ?? null
    const hit = sure ?? unclear

    let doubtful = false

    if (hit) {
      const before = text.slice(0, hit.index)

      const sentenceStart = Math.max(
        before.lastIndexOf('.'),
        before.lastIndexOf('!'),
        before.lastIndexOf('?'),
        before.lastIndexOf('\n')
      ) + 1

      const after = text.slice(hit.index + hit[0].length)

      const endings = ['.', '!', '?', '\n']
        .map(char => after.indexOf(char))
        .filter(index => index >= 0)

      const sentenceEnd = endings.length
        ? Math.min(...endings)
        : after.length

      const context = text.slice(
        sentenceStart,
        hit.index + hit[0].length + sentenceEnd
      )

      doubtful =
        /\b(no|not|don't|doesn't|maybe|might|may|uncertain|unsure)\b/i.test(context)
    }

    let status: Status

    if (!hit) {
      status = 'Missing'
    } else if (sure && !doubtful) {
      status = 'Confirmed'
    } else {
      status = 'Unclear'
    }

    return {
      label,
      priority,
      question,
      status,
      quote: hit?.[0],
      weight: 4 - priority
    }
  })
}

export const clarity = (items: Item[]) =>
  Math.round(
    100 *
    items.reduce(
      (sum, item) =>
        sum +
        item.weight *
        (item.status === 'Confirmed'
          ? 1
          : item.status === 'Unclear'
            ? 0.5
            : 0),
      0
    ) /
    items.reduce((sum, item) => sum + item.weight, 0)
  )