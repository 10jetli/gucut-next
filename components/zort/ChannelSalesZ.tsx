'use client'
/* 📐 แท็บ "ตามช่องทางการขาย" / "ตาม Marketplace" แบบ ZORT (/Dashboard/SaleschannelReport · /Dashboard/MKPReport · ภาพ REA 1 ธ.ค. ev_89b7f166 / ev_d5f104bc)
 *  ผัง ZORT: [การ์ดกราฟเส้นรายเดือน แยกเส้นต่อช่องทาง · ป้ายสีเลื่อนทีละ 4 (◀ 1/5 ▶)] [การ์ด "ยอดขาย"] → การ์ด "รายงาน" (ตัวเลือก + ช่องค้น) → ปุ่ม Export
 *  ข้อมูลกราฟ: ท่อ `list=orderfacets&bymonth=1` (01e94373 · แถว {month, channel, orders, amount} · ผลรวมรายเดือนต่อช่อง = byChannel.amount ท่อยืนยันแล้ว)
 *  🏬 แกน='warehouse' (แท็บตามคลัง/สาขา · ภาพ REA ev_a3a033a8): ท่อ `bymonth=1&warehouses=1` คีย์ byWarehouseMonthly {month, code, orders, amount}
 *     (CEO 5 ธ.ค. · gucut-web e727f246) ต้องส่งทั้งสองพารามิเตอร์ ขาดตัวใด = ไม่มีคีย์ · code "" = ใบที่ยังไม่รู้คลัง **ห้ามทิ้ง** (เป็นเส้นของตัวเอง)
 *  🔴 ท่อไม่ส่ง / applied.bymonth ไม่ตรง ⇒ เขียนเหตุในการ์ด ห้ามวาดกราฟเปล่าที่ดูเหมือนยอดศูนย์
 *  ⚠️ การ์ด "ยอดขาย" ของ ZORT ในภาพโหลดไม่ขึ้น (zguard กัน POST) ⇒ ไม่รู้ว่าข้างในเป็นอะไร ⇒ ของเราใส่ยอดรวมของช่องทางที่แสดง (ตัวเลขจริง) + บอกใน ⓘ */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import ZortCardTitle from './ZortCardTitle'
import { ChannelTag } from './index'
import { ขั้นแกน } from './ZortBarChart'

import ไอคอนZ from './ZortIcon'
import { downloadCsv, exportFilename, thaiTimeCell } from '@/lib/csv-export'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** ครึ่งขั้นเป็นเลขสวย (1·2·5 × 10^n) ⇒ ZORT วาดเส้นรอง */
function เส้นรอง(ขั้น: number): boolean {
  const ครึ่ง = ขั้น / 2
  if (!(ครึ่ง > 0)) return false
  const p = 10 ** Math.floor(Math.log10(ครึ่ง))
  return [1, 2, 5].some((k) => Math.abs(ครึ่ง - k * p) < 1e-9 * p)
}

/** 📐 กราฟรายคลัง/ช่องทางของ ZORT = **ยอดก่อน VAT** (CEO ใบ 1206-153152 ยิงจริง: ÷1.07 ตรงทั้ง 4 เดือน · ZORT นับ Pending ด้วย)
 *  ⚠️ ค่าประมาณ: ท่อยังไม่มี VAT รายใบ ⇒ ใบที่ไม่คิด VAT จะคลาดเล็กน้อย · ใช้กับเส้นกราฟเท่านั้น ห้ามใช้กับการ์ดยอดขาย (การ์ดรวม VAT พิสูจน์แล้ว) */
const ตัวหารVATกราฟ = เหมือนZORT ? 1.07 : 1
const ไม่มีรายชื่อ: readonly string[] = []
/** ลำดับช่องทางการขายของ ZORT — อ่านตรงตัวจากคำตอบ GET /Dashboard/GetJsonSalesChart?type=5 (6 ธ.ค. 2569 · CEO ใบ 1206-155551)
 *  = ลำดับรายการช่องทางในตั้งค่า ZORT (ไม่ใช่ตามยอด) · มีช่องยอด 0 ด้วย ⇒ ZORT เพิ่ม/ลบช่องทางเมื่อไหร่ต้องอ่านใหม่ */
export const ลำดับช่องทางZORT: readonly string[] = ['Facebook', 'LINE', 'Instagram', 'Agent', 'Lazada-gucut', 'Shopee-gucut', 'Facebook เลื่อยยนต์ gucut newwave', 'WooCommerce', 'Line OA @gucut1', 'POS', 'TIKTOK', 'Shopify', 'Shopify-zort', 'ขายหน้าร้าน', 'gucut', '🔮GUCUT.COM']
/** ตัดชื่อป้ายเส้น 12 ตัวอักษร นับเป็น code point (ผู้ตรวจ 1556: เดิมนับ UTF-16 ไม่ตรงกับตัววัดความกว้าง) */
const ตัดชื่อ = (t: string) => { const a = Array.from(t); return a.length > 12 ? `${a.slice(0, 12).join('')}…` : t }
/** ความกว้างป้ายเส้นโดยประมาณ (หน่วย viewBox) — ZORT วางป้ายต่อกันตามความยาวชื่อ (ภาพ BranchReport/MKPReport 6 ธ.ค.)
 *  ตัวละตินใหญ่ ~8 เล็ก/เลข ~5.8 · ตัวไทยฐาน ~6.6 · สระ/วรรณยุกต์บนล่างไม่กินที่ · บวกเส้น+วง+ช่องไฟ 49 (เทียบภาพ: โกดัง 75 · KLD 70 · Shopee-gucut 120) */
/* 7 ธ.ค. 01:5x วัดพิกเซลภาพ ZORT (SaleschannelReport): ป้ายเส้น = ช่องคงที่ 48px + ความกว้างข้อความ 12px
   (Facebook 101 · LINE 75 · Instagram 101) = วิธีเดียวกับ Chart.js ⇒ วัดข้อความด้วย canvas ฟอนต์เดียวกัน
   หน่วยในกราฟ = px ÷ 0.94 (svg ถูกย่อตามความกว้างการ์ด) · ไม่มี canvas (ฝั่งเซิร์ฟเวอร์) ⇒ ใช้ค่าประมาณเดิม */
const ย่อกราฟ = 0.94
let แคนวาส: CanvasRenderingContext2D | null | undefined
function กว้างข้อความpx(t: string): number | null {
  if (typeof document === 'undefined') return null
  if (แคนวาส === undefined) { try { แคนวาส = document.createElement('canvas').getContext('2d') } catch { แคนวาส = null } }
  if (!แคนวาส) return null
  แคนวาส.font = "12px 'Helvetica Neue', Helvetica, Arial, sans-serif"
  return แคนวาส.measureText(t).width
}
const กว้างป้าย = (t: string) => {
  const px = กว้างข้อความpx(t)
  if (px !== null) return (48 + px) / ย่อกราฟ
  return 53 + Array.from(t).reduce((a, c) => a + (/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(c) ? 0 : /[\u0E00-\u0E7F]/.test(c) ? 6.0 : /[A-Z]/.test(c) ? 7.3 : 5.3), 0)
}

export interface ChanRow { name: string; sales: number; orders: number; /** ใบรับคืน · null/ไม่ส่ง = ไม่รู้ (ขึ้นขีด ไม่ใช่ 0) */ returns?: number | null
  /** ตรวจ 10:02 P2: ขอค่าแบบ ZORT แล้วท่อตอบ null (อ่านไม่ได้) ⇒ แถวนี้ไม่รู้ยอด/จำนวนแบบ ZORT — ขีดช่องจำนวนรายการ · รายการขาย · ยอดขาย ห้ามโชว์ค่าดิบปน
   *  (ช่องรับคืนคงตามสถานะของ returns เอง — มาจากคีย์คนละตัว อ่านได้แยกกัน · ตรวจ 10:38 P3) */
  ไม่รู้แบบZORT?: boolean }
type เดือนแถว = { month: string; channel: string; orders: number; amount: number }

/* 6 ธ.ค. อ่านสีเส้นจาก DOM ZORT /Dashboard/SaleschannelReport (ดูอย่างเดียว): วนรอบ 7 สี (ตัวที่ 6–7 ซ้ำกันจริงใน ZORT) */
const สี = เหมือนZORT ? ['#97adfd', '#ff8373', '#2f8dde', '#ffda83', '#ffa3ca', '#9bd1ff', '#9bd1ff'] : ['#97aefc', '#f2938c', '#3b8df0', '#f6c344', '#13af82', '#a78bfa', '#ef7d32', '#6b7280']
const เดือนไทย = (ym: string) => `${['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][Number(ym.slice(5, 7))] ?? ym}/${Number(ym.slice(0, 4)) + 543}`
const ย่อ = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(0)}K` : String(v))

/* store ว่าง = ไม่ส่งพารามิเตอร์ (ทุกร้าน) — แท็บคลังใช้ขอบเขตเดียวกับตารางคลัง (orderfacets&warehouses=1 ไม่ส่ง store) */
/** เรียงแถวการ์ด "ยอดขาย" แบบ ZORT: ยอดขาย(บาท) ที่โชว์ มาก→น้อย · แถวที่ไม่รู้ยอดแบบ ZORT ไว้ท้าย (ไม่ทิ้ง)
 *  29 ธ.ค. ภาพ z2912 (72/73/74): Lazada 810,002.6 ก่อน Shopee 806,618 · ตอนนี้ใช้ในแท็บคลัง/ช่องทาง — แท็บ Marketplace (ตรวจ3) เรียกใช้ได้ */
export function เรียงตามยอดZORT<T extends { sales: number; ไม่รู้แบบZORT?: boolean }>(rows: T[]): T[] {
  const ค่า = (r: T) => (r.ไม่รู้แบบZORT ? -Infinity : r.sales)
  return [...rows].sort((a, b) => (ค่า(a) === ค่า(b) ? 0 : ค่า(a) < ค่า(b) ? 1 : -1))
}

export default function ChannelSalesZ({ from, to, store, chans, กรอง, หัว, ตาราง, ส่งออก, ตัวเลือก, แทนรายงาน, แกน = 'channel', ชื่อ, เส้นครบ = ไม่มีรายชื่อ, ลำดับตาย = false, ชื่อช่องค้น = 'ค้นช่องทาง' }: {
  /** รหัสเส้นที่ต้องวาดเสมอ แม้ไม่มียอด (เป็น 0 ทุกเดือน แบบ ZORT) — แท็บคลังส่งรายชื่อคลังทั้งหมด · แท็บช่องทางส่งลำดับ 16 ช่องของ ZORT */
  เส้นครบ?: readonly string[]
  /** true = เรียงเส้นตามลำดับใน เส้นครบ (ZORT ช่องทาง: ลำดับตั้งค่า ไม่ใช่ตามยอด) · false = เรียงตามยอด */
  ลำดับตาย?: boolean
  from: string; to: string; store: string
  /** แถวช่องทางที่จอแสดง (กรองแล้ว เช่นเฉพาะมาร์เก็ตเพลส) */
  chans: ChanRow[]
  /** ตัวกรองชื่อช่องทาง (แท็บ Marketplace) — ใช้กรองเส้นกราฟชุดเดียวกับตาราง */
  กรอง?: (name: string) => boolean
  หัว: string
  /** ตารางเดิมของเรา (ย้ายเข้าการ์ด "รายงาน") · รับคำค้นไปกรองเอง */
  ตาราง: (คำค้น: string) => ReactNode
  /** ชื่อช่องค้นสำหรับโปรแกรมอ่านจอ — ตารางในการ์ดเป็นสินค้า ⇒ "ค้นสินค้า" (ตรวจ3 31 ธ.ค.) · ปริยาย "ค้นช่องทาง" (แท็บ Marketplace) */
  ชื่อช่องค้น?: string
  ส่งออก?: ReactNode
  /** ตัวเลือกบนหัวการ์ด "รายงาน" (แทน select ทั้งหมด ที่ยังไม่ทำงาน) — แท็บคลังส่ง select คลังจริง */
  ตัวเลือก?: ReactNode
  /** แทนการ์ด "รายงาน" + ปุ่ม Export ทั้งชุด (แท็บ Marketplace: ZORT ไม่มีการ์ดรายงาน — มีรอบบัญชี/โอนเงิน/ค่าส่งแทน) */
  แทนรายงาน?: ReactNode
  /** แกนของเส้นกราฟ — 'warehouse' = แยกตามคลัง (byWarehouseMonthly) */
  แกน?: 'channel' | 'warehouse'
  /** ชื่อที่โชว์ของคีย์เส้น (เช่น รหัสคลัง → ชื่อคลัง) */
  ชื่อ?: (key: string) => string
}) {
  const [แถว, setแถว] = useState<เดือนแถว[] | null>(null)
  /* แท็บช่องทาง (ลำดับตาย): แถวที่ชื่อไม่อยู่ในรายชื่อช่องทางของ ZORT ไม่แสดงในตาราง (เช่น POS หน้าร้าน = ของเรา ไม่ถึง ZORT)
     ⚠️ ผู้ตรวจ 0924 P2: ซ่อนเงียบ = แถวมียอดหายโดยไม่มีใครรู้ ⇒ ต้องบอกที่แถวเลขหน้าเสมอว่าซ่อนกี่ช่อง ชื่ออะไร ยอดเท่าไร */
  const ปกติชื่อ = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim()
  const ซ่อนนอกZORT = ลำดับตาย && เส้นครบ.length
    ? chans.filter((c) => c.orders > 0 && !เส้นครบ.some((n) => ปกติชื่อ(n) === ปกติชื่อ(c.name)))
    : []
  const ชื่อแสดง = useMemo(() => (k: string) => (ชื่อ ? ชื่อ(k) : k) || 'ยังไม่รู้คลัง', [ชื่อ])
  const [เหตุ, setเหตุ] = useState('')
  const [หน้า, setหน้า] = useState(0)
  const [คำค้น, setคำค้น] = useState('')
  useEffect(() => {
    let dead = false
    setแถว(null); setเหตุ('')
    const คลัง = แกน === 'warehouse'
    fetch(`/api/web/core?${new URLSearchParams({ list: 'orderfacets', from, to, bymonth: '1', ...(store ? { store } : {}), ...(คลัง ? { warehouses: '1' } : {}) })}`)
      .then((r) => r.json())
      .then((d) => {
        if (dead) return
        if (d?.error) throw new Error(String(d.error))
        if (คลัง) {
          if (!d?.applied?.bymonth || !Array.isArray(d?.byWarehouseMonthly)) throw new Error('ท่อยังไม่ส่งยอดรายเดือนแยกคลัง (byWarehouseMonthly)')
          // code "" = ใบที่ยังไม่รู้คลัง ⇒ เก็บเป็นเส้นของตัวเอง (ห้ามทิ้ง ห้ามยัดเข้าคลังไหน)
          setแถว((d.byWarehouseMonthly as { month: string; code?: string; orders: number; amount: number }[]).map((r) => ({ month: r.month, channel: String(r.code ?? ''), orders: r.orders, amount: r.amount })))
          return
        }
        if (!d?.applied?.bymonth || !Array.isArray(d?.byChannelMonthly)) throw new Error('ท่อยังไม่ส่งยอดรายเดือนแยกช่องทาง (byChannelMonthly)')
        setแถว(d.byChannelMonthly as เดือนแถว[])
      })
      .catch((e) => { if (!dead) setเหตุ(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
  }, [from, to, store, แกน])

  const { เดือน, ชุด } = useMemo(() => {
    const rows = (แถว ?? []).filter((r) => (กรอง ? กรอง(r.channel) : true))
    const เดือน = Array.from(new Set(rows.map((r) => r.month))).sort()
    const ยอดช่อง = new Map<string, number>()
    rows.forEach((r) => ยอดช่อง.set(r.channel, (ยอดช่อง.get(r.channel) ?? 0) + (Number(r.amount) || 0) / ตัวหารVATกราฟ)) // coerce-ok: ผลรวมเส้นกราฟ — orderfacets ส่ง amount เป็นตัวเลขเสมอ (แถวที่ท่อไม่ส่งรายเดือนถูกตีกลับด้านบนแล้ว)
    /* เส้นที่ไม่มียอดในช่วงนี้ยังต้องอยู่ (ZORT วาด 0) — เติมจากรายชื่อ ไม่ใช่จากยอด */
    for (const c of เส้นครบ) if (!ยอดช่อง.has(c)) ยอดช่อง.set(c, 0)
    const ลำดับใน = (n: string) => { const i = เส้นครบ.indexOf(n); return i < 0 ? เส้นครบ.length : i }
    const ชื่อเรียง = Array.from(ยอดช่อง.entries())
      .sort((a, b) => (ลำดับตาย ? ลำดับใน(a[0]) - ลำดับใน(b[0]) : 0) || b[1] - a[1]).map(([n]) => n)
    const ชุด = ชื่อเรียง.map((n, i) => ({ n: ชื่อแสดง(n), สี: สี[i % สี.length], ค่า: เดือน.map((m) => rows.filter((r) => r.channel === n && r.month === m).reduce((a, r) => a + (Number(r.amount) || 0), 0) / ตัวหารVATกราฟ) })) // coerce-ok: เหมือนบรรทัดผลรวมข้างบน
    return { เดือน, ชุด }
  }, [แถว, กรอง, ชื่อแสดง, เส้นครบ, ลำดับตาย])

  const W = 560, H = 318, L = 50, R = 0, T = 65, B = 57.5 /* 29 ธ.ค. 21:xx ภาพ z73 ใหม่ (zmask-c1 ปิดกราฟทั้งสองฝั่ง): Marketplace กล่อง ZORT y344–643 เท่าคลัง/ช่องทาง ⇒ ใช้ค่าเดียวกัน */ /* 29 ธ.ค. ภาพ z2912 (ปิดกราฟทั้งสองฝั่ง): กล่องกราฟ ZORT 528×300 y344–643 · ของเรา 528×294 y341–634 ⇒ คลัง/ช่องทาง svg สูง +6 (เพิ่มที่ขอบล่าง พื้นที่เส้นเท่าเดิม) ลง 3 · Marketplace คงเดิม */ /* 7 ธ.ค. 01:3x: วัดพิกเซลจริง เส้นบน 404→402 · ฐาน 585.5→586 (svg ถูกย่อ ×0.94) · 6 ธ.ค. ภาพ ZORT BranchReport: พื้นที่กราฟขวาสุด x548 · 1M y132 · 0 y316 */ /* 5 ธ.ค.: ป้ายเส้นขึ้น 23 (ภาพ REA ป้าย y376 · เส้น 1M y402) — ระยะกราฟเดิม */
  const ต่อหน้า = 4
  /* ผู้ตรวจ 1621 ข้อ 5: ป้ายเส้นห้ามชนปุ่มเลื่อนหน้า ⇒ แบ่งหน้าตามความกว้างจริง (ไม่เกิน 4 ต่อหน้า และไม่เกินพื้นที่ซ้ายของปุ่ม)
     พื้นที่ = W − L − 5 − 75 (ปุ่มเลื่อนหน้ากิน ~65 + ช่องไฟ 10) · ป้ายเดียวที่ยาวเกินพื้นที่ยังได้หน้าของตัวเอง (ชื่อตัดที่ 12 ตัวแล้ว) */
  const หน้าป้าย = useMemo(() => {
    const พื้นที่ = W - L - 5 - 75 // ผู้ตรวจ 1733: ใช้ W/L จริง
    const ออก: typeof ชุด[] = []
    let ปัจจุบัน: typeof ชุด = [], กว้าง = 0
    for (const s of ชุด) {
      const w = กว้างป้าย(ตัดชื่อ(s.n))
      if (ปัจจุบัน.length && (ปัจจุบัน.length >= ต่อหน้า || กว้าง + w > พื้นที่)) { ออก.push(ปัจจุบัน); ปัจจุบัน = []; กว้าง = 0 }
      ปัจจุบัน.push(s); กว้าง += w
    }
    if (ปัจจุบัน.length) ออก.push(ปัจจุบัน)
    return ออก
  }, [ชุด])
  const หน้าทั้งหมด = Math.max(1, หน้าป้าย.length)
  /* ผู้ตรวจ 1733 ข้อ 2: ชุดเปลี่ยน (ช่วงวัน/ร้าน/แท็บ) ⇒ กลับหน้าแรกของป้าย */
  useEffect(() => { setหน้า(0) }, [หน้าป้าย])
  const max = Math.max(1, ...ชุด.flatMap((s) => s.ค่า))
  const ขั้น = ขั้นแกน(max)
  const ยอด = Math.ceil(max / ขั้น) * ขั้น
  const x = (i: number) => L + ((W - L - R) * (i + 0.5)) / Math.max(เดือน.length, 1)
  const y = (v: number) => T + (H - T - B) * (1 - v / ยอด)
  /* ผู้ตรวจ 1556 ข้อ 4: โหมด ZORT ที่ระบุร้าน (แท็บคลัง z1) ⇒ การ์ดยอดขายต้องเป็นขอบเขตเดียวกับกราฟ (ร้านนั้น · รวม VAT) ไม่ใช่ chans ที่รวมทุกร้าน */
  /* แถวตารางการ์ดยอดขาย: โหมด ZORT ส่ง store ⇒ แสดงเฉพาะกลุ่มที่มีรายการในร้านนั้น (ZORT BranchReport = z1 ร้านเดียว · CEO ใบ 1206-152701) */
  const ชื่อในร้าน = เหมือนZORT && store && แถว ? new Set(แถว.filter((r) => r.orders > 0).map((r) => ชื่อแสดง(r.channel))) : null
  /* แถวของการ์ด "ยอดขาย" — ตารางกับปุ่ม Download Excel ใช้ชุดเดียวกัน (ไฟล์ต้องตรงกับจอ) */
  const แถวการ์ดยอดขายดิบ = chans.filter((c) => c.orders > 0 && (!กรอง || กรอง(c.name)) && (!ชื่อในร้าน || ชื่อในร้าน.has(c.name)) && !ซ่อนนอกZORT.includes(c))
    /* 29 ธ.ค. ภาพ z2912/z74: ZORT เรียงแถวการ์ดยอดขายตามยอดขาย(บาท) มาก→น้อย (Lazada 810,002.6 ก่อน Shopee 806,618) — chans มาเรียงตามยอดดิบ ⇒ เรียงใหม่ด้วยค่าที่โชว์ · แถวที่ไม่รู้ยอดแบบ ZORT ไว้ท้าย · แท็บ Marketplace ใช้กติกาเดียวกัน (t3 z73 Lazada ก่อน Shopee · รวมตอน rebase บนด่าน 1400) */
  const แถวการ์ดยอดขาย = เรียงตามยอดZORT(แถวการ์ดยอดขายดิบ)
  /* ตรวจ3 21 ธ.ค.: ปุ่ม Download Excel บนการ์ดยอดขายเคยเป็นป้ายกดไม่ได้ ("ใช้ Export ด้านล่าง") — แท็บ Marketplace ไม่มี Export ด้านล่างเลย
     ⇒ ทำให้ดาวน์โหลดตารางสรุปในการ์ดนี้ได้จริง · ค่าเหมือนบนจอทุกช่อง (ไม่รู้ = ว่าง ไม่ใช่ 0) · ข้อมูลอยู่ในจอครบแล้ว ไม่ต้องดึงเพิ่ม */
  const ดาวน์โหลดการ์ดยอดขาย = () => {
    const หัวแถว = แกน === 'warehouse' ? 'คลัง/สาขา' : กรอง ? 'Marketplace' : 'ช่องทางการขาย'
    const ชื่อรายงาน = แกน === 'warehouse' ? 'ยอดขายตามคลัง/สาขา' : กรอง ? 'ยอดขายตาม Marketplace' : 'ยอดขายตามช่องทางการขาย'
    const ขอบเขต = `ช่วง ${from}–${to}${store ? ` ร้าน ${store}` : ''}`
    const ตอนนี้ = new Date()
    downloadCsv({
      filename: exportFilename(`${ชื่อรายงาน}-การ์ดยอดขาย`, ขอบเขต, ตอนนี้),
      preamble: [
        [`${ชื่อรายงาน} — การ์ดยอดขาย (ส่งออกจาก admin.gucut.com)`],
        ['เวลาที่ดึงข้อมูล', thaiTimeCell(ตอนนี้.toISOString())],
        ['ขอบเขตข้อมูล', ขอบเขต],
        ['ความครบถ้วน', `ครบตามตารางบนจอ ${แถวการ์ดยอดขาย.length.toLocaleString('th-TH')} แถว`],
        ...(ซ่อนนอกZORT.length ? [['หมายเหตุ', `ไม่รวม ${ซ่อนนอกZORT.length} ช่องทางที่ไม่มีใน ZORT (ตรงกับจอ)`]] : []),
        [''],
      ],
      header: [หัวแถว, 'จำนวนรายการ', 'จำนวนรายการขาย', 'จำนวนรายการรับคืน', 'ยอดขาย(บาท)'],
      rows: แถวการ์ดยอดขาย.map((c) => {
        const คืน = typeof c.returns === 'number' ? c.returns : null
        return [
          แกน === 'warehouse' && ชื่อ ? ชื่อ(c.name) : c.name,
          c.ไม่รู้แบบZORT || คืน === null ? null : c.orders - คืน,
          c.ไม่รู้แบบZORT ? null : c.orders,
          คืน,
          c.ไม่รู้แบบZORT ? null : c.sales,
        ]
      }),
    })
  }
  const รวม = เหมือนZORT && store && แถว
    ? แถว.filter((r) => (กรอง ? กรอง(r.channel) : true)).reduce((a, r) => a + (Number(r.amount) || 0), 0) // coerce-ok: ผลรวมจาก orderfacets (ตัวเลขเสมอ)
    : chans.reduce((a, c) => a + c.sales, 0)

  return (
    <div className="space-y-[30px]">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-[30px] items-start">{/* ZORT: การ์ดกราฟ 425 · การ์ดยอดขาย 406 สูงไม่เท่ากัน */}
        <section className="bg-white rounded-[6px] p-5 pt-[15px] shadow-[0_3px_6px_#4165ed1a]">{/* 6 ธ.ค. ภาพ ZORT: หัวการ์ดสูงกว่า 7 · วงไอคอนเล็ก · ตัวกราฟคงที่ (svg mt +7) */}
          <ZortCardTitle รูป="🛒" วงเล็ก>{หัว}</ZortCardTitle>
          {เหตุ ? (
            <p className="mt-6 text-[12.5px] text-amber-800">⚠️ <b>ยังวาดกราฟไม่ได้</b> — {เหตุ} · ไม่ใช่ว่ายอดเป็นศูนย์</p>
          ) : !แถว ? (
            <p className="mt-6 text-[12.5px] text-gray-400">กำลังโหลด…</p>
          ) : ชุด.length === 0 ? (
            <p className="mt-6 text-[12.5px] text-gray-500">ช่วงนี้ยังไม่มียอดขาย{แกน === 'warehouse' ? 'ของคลังใด' : 'ของช่องทางในกลุ่มนี้'}</p>
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} className={`w-full h-auto mt-[14px] font-['Lato','Boon',sans-serif]`} role="img" aria-label={`กราฟ${หัว}รายเดือน`}>
              {(หน้าป้าย[Math.min(หน้า, หน้าป้าย.length - 1)] || []).map((s, i, a) => ( /* coerce-ok: ไม่มีเส้น = ไม่มีป้าย (ว่างจริง ไม่ใช่ไม่รู้) */
                <g key={s.n} transform={`translate(${L + 3 + a.slice(0, i).reduce((w, q) => w + กว้างป้าย(ตัดชื่อ(q.n)), 0)},38)`}>{/* 6 ธ.ค. ภาพ ZORT: ป้ายเส้นห่างกัน ~72 · เริ่ม x70 · 7 ธ.ค. วัดพิกเซล: แถว y376 · เริ่ม x300 */}
                  {/* 31 ธ.ค. คุณ1-ZORT (audit-c5 ข้อ 1): รายชื่อช่องทางตายตัว ⇒ บอกที่มาใน title · ไม่เปลี่ยนหน้าตา */}
                  {ลำดับตาย && เส้นครบ.length ? <title>รายชื่อตามจอ ZORT 6 ธ.ค. 2569 — ยังไม่ดึงสด</title> : null}
                  <line x1={0} x2={25.5} y1={0} y2={0} stroke={s.สี} strokeWidth={2} /><circle cx={12.8} cy={0} r={3} fill={s.สี} />
                  <text x={31} y={4} className="fill-[#212529] text-[12.8px]" style={{ fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif" }}>{ตัดชื่อ(s.n)}<title>{s.n}</title></text>
                </g>
              ))}
              {หน้าทั้งหมด > 1 && (
                <g className="cursor-pointer select-none">
                  {/* 6 ธ.ค. ภาพ ZORT: ลูกศรสามเหลี่ยมทึบ ~12 · ปิด=เทา #ccc · เปิด=น้ำเงินเข้ม #0000cc · ข้อความ 1/5 สีเดียวกัน */}
                  <polygon points={`${W - 65},37 ${W - 51},29.5 ${W - 51},44.5`} className={`cursor-pointer ${หน้า > 0 ? 'fill-[#0000cc]' : 'fill-[#cccccc]'}`} onClick={() => setหน้า((h) => Math.max(0, h - 1))}><title>หน้าก่อน</title></polygon>
                  <text x={W - 21} y={42} textAnchor="end" className="fill-[#0000cc] text-[13.5px]">{หน้า + 1}/{หน้าทั้งหมด}</text>
                  <polygon points={`${W - 1},37 ${W - 15},29.5 ${W - 15},44.5`} className={`cursor-pointer ${หน้า < หน้าทั้งหมด - 1 ? 'fill-[#0000cc]' : 'fill-[#cccccc]'}`} onClick={() => setหน้า((h) => Math.min(หน้าทั้งหมด - 1, h + 1))}><title>หน้าถัดไป</title></polygon>
                </g>
              )}
              {/* 7 ธ.ค. ภาพ ZORT (MKP/ช่องทาง): มีเส้นรองจาง #ebebeb กลางช่อง เมื่อครึ่งช่องแกน (ยอด/4 — ระยะเส้นหลักจริง · ผู้ตรวจ 0156) เป็นเลขสวย (50K ใช่ · 125K ไม่ใช่ — แท็บคลังไม่มี) · เส้นคม 1px #ccc */}
              {เส้นรอง(ยอด / 4) && [0, 1, 2, 3].map((k) => ยอด * (k + 0.5) / 4).map((v, i) => (
                <line key={`m${i}`} x1={L} x2={W - R} y1={Math.round(y(v)) + 0.5} y2={Math.round(y(v)) + 0.5} stroke="#ebebeb" />
              ))}
              {[0, 1, 2, 3, 4].map((k) => ยอด * k / 4).map((v, i) => (
                <g key={i}>
                  <line x1={L} x2={W - R} y1={Math.round(y(v)) + 0.5} y2={Math.round(y(v)) + 0.5} stroke={i === 0 ? '#333' : '#cccccc'} />{/* 6 ธ.ค. ภาพ ZORT: เส้นฐานดำ · เส้นตารางเทากลาง */}
                  <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-[#3e3e3e] text-[13.5px]">{ย่อ(v)}</text>
                </g>
              ))}
              {/* CEO ใบ 1206-160800: ตำแหน่งจุดกราฟ = ข้อมูล (สูตร ZORT ตัด VAT รายใบ + วันนับต่าง · คลังเงาไม่มีช่องให้เทียบ) ⇒ โซนเฉพาะกลุ่มเส้น+จุด · แกน ป้าย ลำดับ สี ยังวัดเต็ม */}
              <g data-zone={เหมือนZORT ? 'เส้นข้อมูลกราฟ — ต่างเฉพาะข้อมูล (CEO ใบ 1206-160800 · 6 ธ.ค.)' : undefined}>
              {ชุด.map((s) => (
                <g key={s.n}>
                  <path d={s.ค่า.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={s.สี} strokeWidth={2} />
                  {s.ค่า.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3} fill={s.สี}><title>{`${s.n} ${เดือนไทย(เดือน[i])}: ${v.toLocaleString('th-TH')} บาท`}</title></circle>)}
                </g>
              ))}
              </g>
              {เดือน.map((m, i) => <text key={m} x={x(i)} y={H - B + 18} textAnchor="middle" className="fill-[#212529] text-[13.5px]">{เดือนไทย(m)}</text>)}
              <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="fill-[#212529] text-[13.5px] font-medium italic">ช่วงเวลา</text>
            </svg>
          )}
          {/* ภาพ REA 1 ธ.ค.: ใต้กราฟ ซ้าย = ไอคอนชนิดกราฟ · ขวา = กลุ่มปุ่มช่วงเวลา · ท่อส่งยอดเป็นรายเดือนเท่านั้น ⇒ เดือนใช้ได้ ที่เหลือปิดพร้อมเหตุ */}
          <div className={`flex items-center justify-between mt-[12px]`}>{/* 30 ธ.ค. c10 ภาพ z73-c1/z72/z74: กลุ่มปุ่มช่วงเวลา ZORT x617–777 y656–685 ขอบ #ccc (ของเรา 626–786 y657 สูง 29) ⇒ เลิก -mr-9 · สูง 30 · mt 13→12 */}{/* 29 ธ.ค. z2912: กราฟสูงขึ้น 9 ⇒ 23→13 (แถวปุ่มขึ้น 1 ตาม ZORT) */}{/* 7 ธ.ค. 01:2x ภาพคู่ BranchReport: การ์ดกราฟสูงเกิน 6 ⇒ 30→24 */}{/* 6 ธ.ค.: svg สูงขึ้น 8 (ช่วงเวลา) ⇒ mt 28→21 · 5 ธ.ค. วัดภาพ REA คลัง: หัวการ์ด→ป้ายเส้น 63 · ป้ายแกนเวลา→แถวปุ่ม 66 · การ์ด 280–705 (สูง 425) */}
            <div className="flex items-center gap-1">
              <span className="w-7 h-7 grid place-items-center" title="กราฟเส้น"><ไอคอนZ k="↗" size={20} color="#4165ed" /></span>
              <span className="w-7 h-7 grid place-items-center opacity-40 cursor-not-allowed" title="กราฟแท่ง — ยังไม่มีในแท็บนี้"><ไอคอนZ k="▥" size={20} color="#4165ed" /></span>
            </div>
            <div className="flex">
              {['วัน', 'เดือน', 'ไตรมาส', 'ปี'].map((t) => (
                <button key={t} type="button" disabled={t !== 'เดือน'} title={t === 'เดือน' ? undefined : `ท่อส่งยอดแยก${แกน === 'warehouse' ? 'คลัง' : 'ช่องทาง'}เป็นรายเดือนเท่านั้น`}
                  className={`font-['Boon',sans-serif] text-[12px] px-[10px] h-[30px] bg-white border border-[#ccc] -ml-px first:ml-0 first:rounded-l last:rounded-r text-[#3e3e3e] disabled:cursor-not-allowed ${t === 'เดือน' ? 'underline' : ''}`}>{t}</button>
              ))}
            </div>
          </div>
        </section>
        <section className={`bg-white rounded-[6px] p-5 shadow-[0_3px_6px_#4165ed1a] min-h-[426px] flex flex-col ${กรอง ? '!pt-4' : '!pt-[14px]'}`}>{/* 29 ธ.ค. ภาพ z2912 z73: Marketplace การ์ด 828–1394 ไม่ยื่น */}{/* 29 ธ.ค. ภาพ r2112 z72/z74 (มีแถบเลื่อน): การ์ดขวา 828–1395 เท่าแนวหน้า ⇒ คลัง/ช่องทางเลิกยื่น · Marketplace คงเดิม */}{/* 7 ธ.ค. ภาพ ZORT: การ์ดขวาจบ x1409 (ของเรา 1394) — ขยายเฉพาะการ์ดนี้ ไม่แตะกราฟซ้าย */}{/* ภาพ ZORT ปล่อย POST: การ์ดสูง 426 เท่าการ์ดกราฟ · หัวสูงกว่า 4 */}
          <ZortCardTitle รูป="🛒" วงเล็ก>ยอดขาย</ZortCardTitle>{/* 30 ธ.ค. c10 ภาพ z73-c1: Marketplace วง ZORT 27 (x852–878) เท่าแท็บคลัง/ช่องทาง · เดิมวงใหญ่ 34 */}{/* 29 ธ.ค. ภาพ z72/z74: วงไอคอนการ์ดยอดขายเล็กเท่าการ์ดกราฟ */}
          {/* 7 ธ.ค. ภาพ ZORT ที่ปล่อย POST อ่านรายงาน (CEO ใบ 1207-060047): การ์ดนี้เป็นตาราง กลุ่ม · จำนวนรายการ · จำนวนรายการขาย · จำนวนรายการรับคืน · ยอดขาย(บาท)
                จำนวนรายการ = ขาย − รับคืน (ZORT 1,845 − 90 = 1,755) · ไม่รู้รับคืน ⇒ ขีด ไม่ใช่ 0 · แถวเฉพาะกลุ่มที่มีรายการ */}
          <div className={`-mx-5 ${กรอง ? 'mt-[5px]' : 'mt-[7px]'} overflow-x-auto`}>{/* 29 ธ.ค. z72/z74: หัวการ์ด (วงเล็ก) ขึ้น 2 · แถบหัวตารางคง y336 */}{/* 19 ธ.ค. ภาพคู่ปล่อย POST brr/scr/mkp: หัวตาราง ZORT y336 เรา 338 ⇒ ขึ้น 2 */}
            <table className={`w-full ${กรอง && แกน !== 'warehouse' ? 'table-fixed' : ''} text-[14px] text-[#3e3e3e] font-['Boon',sans-serif]`}>{/* 31 ธ.ค. ส้ม s2200 (ตัวปิด c2c ปิดเฉพาะข้อมูล): ZORT ทั้งสามแท็บเป็นตารางปกติ คอลัมน์กว้างตามเนื้อหา หัวตัดบรรทัดเอง (Marketplace บรรทัดเดียว · ช่องทาง ตัดทุกหัว) ⇒ เลิกล็อกคอลัมน์ Marketplace */}{/* 29 ธ.ค. ภาพ r2112: คลัง/ช่องทาง ZORT กว้างคอลัมน์ตามเนื้อหา หัวตัดบรรทัดเอง (คลังบรรทัดเดียว · ช่องทาง จำนวน/รายการ) ⇒ ตารางปกติ ไม่ล็อกคอลัมน์ · Marketplace คงเดิม */}{/* ZORT จัดความกว้างคอลัมน์ตามเนื้อหา (แต่ละแท็บไม่เท่ากัน) ⇒ ใช้ตารางปกติ */}
              {/* 19 ธ.ค. ภาพคู่ปล่อย POST: ขอบขวาข้อความหัว ช่องทาง 1078/1185/1297/1401 · Marketplace 1058/1170/1297/1401 (ตาราง 836–1409) ⇒ แยก colgroup Marketplace · แท็บ Marketplace ของ ZORT ไม่มีโลโก้หน้าชื่อ */}{/* ภาพ ZORT 7 ธ.ค. (การ์ดกว้าง 589 ที่จอ 1440): ช่องทาง 155/103/107/112 · คลัง 137/103/113/124 px ⇒ เป็น % ให้จอแคบ (1280) ไม่ล้น (ผู้ตรวจ 1509) */}
              {กรอง && แกน !== 'warehouse' && <colgroup><col style={{ width: '20.8%' }} /><col style={{ width: '14.1%' }} /><col style={{ width: '21.2%' }} /><col style={{ width: '26.6%' }} /><col style={{ width: '17.3%' }} /></colgroup>}{/* 1 ม.ค. ตรวจ3 ภาพ s0000/z73 (ตัวปิด c2e ล็อกความกว้างเซลล์ตามข้อมูลจริงก่อนแทนจุด): ZORT หัวสองบรรทัด แถบหัว y336–399 (สูง 64) ขอบขวาข้อความหัว 1018/1138/1289/1385 ในตาราง 828–1394 ⇒ ขอบคอลัมน์ 1026/1146/1297 · ของเราความกว้างตามข้อมูลของเราเอง หัวบรรทัดเดียว (สูง 44) ⇒ ตรึงสัดส่วนคอลัมน์ + ตัดบรรทัดหัวตรงจุดเดียวกับ ZORT เฉพาะแท็บ Marketplace */}
              <thead className={`bg-[#e8ecef] ${แกน === 'warehouse' ? 'text-[15px]' : 'text-[15.5px]'} leading-[20px] [&_th]:pb-[14px]`}><tr className="[&_th]:pt-[10px] align-bottom">{/* 29 ธ.ค. 21:xx ภาพ z73 ใหม่ (zmask-c1): หัว Marketplace เคยตรึงสูง 64 ⇒ ให้สูงตามบรรทัดจริงแบบช่องทาง/คลัง (ตัดสองบรรทัด = 64 เอง · บรรทัดเดียว = 44 แบบ ZORT) */}{/* ภาพ ZORT 8 ธ.ค. 09:01: หัวตาราง 15 หนา บรรทัด 20 ชิดล่าง */}
                <th className={`pl-2 ${แกน === 'warehouse' ? '' : 'pr-2'} text-left font-semibold text-[#337ab7] ${กรอง ? 'text-[14px]' : ''}`}>{แกน === 'warehouse' ? 'คลัง/สาขา' : กรอง ? 'Marketplace' : 'ช่องทางการขาย'}</th>
                <th className={`text-right font-semibold px-2`}>{กรอง && แกน !== 'warehouse' ? <>จำนวน<br />รายการ</> : 'จำนวนรายการ'}</th>{/* 29 ธ.ค. ภาพ z2912 z73: หัว Marketplace ZORT ตัดบรรทัด จำนวน/รายการ · จำนวนรายการ/ขาย · …รายรับ/คืน · ยอด/ขาย(บาท) = ช่องหัวแคบกว่า ⇒ เว้นซ้ายหัวเพิ่ม ขอบขวาคงเท่าเลข */}
                <th className={`text-right font-semibold px-2`}>{แกน !== 'warehouse' ? (กรอง ? <>จำนวนรายการ<br />ขาย</> : 'จำนวนรายการขาย') : <>จำนวน<span className="whitespace-nowrap">รายการขาย</span></>}</th>{/* 29 ธ.ค. ภาพ z74: ZORT ตัดเป็น จำนวน/รายการขาย (ไม่แยก รายการ|ขาย) */}
                <th className={`text-right font-semibold px-2`}>{กรอง && แกน !== 'warehouse' ? <>จำนวนรายการรายรับ<br />คืน</> : 'จำนวนรายการรายรับคืน'}</th>
                <th className={`text-right font-semibold ${แกน === 'warehouse' ? 'pr-2' : 'px-2'} text-[#337ab7]`}>{กรอง && แกน !== 'warehouse' ? <>ยอด<br />ขาย(บาท)</> : 'ยอดขาย(บาท)'}</th>
              </tr></thead>
              <tbody>
                {แถวการ์ดยอดขาย.map((c) => { /* แท็บช่องทาง: เฉพาะช่องที่มีใน ZORT (POS หน้าร้านเป็นของเรา บันทึกคลังเงา ไม่ถึง ZORT) */
                  const คืน = typeof c.returns === 'number' ? c.returns : null
                  return (
                    <tr key={c.name} className="h-[36px] even:bg-[#f8f9fa] [&>td]:py-[8px] [&>td]:leading-[20px] [&>td]:align-top">{/* 19 ธ.ค. ภาพคู่ scr: แถวชื่อสองบรรทัดของ ZORT สูง 56 (8+20+20+8) เลขชิดบน ของเราเดิม 44 กลาง */}{/* ค่าในเซลล์ = ข้อมูล (นับ/รวมคนละฐานกับ ZORT) ⇒ zone เฉพาะเซลล์ค่า ไม่ครอบหัว (แนวใบ 1206-215158) */}
                      <td className="pl-2 text-[#3e3e3e] [&>span]:!leading-[20px]">{แกน === 'warehouse' ? <span className="text-[#337ab7]">{ชื่อ ? ชื่อ(c.name) : c.name}</span> : กรอง ? <span className="leading-[20px] [word-break:break-all]">{c.name}</span> : <ChannelTag name={c.name} ห่อ />}</td>{/* ภาพ ZORT: ช่องทาง = โลโก้ + ชื่อสีเข้ม · คลัง = ชื่อสีฟ้า */}
                      <td data-zone="ค่าตารางยอดขาย — ข้อมูล (CEO ใบ 1207-060047 · 7 ธ.ค.)" className="text-right px-2">{c.ไม่รู้แบบZORT || คืน === null ? '—' : (c.orders - คืน).toLocaleString('th-TH')}</td>
                      <td data-zone="ค่าตารางยอดขาย — ข้อมูล (CEO ใบ 1207-060047 · 7 ธ.ค.)" className="text-right px-2">{c.ไม่รู้แบบZORT ? '—' : c.orders.toLocaleString('th-TH')}</td>
                      <td data-zone="ค่าตารางยอดขาย — ข้อมูล (CEO ใบ 1207-060047 · 7 ธ.ค.)" className="text-right px-2">{คืน === null ? '—' : คืน.toLocaleString('th-TH')}</td>
                      <td data-zone="ค่าตารางยอดขาย — ข้อมูล (CEO ใบ 1207-060047 · 7 ธ.ค.)" className={`text-right pr-2 text-[#337ab7] ${!กรอง && แกน !== 'warehouse' ? '[overflow-wrap:anywhere] pl-[10px]' : ''}`} title={c.ไม่รู้แบบZORT ? 'ท่ออ่านยอด/ใบค้างจ่ายแบบ ZORT ของแถวนี้ไม่ได้ — ไม่โชว์ค่าดิบแทน' : undefined}>{c.ไม่รู้แบบZORT ? '—' : c.sales.toLocaleString('th-TH', { maximumFractionDigits: 4 })}</td>{/* 9 ธ.ค. ภาพคู่ BranchReport: ZORT โชว์ทศนิยมดิบตามจริง (ไม่ปัด ไม่เติมศูนย์) */}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 pt-3 -mx-2 -mb-[3px]">{/* 30 ธ.ค. c10 ภาพ z73-c1: Marketplace แถวล่างเท่าแท็บช่องทาง (เลขหน้า x840 y662–689 · ปุ่ม 1264–1382) */}{/* 29 ธ.ค. ภาพ z72/z74: แถวล่าง ZORT ห่างขอบการ์ด 12 (ซ้าย/ขวา) ล่าง 16 · กล่องเลขหน้า 24×28 · ปุ่ม 119×28 */}
            <span className={`inline-grid place-items-center w-[24px] h-[28px] border border-[#ced4da] rounded-[3px] bg-[#e9ecef] text-[12px] text-[#3e3e3e]`} aria-hidden>1</span>
            {/* 31 ธ.ค. ส้ม s2200: ZORT ไม่มีบรรทัดนี้ ⇒ พับเข้าปุ่ม ⓘ (zort-note-inline กดแล้วกาง) · ข้อความเต็มยังอยู่ใน title */}{ซ่อนนอกZORT.length > 0 && (
              <span data-zone="เส้นเตือนของเรา (ZORT ไม่มี) — ช่องทางที่ไม่อยู่ใน ZORT · 7 ธ.ค." className="zort-note-inline mr-auto ml-2 text-[11.5px] text-amber-800 truncate"
                title={`ไม่แสดงในตาราง เพราะไม่มีช่องทางชื่อนี้ใน ZORT: ${ซ่อนนอกZORT.map((c) => `${c.name} ${c.orders.toLocaleString('th-TH')} ใบ ${c.sales.toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท`).join(' · ')}`}>
                ⚠️ ซ่อน {ซ่อนนอกZORT.length} ช่องทางที่ไม่มีใน ZORT ⓘ
              </span>
            )}
            <button type="button" onClick={ดาวน์โหลดการ์ดยอดขาย} disabled={!แถวการ์ดยอดขาย.length} className={`inline-flex items-center gap-1 h-[28px] text-[12.5px] px-[7px] border border-[#adb5bd] rounded-[4px] bg-white font-medium text-[#3e3e3e] hover:bg-gray-50 disabled:cursor-not-allowed`} title="ดาวน์โหลดตารางในการ์ดนี้ (CSV)"><svg aria-hidden width="11" height="13" viewBox="0 0 11 13" fill="none" stroke="#3e3e3e" strokeWidth="1.1"><path d="M1 1h6l3 3v8H1z" /><path d="M3.5 6l4 4M7.5 6l-4 4" /></svg>Download Excel</button>
          </div>
        </section>
      </div>
      {แทนรายงาน ?? <>
      <section className="bg-white rounded-[6px] p-5 shadow-[0_3px_6px_#4165ed1a]">{/* 29 ธ.ค. ภาพ r2112: การ์ดรายงานจบ x1395 */}{/* 9 ธ.ค. ภาพคู่ SaleschannelReport: การ์ดรายงานขวาสุด x1409 เท่าการ์ดยอดขาย (ของเรา 1394) */}
        <div className="flex flex-wrap items-center gap-3 mb-[20px]">{/* ภาพปล่อย POST 7 ธ.ค.: หัวการ์ดรายงานถึงหัวตาราง 80 */}
          <div className="mr-auto"><ZortCardTitle รูป="▥" วงฟอร์ม>รายงาน</ZortCardTitle></div>{/* 31 ธ.ค. c6 แถว 72/74 ภาพ s2200: ZORT การ์ดรายงาน วง 27 ลายกราฟแท่ง (เดิมวง 34 ลูกบาศก์) */}
          {ตัวเลือก ?? (
          <select className="text-[12px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[230px]" defaultValue="all" aria-label="กลุ่มรายงาน">
            <option value="all">ทั้งหมด</option>
          </select>
          )}
          <span className="relative inline-flex">{/* ZORT มีแว่นขยายในช่องค้น (วาดเองแบบเส้นเรียบ ไม่ลอกไอคอน) */}
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" className="absolute left-[14px] top-1/2 -translate-y-1/2 text-[#868e96]"><circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M9.5 9.5 13 13" stroke="currentColor" strokeWidth="1.4" /></svg>
          <input value={คำค้น} onChange={(e) => setคำค้น(e.target.value)} placeholder="พิมพ์คำค้นหา" aria-label={ชื่อช่องค้น}
            className="h-10 w-[216px] rounded-full border border-[#ced4da] pl-[36px] pr-4 text-[13px]" />
          </span>
        </div>
        {ตาราง(คำค้น.trim().toLowerCase())}
      </section>
      {ส่งออก && <div className="pb-[9px]">{/* 18 ธ.ค. ZORT: ใต้ปุ่ม Export ถึงท้ายเนื้อหา ยาวกว่าเรา 7px (วัดจากภาพ brr/scr · เฉพาะแท็บที่มีการ์ดรายงาน) */}{ส่งออก}</div>}
      </>}
    </div>
  )
}
