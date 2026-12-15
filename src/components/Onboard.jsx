import { useState } from 'react'
import { Sheet, Btn, Chip } from './ui'
import { t } from '../lib/i18n'
import { now } from '../lib/store'

// First-open setup: name, current balance, daily categories
export default function Onboard({ data, update }) {
  const s = data.settings
  const [open, setOpen] = useState(!s.onboarded && data.txns.filter((x) => !x.deleted).length < 3)
  const [name, setName] = useState(s.name || '')
  const [bal, setBal] = useState(s.openingBalance ? String(s.openingBalance) : '')
  const cats = data.categories.filter((c) => !c.deleted && c.kind === 'expense')
  const [pick, setPick] = useState(['grocery', 'food', 'fuel', 'travel'].filter((id) => cats.some((c) => c.id === id)))
  const done = () => {
    update((d) => ({ ...d, settings: { ...d.settings, name: name.trim(), openingBalance: +bal || 0, dailyCats: pick, onboarded: true, updatedAt: now() } }))
    setOpen(false)
  }
  const inp = 'w-full rounded-2xl bg-slate-50 px-4 py-3 text-base outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
  return (
    <Sheet open={open} onClose={done} title={`👋 ${t('Welcome to Kharcha')}`}>
      <div className="space-y-4">
        <label className="block text-sm font-semibold text-slate-600 dark:text-slate-300">1. {t('Your name')}<input className={inp + ' mt-1'} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block text-sm font-semibold text-slate-600 dark:text-slate-300">2. {t('Money you have now (Paytm/bank/cash total)')}<input className={inp + ' mt-1'} inputMode="numeric" value={bal} onChange={(e) => setBal(e.target.value.replace(/\D/g, ''))} placeholder="₹" /></label>
        <div className="text-sm font-semibold text-slate-600 dark:text-slate-300">3. {t('Your daily spend categories')}
          <div className="mt-2 flex flex-wrap gap-2">{cats.map((c) => <Chip key={c.id} active={pick.includes(c.id)} onClick={() => setPick(pick.includes(c.id) ? pick.filter((x) => x !== c.id) : [...pick, c.id].slice(-6))}>{c.icon} {c.name}</Chip>)}</div>
        </div>
        <Btn className="w-full" onClick={done}>✅ {t('Start')}</Btn>
      </div>
    </Sheet>
  )
}
