import { useState } from 'react'
import { Sheet, Btn, Card, Input } from '../components/ui'
import { uid, now, today, money, fmtDate, daysBetween } from '../lib/store'
import { walletBalances } from '../lib/wallets'
import { celebrate } from '../lib/confetti'
import { t } from '../lib/i18n'

const ICONS = ['🎯', '📱', '💻', '🏍️', '🚗', '🏠', '✈️', '🎓', '💍', '🏥', '🎁', '🛡️']
const blank = () => ({ id: uid(), name: '', icon: '🎯', target: '', saved: 0, by: '', log: [] })

export function Ring({ pct, size = 56, color = '#6366f1', children }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth="6" className="text-slate-100 dark:text-slate-800" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, pct))} style={{ transition: 'stroke-dashoffset 1s' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-lg">{children}</div>
    </div>
  )
}

export default function GoalsPage({ open, onClose, data, update, flash }) {
  const goals = (data.goals || []).filter((g) => !g.deleted)
  const [form, setForm] = useState(null)
  const [add, setAdd] = useState(null) // { g, v, out }
  const { total } = walletBalances(data)
  const kept = goals.filter((g) => !g.done).reduce((s, g) => s + (+g.saved || 0), 0)

  const save = () => {
    const g = { ...form, name: form.name.trim(), target: +form.target || 0, updatedAt: now() }
    if (!g.name || !(g.target > 0)) return
    update((d) => ({ ...d, goals: (d.goals || []).some((x) => x.id === g.id) ? d.goals.map((x) => (x.id === g.id ? g : x)) : [...(d.goals || []), g] }))
    setForm(null)
  }
  const move = () => {
    const v = +add.v; if (!(v > 0)) return
    const g = add.g, d1 = add.out ? -Math.min(v, +g.saved || 0) : v
    const saved = Math.max(0, (+g.saved || 0) + d1)
    const done = saved >= g.target
    update((d) => ({ ...d, goals: d.goals.map((x) => (x.id === g.id ? { ...x, saved, done: done && !add.out ? true : x.done && done, log: [...(x.log || []), { date: today(), amount: d1 }].slice(-50), updatedAt: now() } : x)) }))
    if (done && !add.out && !g.done) { celebrate(); flash(`🎉 ${g.name} goal reached!`) } else flash(`${g.icon} ${add.out ? '−' : '+'}${money(Math.abs(d1))} · ${g.name}`)
    setAdd(null)
  }
  const del = (g) => { if (confirm(`Delete goal "${g.name}"?`)) update((d) => ({ ...d, goals: d.goals.map((x) => (x.id === g.id ? { ...x, deleted: true, updatedAt: now() } : x)) })) }

  return (
    <Sheet open={open} onClose={onClose} title={`🎯 ${t('Savings goals')}`}>
      <div className="rounded-3xl bg-emerald-50 p-4 text-emerald-900 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-100 dark:ring-emerald-500/20">
        <div className="text-[11px] uppercase tracking-widest opacity-70">{t('Kept aside for goals')}</div>
        <div className="text-3xl font-extrabold tabular-nums">{money(kept)}</div>
        <div className="text-xs opacity-70">{t('Free to spend')}: {money(total - kept)} · {t('of balance')} {money(total)}</div>
      </div>

      <div className="mt-3 space-y-2">
        {goals.length === 0 && <p className="py-6 text-center text-sm text-slate-400">{t('Set a goal – phone, bike, trip… and keep money aside for it every month.')}</p>}
        {goals.map((g) => {
          const pct = g.target > 0 ? (+g.saved || 0) / g.target : 0
          const left = Math.max(0, g.target - (+g.saved || 0))
          const days = g.by ? daysBetween(today(), g.by) : 0
          const perMonth = days > 0 ? left / Math.max(1, days / 30) : 0
          return (
            <Card key={g.id} className="p-3">
              <div className="flex items-center gap-3">
                <Ring pct={pct} color={g.done ? '#10b981' : '#6366f1'}>{g.icon}</Ring>
                <button onClick={() => setForm({ ...g, target: String(g.target) })} className="min-w-0 flex-1 text-left">
                  <div className="truncate font-semibold text-slate-800 dark:text-slate-100">{g.name} {g.done && '✅'}</div>
                  <div className="text-xs tabular-nums text-slate-500">{money(g.saved || 0)} / {money(g.target)} · {Math.round(pct * 100)}%</div>
                  {!g.done && g.by && <div className="text-[11px] text-indigo-600 dark:text-indigo-300">{days > 0 ? `${t('Save')} ${money(perMonth)}/${t('month')} · ${t('by')} ${fmtDate(g.by)}` : t('Target date passed')}</div>}
                </button>
              </div>
              <div className="mt-2 flex gap-2">
                <Btn variant="soft" className="flex-1 py-2 text-sm" onClick={() => setAdd({ g, v: '', out: false })}>+ {t('Add money')}</Btn>
                <Btn variant="ghost" className="py-2 text-sm" onClick={() => setAdd({ g, v: '', out: true })}>− {t('Use')}</Btn>
                <Btn variant="danger" className="py-2 text-sm" onClick={() => del(g)}>🗑️</Btn>
              </div>
              {add?.g.id === g.id && (
                <div className="mt-2 flex gap-2 anim-pop">
                  <input autoFocus inputMode="decimal" value={add.v} onChange={(e) => setAdd({ ...add, v: e.target.value.replace(/[^0-9.]/g, '') })} placeholder={add.out ? t('Amount to use') : String(Math.round(perMonth || left))}
                    className="min-w-0 flex-1 rounded-2xl bg-slate-100 px-4 py-2.5 font-bold text-slate-900 outline-none ring-indigo-500 focus:ring-2 dark:bg-slate-800 dark:text-white" />
                  <Btn className="py-2" onClick={move}>{add.out ? t('Use') : t('Add')}</Btn>
                </div>
              )}
            </Card>
          )
        })}
      </div>
      {!form && <Btn className="mt-3 w-full" onClick={() => setForm(blank())}>+ {t('New goal')}</Btn>}

      {form && (
          <Card className="mt-3 space-y-3 p-4 anim-pop" ref={(el) => el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}>
            <div className="flex flex-wrap gap-2">{ICONS.map((i) => <button key={i} onClick={() => setForm({ ...form, icon: i })} className={`grid h-10 w-10 place-items-center rounded-xl text-xl ${form.icon === i ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-500/20' : 'bg-slate-100 dark:bg-slate-800'}`}>{i}</button>)}</div>
            <Input label={t('Goal name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="New phone" />
            <Input label={t('Target amount (₹)')} inputMode="numeric" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value.replace(/[^0-9.]/g, '') })} />
            <Input label={t('Target date (optional)')} type="date" min={today()} value={form.by || ''} onChange={(e) => setForm({ ...form, by: e.target.value })} />
            <div className="flex gap-2"><Btn variant="ghost" onClick={() => setForm(null)}>{t('Cancel')}</Btn><Btn className="flex-1" disabled={!form.name.trim() || !(+form.target > 0)} onClick={save}>{t('Save')}</Btn></div>
          </Card>
      )}
    </Sheet>
  )
}
