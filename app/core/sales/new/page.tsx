'use client'
// รายการขาย → สร้างรายการขาย (เขียนทะลุไป ZORT Order/AddOrder)
//
// ✅ **ปุ่มส่งจริงเปิดแล้ว 18 ก.ย. 2569** (ท่านประธานอนุมัติใบขายโดยเฉพาะ · ใบ t_mu6kxfbn)
//    ฝั่งท่อเปิดเส้น `?addsale=1` ให้ตั้งแต่ 14 ก.ย. 2569 · เจ้าของร้านเคยอนุมัติเขียนจริงไว้
//    เฉพาะใบเสนอราคา (6 ก.ย.) และเพิ่มสินค้า (18 ก.ย. เช้า) ⇒ ใบขายเป็นใบที่สาม
//
// 🔴 **ใบขายอันตรายกว่าสองใบแรกอย่างมีนัยสำคัญ — ตัดสต็อกจริง บันทึกรายรับจริง**
//    ยิงซ้ำหนึ่งครั้ง = สต็อกหายสองรอบ + ยอดขายเบิ้ล ⇒ กู้คืนต้องไปยกเลิกเอกสารในระบบบัญชี
//    ⇒ ฟอร์มนี้ **ล็อกถาวรทันทีที่กดส่งจริง** ไม่ว่าผลจะเป็นอะไร (สำเร็จ/ซ้ำ/ไม่รู้ผล/ZORT ล่ม)
//       เพราะท่อจดกันซ้ำเฉพาะตอนสำเร็จ ⇒ กดซ้ำหลัง error จะยิงเข้า ZORT ใหม่จริง ๆ
//
// 🔴 **การยกเลิกไม่สมมาตร** — ยกเลิกบนเว็บเราไม่ยกเลิกใน ZORT ⇒ เขียนไว้ในกล่องหลังส่งสำเร็จแล้ว
//
// 🔴 **ZORT ลบเอกสารผ่าน API ไม่ได้** — ใบที่ส่งผิดจะค้างถาวรจนกว่าจะเข้าไปจัดการเอง
//    ⇒ บังคับซ้อมก่อนเสมอ และผูกผลซ้อมกับ "เนื้อหา" ไม่ใช่ "การกดปุ่ม"
//       แก้อะไรหลังซ้อม ปุ่มส่งจริงปิดเองทันที (ท่าเดียวกับใบเสนอราคา/ใบสั่งซื้อ)
//
// ⚠️ **คนละเส้นกับ POS** — จอ POS ใช้ `?sale=1` ซึ่งบันทึกลง **คลังเงา D1 อย่างเดียว ไม่เคยถึง ZORT**
//    (ฝั่งท่อยืนยัน 14 ก.ย. 2569) ⇒ สองจอนี้เขียนคนละที่ อย่าสับสน
//
// 💰 [[zort-sends-all-money-fields]] — ZORT ไม่คิดเงินให้สักชั้น ต้องส่งครบ
//    pricepernumber → totalprice → amount · **แต่เส้นนี้ท่อคิดให้ทุกชั้นเอง ไม่รับ amount จากจอ**
//    ⇒ จอห้ามส่งยอดรวมไปเอง และต้องเอา `linesTotal` ที่ท่อคิด มาเทียบกับยอดที่จอคิด
//       ต่างเมื่อไหร่ = คนละกติกา ต้องฟ้อง ไม่ใช่เลือกเชื่อข้างใดข้างหนึ่งเงียบ ๆ
import { การ์ด, ปิด, แถวZ, ยังส่งไม่ได้, หัวมีไอคอน } from '@/components/zort/ZortForm'
import { ช่องเปิดZ, ยืนยันช่องที่ไม่ส่ง } from '@/components/zort/ช่องเปิดZ'
import { useวันนี้ไทย } from '@/components/zort/useวันนี้ไทย'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { fmtMoney, เลขอ้างอิงเอกสาร } from '@/lib/format'
import { FORM_INPUT, FORM_LABEL, PageHead, BtnGhost, TableWrap, TH, THR, TD, TDR, WriteResult } from '@/components/zort'
import { LinesTotalCheck } from '@/components/zort/LinesTotalCheck'
import type { WriteResp } from '@/components/zort'
import { looksLikeFallThrough } from '@/lib/api-shape'
import { SALE_CREATE_TRANSFER_CHOICE, zortWord } from '@/lib/zort-words'
import { ส่งจริงได้ } from '@/lib/real-send'
import ZortSaveBar from '@/components/zort/ZortSaveBar'
import { ไอคอนสมุดติดต่อ, ไอคอนเอกสารบวก, กากบาทลบ } from '@/components/zort/ไอคอนผู้ติดต่อZ'
import PillSend from '@/components/ui/PillSend'

interface Line { sku: string; name: string; qty: string; price: string }
const BLANK: Line = { sku: '', name: '', qty: '', price: '' }

/** คำตอบของเส้นนี้มีช่องเพิ่มจากของกลาง — ยอดที่ท่อคิดได้เอง (ใช้เทียบกับยอดที่จอคิด) */
type SaleResp = WriteResp & {
  linesTotal?: number | null
  willSend?: Record<string, unknown>
  /** เลขที่ใบที่ถูกบันทึกจริง — ท่อคืนมาตอนส่งสำเร็จ (ถ้าจอไม่ได้ส่ง `number` ไป ท่อใช้ `ref` เป็นเลขที่ใบ) */
  number?: string
  /** ยอดสุทธิที่ **ท่อ** คิดแล้วส่งเข้า ZORT (สินค้า − ส่วนลด + ค่าส่ง)
   *  🔴 เอามาเทียบกับยอดที่จอคิด — ต่างกันเมื่อไหร่แปลว่าสองฝั่งคิดคนละกติกา ต้องฟ้อง ไม่ใช่เลือกเชื่อข้างเดียว */
  amount?: number
  /** ใบเดิมที่เคยบันทึกไว้ — ท่อคืนช่องนี้เฉพาะตอน `duplicate` (มาจากทะเบียนกันซ้ำ)
   *  🔴 ต้องเอา **เลขที่ใบเดิม** ขึ้นจอ ไม่ใช่บอกแค่ว่า "เคยส่งแล้ว" — คนต้องตามไปดูใบนั้นได้ */
  first?: { kind?: string; number?: string; amount?: number; lines?: number } | null
  /** สถานะ HTTP ที่ ZORT ตอบกลับ · `zortDown` = ตอบ 5xx — ช่องจริงจากท่อ (18 ก.ย. 2569)
   *  🔴 ใช้ช่องนี้ก่อนเสมอ **อย่าอ่านจากข้อความ** — ข้อความเปลี่ยนเมื่อไหร่ ตัวจับจะเงียบโดยไม่มีอะไรฟ้อง */
  zortHttp?: number
  zortDown?: boolean
}

/** ✅ **เปิดแล้ว 18 ก.ย. 2569 — ท่านประธานอนุมัติใบขายโดยเฉพาะ**
 *
 *  🔴 **ใบนี้ต่างจากจอเพิ่มสินค้าอย่างมีนัยสำคัญ** (CTO กำชับตอนส่งคำสั่ง):
 *     ใบขาย **ตัดสต็อกจริงและบันทึกรายรับจริง** ส่วนเพิ่มสินค้าแค่สร้างทะเบียน
 *     ⇒ ยิงซ้ำหนึ่งครั้ง = สต็อกหายสองรอบ + ยอดขายเบิ้ล ซึ่งกู้คืนยากกว่าสินค้าซ้ำมาก
 *       เพราะต้องไปยกเลิกเอกสารในระบบบัญชีเอง
 *  ⇒ `ref` กันซ้ำเป็นค่าเดิมของฟอร์มใบนั้นเสมอ (สร้างครั้งเดียวตอนเปิดหน้า)
 *     และหลังส่งสำเร็จ **ปิดปุ่มถาวรสำหรับฟอร์มนั้น** ไม่ใช่ปิดชั่วคราว
 *
 *  🔴 **การยกเลิกไม่สมมาตร** — ยกเลิกใบบนเว็บเรา **ไม่ยกเลิกใน ZORT**
 *     ต้องเข้าไปยกเลิกในระบบเขาเอง ⇒ ข้อความหลังส่งสำเร็จต้องเขียนข้อนี้ไว้ทุกครั้ง */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('sales/new')
/** ZORT ตอบไม่ได้ (5xx) ≠ ข้อมูลที่กรอกผิด ≠ โค้ดเราพัง — **ต้องแยกให้คนอ่านออก**
 *
 *  🔴 ของจริงวันนี้ 18 ก.ย. 2569: โมดูลขายของ ZORT (`/Sell/*`) ตอบ **500 ทั้งหมด**
 *     (วัดเองจากเบราว์เซอร์ที่ล็อกอิน 13:21 น. · โมดูลอื่น 200 ในนาทีเดียวกัน)
 *  ⚠️ ท่อไม่มีช่องบอกสถานะ HTTP ของ ZORT ตรง ๆ — มันฝังมาในข้อความ (`ZORT ตอบไม่ใช่ JSON (HTTP 500)`)
 *     ⇒ จอจับจากรูปข้อความไปก่อน และ **ขอช่องจริงจากฝั่งท่อแล้ว** (ห้ามถือว่านี่คือทางถาวร)
 *  🔴 และ **ห้ามเขียนว่า "ไม่มีอะไรถูกสร้าง"** — ZORT อาจบันทึกไปแล้วแต่ตอบ error กลับมา
 *     ⇒ ต้องบอกให้ไปตรวจใน ZORT ก่อนกดส่งใหม่ (กติกาเดิมของโปรเจกต์: ไม่รู้ผล ≠ ไม่สำเร็จ) */
const ดูเหมือนZORTล่ม = (r?: SaleResp | null) => {
  if (!r) return false
  /* ✅ **ช่องจริงมาแล้ว 18 ก.ย. 2569** — ฝั่งท่อเพิ่ม `zortDown` / `zortHttp` ให้ตามที่ขอ
     (และรวมตัวส่งต่อเป็น helper เดียว เพราะเดิมตัวเรียก 17 จุดคัดเฉพาะ ok/ref/unknown/error
      ⇒ ช่องใหม่ไม่ถึงจอเลยแม้แต่จุดเดียว — คลาสเดียวกับ relay ที่ตัดช่องทิ้ง) */
  if (r.zortDown === true) return true
  if (typeof r.zortHttp === 'number') return r.zortHttp >= 500
  /* ⚠️ ทางถอยสำหรับท่อรุ่นที่ยังไม่ขึ้นเว็บ — จับจากรูปข้อความไปก่อน
     **ลบทิ้งได้เมื่อท่อรุ่นใหม่ขึ้นครบแล้ว** (อย่าปล่อยไว้จนกลายเป็นโค้ดที่ไม่มีใครกล้าแตะ) */
  return /HTTP\s*5\d\d/.test(String(r.error ?? ''))
}

const inp = FORM_INPUT
const PAY = ['เงินสด', 'โอนเงิน', 'บัตรเครดิต', 'เก็บปลายทาง']

export default function NewSalePage() {
  const วันนี้ = useวันนี้ไทย() // ว/ด/ปปปป พ.ศ. หลัง mount
  const [, ดือน, ปี] = วันนี้.split('/')
  const เลขจาง = ปี ? `SO-${Number(ปี) - 543}${ดือน.padStart(2, '0')}xxx` : 'ZORT ออกเลขให้อัตโนมัติ'
  /* 31 ธ.ค. c14 แถว 20 (ส้ม bda98895 · c13 ตรวจ): ZORT เติมเลขที่รายการถัดไปไว้ในช่อง (12 ตัว) ⇒ คิดจากเลขจริงในระบบเรา
     list=orders (GET เดิม) กรอง q=SO-ปีเดือน เรียง number มากไปน้อย ⇒ เลขล่าสุดของเดือน + 1 · ห้ามแต่ง: หาไม่ได้/ท่อไม่เรียงให้ ⇒ คงข้อความจางเดิม
     ⚠️ ยังเป็นช่องที่ไม่ส่ง (ท่อรับ `number` แต่จอยังไม่ส่ง ดูหมายเหตุ 🚫 ข้างล่าง) ⇒ ZORT ออกเลขจริงเองตอนบันทึก อาจไม่ตรงถ้ามีใบใหม่เข้ามาก่อน */
  const [เลขถัดไป, setเลขถัดไป] = useState<{ เลข: string; จาก: string } | null>(null)
  useEffect(() => {
    if (!ปี || !ดือน) return
    const ปีค = Number(ปี) - 543, ด = Number(ดือน)
    const หัว = `SO-${ปีค}${String(ด).padStart(2, '0')}`
    /* เผื่อใบที่วันที่ใบอยู่เดือนก่อนแต่เลขเป็นเดือนนี้ ⇒ เริ่มค้นจากวันแรกของเดือนก่อน */
    const จาก = ด === 1 ? `${ปีค - 1}-12-01` : `${ปีค}-${String(ด - 1).padStart(2, '0')}-01`
    let เลิก = false
    fetch(`/api/web/core?list=orders&cancelled=1&limit=5&q=${encodeURIComponent(หัว)}&from=${จาก}&sort=number&dir=desc`)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((j) => {
        if (เลิก || !j || j.applied?.sort !== 'number' || j.applied?.dir !== 'desc' || !Array.isArray(j.rows)) return
        const เจอ = (j.rows as { number?: unknown }[]).map((r) => (typeof r?.number === 'string' ? r.number : ''))
          .map((n) => n.match(new RegExp(`^${หัว}(\\d{3,})$`))).find((m): m is RegExpMatchArray => !!m)
        /* เดือนนี้ยังไม่มีใบเลย (ท่อตอบ total 0 จริง) ⇒ ใบแรกของเดือน = 001 · ดูจากข้อมูลจริง: SO-202610001 · SO-202611001 · SO-202612001 ทุกเดือนเริ่ม 001 (3 หลัก) */
        if (!เจอ) { if (j.total === 0 && j.rows.length === 0) setเลขถัดไป({ เลข: `${หัว}001`, จาก: '' }); return }
        setเลขถัดไป({ เลข: หัว + String(Number(เจอ[1]) + 1).padStart(เจอ[1].length, '0'), จาก: เจอ[0] })
      })
    return () => { เลิก = true }
  }, [ปี, ดือน])
  const [customer, setCustomer] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [channel, setChannel] = useState('')
  const [warehouse, setWarehouse] = useState('')
  const [status, setStatus] = useState<'Pending' | 'Success'>('Pending')
  const [discount, setDiscount] = useState('')
  const [shipping, setShipping] = useState('')
  const [paid, setPaid] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  /* 🔑 **เก็บเงินปลายทาง** — ท่อ (`zortAddSale`) รับ `cod` มาตั้งแต่ต้น แต่ฟอร์มไม่เคยมีช่อง
     ⇒ "ของที่ซื้อมาแล้วไม่ได้แกะกล่อง" (เจอ 18 ก.ย. 2569 ตอนเทียบช่องที่ท่อรับกับช่องที่จอส่ง)
     ⚠️ คำว่า **เก็บเงินปลายทาง** ไม่ได้ตั้งเอง — เป็นคำที่ใช้อยู่แล้วในจอบริการส่งสินค้าของเรา
        ซึ่งมาจากข้อมูลจริงของ ZORT ⇒ ไม่ใช่การเดาคำบนจอที่กำลังลอก ZORT
     🚫 ยังไม่เปิดอีกสองช่องที่ท่อรับได้ (`number` เลขที่เอกสาร · `day` วันที่เอกสาร)
        · `number` — ยังไม่มีคำที่ยืนยันจากจอ ZORT (หมวด Sell ตอบ 500 อ่านไม่ได้)
        · `day` — **ตั้งย้อนหลังได้ ⇒ แตะวันที่ทางบัญชี** ร้านใช้ PEAK ทำภาษี
          ใบที่ลงผิดเดือนจะไปโผล่ผิดงวด ⇒ ต้องรู้ก่อนว่า ZORT ยอมย้อนหลังกี่วัน
          และจอต้องกันวันที่ข้ามงวดที่ปิดบัญชีแล้ว (ฝั่งท่อตั้งเงื่อนไขนี้ 18 ก.ย. 2569) */
  const [cod, setCod] = useState(false)
  /** โหมด ZORT: กล่องเพิ่มการชำระเงิน (แบบปุ่มของ ZORT /Sell/Add) */
  const [เปิดจ่าย, setเปิดจ่าย] = useState(false)
  useEffect(() => {
    if (!เปิดจ่าย) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setเปิดจ่าย(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [เปิดจ่าย])
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<Line[]>([{ ...BLANK }])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<SaleResp | null>(null)
  const [okDry, setOkDry] = useState('')
  /** ส่งจริงไปแล้วในฟอร์มใบนี้ ⇒ **ปิดปุ่มถาวร** จนกว่าจะเปิดใบใหม่ (ดูเหตุผลที่ REAL_SEND_ENABLED) */
  const [locked, setLocked] = useState(false)

  /* 🔴 เลขอ้างอิง — สร้างฝั่งเบราว์เซอร์เท่านั้น (กัน hydration ไม่ตรง) และ **ครั้งเดียวต่อการเปิดหน้า**
     ห้ามสร้างใหม่ตอนกด ไม่งั้นกดสองครั้ง = ได้ใบสองใบใน ZORT ที่ลบไม่ได้ */
  const [ref, setRef] = useState('')
  useEffect(() => {
    setRef(เลขอ้างอิงเอกสาร('SO'))
  }, [])

  /* ⚠️ เส้นนี้ท่อ **บังคับครบทั้งสี่ช่องต่อบรรทัด** (sku · name · qty · price)
     ⇒ จอต้องกันตั้งแต่ต้น ไม่ใช่ปล่อยไปให้ท่อปฏิเสธ หรือแย่กว่านั้นคือผ่านแล้วได้ใบ 0 บาท */
  const clean = useMemo(() => lines
    .map((l) => ({ sku: l.sku.trim(), name: l.name.trim(), qty: Number(l.qty), price: Number(l.price) }))
    .filter((l) => l.sku || l.name || l.qty || l.price), [lines])
  const ready = useMemo(() => clean.filter((l) =>
    l.sku && l.name && Number.isFinite(l.qty) && l.qty > 0 && Number.isFinite(l.price) && l.price >= 0), [clean])
  const incomplete = clean.length - ready.length
  /** ใบเปล่าจริง (ไม่มีช่องสินค้าที่พิมพ์ค้างแม้แต่ตัวเดียว + ส่วนลด/ค่าส่งว่าง) — ใช้ตัดสินโชว์ 0.00 แบบ ZORT · วงจรตรวจ 19b67cc: clean ตัดบรรทัดกรอกค้างทิ้ง จึงใช้แทนไม่ได้ */
  const ใบเปล่า = lines.every((l) => Object.values(l).every((v) => typeof v !== 'string' || !v.trim())) && !discount.trim() && !shipping.trim()

  const sig = useMemo(() => JSON.stringify({
    customer: customer.trim(), phone: phone.trim(), address: address.trim(), channel: channel.trim(),
    warehouse: warehouse.trim(), status, discount, shipping, paid, paymentMethod, note: note.trim(), cod, ready,
  }), [customer, phone, address, channel, warehouse, status, discount, shipping, paid, paymentMethod, note, cod, ready])
  const dryOk = okDry !== '' && okDry === sig

  /** ยอดที่ **จอ** คิด — ใช้เทียบกับยอดที่ท่อคิด ไม่ใช่ใช้ส่ง */
  const ourLinesTotal = ready.reduce((s, l) => s + l.price * l.qty, 0)
  /** ยอดสุทธิฝั่งจอ (สินค้า − ส่วนลด + ค่าส่ง) — เทียบกับ `amount` ที่ท่อคิดหลังส่งจริง
   *  ⚠️ ช่องว่าง = 0 ตรงนี้ถูกต้อง เพราะ "ไม่กรอกส่วนลด" แปลว่าไม่มีส่วนลดจริง ๆ
   *     (คนละเรื่องกับค่าที่ท่อไม่ส่งมา ซึ่งแปลว่าไม่รู้) */
  /* 31 ธ.ค. c14 แถว20 (ส้ม e33316f5): ช่องส่วนลดแบบ ZORT รับ 'จำนวนเงิน หรือ %' · % แปลงเป็นบาทจากยอดสินค้าที่จอคิด แล้วส่งเป็นบาทตามท่อเดิม (ไม่มีช่องใหม่ในท่อ) */
  const ส่วนลดบาท = useMemo(() => {
    const t = discount.trim()
    if (!t) return undefined
    if (t.endsWith('%')) { const p = Number(t.slice(0, -1).trim()); return Number.isFinite(p) && p >= 0 && p <= 100 ? Math.round(ourLinesTotal * p) / 100 : NaN }
    return Number(t)
  }, [discount, ourLinesTotal])
  const ourNet = ourLinesTotal - (Number.isFinite(ส่วนลดบาท) ? (ส่วนลดบาท as number) : 0) + (Number(shipping) || 0)
  /* ท่อคิดยอดเอง ⇒ ต่างกันเมื่อไหร่แปลว่าเราสองฝั่งคิดคนละกติกา ต้องฟ้อง */

  /** คืน true = ทดลองผ่าน / ส่งจริงสำเร็จ — ตรรกะ/ด่าน/ล็อกเดิมไม่เปลี่ยน แค่บอกผลให้ ZortSaveBar */
  const send = useCallback(async (confirm: boolean): Promise<boolean> => {
    setErr(''); setRes(null)
    if (!customer.trim()) { setErr('ต้องมีชื่อลูกค้า'); return false }
    if (!ready.length) { setErr('ต้องมีบรรทัดที่กรอกครบอย่างน้อย 1 บรรทัด (รหัส · ชื่อ · จำนวน · ราคา)'); return false }
    if (incomplete > 0) { setErr(`มี ${incomplete} บรรทัดที่กรอกไม่ครบ — ลบทิ้งหรือกรอกให้ครบก่อน (ท่อบังคับครบทั้งสี่ช่อง)`); return false }
    const dup = ready.map((l) => l.sku).filter((v, i, a) => a.indexOf(v) !== i)
    if (dup.length) { setErr(`รหัสสินค้าซ้ำกันในใบเดียว: ${Array.from(new Set(dup)).join(', ')} — รวมเป็นบรรทัดเดียวก่อน`); return false }
    /* ⚠️ ท่อกำหนดว่า paid กับ paymentMethod ต้องมาคู่กัน — ขาดข้างเดียวคือข้อมูลเงินไม่ครบ */
    const hasPaid = paid.trim() !== ''
    const hasMethod = paymentMethod.trim() !== ''
    if (hasPaid !== hasMethod) { setErr('ยอดที่รับชำระกับวิธีชำระเงิน ต้องกรอกคู่กัน (กรอกอย่างเดียวไม่ได้)'); return false }
    if (ส่วนลดบาท !== undefined && !(Number.isFinite(ส่วนลดบาท) && ส่วนลดบาท >= 0)) { setErr('ส่วนลดต้องเป็นจำนวนเงิน หรือ % (0–100) เช่น 50 หรือ 10%'); return false }
    /* ช่องที่ ZORT เปิดแต่ท่อยังไม่รับ (ช่องเปิดZ) — ถ้าผู้ใช้แก้ไว้ เตือนก่อนส่งจริง ไม่ทิ้งค่าเงียบ ๆ */
    if (confirm && !ยืนยันช่องที่ไม่ส่ง()) return false
    setBusy(true)
    try {
      const num = (v: string) => (v.trim() === '' ? undefined : Number(v))
      const r: SaleResp = await fetch('/api/web/core?addsale=1', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ref,
          status,
          customer: customer.trim(),
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          channel: channel.trim() || undefined,
          warehouse: warehouse.trim() || undefined,
          note: note.trim() || undefined,
          discount: ส่วนลดบาท,
          shipping: num(shipping),
          ...(hasPaid ? { paid: num(paid), paymentMethod: paymentMethod.trim() } : {}),
          /* ท่อส่งต่อเป็น `isCOD` เฉพาะตอนเป็น true ⇒ ไม่ติ๊ก = ไม่ส่งช่องนี้เลย (เหมือนเดิมทุกประการ) */
          ...(cod ? { cod: true } : {}),
          items: ready.map((l) => ({ sku: l.sku, name: l.name, qty: l.qty, price: l.price })),
          ...(confirm ? { confirm: true } : {}),
        }),
      }).then((x) => x.json())
      /* 🔴 **ท่อที่ไม่รู้จักพารามิเตอร์ ไม่ตอบ 404 แต่ตกไปที่ "คำตอบหน้าแรก" พร้อม HTTP 200**
         เจอกับตัว 14 ก.ย. 2569: ตอนเขียนจอนี้ ฝั่งท่อยัง commit ไม่ push ⇒ `addsale=1` ยังไม่มี
         ท่อตอบ {fallthrough:true, endpoint:"default", counts:…} ซึ่ง WriteResult ไม่รู้จัก
         ⇒ **กดปุ่มแล้วเงียบสนิท ไม่มีอะไรขึ้นเลย** คนกดไม่รู้ว่าเกิดอะไรขึ้น
         ⇒ ต้องจับให้ได้แล้วบอกตรง ๆ ว่าเส้นนี้ยังไม่มีบนเซิร์ฟเวอร์ ไม่ใช่ปล่อยเงียบ */
      if (looksLikeFallThrough(r)) {
        setErr(confirm
          ? 'ส่งจริงแล้วแต่ท่อตอบ "คำตอบหน้าแรก" (เส้น addsale ไม่มีบนเซิร์ฟเวอร์) — ไม่รู้ว่า ZORT ได้รับใบนี้หรือไม่ · ฟอร์มนี้ล็อกเพื่อกันส่งซ้ำ · เปิด ZORT ดูก่อน ถ้ายังไม่มีค่อยเปิดใบใหม่'
          : 'เส้น addsale ยังไม่มีบนเซิร์ฟเวอร์ — ท่อตอบ "คำตอบหน้าแรก" กลับมาแทน (ยังไม่ deploy) '
          + '⇒ ยังทดลองส่งไม่ได้ · ไม่ใช่ว่าข้อมูลที่กรอกผิด')
        if (confirm) setLocked(true) /* ผู้ตรวจ 0914: กดส่งจริงแล้วไม่ว่าผลไหน ล็อก (ตามกติกาเดิมของจอ) */
        return false
      }
      setRes(r)
      if (!confirm && r?.dryRun && r?.ok !== false) setOkDry(sig)
      /* 🔴 **ล็อกทันทีที่กดส่งจริงแล้วปลายทางรับเรื่องไป ไม่ว่าผลจะเป็นอะไร**
         สำเร็จ · เคยส่งแล้ว · ไม่รู้ผล · ZORT ตอบ 5xx ⇒ **ทั้งสี่กรณีห้ามกดซ้ำจากฟอร์มเดิม**
         เพราะท่อจดกันซ้ำ (`ref`) **เฉพาะตอนสำเร็จ** ⇒ กดซ้ำหลัง 5xx จะยิงเข้า ZORT ใหม่จริง ๆ
         ⇒ ถ้า ZORT บันทึกใบแรกไว้แล้วแต่ตอบ error = ได้ใบสองใบ สต็อกหายสองรอบ */
      if (confirm) setLocked(true)
      if (confirm && r?.ok) setOkDry('')
      return confirm ? !!(r?.ok && !r?.dryRun) : !!(r?.dryRun && r?.ok !== false) /* ผู้ตรวจ 0844 P3-1: ส่งจริงนับสำเร็จเมื่อไม่ใช่ผลทดลอง */
    } catch (e) {
      setErr(String(e instanceof Error ? e.message : e))
      if (confirm) setLocked(true) /* เน็ตหลุดตอนส่งจริง = ไม่รู้ผล ⇒ ล็อกเหมือนกรณีอื่น (ผู้ตรวจ 0914 ข้อสังเกต) */
      return false
    } finally { setBusy(false) }
  }, [customer, phone, address, channel, warehouse, status, discount, ส่วนลดบาท, shipping, paid, paymentMethod, note, ready, incomplete, ref, sig])

  const setLine = (i: number, k: keyof Line, v: string) =>
    setLines((cur) => cur.map((l, j) => (j === i ? { ...l, [k]: v } : l)))

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'max-w-[1240px] lg:!pr-[39px] md:!pb-[26px] relative' : 'max-w-[980px]'}`}>{/* ภาพ ZORT 19 ธ.ค. 14:0x (อ่านอย่างเดียว): การ์ด/ปุ่มจบขวา x1395 (ของเรา 1410) ⇒ โหมด ZORT เว้นขวา 39 แบบหน้า /Contact/list */}
      {/* ZORT มีลิงก์ย้อนกลับเหนือหัวจอ (อ่านจอจริง 29 พ.ย. 2569) */}
      {/* 19 ธ.ค. ส้ม-ZORT/OpenBot · ภาพ sa: ZORT มีปุ่มกลม นำเข้าไฟล์ มุมขวาบน (แบบ /Quotation/Add) — ของเรายังนำเข้าใบขายจากไฟล์ไม่ได้ ⇒ วาดไว้แต่กดไม่ได้ บอกเหตุใน title · ลิงก์ย้อนกลับ 14px ตามภาพ */}
      {เหมือนZORT && <span aria-disabled="true" title="ยังทำไม่ได้ — นำเข้าใบขายจากไฟล์ยังไม่รองรับ (สร้างทีละใบในจอนี้)" className="hidden md:flex absolute right-6 lg:right-[39px] top-[24px] w-[125px] h-[42px] items-center justify-center rounded-full border border-[#adb5bd] bg-[#f1f3f5] font-['Kanit',sans-serif] text-[16px] text-[#868e96] cursor-not-allowed select-none">นำเข้าไฟล์</span>}
      {เหมือนZORT && <Link href="/core/sales" className="text-[14px] leading-[18px] text-[#337ab7] hover:underline">‹ รายการขาย</Link>}
      <PageHead
        title="สร้างรายการขาย"
        summary={เหมือนZORT ? undefined :
          <>
            เขียนเข้า ZORT โดยตรง (Order/AddOrder){' | '}
            <span className="text-gray-400">เลขอ้างอิง: <b>{ref || '…'}</b> (กันการส่งซ้ำ)</span>
          </>
        }
      />

      {/* 🔴 บอกตั้งแต่บนสุดว่าคนละเส้นกับ POS — ไม่งั้นคนนึกว่าขายหน้าร้านก็เข้า ZORT อยู่แล้ว
          📐 โหมด ZORT (ภาพ 29 พ.ย.): หัวจอ ZORT ไม่มีกล่องใต้ชื่อ ⇒ ย่อเป็นบรรทัดเดียวชิดขวาใต้แถวหัวจอ ยังเห็นบนจอ (ไม่ซ่อน) */}
      <div data-zone={เหมือนZORT ? 'คำเตือนส่งจริงของเรา — คนละเส้นกับ POS (ZORT ไม่มี · ชั้นคำเตือนอนุมัติล่วงหน้า CEO · 7 ธ.ค. · เดิมโซนหมึก)' : undefined} className={เหมือนZORT ? 'text-[12px] text-amber-800 mt-2 mb-[22px] xl:absolute xl:left-6 xl:top-[83px] xl:m-0 xl:max-w-[1140px] leading-snug' /* 19 ธ.ค.: มุมขวาบนเป็นปุ่ม นำเข้าไฟล์ แบบ ZORT ⇒ จอกว้างย้ายลงช่องว่างใต้หัวจอ */ : 'text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mt-3 leading-relaxed'}>
        ⚠️ จอนี้เขียนเข้า <b>ZORT</b> โดยตรง — <b>คนละเส้นกับ POS</b>
        {' '}(<Link href="/core/pos" className="underline">จอ POS</Link> บันทึกลงคลังเงาของเราเอง ยังไม่ถึง ZORT)
        {' '}· ZORT <b>ลบใบผ่าน API ไม่ได้</b> ใบที่ส่งผิดจะค้างถาวร ⇒ ต้องทดลองส่งก่อนทุกครั้ง
      </div>

      {เหมือนZORT ? (
      <>
      <div className={`${การ์ด} grid lg:grid-cols-2 xl:grid-cols-[553px_1fr] gap-x-6 xl:!pl-[50px] xl:!pt-[15px] xl:!pb-[3px] xl:!mt-[27px]`}>{/* 30 ธ.ค. z2812c/z20: การ์ดลูกค้า 163–639 (ของเรา 166–640) ⇒ mt 30→27 pb 1→3 */}{/* 19 ธ.ค. คำเตือนลอยลงช่องใต้หัวจอ ⇒ การ์ดเว้นบน 30 (เดิม 16 +14) ให้อยู่ y163 เท่า ZORT */}{/* 19 ธ.ค. ภาพ ZORT: หัวขึ้น 4 แถวที่เดิม */}{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดข้อมูล 163–640 */}{/* ภาพ 29 พ.ย.: ป้ายเริ่ม 50 จากขอบการ์ด · คอลัมน์ขวาเริ่ม ~634 */}
        <div>
          <div className="pb-[2px]"><หัวมีไอคอน วงฟอร์ม รูป="📄">ข้อมูล</หัวมีไอคอน></div>
          <แถวZ ป้ายกว้าง={173} ห่างล่าง={24} ช่องกว้าง={315} label="ประเภท"><span className="block pt-0 text-[16px] leading-[22px] text-[#3e3e3e]">ขายสินค้าออก</span></แถวZ>
          {เลขถัดไป ? (
            <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="รายการ" required>{/* ส้ม bda98895: เลขที่ถัดไปเป็นค่าในช่องแบบ ZORT (ไม่ใช่ข้อความจาง) · ยังกรอก/ส่งไม่ได้ เหตุอยู่ใน title */}
              <input disabled readOnly value={เลขถัดไป.เลข} aria-label="รายการ (เลขที่ถัดไปที่คาด · ยังส่งไม่ได้)" title={`เลขที่ถัดไปที่คาด: ${เลขถัดไป.จาก ? `ต่อจาก ${เลขถัดไป.จาก} ซึ่งเป็นเลขล่าสุดของเดือนนี้ในระบบเรา` : 'ระบบเรายังไม่มีใบของเดือนนี้ ⇒ ใบแรกของเดือน (ทุกเดือนเริ่ม 001)'} · ZORT ออกเลขจริงเองตอนบันทึก (ถ้ามีใบใหม่เข้ามาก่อน เลขจะเลื่อน) · ระบบยังส่งเลขที่เอกสารเองไม่ได้`} className="border border-[#adb5bd] rounded-[4px] bg-white cursor-not-allowed w-full h-[40px] px-3 text-[14px] text-[#3e3e3e]" />
            </แถวZ>
          ) : <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="รายการ" required จาง={เลขจาง} />}{/* ใบสั่ง 1219-1940 จากคุณหนึ่ง: ค่าตั้งต้นแบบ ZORT เป็นข้อความจาง · SO-ปีเดือน + xxx ไม่เดาเลขลำดับจริง */}
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={21} ช่องกว้าง={315} label="วันที่" required ชนิด="วันที่" วันนี้ />
          {เหมือนZORT ? <ช่องเปิดZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="อ้างอิง" /> : <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="อ้างอิง"><input className={`${ปิด} !h-[40px]`} value={ref} readOnly title={`ระบบออกให้ ใช้กันการส่งซ้ำ: ${ref}`} /></แถวZ>}{/* 31 ธ.ค. c14: โหมด ZORT เปิดให้กรอกแบบ ZORT (ท่อยังไม่รับ ⇒ เตือนก่อนส่ง) · เลขกันซ้ำ ref ยังส่งแยกเหมือนเดิม */}{/* ช่องปิด = ค่าตั้งต้น ZORT (ว่าง) ตามคำตัดสิน 1219-1940 · เลขกันซ้ำยังส่งเหมือนเดิม และขึ้นในกล่องยืนยันก่อนส่ง/ในคำอธิบายช่อง · ท้ายสุ่มทำให้ผลวัดแกว่ง 1.985↔2.004 */}
          <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={26} ช่องกว้าง={315} label="ช่องทางการขาย"><span className="relative block">{/* ภาพ ZORT 9 ธ.ค.: ช่องนี้เป็นกล่องเลือก "กรุณาเลือก" + ลูกศร · ของเราพิมพ์ชื่อช่องทางได้ (ไม่มีรายการช่องทางจากท่อ) */}<input className={`${inp} !h-[34px] pr-7`} value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="กรุณาเลือก" title="พิมพ์ชื่อช่องทางการขาย เช่น หน้าร้าน" /><svg aria-hidden className="pointer-events-none absolute right-[10px] top-1/2 -translate-y-1/2 text-[#adb5bd]" width="9" height="6" viewBox="0 0 9 6" fill="currentColor"><path d="M0 0h9L4.5 6z" /></svg></span></แถวZ>
          <ช่องเปิดZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={19} ช่องกว้าง={315} label="ประเภทภาษี" ชนิด={{ select: ['ไม่มีภาษี', 'แยกภาษีมูลค่าเพิ่ม 7%', 'รวมภาษีมูลค่าเพิ่ม 7%'], ค่าตั้งต้น: 'รวมภาษีมูลค่าเพิ่ม 7%' }} />
          {/* ZORT มีแถว ตัวแทนจำหน่าย: 'ไม่มี' + ลิงก์ เลือกตัวแทน — ท่อยังไม่รับ ⇒ ลิงก์ปิด (เหตุใน title) */}
          <แถวZ ป้ายกว้าง={173} ป้ายลง={1} ห่างล่าง={21} label="ตัวแทนจำหน่าย"><span className="block pt-0 text-[16px] leading-[22px] text-[#3e3e3e]">ไม่มี <span aria-disabled="true" className="text-[#4165ed] opacity-60 cursor-not-allowed" title="ระบบยังส่งตัวแทนจำหน่ายเข้า ZORT ไม่ได้ — เลือกที่ ZORT">เลือกตัวแทน</span></span></แถวZ>
        </div>
        <div>
          <div className="pb-[2px]"><หัวมีไอคอน วงฟอร์ม รูป="👤">ลูกค้า</หัวมีไอคอน></div>{/* 19 ธ.ค. ภาพ ZORT: แถวลูกค้าต่ำกว่าเรา 7 */}
          <ช่องเปิดZ ป้ายกว้าง={173} ป้ายลง={9} ห่างล่าง={19} ช่องกว้าง={315} label="ประเภทผู้เสียภาษี" ชนิด={{ วิทยุ: ['ไม่ระบุ', 'บุคคลธรรมดา', 'นิติบุคคล'] }} />
          <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={21} ช่องกว้าง={315} label="ชื่อลูกค้า">{/* ภาพ ZORT: ป้ายไม่มีดอกจัน (ยังบังคับตอนกดเหมือนเดิม) · ZORT: ช่องค้น 228 + ปุ่มค้นผู้ติดต่อ/เพิ่มผู้ติดต่อ 41×41 — ของเราพิมพ์ชื่อตรง ๆ ⇒ สองปุ่มปิด (เหตุใน title) */}
            <span className="flex items-start">{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z20: ปุ่มเป็นกล่องแยกเทา ⇒ แบบ ZORT ช่อง 183 แล้วกล่องปุ่มติดกัน 66/67 สูง 32 ลง 4 ไอคอนชิดล่าง (สูตรเดียวกับแถว 26) · ปุ่มสีปกติ กดแล้วบอกเหตุ ไม่ยิงอะไร */}<input className={`${inp} !w-[183px]`} value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="พิมพ์ ชื่อ,รหัส" />
              {['ค้นจากรายชื่อผู้ติดต่อ', 'เพิ่มผู้ติดต่อใหม่'].map((t, i) => <button key={t} type="button" onClick={() => alert(`${t} — ยังไม่มีในจอนี้ พิมพ์ชื่อลูกค้าในช่องได้เลย`)} title={`${t} — ยังไม่มีในจอนี้ พิมพ์ชื่อลูกค้าในช่องได้เลย`} aria-label={t}
                className={`${i ? 'w-[67px] -ml-px' : 'w-[66px]'} h-[32px] mt-[4px] shrink-0 inline-flex justify-center pt-[17px] border border-[#cccccc] bg-white overflow-visible`}>{i ? <ไอคอนเอกสารบวก /> : <ไอคอนสมุดติดต่อ />}</button>)}</span></แถวZ>
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="รหัสลูกค้า" />
          <แถวZ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="เบอร์โทรศัพท์ลูกค้า"><input className={inp} value={phone} onChange={(e) => setPhone(e.target.value)} /></แถวZ>
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ป้ายลง={8} ห่างล่าง={20} ช่องกว้าง={315} label="อีเมลลูกค้า" />
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="ที่อยู่ลูกค้า" ชนิด="ข้อความยาว" />
        </div>
      </div>

      {เหมือนZORT ? (
      /* 📐 การ์ดสินค้าแบบ ZORT (5 ธ.ค. วัด DOM /Sell/Add 1440): ตาราง 1140 คอลัมน์ 24·79·180·257·112·133·144·166·45 หัว 36
            ใต้ตาราง: ซ้าย ป้าย 146 + ช่อง 409 (ช่องทางจัดส่ง 34 · หมายเหตุ 130) · ขวา ป้ายชิดขวา + ช่อง 251 + ภาษี + ยอดก่อนภาษี/ภาษี + แถบเทามูลค่ารวมสุทธิ
            ช่องที่ท่อยังไม่รับ (เลือกสินค้า · ส่วนลดต่อหน่วย · ช่องทางจัดส่ง · ภาษีมูลค่าเพิ่ม) = ปิด เหตุใน title · ยอดก่อนภาษี/ภาษี จอไม่รู้กติกาภาษีของใบ ⇒ '—' ไม่ใช่ 0 */
      <div className={`${การ์ด} !px-[20px] !pb-[33px] xl:!pb-[19px] xl:!mt-[30px]`}>{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดสินค้า 670–1212 */}{/* 30 ธ.ค. z20: การ์ดสินค้า 669–1250 (ของเรา 670–1250) ⇒ pb 18→19 */}
        <div className="flex items-center justify-between mb-[1px]"><หัวมีไอคอน วงฟอร์ม รูป="📦">สินค้า</หัวมีไอคอน>{/* ภาพ ZORT 8 ธ.ค. 05:13: หัวตาราง y745 ของเรา y738 */}
          <button type="button" disabled title="เลือกสินค้าจากรายการ — ยังไม่มีในจอนี้ พิมพ์รหัส/ชื่อในตารางได้เลย"
            className="h-[39px] px-3 mb-[11px] -mt-[8px] border border-[#ced4da] rounded-[4px] bg-white text-[14px] text-[#3e3e3e] cursor-not-allowed">เลือกสินค้า</button></div>{/* 19 ธ.ค. ภาพ ZORT sa: ปุ่มสูง 39 (690–729) */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] table-fixed text-[14px] text-[#3e3e3e]">
            {/* 19 ธ.ค. ส้ม-ZORT/OpenBot ขอบช่องภาพ ZORT sa: รหัส 355-522 · ชื่อ 531-770 · จำนวน 779-900 · ราคา 909-1028 · ส่วนลด 1037-1167 ⇒ คอลัมน์ +2 +0 +1 +1 +1 หักจากช่องรวม (แบบ /Buy/Add) */}<colgroup>{[24, 77, 176, 248, 130, 128, 139, 159, 44].map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
            <thead className="bg-[#e8ecef] text-[15px] [&_th:not(:first-child)]:!font-medium">
              <tr className="h-[36px] text-left font-normal">
                <th className="pl-[11px] pr-0 text-[12px] font-normal text-[#868e96]">#</th><th /><th className="px-1 font-semibold">รหัส</th><th className="px-1 font-semibold">ชื่อสินค้า<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th>
                <th className="px-1 font-semibold text-right">จำนวน<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th><th className="px-1 font-semibold text-right">มูลค่าต่อหน่วย<span className="text-[#f87171] text-[13px] ml-[4px]" title="ZORT ติดดอกจันที่หัวคอลัมน์นี้">*</span></th>
                <th className="px-1 font-semibold text-right">ส่วนลดต่อหน่วย</th><th className="px-1 text-right font-semibold">รวม</th><th />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const q = Number(l.qty), pr = Number(l.price)
                const lineTotal = Number.isFinite(q) && Number.isFinite(pr) && l.qty.trim() !== '' && l.price.trim() !== '' ? q * pr : null
                return (
                  <tr key={i} className="h-[58px] align-top [&>td]:pt-[8px] [&>td]:pb-[10px] [&_input]:relative [&_input]:-top-px">{/* 29 ธ.ค. z20: ช่องชิดบน · ใต้ช่องจำนวนมีปุ่ม ▲▼ เลื่อนบรรทัด (แบบ /Buy/Add c927d0f1) · เลขลำดับกลางแถว */}{/* 19 ธ.ค. ภาพ ZORT sa: ช่องในแถวเริ่ม y789 (ของเรา 790) */}
                    <td className="pl-[14px] pr-0 text-left text-[12px] text-[#868e96] !align-middle">{i + 1}</td>
                    <td className="pl-[16px] pr-0 !pt-[7px]"><button type="button" disabled title="เลือกสินค้าจากรายการ — ยังไม่มีในจอนี้" className="h-[30px] w-[43px] px-0 border border-[#adb5bd] rounded-[4px] bg-white text-[12px] cursor-not-allowed">เลือก</button></td>
                    <td className="px-1"><input className={`${inp} !h-[40px]`} value={l.sku} onChange={(e) => setLine(i, 'sku', e.target.value)} aria-label="รหัสสินค้า" /></td>
                    <td className="px-1"><input className={`${inp} !h-[40px]`} value={l.name} onChange={(e) => setLine(i, 'name', e.target.value)} aria-label="ชื่อสินค้า" /></td>
                    <td className="px-1"><input className={`${inp} !h-[40px] text-right`} value={l.qty} onChange={(e) => setLine(i, 'qty', e.target.value)} inputMode="decimal" placeholder="0.00" aria-label="จำนวน" />
                      <div className="flex gap-[5px] mt-[2px]">{([[-1, "เลื่อนบรรทัดขึ้น"], [1, "เลื่อนบรรทัดลง"]] as const).map(([d, t]) => (
                        <button key={d} type="button" aria-label={t} title={t} onClick={() => setLines((v) => { const j = i + d; if (j < 0 || j >= v.length) return v; const n = [...v]; [n[i], n[j]] = [n[j], n[i]]; return n })}
                          className="flex items-center justify-center w-[34px] h-[36px] border border-[#ced4da] rounded-[4px] bg-white">
                          <span aria-hidden className={`w-0 h-0 border-x-[4px] border-x-transparent ${d < 0 ? "border-b-[5px] border-b-[#343a40]" : "border-t-[5px] border-t-[#343a40]"}`} /></button>))}</div></td>
                    <td className="px-1"><input className={`${inp} !h-[40px] text-right`} value={l.price} onChange={(e) => setLine(i, 'price', e.target.value)} inputMode="decimal" placeholder="0.00" aria-label="มูลค่าต่อหน่วย" /></td>
                    <td className="px-1"><input disabled title="ส่วนลดต่อหน่วย — ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้" aria-label="ส่วนลดต่อหน่วย (ยังส่งไม่ได้)" placeholder="จำนวนเงิน หรือ %" className="w-full h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 cursor-not-allowed" /></td>
                    <td className="px-1 !pt-[18px] text-right tabular-nums">{lineTotal === null ? (!l.qty.trim() && !l.price.trim() ? '0.00' : '—') : fmtMoney(lineTotal)}</td>{/* 19 ธ.ค. แบบ ZORT: แถวว่าง = 0.00 · กรอกไม่ครบ = — */}
                    <td className="pl-[9px] pr-0 !pt-[16px] text-left">
                      <button type="button" onClick={() => setLines((cur) => cur.length <= 1 ? [{ ...BLANK }] : cur.filter((_, j) => j !== i))}
                        className="leading-none align-top relative top-[6px] left-[1px]" aria-label="ลบบรรทัด" title={lines.length <= 1 ? 'ล้างบรรทัดนี้ (ต้องมีอย่างน้อย 1 บรรทัด)' : 'ลบบรรทัด'}><กากบาทลบ /></button>{/* 1 ม.ค. c14 ส้ม e532ed32: ZORT ✕ ฟ้าเข้ม #337ab7 ไม่จาง แม้มีบรรทัดเดียว ⇒ บรรทัดเดียวกด = ล้างบรรทัด (สูตรเดียวกับใบเสนอราคา) */}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setLines((v) => [...v, { ...BLANK }])} className="mt-[14px] ml-1 text-[15px] text-[#868e96]">＋ เพิ่มสินค้า</button>

        <div className="grid xl:grid-cols-[570px_1fr] gap-x-6 mt-[27px] border-t border-[#e9ecef] pt-[20px] text-[16px] text-[#3e3e3e]">{/* ภาพ ZORT 9 ธ.ค. 08:27: เส้นคั่น · ป้าย 16px ตัวหนา ไม่เยื้องซ้าย (สูตรเดียวกับสร้างใบเสนอราคา) */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-[129px_minmax(0,403px)] gap-x-[15px] items-start mb-[26px]">
              <span className="pt-1 font-semibold">ช่องทางจัดส่ง</span>
              <span aria-disabled="true" className="flex items-center justify-between h-[34px] mt-[5px] px-3 border border-[#ced4da] rounded-[4px] bg-white cursor-not-allowed" title="ช่องทางจัดส่ง — ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ (ZORT ตั้งต้น 'ไม่ระบุ')">ไม่ระบุ<span aria-hidden className="w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-[#343a40]" /></span>
            </div>
            <label className="grid grid-cols-1 sm:grid-cols-[129px_minmax(0,403px)] gap-x-[15px] items-start">
              <span className="pt-0 relative -top-[6px] font-semibold">หมายเหตุ</span>
              <textarea className={`${inp} !h-[130px] resize-y`} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
          <div className="xl:pl-[49px] xl:pr-[13px]">
            <label className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] items-start mt-[6px] mb-[20px]">
              <span className="sm:text-right font-semibold leading-[22px]">ส่วนลด</span>
              <input className={`${inp} !h-[40px] text-right`} value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="จำนวนเงิน หรือ %" title="ใส่เป็นบาท (เช่น 50) หรือ % ของยอดสินค้า (เช่น 10%) — % แปลงเป็นบาทก่อนส่ง" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] items-start">
              <span className="sm:text-right pt-0.5 relative -top-[3px]"><b>ค่าส่ง</b> <span className="text-[14px] text-[#868e96]">(ที่เรียกเก็บจากลูกค้า)</span>
                <label className="flex items-center justify-end gap-1 mt-1 text-[14px] cursor-pointer" title="ภาษีมูลค่าเพิ่มของค่าส่ง — ติ๊กได้แบบ ZORT แต่ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ (กดบันทึกจะเตือน)"><input type="checkbox" data-ยังไม่ส่ง="ภาษีมูลค่าเพิ่มของค่าส่ง" className="w-[13px] h-[13px]" />ภาษีมูลค่าเพิ่ม</label>{/* 1 ม.ค. c14 ส้ม e532ed32: ZORT checkbox ปกติ (ขอบ #767676) เราเดิม disabled จาง */}</span>
              <input className={`${inp} !h-[40px] text-right`} value={shipping} onChange={(e) => setShipping(e.target.value)} inputMode="decimal" placeholder="0.00" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_246px] gap-x-[30px] mt-[18px] leading-[34px]" title="ประเภทภาษีของใบยังส่งเข้า ZORT ไม่ได้ ⇒ จอไม่รู้ยอดก่อนภาษี/ภาษี — ดูเลขจริงที่ ZORT หลังบันทึก">
              {/* ใบเปล่าจริง (ไม่มีบรรทัด ไม่มีส่วนลด/ค่าส่ง) = ศูนย์แน่นอนทุกประเภทภาษี ⇒ 0.00 แบบ ZORT · นอกนั้นประเภทภาษีส่งไม่ได้ ⇒ — */}
              <span className="sm:text-right">มูลค่ารวมก่อนภาษี</span><span className="text-right pr-0">{ใบเปล่า ? '0.00' : '—'}</span>
              <span className="sm:text-right">ภาษีมูลค่าเพิ่ม (7%)</span><span className="text-right pr-0">{ใบเปล่า ? '0.00' : '—'}</span>
            </div>
            <div className="flex justify-between items-center bg-[#e8ecef] h-[52px] px-4 mt-[12px] mb-[3px] sm:-ml-[61px] sm:-mr-[16px] text-[16px] font-medium" title="ยอดที่จอคิดเอง = ยอดสินค้า − ส่วนลด + ค่าส่ง · ใบจริงเชื่อเลขของ ZORT">
              <span className="ml-auto mr-[40px] sm:mr-[160px] font-semibold text-[18px]">มูลค่ารวมสุทธิ</span>
              {/* ตรวจ 18:37: มีบรรทัดไม่ครบ (ไม่อยู่ใน ready) ⇒ '—' ไม่ใช่ยอดที่ขาดบางบรรทัด (คำเตือนจำนวนบรรทัดอยู่ใต้ฟอร์ม) */}
              <span className="tabular-nums text-[21px] font-semibold w-[120px] text-right" title={incomplete > 0 ? `มี ${incomplete} บรรทัดกรอกไม่ครบ — ยังคิดยอดรวมไม่ได้` : undefined}>{ใบเปล่า ? '0.00' : ready.length && incomplete === 0 ? fmtMoney(ourNet) : '—'}</span>
            </div>
          </div>
        </div>
      </div>
      ) : (
      <div className={การ์ด}>
        <หัวมีไอคอน วงฟอร์ม รูป="📦">สินค้า</หัวมีไอคอน>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="bg-[#e8ecef]">
              <tr><th className={TH}>#</th><th className={TH}>รหัส</th><th className={TH}>ชื่อสินค้า *</th>
                <th className={THR}>จำนวน *</th><th className={THR}>มูลค่าต่อหน่วย *</th><th className={THR}>ส่วนลดต่อหน่วย</th><th className={THR}>รวม</th><th className={TH} /></tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const q = Number(l.qty), p = Number(l.price)
                const lineTotal = Number.isFinite(q) && Number.isFinite(p) && l.qty.trim() !== '' && l.price.trim() !== '' ? q * p : null
                return (
                  <tr key={i}>
                    <td className={TD}>{i + 1}</td>
                    <td className={TD}><input className={inp} value={l.sku} onChange={(e) => setLine(i, 'sku', e.target.value)} aria-label="รหัสสินค้า" /></td>
                    <td className={TD}><input className={inp} value={l.name} onChange={(e) => setLine(i, 'name', e.target.value)} aria-label="ชื่อสินค้า" /></td>
                    <td className={TDR}><input className={`${inp} text-right`} value={l.qty} onChange={(e) => setLine(i, 'qty', e.target.value)} inputMode="decimal" aria-label="จำนวน" /></td>
                    <td className={TDR}><input className={`${inp} text-right`} value={l.price} onChange={(e) => setLine(i, 'price', e.target.value)} inputMode="decimal" aria-label="มูลค่าต่อหน่วย" /></td>
                    <td className={TDR}><input className={`${ปิด} text-right`} disabled placeholder="ยังส่งไม่ได้" aria-label="ส่วนลดต่อหน่วย (ยังส่งไม่ได้)" /></td>
                    <td className={`${TDR} tabular-nums`}>{lineTotal === null ? <span className="text-gray-300">—</span> : fmtMoney(lineTotal)}</td>
                    <td className={TD}>
                      {lines.length > 1 && (
                        <button type="button" onClick={() => setLines((cur) => cur.filter((_, j) => j !== i))}
                          className="text-[14px] text-blue-600" aria-label="ลบบรรทัด">✕</button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setLines((v) => [...v, { ...BLANK }])} className="mt-3 text-[13px] text-gray-500">＋ เพิ่มสินค้า</button>

        <div className="grid lg:grid-cols-2 gap-x-10 border-t border-gray-200 mt-4 pt-4">
          <div>
            <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="ช่องทางจัดส่ง" />
            <แถวZ label="หมายเหตุ"><textarea className={`${inp} min-h-[90px]`} value={note} onChange={(e) => setNote(e.target.value)} /></แถวZ>
          </div>
          <div>
            <แถวZ label="ส่วนลด"><input className={`${inp} text-right`} value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="จำนวนเงิน หรือ %" title="ใส่เป็นบาท (เช่น 50) หรือ % ของยอดสินค้า (เช่น 10%) — % แปลงเป็นบาทก่อนส่ง" /></แถวZ>
            <แถวZ label="ค่าส่ง"><input className={`${inp} text-right`} value={shipping} onChange={(e) => setShipping(e.target.value)} inputMode="decimal" placeholder="ที่เรียกเก็บจากลูกค้า" /></แถวZ>
            <div className="flex justify-between bg-[#e8ecef] px-4 py-3 text-[14px] font-medium" title="ยอดที่จอคิดเอง = ยอดสินค้า − ส่วนลด + ค่าส่ง · ใบจริงเชื่อเลขของ ZORT">
              <span>มูลค่ารวมสุทธิ</span>
              <span className="tabular-nums text-[17px]">{ready.length ? fmtMoney(ourNet) : '—'}</span>
            </div>
          </div>
        </div>
      </div>

      )}

      <div className={`${การ์ด} grid lg:grid-cols-2 xl:grid-cols-[553px_1fr] gap-x-6 xl:!pl-[50px] xl:!pt-[17px] xl:!pb-[24px] xl:!mt-[30px]`}>{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดจัดส่ง 1242–1734 */}{/* 30 ธ.ค. z2812c/z20: การ์ดสูง 345 (ของเรา 341) ⇒ pb 20→24 */}{/* ภาพ 29 พ.ย.: ป้ายเริ่ม 50 จากขอบการ์ด · คอลัมน์ขวาเริ่ม ~634 */}
        <div>
          <div className="pb-[3px]"><หัวมีไอคอน วงฟอร์ม รูป="📍">ข้อมูลที่อยู่ผู้รับ</หัวมีไอคอน></div>
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={6} ช่องกว้าง={315} label="ชื่อผู้รับ" />
          {/* ZORT: ใต้ชื่อผู้รับมีลิงก์ 'คัดลอกจากข้อมูลลูกค้า' — ช่องผู้รับยังส่งไม่ได้ ⇒ ปิด */}
          <p aria-disabled="true" className="ml-[174px] mb-[24px] text-[12px] text-[#868e96] cursor-not-allowed" title="ช่องผู้รับยังส่งเข้า ZORT ไม่ได้ — คัดลอกไม่ได้">⧉ คัดลอกจากข้อมูลลูกค้า</p>
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="เบอร์โทรศัพท์ผู้รับ" />
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="อีเมลผู้รับ" />
          <แถวZ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="ที่อยู่/จัดส่ง"><textarea className={`${inp} !h-[130px]`} value={address} onChange={(e) => setAddress(e.target.value)} />
            <span aria-disabled="true" title="ตรวจสอบที่อยู่ — ยังไม่มีในจอนี้" className="mt-[5px] mb-[7px] h-[28px] w-[150px] inline-flex items-center justify-center border border-[#adb5bd] rounded-[4px] bg-white text-[12px] text-[#3e3e3e] cursor-not-allowed">ตรวจสอบที่อยู่</span></แถวZ>{/* 29 ธ.ค.: ปุ่มที่กดไม่ได้ = span แบบ /Sell/Edit (sales/edit) */}
        </div>
        <div>
          <div className="pb-[3px]"><หัวมีไอคอน วงฟอร์ม รูป="🚚">ข้อมูลการจัดส่งสินค้า</หัวมีไอคอน></div>
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={20} ช่องกว้าง={315} label="วันส่งสินค้า" ชนิด="วันที่" />
          <ยังส่งไม่ได้ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="Tracking No." />
        </div>
      </div>

      <div className={`${การ์ด} grid lg:grid-cols-2 xl:grid-cols-[523px_1fr] gap-x-6 xl:!pl-[50px] xl:!pt-[15px] xl:!pb-0 xl:!mt-[30px]`}>{/* 19 ธ.ค. การ์ดสูงกว่า ZORT 2 ⇒ pb 0 + คำอธิบาย -mb 1 */}{/* 6 ธ.ค. ขอบภาพ ZORT: การ์ดชำระ|คลัง 1764–1972 · คำอธิบายสองบรรทัดเป็นตัวกำหนดความสูง (23:2x) */}{/* ภาพ 29 พ.ย.: ป้ายเริ่ม 50 จากขอบการ์ด · คอลัมน์ขวาเริ่ม ~634 */}
        <div>
          <div className="pb-[4px]"><หัวมีไอคอน วงฟอร์ม รูป="฿">การชำระเงิน</หัวมีไอคอน></div>
          {/* 6 ธ.ค. ภาพ ZORT /Sell/Add: แถว 'การชำระเงิน' = "ไม่มี" + ปุ่ม "เพิ่มการชำระเงิน" + คำอธิบาย (กรอกในกล่อง)
              ⇒ ช่องเดิมสามช่อง (รับชำระ · วิธีชำระ · เก็บเงินปลายทาง) ย้ายเข้ากล่อง · ค่าที่ส่งเหมือนเดิมทุกตัว · แก้แล้วต้องทดลองส่งใหม่ (sig เดิม) */}
          <แถวZ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="การชำระเงิน">
            <div>
              <p className="text-[16px] text-[#3e3e3e] leading-[23px]">{paid.trim() || paymentMethod.trim() || cod
                ? [paid.trim() && `รับชำระ ${paid.trim()} บาท`, paymentMethod.trim(), cod && 'เก็บเงินปลายทาง'].filter(Boolean).join(' · ')
                : 'ไม่มี'}</p>
              <button type="button" onClick={() => setเปิดจ่าย(true)} className="mt-[11px] h-[28px] w-[150px] border border-[#adb5bd] rounded-[4px] bg-white text-[12px] text-[#3e3e3e] hover:bg-gray-50">เพิ่มการชำระเงิน</button>
              <p className="text-[14px] text-[#868e96] mt-[11px] xl:-mb-[1px] leading-[23px] max-w-[360px]">ใช้สำหรับบันทึกการชำระเงิน เพื่อแสดงสถานะการชำระเงินของรายการขาย (ยอดขาย)</p>
            </div>
          </แถวZ>
          {เปิดจ่าย && (
            <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label="เพิ่มการชำระเงิน"
              onMouseDown={(e) => { if (e.target === e.currentTarget) setเปิดจ่าย(false) }}>{/* ผู้ตรวจ 1144: คลิกพื้นหลังปิดได้ · Escape ฟังที่ window (useEffect) */}
              <div className="bg-white rounded-[8px] shadow-xl w-full max-w-[560px] p-5">
                <p className="text-[18px] font-medium text-[#3e3e3e] mb-3">เพิ่มการชำระเงิน</p>
          <แถวZ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="รับชำระแล้ว (บาท)"><input className={inp} value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" /></แถวZ>
          <แถวZ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="วิธีชำระเงิน">
            <select className={inp} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="">— ยังไม่ระบุ —</option>
              {PAY.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </แถวZ>
          <แถวZ ป้ายกว้าง={173} ห่างล่าง={19} ช่องกว้าง={315} label="เก็บเงินปลายทาง"><input type="checkbox" checked={cod} onChange={(e) => setCod(e.target.checked)} className="w-4 h-4 mt-2.5" /></แถวZ>
                <p className="text-[12px] text-[#868e96] mt-1">แก้ค่าแล้วต้องกดบันทึกใหม่ (ระบบทดลองส่งก่อนทุกครั้ง)</p>
                <div className="flex justify-end mt-3"><button type="button" autoFocus onClick={() => setเปิดจ่าย(false)} className="text-[14px] px-5 h-[38px] rounded-full bg-[#4165ed] text-white">เสร็จ</button></div>
              </div>
            </div>
          )}
        </div>
        <div>
          <div className="pb-[4px]"><หัวมีไอคอน วงฟอร์ม รูป="▦">คลังสินค้า/สาขา</หัวมีไอคอน></div>
          {/* 📐 ZORT: การโอนสินค้า = วิทยุ 'รอโอนสินค้า' → กล่องเลือกคลัง → วิทยุ 'โอนทันทีออกจากคลังสินค้า' (ค่าที่ส่งเหมือนเดิม Pending/Success) */}
          <div className="grid sm:grid-cols-[181px_1fr] gap-x-3 text-[14px] text-[#3e3e3e]" title={`ค่าที่ส่งให้ ZORT: ${status}`}>{/* ภาพ ZORT 19 ธ.ค.: การ์ดคลังเริ่ม x827 วิทยุ x1020 */}
            <span className="text-[16px] leading-[21px] pt-0.5">การโอนสินค้า</span>{/* 30 ธ.ค. z20: ป้าย/วิทยุฝั่งคลัง ZORT 16px (หมึกกว้าง ×1.14 ของ 14px) */}
            <div>
              <label className="flex items-center gap-3 font-semibold text-[16px] leading-[21px]"><input type="radio" name="โอน" checked={status === 'Pending'} onChange={() => setStatus('Pending')} className="w-[13px] h-[13px]" />{zortWord(SALE_CREATE_TRANSFER_CHOICE, 'Pending').text}</label>
              <span className="relative block w-[200px] mt-[7px] mb-[29px] ml-[25px]"><input className={`${inp} !w-[200px] !h-[34px] !pl-[7px] pr-7 placeholder:text-[#3e3e3e]`} value={warehouse} onChange={(e) => setWarehouse(e.target.value)} placeholder="ไม่ระบุ" title="พิมพ์รหัสคลัง เช่น KLD (ไม่ระบุ = ว่าง แบบ ZORT)" aria-label="คลัง" /><span aria-hidden className="pointer-events-none absolute right-[10px] top-1/2 -translate-y-1/2 w-0 h-0 border-x-[4px] border-x-transparent border-t-[5px] border-t-[#343a40]" /></span>
              <label className="flex items-center gap-3 font-semibold text-[16px] leading-[21px]"><input type="radio" name="โอน" checked={status === 'Success'} onChange={() => setStatus('Success')} className="w-[13px] h-[13px]" />{zortWord(SALE_CREATE_TRANSFER_CHOICE, 'Success').text}</label>
            </div>
          </div>
        </div>
      </div>
      </>
      ) : (
      <>
      <div className="grid md:grid-cols-3 gap-3 mt-4">
        <label className="block"><span className={FORM_LABEL}>ชื่อลูกค้า *</span>
          <input className={inp} value={customer} onChange={(e) => setCustomer(e.target.value)} /></label>
        <label className="block"><span className={FORM_LABEL}>เบอร์โทร</span>
          <input className={inp} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
        <label className="block"><span className={FORM_LABEL}>ช่องทางขาย</span>
          <input className={inp} value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="เช่น หน้าร้าน" /></label>
        <label className="block md:col-span-2"><span className={FORM_LABEL}>ที่อยู่จัดส่ง</span>
          <input className={inp} value={address} onChange={(e) => setAddress(e.target.value)} /></label>
        <label className="block"><span className={FORM_LABEL}>คลัง</span>
          <input className={inp} value={warehouse} onChange={(e) => setWarehouse(e.target.value)} placeholder="เช่น KLD" /></label>
        {/* 🔤 **คำอังกฤษบนจอที่คนขายต้องอ่าน** — เดิมช่องนี้ขึ้น "Pending — ยังไม่จบ" / "Success — จบแล้ว"
            ⇒ โรคเดียวกับที่ท่านประธานทักเรื่องคอลัมน์ชำระเงิน · คำใหม่ลอกจากจอ ZORT `/Sell/Add` จอเดียวกัน
            (ที่นั่นเป็นปุ่มวิทยุคู่ `warehousetype0/1` ใต้หัวข้อ "คลังสินค้า/สาขา") ⇒ ป้ายช่องจึงเปลี่ยนตามเรื่องที่มันทำ
            ค่าดิบที่ส่งให้ท่ออยู่ใน title ของช่อง — ห้ามลบ คนตรวจต้องรู้ว่าจอนี้ส่งอะไรออกไป */}
        <label className="block"><span className={FORM_LABEL}>การโอนสินค้า</span>
          <select
            className={inp}
            value={status}
            title={`ค่าที่ส่งให้ ZORT: ${status} · ZORT เองโชว์ช่องนี้เป็นปุ่มวิทยุใต้หัวข้อ "คลังสินค้า/สาขา"`}
            onChange={(e) => setStatus(e.target.value as 'Pending' | 'Success')}>
            <option value="Pending">{zortWord(SALE_CREATE_TRANSFER_CHOICE, 'Pending').text}</option>
            <option value="Success">{zortWord(SALE_CREATE_TRANSFER_CHOICE, 'Success').text}</option>
          </select></label>
        <label className="block"><span className={FORM_LABEL}>ส่วนลด (บาท)</span>
          <input className={inp} value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" /></label>
        <label className="block"><span className={FORM_LABEL}>ค่าส่ง (บาท)</span>
          <input className={inp} value={shipping} onChange={(e) => setShipping(e.target.value)} inputMode="decimal" /></label>
        <label className="block"><span className={FORM_LABEL}>รับชำระแล้ว (บาท)</span>
          <input className={inp} value={paid} onChange={(e) => setPaid(e.target.value)} inputMode="decimal" /></label>
        <label className="block"><span className={FORM_LABEL}>วิธีชำระเงิน</span>
          <select className={inp} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="">— ยังไม่ระบุ —</option>
            {PAY.map((p) => <option key={p} value={p}>{p}</option>)}
          </select></label>
        <label className="flex items-center gap-2 self-end pb-2">
          <input type="checkbox" checked={cod} onChange={(e) => setCod(e.target.checked)} className="w-4 h-4" />
          <span className="text-[12.5px] text-gray-700">เก็บเงินปลายทาง</span>
        </label>
        <label className="block md:col-span-3"><span className={FORM_LABEL}>หมายเหตุ</span>
          <input className={inp} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>

      {/* ⚠️ ท่อบังคับครบทั้งสี่ช่อง ⇒ หัวตารางต้องบอกว่าบังคับ ไม่ใช่ให้คนรู้เอาเองตอนโดนปฏิเสธ */}
      <p className="text-[12.5px] text-gray-500 mt-4 mb-1">รายการสินค้า — <b>ต้องกรอกครบทั้งสี่ช่องทุกบรรทัด</b> (ท่อบังคับ)</p>
      <TableWrap>
        <table className="w-full min-w-[620px]">
          <thead className="bg-gray-50 border-y border-gray-200">
            <tr><th className={TH}>รหัส *</th><th className={TH}>ชื่อสินค้า *</th>
              <th className={THR}>จำนวน *</th><th className={THR}>ราคา/หน่วย *</th><th className={THR}>รวม</th><th className={TH} /></tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const q = Number(l.qty), p = Number(l.price)
              const lineTotal = Number.isFinite(q) && Number.isFinite(p) && l.qty.trim() !== '' && l.price.trim() !== '' ? q * p : null
              return (
                <tr key={i} className="border-b border-[#e8ecf8] last:border-0">
                  <td className={TD}><input className={inp} value={l.sku} onChange={(e) => setLine(i, 'sku', e.target.value)} /></td>
                  <td className={TD}><input className={inp} value={l.name} onChange={(e) => setLine(i, 'name', e.target.value)} /></td>
                  <td className={TDR}><input className={`${inp} text-right`} value={l.qty} onChange={(e) => setLine(i, 'qty', e.target.value)} inputMode="decimal" /></td>
                  <td className={TDR}><input className={`${inp} text-right`} value={l.price} onChange={(e) => setLine(i, 'price', e.target.value)} inputMode="decimal" /></td>
                  <td className={`${TDR} tabular-nums`}>{lineTotal === null ? <span className="text-gray-300">—</span> : fmtMoney(lineTotal)}</td>
                  <td className={TD}>
                    {lines.length > 1 && (
                      <button onClick={() => setLines((cur) => cur.filter((_, j) => j !== i))}
                        className="text-[12.5px] text-red-500 hover:underline">ลบ</button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </TableWrap>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
        <BtnGhost onClick={() => setLines((v) => [...v, { ...BLANK }])}>+ เพิ่มบรรทัด</BtnGhost>
        <span className="text-[12.5px] text-gray-600">
          {ready.length === 0
            ? <span className="text-gray-400">ยังไม่มีบรรทัดที่กรอกครบ</span>
            : <>ยอดสินค้าที่จอคิด <b>{fmtMoney(ourLinesTotal)}</b> ({ready.length} บรรทัด)
              <span className="text-gray-400"> · ยังไม่รวมส่วนลด/ค่าส่ง</span></>}
        </span>
      </div>

      {/* บรรทัดที่กรอกไม่ครบ — ท่อปฏิเสธทั้งใบ ไม่ใช่ข้ามเฉพาะบรรทัดนั้น ⇒ ต้องบอกก่อนกด */}
      </>
      )}

      {incomplete > 0 && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mt-3">
          ⚠️ มี <b>{incomplete} บรรทัด</b>ที่กรอกไม่ครบทั้งสี่ช่อง — เส้นนี้<b>บังคับครบทุกช่อง</b>
          {' '}ลบบรรทัดนั้นทิ้งหรือกรอกให้ครบก่อน
        </div>
      )}

      {/* 🔴 ยอดที่จอคิด vs ยอดที่ท่อคิด — ต่างกันคือคนละกติกา ห้ามเลือกเชื่อข้างเดียวเงียบ ๆ */}
      
      
      
      

      {/* 🔴 เทียบยอดที่ท่อคิดกับยอดที่จอคิด — ย้ายมาใช้ชิ้นส่วนร่วม 14 ก.ย. 2569
          เดิมจอนี้เขียนตรรกะเอง แล้วจอคืนของก็เขียนซ้ำอีกชุด ⇒ สองสำเนาที่จะเพี้ยนกันวันหนึ่ง
          จอนี้บังคับราคาครบทุกบรรทัด ⇒ ส่ง requiresPrice (null = ราคาไม่ถึงท่อ ต้องขึ้นแดง) */}
      <LinesTotalCheck res={res} ourTotal={ourLinesTotal} requiresPrice />

      {err && <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mt-3">{err}</div>}

      {เหมือนZORT ? (<>
        {/* CEO 1206-082600 ทาง 2 (ลอกจากหน้า 12 หลังผู้ตรวจผ่าน · CEO 1206-083800): ท้ายฟอร์มแบบ ZORT — ทดลองก่อนเสมอ แล้วยืนยันในกล่อง
            ref สร้างครั้งเดียวตอนเปิดจอ (useEffect deps ว่าง) · ล็อกหลังส่งจริงทุกผลคงเดิม */}
        <ZortSaveBar ปุ่มคัดลอกลิงก์ ห่างบน={30} backHref="/core/sales" busy={busy || !ref} dryOk={dryOk} ล็อก={locked}
          runDry={() => send(false)} sendReal={() => send(true)} err={err}
          realBlocked={!REAL_SEND_ENABLED ? <><b>ยังไม่เปิดให้ส่งจริง</b></> : undefined}
          summary={<>
            <p>ลูกค้า: <b>{customer.trim() || '—'}</b> · {ready.length.toLocaleString('th-TH')} บรรทัด · ยอดสินค้า <b>{fmtMoney(ourLinesTotal)}</b></p>
            <p className="text-gray-500 mt-1">เลขอ้างอิง (กันส่งซ้ำ): {ref}</p>
            {/* ผู้ตรวจ 0914 P2-2: กล่อง 'ZORT ตอบไม่ได้' ต้องมาก่อน WriteResult ในกล่องยืนยันด้วย (ไม่ใช่แค่บนจอหลังฉาก) */}
            {res && !res.dryRun && ดูเหมือนZORTล่ม(res) && (
              <p className="text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 mt-2">⚠️ <b>ระบบ ZORT ตอบไม่ได้ตอนนี้ — ไม่ได้แปลว่าไม่มีอะไรถูกสร้าง</b> · เปิด ZORT ดูก่อนว่ามีใบนี้แล้วหรือยัง (อ้างอิง <code>{res.ref || ref}</code>)</p>
            )}
            <div className="mt-2"><WriteResult r={res} /></div>
          </>} />
        {locked && (
          <p className="text-[12.5px] text-gray-600 mt-2">
            ส่งใบนี้ไปแล้ว — ปิดการส่งซ้ำของใบนี้ถาวร ·{' '}
            <button onClick={() => window.location.reload()} className="text-blue-600 hover:underline">เปิดใบใหม่ (โหลดหน้าใหม่ จะได้เลขอ้างอิงใหม่)</button>
          </p>
        )}
      </>) : (<>
      <div className="flex flex-wrap items-center gap-2 mt-4">
        {เหมือนZORT && <Link href="/core/sales" className="mr-auto text-[14px] text-gray-500 px-4">กลับ</Link>}
        <button onClick={() => send(false)} disabled={busy || !ref || locked}
          className="rounded-full px-5 py-2 text-[12.5px] font-semibold text-white disabled-readable" style={{ background: '#4165ed' }}>
          {busy ? 'กำลังส่ง…' : '🧪 ทดลองส่ง (ยังไม่เข้า ZORT)'}
        </button>
        {/* 🔴 ส่งจริงไปแล้ว ⇒ **ไม่มีปุ่มให้กดอีก** ไม่ใช่ปุ่มจาง ๆ ที่ยังเล็งกดได้
            ใบขายตัดสต็อกจริง ⇒ กดซ้ำ = สต็อกหายสองรอบ ยอดขายเบิ้ล */}
        {locked ? (
          <span className="rounded-full px-5 py-2 text-[12.5px] font-semibold text-emerald-900 bg-emerald-100 border border-emerald-300">
            ส่งใบนี้ไปแล้ว — ปิดการส่งซ้ำของใบนี้ถาวร
          </span>
        ) : (
          <PillSend เล็ก พร้อมส่งจริง={!!ref && dryOk && REAL_SEND_ENABLED} กำลังส่ง={busy}
            onClick={() => send(true)}>ส่งเข้า ZORT จริง</PillSend>
        )}
        {locked && (
          <button onClick={() => window.location.reload()} className="text-[12.5px] text-blue-600 hover:underline">
            เปิดใบใหม่ (โหลดหน้าใหม่ จะได้เลขอ้างอิงใหม่)
          </button>
        )}
      </div>

      {/* สามสถานะของปุ่มส่งจริง ห้ามยุบ: ส่งไปแล้ว / ยังไม่ได้ซ้อม / พร้อมส่ง */}
      {locked ? (
        <p className="text-[12.5px] text-gray-500 mt-2">ใบนี้ส่งไปแล้ว — ถ้าจะสร้างใบถัดไป ต้องเปิดใบใหม่ (เลขอ้างอิงเดิมกันซ้ำอยู่)</p>
      ) : !dryOk && (
        <p className="text-[12.5px] text-gray-500 mt-2">ต้องทดลองส่งให้ผ่านก่อน · แก้อะไรหลังซ้อม ปุ่มส่งจริงจะปิดเองอีกครั้ง</p>
      )}
      </>)}

      {/* 🔴 **ZORT ตอบไม่ได้ ≠ ข้อมูลผิด ≠ โค้ดเราพัง** — กล่องนี้ต้องมาก่อน WriteResult
          ไม่งั้นคนจะอ่านกล่องแดง "ไม่สำเร็จ ไม่มีอะไรถูกสร้าง" ซึ่ง **ยืนยันแบบนั้นไม่ได้** */}
      {locked && res && !res.dryRun && ดูเหมือนZORTล่ม(res) && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border-2 border-amber-400 rounded-md px-3.5 py-3 mt-3 leading-relaxed">
          <b>⚠️ ระบบ ZORT ตอบไม่ได้ตอนนี้ — ไม่ใช่ความผิดของข้อมูลที่กรอก และไม่ใช่โค้ดฝั่งเรา</b>
          <br />
          ข้อความจากปลายทาง: <span className="font-mono text-[12.5px]">{res.error}</span>
          <br />
          🔴 <b>ก่อนกดส่งใหม่ ให้เปิด ZORT ดูก่อนว่ามีใบนี้แล้วหรือยัง</b> — ZORT อาจบันทึกไปแล้วแต่ตอบ error กลับมา
          {' '}(อ้างอิง <code>{res.ref || ref}</code>) · ตัวกันซ้ำของระบบจดเฉพาะตอนสำเร็จ
          {' '}⇒ <b>กดซ้ำจะยิงเข้า ZORT ใหม่จริง ๆ</b>
          <br />
          📅 <b>วันนี้ 18 ก.ย. 2569 โมดูลขายของ ZORT ล่มอยู่</b> (วัดเอง 13:21 น. — จอรายการขาย/สร้างรายการขายของเขาตอบ 500)
          {' '}ถ้าเป็นเพราะเรื่องนี้ ให้รอแล้วลองใหม่ภายหลัง
        </div>
      )}

      {/* ℹ️ เคยส่งใบนี้ไปแล้ว — **ห้ามขึ้นเขียวเหมือนสร้างใหม่** และต้องบอกเลขที่ใบเดิม */}
      {locked && res && !res.dryRun && res.duplicate && (
        <div className="text-[12.5px] text-blue-900 bg-blue-50 border border-blue-300 rounded-md px-3.5 py-3 mt-3 leading-relaxed">
          <b>ℹ️ ใบนี้เคยบันทึกเข้า ZORT ไปแล้ว — รอบนี้ไม่ได้สร้างใบใหม่</b>
          {res.first?.number ? <> · ใบเดิมคือเลขที่ <b className="font-mono">{res.first.number}</b></> : null}
          {typeof res.first?.amount === 'number' ? <> ยอด ฿{res.first.amount.toLocaleString('th-TH')}</> : null}
          <br />
          ⇒ <b>สต็อกถูกตัดไปแล้วครั้งเดียวเท่านั้น</b> (ตัวกันซ้ำจับได้จากเลขอ้างอิง <code>{res.ref || ref}</code>)
          {' '}· ถ้าตั้งใจจะสร้างใบใหม่จริง ๆ ต้องเปิดใบใหม่เพื่อให้ได้เลขอ้างอิงใหม่
        </div>
      )}

      {/* ✅ ส่งสำเร็จ — ต้องบอกสามเรื่องที่ไม่มีอยู่ในกล่องผลลัพธ์กลาง */}
      {locked && res && !res.dryRun && res.ok && !res.duplicate && (
        <div className="text-[12.5px] text-emerald-950 bg-emerald-50 border border-emerald-300 rounded-md px-3.5 py-3 mt-3 leading-relaxed">
          <b>✅ ใบนี้เข้า ZORT แล้ว</b>
          {res.number ? <> · เลขที่ใบ <b className="font-mono">{res.number}</b></> : null}
          {typeof res.amount === 'number' ? <> · ยอดสุทธิที่ท่อคิด <b>฿{res.amount.toLocaleString('th-TH')}</b></> : null}
          {/* 🔴 ยอดที่จอคิด กับยอดที่ท่อคิด ต่างกันเมื่อไหร่ = คนละกติกา ⇒ เหลือง ไม่ใช่เขียว */}
          {typeof res.amount === 'number' && Math.abs(res.amount - ourNet) > 0.01 && (
            <div className="mt-1.5 text-amber-900 bg-amber-100 border border-amber-300 rounded px-2.5 py-1.5">
              ⚠️ <b>ยอดไม่ตรงกัน</b> — จอคิดได้ ฿{ourNet.toLocaleString('th-TH')} แต่ท่อส่งเข้า ZORT ฿{res.amount.toLocaleString('th-TH')}
              {' '}⇒ <b>ให้เชื่อเลขในใบของ ZORT</b> แล้วแจ้งทีมทันที (สองฝั่งคิดคนละกติกา)
            </div>
          )}
          <br />
          🔴 <b>ยกเลิกใบบนเว็บเรา ไม่ยกเลิกใน ZORT</b> — ถ้าใบนี้ผิด ต้องเข้าไปยกเลิกในระบบ ZORT เอง
          {' '}ไม่งั้นใบยังอยู่และ<b>สต็อกยังถูกตัดไปแล้ว</b>
          <br />
          📦 ใบนี้ <b>ตัดสต็อกจริงและบันทึกรายรับจริง</b> ⇒ ตรวจใน ZORT อีกครั้งว่าช่องที่ตั้งใจใส่เข้าครบไหม
          {' '}(ZORT เมินช่องที่ไม่รู้จักแบบเงียบ ๆ)
        </div>
      )}

      <div className="mt-3"><WriteResult r={res} /></div>

      {/* โหมดซ้อมส่ง willSend มาให้ — โชว์ของจริงที่จะถูกส่ง ดีกว่าให้คนเดาจากฟอร์ม */}
      {res?.dryRun && res.willSend != null && (
        <details className="mt-2 border border-gray-200 rounded">
          <summary className="text-[12.5px] text-gray-700 px-3 py-2 cursor-pointer">ดูของจริงที่จะถูกส่งเข้า ZORT</summary>
          <pre className="text-[11.5px] text-gray-700 px-3 py-2 overflow-x-auto whitespace-pre-wrap break-all">
            {JSON.stringify(res.willSend, null, 1)}
          </pre>
        </details>
      )}
    </div>
  )
}
