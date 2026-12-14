// ---------- Read Paytm / bank statements (Excel .xlsx or .csv) into rows ----------
// No library: .xlsx is a zip of XML files, unzipped with the browser's DecompressionStream.

async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {}
  let e = buf.byteLength - 22
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('Not a valid Excel file')
  let p = v.getUint32(e + 16, true)
  const n = v.getUint16(e + 10, true)
  const dec = new TextDecoder()
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true)
    const nl = v.getUint16(p + 28, true), el = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true)
    const off = v.getUint32(p + 42, true)
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl))
    p += 46 + nl + el + cl
    if (!/^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$/.test(name)) continue
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true)
    const data = u8.subarray(start, start + size)
    if (method === 0) out[name] = dec.decode(data)
    else out[name] = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
  }
  return out
}

const xmlText = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
const colIdx = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1 }

async function readXlsx(buf) {
  const f = await unzip(buf)
  const shared = [...(f['xl/sharedStrings.xml'] || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => xmlText(m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, '')))
  const sheets = Object.keys(f).filter((k) => k.includes('worksheets')).sort()
  const all = []
  for (const sh of sheets) {
    const rows = []
    for (const r of f[sh].matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = []
      for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = c[1], body = c[2] || ''
        const ref = (attrs.match(/r="([A-Z]+\d+)"/) || [])[1]
        const typ = (attrs.match(/t="(\w+)"/) || [])[1]
        let val = ''
        if (typ === 's') val = shared[+(body.match(/<v>([\s\S]*?)<\/v>/) || [])[1]] ?? ''
        else if (typ === 'inlineStr') val = xmlText(body)
        else val = xmlText((body.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || '')
        row[ref ? colIdx(ref) : row.length] = val
      }
      rows.push(Array.from(row, (x) => x ?? ''))
    }
    all.push(rows)
  }
  return all
}

function readCsv(text) {
  const rows = []; let row = [], cur = '', q = false
  const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ','
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++ } else if (ch === '"') q = false; else cur += ch }
    else if (ch === '"') q = true
    else if (ch === sep) { row.push(cur); cur = '' }
    else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = '' }
    else cur += ch
  }
  if (cur || row.length) { row.push(cur); rows.push(row) }
  return [rows]
}

const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
const p2 = (n) => String(n).padStart(2, '0')
export function parseDate(s) {
  s = String(s).trim()
  if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 86400000); return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}` }
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (m) return `${m[1]}-${p2(m[2])}-${p2(m[3])}`
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${p2(m[2])}-${p2(m[1])}` }
  m = s.match(/^(\d{1,2})[\s-]*([A-Za-z]{3})[A-Za-z]*[\s,-]*(\d{2,4})/)
  if (m && MON[m[2].toLowerCase()]) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${p2(MON[m[2].toLowerCase()])}-${p2(m[1])}` }
  m = s.match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{1,2}),?\s+(\d{4})/)
  if (m && MON[m[1].toLowerCase()]) return `${m[3]}-${p2(MON[m[1].toLowerCase()])}-${p2(m[2])}`
  return ''
}

const num = (s) => {
  const t = String(s).replace(/[₹,\s]|Rs\.?|INR/gi, '')
  const m = t.match(/^([+-]?)(\d+(?:\.\d+)?)(cr|dr)?$/i)
  if (!m) return null
  const v = parseFloat(m[2])
  if (m[3]) return /dr/i.test(m[3]) ? -v : v
  return m[1] === '-' ? -v : m[1] === '+' ? v : v
}

const find = (head, re, not) => head.findIndex((h) => re.test(h) && !(not && not.test(h)))

// Turn statement rows into entries: { date, type, amount, note, ref, tag }
export async function readStatement(file) {
  const isCsv = /\.csv$/i.test(file.name) || file.type === 'text/csv'
  if (/\.pdf$/i.test(file.name)) throw new Error('PDF can\'t be read – in Paytm choose “Download statement” as Excel')
  const sheets = isCsv ? readCsv(await file.text()) : await readXlsx(await file.arrayBuffer())
  const out = []
  for (const rows of sheets) {
    const hi = rows.slice(0, 40).findIndex((r) => r.some((c) => /date/i.test(c)) && r.some((c) => /amount|debit|credit|withdraw|deposit/i.test(c)))
    if (hi < 0) continue
    const head = rows[hi].map((h) => String(h).toLowerCase().trim())
    const cDate = find(head, /^(transaction )?date|^date|txn date|value date/)
    const cTime = find(head, /^time/)
    const cDesc = find(head, /transaction details|description|narration|particulars|details|remarks/, /other|ref|id/)
    const cOther = find(head, /other transaction details|upi id|paid to|beneficiary/)
    const cAmt = find(head, /^amount|amount \(|txn amount|transaction amount/)
    const cDr = find(head, /debit|withdraw|^dr\b|paid out/)
    const cCr = find(head, /credit|deposit|^cr\b|received/, /card/)
    const cType = find(head, /^type$|dr\s*\/\s*cr|cr\s*\/\s*dr/)
    const cRef = find(head, /upi ref|ref(erence)? ?no|utr|transaction id|order id/)
    const cTag = find(head, /^tags?$|category/)
    const cStatus = find(head, /status/)
    const cComment = find(head, /comment/)
    if (cDate < 0 || (cAmt < 0 && cDr < 0 && cCr < 0)) continue
    for (const r of rows.slice(hi + 1)) {
      const date = parseDate(r[cDate] || '')
      if (!date) continue
      if (cStatus >= 0 && /fail|pending|declin|revers/i.test(r[cStatus] || '')) continue
      const desc = [r[cDesc], cComment >= 0 ? r[cComment] : ''].filter(Boolean).join(' · ').trim()
      let amount = null
      if (cAmt >= 0 && String(r[cAmt]).trim()) amount = num(r[cAmt])
      if (amount === null || amount === 0) {
        const dr = cDr >= 0 ? num(r[cDr]) : null, cr = cCr >= 0 ? num(r[cCr]) : null
        if (dr) amount = -Math.abs(dr); else if (cr) amount = Math.abs(cr)
      }
      if (!amount) continue
      if (cType >= 0 && /^d/i.test(String(r[cType]).trim())) amount = -Math.abs(amount)
      else if (cType >= 0 && /^c/i.test(String(r[cType]).trim())) amount = Math.abs(amount)
      // amount without a sign: decide from the words
      if (cAmt >= 0 && cDr < 0 && cCr < 0 && cType < 0 && !/^[+-]/.test(String(r[cAmt]).trim()) && !/cr|dr/i.test(String(r[cAmt])))
        amount = /received|refund|cashback|credited|added to|money received/i.test(desc) ? Math.abs(amount) : -Math.abs(amount)
      out.push({
        date, time: cTime >= 0 ? String(r[cTime] || '') : '',
        type: amount < 0 ? 'expense' : 'income', amount: Math.round(Math.abs(amount) * 100) / 100,
        note: cleanNote(desc || (cOther >= 0 ? r[cOther] : '') || ''),
        raw: desc, ref: cRef >= 0 ? String(r[cRef] || '').trim() : '', tag: cTag >= 0 ? String(r[cTag] || '').replace(/#/g, '').trim() : '',
      })
    }
  }
  if (!out.length) throw new Error('No entries found – use the Excel/CSV statement from Paytm or your bank')
  return out
}

export function cleanNote(s) {
  return String(s).replace(/^(paid to|money sent to|sent to|received from|money received from|payment to|transfer to|transfer from|upi\/?(dr|cr)?\/?\d*\/?)\s*/i, '')
    .replace(/\s+/g, ' ').trim().slice(0, 50)
}
