'use client'
// รายการขาย → แก้ไข — ผังจาก ZORT `/Sell/Edit` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/sed.png)
// ผัง ZORT: ‹ กลับ · หัว "แก้ไขรายการขาย" · การ์ดสองคอลัมน์ [ข้อมูล: ประเภท · รายการ* · วันที่* · ร้านค้า · ช่องทางการขาย · ประเภทภาษี · ส่วนลดจ่าย |
//   ลูกค้า: ประเภทผู้เสียภาษี · ชื่อลูกค้า · เลขประจำตัวผู้เสียภาษี · รหัส · เบอร์โทร/มือถือ/โทรสาร · อีเมล · ที่อยู่]
//   การ์ด "สินค้า": # · [เลือก] · รหัส · ชื่อสินค้า* · จำนวน* · มูลค่าต่อหน่วย* · ส่วนลดต่อหน่วย · รวม · ✕ · + เพิ่มสินค้า
//   ล่าง: ช่องทางจัดส่ง · หมายเหตุ | ส่วนลด · ค่าส่ง · รายได้จาก Platform · มูลค่ารวมก่อนภาษี · ภาษี (7%) · แถบเทา มูลค่ารวมสุทธิ
//   การ์ดคู่ [ข้อมูลที่อยู่ผู้รับ | ข้อมูลการจัดส่งสินค้า: วันที่จัดส่ง · Tracking No.] · ท้าย: กลับ · บันทึก
// ค่า: /api/web/core?order= (ชุดเดียวกับหน้ารายละเอียด) — ช่องที่ท่อไม่ส่ง = ว่าง/“—” ไม่เดา (null = ไม่รู้ ไม่ใช่ 0)
// 🔴 รายการขายเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ดูอย่างเดียว) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import ไอคอนZ from '@/components/zort/ZortIcon'
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { วันที่ZORT } from '@/lib/zort-date'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'รายการขายเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] placeholder:text-[#adb5bd] cursor-not-allowed'
interface Order {
  number?: string; channel?: string; amount?: number; customer?: string; order_date?: string
  bill_discount?: number | null; ship_amount?: number | null
  /** ท่อเพิ่ม 6 ธ.ค. (CEO ใบ 1206-004714): voucheramount ของ ZORT = ช่อง "รายได้จาก Platform" · มีเครื่องหมาย · null = ไม่รู้ */
  voucher_amount?: number | null; ship_channel?: string | null; ship_name?: string | null
  tracking_no?: string | null; ship_date?: string | null; warehouse_code?: string | null
}
/** ?order=&contact=1 (CEO ใบ 1206-030112) — อ่านสดจาก ZORT ไม่เก็บในคลังเงา
 *  🔒 ข้อมูลส่วนบุคคล: ห้าม log · ห้ามเก็บ localStorage · เรียกเฉพาะหน้าใบเดียว · null = ZORT ไม่มี/ไม่ส่ง · "" = ZORT ส่งว่าง */
interface ที่อยู่ { name?: string | null; phone?: string | null; email?: string | null; address?: string | null }
interface Contact {
  customer?: (ที่อยู่ & { code?: string | null; taxId?: string | null }) | null
  recipient?: ที่อยู่ | null
  vatType?: number | string | null; vatPercent?: number | null; description?: string | null; reference?: string | null; agent?: string | null
  shippingDate?: string | null; shippingChannel?: string | null
  /** หน่วยต่อ sku จาก ZORT (เช่น PCS) — ท่อส่งมาใน contact */
  lineUnits?: { sku?: string | null; unit?: string | null }[] | null
}
/** แถว 101 (1 ม.ค. c19): แปลงเลขประเภทภาษีของ ZORT เป็นคำ — ใช้ผังเดียวกับแก้ไขใบเสนอราคา (วัดจากใบจริง 18 ธ.ค.: 675744 vattype 3 ⇒ "รวมภาษีมูลค่าเพิ่ม 7%" · 974090 vattype 1 ⇒ ไม่มีภาษี)
 *  และใบนี้ (z101) ท่อส่ง vatType 3 + vatPercent 7 ตรงกับจอ ZORT "รวมภาษีมูลค่าเพิ่ม 7%" · เลขอื่น/ไม่มี % ⇒ null (คงโชว์เลขดิบ + ⓘ ไม่เดา) */
function ป้ายภาษี(c?: Contact | null): string | null {
  const t = c?.vatType == null ? null : Number(c.vatType)
  const pct = typeof c?.vatPercent === 'number' ? c.vatPercent : null
  if (t === 1) return 'ไม่มีภาษี'
  if (t === 2 && pct != null) return `แยกภาษีมูลค่าเพิ่ม ${pct}%`
  if (t === 3 && pct != null) return `รวมภาษีมูลค่าเพิ่ม ${pct}%`
  return null
}
interface Item { sku?: string; name?: string; qty?: number; amount?: number; discount?: number | null; unit?: string | null }
const เงิน = (n?: number | null) => (typeof n === 'number' ? n.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—')
const s = (v?: string | null) => (v == null ? '' : String(v))

/** DOM ZORT 6 ธ.ค. (ผังเดียวกับแก้ไขใบเสนอราคา): ป้าย 16px x265/x843 · ช่อง x453/x1030 กว้าง 315 สูง 40 · แถวห่าง 60 */
function แถว({ ป้าย, ต้องมี, children, กว้างป้าย = 188, สูง = 60, เยื้อง = 0 }: { ป้าย: ReactNode; ต้องมี?: boolean; children: ReactNode; กว้างป้าย?: number; สูง?: number; เยื้อง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      {/* 29 ธ.ค. โหมด ZORT: ป้ายเป็น <label> แบบ DOM ZORT (ป้าย + กล่องช่องเป็นพี่น้องกัน) ⇒ ตัวปิดข้อมูลลูกค้าตอนวัดเห็นโครงเดียวกันทั้งสองฝั่ง */}
      {เหมือนZORT
        ? <label className="shrink-0 pr-2 text-[16px] leading-[23px] font-medium text-[#3e3e3e]" style={{ width: กว้างป้าย, paddingLeft: เยื้อง || undefined }}>{ป้าย}{ต้องมี && <span className="text-red-500"> *</span>}</label>
        : <span className="shrink-0 pr-2 text-[16px] leading-[23px] font-medium text-[#3e3e3e]" style={{ width: กว้างป้าย, paddingLeft: เยื้อง || undefined }}>{ป้าย}{ต้องมี && <span className="text-red-500"> *</span>}</span>}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
function หัว({ รูป, children, ขวา, เยื้อง = 0, ขึ้น = 0 }: { รูป: string; children: string; ขวา?: ReactNode; เยื้อง?: number; ขึ้น?: number }) {
  return (
    <div className="flex items-center justify-between mb-[18px]" style={เยื้อง || ขึ้น ? { paddingLeft: เยื้อง, marginTop: -ขึ้น, marginBottom: 18 + ขึ้น } : undefined}>
      <p className={`flex items-center gap-[10px] text-[20px] text-[#3e3e3e] ${เหมือนZORT ? "font-['Kanit',sans-serif] font-medium" : 'font-semibold'}`}>
        <span aria-hidden className={`w-[30px] h-[30px] rounded-full ${เหมือนZORT ? 'bg-[#d0daff]' : 'bg-[#e0e7fd]'} text-[#4165ed] text-[13px] flex items-center justify-center`}><ไอคอนZ k={รูป} size={เหมือนZORT ? 19 : 15} color="#4165ed" /></span>{children}{/* 9 ธ.ค.: เดิมพิมพ์อีโมจิดิบ (ขึ้นสีเข้มทึบ) ⇒ ไอคอนเส้นแบบ ZORT */}
      </p>{ขวา}
    </div>
  )
}
const ช่องวันที่ = (v: string, title: string) => (
  <span className="inline-flex">
    <input disabled readOnly value={v} title={title} className={`${ช่อง} w-[236px] !h-[34px] !rounded-r-none !bg-[#e9ecef]`} />
    <span className="w-[39px] h-[34px] border border-l-0 border-[#adb5bd] flex items-center justify-center text-[#3e3e3e]" aria-hidden>✖</span>
    <span className="w-[39px] h-[34px] border border-l-0 border-[#adb5bd] rounded-r-[4px] flex items-center justify-center text-[#3e3e3e]" aria-hidden>▦</span>
  </span>
)

function เนื้อ() {
  const id = useSearchParams().get('id') ?? ''
  const [o, setO] = useState<Order | null | undefined>(undefined)
  const [items, setItems] = useState<Item[] | null>(null)
  const [ct, setCt] = useState<Contact | null | undefined>(undefined)
  const [ctErr, setCtErr] = useState('')
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    /* ตรวจ 03:15/03:40: เปลี่ยนใบ (รวมถึงไป URL ที่ไม่มี id) ล้างทุกอย่างของใบเก่าก่อน — ข้อมูลส่วนบุคคลไม่ค้างข้ามใบ */
    setO(undefined); setItems(null); setผิด(''); setCt(undefined); setCtErr('')
    if (!id) { setO(null); setCt(null); setCtErr('ไม่ได้ระบุใบ'); return }
    let dead = false
    fetch(`/api/web/core?order=${encodeURIComponent(id)}`).then(async (r) => {
      const d = await r.json()
      if (dead) return
      if (!r.ok || d?.error || typeof d?.skip === 'string') { setผิด(String(d?.error ?? d?.skip ?? `HTTP ${r.status}`)); setO(null); return } /* ตรวจ 01:08 P3: skip = อ่านไม่ได้ ไม่ใช่ไม่พบ */
      setO(d.order ?? null)
      setItems(Array.isArray(d.items) ? d.items : null)
    }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setO(null) } })
    /* ข้อมูลลูกค้า/ผู้รับ อ่านสดจาก ZORT (ช้ากว่า) — แยกคำขอ ให้ใบขึ้นก่อนไม่ต้องรอ · ไม่มีคีย์ contact = ท่อรุ่นเก่า · null = อ่านไม่ได้ */
    fetch(`/api/web/core?order=${encodeURIComponent(id)}&contact=1`).then(async (r) => {
      const d = await r.json().catch(() => null)
      if (dead) return
      if (!r.ok || d?.error) { setCt(null); setCtErr(String(d?.error ?? `HTTP ${r.status}`)); return } /* ตรวจ 03:15 P3 */
      if (!d || !('contact' in d)) { setCt(null); setCtErr('ท่อรุ่นนี้ยังไม่ส่งข้อมูลลูกค้า/ผู้รับ'); return }
      setCt(d.contact ?? null); setCtErr(d.contact ? '' : String(d.contactError || 'อ่านข้อมูลลูกค้า/ผู้รับจาก ZORT ไม่ได้'))
    }).catch(() => { if (!dead) { setCt(null); setCtErr('อ่านข้อมูลลูกค้า/ผู้รับไม่ได้') } })
    return () => { dead = true }
  }, [id])
  /** ค่าจาก contact: ยังโหลด = '' · อ่านไม่ได้/null = '—' · "" = ว่างจริง */
  /** ค่าจาก contact สี่สถานะ: กำลังโหลด… · — ไม่รู้/อ่านไม่ได้ · (ZORT ไม่มีค่า) = ZORT ส่ง "" · ค่า (ตรวจ 03:15/03:40) */
  const ค = (v?: string | null) => (ct === undefined ? 'กำลังโหลด…' : v == null ? '—' : String(v) === '' ? (เหมือนZORT ? '' : '(ZORT ไม่มีค่า)') : String(v))  /* โหมด ZORT: ZORT ส่ง "" ⇒ ช่องว่างแบบจอ ZORT (แนวคำตัดสิน 1219-1940) · ไม่รู้ยังเป็น — */
  /** tooltip ตามสถานะจริง — ไม่บอกว่า ZORT ไม่ส่ง ระหว่างที่ยังโหลด/อ่านไม่ได้ */
  const เหตุสถานะ = (ไม่ส่ง: string) => (ct === undefined ? 'กำลังโหลดข้อมูลจาก ZORT…' : ct === null ? `${ctErr} — ไม่ใช่ว่าว่าง` : ไม่ส่ง)
  const เหตุภาษีดิบ = 'เลขประเภทภาษีดิบจาก ZORT — ยังไม่ยืนยันความหมายกับจอ ZORT (ยังไม่ได้เทียบว่าเลขไหน = รวม/แยก/ไม่มี)'
  const คำภาษี = ป้ายภาษี(ct)
  const ที่มาภาษี = `แปลงจากค่าของ ZORT: vatType ${ct?.vatType} + vatPercent ${ct?.vatPercent} (ผังเลขเดียวกับจอแก้ไขใบเสนอราคา วัดจากใบจริง) — ดูอย่างเดียว`
  const เหตุค = ctErr ? `${ctErr} — ไม่ใช่ว่าว่าง` : 'ข้อมูลจาก ZORT (อ่านสดรายใบ)'
  const กลับ = id ? `/core/sales/detail?id=${encodeURIComponent(id)}` : '/core/sales'
  /* แถว 101 (1 ม.ค. c19): ZORT โชว์หน่วยใต้ช่องท้ายแถวสินค้า ⇒ ใช้หน่วยจริงจาก contact.lineUnits จับคู่ sku (sku ซ้ำกันหลายหน่วย ⇒ ไม่ใส่ ไม่เดา) */
  const หน่วยของ = (sku?: string) => { const m = (ct?.lineUnits ?? []).filter((u) => sku && u?.sku === sku && u.unit); return m.length && m.every((u) => u.unit === m[0].unit) ? m[0].unit ?? null : null }
  const บรรทัด = (items ?? []).map((l) => (l.unit ? l : { ...l, unit: หน่วยของ(l.sku) }))
  /* 📏 ส่วนลดบนจอ ZORT = bill_discount + voucher_amount — เทียบจอ ZORT จริง 3 ใบ 6 ธ.ค. (Lazada 7/−7 → ว่าง · 35/−35 → ว่าง · Shopee 0/+2900 → 2,900)
     ตัวใดตัวหนึ่ง null/ไม่มี = ไม่รู้ ("—") · ผลเป็น 0 = ช่องว่างแบบ ZORT */
  const ส่วนลดจอ = typeof o?.bill_discount === 'number' && typeof o?.voucher_amount === 'number' ? o.bill_discount + o.voucher_amount : null
  /* ก่อนภาษี/ภาษี = สุทธิ ÷ 1.07 (ราคารวมภาษีแล้ว) — ตรงจอ ZORT ทั้งสองใบที่เทียบ (30 → 28.04/1.96 · 14,580 → 13,626.17/953.83) · กติกาเดียวกับหน้ารายละเอียด */
  const ก่อนภาษี = typeof o?.amount === 'number' ? Math.round(o.amount / 1.07 * 100) / 100 : null
  const ภาษี = typeof o?.amount === 'number' && ก่อนภาษี !== null ? Math.round((o.amount - ก่อนภาษี) * 100) / 100 : null
  return (
    <div className="pt-[22px] pl-[24px] pr-[30px] xl:pr-[39px] pb-[53px]" title={เหตุ}>{/* ภาพ ZORT: การ์ดจบขวา 1395 (เหมือนจออื่นโหมด ZORT pr 39) */}
      <Link href={กลับ} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไขรายการขาย</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ไม่รู้ (ท่อยังไม่ส่ง · ไม่ใช่ว่าไม่มี) · {เหมือนZORT ? 'ช่องว่าง = ZORT ว่างจริง' : 'ช่องที่ ZORT ว่างจริงเขียนว่า (ZORT ไม่มีค่า)'}</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านรายการขายไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {o === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบรายการขาย “{id || '—'}”</p>}
      <div className={`mt-[28px] bg-white rounded-[6px] pl-[35px] pr-[30px] pt-[22px] pb-[10px] grid gap-y-6 ${เหมือนZORT ? "xl:grid-cols-[577px_1fr]" : "xl:grid-cols-[578px_1fr]"}`}>{/* 29 ธ.ค. ภาพ z101: คอลัมน์ขวา (ลูกค้า/จัดส่ง) ZORT อยู่ซ้ายกว่าเรา 1px */}
        <div>
          <หัว รูป="📄" เยื้อง={18} ขึ้น={4}>ข้อมูล</หัว>
          <แถว เยื้อง={15} ป้าย="ประเภท" สูง={47}><p className={เหมือนZORT ? 'text-[16px] leading-[23px] text-[#3e3e3e]' : 'pt-[8px] text-[15px] text-[#3e3e3e]'}>ขายสินค้าออก</p>{/* ภาพ ZORT: ค่าตรงแนวป้าย ตัว 16 */}</แถว>
          <แถว เยื้อง={15} ป้าย="รายการ" ต้องมี><input disabled readOnly value={s(o?.number)} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          <แถว เยื้อง={15} ป้าย="วันที่" ต้องมี สูง={54}>{ช่องวันที่(วันที่ZORT(o?.order_date), เหตุ)}</แถว>
          <แถว เยื้อง={15} ป้าย="อ้างอิง"><input disabled readOnly value={ค(ct?.reference)} title={เหตุค} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>{/* แก้ป้าย 6 ธ.ค.: ZORT ช่องนี้คือ อ้างอิง (เดิมอ่านภาพผิดเป็น ร้านค้า) */}
          <แถว เยื้อง={15} ป้าย="ช่องทางการขาย">{เหมือนZORT /* ภาพ ZORT: กล่องเลือกสูง 34 ขอบจาง ลูกศร ▼ เล็ก (แบบหน้า /Quotation/Edit) */
            ? <span role="textbox" aria-readonly="true" aria-label="ช่องทางการขาย" title={เหตุ} className={`${ช่อง} w-full max-w-[315px] !h-[34px] !border-[#cccccc] flex items-center justify-between`}>{s(o?.channel) || '—'}<span aria-hidden className="text-[9px] text-[#3e3e3e]">▼</span></span>
            : <select disabled title={เหตุ} className={`${ช่อง} w-full max-w-[315px] appearance-auto disabled:opacity-100 disabled:text-[#3e3e3e]`}><option>{s(o?.channel) || '—'}</option></select>}</แถว>
          <แถว เยื้อง={15} ป้าย="ประเภทภาษี"><span className="relative block max-w-[315px]"><select disabled title={ct?.vatType == null ? เหตุสถานะ('ZORT ไม่ส่งประเภทภาษีของใบนี้') : คำภาษี ? ที่มาภาษี : เหตุภาษีดิบ} className={`${ช่อง} w-full appearance-auto disabled:opacity-100 disabled:text-[#3e3e3e]`}><option>{ct === undefined ? 'กำลังโหลด…' : ct?.vatType == null ? '—' : คำภาษี ?? `ประเภท ${ct.vatType}`}</option></select>
            {/* row 101 (คุณ1): หมายเหตุ "ยังไม่ยืนยันความหมาย" ต้องเห็นบนจอ ไม่ใช่แค่ tooltip ⇒ ⓘ เล็กข้างกล่อง (ข้อความเต็มใน title) */}
            {/* แถว 101: แปลงเป็นคำได้ ⇒ ⓘ ยังอยู่ แต่บอกที่มาแทนคำเตือน (สีเทา) · แปลงไม่ได้ ⇒ คำเตือนเดิม (สีส้ม) */}
            {ct && ct.vatType != null && <span role="img" aria-label={คำภาษี ? ที่มาภาษี : เหตุภาษีดิบ} title={คำภาษี ? ที่มาภาษี : เหตุภาษีดิบ} className={`absolute left-full top-1/2 -translate-y-1/2 ml-[6px] text-[13px] leading-none cursor-help ${คำภาษี ? 'text-[#868e96]' : 'text-amber-700'}`}>ⓘ</span>}</span></แถว>
          <แถว เยื้อง={15} ป้าย="ตัวแทนจำหน่าย" สูง={40}><p className="text-[14px] leading-[23px] text-[#3e3e3e]" title={ct && ct.agent == null ? 'ท่อส่งตัวแทนจำหน่าย = ว่าง (null) — ไม่รู้ว่าใบนี้ไม่มีตัวแทนหรือ ZORT ไม่ได้ส่ง จึงไม่เขียน "ไม่มี" (ถ้าท่อส่ง "" จะขึ้น ไม่มี)' : เหตุค}>{ct === undefined ? 'กำลังโหลด…' : ct?.agent == null ? '—' : ct.agent || 'ไม่มี'}{/* "" = ไม่มี — ตั้งใจให้ตรงคำบนจอ ZORT (ตัวแทนจำหน่าย: ไม่มี) */} <span className="text-[#4165ed] cursor-not-allowed" title={เหตุ}>เลือกตัวแทน</span></p></แถว>{/* แก้ป้าย 6 ธ.ค.: ZORT คือ ตัวแทนจำหน่าย (เดิมอ่านผิดเป็น ส่วนลดจ่าย) */}
        </div>
        <div>
          <หัว รูป="👤" เยื้อง={18} ขึ้น={4}>ลูกค้า</หัว>
          <แถว ป้าย={เหมือนZORT ? <span className="relative top-[7px]">ประเภทผู้เสียภาษี</span> : 'ประเภทผู้เสียภาษี'} เยื้อง={เหมือนZORT ? 15 : 0} สูง={56}>{/* ภาพ ZORT: ป้ายนี้เยื้อง 15 และลง 7 ตรงแนววิทยุ */}
            <span className={`flex flex-wrap pt-[9px] leading-[23px] text-[#3e3e3e] ${เหมือนZORT ? 'gap-x-[14px] text-[15.5px]' : 'gap-x-[17px] text-[14px]'}`} title="ท่อไม่ส่งประเภทผู้เสียภาษี — ไม่เลือกให้ (ไม่เดา)">
              {['ไม่ระบุ', 'บุคคลธรรมดา', 'นิติบุคคล'].map((t) => <label key={t} className="inline-flex items-center gap-1 cursor-not-allowed"><input type="radio" checked={false} readOnly onClick={(e) => e.preventDefault()} tabIndex={-1} aria-disabled className="w-[13px] h-[13px] cursor-not-allowed" />{t}</label>)}
              {/* แถว 101 (ส้ม 6de9d1a9): ท่อ contact ไม่มีช่องประเภทผู้เสียภาษี ⇒ ไม่เลือกให้ + ⓘ เหตุบนจอ (ไม่ใช่แค่ title) */}
              <span role="img" aria-label="ท่อ (ZORT API) ไม่ส่งประเภทผู้เสียภาษีของใบนี้ — ไม่เลือกให้ ไม่ได้แปลว่าลูกค้าไม่ใช่ประเภทใด" title="ท่อ (ZORT API) ไม่ส่งประเภทผู้เสียภาษีของใบนี้ — ไม่เลือกให้ ไม่ได้แปลว่าลูกค้าไม่ใช่ประเภทใด" className="self-center text-[13px] leading-none text-amber-700 cursor-help">ⓘ</span>
            </span>
          </แถว>
          <แถว เยื้อง={15} ป้าย="ชื่อลูกค้า">{เหมือนZORT /* 29 ธ.ค. ภาพ z101: ช่องชื่อกว้าง 182 ต่อด้วยปุ่มขาวติดกัน 2 ปุ่ม กว้าง 66 สูง 32 (ลง 4) ไอคอนเทาอยู่ค่อนล่าง */
            ? <span className="flex items-start"><input disabled readOnly value={s(o?.customer)} title={เหตุ} className={`${ช่อง} w-[182px]`} />{(['👤', '📄'] as const).map((k, i) => <span key={k} aria-hidden title={เหตุ} className={`relative mt-[4px] h-[32px] border border-[#cccccc] bg-white cursor-not-allowed ${i === 0 ? 'w-[66px] border-r-0' : 'w-[67px] rounded-r-[4px]'}`}><span className="absolute left-1/2 top-[18px] -translate-x-1/2"><ไอคอนZ k={k} size={15} color="#999999" /></span></span>)}</span>
            : <span className="flex gap-[6px]"><input disabled readOnly value={s(o?.customer)} title={เหตุ} className={`${ช่อง} w-[222px]`} />{['👤', '📄'].map((k) => <span key={k} aria-hidden title={เหตุ} className="w-[40px] h-[40px] border border-[#ced4da] rounded-[4px] bg-[#f1f3f5] flex items-center justify-center cursor-not-allowed"><ไอคอนZ k={k} size={15} color="#868e96" /></span>)}</span>}</แถว>{/* ภาพ ZORT: ปุ่มเลือกจากสมุดรายชื่อ/ประวัติ ข้างชื่อ — ปิดเพราะจอนี้ดูอย่างเดียว */}
          {([
            ['เลขประจำตัวผู้เสียภาษี', ค(ct?.customer?.taxId), เหตุค],
            ['รหัสลูกค้า', ค(ct?.customer?.code), เหตุค],
            ['เบอร์โทรศัพท์ลูกค้า', ค(ct?.customer?.phone), เหตุค],
            ['เบอร์มือถือลูกค้า', ct === undefined ? 'กำลังโหลด…' : '—', 'ZORT ไม่ส่งเบอร์มือถือแยก'],
            ['เบอร์โทรสารลูกค้า', ct === undefined ? 'กำลังโหลด…' : '—', 'ZORT ไม่ส่งเบอร์โทรสาร'],
            ['อีเมลลูกค้า', ค(ct?.customer?.email), เหตุค],
          ] as const).map(([t, v, h]) => (
            <แถว key={t} เยื้อง={15} ป้าย={เหมือนZORT && t === 'เลขประจำตัวผู้เสียภาษี' ? <span className="relative top-[9px]">{t}</span> : t}><input disabled readOnly value={v} title={h} className={`${ช่อง} w-full max-w-[315px] ${เหมือนZORT && t === 'เลขประจำตัวผู้เสียภาษี' ? '-ml-px !pl-[8px]' : ''}`} />{/* ภาพ ZORT se_z: ช่องเลขผู้เสียภาษีซ้ายกว่าช่องอื่น 1 ตัวเลขชิดซ้าย 8 (แตะแนวนอนเท่านั้น ไม่แตะความสูงแถว) */}</แถว>
          ))}
          <แถว เยื้อง={15} ป้าย="ที่อยู่ลูกค้า" สูง={เหมือนZORT ? 36 : 100}><textarea disabled readOnly value={ค(ct?.customer?.address)} title={เหตุค} className="block w-full max-w-[315px] h-[90px] mb-[10px] border border-[#adb5bd] rounded-[4px] bg-white px-3 py-[2px] text-[14px] leading-[40px] cursor-not-allowed" /></แถว>
        </div>
      </div>
      <div className="mt-[30px] bg-white rounded-[6px] px-[20px] pt-[21px] pb-[22px]">{/* 19 ธ.ค. ภาพ ZORT: หัวลง 3 ตารางที่เดิม · เนื้อแถวลง 4 */}
        <div className={เหมือนZORT ? 'pl-[4px]' : 'pl-[16px]'}><หัว รูป={เหมือนZORT ? 'กล่องหน้าตรง' : '📦'} ขวา={<span title={เหตุ} className="h-[40px] px-4 inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</span>}>สินค้า</หัว></div>
        <div className={`overflow-x-auto -mt-[3px] ${เหมือนZORT ? '-ml-[7px]' : ''}`}>{/* 29 ธ.ค. ภาพ z101: ตาราง ZORT เริ่มซ้ายกว่า 7 (คอลัมน์ # กว้าง 31) ช่องอื่นที่เดิม */}
          <table className="w-full min-w-[1124px] text-[13px] text-[#3e3e3e]">
            <thead><tr className={`bg-[#e9ecef] h-[36px] text-left ${เหมือนZORT ? "[&>th]:font-semibold [&>th]:text-[15px] [&>th]:font-['Kanit',sans-serif]" : "font-['Kanit',sans-serif] text-[14px] font-normal [&>th]:font-normal"}`}>{/* ภาพ ZORT ใบนี้ (tid=318949779): หัวตาราง 15 หนา แบบ /Quotation/Edit */}{/* 11 ธ.ค. สไตล์สด ZORT: หัวตาราง Kanit 14/400 */}{/* DOM ZORT 6 ธ.ค.: คอลัมน์ 24/78/177/253/111/131/142/163/45 (เหมือนแก้ไขใบเสนอราคา) */}
              <th className={`${เหมือนZORT ? 'w-[31px]' : 'w-[24px]'} text-center ${เหมือนZORT ? 'relative left-[7px] !text-[11px] !font-normal text-[#868e96]' : ''}`}>#</th><th className={เหมือนZORT ? "w-[79px]" : "w-[76px]"} aria-hidden /><th className={`${เหมือนZORT ? "w-[180px]" : "w-[175px]"} px-1`}>รหัส</th><th className={`${เหมือนZORT ? "w-[258px]" : "w-[249px]"} px-1`}>ชื่อสินค้า <span className="text-red-500">*</span></th>
              <th className={`${เหมือนZORT ? "w-[132px]" : "w-[130px]"} px-1 text-right`}>จำนวน <span className="text-red-500">*</span></th><th className={`${เหมือนZORT ? "w-[134px]" : "w-[128px]"} px-1 text-right`}>มูลค่าต่อหน่วย <span className="text-red-500">*</span></th>
              <th className={`${เหมือนZORT ? "w-[150px]" : "w-[142px]"} px-1 text-right`}>ส่วนลดต่อหน่วย</th><th className={`${เหมือนZORT ? "w-[124px]" : "w-[155px]"} px-1 text-right`}>รวม</th>{/* 1 ม.ค. c19 ภาพ z101 s1230: กล่อง รหัส→ส่วนลด ZORT เริ่มขวากว่า 3/8/17/17/23 · คอลัมน์รวมแคบกว่า 31 */}<th className="w-[45px]" aria-hidden />
            </tr></thead>
            <tbody>
              {บรรทัด.map((l, i) => (
                <tr key={i} className={`align-top even:bg-[#f8f9fa] ${เหมือนZORT ? "h-[95px] [&>td]:pt-[8px]" : "h-[73px] [&>td]:pt-[10px]"}`}>{/* 29 ธ.ค. ภาพ z101: แถวสูง 95 (ปุ่ม ▲▼ อยู่ใต้ช่องจำนวน) */}{/* DOM ZORT: แถวห่าง 73 (หน่วยใต้ช่องจำนวน) */}
                  <td className={`text-center text-[12px] ${เหมือนZORT ? '!pt-[40px] relative left-[7px] text-[#868e96]' : '!pt-[18px] text-[#4165ed]'}`}>{i + 1}</td>
                  <td className={`pl-[17px] ${เหมือนZORT ? '!pt-[32px]' : ''}`}><span className="h-[30px] px-[7px] inline-flex items-center border border-[#868e96] rounded-[3px] text-[14px] cursor-not-allowed" title={เหตุ}>เลือก</span></td>
                  <td className="px-1"><input disabled readOnly value={l.sku ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1"><input disabled readOnly value={l.name ?? ''} title={l.name ?? ''} className={`${ช่อง} w-full`} /></td>
                  <td className="px-1"><span className="relative block"><input disabled readOnly value={typeof l.qty === 'number' ? l.qty.toFixed(2) : '—'} title={เหตุ} className={`${ช่อง} w-full text-right`} />{เหมือนZORT && <span aria-hidden className="flex gap-[4px] pl-[1px]">{['▲', '▼'].map((t, j) => <span key={t} className="w-[35px] h-[39px] pt-[4px] border border-[#ced4da] rounded-[4px] bg-white grid place-items-center cursor-not-allowed"><span className={`w-0 h-0 border-x-[4px] border-x-transparent ${j ? 'relative -top-[1px] border-t-[5px] border-t-[#212529]' : 'border-b-[5px] border-b-[#212529]'}`} /></span>)}{/* 1 ม.ค. c19 (ส้ม 64b29e70 ภาพ s1230/z101): ลูกศร ZORT เป็นสามเหลี่ยม 8×5 (เดิมตัวอักษร 7×6) · ปุ่มสองปุ่มกว้าง 35 แบบแถว 68 */}</span>}</span></td>{/* ภาพ ZORT: ปุ่มเลื่อนจำนวน ▲▼ (ปิด · แบบหน้า /Quotation/Edit) */}
                  <td className="px-1"><input disabled readOnly value="—" title="ท่อส่งยอดต่อบรรทัด ไม่ได้ส่งมูลค่าต่อหน่วย — ไม่หารเอง" className={`${ช่อง} w-full text-right`} /></td>
                  <td className={`px-1 ${เหมือนZORT ? "!pr-[7px]" : ""}`}><input disabled readOnly value={l.discount == null ? '—' : เหมือนZORT && l.discount === 0 ? '' : เงิน(l.discount)} title={l.discount == null ? 'ไม่รู้ส่วนลด (ไม่ใช่ 0)' : l.discount === 0 ? `ส่วนลด 0 (จอ ZORT เว้นว่าง) · ${เหตุ}` : เหตุ} className={`${ช่อง} w-full text-right`} />{เหมือนZORT && l.unit ? <span className="block mt-[2px] text-right pr-[3px] text-[11px] leading-[14px] text-[#868e96]" title="หน่วยจาก ZORT (ท่อส่ง lineUnits ตาม sku)">{l.unit}</span> : null}</td>
                  <td className={`px-1 text-right !pt-[17px] text-[15px] ${เหมือนZORT ? 'pr-[3px]' : 'pr-[8px]'}`}>{เงิน(l.amount)}</td>
                  <td className={`text-center text-[#4165ed] !pt-[16px] text-[16px] ${เหมือนZORT ? 'pr-[14px]' : ''}`} aria-hidden>✕</td>{/* ภาพ ZORT se_z: เลขรวมจบขวาอีก 5 · ✕ ซ้ายอีก 7 */}
                </tr>
              ))}
              {o && บรรทัด.length === 0 && <tr><td colSpan={9} className="py-6 text-center text-[#868e96]">{items ? 'ใบนี้ไม่มีรายการสินค้า' : 'ท่อไม่ส่งรายการสินค้าของใบนี้ — ไม่ใช่ว่าไม่มีสินค้า'}</td></tr>}
            </tbody>
          </table>
        </div>
        {เหมือนZORT ? <p className="mt-[17px] pl-[11px] text-[15px] leading-[21px] text-[#868e96] cursor-not-allowed" title={เหตุ}>＋ เพิ่มสินค้า</p> : <p className="mt-[17px] pl-[19px] text-[14px] text-[#868e96] cursor-not-allowed" title={เหตุ}>+ เพิ่มสินค้า</p>}
        <div className="mt-[31px] border-t border-[#e9ecef] pt-[22px] grid xl:grid-cols-[578px_1fr] gap-y-4">{/* 9 ธ.ค. ภาพคู่: เส้นคั่นสูงกว่าของเรา 9 · ค่าส่ง→ก่อนภาษี 55 · ป้ายยอดไม่หนา · แถบ 52 */}{/* DOM ZORT /Sell/Edit 6 ธ.ค.: ผังส่วนล่างเดียวกับแก้ไขใบเสนอราคา */}
          <div className="xl:-ml-[15px]">{/* ZORT: ป้ายส่วนล่าง x235 */}
            <แถว เยื้อง={15} ป้าย="ช่องทางจัดส่ง" กว้างป้าย={159}>{เหมือนZORT
              ? <span role="textbox" aria-readonly="true" aria-label="ช่องทางจัดส่ง" title={เหตุ} className={`${ช่อง} !h-[34px] w-full max-w-[403px] !border-[#cccccc] flex items-center justify-between`}>{s(o?.ship_channel) || s(o?.ship_name) || '—'}<span aria-hidden className="text-[9px] text-[#3e3e3e]">▼</span></span>
              : <select disabled title={เหตุ} className={`${ช่อง} !h-[34px] w-full max-w-[403px] appearance-auto disabled:opacity-100 disabled:text-[#3e3e3e]`}><option>{s(o?.ship_channel) || s(o?.ship_name) || '—'}</option></select>}</แถว>
            <แถว เยื้อง={15} ป้าย="หมายเหตุ" กว้างป้าย={159} สูง={140}><textarea disabled readOnly value={ค(ct?.description)} title={เหตุค} className="w-full max-w-[403px] h-[130px] border border-[#adb5bd] rounded-[4px] bg-white px-3 py-[2px] text-[14px] leading-[40px] cursor-not-allowed" /></แถว>
          </div>
          <div className="text-[16px] text-[#3e3e3e]">
            <div className={`flex items-start justify-end gap-[30px] h-[60px] ${เหมือนZORT ? 'pt-[2px]' : ''}`}><span className="font-semibold leading-[23px]">ส่วนลด</span><input disabled readOnly value={ส่วนลดจอ === null ? '—' : เงิน(ส่วนลดจอ)} /* ตรวจ 01:08 P2: 0 รู้จริง ⇒ 0.00 (ZORT เว้นว่าง แต่จอเราใช้ว่าง = ไม่รู้) */ placeholder="จำนวนเงิน หรือ %" title={ส่วนลดจอ === null ? 'ไม่รู้ (ท่อยังไม่ส่งส่วนลดหรือรายได้จาก Platform ของใบนี้ — ไม่ใช่ 0)' : `ส่วนลดท้ายบิล ${เงิน(o?.bill_discount)} + รายได้จาก Platform ${เงิน(o?.voucher_amount)} (สูตรตามจอ ZORT)`} className={`${ช่อง} w-[259px] text-right`} /></div>
            <div className={`flex items-start justify-end gap-[30px] h-[50px] ${เหมือนZORT ? 'pt-[2px]' : ''}`}>{/* ภาพ ZORT se_z: ช่องส่วนลด/ค่าส่ง ต่ำกว่าเรา 2 (สูงแถวคงที่) */}<span className="text-right leading-[23px]"><span className="font-medium">ค่าส่ง</span> <span className="text-[14px] text-[#868e96]">(ที่เรียกเก็บจากลูกค้า)</span><br /><label className="inline-flex items-center gap-1 text-[14px] font-medium cursor-not-allowed"><input type="checkbox" disabled className="w-[12px] h-[12px]" />ภาษีมูลค่าเพิ่ม <span className="text-[#868e96]" title="ท่อไม่ส่งว่าค่าส่งคิด VAT ไหม — ช่องไม่ติ๊กไม่ได้แปลว่าไม่มี">(ไม่รู้)</span></label></span><input disabled readOnly value={o?.ship_amount == null ? '—' : เงิน(o.ship_amount)} title={o?.ship_amount == null ? 'ไม่รู้ค่าส่ง (ไม่ใช่ 0)' : เหตุ} className={`${ช่อง} w-[259px] text-right`} /></div>
            {/* 9 ธ.ค. ภาพคู่ 09:49: ZORT ไม่โชว์แถว รายได้จาก Platform เมื่อค่า = 0 · ไม่รู้ (null) ยังโชว์ — ตามกติกา ไม่รู้ ≠ 0 */}
            {([
              ...(o?.voucher_amount === 0 ? [] : [['รายได้จาก Platform', typeof o?.voucher_amount === 'number' ? o.voucher_amount.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—', o?.voucher_amount == null ? 'ไม่รู้ (ใบที่ซิงก์ก่อน 5 ธ.ค. ยังไม่มีค่านี้ — ไม่ใช่ 0)' : 'voucheramount ของ ZORT'] as const]),
              ['มูลค่ารวมก่อนภาษี*', เงิน(ก่อนภาษี), 'คิดจาก มูลค่ารวมสุทธิ ÷ 1.07 (ราคารวมภาษีแล้ว)'],
              ['ภาษีมูลค่าเพิ่ม (7%)*', เงิน(ภาษี), 'คิดจาก มูลค่ารวมสุทธิ − มูลค่าก่อนภาษี'],
            ] as const).map(([t, v, h]) => (
              <div key={t} className="flex justify-end gap-[30px] h-[34px] items-center"><span>{t}</span><span className={`w-[259px] text-right ${เหมือนZORT ? '' : 'pr-3'}`} title={h}>{v}</span>{/* ภาพ ZORT: ตัวเลขจบแนวขวาช่องส่วนลด */}</div>
            ))}
            <div className={`relative mt-[11px] ml-auto h-[52px] bg-[#e9ecef] flex items-center justify-end gap-[30px] ${เหมือนZORT ? 'max-w-[577px] xl:-mr-[15px] pr-[15px]' : 'xl:mr-[6px] max-w-[572px] pr-3 xl:pr-0'}`}>{/* ภาพ ZORT: แถบเทายื่นเลยขอบช่อง 15 */}
              <span className="font-['Kanit',sans-serif] font-medium">มูลค่ารวมสุทธิ</span><span className={`w-[259px] text-right font-['Lato',sans-serif] ${เหมือนZORT ? 'text-[21px]' : 'text-[20px]'} font-semibold`}>{เงิน(o?.amount)}</span>

            {/* ตรวจ 01:08 P3: ประเภทภาษีไม่รู้ ⇒ บอกบนจอว่าตัวเลข * คิดเอง (ไม่ใช่แค่ tooltip) */}
            <p className="absolute right-0 top-full mt-[2px] whitespace-nowrap text-right text-[11.5px] text-[#868e96]" title="* คิดแบบราคารวมภาษีแล้ว (สุทธิ ÷ 1.07) — ยังไม่ได้ยืนยันว่าเลขประเภทภาษีของใบหมายถึงอะไร ถ้าใบไม่มีภาษี/แยกภาษี ตัวเลขนี้จะไม่ตรง">* คิดเอง (สุทธิ ÷ 1.07) อาจไม่ตรงถ้าใบไม่มีภาษี/แยกภาษี</p>{/* ตรวจ 10:05 P3: ผลที่ตามมาต้องอยู่บนจอ (จอสัมผัสชี้ title ไม่ได้) · ไม่ตัดท้าย — ล้นก็ขึ้นบรรทัดใหม่ */}
            </div>
          </div>
        </div>
      </div>
      {/* DOM ZORT /Sell/Edit 6 ธ.ค.: การ์ดคู่ ป้าย x265/x843 · ชื่อผู้รับ 88 (มีลิงก์ คัดลอกจากข้อมูลลูกค้า) · ที่อยู่ 130 + ปุ่ม ตรวจสอบที่อยู่ · ขวา วันส่งสินค้า 54 · Tracking No. */}
      <div className={`mt-[30px] bg-white rounded-[6px] pl-[35px] pr-[30px] pt-[22px] pb-[29px] grid gap-y-6 ${เหมือนZORT ? "xl:grid-cols-[577px_1fr]" : "xl:grid-cols-[578px_1fr]"}`}>{/* 29 ธ.ค. ภาพ z101: คอลัมน์ขวา (ลูกค้า/จัดส่ง) ZORT อยู่ซ้ายกว่าเรา 1px */}
        <div>
          <หัว รูป={เหมือนZORT ? 'กรอบรายการ' : '📍'} เยื้อง={18} ขึ้น={3}>{/* 1 ม.ค. c19: ไอคอนจากชุดทีม (ZortIcon) ที่ใกล้ภาพ ZORT ที่สุด — ไม่ trace */}ข้อมูลที่อยู่ผู้รับ</หัว>
          <แถว เยื้อง={15} ป้าย="ชื่อผู้รับ" สูง={88}>
            <input disabled readOnly value={ค(ct?.recipient?.name)} title={เหตุค} className={`${ช่อง} w-full max-w-[315px]`} />
            {เหมือนZORT /* ภาพ ZORT se_z: ลิงก์ลง 5 · ตัวหนังสือเริ่มห่างไอคอน 16 */
              ? <p className="mt-[9px] text-[13px] text-[#868e96] cursor-not-allowed" title={เหตุ}><span aria-hidden className="inline-block w-[16px]">⧉</span>คัดลอกจากข้อมูลลูกค้า</p>
              : <p className="mt-[4px] text-[13px] text-[#868e96] cursor-not-allowed" title={เหตุ}>⧉ คัดลอกจากข้อมูลลูกค้า</p>}
          </แถว>
          {([['เบอร์โทรศัพท์ผู้รับ', ค(ct?.recipient?.phone)], ['อีเมลผู้รับ', ค(ct?.recipient?.email)]] as const).map(([t, v]) => (
            <แถว key={t} เยื้อง={15} ป้าย={t}><input disabled readOnly value={v} title={เหตุค} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
          ))}
          <แถว เยื้อง={15} ป้าย="ที่อยู่/จัดส่ง" สูง={เหมือนZORT ? 38 : 186}>{/* 29 ธ.ค.: ความสูงมาจากช่อง 130 + ปุ่ม 6+28 + ล่าง 22 = 186 เท่าเดิม */}
            <textarea disabled readOnly value={ค(ct?.recipient?.address)} title={เหตุค} className="w-full max-w-[315px] h-[130px] border border-[#adb5bd] rounded-[4px] bg-white px-3 py-[2px] text-[14px] leading-[40px] cursor-not-allowed" />
            <span className={`${เหมือนZORT ? 'mt-[6px] mb-[22px] w-[149px]' : 'mt-[10px] w-[160px]'} h-[28px] inline-flex items-center justify-center border border-[#adb5bd] rounded-[4px] text-[13px] text-[#3e3e3e] cursor-not-allowed`} title={เหตุ}>ตรวจสอบที่อยู่</span>{/* ภาพ ZORT se_z: ปุ่มกว้าง 149 ห่างช่องที่อยู่ 14 (เดิม 160 / 18) */}
          </แถว>
        </div>
        <div>
          <หัว รูป="🚚" เยื้อง={18} ขึ้น={3}>ข้อมูลการจัดส่งสินค้า</หัว>
          <แถว ป้าย="วันส่งสินค้า" เยื้อง={เหมือนZORT ? 15 : 0} สูง={54}>{ช่องวันที่(ct && typeof ct.shippingDate === 'string' ? (ct.shippingDate === '' ? '(ZORT ไม่มีค่า)' : วันที่ZORT(ct.shippingDate)) : วันที่ZORT(o?.ship_date), ct && typeof ct.shippingDate === 'string' ? 'วันส่งสินค้าจาก ZORT (อ่านสด · เวลาไทย)' : `จากคลังเงา (ship_date) — ${เหตุสถานะ('ZORT ไม่ส่งวันส่งสินค้าของใบนี้')}`)}</แถว>
          <แถว ป้าย="Tracking No." เยื้อง={เหมือนZORT ? 15 : 0}>{/* ภาพ ZORT: ป้ายการ์ดจัดส่งเยื้อง 15 */}<input disabled readOnly value={s(o?.tracking_no)} title={เหตุ} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
        </div>
      </div>
      <div className={`mt-[30px] ${เหมือนZORT ? '' : 'pr-[9px]'} flex justify-between items-center`}>{/* ภาพ ZORT se_z: ปุ่มบันทึกจบขวา 1395 แนวขอบการ์ด (เดิมขาดไป 9) */}
        <Link href={กลับ} className={`pl-[30px] text-[#868e96] hover:underline ${เหมือนZORT ? "font-['Kanit',sans-serif] text-[16px]" : 'text-[14px]'}`}>กลับ</Link>
        <button type="button" disabled title={เหตุ} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
      </div>
    </div>
  )
}

/** key = id: เปลี่ยนใบแล้วสร้างเนื้อหาใหม่ทั้งก้อน — ไม่มีเฟรมไหนเห็นข้อมูลลูกค้าใบเก่าใต้ URL ใหม่ (ตรวจ 04:05 P3) */
function ตามใบ() {
  const id = useSearchParams().get('id') ?? ''
  return <เนื้อ key={id} />
}

export default function EditSale() {
  return <Suspense fallback={null}><ตามใบ /></Suspense>
}
