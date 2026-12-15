import { useMemo } from 'react'
import { t } from '../lib/i18n'
import { money, today, sum } from '../lib/store'
import { dailyCatIds } from '../lib/daily'
import { lazy, Suspense } from 'react'
const CatSummary = lazy(() => import('./CatSummary'))
import { useState } from 'react'

// Home: today's spend per daily category (tap = quick add) + one-glance month summary
export default function DailyStrip({ data, catMap, onQuick }) {
  const [cat, setCat] = useState('')
  const s = useMemo(() => {
    const s0 = {}
    const td = today(), ym = td.slice(0, 7), day = +td.slice(8)
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1)
    const pym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const exp = data.txns.filter((x) => !x.deleted && x.type === 'expense')
    const todayExp = exp.filter((x) => x.date === td)
    const ids = dailyCatIds(data)
    const daily = ids.map((id) => ({ id, c: catMap[id], v: sum(todayExp.filter((x) => x.catId === id)), lim: +(catMap[id]?.daily || 0) })).filter((r) => r.c)
    const mon = exp.filter((x) => x.date.startsWith(ym)), prev = exp.filter((x) => x.date.startsWith(pym) && +x.date.slice(8) <= day)
    const by = {}; mon.forEach((x) => { by[x.catId] = (by[x.catId] || 0) + x.amount })
    const topId = Object.keys(by).sort((a, b) => by[b] - by[a])[0]
    const m = sum(mon), p = sum(prev)
    s0.mon = mon; s0.prev = prev; s0.ym = ym
    return { ...s0, daily, today: sum(todayExp), m, pct: p ? Math.round(((m - p) / p) * 100) : null, top: topId && { c: catMap[topId], v: by[topId] } }
  }, [data, catMap])

  return (
    <div className="space-y-3">
      <div className="rounded-3xl bg-white p-3.5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">⭐ {t('Daily spends')} · {t('Today')}</div>
          <div className="text-sm font-extrabold tabular-nums text-rose-600">{money(s.today)}</div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {s.daily.map(({ id, c, v, lim }) => {
            const over = lim && v > lim, near = lim && v > lim * 0.8
            const ring = over ? '#ef4444' : near ? '#f59e0b' : c.color
            return (
              <button key={id} onClick={() => { navigator.vibrate?.(8); onQuick(id) }} className="relative flex flex-col items-center gap-0.5 rounded-2xl p-2 ring-2 transition active:scale-95" style={{ background: c.color + '1f', '--tw-ring-color': ring }}>
                <span className="text-2xl">{c.icon}</span>
                <span className="w-full truncate text-center text-[10px] font-semibold text-slate-600 dark:text-slate-300">{c.name.split(' ')[0]}</span>
                <span className={`text-xs font-extrabold tabular-nums ${v ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>{money(v)}</span>
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-indigo-600 text-[11px] font-bold text-white shadow">+</span>
              </button>
            )
          })}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-rose-50 p-3 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"><div className="text-[10px] font-semibold uppercase opacity-70">{t('This month')}</div><div className="text-base font-extrabold tabular-nums">{money(s.m)}</div></div>
        <div className={`rounded-2xl p-3 ${s.pct === null ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' : s.pct > 0 ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}><div className="text-[10px] font-semibold uppercase opacity-70">{t('vs last month')}</div><div className="text-base font-extrabold">{s.pct === null ? '—' : `${s.pct > 0 ? '▲' : '▼'} ${Math.abs(s.pct)}%`}</div></div>
        <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"><div className="text-[10px] font-semibold uppercase opacity-70">{t('Top')}</div><div className="truncate text-sm font-extrabold">{s.top ? `${s.top.c?.icon || ''} ${money(s.top.v)}` : '—'}</div></div>
      </div>
    </div>
  )
}
