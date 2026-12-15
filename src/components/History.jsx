import { useMemo, useRef, useState } from 'react'
import { t } from '../lib/i18n'
import { Card, Chip, Empty } from './ui'
import TxnRow from './TxnRow'
import Calendar from './Calendar'
import { lazy, Suspense } from 'react'
const CatSummary = lazy(() => import('./CatSummary'))
import { Seg } from './ui'
import { today, ymd, addDays, parseYmd, fmtDate, cycleRange, inRange, sum, money, dayLabel, METHODS } from '../lib/store'

export default function History({ data, catMap, onEdit, onDelete }) {
  const [view, setView] = useState('list')
  const [period, setPeriod] = useState('all')
  const [off, setOff] = useState(0) // 0 = current day/month/year, -1 = previous …
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [method, setMethod] = useState('')
  const [type, setType] = useState('')
  const [from, setFrom] = useState(today().slice(0, 8) + '01')
  const [to, setTo] = useState(today())

  const sd = data.settings.salaryDay
  const rangeFor = (off) => {
    const now = new Date()
    if (period === 'day') { const d = ymd(addDays(now, off)); return { start: d, end: d, label: fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) } }
    if (period === 'month') {
      const cur = parseYmd(cycleRange(now, sd).start)
      const r = cycleRange(new Date(cur.getFullYear(), cur.getMonth() + off, cur.getDate()), sd)
      return { ...r, label: +sd === 1 ? parseYmd(r.start).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : `${fmtDate(r.start)} – ${fmtDate(r.end)}` }
    }
    if (period === 'year') { const y = now.getFullYear() + off; return { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) } }
    if (period === 'custom') return { start: from, end: to }
    return { start: '0000', end: '9999' }
  }
  const range = useMemo(() => rangeFor(off), [period, off, from, to, sd])
  const prevRange = useMemo(() => (['day', 'month', 'year'].includes(period) ? rangeFor(off - 1) : null), [period, off, sd])
  const pick = (p) => { setPeriod(p); setOff(0) }
  const tx0 = useRef(null)
  const swipe = { onTouchStart: (e) => { tx0.current = [e.touches[0].clientX, e.touches[0].clientY] }, onTouchEnd: (e) => {
    if (!tx0.current || !range.label) return
    const dx = e.changedTouches[0].clientX - tx0.current[0], dy = e.changedTouches[0].clientY - tx0.current[1]; tx0.current = null
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { navigator.vibrate?.(6); if (dx < 0 && off < 0) setOff(off + 1); if (dx > 0 && canPrev) setOff(off - 1) } } }

  // month-wise totals (Year view) and year-wise totals (All view)
  const live = useMemo(() => data.txns.filter((t) => !t.deleted && (t.type === 'expense' || t.type === 'income')), [data.txns])
  const firstDate = useMemo(() => live.reduce((m, t) => (t.date < m ? t.date : m), today()), [live])
  const buckets = useMemo(() => {
    if (period === 'year') {
      const y = range.start.slice(0, 4)
      return Array.from({ length: 12 }, (_, i) => {
        const p = `${y}-${String(i + 1).padStart(2, '0')}`
        const tx = live.filter((t) => t.date.startsWith(p))
        return { key: p, label: new Date(+y, i, 1).toLocaleDateString('en-IN', { month: 'long' }), exp: sum(tx.filter((t) => t.type === 'expense')), inc: sum(tx.filter((t) => t.type === 'income')), n: tx.length, month: i }
      }).filter((b) => b.n > 0).reverse()
    }
    if (period === 'all') {
      const ys = [...new Set(live.map((t) => t.date.slice(0, 4)))].sort().reverse()
      return ys.map((y) => { const tx = live.filter((t) => t.date.startsWith(y)); return { key: y, label: y, exp: sum(tx.filter((t) => t.type === 'expense')), inc: sum(tx.filter((t) => t.type === 'income')), n: tx.length, year: +y } })
    }
    return []
  }, [period, range.start, live])
  const openBucket = (b) => {
    const now = new Date()
    if (b.year !== undefined) { setPeriod('year'); setOff(b.year - now.getFullYear()) }
    else { setPeriod('month'); setOff((+b.key.slice(0, 4) - now.getFullYear()) * 12 + (b.month - now.getMonth())) }
  }
  const canPrev = range.start > firstDate

  const periodTx = useMemo(() => live.filter((x) => inRange(x.date, range) && (!method || x.method === method)), [live, range, method])
  const prevTx = useMemo(() => (prevRange ? live.filter((x) => inRange(x.date, prevRange) && (!method || x.method === method)) : []), [live, prevRange, method])

  const tags = useMemo(() => { const m = {}; for (const x of live) for (const g of (x.note || '').match(/#[\p{L}\d_]+/gu) || []) m[g.toLowerCase()] = (m[g.toLowerCase()] || 0) + 1; return Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 12) }, [live])
  const list = useMemo(() => {
    const ql = q.toLowerCase()
    return data.txns
      .filter((t) => !t.deleted && inRange(t.date, range) && (!cat || t.catId === cat) && (!method || t.method === method) && (!type || t.type === type))
      .filter((t) => !ql || (t.note || '').toLowerCase().includes(ql) || (catMap[t.catId]?.name || '').toLowerCase().includes(ql) || String(t.amount).includes(ql))
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt)
  }, [data.txns, range, q, cat, method, type, catMap])

  const groups = useMemo(() => {
    const g = []
    for (const t of list) {
      if (!g.length || g[g.length - 1].date !== t.date) g.push({ date: t.date, items: [] })
      g[g.length - 1].items.push(t)
    }
    return g
  }, [list])

  const exp = sum(list.filter((t) => t.type === 'expense'))
  const inc = sum(list.filter((t) => t.type === 'income'))

  const toggle = <Seg value={view} onChange={setView} options={[{ value: 'list', label: '☰ ' + t('List') }, { value: 'cal', label: '📅 ' + t('Calendar') }]} />
  if (view === 'cal') return <div className="space-y-3">{toggle}<Calendar data={data} catMap={catMap} onEdit={onEdit} onDelete={onDelete} /></div>

  return (
    <div className="space-y-3" {...swipe}>
      {toggle}
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {[['day', 'Daily'], ['month', 'Monthly'], ['year', 'Yearly'], ['all', 'All'], ['custom', 'Custom']].map(([v, l]) =>
          <Chip key={v} active={period === v} onClick={() => pick(v)}>{t(l)}</Chip>)}
      </div>
      {range.label && (
        <div className="flex items-center justify-between rounded-2xl bg-white px-2 py-1.5 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <button aria-label="Previous" disabled={!canPrev} onClick={() => setOff(off - 1)} className="grid h-9 w-9 place-items-center rounded-xl text-xl font-bold text-indigo-600 active:bg-indigo-50 disabled:opacity-30 dark:active:bg-slate-800">‹</button>
          <button onClick={() => setOff(0)} className="text-sm font-bold text-slate-800 dark:text-white">{range.label}{off !== 0 && <span className="ml-2 text-[11px] font-semibold text-indigo-500">{t('Today')} ↺</span>}</button>
          <button aria-label="Next" disabled={off >= 0} onClick={() => setOff(off + 1)} className="grid h-9 w-9 place-items-center rounded-xl text-xl font-bold text-indigo-600 active:bg-indigo-50 disabled:opacity-30 dark:active:bg-slate-800">›</button>
        </div>
      )}
      {period === 'custom' && (
        <div className="flex gap-2">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="flex-1 rounded-2xl bg-white dark:bg-slate-900 px-3 py-2 text-sm dark:text-white ring-1 ring-slate-200 dark:ring-slate-800" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="flex-1 rounded-2xl bg-white dark:bg-slate-900 px-3 py-2 text-sm dark:text-white ring-1 ring-slate-200 dark:ring-slate-800" />
        </div>
      )}
      <input placeholder="🔍  Search note, category, amount" value={q} onChange={(e) => setQ(e.target.value)}
        className="w-full rounded-2xl bg-white dark:bg-slate-900 px-4 py-3 text-sm dark:text-white outline-none ring-1 ring-slate-200 dark:ring-slate-800 focus:ring-2 focus:ring-indigo-500" />
      {tags.length > 0 && <div className="flex gap-1.5 overflow-x-auto no-scrollbar">{tags.map((g) => <Chip key={g} active={q.toLowerCase() === g} onClick={() => setQ(q.toLowerCase() === g ? '' : g)}>{g}</Chip>)}</div>}
      <div className="grid grid-cols-3 gap-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-2xl bg-white dark:bg-slate-900 px-3 py-2 text-sm dark:text-white ring-1 ring-slate-200 dark:ring-slate-800">
          <option value="">{t('All types')}</option><option value="expense">Expense</option><option value="income">Income</option>
        </select>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-2xl bg-white dark:bg-slate-900 px-3 py-2 text-sm dark:text-white ring-1 ring-slate-200 dark:ring-slate-800">
          <option value="">{t('All categories')}</option>
          {data.categories.filter((c) => !c.deleted).map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
        </select>
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-2xl bg-white dark:bg-slate-900 px-3 py-2 text-sm dark:text-white ring-1 ring-slate-200 dark:ring-slate-800">
          <option value="">{t('All methods')}</option>
          {METHODS.map((m) => <option key={m.id} value={m.id}>{m.id}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Card className="p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">{t('Spent')}</div><div className="text-lg font-extrabold text-rose-600 tabular-nums">{money(exp, true)}</div></Card>
        <Card className="p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">{t('Received')}</div><div className="text-lg font-extrabold text-emerald-600 tabular-nums">{money(inc, true)}</div></Card>
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-slate-100 dark:bg-slate-800" />}><CatSummary txns={periodTx} prevTxns={prevTx} catMap={catMap} range={range} period={period} cat={cat} onCat={setCat} /></Suspense>

      {buckets.length > 0 && (
        <Card className="overflow-hidden">
          <div className="bg-slate-50 px-4 py-2 text-xs font-semibold uppercase text-slate-500 dark:bg-slate-800/50">{t(period === 'year' ? 'Month-wise' : 'Year-wise')}</div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {buckets.map((b) => (
              <button key={b.key} onClick={() => openBucket(b)} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50 dark:active:bg-slate-800/60">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-800 dark:text-slate-100">{b.label}</div>
                  <div className="text-[11px] text-slate-500">{b.n} {t('entries')}</div>
                </div>
                <div className="text-right text-sm tabular-nums">
                  <div className="font-bold text-rose-600">−{money(b.exp)}</div>
                  {b.inc > 0 && <div className="text-[11px] font-semibold text-emerald-600">+{money(b.inc)}</div>}
                </div>
                <span className="text-slate-300">›</span>
              </button>
            ))}
          </div>
        </Card>
      )}
      {groups.length > 0 && <p className="px-1 text-[11px] text-slate-400">{t('Tip: swipe an entry left to edit or delete')}</p>}
      {groups.length === 0 ? <Card><Empty icon="🔎" text={t('No entries found')} /></Card> : groups.map((g) => {
        const dayExp = sum(g.items.filter((t) => t.type === 'expense'))
        return (
          <Card key={g.date} className="overflow-hidden">
            <div className="flex justify-between bg-slate-50 dark:bg-slate-800/50 px-4 py-2 text-xs font-semibold text-slate-500">
              <span>{dayLabel(g.date)}</span>{dayExp > 0 && <span className="tabular-nums">−{money(dayExp, true)}</span>}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {g.items.map((t) => <TxnRow key={t.id} t={t} cat={catMap[t.catId]} onClick={() => onEdit(t)} onDelete={onDelete} />)}
            </div>
          </Card>
        )
      })}
    </div>
  )
}
