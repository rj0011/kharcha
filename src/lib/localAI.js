// On-device answers (no key, no internet) + app guide shared with Gemini
import { today, ymd, addDays, sum, money, cycleRange, inRange } from './store'
import { walletBalances } from './wallets'

export const GUIDE = `APP GUIDE (Kharcha):
- Add entry: tap big + button → amount on keypad → category → Save. "More options" = payment method, date, Paid from (Salary/Other money), bill photo, save as quick-add.
- Daily spends (Home top): starred categories with today's spend; tap to add. Star categories in More → Categories & budgets. Daily limit & monthly budget are set by tapping a category there.
- History: Daily/Monthly/Yearly/All/Custom, swipe left/right to change period, search, #tags chips, calendar view. Swipe an entry left to edit/delete.
- Reports: tap a category or bar to filter/drill down, calendar heatmap, Salary vs other money, Note-wise summary button (period or all time), Monthly PDF report.
- Wallets: Paytm/Bank/Cash balances, transfer, "Match" balance with real app. Goals: savings goals. Bills: monthly bill reminders. Udhaar: lent/borrowed. Shopping list.
- Import: More → Import → choose Paytm/bank Excel/CSV or AndroMoney CSV backup.
- Backup: More → Google Drive sync (auto), Download backup (JSON), Restore backup, Export CSV. Recently deleted keeps entries 30 days.
- App lock: More → App lock (pattern + fingerprint), asked only on fresh open.
- Language Hindi/English, theme light/dark, big text mode: More → Settings/Appearance. 👁️ on Home hides amounts.
- Remove unused categories: More → Categories & budgets → red button.`

const HOW = [
  [/import|statement|andromoney/i, 'More → Import → Excel/CSV file चुनें (Paytm, bank या AndroMoney backup) → Import दबाएँ।'],
  [/backup|restore|drive|sync/i, 'More → Google Drive sync से अपने-आप backup होता है। More में "Download backup (JSON)" और "Restore backup" भी हैं।'],
  [/lock|fingerprint|pattern/i, 'More → App lock → pattern बनाएँ, fingerprint चालू करें। Lock सिर्फ़ app नए सिरे से खोलने पर पूछेगा।'],
  [/budget|limit/i, 'More → Categories & budgets → category पर tap → Monthly budget और Daily limit डालें।'],
  [/category.*(hata|delete|remove)|(hata|delete|remove).*category/i, 'More → Categories & budgets → ऊपर लाल "Remove unused categories" button, या category पर tap करके Delete।'],
  [/goal/i, 'More → Savings goals (या Home → Goals) → नया goal बनाएँ और पैसा जोड़ें।'],
  [/wallet|transfer|match/i, 'Home पर wallet chips के पास "Match" दबाएँ या More → Wallets & balance match। वहीं transfer भी होता है।'],
  [/language|bhasha|hindi|english/i, 'More → Language में Hindi/English चुनें।'],
  [/dark|theme|big|bada/i, 'More → Appearance में Light/Dark/Auto और "बड़े अक्षर" button है।'],
]

const norm = (s) => s.toLowerCase()
const td0 = () => today()
export function localAnswer(q, data, catMap) {
  const s = norm(q)
  const live = data.txns.filter((x) => !x.deleted)
  const exp = live.filter((x) => x.type === 'expense')
  const isHow = /kaise|how|kahan|where is|kaha/i.test(s)
  if (isHow) for (const [re, a] of HOW) if (re.test(s)) return a
  const cyc = cycleRange(new Date(), data.settings.salaryDay)
  const pd = new Date(); pd.setDate(1); pd.setMonth(pd.getMonth() - 1)
  const pcyc = cycleRange(pd, data.settings.salaryDay)
  const byCat = (rr) => { const b = {}; exp.filter((x) => inRange(x.date, rr)).forEach((x) => { b[x.catId] = (b[x.catId] || 0) + x.amount }); return b }
  const nm = (id) => `${catMap[id]?.icon || ''} ${catMap[id]?.name || id}`
  if (/compare|tulna|muqabla|pichhle mahine se|vs/.test(s)) {
    const a = byCat(cyc), b = byCat(pcyc), ta = Object.values(a).reduce((x, y) => x + y, 0), tb = Object.values(b).reduce((x, y) => x + y, 0)
    const ch = Object.keys({ ...a, ...b }).map((id) => [id, (a[id] || 0) - (b[id] || 0)]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 4)
    return `**इस महीने ${money(ta)} · पिछले महीने ${money(tb)}** (${ta >= tb ? '▲' : '▼'} ${money(Math.abs(ta - tb))})\n` + ch.map(([id, d]) => `- ${nm(id)}: ${d >= 0 ? '+' : '−'}${money(Math.abs(d))}`).join('\n')
  }
  if (/roz|daily|per day|rozana|salary tak|kitna kharch kar sakta/.test(s)) {
    const { total } = walletBalances(data); const left = Math.max(1, Math.round((new Date(cyc.end) - new Date(td0())) / 864e5) + 1)
    return `Salary तक ${left} दिन बचे हैं, wallet में ${money(total)} है।\n**रोज़ लगभग ${money(Math.max(0, total) / left)} खर्च कर सकते हैं।**`
  }
  if (/tip|bachat|bacha(un|na)|save|kam kar|tarike|suggest/.test(s)) {
    const top = Object.entries(byCat(cyc)).sort((a, b) => b[1] - a[1]).slice(0, 3)
    if (!top.length) return 'इस महीने अभी खर्च नहीं है।'
    return '**बचत के तरीके (इस महीने के खर्च से):**\n' + top.map(([id, v]) => `- ${nm(id)} पर ${money(v)} गया; 15% कम करें तो ${money(v * 0.15)} बचेंगे`).join('\n') + '\n- Category पर daily limit लगाएँ (More → Categories)'
  }
  if (/bill/.test(s)) { const b = (data.bills || []).filter((x) => !x.deleted); return b.length ? '**Monthly bills:**\n' + b.map((x) => `- ${x.name}: ${money(x.amount)} (हर महीने ${x.day} तारीख)`).join('\n') : 'कोई bill नहीं जोड़ा गया। Home → Bills से जोड़ें।' }
  if (/goal/.test(s) && !isHow) { const g = (data.goals || []).filter((x) => !x.deleted); return g.length ? '**Goals:**\n' + g.map((x) => `- ${x.name}: ${money(x.saved || 0)} / ${money(x.target)}`).join('\n') : 'कोई goal नहीं है।' }
  if (/udhaar|udhar|loan|lent|diya|liya/.test(s)) { const l = (data.loans || []).filter((x) => !x.deleted && !x.settled); return l.length ? '**बाकी उधार:**\n' + l.map((x) => `- ${x.type === 'lent' ? 'दिया' : 'लिया'} ${x.person}: ${money(x.amount)}`).join('\n') : 'कोई बाकी उधार नहीं।' }
  if (/setting|naam|name|language|theme|default/.test(s) && !isHow) { const st = data.settings; return `**Settings:**\n- नाम: ${st.name || '—'}\n- Salary: ₹${st.salary || 0}, ${st.salaryDay} तारीख\n- Default payment: ${st.defaultMethod}\n- भाषा: ${st.lang === 'hi' ? 'हिंदी' : 'English'} · Theme: ${st.theme}\n- Daily categories: ${(st.dailyCats || []).map(nm).join(', ') || 'auto'}` }
  if (/categor/.test(s) && !isHow) { const c = data.categories.filter((x) => !x.deleted && x.kind === 'expense'); return `**${c.length} expense categories:**\n` + c.map((x) => `- ${x.icon} ${x.name}${x.budget ? ' · budget ' + money(x.budget) : ''}${x.daily ? ' · daily ' + money(x.daily) : ''}`).join('\n') }
  if (/entries|kitni entry|count|pehli|first/.test(s)) { const f = live.reduce((m, x) => (x.date < m ? x.date : m), today()); return `कुल ${live.length} entries, पहली entry ${f} की।` }
  // balance
  if (/balance|bacha|left|wallet|paytm/.test(s) && !/kharch|spent|spend/.test(s)) {
    const { bal, total } = walletBalances(data)
    return `**कुल balance ${money(total)}**\n- 💙 Paytm ${money(bal.paytm)}\n- 🏦 Bank ${money(bal.bank)}\n- 💵 Cash ${money(bal.cash)}`
  }
  if (/salary/.test(s) && /(date|tarikh|din|day|set)/.test(s)) return `Salary ₹${data.settings.salary || 0}, हर महीने ${data.settings.salaryDay} तारीख को set है।`
  // period
  const td = today(); let r = null, label = ''
  if (/aaj|today/.test(s)) { r = { start: td, end: td }; label = 'आज' }
  else if (/kal|yesterday/.test(s)) { const y = ymd(addDays(new Date(), -1)); r = { start: y, end: y }; label = 'कल' }
  else if (/pichh?le mahin|last month/.test(s)) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); r = cycleRange(d, data.settings.salaryDay); label = 'पिछले महीने' }
  else if (/mahin|month/.test(s)) { r = cycleRange(new Date(), data.settings.salaryDay); label = 'इस महीने' }
  else if (/hafte|week/.test(s)) { r = { start: ymd(addDays(new Date(), -6)), end: td }; label = 'पिछले 7 दिन' }
  else if (/saal|year/.test(s)) { r = { start: td.slice(0, 4) + '-01-01', end: td }; label = 'इस साल' }
  else if (/total|kul|ab tak|all/.test(s)) { r = { start: '0000', end: '9999' }; label = 'शुरू से अब तक' }
  // category / note match
  const cat = Object.values(catMap).find((c) => c.name && s.includes(norm(c.name).split(/[ &/]/)[0]))
  const words = s.split(/[^\p{L}\d#]+/u).filter((w) => w.length > 2 && !/kitna|kitni|kharch|spent|spend|mahine|month|today|aaj|total|kul|hua|pichhle|last|week|hafte|saal|year|par|per|kya|the|how|much/.test(w))
  const noteW = !cat && words.find((w) => exp.some((x) => norm(x.note || '').includes(w)))
  if (/top|sabse|zyada|most/.test(s)) {
    const rr = r || cycleRange(new Date(), data.settings.salaryDay)
    const by = {}; exp.filter((x) => inRange(x.date, rr)).forEach((x) => { by[x.catId] = (by[x.catId] || 0) + x.amount })
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3)
    if (!top.length) return 'इस period में कोई खर्च नहीं मिला।'
    return `**${label || 'इस महीने'} सबसे ज़्यादा खर्च:**\n` + top.map(([id, v]) => `- ${catMap[id]?.icon || ''} ${catMap[id]?.name || id}: ${money(v)}`).join('\n')
  }
  if (r || cat || noteW) {
    const rr = r || { start: '0000', end: '9999' }
    let list = exp.filter((x) => inRange(x.date, rr))
    let what = ''
    if (cat) { list = list.filter((x) => x.catId === cat.id); what = `${cat.icon} ${cat.name} पर ` }
    else if (noteW) { list = list.filter((x) => norm(x.note || '').includes(noteW)); what = `"${noteW}" पर ` }
    const inc = (!cat && !noteW) ? sum(live.filter((x) => x.type === 'income' && inRange(x.date, rr))) : 0
    return `**${label || 'शुरू से अब तक'} ${what}खर्च: ${money(sum(list))}** (${list.length} entries)` + (inc ? `\n- आमदनी: ${money(inc)}` : '')
  }
  return 'आप ये पूछ सकते हैं:\n- आज / इस महीने / पिछले महीने कितना खर्च?\n- food / petrol / sabzi पर कितना?\n- balance कितना है? · रोज़ कितना खर्च कर सकता हूँ?\n- इस महीने और पिछले महीने की तुलना · बचत के तरीके\n- bills / goals / udhaar / settings / categories\n- Import / backup / lock कैसे करें?'
}
