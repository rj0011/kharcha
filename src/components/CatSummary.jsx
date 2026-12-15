import { useMemo, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from 'recharts'
import { t } from '../lib/i18n'
import { Card } from './ui'
import { money, shortMoney, sum } from '../lib/store'

// Category-wise summary for the selected period: donut + ranked bars + trend
export default function CatSummary({ txns, catMap, prevTxns, range, period, cat, onCat }) {
  const [mode, setMode] = useState('expense')
  const rows = useMemo(() => {
    const m = {}
    txns.filter((x) => x.type === mode).forEach((x) => { m[x.catId] = (m[x.catId] || 0) + (+x.amount || 0) })
    const pm = {}
    ;(prevTxns || []).filter((x) => x.type === mode).forEach((x) => { pm[x.catId] = (pm[x.catId] || 0) + (+x.amount || 0) })
    const tot = Object.values(m).reduce((a, b) => a + b, 0) || 1
    return Object.entries(m).map(([id, v]) => {
      const c = catMap[id] || { name: 'Other', icon: '📦', color: '#64748b' }
      return { id, v, pct: (v / tot) * 100, name: c.name, icon: c.icon, color: c.color || '#64748b', prev: pm[id] || 0, n: txns.filter((x) => x.catId === id && x.type === mode).length }
    }).sort((a, b) => b.v - a.v)
  }, [txns, prevTxns, catMap, mode])
  const total = rows.reduce((a, r) => a + r.v, 0)

  const trend = useMemo(() => {
    if (!range?.start || period === 'day') return []
    const byMonth = period === 'year', byYear = period === 'all'
    const m = {}
    txns.filter((x) => x.type === mode && (!cat || x.catId === cat)).forEach((x) => {
      const k = byYear ? x.date.slice(0, 4) : byMonth ? x.date.slice(0, 7) : x.date
      m[k] = (m[k] || 0) + (+x.amount || 0)
    })
    return Object.keys(m).sort().map((k) => ({ k: byYear ? k : byMonth ? new Date(k + '-01').toLocaleDateString('en-IN', { month: 'short' }) : +k.slice(8), v: Math.round(m[k]) }))
  }, [txns, range, period, mode, cat])

  if (!rows.length) return null
  const top = rows[0]
  const avg = trend.length ? total / trend.length : 0
  const peak = trend.reduce((a, b) => (b.v > (a?.v || 0) ? b : a), null)

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-slate-700 dark:border-slate-800 dark:text-slate-200">
        <div className="text-xs font-bold uppercase tracking-wide">📊 {t('Category summary')}</div>
        <div className="flex rounded-full bg-slate-100 p-0.5 dark:bg-slate-800 text-[11px] font-bold">
          {[['expense', t('Spent')], ['income', t('Received')]].map(([v, l]) =>
            <button key={v} onClick={() => setMode(v)} className={`rounded-full px-2.5 py-0.5 ${mode === v ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'}`}>{l}</button>)}
        </div>
      </div>

      <div className="flex items-center gap-3 p-4">
        <div className="relative h-32 w-32 shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={rows} dataKey="v" innerRadius={42} outerRadius={62} paddingAngle={2} stroke="none" onClick={(d) => onCat(cat === d.id ? '' : d.id)}>
                {rows.map((r) => <Cell key={r.id} fill={r.color} opacity={cat && cat !== r.id ? 0.25 : 1} />)}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div><div className="text-[10px] font-semibold uppercase text-slate-400">{t('Total')}</div><div className="text-sm font-extrabold tabular-nums text-slate-800 dark:text-white">{shortMoney(total)}</div></div>
          </div>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5 text-xs">
          <div className="rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60"><span className="text-slate-500">{t('Top')}: </span><b className="text-slate-800 dark:text-white">{top.icon} {top.name}</b> <span className="font-bold" style={{ color: top.color }}>{Math.round(top.pct)}%</span></div>
          <div className="rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60"><span className="text-slate-500">{t('Categories')}: </span><b className="text-slate-800 dark:text-white">{rows.length}</b></div>
          {avg > 0 && trend.length > 1 && <div className="rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60"><span className="text-slate-500">{t('Avg')}/{period === 'year' ? t('month') : period === 'all' ? t('year') : t('day')}: </span><b className="text-slate-800 dark:text-white">{money(avg)}</b></div>}
        </div>
      </div>

      <div className="space-y-2.5 px-4 pb-3">
        {rows.map((r) => {
          const d = r.prev ? Math.round(((r.v - r.prev) / r.prev) * 100) : null
          return (
            <button key={r.id} onClick={() => onCat(cat === r.id ? '' : r.id)} className={`block w-full text-left transition ${cat && cat !== r.id ? 'opacity-40' : ''}`}>
              <div className="flex items-center gap-2 text-sm">
                <span className="grid h-7 w-7 place-items-center rounded-lg text-base" style={{ background: r.color + '22' }}>{r.icon}</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-slate-100">{r.name} <span className="text-[11px] font-normal text-slate-400">· {r.n}</span></span>
                {d !== null && <span className={`text-[10px] font-bold ${(mode === 'expense' ? d > 0 : d < 0) ? 'text-rose-500' : 'text-emerald-500'}`}>{d > 0 ? '▲' : '▼'}{Math.abs(d)}%</span>}
                <span className="font-bold tabular-nums text-slate-800 dark:text-white">{money(r.v)}</span>
              </div>
              <div className="ml-9 mt-1 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full" style={{ width: r.pct + '%', background: r.color }} /></div>
                <span className="w-8 text-right text-[10px] font-semibold text-slate-500">{Math.round(r.pct)}%</span>
              </div>
            </button>
          )
        })}
      </div>

      {trend.length > 1 && (
        <div className="border-t border-slate-100 px-2 pb-2 pt-3 dark:border-slate-800">
          <div className="mb-1 flex justify-between px-2 text-[11px] font-semibold text-slate-500">
            <span>📈 {t('Trend')}{cat && catMap[cat] ? ` · ${catMap[cat].icon} ${catMap[cat].name}` : ''}</span>
            {peak && <span>{t('Peak')}: {peak.k} · {money(peak.v)}</span>}
          </div>
          <div className="h-28">
            <ResponsiveContainer>
              <BarChart data={trend} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#818cf8" /><stop offset="1" stopColor="#a5b4fc" /></linearGradient></defs>
                <XAxis dataKey="k" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <Tooltip cursor={{ fill: 'rgba(99,102,241,.08)' }} formatter={(v) => money(v)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="v" fill="url(#kg)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      {cat && <button onClick={() => onCat('')} className="w-full border-t border-slate-100 py-2 text-xs font-bold text-indigo-600 dark:border-slate-800">✕ {t('Clear category filter')}</button>}
    </Card>
  )
}
