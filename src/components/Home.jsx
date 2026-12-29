import { lazy, Suspense, useMemo, useState } from 'react'
const CatSummary = lazy(() => import('./CatSummary'))
import { Card, Gauge, Bar, Btn, Empty, useCount } from './ui'
import TxnRow from './TxnRow'
import InstallCard from './InstallCard'
import Insights from './Insights'
import QuickAdd from '../features/QuickAdd'
import { UpcomingBills } from '../features/billsCore'
import { StreakCard } from '../features/Streak'
import { t } from '../lib/i18n'
import { cycleRange, weekRange, today, inRange, sum, money, fmtDate, daysBetween, parseYmd } from '../lib/store'
import { cycleSummary, WALLETS } from '../lib/wallets'
import DailyStrip from './DailyStrip'

function Stat({ label, value, sub, icon, tone = 'slate' }) {
  const v = useCount(value)
  const c = { rose: 'text-rose-600', emerald: 'text-emerald-600', slate: 'text-slate-900 dark:text-white' }[tone]
  return (
    <Card className="p-3.5">
      <div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><span>{icon}</span>{label}</div>
      <div className={`mt-1 text-lg font-extrabold tabular-nums ${c}`}>{money(v)}</div>
      {sub && <div className="text-[11px] text-slate-400">{sub}</div>}
    </Card>
  )
}

export default function Home({ data, catMap, onEdit, onDelete, onAddSalary, goto, update, addTxn, undoAdd, flash, streak, earned, openPage, onAdd, onQuick }) {
  const [more, setMore] = useState(() => !!localStorage.getItem('kh_more'))
  const [hq, setHq] = useState('')
  const [sumCat, setSumCat] = useState('')
  const found = useMemo(() => {
    const q = hq.trim().toLowerCase(); if (!q) return []
    return data.txns.filter((x) => !x.deleted && (x.type === 'expense' || x.type === 'income') && ((x.note || '').toLowerCase().includes(q) || (catMap[x.catId]?.name || '').toLowerCase().includes(q) || String(x.amount).startsWith(q))).sort((a, b) => b.date.localeCompare(a.date))
  }, [hq, data.txns, catMap])
  const monTx = useMemo(() => {
    if (!more) return { cur: [], prev: [] }
    const ym = today().slice(0, 7), d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1)
    const pym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const live = data.txns.filter((x) => !x.deleted)
    return { cur: live.filter((x) => x.date.startsWith(ym)), prev: live.filter((x) => x.date.startsWith(pym)) }
  }, [more, data.txns])
  const s = data.settings
  const live = useMemo(() => data.txns.filter((t) => !t.deleted), [data.txns])
  const cyc = cycleRange(new Date(), s.salaryDay)
  const wk = weekRange()
  const td = today()

  const m = useMemo(() => {
    const exp = live.filter((t) => t.type === 'expense')
    const inc = live.filter((t) => t.type === 'income')
    const cExp = exp.filter((t) => !t.imported && !t.noWallet && inRange(t.date, cyc))
    const cInc = inc.filter((t) => !t.imported && !t.noWallet && inRange(t.date, cyc))
    const salaryIn = cInc.some((t) => t.catId === 'salary')
    // "Left" = real money in your wallets (matches Paytm/bank), not salary − spent
    const cs = cycleSummary(data)
    const incomeCycle = sum(cInc)
    const spentCycle = sum(cExp)
    const budgetBase = cs.base
    const daysLeft = daysBetween(td, cyc.end)
    const byCat = {}
    for (const t of cExp) byCat[t.catId] = (byCat[t.catId] || 0) + t.amount
    return {
      today: sum(exp.filter((t) => t.date === td)),
      week: sum(exp.filter((t) => inRange(t.date, wk))),
      spentCycle, incomeCycle, budgetBase, salaryIn, daysLeft,
      wallet: cs.total, bal: cs.bal, bills: cs.bills, goals: cs.goals, free: cs.free,
      perDay: cs.perDay, carry: cs.carry,
      avgDay: spentCycle / Math.max(1, daysBetween(cyc.start, td)),
      byCat,
    }
  }, [data, live, cyc.start, cyc.end, wk.start, td])

  const recent = [...live].sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt).slice(0, 6)
  const budgets = data.categories.filter((c) => !c.deleted && c.kind === 'expense' && (c.budget > 0 || m.byCat[c.id]))
    .sort((a, b) => (m.byCat[b.id] || 0) - (m.byCat[a.id] || 0)).slice(0, 6)
  const hr = new Date().getHours()
  const greet = t(hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening')
  const noEntryToday = !data.txns.some((x) => !x.deleted && x.date === td) && !(data.noSpend || []).some((n) => n.id === td && !n.deleted)

  return (
    <div className="space-y-4">
      <InstallCard />
      <div className="relative overflow-hidden rounded-[28px] bg-white p-5 pb-4 text-slate-800 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-white dark:ring-slate-800">
        <div className="hidden" />
        <div className="hidden" />
        <div className="relative flex items-start justify-between">
          <div>
            <div className="text-sm text-slate-500 dark:text-slate-400">{greet}{s.name ? ', ' + s.name : ''} 👋</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(cyc.start)} – {fmtDate(cyc.end)} · {m.daysLeft} {t('days left')}</div>
          </div>
          <button aria-label="Hide amounts" onClick={() => { const on = document.documentElement.classList.toggle('hide-amt'); localStorage.setItem('kh_hide', on ? '1' : '') }} className="mr-1.5 rounded-full bg-indigo-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-bold active:scale-95">👁️</button>
          <button onClick={() => openPage('ai')} className="flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold backdrop-blur active:scale-95">✨ AI</button>
        </div>
        <div className="relative mt-2">
          <div className="py-3 text-center">
            <div className="text-xs uppercase tracking-widest text-slate-500 dark:text-slate-400">इस महीने खर्च</div>
            <div className="text-5xl font-extrabold tabular-nums text-rose-600">{money(m.spentCycle)}</div>
            <div className="mt-2 flex justify-center gap-2 text-sm">
              <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">आज {money(m.today)}</span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">बचा {money(m.wallet)}</span>
            </div>
          </div>
        </div>
        <div className="relative mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-indigo-50 dark:bg-slate-800 p-2"><div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">{t('Income')}</div><div className="text-sm font-bold">{money(m.incomeCycle)}</div>{m.carry ? <div className="text-[10px] text-emerald-600">+{money(m.carry)} पिछला बचा</div> : null}</div>
          <div className="rounded-2xl bg-indigo-50 dark:bg-slate-800 p-2"><button onClick={() => openPage('wallets')} className="w-full"><div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">💙 Paytm</div><div className="text-sm font-bold">{money(m.bal.paytm)}</div></button></div>
          <div className="rounded-2xl bg-indigo-50 dark:bg-slate-800 p-2"><div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">{t('Safe / day')}</div><div className="text-sm font-bold">{money(m.perDay)}</div></div>
        </div>
      </div>

      {(() => {
        const hr = new Date().getHours(), td = new Date().toISOString().slice(0, 10)
        const none = !data.txns.some((x) => !x.deleted && x.date === today())
        const lb = localStorage.getItem('kharcha_last_backup') || ''
        const old = !lb || (Date.now() - new Date(lb).getTime()) / 864e5 > 7
        return <>
          {hr >= 20 && none && <Card className="flex items-center gap-3 border-l-4 border-amber-500 p-3.5"><span className="text-2xl">🌙</span><div className="flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{t('Did you add today’s spends?')}</div><Btn className="py-2 text-sm" onClick={onAdd}>+ {t('Add')}</Btn></Card>}
          {old && data.txns.length > 5 && <Card className="flex items-center gap-3 border-l-4 border-sky-500 p-3.5"><span className="text-2xl">💾</span><div className="flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{t('No backup in 7 days – keep your data safe')}</div><Btn variant="soft" className="py-2 text-sm" onClick={() => goto('more')}>{t('Backup')}</Btn></Card>}
        </>
      })()}
      <input value={hq} onChange={(e) => setHq(e.target.value)} placeholder={'🔍  ' + t('Search entries, category, #tag, amount')} className="w-full rounded-2xl bg-white px-4 py-3 text-sm outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 dark:bg-slate-900 dark:text-white dark:ring-slate-800" />
      {hq.trim() && (
        <Card className="overflow-hidden">
          <div className="bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-500 dark:bg-slate-800/50">{found.length} {t('entries')} · {money(found.reduce((a, x) => a + (x.type === 'expense' ? x.amount : 0), 0))}</div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">{found.slice(0, 30).map((x) => <TxnRow key={x.id} t={x} cat={catMap[x.catId]} onClick={() => onEdit(x)} onDelete={() => onDelete(x)} />)}</div>
        </Card>
      )}
      {m.daysLeft <= 3 && m.incomeCycle - m.spentCycle > 0 && (
        <Card className="flex items-center gap-3 border-l-4 border-emerald-500 p-3.5"><span className="text-2xl">🎉</span><div className="flex-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{t('This month you saved')} {money(m.incomeCycle - m.spentCycle)}. {t('Put it in a goal?')}</div><Btn variant="soft" className="py-2 text-sm" onClick={() => openPage('goals')}>🎯 {t('Goals')}</Btn></Card>
      )}
      <DailyStrip data={data} catMap={catMap} onQuick={onQuick} />

      {!m.salaryIn && (
        <Card className="flex items-center gap-3 p-4">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-100 text-2xl dark:bg-emerald-500/15">💼</div>
          <div className="flex-1">
            <div className="font-semibold text-slate-800 dark:text-slate-100">{t('Salary credited?')}</div>
            <div className="text-xs text-slate-500">{+s.salary > 0 ? `Add ${money(s.salary)} for this cycle in one tap` : 'Set your salary in More → Salary'}</div>
          </div>
          {+s.salary > 0
            ? <Btn variant="soft" className="py-2 text-sm" onClick={onAddSalary}>+ {t('Add')}</Btn>
            : <Btn variant="soft" className="py-2 text-sm" onClick={() => goto('more')}>{t('Set')}</Btn>}
        </Card>
      )}

      {noEntryToday && new Date().getHours() >= 20 && (
        <Card className="flex items-center gap-3 border-l-4 border-indigo-500 p-4">
          <span className="text-2xl">⏰</span>
          <div className="flex-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{t("Did you add today's expenses?")}</div>
          <Btn variant="soft" className="py-2 text-sm" onClick={onAdd}>{t('Add now')}</Btn>
        </Card>
      )}

      <UpcomingBills data={data} catMap={catMap} update={update} addTxn={addTxn} flash={flash} onOpen={() => openPage('bills')} />

      <div className="grid grid-cols-4 gap-2">
        {[['wallets', '👛', 'Wallets'], ['goals', '🎯', 'Goals'], ['import', '📥', 'Import'], ['ai', '✨', 'Ask AI'], ['bills', '🧾', 'Bills'], ['udhaar', '🤝', 'Udhaar'], ['shopping', '🛒', 'Shopping'], ['report', '📊', 'Report']].map(([id, ic, label]) => (
          <button key={id} onClick={() => openPage(id)} className="flex flex-col items-center gap-1 rounded-3xl bg-white py-3 shadow-sm ring-1 ring-slate-200/60 transition active:scale-95 dark:bg-slate-900 dark:ring-slate-800">
            <span className="text-2xl">{ic}</span>
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{t(label)}</span>
          </button>
        ))}
      </div>

      <QuickAdd data={data} catMap={catMap} update={update} addTxn={addTxn} undoAdd={undoAdd} flash={flash} />


      <button onClick={() => { const v = !more; setMore(v); localStorage.setItem('kh_more', v ? '1' : '') }} className="w-full rounded-2xl bg-white py-2.5 text-sm font-bold text-indigo-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">{more ? '▲ ' + t('Show less') : '▼ ' + t('See more – summary, streak, insights')}</button>
      {more && <>
      <Suspense fallback={null}><CatSummary txns={monTx.cur} prevTxns={monTx.prev} catMap={catMap} range={{ start: td.slice(0, 8) + '01' }} period="month" cat={sumCat} onCat={setSumCat} /></Suspense>
      <div className="grid grid-cols-3 gap-2">
        <Stat icon="☀️" label={t('Today')} value={m.today} tone="rose" />
        <Stat icon="🗓️" label={t('Week')} value={m.week} />
        <Stat icon="📊" label={t('Avg/day')} value={m.avgDay} />
      </div>

      <StreakCard data={data} update={update} streak={streak} earned={earned} onOpen={() => openPage('badges')} />

      <Insights data={data} catMap={catMap} update={update} flash={flash} />

      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white">{t('Category budgets')}</h3>
          <button onClick={() => goto('more', 'cats')} className="text-xs font-semibold text-indigo-600">{t('Manage')}</button>
        </div>
        {budgets.length === 0 ? <Empty icon="🎯" text={t('No spending yet this cycle')} /> : (
          <div className="space-y-3">
            {budgets.map((c) => (
              <div key={c.id}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-slate-700 dark:text-slate-200">{c.icon} {c.name}</span>
                  <span className="tabular-nums text-slate-500">{money(m.byCat[c.id] || 0)}{c.budget > 0 && <span className="text-slate-400"> / {money(c.budget)}</span>}</span>
                </div>
                <Bar value={m.byCat[c.id] || 0} max={c.budget > 0 ? c.budget : m.spentCycle} color={c.color} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4">
          <h3 className="font-bold text-slate-900 dark:text-white">{t('Recent')}</h3>
          <button onClick={() => goto('history')} className="text-xs font-semibold text-indigo-600">{t('See all')}</button>
        </div>
        {recent.length === 0 ? <Empty text={t('Tap + to add your first expense')} /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recent.map((t) => (
              <div key={t.id}>
                <TxnRow t={t} cat={catMap[t.catId]} onClick={() => onEdit(t)} onDelete={onDelete} />
              </div>
            ))}
          </div>
        )}
      </Card>
      </>}
      <p className="text-center text-[11px] text-slate-400">{fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })} · {parseYmd(td).getFullYear()}</p>
      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-slate-400">
        <img src="./me.jpg" alt="Manish Shukla" className="h-7 w-7 rounded-full object-cover ring-2 ring-indigo-400/60" />
        <span>Designed by <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text font-semibold text-transparent">Manish Shukla</span></span>
      </div>
    </div>
  )
}
