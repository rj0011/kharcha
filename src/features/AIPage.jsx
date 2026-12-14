import { useEffect, useRef, useState } from 'react'
import { Sheet, Btn } from '../components/ui'
import { ask, getKey, setKey, testKey } from '../lib/ai'
import { smartInsights } from '../lib/smart'
import { t, getLang } from '../lib/i18n'

const SUGGEST = {
  en: ['How much can I spend daily till salary?', 'Where am I overspending this month?', 'Compare this month with last month', 'Give me 3 ways to save ₹2000 next month', 'How much did I spend on food in last 30 days?'],
  hi: ['सैलरी तक रोज़ कितना खर्च कर सकता हूँ?', 'इस महीने कहाँ ज़्यादा खर्च हो रहा है?', 'इस महीने और पिछले महीने की तुलना करो', 'अगले महीने ₹2000 बचाने के 3 तरीके बताओ', 'पिछले 30 दिनों में खाने पर कितना खर्च हुआ?'],
}

// light markdown: **bold** and bullet lines
const Md = ({ text }) => text.split('\n').filter((l) => l.trim()).map((l, i) => {
  const b = /^\s*[-*•]\s+/.test(l)
  const parts = l.replace(/^\s*[-*•]\s+/, '').split(/\*\*(.+?)\*\*/g)
  return <div key={i} className={b ? 'flex gap-1.5' : ''}>{b && <span>•</span>}<span>{parts.map((p, j) => (j % 2 ? <b key={j}>{p}</b> : p))}</span></div>
})

export default function AIPage({ open, onClose, data, catMap }) {
  const [key, setK] = useState(getKey())
  const [draft, setDraft] = useState('')
  const [msgs, setMsgs] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [setup, setSetup] = useState(!getKey())
  const [err, setErr] = useState('')
  const end = useRef()
  const lang = getLang()
  const local = smartInsights(data, catMap)

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  const saveKey = async () => {
    setBusy(true); setErr('')
    setKey(draft)
    try { await testKey(); setK(draft.trim()); setSetup(false); setDraft('') } catch (e) { setKey(key); setErr(e.message) }
    setBusy(false)
  }
  const send = async (text) => {
    const qq = (text || q).trim(); if (!qq || busy) return
    const hist = [...msgs, { role: 'user', text: qq }]
    setMsgs(hist); setQ(''); setBusy(true)
    try { const a = await ask(qq, msgs, data, catMap, lang); setMsgs([...hist, { role: 'ai', text: a.trim() }]) }
    catch (e) { setMsgs([...hist, { role: 'ai', text: '⚠️ ' + e.message, err: true }]) }
    setBusy(false)
  }

  return (
    <Sheet open={open} onClose={onClose} title={`✨ ${t('Kharcha AI')}`}>
      {/* on-device AI – always works */}
      {local.length > 0 && (
        <div className="mb-3 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">📱 {t('On-device AI (offline)')}</div>
          {local.map((x, i) => (
            <div key={i} className="flex gap-2 rounded-2xl bg-slate-50 p-3 text-sm dark:bg-slate-800/60">
              <span className="text-xl">{x.icon}</span>
              <div><div className="font-semibold text-slate-800 dark:text-slate-100">{x.title}</div><div className="text-xs text-slate-500">{x.text}</div></div>
            </div>
          ))}
        </div>
      )}

      {setup ? (
        <div className="space-y-3 rounded-3xl bg-indigo-50 p-4 dark:bg-indigo-500/10">
          <div className="font-bold text-slate-900 dark:text-white">💬 {t('Ask AI about your money')}</div>
          <p className="text-xs text-slate-600 dark:text-slate-300">{t('Uses Google Gemini with your own free key. Your key stays only on this phone. When you ask, a summary of your entries is sent to Google to answer.')}</p>
          <ol className="list-decimal space-y-0.5 pl-5 text-xs text-slate-600 dark:text-slate-300">
            <li>{t('Open')} <a className="font-semibold text-indigo-600 underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a></li>
            <li>{t('Sign in with Google → “Create API key”')}</li>
            <li>{t('Copy the key and paste it below')}</li>
          </ol>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="AIza…" autoComplete="off" spellCheck="false"
            className="w-full rounded-2xl bg-white px-4 py-3 font-mono text-sm text-slate-900 outline-none ring-indigo-500 focus:ring-2 dark:bg-slate-900 dark:text-white" />
          {err && <div className="text-sm text-rose-600">⚠️ {err}</div>}
          <div className="flex gap-2">
            {key && <Btn variant="ghost" onClick={() => setSetup(false)}>{t('Cancel')}</Btn>}
            <Btn className="flex-1" disabled={busy || draft.trim().length < 20} onClick={saveKey}>{busy ? t('Checking…') : t('Save & turn on AI')}</Btn>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold uppercase tracking-wide text-slate-500">☁️ {t('Gemini AI chat')}</span>
            <span className="flex gap-3"><button onClick={() => setSetup(true)} className="text-slate-400">🔑 {t('Key')}</button>
            {key && <button onClick={() => { if (confirm('Remove AI key from this phone?')) { setKey(''); setK(''); setSetup(true); setMsgs([]) } }} className="text-rose-500">{t('Remove')}</button>}</span>
          </div>
          <div className="max-h-[42vh] space-y-2 overflow-y-auto">
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {(SUGGEST[lang] || SUGGEST.en).map((s) => <button key={s} onClick={() => send(s)} className="rounded-2xl bg-indigo-50 px-3 py-2 text-left text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">{s}</button>)}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}>
                <div className={`max-w-[85%] space-y-0.5 rounded-3xl px-4 py-2.5 text-sm ${m.role === 'user' ? 'rounded-br-md bg-gradient-to-r from-indigo-600 to-violet-600 text-white' : m.err ? 'rounded-bl-md bg-rose-50 text-rose-700 dark:bg-rose-500/10' : 'rounded-bl-md bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'}`}>
                  {m.role === 'user' ? m.text : <Md text={m.text} />}
                </div>
              </div>
            ))}
            {busy && <div className="flex gap-1 px-2 py-2">{[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-indigo-400" style={{ animationDelay: i * 0.15 + 's' }} />)}</div>}
            <div ref={end} />
          </div>
          <div className="mt-3 flex gap-2">
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder={t('Ask anything about your spending…')}
              className="min-w-0 flex-1 rounded-2xl bg-slate-100 px-4 py-3 text-sm text-slate-900 outline-none ring-indigo-500 focus:ring-2 dark:bg-slate-800 dark:text-white" />
            <Btn className="px-4" disabled={busy || !q.trim()} onClick={() => send()}>➤</Btn>
          </div>
        </div>
      )}
    </Sheet>
  )
}
