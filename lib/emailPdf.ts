// แปลงอีเมลใบเสร็จเป็นไฟล์ PDF สไตล์เอกสารบัญชีมืออาชีพ
// - ถ้าเป็นใบเสร็จ Apple (โครงสร้าง HTML ตามแบบของ Apple) จะจัดหน้าแบบใบแจ้งหนี้ พร้อมโลโก้/ไอคอนสินค้า
// - ถ้าเป็นอีเมลสรุปใบกำกับภาษี LINE OA จะจัดหน้าสไตล์ Tax Invoice/Receipt ของ LINE
// - ถ้าไม่ใช่ทั้งสองแบบ จะ fallback เป็นการแสดงเนื้อหาแบบข้อความในกรอบเดียวกัน
import { PDFDocument, rgb } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { parse } from 'node-html-parser'

const THAI_FONT_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Regular.ttf'
const THAI_FONT_BOLD_URL = 'https://raw.githubusercontent.com/google/fonts/main/ofl/sarabun/Sarabun-Bold.ttf'

let fontCache: { regular: ArrayBuffer; bold: ArrayBuffer } | null = null

async function loadFonts() {
  if (fontCache) return fontCache
  const [r1, r2] = await Promise.all([fetch(THAI_FONT_URL), fetch(THAI_FONT_BOLD_URL)])
  if (!r1.ok || !r2.ok) throw new Error('โหลดฟอนต์ไม่สำเร็จ')
  fontCache = { regular: await r1.arrayBuffer(), bold: await r2.arrayBuffer() }
  return fontCache
}

/* 🔴 **เดิมกลืนเหตุทิ้งทั้งหมด** (`catch { return null }` · `!res.ok ⇒ return null`)
 *    ⇒ รูปไม่เข้า PDF แล้ว **ไม่มีใครรู้ว่าเพราะโฮสต์ล่ม · 403 · หรือไม่ใช่รูป**
 *    🔑 กติกาทีม 21 ก.ย. 2569: **`catch` ที่บอกเหตุได้ ⇒ ต้องบอก** ·
 *       บอกไม่ได้จริงจึงกลืนได้ และต้องเขียนกำกับว่าตั้งใจ
 *    ⇒ ที่นี่ **บอกได้** (มี URL · สถานะ · content-type) ⇒ พิมพ์เหตุลง log แล้วคืน null เหมือนเดิม
 *    ⚠️ ห้ามโยนต่อ — รูปเป็นของประกอบ ไม่ควรทำให้ทั้งใบเสร็จพัง (ของเดิมถูกข้อนี้แล้ว) */
async function fetchImageBytes(url: string): Promise<{ bytes: ArrayBuffer; kind: 'png' | 'jpg' } | null> {
  const ย่อ = (u: string) => u.slice(0, 80)
  try {
    const res = await fetch(url)
    if (!res.ok) {
      console.warn(`[emailPdf] ดึงรูปไม่ได้: HTTP ${res.status} · ${ย่อ(url)}`)
      return null
    }
    const ct = res.headers.get('content-type') || ''
    const bytes = await res.arrayBuffer()
    if (ct.includes('png') || /\.png(\?|$)/i.test(url)) return { bytes, kind: 'png' }
    if (ct.includes('jpeg') || ct.includes('jpg')) return { bytes, kind: 'jpg' }
    const head = new Uint8Array(bytes.slice(0, 4))
    if (head[0] === 0x89 && head[1] === 0x50) return { bytes, kind: 'png' }
    if (head[0] === 0xff && head[1] === 0xd8) return { bytes, kind: 'jpg' }
    console.warn(`[emailPdf] ดึงรูปได้แต่ไม่ใช่ PNG/JPG: content-type="${ct}" · ${ย่อ(url)}`)
    return null
  } catch (e) {
    console.warn(`[emailPdf] ดึงรูปพัง: ${String((e as Error)?.message ?? e)} · ${ย่อ(url)}`)
    return null
  }
}

function wrapLine(text: string, font: any, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (font.widthOfTextAtSize(test, size) > maxWidth && line) {
      lines.push(line)
      line = w
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}

// ── สีและสไตล์ร่วมของเอกสาร (โทนน้ำเงินเข้ม ดูเป็นทางการ) ────────────────────
const ACCENT = rgb(0.09, 0.22, 0.42)
const GRAY = rgb(0.43, 0.43, 0.46)
const BLACK = rgb(0.12, 0.12, 0.14)
const BORDER_GRAY = rgb(0.83, 0.85, 0.88)
const CARD_BG = rgb(0.985, 0.985, 0.99)
const PAGE_W = 595.28
const PAGE_H = 841.89
const MARGIN = 50
const LINE_GREEN = rgb(0.024, 0.78, 0.335)

// ── โครงสร้างข้อมูลใบเสร็จ (ใช้เมื่อแกะจาก HTML ของ Apple สำเร็จ) ─────────────
export interface ReceiptItem {
  iconUrl?: string | null
  name: string
  descLines: string[]
  price: string
}

export interface ReceiptData {
  logoUrl?: string | null
  title: string
  fields: { label: string; value: string }[]
  billedToLines: string[]
  paymentMethod?: string
  items: ReceiptItem[]
  total?: string
}

// ── แกะโครงสร้างใบเสร็จ Apple จาก HTML จริง (คืนค่า null ถ้าไม่ใช่แบบฟอร์มนี้) ──
function parseAppleReceipt(html: string): ReceiptData | null {
  let root
  /* 🔑 `catch` นี้ **บอกเหตุได้** (ความยาว html · ข้อความ error) ⇒ ต้องบอก ไม่ใช่คืน null เงียบ
     ⇒ ไม่งั้น "แกะใบเสร็จ Apple ไม่ได้" จะแยกไม่ออกจาก "อีเมลนี้ไม่ใช่ใบเสร็จ Apple" */
  try { root = parse(html) } catch (e) {
    console.warn(`[emailPdf] แกะ HTML ใบเสร็จ Apple ไม่ได้: ${String((e as Error)?.message ?? e)} · ยาว ${html.length} ตัวอักษร`)
    return null
  }
  const billing = root.querySelector('.billing-information')
  if (!billing) return null

  const logoImg = root.querySelector('img[alt="Apple"]')
  const logoUrl = logoImg ? logoImg.getAttribute('src') : null
  const titleEl = root.querySelector('h1')
  const title = titleEl ? titleEl.text.trim() : 'ใบเสร็จรับเงิน'

  const billingPs = billing.querySelectorAll('p')
  const date = billingPs[0] ? billingPs[0].text.trim() : ''

  function labelValue(label: string): string {
    const labelP = billingPs.find((p: any) => p.text.trim() === label)
    if (!labelP) return ''
    const parentDiv = labelP.parentNode
    const ps = parentDiv ? parentDiv.querySelectorAll('p') : []
    const valueP = ps[1]
    return valueP ? valueP.text.trim() : ''
  }
  const orderId = labelValue('ID การสั่งซื้อ:')
  const docNumber = labelValue('เอกสาร:')
  const appleAccount = labelValue('บัญชี Apple:')

  const fields: { label: string; value: string }[] = []
  if (date) fields.push({ label: 'วันที่', value: date })
  if (orderId) fields.push({ label: 'เลขที่ใบสั่งซื้อ', value: orderId })
  if (docNumber) fields.push({ label: 'หมายเลขเอกสาร', value: docNumber })
  if (appleAccount) fields.push({ label: 'บัญชี Apple', value: appleAccount })

  const items: ReceiptItem[] = []
  const rows = root.querySelectorAll('tr.subscription-lockup')
  for (const row of rows) {
    const tds = row.querySelectorAll('td')
    const iconEl = tds[0] ? tds[0].querySelector('img') : null
    const iconUrl = iconEl ? iconEl.getAttribute('src') : null
    const contentPs = tds[1] ? tds[1].querySelectorAll('p') : []
    const name = contentPs[0] ? contentPs[0].text.trim() : ''
    const descLines = contentPs.slice(1).map((p: any) => p.text.trim()).filter(Boolean)
    const priceP = tds[2] ? tds[2].querySelector('p') : null
    const price = priceP ? priceP.text.trim() : ''
    if (name || price) items.push({ iconUrl, name, descLines, price })
  }

  let billedToLines: string[] = []
  let paymentMethod = ''
  let total = ''
  const paymentSection = root.querySelector('.payment-information')
  if (paymentSection) {
    const leftCol = paymentSection.querySelector('.payment-information__left')
    billedToLines = leftCol ? leftCol.querySelectorAll('p').map((p: any) => p.text.trim()).filter(Boolean) : []
    const cols = paymentSection.querySelectorAll('.payment-information__col')
    const rightCol = cols.find((c: any) => !/payment-information__left/.test(c.getAttribute('class') || ''))
    if (rightCol) {
      const rightPs = rightCol.querySelectorAll('p')
      paymentMethod = rightPs[0] ? rightPs[0].text.trim() : ''
      total = rightPs[1] ? rightPs[1].text.trim() : ''
    }
  }
  if (!total && items.length) total = items[items.length - 1].price

  return { logoUrl, title, fields, billedToLines, paymentMethod, items, total }
}

// ── วาด PDF สไตล์ใบแจ้งหนี้ (แถบสีบน + สองคอลัมน์ + การ์ดรายการสินค้า + ยอดรวม) ──
async function drawReceiptPdf(data: ReceiptData): Promise<Buffer> {
  const fonts = await loadFonts()
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit as any)
  const font = await doc.embedFont(fonts.regular, { subset: true })
  const bold = await doc.embedFont(fonts.bold, { subset: true })

  const contentW = PAGE_W - MARGIN * 2
  function newPage() {
    const p = doc.addPage([PAGE_W, PAGE_H])
    p.drawRectangle({ x: 0, y: PAGE_H - 6, width: PAGE_W, height: 6, color: ACCENT })
    return p
  }
  let page = newPage()
  let y = PAGE_H - MARGIN - 14

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN + 30) {
      page = newPage()
      y = PAGE_H - MARGIN - 14
    }
  }

  let logoImg: any = null
  if (data.logoUrl) {
    const img = await fetchImageBytes(data.logoUrl)
    if (img) { try { logoImg = img.kind === 'png' ? await doc.embedPng(img.bytes) : await doc.embedJpg(img.bytes) } catch {} }
  }
  const topY = y
  if (logoImg) {
    const h = 46
    const w = (logoImg.width / logoImg.height) * h
    page.drawImage(logoImg, { x: MARGIN, y: topY - h + 20, width: w, height: h })
  }
  const titleSize = 19
  const titleWidth = bold.widthOfTextAtSize(data.title, titleSize)
  page.drawText(data.title, { x: PAGE_W - MARGIN - titleWidth, y: topY - titleSize + 3, size: titleSize, font: bold, color: ACCENT })
  y = topY - 45
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 1.2, color: ACCENT })
  y -= 22

  const colGap = 24
  const colW = (contentW - colGap) / 2
  const leftX = MARGIN
  const rightX = MARGIN + colW + colGap

  let leftY = y
  for (const f of data.fields) {
    ensureSpace(30)
    page.drawText(f.label.toUpperCase(), { x: leftX, y: leftY, size: 8.5, font: bold, color: GRAY })
    leftY -= 13
    for (const l of wrapLine(f.value, font, 11, colW)) {
      page.drawText(l, { x: leftX, y: leftY, size: 11, font, color: BLACK })
      leftY -= 15
    }
    leftY -= 5
  }

  let rightY = y
  if (data.billedToLines.length || data.paymentMethod) {
    page.drawText('เรียกเก็บเงินไปยัง'.toUpperCase(), { x: rightX, y: rightY, size: 8.5, font: bold, color: GRAY })
    rightY -= 16
    if (data.paymentMethod) {
      for (const l of wrapLine(data.paymentMethod, bold, 11, colW)) {
        page.drawText(l, { x: rightX, y: rightY, size: 11, font: bold, color: BLACK })
        rightY -= 15
      }
    }
    for (const line of data.billedToLines) {
      for (const l of wrapLine(line, font, 10.5, colW)) {
        page.drawText(l, { x: rightX, y: rightY, size: 10.5, font, color: BLACK })
        rightY -= 14
      }
    }
  }

  y = Math.min(leftY, rightY) - 20
  ensureSpace(20)
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 0.75, color: BORDER_GRAY })
  y -= 25

  const ICON_SIZE = 42
  for (const item of data.items) {
    const padding = 16
    let iconImg: any = null
    if (item.iconUrl) {
      const img = await fetchImageBytes(item.iconUrl)
      if (img) { try { iconImg = img.kind === 'png' ? await doc.embedPng(img.bytes) : await doc.embedJpg(img.bytes) } catch {} }
    }
    const iconGap = iconImg ? ICON_SIZE + 14 : 0
    const priceWidth = bold.widthOfTextAtSize(item.price, 12)
    const innerTextW = contentW - padding * 2 - priceWidth - 10 - iconGap

    const nameLines = wrapLine(item.name, bold, 12, innerTextW)
    let descLineCount = 0
    const descWrapped: string[][] = []
    for (const d of item.descLines) {
      const w = wrapLine(d, font, 10, innerTextW)
      descWrapped.push(w)
      descLineCount += w.length
    }
    const textBlockH = nameLines.length * 16 + descLineCount * 14
    const cardH = Math.max(textBlockH, iconImg ? ICON_SIZE : 0) + padding * 2

    ensureSpace(cardH + 10)
    const cardTop = y
    const cardBottom = y - cardH
    page.drawRectangle({ x: MARGIN, y: cardBottom, width: contentW, height: cardH, color: CARD_BG, borderColor: BORDER_GRAY, borderWidth: 1 })

    if (iconImg) {
      const iconY = cardBottom + (cardH - ICON_SIZE) / 2
      page.drawImage(iconImg, { x: MARGIN + padding, y: iconY, width: ICON_SIZE, height: ICON_SIZE })
    }

    const textX = MARGIN + padding + iconGap
    let itemY = cardTop - padding
    for (const l of nameLines) {
      page.drawText(l, { x: textX, y: itemY - 12, size: 12, font: bold, color: BLACK })
      itemY -= 16
    }
    for (const w of descWrapped) {
      for (const l of w) {
        page.drawText(l, { x: textX, y: itemY - 11, size: 10, font, color: GRAY })
        itemY -= 14
      }
    }
    page.drawText(item.price, { x: PAGE_W - MARGIN - padding - priceWidth, y: cardTop - padding - 12, size: 12, font: bold, color: BLACK })

    y = cardBottom - 18
  }

  if (data.total) {
    ensureSpace(40)
    page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 1.4, color: ACCENT })
    y -= 24
    page.drawText('ยอดรวมทั้งสิ้น', { x: MARGIN, y, size: 12, font: bold, color: BLACK })
    const totalWidth = bold.widthOfTextAtSize(data.total, 16)
    page.drawText(data.total, { x: PAGE_W - MARGIN - totalWidth, y: y - 2, size: 16, font: bold, color: ACCENT })
    y -= 30
  }

  const bytes = await doc.save()
  return Buffer.from(bytes)
}

// ── โครงสร้างข้อมูลสรุปใบกำกับภาษี LINE OA (แกะจากอีเมลสรุปอัตโนมัติรายเดือน) ───
export interface LineOaData {
  paymentDate: string
  item: string
  amountText: string
  ref: string
  status: string
  periodLabel?: string
}

// ── แกะข้อมูลจากอีเมลสรุปใบกำกับภาษี LINE OA (คืนค่า null ถ้าไม่ใช่แบบฟอร์มนี้) ──
function parseLineOaSummary(subject: string, body: string): LineOaData | null {
  if (!/ใบกำกับภาษี LINE OA/.test(subject || '') && !/LINE Official Account/.test(body || '')) return null
  const grab = (label: string): string => {
    const m = (body || '').match(new RegExp(label + '\\s*:?\\s*([^\\n]+)'))
    return m ? m[1].trim() : ''
  }
  const paymentDate = grab('วันที่ชำระเงิน')
  const item = grab('รายการ')
  const amountRaw = grab('จำนวนเงิน')
  const ref = grab('เลขที่อ้างอิง')
  const status = grab('สถานะ')
  if (!paymentDate || !amountRaw) return null
  const amountText = amountRaw.replace(/[^\d.,]/g, '')
  const periodMatch = (subject || '').match(/เดือน(.+)/)
  const periodLabel = periodMatch ? periodMatch[1].trim() : undefined
  return { paymentDate, item, amountText, ref, status, periodLabel }
}

// ── วาด PDF สรุปใบกำกับภาษี LINE OA สไตล์ Tax Invoice/Receipt ของ LINE ─────────
async function drawLineOaPdf(data: LineOaData): Promise<Buffer> {
  const fonts = await loadFonts()
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit as any)
  const font = await doc.embedFont(fonts.regular, { subset: true })
  const bold = await doc.embedFont(fonts.bold, { subset: true })

  const contentW = PAGE_W - MARGIN * 2
  const page = doc.addPage([PAGE_W, PAGE_H])
  page.drawRectangle({ x: 0, y: PAGE_H - 6, width: PAGE_W, height: 6, color: LINE_GREEN })

  let y = PAGE_H - MARGIN - 14
  page.drawText('LINE', { x: MARGIN, y: y - 8, size: 26, font: bold, color: LINE_GREEN })
  const title = 'ใบกำกับภาษี / Tax Invoice-Receipt'
  const titleSize = 12.5
  const titleWidth = bold.widthOfTextAtSize(title, titleSize)
  page.drawText(title, { x: PAGE_W - MARGIN - titleWidth, y: y - 4, size: titleSize, font: bold, color: BLACK })
  y -= 44
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 1.2, color: LINE_GREEN })
  y -= 22

  const colGap = 24
  const colW = (contentW - colGap) / 2
  const leftX = MARGIN
  const rightX = MARGIN + colW + colGap

  const leftFields: [string, string][] = [
    ['วันที่ชำระเงิน', data.paymentDate],
    ['เลขที่อ้างอิง (Transaction ID)', data.ref || '-'],
    ['สถานะ', data.status || '-'],
  ]
  let leftY = y
  for (const [label, value] of leftFields) {
    page.drawText(label.toUpperCase(), { x: leftX, y: leftY, size: 8.5, font: bold, color: GRAY })
    leftY -= 13
    for (const l of wrapLine(value, font, 11, colW)) {
      page.drawText(l, { x: leftX, y: leftY, size: 11, font, color: BLACK })
      leftY -= 15
    }
    leftY -= 5
  }

  let rightY = y
  page.drawText('ผู้ให้บริการ'.toUpperCase(), { x: rightX, y: rightY, size: 8.5, font: bold, color: GRAY })
  rightY -= 15
  const companyLines: [string, boolean][] = [
    ['LINE COMPANY (THAILAND) LIMITED', true],
    ['127 Gaysorn Tower, 17th-18th Floor,', false],
    ['Ratchadamri Road, Lumpini Subdistrict,', false],
    ['Pathumwan District, Bangkok 10330, Thailand', false],
    ['Tax ID No. 0105557074618', false],
  ]
  for (const [line, isBoldLine] of companyLines) {
    const f = isBoldLine ? bold : font
    const sz = isBoldLine ? 10.5 : 9.5
    for (const l of wrapLine(line, f, sz, colW)) {
      page.drawText(l, { x: rightX, y: rightY, size: sz, font: f, color: BLACK })
      rightY -= isBoldLine ? 14 : 12.5
    }
  }

  y = Math.min(leftY, rightY) - 14
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 0.75, color: BORDER_GRAY })
  y -= 20

  page.drawText('เรียกเก็บเงินไปยัง'.toUpperCase(), { x: MARGIN, y, size: 8.5, font: bold, color: GRAY })
  y -= 14
  /* 🔒 ที่อยู่ผู้ซื้อ (บริษัทเรา) อ่านจาก env ฝั่งเซิร์ฟเวอร์ BILL_TO_ADDRESS — ห้ามพิมพ์ที่อยู่ร้านลงโค้ด (repo สาธารณะ · กฎห้ามลงที่อยู่ร้าน)
     CEO ตัดสิน 30 พ.ย. 23:52 · ไม่มีค่า = ไม่พิมพ์บรรทัดที่อยู่ (ไม่ล้ม) · ใบกำกับที่ต้องมีที่อยู่ให้ตั้งค่าใน /root/app-next/.env */
  const ที่อยู่ผู้ซื้อ = (process.env.BILL_TO_ADDRESS ?? '').trim()
  if (!ที่อยู่ผู้ซื้อ) console.warn('[emailPdf] ไม่ได้ตั้ง BILL_TO_ADDRESS — PDF ออกโดยไม่มีบรรทัดที่อยู่ผู้ซื้อ')
  const customerLines = [
    'บริษัท ศีตกาล เทรดดิ้ง จำกัด',
    ...(ที่อยู่ผู้ซื้อ ? [ที่อยู่ผู้ซื้อ] : []),
    'Tax ID No. 0435565000668',
  ]
  for (const line of customerLines) {
    for (const l of wrapLine(line, font, 10.5, contentW)) {
      page.drawText(l, { x: MARGIN, y, size: 10.5, font, color: BLACK })
      y -= 14
    }
  }
  y -= 12

  const amountNum = parseFloat(data.amountText.replace(/,/g, '')) || 0
  const fmt = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const amountStr = fmt(amountNum)
  const excVat = amountNum / 1.07
  const vat = amountNum - excVat
  const excVatStr = fmt(excVat)
  const vatStr = fmt(vat)

  const headerH = 22
  const rowH = 26
  let tY = y
  page.drawRectangle({ x: MARGIN, y: tY - headerH, width: contentW, height: headerH, color: CARD_BG, borderColor: BORDER_GRAY, borderWidth: 1 })
  page.drawText('DESCRIPTION', { x: MARGIN + 10, y: tY - headerH + 7, size: 9, font: bold, color: GRAY })
  const amtHeaderW = bold.widthOfTextAtSize('AMOUNT (THB)', 9)
  page.drawText('AMOUNT (THB)', { x: PAGE_W - MARGIN - 10 - amtHeaderW, y: tY - headerH + 7, size: 9, font: bold, color: GRAY })
  tY -= headerH

  page.drawRectangle({ x: MARGIN, y: tY - rowH, width: contentW, height: rowH, borderColor: BORDER_GRAY, borderWidth: 1 })
  const itemLines = wrapLine(data.item || '-', font, 10.5, contentW - 160)
  page.drawText(itemLines[0] || '-', { x: MARGIN + 10, y: tY - 17, size: 10.5, font, color: BLACK })
  const amtW = font.widthOfTextAtSize(amountStr, 10.5)
  page.drawText(amountStr, { x: PAGE_W - MARGIN - 10 - amtW, y: tY - 17, size: 10.5, font, color: BLACK })
  tY -= rowH

  if (data.periodLabel) {
    page.drawRectangle({ x: MARGIN, y: tY - 20, width: contentW, height: 20, borderColor: BORDER_GRAY, borderWidth: 1 })
    page.drawText('Period of service: ' + data.periodLabel, { x: MARGIN + 10, y: tY - 14, size: 9.5, font, color: GRAY })
    tY -= 20
  }
  y = tY - 6

  const summaryRows: [string, string, boolean][] = [
    ['Amount Exc VAT (THB)', excVatStr, false],
    ['VAT 7%', vatStr, false],
    ['Amount Inc VAT (THB)', amountStr, true],
  ]
  for (const [label, value, isBoldRow] of summaryRows) {
    const f = isBoldRow ? bold : font
    const vw = f.widthOfTextAtSize(value, 10.5)
    const lw = f.widthOfTextAtSize(label, 10.5)
    page.drawText(label, { x: PAGE_W - MARGIN - vw - 20 - lw, y, size: 10.5, font: f, color: isBoldRow ? BLACK : GRAY })
    page.drawText(value, { x: PAGE_W - MARGIN - vw, y, size: 10.5, font: f, color: BLACK })
    y -= isBoldRow ? 20 : 17
  }

  y -= 18
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 0.75, color: BORDER_GRAY })
  y -= 18

  const noteLines = [
    'เอกสารนี้สรุปจากอีเมลแจ้งชำระเงินอัตโนมัติของ LINE Official Account เพื่อความสะดวกในการดูยอด',
    'สำหรับใบกำกับภาษีฉบับทางการ (มีลายเซ็นดิจิทัลจากกรมสรรพากร) กรุณาดาวน์โหลดจาก LINE Official Account Manager โดยตรงที่ลิงก์ด้านล่าง:',
  ]
  for (const l of noteLines) {
    for (const w of wrapLine(l, font, 8.5, contentW)) {
      page.drawText(w, { x: MARGIN, y, size: 8.5, font, color: GRAY })
      y -= 12
    }
  }
  if (data.ref) {
    const link = `https://manager.line.biz/account/@yab4021t/purchase/history/invoice/${data.ref}`
    for (const w of wrapLine(link, font, 8.5, contentW)) {
      page.drawText(w, { x: MARGIN, y, size: 8.5, font, color: ACCENT })
      y -= 12
    }
  }

  const bytes = await doc.save()
  return Buffer.from(bytes)
}

// ── fallback: แสดงเนื้อหาอีเมลในกรอบเดียวกัน (ใช้เมื่อไม่ใช่โครงสร้าง Apple) ───
export interface EmailPdfInfo {
  vendorName: string
  subject: string
  from: string
  date: string
  amounts: string[]
  body: string
}

// รับ html ด้วย เพื่อถอดข้อความมาใช้เมื่อเมลไม่มีส่วนข้อความล้วน (เพิ่ม 15 ก.ย. 2569)
async function drawGenericPdf(info: EmailPdfInfo & { html?: string }): Promise<Buffer> {
  const fonts = await loadFonts()
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit as any)
  const font = await doc.embedFont(fonts.regular, { subset: true })
  const bold = await doc.embedFont(fonts.bold, { subset: true })

  const contentW = PAGE_W - MARGIN * 2
  function newPage() {
    const p = doc.addPage([PAGE_W, PAGE_H])
    p.drawRectangle({ x: 0, y: PAGE_H - 6, width: PAGE_W, height: 6, color: ACCENT })
    return p
  }
  let page = newPage()
  let y = PAGE_H - MARGIN - 14

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN + 30) {
      page = newPage()
      y = PAGE_H - MARGIN - 14
    }
  }

  const titleSize = 19
  page.drawText('ใบเสร็จ / บิล', { x: MARGIN, y, size: titleSize, font: bold, color: ACCENT })
  page.drawText(info.vendorName, { x: MARGIN, y: y - 22, size: 11, font, color: GRAY })
  y -= 45
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 1.2, color: ACCENT })
  y -= 22

  const fields: { label: string; value: string }[] = [
    { label: 'หัวข้อ', value: info.subject },
    { label: 'จาก', value: info.from },
    { label: 'วันที่', value: new Date(info.date).toLocaleString('th-TH', { dateStyle: 'long', timeStyle: 'short' }) },
  ]
  if (info.amounts.length) fields.push({ label: 'ยอดที่พบ', value: info.amounts.join(', ') })

  for (const f of fields) {
    ensureSpace(30)
    page.drawText(f.label.toUpperCase(), { x: MARGIN, y, size: 8.5, font: bold, color: GRAY })
    y -= 13
    for (const l of wrapLine(f.value, font, 11, contentW)) {
      page.drawText(l, { x: MARGIN, y, size: 11, font, color: BLACK })
      y -= 15
    }
    y -= 5
  }

  y -= 10
  ensureSpace(20)
  page.drawLine({ start: { x: MARGIN, y }, end: { x: PAGE_W - MARGIN, y }, thickness: 0.75, color: BORDER_GRAY })
  y -= 25

  /* 🔴 15 ก.ย. 2569 — เมลบางเจ้าไม่มีส่วนข้อความล้วน มีแต่ HTML
     เดิมใบจะว่างเปล่าทั้งหน้า (เหลือแค่หัวข้อ/จาก/วันที่) โดยไม่มีอะไรฟ้อง
     ⇒ ถอดข้อความจาก HTML มาใช้แทนเมื่อ body ว่าง */
  let bodyForRender = info.body ?? ''
  if (!bodyForRender.trim() && info.html) {
    try {
      const root = parse(info.html)
      root.querySelectorAll('script,style').forEach(n => n.remove())
      bodyForRender = root.text.replace(/\n{3,}/g, '\n\n').trim()
    } catch { /* ถอดไม่ได้ ⇒ ปล่อยว่างตามเดิม ดีกว่าโยน error ทิ้งทั้งใบ */ }
  }

  const bodyLines: string[] = []
  for (const raw of bodyForRender.split('\n')) {
    const trimmed = raw.trim()
    if (!trimmed) { bodyLines.push(''); continue }
    for (const l of wrapLine(trimmed, font, 10, contentW - 32)) bodyLines.push(l)
  }
  const cardH = Math.min(bodyLines.length, 34) * 14 + 32
  ensureSpace(cardH + 10)
  const cardTop = y
  page.drawRectangle({ x: MARGIN, y: cardTop - cardH, width: contentW, height: cardH, color: CARD_BG, borderColor: BORDER_GRAY, borderWidth: 1 })
  let by = cardTop - 16
  let count = 0
  for (const l of bodyLines) {
    if (count >= 34) break
    if (!l) { by -= 14; count++; continue }
    page.drawText(l, { x: MARGIN + 16, y: by, size: 10, font, color: BLACK })
    by -= 14
    count++
  }
  y = cardTop - cardH - 18

  const bytes = await doc.save()
  return Buffer.from(bytes)
}

// ── ฟังก์ชันหลัก: เลือก renderer ที่เหมาะสม ──────────────────────────────────
export async function emailToPdf(info: EmailPdfInfo & { html?: string }): Promise<Buffer> {
  const lineData = parseLineOaSummary(info.subject, info.body)
  if (lineData) {
    try {
      return await drawLineOaPdf(lineData)
    } catch {
      // ถ้าวาดแบบ LINE ไม่สำเร็จ ให้ fallback เป็นแบบข้อความ
    }
  }
  if (info.html) {
    const receipt = parseAppleReceipt(info.html)
    if (receipt && (receipt.items.length || receipt.fields.length)) {
      try {
        return await drawReceiptPdf(receipt)
      } catch {
        // ถ้าวาดแบบใบแจ้งหนี้ไม่สำเร็จ (เช่น โหลดรูปไม่ได้) ให้ fallback เป็นแบบข้อความ
      }
    }
  }
  return drawGenericPdf(info)
}
