import { useMemo, useState } from 'react'
import { Sheet, Btn, Chip, Card } from '../components/ui'
import { METHODS, uid, now, today, money, fmtDate } from '../lib/store'
import { WALLETS, WMAP, walletBalances, methodWallet, carryForward } from '../lib/wallets'
import { t } from '../lib/i18n'

const amt = (v) => v.replace(/[^0-9.-]/g, '')

export default function WalletsPage({ open, onClose, data, update, addTxn, flash, start }) {
  const { bal, total, map } = useMemo(() => walletBalances(data), [data])
  const [mode, setMode] = useState(start || null) // null | 'match' | 'transfer' | 'map'
  const [w, setW] = useState('paytm')
  const [val, setVal] = useState('')
  const [tf, setTf] = useState({ from: 'bank', to: 'paytm', amount: '', note: '' })

  const special = data.txns.filter((x) => !x.deleted && (x.type === 'transfer' || x.type === 'adjust')).sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt).slice(0, 12)

  const doMatch = () => {
    const actual = parseFloat(val)
    if (isNaN(actual)) return
    const diff = Math.round((actual - bal[w]) * 100) / 100
    if (diff === 0) { flash(`✅ ${WMAP[w].name} already matches`); setMode(null); return }
    addTxn({ id: uid(), type: 'adjust', amount: diff, wallet: w, method: WMAP[w].name, catId: 'adjust', date: today(), note: `${WMAP[w].name} balance matched`, createdAt: now(), updatedAt: now() }, true)
    flash(`✅ ${WMAP[w].name} = ${money(actual)} (${diff > 0 ? '+' : ''}${money(diff)})`)
    setVal(''); setMode(null)
  }
  const doTransfer = () => {
    const a = parseFloat(tf.amount)
    if (!(a > 0) || tf.from === tf.to) return
    addTxn({ id: uid(), type: 'transfer', amount: a, from: tf.from, to: tf.to, method: `${WMAP[tf.from].name} → ${WMAP[tf.to].name}`, catId: 'transfer', date: today(), note: tf.note.trim() || 'Transfer', createdAt: now(), updatedAt: now() }, true)
    flash(`🔁 ${money(a)} ${WMAP[tf.from].name} → ${WMAP[tf.to].name}`)
    setTf({ ...tf, amount: '', note: '' }); setMode(null)
  }
  const setMap = (m, wid) => update((d) => ({ ...d, settings: { ...d.settings, walletMap: { ...methodWallet(d), [m]: wid }, updatedAt: now() } }))
  const del = (x) => update((d) => ({ ...d, txns: d.txns.map((y) => (y.id === x.id ? { ...y, deleted: true, updatedAt: now() } : y)) }))

  return (
    <Sheet open={open} onClose={onClose} title={`👛 ${t('Wallets')}`}>
      <div className="rounded-3xl bg-indigo-50 p-4 text-indigo-900 ring-1 ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-100 dark:ring-indigo-500/20">
        <div className="text-[11px] uppercase tracking-widest opacity-70">{t('Total balance')}</div>
        <div className="text-3xl font-extrabold tabular-nums">{money(total)}</div>
        <div className="mt-1 text-xs opacity-80">↪️ {t('Carried from last month')}: <b className="tabular-nums">{money(carryForward(data))}</b></div>
      </div>
      <div className="mt-3 rounded-2xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
        <div className="mb-1 font-bold">📅 {t('Count balance from date')}</div>
        <div className="flex items-center gap-2">
          <input type="date" value={data.settings.walletFrom || ''} onChange={(e) => update((d) => ({ ...d, settings: { ...d.settings, walletFrom: e.target.value, updatedAt: now() } }))} className="flex-1 rounded-xl bg-white px-3 py-2 text-sm text-slate-900 dark:bg-slate-900 dark:text-white" />
          {!data.settings.walletFrom && <Btn variant="soft" className="py-2 text-xs" onClick={() => update((d) => ({ ...d, settings: { ...d.settings, walletFrom: today(), updatedAt: now() } }))}>{t('From today')}</Btn>}
        </div>
        <div className="mt-1 opacity-80">{t('Entries before this date stay in history/reports only. Then tap Match on each wallet and enter the real balance.')}</div>
      </div>
      <div className="mt-3 space-y-2">
        {WALLETS.slice(0, 1).map((x) => (
          <Card key={x.id} className="flex items-center gap-3 p-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl text-2xl" style={{ background: x.color + '22' }}>{x.icon}</div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold text-slate-800 dark:text-slate-100">{x.name}</div>
              <div className="truncate text-[11px] text-slate-500">{METHODS.filter((m) => map[m.id] === x.id).map((m) => m.id).join(', ') || '—'}</div>
            </div>
            <div className={`font-bold tabular-nums ${bal[x.id] < 0 ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>{money(bal[x.id])}</div>
            <button onClick={() => { setW(x.id); setVal(''); setMode('match') }} className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">{t('Match')}</button>
          </Card>
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Btn variant="soft" onClick={() => setMode('transfer')}>🔁 {t('Transfer')}</Btn>
        <Btn variant="ghost" onClick={() => setMode(mode === 'map' ? null : 'map')}>⚙️ {t('Methods')}</Btn>
      </div>

      {mode === 'match' && (
        <Card className="mt-3 p-4 anim-pop">
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{WMAP[w].icon} {t('Actual balance in')} {WMAP[w].name}?</div>
          <div className="mt-1 text-xs text-slate-500">{t('Open the app, check this balance and type it here. Kharcha adds a small adjustment so both match.')}</div>
          <input autoFocus inputMode="decimal" value={val} onChange={(e) => setVal(amt(e.target.value))} placeholder={String(Math.round(bal[w]))}
            className="mt-3 w-full rounded-2xl bg-slate-100 px-4 py-3 text-2xl font-bold tabular-nums text-slate-900 outline-none ring-indigo-500 focus:ring-2 dark:bg-slate-800 dark:text-white" />
          {val !== '' && !isNaN(parseFloat(val)) && (
            <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">{t('Difference')}: <b className={parseFloat(val) - bal[w] < 0 ? 'text-rose-600' : 'text-emerald-600'}>{parseFloat(val) - bal[w] > 0 ? '+' : ''}{money(parseFloat(val) - bal[w], true)}</b></div>
          )}
          <div className="mt-3 flex gap-2"><Btn variant="ghost" onClick={() => setMode(null)}>{t('Cancel')}</Btn><Btn className="flex-1" onClick={doMatch}>{t('Match balance')}</Btn></div>
        </Card>
      )}

      {mode === 'transfer' && (
        <Card className="mt-3 space-y-3 p-4 anim-pop">
          {['from', 'to'].map((k) => (
            <div key={k}>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t(k === 'from' ? 'From' : 'To')}</div>
              <div className="flex gap-2">{WALLETS.map((x) => <Chip key={x.id} active={tf[k] === x.id} onClick={() => setTf({ ...tf, [k]: x.id })}>{x.icon} {x.name}</Chip>)}</div>
            </div>
          ))}
          <input inputMode="decimal" value={tf.amount} onChange={(e) => setTf({ ...tf, amount: e.target.value.replace(/[^0-9.]/g, '') })} placeholder="₹ 0"
            className="w-full rounded-2xl bg-slate-100 px-4 py-3 text-xl font-bold text-slate-900 outline-none ring-indigo-500 focus:ring-2 dark:bg-slate-800 dark:text-white" />
          <input value={tf.note} onChange={(e) => setTf({ ...tf, note: e.target.value })} placeholder={'📝 ' + t('Note (optional)')}
            className="w-full rounded-2xl bg-slate-100 px-4 py-2.5 text-sm text-slate-900 outline-none dark:bg-slate-800 dark:text-white" />
          {tf.from === tf.to && <div className="text-xs text-rose-500">{t('Pick two different wallets')}</div>}
          <div className="flex gap-2"><Btn variant="ghost" onClick={() => setMode(null)}>{t('Cancel')}</Btn><Btn className="flex-1" disabled={!(+tf.amount > 0) || tf.from === tf.to} onClick={doTransfer}>{t('Transfer')} {+tf.amount > 0 ? money(+tf.amount) : ''}</Btn></div>
        </Card>
      )}

      {mode === 'map' && (
        <Card className="mt-3 p-4 anim-pop">
          <div className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">{t('Which wallet does each payment method use?')}</div>
          <div className="space-y-2">
            {METHODS.map((m) => (
              <div key={m.id} className="flex items-center gap-2">
                <span className="w-20 text-sm text-slate-600 dark:text-slate-300">{m.icon} {m.id}</span>
                <div className="flex gap-1.5">{WALLETS.slice(0, 1).map((x) => <Chip key={x.id} active={map[m.id] === x.id} onClick={() => setMap(m.id, x.id)}>{x.icon}</Chip>)}</div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">{t('Tip: if your salary comes to the bank and you pay from Paytm UPI (same bank), set Bank and UPI to the same wallet.')}</p>
        </Card>
      )}

      {special.length > 0 && (
        <div className="mt-4">
          <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('Transfers & adjustments')}</div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {special.map((x) => (
              <div key={x.id} className="flex items-center gap-3 py-2.5">
                <span className="text-lg">{x.type === 'transfer' ? '🔁' : '⚖️'}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{x.type === 'transfer' ? `${WMAP[x.from]?.name} → ${WMAP[x.to]?.name}` : x.note}</div>
                  <div className="text-[11px] text-slate-500">{fmtDate(x.date)}{x.type === 'transfer' && x.note && x.note !== 'Transfer' ? ' · ' + x.note : ''}</div>
                </div>
                <div className="text-sm font-bold tabular-nums text-slate-700 dark:text-slate-200">{x.type === 'adjust' && x.amount > 0 ? '+' : ''}{money(x.amount, true)}</div>
                <button onClick={() => del(x)} className="text-xs text-rose-500">✕</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  )
}
