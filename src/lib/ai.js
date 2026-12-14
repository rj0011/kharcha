// ---------- Cloud AI (optional): Google Gemini with the user's own free API key ----------
// The key stays only on this phone (localStorage) and is never synced to Drive.
import { cycleRange, inRange, sum, today, addDays, ymd } from './store'
import { walletBalances } from './wallets'

const KEY = 'kharcha_ai_key'
const MODEL = 'kharcha_ai_model'
export const getKey = () => localStorage.getItem(KEY) || ''
export const setKey = (k) => (k ? localStorage.setItem(KEY, k.trim()) : localStorage.removeItem(KEY))
export const hasAI = () => !!getKey()
const MODELS = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash']

async function call(parts, { json = false, temperature = 0.4 } = {}) {
  const key = getKey()
  if (!key) throw new Error('Add your Gemini API key in More → AI assistant')
  if (!navigator.onLine) throw new Error('You are offline – AI needs internet')
  const saved = localStorage.getItem(MODEL)
  const list = saved ? [saved, ...MODELS.filter((m) => m !== saved)] : MODELS
  let last
  for (const m of list) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) } }),
    })
    const j = await r.json().catch(() => ({}))
    if (r.ok) {
      localStorage.setItem(MODEL, m)
      const txt = j.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || ''
      if (!txt) throw new Error('AI gave no answer – try again')
      return txt
    }
    last = j.error?.message || 'AI error ' + r.status
    if (r.status === 400 && /api key/i.test(last)) throw new Error('Gemini API key is not valid')
    if (r.status === 403) throw new Error('Gemini API key is not allowed – check it in Google AI Studio')
    if (r.status === 429) throw new Error('AI limit reached for now – try after a minute')
    if (r.status !== 404) break // only try the next model when this one does not exist
  }
  throw new Error(last || 'AI not reachable')
}

export async function testKey() { await call([{ text: 'Reply with OK' }]) }

// Short summary of the user's money for the chat (totals, not every detail)
function context(data, catMap) {
  const s = data.settings
  const live = data.txns.filter((t) => !t.deleted)
  const { bal, total } = walletBalances(data)
  const lines = [`Today: ${today()}. Currency INR. Salary ₹${s.salary || 0} on day ${s.salaryDay}. Monthly limit: ${+s.monthlyBudget || 'none'}.`,
    `Wallet balance now: total ₹${Math.round(total)} (Paytm ₹${Math.round(bal.paytm)}, Bank ₹${Math.round(bal.bank)}, Cash ₹${Math.round(bal.cash)}).`]
  for (let i = 0; i < 6; i++) {
    const d = new Date(); d.setMonth(d.getMonth() - i)
    const r = cycleRange(d, s.salaryDay)
    const cx = live.filter((t) => inRange(t.date, r))
    const exp = cx.filter((t) => t.type === 'expense')
    if (!cx.length) continue
    const by = {}; for (const t of exp) by[t.catId] = (by[t.catId] || 0) + +t.amount
    const cats = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([id, v]) => `${catMap[id]?.name || id} ${Math.round(v)}`).join(', ')
    lines.push(`Cycle ${r.start}..${r.end}: income ₹${Math.round(sum(cx.filter((t) => t.type === 'income')))}, spent ₹${Math.round(sum(exp))} (${cats})`)
  }
  const since = ymd(addDays(new Date(), -45))
  lines.push('Entries in last 45 days (date|type|category|amount|method|note):')
  for (const t of live.filter((t) => t.date >= since).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 150))
    lines.push(`${t.date}|${t.type}|${t.type === 'transfer' ? t.from + '->' + t.to : catMap[t.catId]?.name || t.catId}|${t.amount}|${t.method || ''}|${(t.note || '').slice(0, 40)}`)
  const bills = (data.bills || []).filter((b) => !b.deleted).map((b) => `${b.name} ₹${b.amount} day ${b.day}`).join('; ')
  if (bills) lines.push('Monthly bills: ' + bills)
  const goals = (data.goals || []).filter((g) => !g.deleted).map((g) => `${g.name} ₹${g.saved || 0}/${g.target}`).join('; ')
  if (goals) lines.push('Savings goals: ' + goals)
  const open = (data.loans || []).filter((l) => !l.deleted && !l.settled).map((l) => `${l.type === 'lent' ? 'gave to' : 'took from'} ${l.person} ₹${l.amount}`).join('; ')
  if (open) lines.push('Udhaar: ' + open)
  return lines.join('\n')
}

export async function ask(question, history, data, catMap, lang) {
  const sys = `You are "Kharcha AI", a friendly personal finance assistant inside an expense tracker app in India.
Answer using ONLY the user's data below. Be short and specific: use numbers in ₹, max 8 lines, simple bullets when useful.
Give practical saving tips when asked. Do not give investment or stock advice; say you are not a financial advisor if asked.
Reply in ${lang === 'hi' ? 'simple Hindi (Devanagari)' : 'the language the user writes in (English or Hinglish)'}.
--- USER DATA ---
${context(data, catMap)}
--- END DATA ---`
  const convo = history.slice(-6).map((m) => `${m.role === 'user' ? 'User' : 'Kharcha AI'}: ${m.text}`).join('\n')
  return call([{ text: `${sys}\n\n${convo}\nUser: ${question}\nKharcha AI:` }])
}

// Read a bill / receipt photo -> amount, shop, date, category
export async function scanBill(blob, cats) {
  const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob) })
  const list = cats.map((c) => `${c.id} (${c.name})`).join(', ')
  const txt = await call([
    { inline_data: { mime_type: blob.type || 'image/jpeg', data: b64 } },
    { text: `This is a bill, receipt or payment screenshot from India. Return JSON only: {"amount": number (final total paid in INR), "merchant": short shop or person name, "date": "YYYY-MM-DD" or "", "catId": one of [${list}], "type": "expense" or "income"}. Today is ${today()}.` },
  ], { json: true, temperature: 0 })
  const j = JSON.parse(txt.replace(/^```json|```$/g, '').trim())
  return { amount: Math.abs(+j.amount || 0), note: (j.merchant || '').slice(0, 40), date: /^\d{4}-\d{2}-\d{2}$/.test(j.date || '') && j.date <= today() ? j.date : '', catId: cats.some((c) => c.id === j.catId) ? j.catId : '', type: j.type === 'income' ? 'income' : 'expense' }
}
