import { lazy, Suspense, useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Sankey } from 'recharts'
import { Card } from './ui'
import { money, shortMoney, ymd, parseYmd, addDays, pad, sum } from '../lib/store'

const Old = lazy(() => import('./Reports'))
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const TABS = [['day', '📅 दिन'], ['month', '🗓️ महीना'], ['year', '📆 साल']]

function range(mode, d) {
  if (mode === 'day') { const s = ymd(d); return { start: s, end: s, label: d.toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }) } }
  if (mode === 'month') { const y = d.getFullYear(), m = d.getMonth(); return { start: `${y}-${pad(m + 1)}-01`, end: ymd(new Date(y, m + 1, 0)), label: `${MON[m]} ${y}` } }
  const y = d.getFullYear(); return { start: `${y}-01-01`, end: `${y}-12-31`, label: String(y) }
}
function shift(mode, d, n) {
  if (mode === 'day') return addDays(d, n)
  if (mode === 'month') return new Date(d.getFullYear(), d.getMonth() + n, 1)
  return new Date(d.getFullYear() + n, 0, 1)
}

// Simple flow diagram: Income → Spent / Saved, Spent → top categories
function Flow({ income, cats, total }) {
  const top = cats.slice(0, 5), rest = total - top.reduce((x, c) => x + c.v, 0)
  const nodes = [], links = [], id = (n) => { let i = nodes.findIndex((x) => x.name === n); if (i < 0) { nodes.push({ name: n }); i = nodes.length - 1 } return i }
  const inc = Math.max(income, total), add = (a, b, v) => v > 0 && links.push({ source: id(a), target: id(b), value: v })
  add('Income', 'खर्च', total); add('Income', 'बचत', inc - total)
  top.forEach((c) => add('खर्च', c.name, c.v)); add('खर्च', 'बाकी', rest)
  if (!links.length) return null
  return (
    <Card className="p-3">
      <div className="mb-1 text-sm font-bold text-slate-700 dark:text-slate-200">🔀 पैसा कहाँ गया (Flow)</div>
      <ResponsiveContainer width="100%" height={220}>
        <Sankey data={{ nodes, links }} nodePadding={18} margin={{ left: 4, right: 70, top: 6, bottom: 6 }} link={{ stroke: '#a5b4fc' }}
          node={({ x, y, width, height, payload }) => (
            <g><rect x={x} y={y} width={width} height={height} fill="#6366f1" rx={2} />
              <text x={x + width + 4} y={y + height / 2} fontSize={10} dominantBaseline="middle" fill="currentColor">{payload.name} {shortMoney(payload.value)}</text></g>
          )}>
          <Tooltip formatter={(v) => money(v)} />
        </Sankey>
      </ResponsiveContainer>
    </Card>
  )
}

export default function SimpleReports({ data: allData, oldTxns = [], catMap, onReport }) {
  const [mode, setMode] = useState('month')
  const [old, setOld] = useState(false)
  const lastOld = oldTxns.reduce((m, t) => (t.date > m ? t.date : m), '')
  const [d, setD] = useState(new Date())
  const data = allData
  const [adv, setAdv] = useState(false)
  const r = range(mode, d)

  const v = useMemo(() => {
    const live = data.txns.filter((t) => !t.deleted && t.date >= r.start && t.date <= r.end)
    const exp = live.filter((t) => t.type === 'expense'), inc = live.filter((t) => t.type === 'income')
    const total = sum(exp), income = sum(inc)
    const byCat = {}
    for (const t of exp) byCat[t.catId] = (byCat[t.catId] || 0) + t.amount
    const cats = Object.entries(byCat).map(([id, v]) => ({ id, v, name: (catMap[id]?.icon || '') + ' ' + (catMap[id]?.name || '?'), color: catMap[id]?.color || '#94a3b8' })).sort((a, b) => b.v - a.v)
    let series = []
    if (mode === 'day') {
      // last 7 days ending on this day
      for (let i = 6; i >= 0; i--) { const s = ymd(addDays(parseYmd(r.start), -i)); series.push({ k: s.slice(8), v: sum(data.txns.filter((t) => !t.deleted && t.type === 'expense' && t.date === s)) }) }
    } else if (mode === 'month') {
      const n = +r.end.slice(8)
      for (let i = 1; i <= n; i++) { const s = r.start.slice(0, 8) + pad(i); series.push({ k: String(i), v: sum(exp.filter((t) => t.date === s)) }) }
    } else {
      for (let i = 0; i < 12; i++) { const p = r.start.slice(0, 5) + pad(i + 1); series.push({ k: MON[i].slice(0, 3), v: sum(exp.filter((t) => t.date.startsWith(p))) }) }
    }
    const list = [...exp].sort((a, b) => b.amount - a.amount).slice(0, 8)
    return { total, income, cats, series, list, count: exp.length }
  }, [data.txns, catMap, mode, r.start, r.end])

  if (adv) return <div className="space-y-3"><button onClick={() => setAdv(false)} className="text-sm font-bold text-indigo-600">← Simple Reports</button><Suspense fallback={null}><Old data={data} catMap={catMap} onReport={onReport} /></Suspense></div>

  const avgLabel = mode === 'day' ? null : mode === 'month' ? 'रोज़ औसत' : 'महीना औसत'
  const avg = mode === 'month' ? v.total / v.series.length : mode === 'year' ? v.total / 12 : 0

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
        {TABS.map(([k, l]) => <button key={k} onClick={() => { setMode(k); setD(old && lastOld ? parseYmd(lastOld) : new Date()) }} className={'rounded-xl py-2 text-sm font-bold ' + (mode === k ? 'bg-white text-indigo-700 shadow dark:bg-slate-900 dark:text-indigo-300' : 'text-slate-500')}>{l}</button>)}
      </div>

      <div className="flex items-center justify-between">
        <button onClick={() => setD(shift(mode, d, -1))} className="rounded-full bg-slate-100 px-4 py-2 text-lg dark:bg-slate-800">‹</button>
        <div className="font-bold text-slate-800 dark:text-slate-100">{r.label}</div>
        <button onClick={() => setD(shift(mode, d, 1))} className="rounded-full bg-slate-100 px-4 py-2 text-lg dark:bg-slate-800">›</button>
      </div>

      <Card className="p-4 text-center">
        <div className="text-xs uppercase tracking-widest text-slate-500">कुल खर्च</div>
        <div className="text-4xl font-extrabold tabular-nums text-rose-600">{money(v.total)}</div>
        <div className="mt-1 text-xs text-slate-500">{v.count} entries{avgLabel ? ` · ${avgLabel} ${money(avg)}` : ''}{v.income ? ` · Income ${money(v.income)}` : ''}</div>
      </Card>

      <Card className="p-3">
        <div className="mb-1 text-sm font-bold text-slate-700 dark:text-slate-200">{mode === 'day' ? '📊 पिछले 7 दिन' : mode === 'month' ? '📊 हर दिन का खर्च' : '📈 हर महीने का खर्च'}</div>
        <ResponsiveContainer width="100%" height={170}>
          {mode === 'year'
            ? <LineChart data={v.series}><XAxis dataKey="k" fontSize={10} tickLine={false} axisLine={false} /><Tooltip formatter={(x) => money(x)} /><Line dataKey="v" stroke="#6366f1" strokeWidth={3} dot={{ r: 3 }} /></LineChart>
            : <BarChart data={v.series}><XAxis dataKey="k" fontSize={10} tickLine={false} axisLine={false} interval={mode === 'month' ? 4 : 0} /><Tooltip formatter={(x) => money(x)} /><Bar dataKey="v" fill="#6366f1" radius={[6, 6, 0, 0]} /></BarChart>}
        </ResponsiveContainer>
      </Card>

      {v.cats.length > 0 && (
        <Card className="p-3">
          <div className="mb-1 text-sm font-bold text-slate-700 dark:text-slate-200">🍩 Category के हिसाब से</div>
          <div className="flex items-center gap-2">
            <div className="h-36 w-36 shrink-0">
              <ResponsiveContainer><PieChart><Pie data={v.cats} dataKey="v" innerRadius={38} outerRadius={64} paddingAngle={2}>{v.cats.map((c) => <Cell key={c.id} fill={c.color} />)}</Pie><Tooltip formatter={(x) => money(x)} /></PieChart></ResponsiveContainer>
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              {v.cats.slice(0, 6).map((c) => (
                <div key={c.id}>
                  <div className="flex justify-between text-xs"><span className="truncate">{c.name}</span><b className="tabular-nums">{money(c.v)}</b></div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-1.5 rounded-full" style={{ width: (c.v / v.total) * 100 + '%', background: c.color }} /></div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      <Flow income={v.income} cats={v.cats} total={v.total} />

      {v.list.length > 0 && (
        <Card className="p-3">
          <div className="mb-1 text-sm font-bold text-slate-700 dark:text-slate-200">🔝 सबसे बड़े खर्च</div>
          {v.list.map((t) => (
            <div key={t.id} className="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0 dark:border-slate-800">
              <span className="truncate">{catMap[t.catId]?.icon} {t.note || catMap[t.catId]?.name} <span className="text-xs text-slate-400">{t.date.slice(8)}/{t.date.slice(5, 7)}</span></span>
              <b className="tabular-nums">{money(t.amount)}</b>
            </div>
          ))}
        </Card>
      )}

      {!v.count && <div className="py-6 text-center text-sm text-slate-500">इस {mode === 'day' ? 'दिन' : mode === 'month' ? 'महीने' : 'साल'} कोई खर्च नहीं</div>}
      <button onClick={() => setAdv(true)} className="w-full rounded-2xl bg-slate-100 py-3 text-sm font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">📑 विस्तृत Reports (पुराना view)</button>
    </div>
  )
}
