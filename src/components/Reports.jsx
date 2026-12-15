import { useEffect, useMemo, useRef, useState } from 'react'
import { t } from '../lib/i18n'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar as RBar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { Card, Seg, Bar, Empty, Sheet } from './ui'
import { today, ymd, parseYmd, addDays, weekRange, cycleRange, inRange, sum, money, shortMoney, fmtDate, daysBetween, METHODS } from '../lib/store'

function rangeFor(mode, off, salaryDay) {
  const t = new Date()
  if (mode === 'daily') { const d = ymd(addDays(t, off)); return { start: d, end: d, label: fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' }) } }
  if (mode === 'weekly') { const r = weekRange(addDays(t, off * 7)); return { ...r, label: `${fmtDate(r.start)} – ${fmtDate(r.end)}` } }
  if (mode === 'monthly') {
    const cur = parseYmd(cycleRange(t, salaryDay).start)
    const r = cycleRange(new Date(cur.getFullYear(), cur.getMonth() + off, cur.getDate()), salaryDay)
    return { ...r, label: +salaryDay === 1 ? parseYmd(r.start).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : `${fmtDate(r.start)} – ${fmtDate(r.end)}` }
  }
  const y = t.getFullYear() + off
  return { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) }
}

const tip = { contentStyle: { borderRadius: 14, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.15)', fontSize: 12 }, cursor: { fill: 'rgba(99,102,241,.08)' } }

function CountUp({ v, fmt }) {
  const [x, setX] = useState(v); const from = useRef(v)
  useEffect(() => { const a = from.current, t0 = performance.now(); let id
    const step = (t) => { const k = Math.min(1, (t - t0) / 450); setX(a + (v - a) * (1 - Math.pow(1 - k, 3))); if (k < 1) id = requestAnimationFrame(step); else from.current = v }
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id) }, [v])
  return fmt(x)
}

export default function Reports({ data, catMap, onReport }) {
  const [sel, setSel] = useState('')
  const [pick, setPick] = useState(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const [nq, setNq] = useState('')
  const [nAll, setNAll] = useState(false)
  const sx = useRef(null)
  const [mode, setMode] = useState('monthly')
  const [off, setOff] = useState(0)
  const sd = data.settings.salaryDay
  const live = useMemo(() => data.txns.filter((t) => !t.deleted), [data.txns])
  const r = rangeFor(mode, off, sd)
  const prev = rangeFor(mode, off - 1, sd)

  const st = useMemo(() => {
    const cur = live.filter((t) => inRange(t.date, r))
    const all = cur.filter((t) => t.type === 'expense')
    const exp = all.filter((t) => !sel || t.catId === sel)
    const inc = sum(cur.filter((t) => t.type === 'income'))
    const spent = sum(exp)
    const prevSpent = sum(live.filter((t) => t.type === 'expense' && (!sel || t.catId === sel) && inRange(t.date, prev)))
    const byCat = {}, byMethod = {}
    for (const t of all) { byCat[t.catId] = (byCat[t.catId] || 0) + t.amount; byMethod[t.method] = (byMethod[t.method] || 0) + t.amount }
    const pie = Object.entries(byCat).map(([id, v]) => ({ id, name: catMap[id]?.name || id, icon: catMap[id]?.icon, value: v, color: catMap[id]?.color || '#94a3b8' })).sort((a, b) => b.value - a.value)
    const effEnd = r.end > today() ? today() : r.end
    const days = r.start > today() ? 1 : Math.max(1, daysBetween(r.start, effEnd))
    const biggest = [...exp].sort((a, b) => b.amount - a.amount)[0]

    // trend bars
    let trend = []
    const expOn = (pred) => sum(live.filter((t) => t.type === 'expense' && (!sel || t.catId === sel) && pred(t)))
    if (mode === 'daily') {
      for (let i = 6; i >= 0; i--) { const d = ymd(addDays(parseYmd(r.start), -i)); trend.push({ k: fmtDate(d, { weekday: 'short' }), d, v: expOn((t) => t.date === d), on: i === 0 }) }
    } else if (mode === 'weekly' || mode === 'monthly') {
      for (let d = parseYmd(r.start); ymd(d) <= r.end; d = addDays(d, 1)) {
        const s = ymd(d)
        trend.push({ k: mode === 'weekly' ? fmtDate(s, { weekday: 'short' }) : String(d.getDate()), d: s, v: expOn((t) => t.date === s), on: s === today() })
      }
    } else {
      const y = r.start.slice(0, 4)
      for (let m = 1; m <= 12; m++) { const p = `${y}-${String(m).padStart(2, '0')}`; trend.push({ k: new Date(+y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short' }), d: p, v: expOn((t) => t.date.startsWith(p)) }) }
    }
    // 6-cycle history (monthly mode)
    const hist = []
    if (mode === 'monthly') for (let i = 5; i >= 0; i--) {
      const rr = rangeFor('monthly', off - i, sd)
      const e = sum(live.filter((t) => t.type === 'expense' && inRange(t.date, rr)))
      const n = sum(live.filter((t) => t.type === 'income' && inRange(t.date, rr)))
      hist.push({ k: parseYmd(rr.start).toLocaleDateString('en-IN', { month: 'short' }), Spent: e, Income: n })
    }
    // source-wise: every income category = a money source; expenses tagged with src (default salary)
    const isSal = (t) => !t.src || t.src === 'salary'
    const sources = [['salary', '💼', t('Salary'), (x) => x.catId === 'salary', isSal], ['other', '💰', t('Other money'), (x) => x.catId !== 'salary', (x) => !isSal(x)]].map(([id, icon, name, inF, outF]) => {
      const out = all.filter(outF), bc = {}; out.forEach((x) => { bc[x.catId] = (bc[x.catId] || 0) + x.amount })
      const bal = sum(live.filter((x) => x.type === 'income' && inF(x))) - sum(live.filter((x) => x.type === 'expense' && outF(x)))
      return { c: { id, icon, name }, inn: sum(cur.filter((x) => x.type === 'income' && inF(x))), out: sum(out), bal, top: Object.entries(bc).sort((p, q) => q[1] - p[1]).slice(0, 3) }
    }).filter((x) => x.inn || x.out)
    // calendar grid (per day spent / income)
    const cal = []
    if (mode === 'monthly') for (let d = parseYmd(r.start); ymd(d) <= r.end; d = addDays(d, 1)) {
      const s = ymd(d), dayT = cur.filter((t) => t.date === s)
      cal.push({ s, n: d.getDate(), w: d.getDay(), e: sum(dayT.filter((t) => t.type === 'expense' && (!sel || t.catId === sel))), i: sum(dayT.filter((t) => t.type === 'income')) })
    }
    return { sources, cal, spent, tot: sum(all), inc, prevSpent, pie, byMethod, days, avg: spent / days, biggest, trend, hist, count: exp.length }
  }, [live, r.start, r.end, prev.start, prev.end, mode, off, sd, catMap, sel])
  useEffect(() => setPick(null), [mode, off, sel])
  const pickList = pick ? live.filter((t) => t.type === 'expense' && (!sel || t.catId === sel) && t.date.startsWith(pick.d)).sort((a, b) => b.amount - a.amount) : []
  const tapCat = (id) => { navigator.vibrate?.(8); setSel(sel === id ? '' : id) }
  const swipe = { onTouchStart: (e) => { sx.current = e.touches[0].clientX }, onTouchEnd: (e) => { if (sx.current === null) return; const dx = e.changedTouches[0].clientX - sx.current; sx.current = null; if (Math.abs(dx) > 70) { navigator.vibrate?.(6); if (dx > 0) setOff((o) => o - 1); else setOff((o) => Math.min(0, o + 1)) } } }

  const change = st.prevSpent > 0 ? ((st.spent - st.prevSpent) / st.prevSpent) * 100 : null
  const saved = st.inc - st.tot

  return (
    <div className="space-y-4">
      <button onClick={onReport} className="flex w-full items-center gap-3 rounded-3xl bg-indigo-50 p-4 text-left text-indigo-900 ring-1 ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-100 dark:ring-indigo-500/20 active:scale-[.99]">
        <span className="text-3xl">📄</span>
        <span className="flex-1"><span className="block font-bold">{t('Monthly PDF report')}</span><span className="text-xs opacity-70">Download or share on WhatsApp</span></span>
        <span className="text-xl">›</span>
      </button>
      <Seg value={mode} onChange={(v) => { setMode(v); setOff(0) }} options={[{ value: 'daily', label: t('Daily') }, { value: 'weekly', label: t('Weekly') }, { value: 'monthly', label: t('Monthly') }, { value: 'yearly', label: t('Yearly') }]} />

      <div className="flex items-center justify-between">
        <button onClick={() => setOff(off - 1)} className="grid h-10 w-10 place-items-center rounded-full bg-white dark:bg-slate-900 text-xl dark:text-white ring-1 ring-slate-200 dark:ring-slate-800">‹</button>
        <div className="text-center">
          <div className="font-bold text-slate-900 dark:text-white">{r.label}</div>
          {off !== 0 && <button onClick={() => setOff(0)} className="text-xs font-semibold text-indigo-600">{t('Back to current')}</button>}
        </div>
        <button disabled={off >= 0} onClick={() => setOff(off + 1)} className="grid h-10 w-10 place-items-center rounded-full bg-white dark:bg-slate-900 text-xl dark:text-white ring-1 ring-slate-200 dark:ring-slate-800 disabled:opacity-30">›</button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">{t('Spent')}</div>
          <div className="text-2xl font-extrabold text-rose-600 tabular-nums"><CountUp v={st.spent} fmt={money} /></div>
          {sel && <button onClick={() => setSel('')} className="mt-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{catMap[sel]?.icon} {catMap[sel]?.name} ✕</button>}
          {change !== null && <div className={`text-xs font-semibold ${change > 0 ? 'text-rose-500' : 'text-emerald-600'}`}>{change > 0 ? '▲' : '▼'} {Math.abs(change).toFixed(0)}% vs previous</div>}
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">{t(saved >= 0 ? 'Saved' : 'Overspent')}</div>
          <div className={`text-2xl font-extrabold tabular-nums ${saved >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{money(Math.abs(saved))}</div>
          <div className="text-xs text-slate-500">Income {money(st.inc)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">{t('Avg / day')}</div>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums"><CountUp v={st.avg} fmt={money} /></div>
          <div className="text-xs text-slate-500">{st.count} expenses</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">{t('Biggest')}</div>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">{st.biggest ? money(st.biggest.amount) : '—'}</div>
          <div className="truncate text-xs text-slate-500">{st.biggest ? (st.biggest.note || catMap[st.biggest.catId]?.name) : 'No expense'}</div>
        </Card>
      </div>

      <Card className="p-4">
        <h3 className="mb-2 flex items-center justify-between font-bold text-slate-900 dark:text-white">{t('Spending trend')}{sel && <span className="text-xs font-semibold" style={{ color: catMap[sel]?.color }}>{catMap[sel]?.icon} {catMap[sel]?.name}</span>}</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={st.trend} margin={{ left: -18, right: 4, top: 8 }}>
              <CartesianGrid vertical={false} stroke="#94a3b833" />
              <XAxis dataKey="k" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={mode === 'monthly' ? 4 : 0} />
              <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={shortMoney} />
              <Tooltip {...tip} formatter={(v) => [money(v), 'Spent']} />
              <RBar dataKey="v" radius={[8, 8, 0, 0]} maxBarSize={28} onClick={(d) => { navigator.vibrate?.(8); setPick(pick?.d === d.d ? null : { d: d.d, k: d.k }) }} style={{ cursor: 'pointer' }}>
                {st.trend.map((d, i) => <Cell key={i} fill={pick?.d === d.d ? '#f59e0b' : d.on ? '#ec4899' : sel ? catMap[sel]?.color || '#6366f1' : '#6366f1'} opacity={pick && pick.d !== d.d ? 0.4 : 1} />)}
              </RBar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-1 text-center text-[10px] text-slate-400">👆 {t('Tap a bar to see its entries · swipe to change period')}</p>
        {pick && !pick.cal && (
          <div className="mt-2 rounded-2xl bg-amber-50 p-2.5 anim-pop dark:bg-amber-500/10">
            <div className="mb-1 flex justify-between text-xs font-bold text-amber-800 dark:text-amber-200"><span>{pick.k} · {pickList.length} {t('entries')}</span><span>{money(sum(pickList))}</span></div>
            {pickList.length === 0 ? <div className="text-xs text-slate-500">—</div> : pickList.slice(0, 8).map((x) => (
              <div key={x.id} className="flex items-center gap-2 py-1 text-sm"><span>{catMap[x.catId]?.icon}</span><span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200">{x.note || catMap[x.catId]?.name}</span><span className="text-[10px] text-slate-400">{x.date.slice(5)}</span><span className="font-bold tabular-nums text-slate-900 dark:text-white">{money(x.amount)}</span></div>))}
          </div>
        )}
      </Card>

      {mode === 'monthly' && st.cal.length > 0 && (() => {
        const mx = Math.max(1, ...st.cal.map((d) => d.e))
        return (
          <Card className="p-4">
            <h3 className="mb-2 font-bold text-slate-900 dark:text-white">📅 {t('Calendar')}</h3>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => <div key={i}>{x}</div>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {Array.from({ length: st.cal[0].w }).map((_, i) => <div key={'b' + i} />)}
              {st.cal.map((d) => (
                <button key={d.s} onClick={() => { navigator.vibrate?.(6); setPick(pick?.d === d.s ? null : { d: d.s, k: fmtDate(d.s), cal: true }) }}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-[10px] transition ${pick?.d === d.s ? 'ring-2 ring-amber-400' : ''} ${d.s === today() ? 'ring-1 ring-indigo-400' : ''}`}
                  style={{ background: d.e ? `rgba(244,63,94,${0.08 + 0.42 * (d.e / mx)})` : 'rgba(148,163,184,.08)' }}>
                  <span className="font-bold text-slate-700 dark:text-slate-200">{d.n}</span>
                  {d.e > 0 && <span className="tabular-nums leading-none text-rose-700 dark:text-rose-300">{shortMoney(d.e)}</span>}
                  {d.i > 0 && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-slate-400">🟥 {t('darker = more spent')} · 🟢 {t('income day')} · 👆 {t('tap a day')}</p>
            {pick?.cal && <div className="mt-2 rounded-2xl bg-amber-50 p-2.5 dark:bg-amber-500/10"><div className="mb-1 flex justify-between text-xs font-bold text-amber-800 dark:text-amber-200"><span>{pick.k} · {pickList.length} {t('entries')}</span><span>{money(sum(pickList))}</span></div>
              {pickList.slice(0, 8).map((x) => <div key={x.id} className="flex items-center gap-2 py-1 text-sm"><span>{catMap[x.catId]?.icon}</span><span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200">{x.note || catMap[x.catId]?.name}</span><span className="font-bold tabular-nums text-slate-900 dark:text-white">{money(x.amount)}</span></div>)}</div>}
          </Card>
        )
      })()}

      {st.sources.length > 0 && (
        <Card className="p-4">
          <h3 className="mb-1 font-bold text-slate-900 dark:text-white">💼 {t('Salary vs other money')}</h3>
          <p className="mb-2 text-[10px] text-slate-400">{t('Choose “Paid from” while adding an expense. Untagged spends count under Salary.')}</p>
          <div className="space-y-2">
            {st.sources.map(({ c, inn, out, top, bal }) => {
              const left = inn - out
              return (
                <div key={c.id} className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="flex items-center justify-between"><span className="font-semibold text-slate-800 dark:text-slate-100">{c.icon} {c.name}</span><span className={`text-sm font-extrabold tabular-nums ${left >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{left >= 0 ? t('Left') : t('Over')} {money(Math.abs(left))}</span></div>
                  <div className="mt-1 grid grid-cols-2 gap-2 text-xs"><div className="text-emerald-700 dark:text-emerald-300">⬇️ {t('Received')} <b className="tabular-nums">{money(inn)}</b></div><div className="text-right text-rose-700 dark:text-rose-300">⬆️ {t('Spent')} <b className="tabular-nums">{money(out)}</b></div></div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-rose-400" style={{ width: Math.min(100, inn ? (out / inn) * 100 : 100) + '%' }} /></div>
                  {c.id !== 'salary' && <div className="mt-1 text-[11px] font-semibold text-slate-500">{t('Total balance (all time)')}: <span className={bal >= 0 ? 'text-emerald-600' : 'text-rose-600'}>{money(bal)}</span></div>}
                  {top.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1">{top.map(([id, v]) => <span key={id} className="rounded-full bg-white px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">{catMap[id]?.icon} {money(v)}</span>)}</div>}
                </div>
              )
            })}
          </div>
        </Card>
      )}

      <button onClick={() => setNotesOpen(true)} className="w-full rounded-2xl bg-white py-3 text-sm font-bold text-indigo-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">📝 {t('Note-wise summary')}</button>
      <Sheet open={notesOpen} onClose={() => setNotesOpen(false)} title={`📝 ${t('Note-wise summary')}`}>
        <Seg className="mb-3" value={nAll ? 'all' : 'p'} onChange={(v) => setNAll(v === 'all')} options={[{ value: 'p', label: r.label || t('This period') }, { value: 'all', label: t('All time') }]} />
        {(() => {
          const g = {}
          for (const x of live) if (x.type === 'expense' && (nAll || inRange(x.date, r)) && (!sel || x.catId === sel)) {
            const k = (x.note || '').trim().toLowerCase() || '— ' + (catMap[x.catId]?.name || '')
            const o = (g[k] = g[k] || { k, label: (x.note || '').trim() || '(' + t('no note') + ') ' + (catMap[x.catId]?.name || ''), v: 0, n: 0, icon: catMap[x.catId]?.icon, last: '' })
            o.v += +x.amount || 0; o.n++; if (x.date > o.last) o.last = x.date
          }
          const q = nq.trim().toLowerCase()
          const rows = Object.values(g).filter((o) => !q || o.k.includes(q)).sort((a, b) => b.v - a.v)
          const tot = rows.reduce((a, o) => a + o.v, 0) || 1
          return <>
            <input value={nq} onChange={(e) => setNq(e.target.value)} placeholder={'🔍 ' + t('Search note')} className="mb-3 w-full rounded-2xl bg-slate-50 px-4 py-2.5 text-sm outline-none ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700" />
            {rows.length === 0 ? <Empty icon="📝" text={t('No entries found')} /> : <div className="space-y-2">{rows.map((o) => (
              <div key={o.k} className="rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <div className="flex items-center gap-2 text-sm"><span>{o.icon}</span><span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-100">{o.label}</span><span className="font-bold tabular-nums text-slate-900 dark:text-white">{money(o.v)}</span></div>
                <div className="mt-1 flex items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-indigo-400" style={{ width: (o.v / tot) * 100 + '%' }} /></div><span className="text-[10px] text-slate-500">{o.n}× · {fmtDate(o.last)}</span></div>
              </div>))}</div>}
          </>
        })()}
      </Sheet>

      <Card className="p-4">
        <h3 className="mb-2 font-bold text-slate-900 dark:text-white">{t('Where money went')}</h3>
        {st.pie.length === 0 ? <Empty icon="🥧" text="No expenses in this period" /> : (
          <>
            <div className="relative h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={st.pie} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none" onClick={(d) => tapCat(d.id)}>
                    {st.pie.map((p) => <Cell key={p.id} fill={p.color} opacity={sel && sel !== p.id ? 0.25 : 1} />)}
                  </Pie>
                  <Tooltip {...tip} formatter={(v, n) => [money(v), n]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <div><div className="text-[11px] uppercase text-slate-500">Total</div><div className="text-xl font-extrabold text-slate-900 dark:text-white">{money(sel ? st.spent : st.tot)}</div></div>
              </div>
            </div>
            <div className="mt-3 space-y-2.5">
              {st.pie.map((p) => (
                <div key={p.id} onClick={() => tapCat(p.id)} className={`cursor-pointer rounded-xl p-1 transition ${sel === p.id ? 'bg-slate-100 dark:bg-slate-800' : sel ? 'opacity-40' : ''}`}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-200">{p.icon} {p.name}</span>
                    <span className="tabular-nums text-slate-500">{money(p.value)} · {((p.value / st.tot) * 100).toFixed(0)}%</span>
                  </div>
                  <Bar value={p.value} max={st.tot} color={p.color} />
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      <Card className="p-4">
        <h3 className="mb-3 font-bold text-slate-900 dark:text-white">{t('Paid via')}</h3>
        {st.spent === 0 ? <Empty icon="💳" text="Nothing yet" /> : (
          <div className="space-y-2.5">
            {METHODS.filter((m) => st.byMethod[m.id]).map((m) => (
              <div key={m.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="text-slate-700 dark:text-slate-200">{m.icon} {m.id}</span><span className="tabular-nums text-slate-500">{money(st.byMethod[m.id])}</span></div>
                <Bar value={st.byMethod[m.id]} max={st.spent} color={m.id === 'Paytm' ? '#00baf2' : '#6366f1'} />
              </div>
            ))}
          </div>
        )}
      </Card>

      {mode === 'monthly' && (
        <Card className="p-4">
          <h3 className="mb-2 font-bold text-slate-900 dark:text-white">{t('Last 6 months')}</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={st.hist} margin={{ left: -18, right: 4, top: 8 }}>
                <CartesianGrid vertical={false} stroke="#94a3b833" />
                <XAxis dataKey="k" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={shortMoney} />
                <Tooltip {...tip} formatter={(v, n) => [money(v), n]} />
                <RBar dataKey="Income" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={18} />
                <RBar dataKey="Spent" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex justify-center gap-4 text-xs text-slate-500"><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />Income</span><span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-indigo-500" />Spent</span></div>
        </Card>
      )}
    </div>
  )
}
