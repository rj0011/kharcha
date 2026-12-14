// ---------- On-device "AI": learns from your own entries, nothing leaves the phone ----------
import { KW } from '../features/voice'
import { addDays, cycleRange, daysBetween, fmtDate, inRange, money, parseYmd, sum, today, ymd } from './store'
import { cycleSummary } from './wallets'

const words = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 2 && !/^\d+$/.test(w))

// Learn which words go with which category from past entries
export function learnModel(txns) {
  const m = {}
  for (const t of txns) {
    if (t.deleted || (t.type !== 'expense' && t.type !== 'income') || !t.note) continue
    for (const w of new Set(words(t.note))) {
      const k = t.type + ':' + w
      m[k] = m[k] || {}
      m[k][t.catId] = (m[k][t.catId] || 0) + 1
    }
  }
  return m
}

// Best category for a note: your own history first, then built-in keywords
export function suggestCat(note, type, model, validIds) {
  const ok = (id) => !validIds || validIds.has(id)
  const score = {}
  for (const w of words(note)) {
    const hit = model?.[type + ':' + w]
    if (hit) for (const [id, n] of Object.entries(hit)) if (ok(id)) score[id] = (score[id] || 0) + n * 2
  }
  const low = (note || '').toLowerCase()
  for (const [id, list] of Object.entries(KW)) if (ok(id) && list.some((w) => low.includes(w))) score[id] = (score[id] || 0) + 1.5
  const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0]
  return best ? best[0] : ''
}

const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2 }

// Month-end forecast: everyday pace (one-off big spends removed) + unpaid bills
export function forecast(data) {
  const cs = cycleSummary(data)
  const td = today()
  const exp = data.txns.filter((t) => !t.deleted && t.type === 'expense' && inRange(t.date, cs.cyc))
  const gone = daysBetween(cs.cyc.start, td)
  const med = median(exp.map((t) => +t.amount))
  const daily = exp.filter((t) => +t.amount <= Math.max(med * 4, 300))
  // use last 30 days pace if the cycle just started
  let pace = sum(daily) / Math.max(1, gone)
  if (gone < 7) {
    const since = ymd(addDays(new Date(), -30))
    const last = data.txns.filter((t) => !t.deleted && t.type === 'expense' && t.date >= since && t.date <= td)
    const m2 = median(last.map((t) => +t.amount))
    pace = sum(last.filter((t) => +t.amount <= Math.max(m2 * 4, 300))) / 30 || pace
  }
  const rest = Math.max(0, cs.daysLeft - 1)
  const more = pace * rest + cs.bills
  return { ...cs, pace, more, endSpent: cs.spent + more, endBalance: cs.total - more, gone }
}

// Unusual entries in the last 7 days (much bigger than your normal for that category)
export function anomalies(data, catMap) {
  const since = ymd(addDays(new Date(), -7))
  const exp = data.txns.filter((t) => !t.deleted && t.type === 'expense')
  const byCat = {}
  for (const t of exp) if (t.date < since) (byCat[t.catId] = byCat[t.catId] || []).push(+t.amount)
  const out = []
  for (const t of exp) {
    if (t.date < since) continue
    const hist = byCat[t.catId] || []
    if (hist.length < 5) continue
    const m = median(hist)
    if (+t.amount >= Math.max(m * 3, m + 500)) out.push({ t, m, cat: catMap[t.catId] })
  }
  return out.sort((a, b) => b.t.amount / b.m - a.t.amount / a.m).slice(0, 2)
}

// Same payment repeating every month (subscription / rent / EMI) that is not yet a bill
export function recurring(data) {
  const bills = new Set((data.bills || []).filter((b) => !b.deleted).map((b) => (b.name || '').toLowerCase().trim()))
  const since = ymd(addDays(new Date(), -125))
  const g = {}
  for (const t of data.txns) {
    if (t.deleted || t.type !== 'expense' || !t.note || t.date < since) continue
    const k = t.note.toLowerCase().replace(/\d+/g, '').trim()
    if (!k || bills.has(k)) continue
    ;(g[k] = g[k] || []).push(t)
  }
  const out = []
  for (const list of Object.values(g)) {
    const months = new Set(list.map((t) => t.date.slice(0, 7)))
    if (months.size < 3) continue
    const amts = list.map((t) => +t.amount), m = median(amts)
    if (amts.every((a) => Math.abs(a - m) <= m * 0.2)) {
      const last = list.sort((a, b) => b.date.localeCompare(a.date))[0]
      out.push({ name: last.note, amount: Math.round(m), day: +last.date.slice(8, 10), catId: last.catId, method: last.method })
    }
  }
  return out.slice(0, 2)
}

// Category running ahead of its usual pace (vs average of the last 3 cycles)
export function catPace(data, catMap) {
  const s = data.settings
  const cyc = cycleRange(new Date(), s.salaryDay)
  const gone = daysBetween(cyc.start, today())
  if (gone < 5) return []
  const exp = data.txns.filter((t) => !t.deleted && t.type === 'expense')
  const now = {}, avg = {}
  for (const t of exp) if (inRange(t.date, cyc)) now[t.catId] = (now[t.catId] || 0) + +t.amount
  let n = 0
  for (let i = 1; i <= 3; i++) {
    const d = parseYmd(cyc.start); d.setMonth(d.getMonth() - i)
    const r = cycleRange(d, s.salaryDay)
    const part = { start: r.start, end: ymd(addDays(parseYmd(r.start), gone - 1)) }
    const has = exp.some((t) => inRange(t.date, r)); if (!has) continue
    n++
    for (const t of exp) if (inRange(t.date, part)) avg[t.catId] = (avg[t.catId] || 0) + +t.amount
  }
  if (!n) return []
  return Object.entries(now).map(([id, v]) => ({ id, v, a: (avg[id] || 0) / n, cat: catMap[id] }))
    .filter((x) => x.a > 200 && x.v > x.a * 1.4).sort((a, b) => b.v / b.a - a.v / a.a).slice(0, 1)
}

// Cards for the Home "AI insights" strip
export function smartInsights(data, catMap) {
  const out = []
  const f = forecast(data)
  if (f.gone >= 3 && f.spent > 0) {
    out.push(f.endBalance >= 0
      ? { icon: '🔮', tone: 'indigo', title: `Month-end balance ≈ ${money(f.endBalance)}`, text: `AI forecast: you spend ≈ ${money(f.pace)}/day${f.bills ? ` + ${money(f.bills)} bills` : ''}. Month-end spend ≈ ${money(f.endSpent)}.` }
      : { icon: '🚨', tone: 'rose', title: `Money may run out before ${fmtDate(f.cyc.end)}`, text: `At ≈ ${money(f.pace)}/day you need ${money(-f.endBalance)} more. Keep it under ${money(f.perDay)}/day.` })
  }
  for (const a of anomalies(data, catMap)) out.push({ icon: '🧐', tone: 'amber', title: `Unusual: ${money(a.t.amount)} on ${a.t.note || a.cat?.name || 'an entry'}`, text: `That's ${Math.round(a.t.amount / a.m)}× your usual ${a.cat?.name || ''} spend (${money(a.m)}).` })
  for (const p of catPace(data, catMap)) out.push({ icon: p.cat?.icon || '📈', tone: 'rose', title: `${p.cat?.name || p.id} is ${Math.round((p.v / p.a - 1) * 100)}% above normal`, text: `${money(p.v)} so far vs ${money(p.a)} by this day in past months.` })
  for (const r of recurring(data)) out.push({ icon: '🔁', tone: 'violet', title: `${r.name} repeats every month`, text: `≈ ${money(r.amount)} around day ${r.day} each month. Add it to Bills to get reminders.`, action: { kind: 'bill', bill: r } })
  return out
}
