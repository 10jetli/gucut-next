'use client'
// ภาพรวมร้าน — ตัวเลขหลักอ่านจาก "คลังเงา" (D1) แล้ว ไม่ได้ยิง ZORT อีก
//
// ของเดิมยิง /api/zort 5 เส้นแล้ว catch เงียบ — ZORT ล่ม/ช้า = การ์ดขึ้น 0 ทุกใบ
// โดยไม่มีอะไรบอกว่าพัง (เจอจริง 2 ก.ย. 2569 หน้าค้างที่ "กำลังโหลด" และเลข 0 ค้าง)
// ⚠️ ห้ามกลับไป catch เงียบอีก — ดึงไม่ได้ต้อง**บอกว่าดึงไม่ได้** ไม่ใช่โชว์เลข 0
//    เลข 0 ที่แปลว่า "พัง" กับ 0 ที่แปลว่า "วันนี้ยังไม่มีออเดอร์" หน้าตาเหมือนกันเป๊ะ
//
// ยังเหลือสองใบที่ยังพึ่ง ZORT อยู่ (ไม่มีในคลังเงา) — ติดป้ายบอกไว้บนจอแล้ว:
//   · สินค้าตีกลับ → /api/returns-summary (มีแคช 6 ชม. · ย้ายจาก /api/returns 28 ก.ย. 2569)
//   · การสั่งของกับโรงงาน → /api/sheets (ไม่ใช่ ZORT อยู่แล้ว)
import { IconCalendarDay, IconCalendarMonth, IconCalendarGrid, IconCubes } from '@/components/zort/CardIcons'
import StockPushAlert from '@/components/zort/StockPushAlert'
import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { fmtMoney, fmtMoney2, fmtNum } from '@/lib/format'
import { อ่านเงินตามการชำระ } from '@/lib/sales-tabs'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import Card from '@/components/ui/Card'
import StatCard from '@/components/ui/StatCard'
import { PageHead, BtnGhost, thaiDate } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import MovementZ from '@/components/zort/MovementZ'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import ZortPie from '@/components/zort/ZortPie'
import { ขั้นแกน, ย่อเลข } from '@/components/zort/ZortBarChart'
import CostStateNote, { useประตูกำไร, เปิดยอดรวมได้, ป้ายสั้น, เหตุเต็ม } from '@/components/zort/CostGate'

interface CoreOrderRow {
  id: string; number: string; channel: string
  status: string; amount: number; customer: string; order_date: string
}
interface StoreRow { source: string; name?: string; orders?: number; amount?: number }
interface OrdersResp {
  skip?: string; total: number; totalAmount: number; rows: CoreOrderRow[]
  /* 🔴 `totalAmount` **รวมใบที่ยังไม่จ่าย** — วัดจริง 6 ก.ย. 2569 บวมเกินจริง 11.2%
     ⇒ การ์ด "ยอดขาย" บนหน้าแรกคือเลขที่คนดูบ่อยที่สุดในระบบ **ห้ามให้มันเกินจริง**
     ⚠️ ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ ตกกลับไปใช้ totalAmount แต่ต้องเขียนกำกับว่ารวมใบยังไม่จ่าย */
  totalPaidAmount?: number
  totalUnpaidAmount?: number
  /* 💵 สามช่องใหม่จากท่อ (14 ต.ค. 2569) — คิดจากคอลัมน์ `pay_status` ไม่ใช่ `status`
     🔴 ของเดิมคิดจาก `status` ⇒ **นับเงินของใบที่ปิดแล้วแต่ยังไม่ได้เงิน เป็น "ได้เงินแล้ว"**
        (วัดจริง 14 ต.ค.: 15 ใบในหนึ่งปี) ⇒ การ์ดนี้เขียนว่า "ยอดขาย/เฉพาะที่จ่ายแล้ว" ⇒ **เงินเกินจริง**
        และทิศนี้แพงกว่าอีกทิศ: ยังไม่จ่าย = มีคนไปตาม · ได้เงินแล้วทั้งที่ยังไม่ได้ = **ไม่มีใครไปตาม**
     ⚠️ null = อ่านไม่ได้ · ไม่มีคีย์ = ท่อรุ่นเก่า — ห้ามยุบเป็น 0 */
  byPayStatusFiltered?: { payStatus: string; orders: number; amount?: number }[] | null
  totalPaidAmountByPay?: number | null
  totalUnpaidAmountByPay?: number | null
  /** ร้านที่มีบิลจริง **ในช่วงที่กรองอยู่** — ห้ามเขียนจำนวนร้านตายตัว
   *  ช่วงที่ร้านไหนไม่มีบิลเลย จะไม่โผล่ในรายการนี้ ⇒ นับจากตรงนี้เท่านั้น */
  stores?: StoreRow[]
}
interface StockResp { skip?: string; total: number; outOfStock: number; low: number }
/** ใบค้างแยกเป็นกอง — คีย์เป็นภาษาไทยตามที่ท่อส่งมาจริง (`/api/core?pending=1`) */
interface PendingResp {
  skip?: string
  counts?: Record<string, number>
  amounts?: Record<string, number>
  /** ⏳ **อายุของใบค้าง** — ท่อเริ่มส่ง 18 ก.ย. 2569 (gucut-web eda0b0d)
   *  🔑 เกณฑ์ที่ถูกของยอดค้างคือ **อายุ** ไม่ใช่จำนวนใบ:
   *     ค้าง 200 ใบที่เพิ่งเข้าวันนี้ = ปกติ · ค้าง 3 ใบที่ค้างมา 40 วัน = ต้องรีบ
   *  ⚠️ **ท่อตั้งใจไม่ตัดสินให้** ว่ากี่วันคือแย่ ⇒ เกณฑ์อยู่ฝั่งจอ (แก้ได้โดยไม่ต้อง deploy ท่อ)
   *  ⚠️ `ไม่มีวันที่` แยกออกมาต่างหาก — ใบที่ไม่มีวันที่คือของที่ต้องสงสัย ไม่ใช่ "อายุ 0 วัน" */
  ages?: Record<string, {
    ใบ?: number
    ไม่มีวันที่?: number
    แก่สุดกี่วัน?: number | null
    เกิน3วัน?: number
    เกิน7วัน?: number
    เกิน30วัน?: number
  }>
  /** จำนวนวันที่ถือว่าช่องทาง "เงียบ" — เอาไว้เขียนกำกับ ไม่ให้ตัวเลขลอยไร้เกณฑ์ */
  dormantDays?: number
}

/* ── ช่วงเวลาของการ์ด "สินค้าเคลื่อนไหวย้อนหลัง …" ──────────────────────────────
   🔴 **ลอกจาก ZORT ของจริง** — อ่าน DOM สด `/Dashboard/Main` 4 ต.ค. 2569:
      select ชื่อ `movementtype` มีสี่ตัวเลือกเรียงนี้ **วันนี้ · 7 วัน · 1 เดือน · 3 เดือน**
   ⚠️ ของเราเดิมเป็น `7 / 15 / 30 วัน` ⇒ **ไม่มี "วันนี้" และ "3 เดือน" เลย**
      คนที่ชิน ZORT กดหาช่วงที่เคยใช้แล้วไม่เจอ แต่จอไม่มีอะไรฟ้อง (ไม่ error ไม่แดง)
   ⚠️ `15 วัน` คือ **ของเราเกิน ZORT** ⇒ ย้ายไว้ท้ายรายการ **ห้ามลบ** (กฎของที่เรามีเกิน)
   🔑 ป้ายกับจำนวนวันต้องมาจากตารางเดียวกัน ไม่งั้นหัวการ์ดเขียน "30 วัน" แต่ ZORT เรียก
      "1 เดือน" แล้วสองจอเทียบกันไม่ได้ ([[ข้อความกับตรรกะต้องมาจากที่เดียวกัน]]) */
const ช่วงเคลื่อนไหว = [
  { วัน: 1, ป้าย: 'วันนี้' },
  { วัน: 7, ป้าย: '7 วัน' },
  { วัน: 30, ป้าย: '1 เดือน' },
  { วัน: 90, ป้าย: '3 เดือน' },
  { วัน: 15, ป้าย: '15 วัน (ของเราเพิ่ม)' },
] as const

/** ป้ายของช่วงที่เลือก — ถอยไปเขียน "N วัน" ถ้าวันหนึ่งมีค่าที่ไม่อยู่ในตาราง
 *  (ถอยแบบนี้เพราะหัวการ์ดต้องอ่านออกเสมอ ห้ามว่างหรือขึ้น undefined) */
const ป้ายช่วงเคลื่อนไหว = (วัน: number) =>
  ช่วงเคลื่อนไหว.find((ช) => ช.วัน === วัน)?.ป้าย ?? `${วัน} วัน`

// วันแบบไทย (UTC+7) — ต้องตรงกับฝั่งเซิร์ฟเวอร์ ไม่งั้น "วันนี้" ของสองฝั่งคนละวัน
// ของเดิมใช้ toISOString() ตรง ๆ = ก่อนเจ็ดโมงเช้าจะไปถามยอดของ "เมื่อวาน"
const thaiDay = (back = 0) =>
  new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)

/** วันสุดท้ายของเดือน `YYYY-MM` — ใช้ทำ `to` ของช่วงกราฟ
 *  ⚠️ ห้ามใช้ `-31` ตายตัว (ก.พ. จะเลยเดือน แล้วท่ออาจนับบรรทัดของเดือนถัดไปเข้ามา) */
function เดือนสุดท้าย(ym: string): string {
  const [y, m] = ym.split('-').map(Number)
  if (!y || !m) return ym
  const d = new Date(Date.UTC(y, m, 0))   // วันที่ 0 ของเดือนถัดไป = วันสุดท้ายของเดือนนี้
  return `${ym}-${String(d.getUTCDate()).padStart(2, '0')}`
}

async function getJson(url: string) {
  const r = await fetch(url)
  const d = await r.json()
  if (!r.ok || d?.error) throw new Error(d?.error ?? `HTTP ${r.status}`)
  return d
}

/** การ์ดตัวเลขแบบแดชบอร์ด ZORT — ไอคอนกลมพื้นพาสเทลซ้าย · ป้ายเล็กกับเลขใหญ่ชิดขวา
 *  (ลอกจาก zort-ui/23-zort-หน้าแรก-แดชบอร์ด.jpg) */
/* ── เกณฑ์อายุใบค้าง ────────────────────────────────────────────────
   🔑 **ท่อส่งอายุมาให้ แต่ตั้งใจไม่ตัดสินแทนจอ** (gucut-web eda0b0d) ⇒ เกณฑ์อยู่ตรงนี้
      ข้อดีคือปรับเกณฑ์ได้โดยไม่ต้อง deploy ท่อใหม่

   ⚠️ **เลขพวกนี้เป็นเกณฑ์ของเราเอง ไม่ใช่ของ ZORT** — เขียนกำกับบนจอด้วย
      เพราะจอนี้วางอยู่ข้าง ๆ การ์ดที่ลอกผังมาจาก ZORT ⇒ คนจะนึกว่าเป็นกติกาเดียวกัน
   ที่มาของตัวเลข: ของที่ลูกค้าจ่ายเงินแล้วแต่ยังไม่ได้ส่ง **เกิน 7 วัน** คือเรื่องที่ลูกค้าจะทวง
   ส่วนใบที่รอเก็บเงิน **เกิน 30 วัน** คือหนี้ที่เริ่มเก็บยาก — สองอันนี้จึงเป็นเส้นที่เตือน
   ⇒ ถ้าเจ้าของร้านบอกเส้นจริงของร้านมา ให้แก้ตรงนี้ที่เดียว */
const เส้นอายุ = {
  ต้องส่งของ: { ช่อง: 'เกิน7วัน' as const, วัน: 7, ทำไม: 'ลูกค้าจ่ายแล้วแต่ยังไม่ได้ของ' },
  รอจ่ายอยู่: { ช่อง: 'เกิน30วัน' as const, วัน: 30, ทำไม: 'หนี้ที่เริ่มเก็บยาก' },
}

/** บรรทัดอายุใต้การ์ดใบค้าง — เงียบเมื่อไม่มีใบไหนเกินเส้น (ตัวเตือนที่ร้องตลอดเวลา คนจะเลิกอ่าน)
 *
 *  ⚠️ สามสถานะห้ามยุบ: **ท่อยังไม่ส่งอายุมา** ≠ **ไม่มีใบเกินเส้น** ≠ **มีใบเกินเส้น**
 *     ท่อรุ่นเก่ายังไม่มีช่องนี้ ⇒ ต้องเขียนว่ายังไม่รู้ ห้ามเงียบเฉย ๆ เพราะจะดูเหมือน "ไม่มีใบค้างเก่า"
 */
function AgeLine({ กอง, ages }: { กอง: keyof typeof เส้นอายุ; ages?: PendingResp['ages'] }) {
  const a = ages?.[กอง]
  const เส้น = เส้นอายุ[กอง]
  if (!a || typeof a.ใบ !== 'number') {
    return <span className="block text-[11.5px] text-gray-300 mt-0.5" title="ท่อรุ่นนี้ยังไม่ส่งอายุใบมา — ไม่ได้แปลว่าไม่มีใบค้างเก่า">ยังไม่รู้อายุของใบค้าง</span>
  }
  const เกิน = Number(a[เส้น.ช่อง] ?? 0)
  const แก่สุด = typeof a.แก่สุดกี่วัน === 'number' ? a.แก่สุดกี่วัน : null
  const ไม่มีวันที่ = Number(a.ไม่มีวันที่ ?? 0)
  if (!เกิน && !ไม่มีวันที่) {
    return (
      <span className="block text-[11.5px] text-gray-400 mt-0.5">
        ไม่มีใบไหนค้างเกิน {เส้น.วัน} วัน{แก่สุด !== null && <> · แก่สุด {แก่สุด} วัน</>}
      </span>
    )
  }
  return (
    <span className="block text-[11.5px] text-amber-800 font-semibold mt-0.5">
      {เกิน > 0 && <>⚠️ {fmtNum(เกิน)} ใบค้างเกิน {เส้น.วัน} วัน ({เส้น.ทำไม}){แก่สุด !== null && <> · แก่สุด {แก่สุด} วัน</>}</>}
      {ไม่มีวันที่ > 0 && (
        <span className="block font-normal text-amber-700">
          · อีก {fmtNum(ไม่มีวันที่)} ใบ<b>ไม่มีวันที่</b> ⇒ คิดอายุไม่ได้ (ไม่ใช่ใบใหม่)
        </span>
      )}
      <span className="block font-normal text-gray-400">เส้นนี้เราตั้งเอง ไม่ใช่กติกาของ ZORT</span>
    </span>
  )
}

/* การ์ดสรุปแบบ ZORT
 *
 * 🔴 **เดิมมี prop `big?: 'red' | 'plain'` ไว้ทำตัวเลขเป็นสีแดง แต่ไล่ทั้งไฟล์แล้วไม่มีใครส่งมาเลยสักที่**
 *    (กวาดเจอ 18 ก.ย. 2569) ⇒ เป็นโค้ดตายที่ทำให้คนอ่านนึกว่า "การ์ดนี้มีเกณฑ์เตือนแล้ว" ทั้งที่ไม่มี
 *    ⇒ เอาออก ดีกว่าเก็บไว้ให้เข้าใจผิด
 *
 * ⚠️ **สีพื้นไอคอนไม่ใช่เกณฑ์** — `bg`/`fg` ถูกส่งมาตายตัวจากผู้เรียก (การ์ดค้างชำระแดงเสมอ
 *    ไม่ว่าจะ 0 ใบหรือ 1,000 ใบ) ⇒ สีนั้นบอกแค่ว่า "การ์ดนี้เรื่องเงิน" ไม่ได้บอกว่าอันตราย
 * ⚠️ **ยังตั้งเกณฑ์จริงไม่ได้** เพราะเกณฑ์ที่ถูกของยอดค้างคือ **อายุใบ** (ค้างมากี่วัน) ไม่ใช่จำนวนใบ
 *    ซึ่งท่อยังไม่ส่งอายุมา ⇒ ห้ามตั้งเพดานเป็นจำนวนใบเอง (จะได้ตัวเตือนที่ร้องผิดเวลา)
 *    ⇒ สิ่งเดียวที่พูดได้จากข้อมูลที่มีคือ **0 ใบ = ไม่มีอะไรค้าง** ซึ่งเป็นข้อเท็จจริง ไม่ใช่เกณฑ์ที่เดาเอา
 */
function ZortStat({
  icon, bg, fg, label, value, note, age, quiet,
}: {
  icon: string; bg: string; fg: string
  label: string
  value: string
  note?: string
  /** บรรทัดอายุใบค้าง (ถ้ามี) — วางไว้ **ติดกับตัวเลข** ไม่ใช่ในกล่องอื่นที่ต้องเลื่อนไปหา */
  age?: React.ReactNode
  /** ไม่มีอะไรค้างจริง ๆ (0 ใบ) ⇒ ลดสีไอคอนลงให้เป็นกลาง — ไม่ใช่ "ยังไม่รู้" */
  quiet?: boolean
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-md px-4 py-3.5 flex items-center gap-3">
      <span className="w-10 h-10 rounded-full flex items-center justify-center text-[17px] shrink-0"
        style={quiet ? { background: '#f3f4f6', color: '#9ca3af' } : { background: bg, color: fg }}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-right">
        <span className="block text-[12.5px] text-gray-500 truncate">{label}</span>
        <span className="block text-[24px] leading-tight font-semibold text-gray-800">
          {value}
        </span>
        {note && <span className="block text-[11.5px] text-gray-400 mt-0.5">{note}</span>}
        {age}
      </span>
    </div>
  )
}

/** ทางลัดแบบ ZORT — การ์ดใหญ่ ภาพกลาง ชื่ออยู่ใต้ภาพ */
function Shortcut({ href, icon, label, soon }: { href: string; icon: string; label: string; soon?: boolean }) {
  return (
    <Link href={href}
      className="bg-white border border-gray-200 rounded-md py-7 flex flex-col items-center gap-3 hover:border-gray-300 hover:shadow-sm transition-all">
      <span className={`text-[38px] leading-none ${soon ? 'opacity-40 grayscale' : ''}`}>{icon}</span>
      <span className={`text-[12.5px] ${soon ? 'text-gray-400' : 'text-gray-700'}`}>
        {label}{soon ? ' ◦' : ''}
      </span>
    </Link>
  )
}

/* ── ชิ้นส่วนของผัง "ภาพรวม" แบบ ZORT (สเปกเมนู 1 · 15 ก.ย. 2569) ─────────────
   🔴 กติกาที่คุมทุกชิ้นข้างล่าง: **ไม่รู้ ≠ ศูนย์**
      ดึงไม่ได้ ⇒ วาดโครงไว้ + เขียนว่ายังดึงไม่ได้ · **ห้ามซ่อนทั้งการ์ด**
      (ซ่อน = เอาไปเทียบผังกับ ZORT ไม่ได้ ซึ่งเป็นงานของรอบนี้พอดี) */

/** การ์ดตัวเลขแบบ ZORT: ไอคอนวงกลมชิดซ้าย · ป้ายกับตัวเลขชิดขวา */
/** การ์ดเงินแถวบน — โหมดเหมือน ZORT ทศนิยม 2 ตำแหน่งเสมอ (17,410.30) · โหมดปกติคงของเดิม */
const เงินการ์ด = เหมือนZORT ? fmtMoney2 : fmtMoney
/** โหมด ZORT: การ์ด/ยอดรายเดือน/YTD ดูร้าน z1 ร้านเดียว แบบจอ ZORT บัญชีนี้ (CEO ใบ 1206-065234) · โหมดเรา = รวมทุกร้าน */
const ร้านZ = เหมือนZORT ? '&store=z1' : ''

/** อีโมจิของการ์ดแถวบน → ไอคอนเส้นแบบ ZORT (เฉพาะโหมดเหมือน ZORT · อีโมจิที่ไม่อยู่ในนี้ใช้ตัวเดิม) */
const ไอคอนการ์ดZ: Record<string, React.ReactNode> = {
  '🛒': <IconCalendarDay />, '📅': <IconCalendarMonth />, '📈': <IconCalendarGrid />, '🏆': <IconCubes />, '🔁': <IconCubes />,
}

function ZortBigCard({ icon, label, value, unknown, tone }: {
  icon: string; label: string; value?: string; unknown?: string; tone?: 'red' | 'green'
}) {
  return (
    <Card className={เหมือนZORT ? '!py-[18.5px]' : ''}>{/* ภาพ ZORT: การ์ดสูง 88 */}
      <div className="flex items-start gap-3">
        {/* โหมดเหมือน ZORT: วงไอคอน ~46px สี #d0daff (ภาพ /Dashboard 19 ต.ค. 2569 · วงเป็นภาพของ ZORT อ่าน DOM ไม่เจอ ⇒ กะจากภาพ) */}
        {/* 📐 โหมดเหมือน ZORT: ไอคอนเส้น (ปฏิทิน 3 แบบ · กล่องซ้อน) แทนอีโมจิ — ภาพ /Dashboard/Main 20 ต.ค. 2569 · วาดเอง (CardIcons) */}
        <span className={`shrink-0 rounded-full flex items-center justify-center ${เหมือนZORT ? 'w-[46px] h-[46px] bg-[#d0daff] text-[#4165ed] text-[20px]' : 'w-9 h-9 bg-violet-50 text-[16px]'}`}>{(เหมือนZORT && ไอคอนการ์ดZ[icon]) || icon}</span>
        {/* 📱 min-w-0 — จอ 768 (มีแถบซ้าย) การ์ดสองคอลัมน์ ข้อความดันหน้ากว้าง 800 (21 ต.ค. 2569) */}
        <div className="ml-auto text-right min-w-0 break-words">
          <p className="text-[14px] font-medium text-[#868e96]">{label}</p>
          {unknown
            ? <p className="text-[12.5px] text-amber-800 mt-1 leading-snug max-w-[260px]">⚠️ {unknown}</p>
            /* 📏 ZORT ตัวเลขเด่น Lato 24 น้ำหนัก 600 · สี: วัด DOM 17 ต.ค. 2569 = #2f8dde แต่ภาพ /Dashboard/Main 29 พ.ย. 2569 พิกเซลหลัก = #337ab7 (51,122,183)
               ⇒ ใช้ค่าใหม่กว่า #337ab7 (ภาพใหม่กว่า DOM เดิม) · แดง/เขียวมีความหมาย ⇒ คงไว้ */
            : <p className={`font-['Lato','Boon',sans-serif] text-[24px] font-semibold leading-tight ${
              tone === 'red' ? 'text-red-500' : tone === 'green' ? 'text-emerald-600' : 'text-[#337ab7]'}`}>{value}</p>}
        </div>
      </div>
    </Card>
  )
}

/** กราฟเส้น/แท่งยอดขายรายเดือน — SVG ล้วน (ชุดเดียวกับที่จอยอดขายใช้ แต่หน่วยเป็นเดือน) */
function MonthTrend({ data, kind }: { data: { ym: string; sales: number }[]; kind: 'line' | 'bar' }) {
  if (เหมือนZORT && kind === 'line') return <MonthTrendZ data={data} />
  const W = 560, H = 170, PAD = 10
  const max = Math.max(...data.map((d) => d.sales), 1)
  const n = Math.max(data.length, 1)
  const x = (i: number) => PAD + ((W - PAD * 2) * (i + 0.5)) / n
  const y = (v: number) => H - 28 - (v / max) * (H - 56)
  const thai = (ym: string) => {
    const m = Number(String(ym).slice(5, 7))
    return ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][m] ?? ym
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="กราฟยอดขายรายเดือน">
      {kind === 'line' && (
        <path d={data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.sales).toFixed(1)}`).join(' ')}
          fill="none" strokeWidth={2} className="stroke-violet-500" strokeLinejoin="round" strokeLinecap="round" />
      )}
      {data.map((d, i) => (
        <g key={d.ym}>
          {kind === 'bar' && (
            <rect x={x(i) - 14} y={y(d.sales)} width={28} height={Math.max(H - 28 - y(d.sales), 1)} rx={4}
              className="fill-violet-400" />
          )}
          {kind === 'line' && <circle cx={x(i)} cy={y(d.sales)} r={3} className="fill-violet-500" />}
          <text x={x(i)} y={y(d.sales) - 6} textAnchor="middle" className="fill-gray-500 text-[10px]">
            {d.sales >= 1000 ? `${Math.round(d.sales / 1000)}K` : Math.round(d.sales)}
          </text>
          <text x={x(i)} y={H - 12} textAnchor="middle" className="fill-gray-400 text-[10px]">{thai(d.ym)}</text>
        </g>
      ))}
      <text x={W / 2} y={H - 1} textAnchor="middle" className="fill-gray-400 text-[10px]">ช่วงเวลา</text>
    </svg>
  )
}

/** 📈 โหมดเหมือน ZORT: กราฟเส้นมีแกนตั้ง 0 · 200K · 400K · 600K + เส้นตารางจางครึ่งขั้น · คำอธิบายเส้นด้านบน ·
 *  ชื่อเดือนแบบ ก.ค./2569 · สีเส้น #97aefc · ไม่มีเลขบนจุด (ดูภาพ /Dashboard 19 ต.ค. 2569) — เลขยังอ่านได้จาก title ของจุด
 *  ขั้นแกนใช้ตัวเดียวกับ ZortBarChart (ไม่คัดลอก) */
function MonthTrendZ({ data }: { data: { ym: string; sales: number }[] }) {
  const W = 560, H = 325, L = 50, R = 20, T = 74, B = 59 /* 20 ธ.ค. VH1710 เช็กพิกเซล: เส้นกราฟของเราต่ำกว่า z20_01 ~9px (1M y519 vs 510 · 0 y703 vs 694) ⇒ เลื่อนเนื้อในขึ้น 9 หน่วย ความสูง svg เท่าเดิม ·  11 ธ.ค. ภาพคู่ (ส้ม-ZORT/OpenBot): วัดจากหัวการ์ด ZORT — คำอธิบายเส้น +76 · เส้นบนสุด +102 · เส้น 0 +286 · 'เดือน' +326 ⇒ T/H/B ชุดนี้ ·  ZORT /Dashboard/Main (ภาพ 29 พ.ย.): พื้นที่กราฟสูงกว่า + ชื่อแกน 'เดือน' ใต้ป้ายเดือน */
  const max = Math.max(...data.map((d) => d.sales), 1)
  const ขั้น = ขั้นแกน(max)
  const ยอด = Math.ceil(max / ขั้น) * ขั้น
  const n = Math.max(data.length, 1)
  const x = (i: number) => L + ((W - L - R) * (i + 0.5)) / n
  const y = (v: number) => T + (H - T - B) * (1 - v / ยอด)
  const เส้น = Array.from({ length: Math.round(ยอด / ขั้น) * 2 + 1 }, (_, i) => (i * ขั้น) / 2)
  const thai = (ym: string) => `${['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][Number(String(ym).slice(5, 7))] ?? ym}/${Number(String(ym).slice(0, 4)) + 543}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto font-['Lato','Boon',sans-serif]" role="img" aria-label="กราฟยอดขายรายเดือน">
      <line x1={L + 40} x2={L + 64} y1={41} y2={41} stroke="#97aefc" strokeWidth={2} />
      <circle cx={L + 52} cy={41} r={3.5} fill="#97aefc" />
      <text x={L + 70} y={45} className="fill-[#3e3e3e] text-[11px]">ยอดขายรวม</text>
      {เส้น.map((v, i) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={i === 0 ? '#666' : i % 2 === 0 ? '#d4d4d4' : '#ececec'} />
          {/* ZORT ติดเลขทุกเส้น (0 · 250K · 500K · 750K · 1M) */}
          <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-[#3e3e3e] text-[11px]">{ย่อเลข(v)}</text>
        </g>
      ))}
      <path d={data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.sales).toFixed(1)}`).join(' ')}
        fill="none" stroke="#97aefc" strokeWidth={2} strokeLinejoin="round" />
      {data.map((d, i) => (
        <g key={d.ym}>
          <circle cx={x(i)} cy={y(d.sales)} r={4} fill="#97aefc"><title>{fmtMoney(d.sales)}</title></circle>
          <text x={x(i)} y={H - B + 15} textAnchor="middle" className="fill-[#3e3e3e] text-[11.5px]">{thai(d.ym)}</text>
        </g>
      ))}
      <text x={(L + W - R) / 2} y={H - 17} textAnchor="middle" className="fill-[#3e3e3e] text-[11.5px] italic">เดือน</text>
    </svg>
  )
}

/** กราฟวงกลมมูลค่าคงเหลือรายคลัง + legend
 *  🔴 คลังที่ท่อไม่ส่งตัวเลขมา (`null`) **ไม่ใช่ 0** ⇒ ไม่เอาเข้ากราฟ และต้องเขียนแยกว่าไม่รู้
 *     (ของจริง: KLD/ANJ ติดสิทธิ์ผู้ใช้ API — ยิงเห็นเอง 15 ก.ย. 2569) */
function WarehousePie({ rows }: { rows: { code: string; name: string; stockValue: number | null }[] }) {
  const COLORS = ['#7c6cf0', '#4165ed', '#34c3a4', '#f0a23c', '#e2607a']
  const known = rows.filter((r) => typeof r.stockValue === 'number' && (r.stockValue as number) > 0)
  const unknown = rows.filter((r) => typeof r.stockValue !== 'number')
  const zero = rows.filter((r) => r.stockValue === 0)
  const total = known.reduce((a, r) => a + (r.stockValue as number), 0)
  const R = 54, C = 70
  let acc = 0
  /* 📐 โหมดเหมือน ZORT: วงกลมใหญ่ สีฟ้า/ส้มแบบ ZORT มี % ในชิ้น · คำอธิบายสีเป็นจุดกลม (ภาพ /Dashboard/Main 30 พ.ย. 2569) */
  if (เหมือนZORT && total > 0) {
    const สีZ = ['#97adfd', '#f2938c', '#13af82', '#efb15d', '#d1d5db']
    return (
      <div className="flex items-center justify-center gap-6 md:pt-[86px] pt-6 pb-6 md:pr-[80px] flex-wrap">{/* ZORT (ภาพ 29 พ.ย.): ศูนย์กลางวงห่างหัวการ์ด ~248 · ซ้ายกว่ากึ่งกลาง ~40 · 20 ธ.ค. VH: วงของเราต่ำกว่าภาพ 01.png ~14px (ศูนย์กลาง y639 vs 625) ⇒ pt 100→86 */}
        <ZortPie ป้าย="สัดส่วนมูลค่าคงเหลือรายคลัง" ขนาด={190} ชิ้น={known.map((r, i) => ({ ค่า: r.stockValue as number, สี: สีZ[i % สีZ.length] }))} />
        <div className="text-[12.5px] space-y-1 self-start mt-2">
          {known.map((r, i) => (
            <p key={r.code} className="flex items-center gap-2" title={`${fmtMoney(r.stockValue as number)} บาท · ${((r.stockValue as number) / total * 100).toFixed(1)}%`}>
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: สีZ[i % สีZ.length] }} />
              <span className="text-gray-700">{r.name}</span>
            </p>
          ))}
          {unknown.map((r) => (
            <p key={r.code} className="text-amber-800">⚠️ {r.name} — <b>ยังไม่รู้มูลค่า</b></p>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-5">
      <svg viewBox="0 0 140 140" className="w-[140px] h-[140px]" role="img" aria-label="สัดส่วนมูลค่าคงเหลือรายคลัง">
        {total > 0 ? known.map((r, i) => {
          const frac = (r.stockValue as number) / total
          const a0 = acc * 2 * Math.PI - Math.PI / 2
          acc += frac
          const a1 = acc * 2 * Math.PI - Math.PI / 2
          const large = frac > 0.5 ? 1 : 0
          const p = (a: number) => `${(C + R * Math.cos(a)).toFixed(2)},${(C + R * Math.sin(a)).toFixed(2)}`
          /* วงเดียวเต็ม 100% วาดเป็น arc ไม่ได้ ⇒ ใช้วงกลมเต็มแทน */
          return frac >= 0.999
            ? <circle key={r.code} cx={C} cy={C} r={R} fill={COLORS[i % COLORS.length]} />
            : <path key={r.code} d={`M${C},${C} L${p(a0)} A${R},${R} 0 ${large} 1 ${p(a1)} Z`} fill={COLORS[i % COLORS.length]} />
        }) : <circle cx={C} cy={C} r={R} className="fill-gray-100" />}
      </svg>
      <div className="text-[12.5px] space-y-1">
        {known.map((r, i) => (
          <p key={r.code} className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm" style={{ background: COLORS[i % COLORS.length] }} />
            {/* 📐 ZORT: คำอธิบายสีมีแต่ชื่อคลัง (ภาพ /Dashboard/Main 30 พ.ย. 2569) · มูลค่า/สัดส่วนไปหลัง ⓘ */}
            <span className="text-gray-700">{เหมือนZORT ? r.name : `${r.name} (${r.code})`}</span>
            <span className={`text-gray-500 ${เหมือนZORT ? 'zort-note-inline' : ''}`}>{fmtMoney(r.stockValue as number)}</span>
            <span className={`text-gray-400 ${เหมือนZORT ? 'zort-note-inline' : ''}`}>{total ? `${(((r.stockValue as number) / total) * 100).toFixed(1)}%` : ''}</span>
          </p>
        ))}
        {zero.map((r) => (
          <p key={r.code} className={`text-gray-400 ${เหมือนZORT ? 'zort-note' : ''}`}>▫️ {r.name} ({r.code}) — 0 บาท (ท่อส่งเลขมาจริงว่าเป็นศูนย์)</p>
        ))}
        {unknown.map((r) => (
          <p key={r.code} className="text-amber-800">⚠️ {r.name} ({r.code}) — <b>ยังไม่รู้มูลค่า</b> (ท่อไม่ส่งตัวเลขของคลังนี้มา) </p>
        ))}
        {known.length === 0 && (
          <p className="text-amber-800">⚠️ ยังไม่มีคลังไหนที่รู้มูลค่า ⇒ วงกลมว่างไว้ <b>ไม่ใช่ว่าไม่มีของ</b></p>
        )}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [today, setToday] = useState<OrdersResp | null>(null)
  const [week, setWeek] = useState<OrdersResp | null>(null)
  const [stock, setStock] = useState<StockResp | null>(null)
  const [recent, setRecent] = useState<CoreOrderRow[]>([])
  /* ⚠️ **สองการ์ดของ ZORT ที่เคยเขียนว่า "ยังไม่มีข้อมูล" — ตอนนี้มีแล้ว** (4 ก.ย. 2569)
     ท่อเปิด `/api/core?pending=1` แยกใบค้างเป็น 3 กอง โดยตัดสินจากข้อมูล
     (ช่องทางมีใบใหม่ล่าสุดเมื่อไหร่) ไม่ใช่จากชื่อช่องทาง
     ⚠️ **กอง "ใบผี" ยังเชื่อไม่ได้ ฝั่งท่อประกาศเอง** — เกณฑ์ "เงียบ 30 วัน" ตัดสิน
        "ร้านปิดถาวร" ไม่ได้จริง (ช่องทางที่แค่ขายไม่ดี 2 เดือนจะถูกเหมารวม)
        ⇒ **จอไม่โชว์กองนั้น** จนกว่าเจ้าของร้านจะประกาศรายชื่อช่องทางที่ปิดแล้วเอง */
  const [pending, setPending] = useState<PendingResp | null>(null)
  /* 🧾 การ์ดแบบหน้า /Dashboard/Initial ของ ZORT — `?cards=1&store=z1` (ท่อเพิ่ม 16 ต.ค. 2569 · 0.5 วิ)
     ค้างชำระเงิน = สำเร็จ + รอชำระ/ชำระบางส่วน ทุกช่วงเวลา ร้าน z1 (ฝั่งจอเทียบกับ ZORT แล้ว 27 ใบ 56,522 ตรงเป๊ะ)
     🔴 การ์ดที่ท่อตอบ `null` = ไม่มีคู่สถานะที่ชื่อตรง (ชื่อสถานะอาจเปลี่ยน) ⇒ **ยังไม่รู้ ห้ามแสดงเป็น 0** */
  type การ์ดZORT = { orders: number; amount: number; ช่องที่นับ?: string[] } | null
  const [zCards, setZCards] = useState<{ ค้างชำระเงิน?: การ์ดZORT; ค้างโอนสินค้า?: การ์ดZORT } | null | 'ล้ม'>(null)
  useEffect(() => {
    let ยัง = true
    fetch('/api/web/core?cards=1&store=z1').then((r) => r.json())
      .then((d) => { if (ยัง) setZCards(d && typeof d === 'object' && d['การ์ด'] && typeof d['การ์ด'] === 'object' ? d['การ์ด'] : 'ล้ม') })
      .catch(() => { if (ยัง) setZCards('ล้ม') })
    return () => { ยัง = false }
  }, [])
  /* 📊 ของใหม่สำหรับผังเมนู 1 ให้เหมือน ZORT (สเปก ~/claude-shared/สเปก-เมนู1-ภาพรวม.md · 15 ก.ย. 2569)
     🔴 กติกาของใบนี้: **UI ก่อน · ตัวเลขดึงไม่ได้ต้องคงสามสถานะ ห้ามใส่ 0 หรือเลขปลอมให้จอดูเต็ม**
        ⇒ ทุกก้อนข้างล่างเป็น `null` เมื่อ "ยังไม่รู้" และจอต้องเขียนว่ายังดึงไม่ได้ */
  const [months, setMonths] = useState<{ ym: string; orders: number; sales: number }[] | null>(null)
  const [monthsErr, setMonthsErr] = useState('')
  const [whs, setWhs] = useState<{ code: string; name: string; stockValue: number | null }[] | null>(null)
  const [whErr, setWhErr] = useState('')
  const [movers, setMovers] = useState<{ sku: string; name: string; qty: number; amount: number }[] | null>(null)
  /* 🏆 หมวดหมู่ขายดีปีนี้ — ท่อรวมให้ฝั่งเซิร์ฟเวอร์ (gucut-web b0a4aa3 · `by=category`)
     🔴 **ห้ามรวมเองจากรายการรายสินค้า** เพราะรายการนั้นถูกตัดที่ limit ⇒ หางหายแล้วอันดับเพี้ยน
        (ฝั่งท่อกำชับข้อนี้ตรง ๆ) ⇒ จอต้องยิง `by=category` เท่านั้น และเช็ค `applied.by` ก่อนใช้ */
  const [cats, setCats] = useState<{ category: string; qty: number; amount: number; skus: number; orders: number }[] | null>(null)
  const [catsErr, setCatsErr] = useState('')
  const [moversErr, setMoversErr] = useState('')
  /** จำนวนวันของการ์ด "สินค้าเคลื่อนไหว" — ตัวเลือกอยู่ที่ `ช่วงเคลื่อนไหว` (ลอกจาก ZORT) */
  const [moverDays, setMoverDays] = useState(7)
  /** กราฟยอดขายรวม: ชนิด + หน้าต่าง 4 เดือนที่กำลังดู (0 = ล่าสุด · เพิ่มขึ้น = ถอยหลัง) */
  const [trendKind, setTrendKind] = useState<'line' | 'bar'>('line')
  const [trendBack, setTrendBack] = useState(0)
  /** ใบคืนจากลูกค้าในช่วง 30 วัน — `docs` = จำนวนใบ · `unreadable` = ใบที่อ่านเนื้อในไม่ได้
   *  ⚠️ ไม่มี "มูลค่า" ในเส้นนี้ ⇒ **ไม่โชว์ยอดเงิน** ดีกว่าโชว์เลขที่เดาเอา */
  const [returns, setReturns] = useState<{ docs: number; unreadable: number } | null>(null)
  const [factory, setFactory] = useState({ production: 0, pending: 0 })
  const [coreError, setCoreError] = useState('')
  const [sideNote, setSideNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshed, setRefreshed] = useState(new Date())

  const load = useCallback(async () => {
    setLoading(true)
    setCoreError('')
    setSideNote('')

    const d0 = thaiDay(0)
    const [tRes, wRes, sRes, rRes, retRes, sheetRes, pendRes, mRes, whRes, movRes, catRes] = await Promise.allSettled([
      /* 6 ธ.ค. (CEO ใบ 1206-065234 ก): โหมด ZORT = ร้าน z1 (ศีตกาล) ร้านเดียว · รวม VAT · นับใบ Pending · ไม่นับ Voided
         หลักฐาน: 'วันนี้ 723.40' ของ ZORT = ใบ Pending 2 ใบของ z1 (573.40 + 150.00) */
      getJson(`/api/web/core?list=orders&from=${d0}&to=${d0}&limit=1${ร้านZ}`),
      getJson(`/api/web/core?list=orders&from=${thaiDay(6)}&to=${d0}&limit=1${ร้านZ}`),
      getJson(`/api/web/core?list=stock&limit=1`),
      getJson(`/api/web/core?list=orders&from=${thaiDay(30)}&to=${d0}&limit=6`),
      /* 🔴 **เดิมยิง `/api/returns?days=30` แล้วได้ 403 ทุกครั้ง** (เจอ 18 ก.ย. 2569 ตอนไล่ทดลองใช้ทุกจอ)
         เส้น `/api/returns` เป็นรีเลย์ของ**จอรับคืนสินค้า** ที่รับพารามิเตอร์เฉพาะรายการที่อนุญาต
         และ `days` ไม่อยู่ในรายการนั้น ⇒ ตอบ 403 ⇒ การ์ดนี้ขึ้น "—" มาตลอด
         ⚠️ จอไม่ได้โกหก (ขึ้น "—" ไม่ใช่ 0 และมีชื่ออยู่ในรายการเส้นที่ดึงไม่ได้)
            แต่ **ของที่ไม่เคยทำงานเลย ก็คือของที่ไม่มี** ⇒ ต้องแก้ ไม่ใช่ปล่อยให้ขึ้นขีดต่อไป
         ⇒ ย้ายมาใช้ `?returnskus=1&days=` ซึ่งนับ **ใบคืนในช่วงวันจริง** (`docsInRange`)
            และบอกด้วยว่าอ่านไม่ได้กี่ใบ (`unreadable`) ⇒ แยก "ไม่มี" ออกจาก "อ่านไม่ได้" ได้ */
      getJson('/api/web/core?returnskus=1&days=30'),
      getJson('/api/sheets'),
      getJson('/api/web/core?pending=1'),
      /* 24 เดือน — พอสำหรับทั้ง "ยอดปีนี้" และ "เทียบกับปีที่แล้วช่วงเดียวกัน (YTD)" */
      getJson(`/api/web/core?monthly=1&months=24${ร้านZ}`),
      getJson('/api/web/core?list=warehouses'),
      getJson(`/api/web/core?list=topproducts&from=${thaiDay(moverDays - 1)}&to=${d0}&limit=10`),
      /* ยอดตามหมวดของ **ปีนี้** (1 ม.ค. → วันนี้) — ใช้กับการ์ด "หมวดหมู่ขายดีปีนี้" */
      getJson(`/api/web/core?list=topproducts&from=${new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 4)}-01-01&to=${d0}&by=category&limit=100`),
    ])

    if (tRes.status === 'fulfilled') setToday(tRes.value)
    if (wRes.status === 'fulfilled') setWeek(wRes.value)
    if (sRes.status === 'fulfilled') setStock(sRes.value)
    if (rRes.status === 'fulfilled') setRecent(Array.isArray(rRes.value?.rows) ? rRes.value.rows : [])
    // พังไม่ควรทำให้ทั้งหน้าแดง — สองการ์ดนั้นกลับไปเขียนว่า "ยังไม่มีข้อมูล" ตามเดิม
    setPending(pendRes.status === 'fulfilled' ? (pendRes.value as PendingResp) : null)

    // ตัวเลขหลักดึงไม่ได้ = ต้องขึ้นแดง ห้ามปล่อยให้เห็นเลข 0 เฉย ๆ
    const coreFails = [tRes, wRes, sRes, rRes].filter((x) => x.status === 'rejected')
    if (coreFails.length) {
      const first = coreFails[0] as PromiseRejectedResult
      setCoreError(String(first.reason?.message ?? first.reason))
    }

    /* 🔴 แต่ละก้อนล้มแยกกันได้ ⇒ เก็บเหตุผลของตัวเอง **ห้ามให้ก้อนหนึ่งล้มแล้วอีกก้อนเขียนว่า 0** */
    if (mRes.status === 'fulfilled' && Array.isArray(mRes.value?.months)) {
      setMonths(mRes.value.months as { ym: string; orders: number; sales: number }[]); setMonthsErr('')
    } else {
      setMonths(null)
      setMonthsErr(mRes.status === 'rejected' ? String((mRes.reason as Error)?.message ?? mRes.reason) : 'ท่อตอบมาไม่ครบ (ไม่มีรายเดือน)')
    }
    if (whRes.status === 'fulfilled' && Array.isArray(whRes.value?.warehouses)) {
      setWhs(whRes.value.warehouses as { code: string; name: string; stockValue: number | null }[]); setWhErr('')
    } else {
      setWhs(null)
      setWhErr(whRes.status === 'rejected' ? String((whRes.reason as Error)?.message ?? whRes.reason) : 'ท่อตอบมาไม่ครบ (ไม่มีรายชื่อคลัง)')
    }
    if (movRes.status === 'fulfilled' && Array.isArray(movRes.value?.items)) {
      setMovers(movRes.value.items as { sku: string; name: string; qty: number; amount: number }[]); setMoversErr('')
    } else {
      setMovers(null)
      setMoversErr(movRes.status === 'rejected' ? String((movRes.reason as Error)?.message ?? movRes.reason) : 'ท่อตอบมาไม่ครบ (ไม่มีรายการสินค้า)')
    }

    /* 🔴 **ด่าน `applied.by`** — ถ้าท่อไม่ได้รวมตามหมวดให้จริง (รุ่นเก่า/พารามิเตอร์ตก)
       ต้องถือว่า "ยังไม่รู้" ไม่ใช่เอา items ที่เป็นรายสินค้ามาโชว์เป็นหมวด */
    if (catRes.status === 'fulfilled' && catRes.value?.applied?.by === 'category' && Array.isArray(catRes.value?.items)) {
      setCats(catRes.value.items as { category: string; qty: number; amount: number; skus: number; orders: number }[])
      setCatsErr('')
    } else {
      setCats(null)
      setCatsErr(catRes.status === 'rejected'
        ? String((catRes.reason as Error)?.message ?? catRes.reason)
        : 'ท่อไม่ได้รวมตามหมวดให้ (applied.by ไม่ใช่ category)')
    }

    if (retRes.status === 'fulfilled' && typeof retRes.value?.docsInRange === 'number') {
      setReturns({
        docs: Number(retRes.value.docsInRange),
        unreadable: Number(retRes.value?.unreadable ?? 0),
      })
    } else {
      /* ⚠️ ท่อไม่ส่ง `docsInRange` = **ยังไม่รู้** ⇒ ปล่อย null ให้การ์ดขึ้น "—" ไม่ใช่ 0 */
      setReturns(null)
    }
    if (sheetRes.status === 'fulfilled' && Array.isArray(sheetRes.value?.orders)) {
      const orders = sheetRes.value.orders as Array<{ status: string }>
      setFactory({
        production: orders.filter((o) => o.status === 'production').length,
        pending: orders.filter((o) => o.status === 'pending' || o.status === 'deposit').length,
      })
    }
    // สองใบนี้พังไม่ควรทำให้ทั้งหน้าแดง แต่ต้องบอกว่าใบไหนไม่มีข้อมูล
    const side = [
      retRes.status === 'rejected' ? 'สินค้าตีกลับ' : '',
      sheetRes.status === 'rejected' ? 'การสั่งของกับโรงงาน' : '',
    ].filter(Boolean)
    if (side.length) setSideNote(`ดึงไม่ได้ตอนนี้: ${side.join(' · ')}`)

    setLoading(false)
    setRefreshed(new Date())
  }, [moverDays])

  useEffect(() => { load() }, [load])

  /* ── ค่าที่คิดจากยอดรายเดือน — **ไม่รู้ต้องเป็น null ไม่ใช่ 0** ──────────────
     🔴 ทั้งสามค่านี้คิดจากก้อนเดียว (`monthly=1`) ⇒ ถ้าก้อนนั้นดึงไม่ได้ ทุกค่าต้องเป็น "ยังไม่รู้" พร้อมกัน
        ห้ามให้ค่าใดค่าหนึ่งกลายเป็น 0 เพราะ 0 แปลว่า "ขายไม่ได้เลย" ซึ่งคนละเรื่องกับ "ยังไม่รู้" */
  const nowTh = new Date(Date.now() + 7 * 3600e3)
  const thisYm = `${nowTh.getUTCFullYear()}-${String(nowTh.getUTCMonth() + 1).padStart(2, '0')}`
  const TH_M = ['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
  /* ป้ายเดือนแบบ ZORT: "(ก.ย./2569)" — ปีเป็น พ.ศ. */
  const thisMonthLabel = `(${TH_M[nowTh.getUTCMonth() + 1]}/${nowTh.getUTCFullYear() + 543})`
  const monthSales = months ? (months.find((m) => m.ym === thisYm)?.sales ?? 0) : null
  const thisYear = String(nowTh.getUTCFullYear())
  const yearSales = months
    ? months.filter((m) => m.ym.startsWith(thisYear)).reduce((a, m) => a + (Number(m.sales) || 0), 0)
    : null
  /* YTD: ปีนี้ตั้งแต่ ม.ค. ถึงเดือนนี้ เทียบกับ **ช่วงเดือนเดียวกันของปีที่แล้ว**
     ⚠️ ถ้ากระจกยังไม่มีเดือนของปีที่แล้วครบช่วงนั้น ⇒ คืน null ("ยังเทียบไม่ได้") ไม่ใช่ 0% */
  const ytd = (() => {
    if (!months) return null
    const lastYear = String(nowTh.getUTCFullYear() - 1)
    const upto = nowTh.getUTCMonth() + 1
    const inRange = (ym: string, y: string) => ym.startsWith(y) && Number(ym.slice(5, 7)) <= upto
    const prevMonths = months.filter((m) => inRange(m.ym, lastYear))
    if (prevMonths.length < upto) return null
    const prev = prevMonths.reduce((a, m) => a + (Number(m.sales) || 0), 0)
    if (!prev) return null
    const cur = months.filter((m) => inRange(m.ym, thisYear)).reduce((a, m) => a + (Number(m.sales) || 0), 0)
    return ((cur - prev) / prev) * 100
  })()
  /** หมวดที่ขายดีที่สุดปีนี้ — ท่อเรียงตาม amount มาให้แล้ว แต่ **ไม่พึ่งลำดับของท่อ** หาเองอีกชั้น
   *  (ถ้าวันหนึ่งท่อเปลี่ยนการเรียง การ์ดนี้จะยังถูก) */
  const topCat = cats && cats.length
    ? cats.reduce((a, b) => ((Number(b.amount) || 0) > (Number(a.amount) || 0) ? b : a))
    : null

  /* หน้าต่างกราฟ 4 เดือนแบบ ZORT · เรียงเก่า→ใหม่ · `trendBack` = ถอยไปกี่เดือน
     (ส้มกด ZORT /Dashboard/Main 21 ธ.ค. dmain_1/2: ก.ย.–ธ.ค. → ส.ค.–พ.ย. → ก.ค.–ต.ค. = เลื่อนทีละ 1 เดือน แสดง 4 เดือนเสมอ) */
  const trendWindow = (() => {
    if (!months || months.length === 0) return [] as { ym: string; sales: number }[]
    const asc = [...months].sort((a, b) => a.ym.localeCompare(b.ym))
    const end = Math.max(4, asc.length - trendBack)
    return asc.slice(Math.max(0, end - 4), end)
  })()

  /* 🔑 **ช่วงที่ส่งให้ `?costsince=1` ต้องเป็นช่วงที่กราฟกำลังโชว์จริง** ไม่ใช่ทั้งประวัติร้าน
     (ฝั่งท่อถอนเกณฑ์เดิมของตัวเองเพราะคิดจากทั้งกระจก 98,916 บรรทัด ⇒ เกณฑ์แบบนั้นไม่มีวันถึง)
     คำถามของจอคือ "ช่วงที่ฉันกำลังโชว์ มีต้นทุนครอบพอไหม" */
  const ช่วงกราฟ = trendWindow.length > 0
    ? { from: `${trendWindow[0].ym}-01`, to: เดือนสุดท้าย(trendWindow[trendWindow.length - 1].ym) }
    : { from: null, to: null }
  const ประตูกำไร = useประตูกำไร(ช่วงกราฟ.from, ช่วงกราฟ.to)

  /* 💵 เงิน "ได้เข้าจริง" ของสองการ์ด — ตัวอ่านอยู่ที่ `lib/sales-tabs.ts` ที่เดียว
     (จอขายใช้ตัวเดียวกัน ⇒ สองจอจะไม่ตีความคำว่า "จ่ายแล้ว" คนละแบบ) */
  const เงินวันนี้ = อ่านเงินตามการชำระ({
    byPayStatusFiltered: today?.byPayStatusFiltered ?? null,
    totalPaidAmountByPay: today?.totalPaidAmountByPay,
    totalUnpaidAmountByPay: today?.totalUnpaidAmountByPay,
    totalPaidAmount: today?.totalPaidAmount,
    totalUnpaidAmount: today?.totalUnpaidAmount,
  })
  const เงิน7วัน = อ่านเงินตามการชำระ({
    byPayStatusFiltered: week?.byPayStatusFiltered ?? null,
    totalPaidAmountByPay: week?.totalPaidAmountByPay,
    totalUnpaidAmountByPay: week?.totalUnpaidAmountByPay,
    totalPaidAmount: week?.totalPaidAmount,
    totalUnpaidAmount: week?.totalUnpaidAmount,
  })
  const skip = today?.skip || week?.skip || stock?.skip
  /** ชื่อร้านที่มีบิลในช่วงที่ดึงมา — อ่านจากท่อ ไม่นับเอง ไม่เขียนตายตัว */
  const storeNames = (() => {
    const list = week?.stores ?? today?.stores ?? []
    if (!Array.isArray(list) || list.length === 0) return ''
    return `${list.length} ร้าน (${list.map((s2) => s2.name || s2.source).join(' · ')})`
  })()

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'space-y-[30px] md:pb-[54px]' : 'space-y-4 md:space-y-5'}`}>{/* 28 ธ.ค. ภาพ z15: การ์ดท้ายถึงบรรทัด Copyright ZORT 99 · เรา 69 ⇒ ท้ายหน้า +30 */}{/* 5 ธ.ค. ภาพ ZORT /Dashboard/Main: การ์ดห่างกัน 30 ทุกทิศ */}
      <PageHead
        /* 🎯 โหมดเหมือน ZORT: ชื่อหัวจอ "ภาพรวม" ตามเมนู ZORT · บรรทัดสรุปเหลือ "รวม N ร้าน" (บอกว่าทำไมเลขต่างจาก ZORT ที่ดูทีละร้าน — ไม่ซ่อน) + ⓘ */
        title={เหมือนZORT ? 'ภาพรวม' : 'ภาพรวมร้าน'}
        /* 📐 1 ธ.ค. 19:xx: โหมด ZORT ย้าย 'รวม N ร้าน ⓘ' ขึ้นไปท้ายแถวหัวจอ (ช่อง actions — ZORT จอนี้ไม่มีปุ่ม) ⇒ การ์ดไม่ถูกดันลง · ยังเห็นบนจอ ไม่ซ่อน */
        summary={เหมือนZORT ? undefined : (
          <span suppressHydrationWarning>
            {/* 🔴 **ห้ามเขียนจำนวนร้านตายตัว** — ท่อส่งรายชื่อร้านที่มีบิลจริงในช่วงนั้นมาให้
                วันที่มีร้านที่สาม ป้ายนี้เปลี่ยนตามเอง · และช่วงที่ร้านไหนไม่มีบิล ก็จะไม่ถูกนับ
                (เดิมเขียนว่า "รวมทั้ง 2 ร้าน" ซึ่งถูกวันนี้ แต่เป็นข้อความที่จะโกหกวันหนึ่ง) */}
            ตัวเลขจากคลังของเราเอง (ไม่ได้ยิง ZORT)
            {storeNames && <> · <b>รวม {storeNames}</b></>}
            {' · '}อัพเดต {refreshed.toLocaleTimeString('th-TH')}
          </span>
        )}
        /* 📐 โหมดเหมือน ZORT: ZORT /Dashboard/Main ไม่มีปุ่มรีเฟรช (จอรายงานอื่นถอดไปตั้งแต่ 16 ต.ค. 2569) ⇒ ไม่วาด · โหลดใหม่ด้วยการเปิดหน้าใหม่ได้เหมือน ZORT */
        actions={เหมือนZORT ? (
          /* 📐 28 ธ.ค. (ภาพ z15): แถบเตือนดันสต็อกย้ายขึ้นมาอยู่ใต้บรรทัดนี้ในแถวหัวจอ (ตัวแดงชิดขวา) — เดิมเป็นกล่องเต็มแถวดันการ์ดลง 70px
             -mb ชดเชยบรรทัดที่สอง ⇒ การ์ดแถวแรกอยู่ที่เดิมตาม ZORT · คำเตือนยังเห็นก่อนการ์ดเหมือนเดิม */
          <div className="flex flex-col items-end -mb-[12px]">
          <span suppressHydrationWarning data-zone-ink="รวม N ร้าน ของเรา (บอกเหตุเลขต่างจาก ZORT ที่ดูทีละร้าน)" className="cursor-help font-['Kanit','Boon',sans-serif] text-[14px] text-[#868e96]"
            title={`ตัวเลขจากคลังของเราเอง (ไม่ได้ยิง ZORT) · อัพเดต ${refreshed.toLocaleTimeString('th-TH')}`}>
            {/* 6 ธ.ค.: 'รวม N ร้าน' ย้ายไปโหมดของเรา · โหมด ZORT ดู z1 ร้านเดียว — คงบรรทัดบอกว่าเดือน/ปียังต่างจาก ZORT
                (ZORT ตัดใบ Pending บางกลุ่มที่ยังไม่รู้กติกา · CEO ใบ 1206-065234) */}
            <span data-zone-ink="บรรทัดบอกเหตุเลขต่าง ZORT (CEO 1206-065234)">ร้านศีตกาล (z1) · ยอดเดือน/ปียังต่างจาก ZORT (กติกาใบรอดำเนินการของ ZORT ยังไม่รู้) </span><span className="text-gray-400">ⓘ</span>
          </span>
          <StockPushAlert ในหัวจอ />
          </div>
        ) :
          <BtnGhost onClick={load} disabled={loading}>
            {loading ? 'กำลังโหลด…' : 'รีเฟรช'}
          </BtnGhost>
        }
      />

      {/* 🚨 ดันสต็อกไปแพลตฟอร์มหยุด — ใต้หัวจอทันที (คำเตือนที่ต้องเลื่อนถึงเห็นคือวางผิดที่) · ดึงครั้งเดียว ไม่ poll */}
      {!เหมือนZORT && <StockPushAlert />}

      {loading && <LoadingState />}

      {coreError && (
        <ErrorBox title="ดึงตัวเลขจากคลังของเราไม่ได้">
          {coreError}
          <span className="block mt-1 text-[12.5px]">
            ตัวเลขด้านล่างจึงยังไม่ใช่ของจริง — อย่าเพิ่งเอาไปตัดสินใจ
          </span>
        </ErrorBox>
      )}
      {!coreError && skip && (
        <Card><p className="text-[12.5px] text-gray-500">⏳ {skip}</p></Card>
      )}
      {sideNote && (
        <p className="text-[12.5px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
          ⚠️ {sideNote}
        </p>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          ผังเมนู 1 "ภาพรวม" — **เรียงตาม ZORT ทุกแถว** (สเปก ~/claude-shared/สเปก-เมนู1-ภาพรวม.md)
            แถว 1: ยอดขายวันนี้ · ยอดขายเดือนนี้ · ยอดขายรวมทั้งปี
            แถว 2: หมวดหมู่ขายดีปีนี้ · เปรียบเทียบยอดขาย YTD
            แถว 3: กราฟยอดขายรวม · กราฟวงกลมมูลค่าคงเหลือรายคลัง
            แถว 4: สินค้าเคลื่อนไหวย้อนหลัง N วัน
          ⚠️ ของเดิมที่ ZORT ไม่มี **ไม่ได้ลบ** — ย้ายลงใต้ผังนี้ทั้งหมด (กฎในใบ)
          ═══════════════════════════════════════════════════════════════════ */}
      <div className={`grid grid-cols-1 md:grid-cols-3 ${เหมือนZORT ? 'gap-[30px] !mt-[28px]' : 'gap-3'}`}>
        <ZortBigCard
          icon="🛒" label="ยอดขายวันนี้ (บาท)"
          value={coreError ? undefined : เงินการ์ด(เหมือนZORT ? today?.totalAmount /* ZORT นับใบ Pending ด้วย (ยืนยันจาก 723.40) */ : (เงินวันนี้.จ่ายแล้ว ?? today?.totalAmount))}
          unknown={coreError ? 'ดึงยอดวันนี้ไม่ได้ — ยังไม่รู้ว่าวันนี้ขายได้เท่าไหร่' : undefined}
        />
        <ZortBigCard
          icon="📅" label={`ยอดขายเดือนนี้ ${thisMonthLabel} (บาท)`}
          value={monthSales !== null ? เงินการ์ด(monthSales) : undefined}
          unknown={monthSales === null ? `ยังดึงยอดรายเดือนไม่ได้${monthsErr ? ` (${monthsErr})` : ''}` : undefined}
        />
        <ZortBigCard
          icon="📈" label="ยอดขายรวมทั้งปี (บาท)"
          value={yearSales !== null ? เงินการ์ด(yearSales) : undefined}
          unknown={yearSales === null ? `ยังดึงยอดรายเดือนไม่ได้${monthsErr ? ` (${monthsErr})` : ''}` : undefined}
        />
      </div>

      <div className={`grid grid-cols-1 md:grid-cols-2 ${เหมือนZORT ? 'gap-[30px]' : 'gap-3'}`}>
        {/* 🔴 หมวดหมู่ขายดี — **ยังทำไม่ได้จริง** ไม่ใช่แค่ยังไม่ได้ทำจอ
            ยิงตรวจเอง 15 ก.ย. 2569: `list=topproducts` ส่งมาแค่ sku · name · qty · amount
            และ `list=stock` ก็ไม่ส่งหมวดหมู่รายตัว (กรองด้วย `category=` ได้ แต่ไม่คืนค่ามา)
            ⇒ เขียนว่ารออะไรอยู่ **ห้ามเดาหมวดจากชื่อสินค้า** (เดาแล้วจะดูน่าเชื่อและผิดเงียบ ๆ) */}
        {/* 🏆 หมวดหมู่ขายดีปีนี้ — ท่อรวมมาให้แล้ว (b0a4aa3) ⇒ การ์ดนี้ขึ้นของจริงแล้ว
               ⚠️ กองที่ยังไม่จัดหมวดของ ZORT ก็เป็นหมวดหนึ่งเหมือนกัน **โชว์ตามจริง ห้ามซ่อน**
                  (ฝั่งท่อกำชับ · ของจริงมันติดอันดับ 4 ด้วยซ้ำ) */}
        <ZortBigCard
          icon="🏆" label="หมวดหมู่ขายดีปีนี้"
          value={topCat ? topCat.category : undefined}
          unknown={topCat ? undefined : (cats ? 'ปีนี้ยังไม่มียอดขายให้จัดอันดับ' : `ยังดึงยอดตามหมวดไม่ได้${catsErr ? ` (${catsErr})` : ''}`)}
        />
        <ZortBigCard
          icon="🔁" label="เปรียบเทียบยอดขาย ตั้งแต่ต้นปี (YTD)"
          value={ytd !== null ? `${ytd > 0 ? '+' : ''}${ytd.toFixed(2)}%` : undefined}
          tone={ytd !== null ? (ytd < 0 ? 'red' : 'green') : undefined}
          unknown={ytd === null
            ? (months ? 'ยังเทียบไม่ได้ — กระจกยังไม่มีเดือนเดียวกันของปีที่แล้วครบ' : 'ยังดึงยอดรายเดือนไม่ได้')
            : undefined}
        />
      </div>

      <div className={`grid grid-cols-1 lg:grid-cols-2 ${เหมือนZORT ? 'gap-[30px]' : 'gap-3'}`}>
        <Card className={เหมือนZORT ? 'min-h-[428px]' : ''}>
          <div className="flex items-center justify-between gap-2 mb-1">
            {/* โหมดเหมือน ZORT: หัวการ์ดบรรทัดเดียว (เดิมสอง dropdown บีบจน "ยอด / ขายรวม" ตกสองบรรทัด — เห็นในภาพ 19 ต.ค. 2569) */}
            {เหมือนZORT ? <div className="shrink-0"><ZortCardTitle รูป="฿">ยอดขายรวม</ZortCardTitle></div> : (
            <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-violet-50 flex items-center justify-center text-[14px]">📈</span>
              ยอดขายรวม
            </p>)}
            {/* 🔴 **ZORT มีสอง dropdown ตรงนี้ ไม่ใช่หนึ่ง** — อ่าน DOM สด `/Dashboard/Main` 4 ต.ค. 2569
                ① ชุดตัวเลข: **ยอดขายรวม · กำไรจากการขาย · กำไรรวม**
                ② การแบ่ง:   **ยอดขายรวม · ยอดขายตามหมวดหมู่**
                เดิมจอนี้มีแต่ ② ⇒ คนเทียบสองจอแล้วไม่เห็นเลยว่า ZORT ดู "กำไร" ได้
                ⚠️ จอยอดขาย `/sales` ของเรามีครบสองอันอยู่แล้ว ⇒ จอภาพรวมต้องใช้ถ้อยคำเดียวกัน
                   ไม่งั้นสองจอของเราเองเรียกของเดียวกันคนละชื่อ */}
            <select className={เหมือนZORT ? 'text-[12px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[155px]' : 'text-[12.5px] border border-gray-300 rounded px-2 py-1 bg-white text-gray-700 max-w-full min-w-0'}
              value="sales" onChange={() => { /* มีชุดเดียวที่ทำได้จริง */ }}
              /* 🔴 **เหตุผลต้องเจาะจงว่าขาดอะไร ไม่ใช่ "ยังไม่มีต้นทุน" เฉย ๆ**
                 ยิงท่อตรวจเอง 4 ต.ค. 2569: `list=stock` ส่งช่อง `buy` (ราคาซื้อ) มา**รายสินค้าจริง**
                 ⇒ พูดว่า "ไม่มีต้นทุน" **ไม่ถูก** และทำให้คนเลิกหาทางทำ
                 ที่ขาดจริงคือสองข้อ:
                   ① `buy` เป็น **ราคาซื้อ ณ วันนี้** ไม่ใช่ต้นทุนตอนที่ขายใบนั้นไป
                      ⇒ ของที่ราคาเปลี่ยนระหว่างปี กำไรจะเพี้ยนและไม่มีอะไรฟ้อง
                   ② ยอดขายมาจาก `topproducts` · ต้นทุนมาจากภาพถ่าย `stock` = **คนละแหล่ง**
                      ⇒ เอามาหารกันตรง ๆ คือเลขสองชุดมาวางคู่กัน (กฎข้อ 4 ใน CLAUDE.md)
                 ⇒ ต้องให้บัญชีของร้านตัดสินนิยามก่อน (ต้นทุนเฉลี่ย / FIFO / ราคาซื้อล่าสุด) */
              title="ท่อส่งราคาซื้อรายสินค้ามาแล้ว (ช่อง buy) แต่เป็นราคา ณ วันนี้ ไม่ใช่ต้นทุนตอนขาย และมาจากคนละแหล่งกับยอดขาย ⇒ ต้องให้บัญชีร้านตัดสินนิยามต้นทุนก่อน">
              <option value="sales">ยอดขายรวม</option>
              {/* 🔑 **ธงมาจากท่อ จอไม่เทียบเกณฑ์เอง** (สัญญา `?costsince=1` · 5 ต.ค. 2569)
                     ท่อส่ง `ถึงเกณฑ์ยอดรวมไหม` มาให้ ⇒ ถ้าวันหน้าเปลี่ยนเกณฑ์
                     สองจอของเราจะไม่บอกคนละอย่าง (ฝั่งท่อมีด่านกันไว้ว่า core.mjs ห้ามมี `>= 95`)
                  ⚠️ ปิดอยู่มีได้ **หกเหตุ** และต้องอ่านออกว่าเหตุไหน ⇒ ป้ายสร้างจากสภาพ ไม่เขียนตาย */}
              {/* 🔴 ตรวจ4 21 ธ.ค. 2569: ท่อตอบ "ถึงเกณฑ์" แล้วตัวเลือกเปิด แต่จอนี้ **ไม่มีโค้ดคิดกำไร**
                     (value ตายตัว "sales" · onChange ว่าง ⇒ เลือกแล้วเด้งกลับ เลขไม่เปลี่ยน = ปุ่มหลอก)
                     ⇒ ปิดไว้เสมอ (เทา) จนกว่าจะมีเส้นรวมกำไร · แบบเดียวกับ /sales (8896dffb) · ห้ามใส่เลขเอง */}
              <option value="gp" disabled>
                กำไรจากการขาย{` (${เปิดยอดรวมได้(ประตูกำไร) ? 'จอยังไม่ได้ทำ' : ป้ายสั้น(ประตูกำไร)})`}
              </option>
              <option value="np" disabled>
                กำไรรวม{` (${เปิดยอดรวมได้(ประตูกำไร) ? 'จอยังไม่ได้ทำ' : ป้ายสั้น(ประตูกำไร)})`}
              </option>
            </select>
            {/* 📐 ภาพ ZORT 30 พ.ย. 2569 เหลือกล่องเดียว ⇒ โหมดเหมือน ZORT ซ่อนกล่องที่สอง (ยังกดดูหลัง ⓘ ได้) */}
            <select className={`text-[12.5px] border border-gray-300 rounded px-2 py-1 bg-white text-gray-700 max-w-full min-w-0 ${เหมือนZORT ? 'zort-note-inline' : ''}`}
              value="total" onChange={() => { /* มีชนิดเดียวที่ทำได้จริง */ }}
              title="ท่อรวมยอดตามหมวดให้ได้แล้ว แต่จอนี้ยังไม่ได้ทำมุมมองรายหมวด">
              <option value="total">ยอดขายรวม</option>
              {/* ท่อรวมตามหมวดได้แล้ว (b0a4aa3) — ที่ขาดคือกราฟรายหมวดบนจอ ⇒ เขียนตามจริง */}
              <option value="cat" disabled>ยอดขายตามหมวดหมู่ (ท่อพร้อมแล้ว · จอยังไม่ได้ทำ)</option>
            </select>
          </div>
          {/* บรรทัดเหตุที่ **มองเห็น** — ตัวเลือกที่ปิดไว้ hover ยาก และบนมือถือ hover ไม่ได้เลย
              ⇒ ถ้าเหตุอยู่แต่ใน title คนจะอ่านว่า "ระบบเราทำกำไรไม่ได้" ซึ่งไม่จริง */}
          <div className={เหมือนZORT ? 'zort-note' : undefined}><CostStateNote ประตู={ประตูกำไร}
            ช่วง={ช่วงกราฟ.from ? `${thaiDate(ช่วงกราฟ.from)} – ${thaiDate(ช่วงกราฟ.to!)}` : undefined} /></div>
          {/* 🔴 ไม่มีข้อมูล ⇒ **วาดกรอบไว้** พร้อมข้อความ ห้ามซ่อนกราฟ (กติกาในใบ) */}
          {trendWindow.length > 0
            ? <MonthTrend data={trendWindow} kind={trendKind} />
            : (
              <div className="h-[170px] border border-dashed border-gray-300 rounded-md flex items-center justify-center text-center px-4">
                <p className="text-[12.5px] text-amber-800">
                  ⚠️ <b>ยังดึงข้อมูลกราฟไม่ได้</b>{monthsErr ? ` — ${monthsErr}` : ''}
                  <br /><span className="text-gray-500">กรอบนี้ค้างไว้ให้เห็นว่ากราฟอยู่ตรงนี้ ไม่ได้หายไป</span>
                </p>
              </div>
            )}
          {/* 📐 20 ธ.ค. VH1670: โหมด ZORT ไม่มีระยะ mt-2 ⇒ ไอคอนกราฟขึ้นมาที่ y~764 (ZORT 762) · การ์ดยอดขายสูง 428 เท่าภาพ 01.png (เดิม 430) */}
          <div className={`flex items-center justify-between gap-2 ${เหมือนZORT ? '' : 'mt-2'}`}>
            <div className="flex items-center gap-1">
              {([['line', '📈'], ['bar', '📊']] as const).map(([k, icon]) => (
                <button key={k} type="button" onClick={() => setTrendKind(k)} aria-pressed={trendKind === k}
                  className={เหมือนZORT ? `w-7 h-7 ${trendKind === k ? '' : 'opacity-40 hover:opacity-70'}` : `text-[12.5px] w-7 h-7 rounded border ${
                    trendKind === k ? 'bg-violet-50 border-violet-400' : 'bg-white border-gray-300 hover:bg-gray-50'}`}>
                  {icon}
                </button>
              ))}
            </div>
            {/* ปุ่ม ‹ › เลื่อนช่วง 4 เดือนทีละ 1 เดือน — ปิดปุ่มเมื่อเลื่อนต่อไม่ได้ ไม่ใช่กดแล้วเงียบ */}
            <div className="flex items-center gap-1 text-[12.5px] text-gray-600">
              <button type="button" onClick={() => setTrendBack((v) => v + 1)}
                disabled={!months || trendBack + 4 >= months.length}
                className={เหมือนZORT ? 'w-7 h-7 text-gray-500 disabled:opacity-40' : 'w-7 h-7 rounded border border-gray-300 bg-white disabled:opacity-40'}>‹</button>
              <span className={เหมือนZORT ? 'zort-note-inline' : undefined}>{trendWindow.length ? `${trendWindow[0].ym} – ${trendWindow[trendWindow.length - 1].ym}` : '—'}</span>
              <button type="button" onClick={() => setTrendBack((v) => Math.max(0, v - 1))}
                disabled={trendBack === 0}
                className={เหมือนZORT ? 'w-7 h-7 text-gray-500 disabled:opacity-40' : 'w-7 h-7 rounded border border-gray-300 bg-white disabled:opacity-40'}>›</button>
            </div>
          </div>
        </Card>

        <Card className={เหมือนZORT ? 'min-h-[428px]' : ''}>
          <div className="flex items-center justify-between gap-2 mb-2">
            {เหมือนZORT ? <ZortCardTitle รูป="▦">มูลค่าสินค้าคงเหลือรายคลัง</ZortCardTitle> : (
            <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-violet-50 flex items-center justify-center text-[14px]">📦</span>
              มูลค่าสินค้าคงเหลือรายคลัง
            </p>)}
            <select className={เหมือนZORT ? 'text-[12px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[108px]' : 'text-[12.5px] border border-gray-300 rounded px-2 py-1 bg-white text-gray-700 max-w-full min-w-0'}
              value="wh" onChange={() => { /* มีแบบเดียวที่ทำได้จริง */ }}
              title="ZORT เลือกได้หลายแบบ ของเรามีรายคลังแบบเดียว">
              <option value="wh">รายคลัง</option>
              <option value="cat" disabled>รายหมวดหมู่ (ยังไม่มี)</option>
            </select>
          </div>
          {whs
            ? <WarehousePie rows={whs} />
            : (
              <div className="h-[140px] border border-dashed border-gray-300 rounded-md flex items-center justify-center text-center px-4">
                <p className="text-[12.5px] text-amber-800">
                  ⚠️ <b>ยังดึงมูลค่าคงเหลือรายคลังไม่ได้</b>{whErr ? ` — ${whErr}` : ''}
                </p>
              </div>
            )}
        </Card>
      </div>

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-2 px-4 md:px-5 pt-4">
          {เหมือนZORT ? <div className="mr-auto"><ZortCardTitle รูป="📊">สินค้าเคลื่อนไหวย้อนหลัง {ป้ายช่วงเคลื่อนไหว(moverDays)}</ZortCardTitle></div> : (
          <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2 mr-auto">
            <span className="w-7 h-7 rounded-full bg-violet-50 flex items-center justify-center text-[14px]">📊</span>
            สินค้าเคลื่อนไหวย้อนหลัง {ป้ายช่วงเคลื่อนไหว(moverDays)}
          </p>)}
          <select
            value={moverDays}
            onChange={(e) => setMoverDays(Number(e.target.value))}
            className={เหมือนZORT ? 'text-[12px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[155px]' : 'text-[12.5px] border border-gray-300 rounded px-2 py-1.5 bg-white text-gray-700'}
          >
            {/* 🔴 ตัวเลือกต้องตรง ZORT เป๊ะ — อ่าน DOM สด 4 ต.ค. 2569: select `movementtype`
                   ของ /Dashboard/Main มี **วันนี้ · 7 วัน · 1 เดือน · 3 เดือน** (เรียงนี้)
                   เดิมของเราเป็น 7/15/30 วัน ⇒ ไม่มี "วันนี้" และ "3 เดือน" เลย
                   ⚠️ **15 วันเป็นของเราเกิน** — ย้ายไว้ท้ายรายการ ไม่ลบ (กฎของที่เรามีเกิน) */}
            {ช่วงเคลื่อนไหว.map((ช) => <option key={ช.วัน} value={ช.วัน}>{ช.ป้าย}</option>)}
          </select>
        </div>
        {/* ⚠️ "เคลื่อนไหว" ของจอนี้ = **ขายออก** เท่านั้น (มาจากยอดขายรายสินค้า)
               ยังไม่รวมรับเข้า/ปรับ ⇒ เขียนไว้ ไม่ให้คนอ่านเหมาว่าเป็นทุกความเคลื่อนไหว */}
        {/* 📐 1 ธ.ค.: โหมด ZORT สองบรรทัดหมายเหตุนี้ (หมายเหตุล้วน) อยู่หลังปุ่ม ⓘ ลอย — ไม่ลบ · โหมดปกติเหมือนเดิม */}
        {/* ตรวจ 19:24 P3: บรรทัด 'นับจากยอดขาย ยังไม่รวมรับเข้า/ปรับยอด' ต้องเห็นเสมอ (หัวการ์ดเขียนแค่ 'เคลื่อนไหว') · ซ่อนหลัง ⓘ เฉพาะรายชื่อคอลัมน์ที่ขาด */}
        {เหมือนZORT ? <MovementZ days={moverDays} /> : (<>
        <p className="text-[11.5px] text-gray-400 px-4 md:px-5 pt-1">
          นับจาก<b>ยอดขายรายสินค้า</b>ในช่วงที่เลือก — ยังไม่รวมรับเข้า/ปรับยอด
        </p>
        {/* 🔴 **บอกให้ครบว่า ZORT มีอะไรที่ตารางนี้ไม่มี และติดที่ไหน** (14 ต.ค. 2569 · งานลอก ZORT 100%)
            ของเดิมเขียนแค่ "ยังไม่รวมรับเข้า/ปรับยอด" ⇒ อ่านเหมือน *ตัวเลือกของเรา*
            ทั้งที่ของจริงคือ **ท่อให้ไม่ได้**: `list=topproducts` ส่งแต่ยอดขายออก ·
            `list=stockcard` ต้องระบุ sku ทีละตัว ⇒ ทำตารางทั้งคลังไม่ได้ (เทียบ-zort.md แถว 2 ของตารางที่ติดท่อ)
            ⇒ คนเทียบผังต้องอ่านได้ว่า **ขาดเพราะข้อมูลยังมาไม่ถึง ไม่ใช่เพราะเราเลือกไม่ทำ**
         ⚠️ รายชื่อนี้คือ **ที่จดไว้ว่าขาด** ไม่ใช่รายชื่อคอลัมน์ทั้งหมดของ ZORT ตารางนี้
            (ยังไม่เคยจดครบ ⇒ ห้ามอ่านว่า "นอกจากนี้ตรงกันหมด" — ไม่รู้ ไม่ใช่ตรงกัน) */}
        <div className={เหมือนZORT ? 'zort-note' : ''}>
        <p className="text-[11.5px] text-amber-800 px-4 md:px-5 pt-1 leading-relaxed">
          ⚠️ <b>คอลัมน์ที่ ZORT มีแต่ตารางนี้ยังไม่มี</b> (จดไว้ 5 ต.ค. 2569):{' '}
          <b>{['เข้า', 'ราคาซื้อรวม', 'เปลี่ยนแปลง', 'คงเหลือ'].join(' · ')}</b>
          <span className="block text-amber-700/80">
            ติดที่ <b>ท่อ</b>: เส้นที่ให้ตารางนี้ส่งมาแต่<b>ยอดขายออก</b> ·
            การ์ดสต็อกของท่อต้องถามทีละรหัส ⇒ ทำตารางทั้งคลังไม่ได้
            {' '}· <b>ขาดเพราะข้อมูลยังมาไม่ถึง ไม่ใช่เพราะเลือกไม่ทำ</b>
            {' '}· ยังไม่เคยจดรายชื่อคอลัมน์ทั้งหมดของจอเขา ⇒ นอกรายการนี้ <b>ยังไม่รู้ว่าตรงกันไหม</b>
          </span>
        </p>
        </div>
        <div className="px-4 md:px-5 pb-4 pt-2">
          {moversErr && !movers && (
            <p className="text-[12.5px] text-amber-800">⚠️ <b>ยังดึงข้อมูลไม่ได้</b> — {moversErr}</p>
          )}
          {movers && movers.length === 0 && (
            <p className="text-[12.5px] text-gray-500">ช่วง{ป้ายช่วงเคลื่อนไหว(moverDays)}นี้ยังไม่มีสินค้าที่ขายออก</p>
          )}
          {movers && movers.length > 0 && (
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-gray-500 border-b border-gray-200">
                  <th className="text-left font-medium py-1.5">รหัสสินค้า</th>
                  {/* ZORT เขียน "ชื่อสินค้า" — ลอกตรงตัว (ใบ เทียบ-zort.md แถว 1 · งานลอก 100%) */}
                  <th className="text-left font-medium">ชื่อสินค้า</th>
                  <th className="text-right font-medium">จำนวน</th>
                  <th className="text-right font-medium">ยอดขาย (บาท)</th>
                </tr>
              </thead>
              <tbody>
                {movers.map((m) => (
                  <tr key={m.sku} className="border-b border-gray-100 last:border-0">
                    <td className="py-1.5 text-blue-600 whitespace-nowrap">{m.sku}</td>
                    <td className="text-gray-700">{m.name}</td>
                    <td className="text-right text-gray-700">{fmtNum(m.qty)}</td>
                    <td className="text-right text-gray-700">{fmtMoney(m.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        </>)}
      </Card>

      {/* 📐 5 ธ.ค. โหมด ZORT: ก้อนของที่เรามีเกิน ZORT ทั้งหมดอยู่หลัง ⓘ (กติกาทุกหน้า: ฟีเจอร์เสริม ⇒ ⓘ · ไม่ลบ) · โหมดปกติเหมือนเดิม */}
      <ZortLookFold tone="gray" สรุป="ⓘ ของที่ ZORT ไม่มีในหน้านี้: ทางลัดของคุณ · ตัวเลขเพิ่มเติมของเรา">
      <div className="space-y-4 md:space-y-5">
      {/* ══ ใต้เส้นนี้คือของที่ **เรามีเกิน ZORT** — ย้ายลงมาทั้งก้อน ไม่ได้ลบ (กฎในใบ) ══ */}
      <p className="text-[12.5px] text-gray-400 border-t border-gray-200 pt-3">
        ⬇️ ส่วนล่างนี้เป็นของที่ <b>ZORT ไม่มีในหน้านี้</b> — ของเราเพิ่มเอง เก็บไว้ท้ายหน้าเพื่อให้ผังข้างบนเทียบกับ ZORT ได้ตรง ๆ
      </p>

      {/* ── ส่วน "ทางลัดของคุณ" — ชื่อและลำดับตาม ZORT ── */}
      <div>
        <p className="text-[15px] font-semibold text-gray-800 mb-2.5">ทางลัดของคุณ</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Shortcut href="/core/reports" icon="📊" label="ดูรายงาน" />
          <Shortcut href="/core/sales" icon="🧾" label="ดูรายการขาย" />
          <Shortcut href="/core/pos" icon="🖥️" label="สร้างรายการขาย" />
          <Shortcut href="/core/branches" icon="🏬" label="คลังสินค้า/สาขา" />
          <Shortcut href="/core/stock" icon="📦" label="ดูสินค้า" />
          {/* ✅ จอขนส่งมีจริงแล้ว (/core/logistics · เทียบภาพ 52 ผ่าน 6 ก.ย.) — เลิกชี้ไปหน้า soon
              ⚠️ ทางลัดที่ชี้หน้า "ยังไม่ได้ทำ" ทั้งที่ของจริงมีแล้ว แย่พอ ๆ กับปุ่มหลอก:
                 คนกดเจอป้ายว่ายังไม่มี แล้วเลิกหา ทั้งที่จอจริงอยู่ในเมนูมาตลอด */}
          <Shortcut href="/core/logistics" icon="🚚" label="ดูบริการขนส่ง" />
        </div>
      </div>

      {/* ── ตัวเลขเพิ่มเติมของเราเอง (ZORT ไม่มีในหน้านี้) ── */}
      <p className="text-[15px] font-semibold text-gray-800 pt-1">ตัวเลขเพิ่มเติม</p>
      {/* 🔴 ย้ายมาจากแถวบน 15 ก.ย. 2569 — **ZORT ไม่มีสองใบนี้ในหน้าภาพรวม**
             เก็บไว้เพราะร้านใช้จริง (ตามจ่าย/ตามส่ง) แต่ไม่ให้ไปปนกับผังของ ZORT
          🔎 (17 ก.ย. 2569 · gucut2) ZORT มี **หน้าต้อนรับแยก** `/Dashboard/Initial` (หน้าที่ขึ้นหลังล็อกอิน)
             ซึ่ง **มี** สองใบนี้ + ยอดขายวันนี้ + ทางลัด — กดแล้วไป `/Sell/list?dt=1` (ค้างชำระ) · `?dt=2` (ค้างโอน)
             ⇒ ห้ามเปลี่ยนชื่อการ์ดให้เหมือน ZORT จนกว่าจะเทียบใบต่อใบได้ (ชื่อเหมือน + เลขต่าง = คนเชื่อผิด)

          🔴 **เลขที่เคยพิมพ์ค้างไว้ตรงนี้ถูกถอดออก 14 ต.ค. 2569** — มันเน่าแล้วและ **ทำให้คนเข้าใจผิด**
             ของเดิมเขียนว่า "เรา รอจ่ายอยู่ 1 · ต้องส่งของ 30" ⇒ ฝั่งท่ออ่านแล้วคิดว่าตัวเลขของเรา
             ไม่ตรงกับเส้น `?cardguess=1` และตั้งคำถามว่าจอนับจาก `.length` ของรายการที่ถูกตัดที่ 50 ใบหรือเปล่า
             📏 วัดสองเส้นในนาทีเดียวกัน (14 ต.ค. 2569 ~11:1x · ร้าน z1) **แล้วมันตรงกันเป๊ะทั้งคู่**:
                `?pending=1` counts: ต้องส่งของ 40 · รอจ่ายอยู่ 4 · ใบผี 246 · รวม 290
                `?cardguess=1`     : notDonePaid 40 · notDoneUnpaid 250 · notDone 290
                ⇒ 40 = 40 · (4 + 246) = 250 · 290 = 290 ⇒ **ไม่มีใบหายเลย**
             ⇒ จอนี้อ่าน `counts` (เลขที่ท่อนับให้) **ไม่ได้อ่าน `.length` ของรายการ** — ยืนยันในโค้ดข้างล่าง
                และท่อประกาศการตัดรายการไว้ที่ `listMeta` เอง (ใบผี shown 50 / total 246 / truncated true)
             🔑 **บทเรียน: เลขที่วัดได้ ห้ามพิมพ์ค้างไว้ในคอมเมนต์** — ให้เขียน *วิธีวัดซ้ำ* แทน
                เลขค้างสองชุดที่วัดคนละเวลา ทำให้เกิด "ส่วนต่างที่ต้องอธิบาย" ซึ่งไม่มีอยู่จริง
             🔎 ส่วนเลขของ **ZORT** (ค้างชำระ/ค้างโอน) ยังเทียบไม่ได้ เพราะของที่เราจดไว้
                **จดคนละเวลากับกระจก** ⇒ ต้องอ่านการ์ดบน `/Dashboard/Initial` **ในนาทีเดียวกับที่ยิง `cardguess`**
                (อยู่ในใบ `~/claude-shared/งานกวาด-ZORT-ยืนยันด้วยตา.md` เป็นงาน #0) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* 💲 ค้างชำระเงิน — **นิยามเดียวกับการ์ด ZORT** จาก `?cards=1&store=z1` (เทียบใบต่อใบแล้ว 16 ต.ค. 2569: 27 ใบ 56,522)
              เดิมใช้กอง "รอจ่ายอยู่" ของเราเอง (ใบยังไม่เสร็จที่ยังไม่จ่าย) ซึ่งคนละคำถามกับ ZORT (ใบสำเร็จแล้วแต่เงินยังไม่ครบ ส่วนใหญ่ COD) */}
          {(() => {
            const c = zCards && zCards !== 'ล้ม' ? zCards['ค้างชำระเงิน'] : undefined
            return (
              <ZortStat
                icon="💲" bg="#FDECEC" fg="#dc2626"
                quiet={!!c && c.orders === 0}
                label="รายการขาย ค้างชำระเงิน"
                value={zCards === null ? 'กำลังโหลด…' : zCards === 'ล้ม' ? 'ยังไม่มีข้อมูล' : c === null || c === undefined ? 'ยังไม่รู้' : `${fmtNum(c.orders)} ใบ`}
                note={zCards === 'ล้ม' ? 'ดึงการ์ดจากท่อไม่ได้รอบนี้'
                  : c === null ? 'ไม่พบคู่สถานะที่ใช้นับ — ชื่อสถานะอาจเปลี่ยน (ไม่ใช่ 0)'
                  : c ? `${fmtMoney(c.amount)} · ใบสำเร็จที่ยังรอชำระ/ชำระบางส่วน ทุกช่วงเวลา ร้านออนไลน์ (z1) — นิยามเดียวกับการ์ด ZORT` : ''}
              />
            )
          })()}
          <ZortStat
            icon="🎒" bg="#E6F7EF" fg="#059669"
            quiet={pending?.counts?.['ต้องส่งของ'] === 0}
            label="รายการขาย ค้างโอนสินค้า"
            value={pending?.counts?.['ต้องส่งของ'] === undefined
              ? 'ยังไม่มีข้อมูล'
              : `${fmtNum(pending.counts['ต้องส่งของ'])} ใบ`}
            note={pending?.amounts?.['ต้องส่งของ'] === undefined
              ? 'ดึงจากคลังเงาไม่ได้รอบนี้'
              : `${fmtMoney(pending.amounts['ต้องส่งของ'])} · จ่ายแล้วรอเราส่ง`}
            age={<AgeLine กอง="ต้องส่งของ" ages={pending?.ages} />}
          />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon="📦" tone="blue" label="ออเดอร์วันนี้"
          value={coreError ? '—' : fmtNum(today?.total)} unit="ใบ"
        />
        <StatCard
          icon="💰" tone="green" label="ยอดขาย (7 วัน)"
          value={coreError ? '—' : fmtMoney(เงิน7วัน.จ่ายแล้ว ?? week?.totalAmount)}
          /* 🔑 คำบนป้ายมาจาก `ที่มา` ของตัวอ่าน **ไม่ใช่เขียนเดา** — เลขสองกติกาหน้าตาเหมือนกันเป๊ะ
             `pay_status` = ของที่ถูก · `status` = ของเก่าที่นับใบปิดแล้วแต่เงินไม่เข้าเป็นได้เงิน */
          note={!coreError && week
            ? typeof เงิน7วัน.จ่ายแล้ว === 'number'
              ? `${fmtNum(week.total)} ใบ · เฉพาะที่จ่ายแล้ว`
                + (เงิน7วัน.ที่มา === 'status' ? ' (นับจากสถานะใบ ไม่ใช่สถานะชำระเงิน)' : '')
                + (เงิน7วัน.ยังไม่จ่าย ? ` · ยังไม่จ่าย ${fmtMoney(เงิน7วัน.ยังไม่จ่าย)}` : '')
              : `${fmtNum(week.total)} ใบ · รวมใบที่ยังไม่จ่าย`
            : undefined}
        />
        <StatCard
          icon="🛍" tone="purple" label="SKU ในคลัง"
          value={coreError ? '—' : fmtNum(stock?.total ?? 0)} unit="ตัว"
          note={!coreError && stock ? `ของหมด ${fmtNum(stock.outOfStock)} · เหลือน้อย ${fmtNum(stock.low)}` : undefined}
          noteTone={stock && stock.outOfStock > 0 ? 'red' : 'gray'}
        />
        {/* ⚠️ หน่วยเปลี่ยนจาก "รายการ" เป็น "ใบ" เพราะเลขที่ได้คือ **จำนวนใบคืน** ไม่ใช่จำนวนชิ้น
            หน่วยผิดคือการโกหกแบบที่ไม่มีใครจับได้ (เลขถูก แต่คนอ่านเข้าใจอีกอย่าง) */}
        <StatCard
          icon="↩️" tone="orange" label="ใบคืนจากลูกค้า (30 วัน)"
          value={returns ? fmtNum(returns.docs) : '—'} unit="ใบ"
          note={returns
            ? (returns.unreadable > 0
              ? `อ่านเนื้อในไม่ได้ ${fmtNum(returns.unreadable)} ใบ — ไม่ใช่ว่าไม่มี`
              : undefined)
            : 'ยังอ่านไม่ได้รอบนี้ — ไม่ใช่ว่าไม่มีใบคืน'}
          noteTone="red"
        />
      </div>

      {/* ── แถวล่าง: โรงงาน + ออเดอร์ล่าสุด ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-1 h-fit">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12.5px] md:text-[12.5px] font-semibold text-gray-600">🏭 การสั่งของกับโรงงาน</p>
            <Link href="/factory" className="text-[11.5px] text-blue-600 font-medium hover:text-blue-700">ดูทั้งหมด →</Link>
          </div>
          <div className="flex gap-8">
            <div>
              <p className="text-2xl font-black text-orange-500 tracking-tight">{factory.pending}</p>
              <p className="text-[11.5px] text-gray-400">ยังไม่มัดจำ</p>
            </div>
            <div>
              <p className="text-2xl font-black text-blue-600 tracking-tight">{factory.production}</p>
              <p className="text-[11.5px] text-gray-400">กำลังผลิต</p>
            </div>
          </div>
        </Card>

        <Card padded={false} className="xl:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-4 md:px-5 py-3 border-b border-gray-100">
            <p className="text-[12.5px] font-semibold text-gray-700">📋 ออเดอร์ล่าสุด</p>
            <Link href="/core/sales" className="text-[11.5px] text-blue-600 font-medium hover:text-blue-700">ดูทั้งหมด →</Link>
          </div>
          {!loading && recent.length === 0 && (
            <p className="text-[12.5px] text-gray-400 px-4 py-4">
              {coreError ? 'ดึงข้อมูลไม่ได้' : 'ยังไม่มีออเดอร์ใน 30 วันล่าสุด'}
            </p>
          )}
          {recent.map((o) => (
            <div key={o.id} className="px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/70 transition-colors">
              <div className="flex items-start justify-between gap-2">
                {/* สีฟ้า = สัญญาว่ากดได้ (กวาดคลาส 8 ก.ย. 2569) — เข้าใบจริงได้เลย */}
                <Link href={`/core/sales/detail?id=${encodeURIComponent(o.id)}`}
                  className="text-[12.5px] font-semibold text-blue-600 truncate hover:underline">#{o.number}</Link>
                <span className="text-[11.5px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0">
                  {o.channel || 'ไม่ระบุ'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="text-[12.5px] text-gray-500 truncate">
                  {thaiDate(o.order_date)} · {o.customer || 'ไม่ระบุชื่อ'}
                </span>
                <span className="text-[12.5px] font-bold text-gray-900 shrink-0">{fmtMoney(o.amount)}</span>
              </div>
            </div>
          ))}
        </Card>
      </div>
      </div>
      </ZortLookFold>
    </div>
  )
}
