// AndroMoney backup (CSV) -> Kharcha entries. Old records are history only (they don't change wallet balances).
const MAP = {
  Food: 'food', Education: 'education', Others: 'other', Transportation: 'travel', Medical: 'health',
  'Car/Motor': ['am_vehicle', 'Bike / Vehicle', '🏍️'], Living: ['am_living', 'Home & Living', '🛋️'],
  'Personal 3C': ['am_mobile', 'Mobile & Gadgets', '📱'], 'Clothing/Beauty': ['am_clothes', 'Clothing & Beauty', '👕'],
  Investment: ['am_invest', 'Investment', '📈'],
}
const SUB = { Ingredients: 'grocery', Fruit: 'grocery', 'mobile recharge': 'bills', oil: 'fuel', Salary: 'salary' }
const COLORS = ['#f97316', '#14b8a6', '#3b82f6', '#a855f7', '#84cc16']

function rowsOf(text) {
  const out = []; let row = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = '' }
    else f += c
  }
  if (f || row.length) { row.push(f); out.push(row) }
  return out
}

export const isAndroMoney = (text) => /^\W*"?[^\n]*AndroMoney/.test(text.slice(0, 200))

export function parseAndroMoney(text, existingCats) {
  const rows = rowsOf(text)
  const hi = rows.findIndex((r) => r.includes('Amount') && r.includes('Category'))
  if (hi < 0) throw new Error('AndroMoney file not recognised')
  const h = rows[hi], col = (n) => h.indexOf(n)
  const [cA, cC, cS, cD, cOut, cIn, cN, cU] = ['Amount', 'Category', 'Sub-Category', 'Date', 'Expense(Transfer Out)', 'Income(Transfer In)', 'Note', 'uid'].map(col)
  const have = new Set(existingCats.map((c) => c.id))
  const newCats = []
  const catFor = (cat, sub, type) => {
    if (type === 'income') return sub === 'Salary' ? 'salary' : 'otherin'
    if (SUB[sub]) return SUB[sub]
    const m = MAP[cat]
    if (!m) return 'other'
    if (typeof m === 'string') return m
    if (!have.has(m[0])) { have.add(m[0]); newCats.push({ id: m[0], name: m[1], icon: m[2], kind: 'expense', color: COLORS[newCats.length % COLORS.length], budget: 0 }) }
    return m[0]
  }
  const list = []
  for (const r of rows.slice(hi + 1)) {
    if (!r[cA] || r[cC] === 'SYSTEM') continue
    const amount = Math.abs(+r[cA]); const d = r[cD] || ''
    if (!amount || d.length !== 8) continue
    const type = r[cIn] && !r[cOut] ? 'income' : 'expense'
    const sub = /^\?+$/.test(r[cS] || '') ? '' : (r[cS] || '')
    const note = [sub, (r[cN] || '').replace(/\?{2,}/g, '').trim()].filter(Boolean).join(' · ')
    list.push({ type, amount, date: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`, note, ref: 'am:' + (r[cU] || r[0]), catId: catFor(r[cC], sub, type), tag: r[cC] })
  }
  return { list, newCats }
}
