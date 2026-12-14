import { useMemo, useRef, useState } from 'react'
import { Sheet, Btn, Chip } from '../components/ui'
import { METHODS, uid, now, money, fmtDate } from '../lib/store'
import { readStatement } from '../lib/statement'
import { isAndroMoney, parseAndroMoney } from '../lib/andromoney'
import { learnModel, suggestCat } from '../lib/smart'
import { t } from '../lib/i18n'

export default function ImportPage({ open, onClose, data, update, flash }) {
  const [rows, setRows] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [method, setMethod] = useState('Paytm')
  const [show, setShow] = useState('new')
  const [amCats, setAmCats] = useState(null)
  const fileRef = useRef()
  const cats = data.categories.filter((c) => !c.deleted)

  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    setBusy(true); setErr('')
    try {
      let list, am = null
      const head = /\.csv$/i.test(f.name) ? await f.text() : ''
      if (head && isAndroMoney(head)) { am = parseAndroMoney(head, cats); list = am.list } else list = await readStatement(f)
      setAmCats(am ? am.newCats : null)
      const live = data.txns.filter((x) => !x.deleted)
      const refs = new Set(live.map((x) => x.ref).filter(Boolean))
      const seen = new Map()
      for (const x of live) if (x.type === 'expense' || x.type === 'income') { const k = `${x.date}|${x.type}|${+x.amount}`; seen.set(k, (seen.get(k) || 0) + 1) }
      const model = learnModel(data.txns)
      const tagCat = (tag, type) => { const l = tag.toLowerCase(); return l ? cats.find((c) => c.kind === type && (c.name.toLowerCase().includes(l) || l.includes(c.name.toLowerCase().split(' ')[0])))?.id : '' }
      const ids = new Set(cats.map((c) => c.id))
      const out = list.map((r) => {
        const k = `${r.date}|${r.type}|${r.amount}`
        let dup = r.ref && refs.has(r.ref)
        if (!dup && seen.get(k)) { dup = true; seen.set(k, seen.get(k) - 1) }
        if (am) return { ...r, key: uid(), dup, on: !dup, ai: false }
        const catId = tagCat(r.tag, r.type) || suggestCat(r.raw || r.note, r.type, model, ids) || (r.type === 'income' ? 'otherin' : 'other')
        return { ...r, key: uid(), catId, dup, on: !dup, ai: !tagCat(r.tag, r.type) && catId !== 'other' && catId !== 'otherin' }
      }).sort((a, b) => b.date.localeCompare(a.date))
      setRows(out)
    } catch (ex) { setErr(ex.message) }
    setBusy(false)
  }

  const sel = rows?.filter((r) => r.on) || []
  const view = useMemo(() => (rows || []).filter((r) => show === 'all' || !r.dup), [rows, show])
  const set = (key, patch) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const doImport = () => {
    if (!sel.length) return
    const tm = now()
    const add = sel.map((r, i) => ({ id: uid(), type: r.type, amount: r.amount, catId: r.catId, method: amCats ? 'Bank' : method, date: r.date, note: r.note, ref: r.ref || undefined, imported: true, ...(amCats ? { noWallet: true } : {}), createdAt: tm + i, updatedAt: tm + i }))
    const nc = (amCats || []).filter((c) => !data.categories.some((x) => x.id === c.id)).map((c) => ({ ...c, updatedAt: tm }))
    update((d) => ({ ...d, categories: [...d.categories, ...nc], txns: [...d.txns, ...add] }))
    flash(`📥 ${add.length} ${t('entries imported')}`)
    setRows(null); onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={`📥 ${t('Import statement')}`}>
      {!rows && (
        <div className="space-y-3">
          <div className="rounded-3xl bg-sky-50 p-4 text-sm text-slate-700 dark:bg-sky-500/10 dark:text-slate-200">
            <div className="mb-1 font-bold">💙 {t('How to get the Paytm statement')}</div>
            <ol className="list-decimal space-y-0.5 pl-5 text-xs">
              <li>Paytm app → <b>Balance & History</b></li>
              <li>{t('Tap')} <b>Download Statement</b> ({t('top right')})</li>
              <li>{t('Pick the dates and choose')} <b>Excel</b></li>
              <li>{t('Choose that file here')}</li>
            </ol>
            <div className="mt-2 text-[11px] text-slate-500">{t('Bank statements in Excel/CSV also work. The file is read only on this phone.')}</div>
          </div>
          <Btn className="w-full" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? t('Reading…') : '📄 ' + t('Choose Excel / CSV file')}</Btn>
          <input ref={fileRef} type="file" accept=".xlsx,.csv,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" className="hidden" onChange={pick} />
          {err && <div className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-600 dark:bg-rose-500/10">⚠️ {err}</div>}
        </div>
      )}

      {rows && (
        <div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-slate-100 p-2 dark:bg-slate-800"><div className="text-lg font-bold">{rows.length}</div><div className="text-[10px] uppercase text-slate-500">{t('Found')}</div></div>
            <div className="rounded-2xl bg-amber-50 p-2 dark:bg-amber-500/10"><div className="text-lg font-bold text-amber-600">{rows.filter((r) => r.dup).length}</div><div className="text-[10px] uppercase text-slate-500">{t('Already added')}</div></div>
            <div className="rounded-2xl bg-emerald-50 p-2 dark:bg-emerald-500/10"><div className="text-lg font-bold text-emerald-600">{sel.length}</div><div className="text-[10px] uppercase text-slate-500">{t('Selected')}</div></div>
          </div>
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            {METHODS.map((m) => <Chip key={m.id} active={method === m.id} onClick={() => setMethod(m.id)}>{m.icon} {m.id}</Chip>)}
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <Chip active={show === 'new'} onClick={() => setShow('new')}>{t('New only')}</Chip>
            <Chip active={show === 'all'} onClick={() => setShow('all')}>{t('All')}</Chip>
            <button onClick={() => setRows((rs) => rs.map((r) => ({ ...r, on: !r.dup })))} className="ml-auto font-semibold text-indigo-600">{t('Select new')}</button>
            <button onClick={() => setRows((rs) => rs.map((r) => ({ ...r, on: false })))} className="font-semibold text-slate-500">{t('None')}</button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">✨ {t('Categories are picked by on-device AI from your past entries – change any you like.')}</p>
          <div className="mt-2 max-h-[46vh] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {view.map((r) => (
              <div key={r.key} className={`flex items-center gap-2 py-2 ${r.on ? '' : 'opacity-50'}`}>
                <input type="checkbox" checked={r.on} onChange={() => set(r.key, { on: !r.on })} className="h-5 w-5 shrink-0 accent-indigo-600" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{r.note || '—'}</div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <span>{fmtDate(r.date)}</span>{r.dup && <span className="rounded bg-amber-100 px-1 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">{t('dup')}</span>}
                    <select value={r.catId} onChange={(e) => set(r.key, { catId: e.target.value, ai: false })} className="ml-1 max-w-[140px] truncate rounded-lg bg-slate-100 px-1 py-0.5 text-[11px] dark:bg-slate-800 dark:text-slate-200">
                      {[...cats, ...(amCats || [])].filter((c) => c.kind === r.type).map((c) => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                    </select>
                    {r.ai && <span title="AI">✨</span>}
                  </div>
                </div>
                <div className={`text-sm font-bold tabular-nums ${r.type === 'income' ? 'text-emerald-600' : 'text-slate-900 dark:text-white'}`}>{r.type === 'income' ? '+' : '−'}{money(r.amount, true)}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Btn variant="ghost" onClick={() => setRows(null)}>{t('Back')}</Btn>
            <Btn className="flex-1" disabled={!sel.length} onClick={doImport}>{t('Import')} {sel.length} {t('entries')}</Btn>
          </div>
        </div>
      )}
    </Sheet>
  )
}
