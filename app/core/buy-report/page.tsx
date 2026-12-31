'use client'
// รายงาน → ยอดซื้อ — **ลอกจาก `zort-ui/56-zort-รายงาน-ยอดซื้อ.jpg`**
// ผัง: ชื่อจอ "ยอดซื้อ" → บรรทัดช่วงเวลา + ค้นหาขั้นสูง
//      → การ์ดคู่: "สรุปยอดซื้อ" (ตัวเลขใหญ่ / ไม่มียอดซื้อ + Download Excel) | "รายงาน" (กราฟ)
//      → การ์ด "ยอดซื้อ" รายสินค้า: รหัสสินค้า · สินค้า · จำนวน · ยอดซื้อ (บาท) · ยอดซื้อ (%)
//
// ✅ **ตารางรายสินค้าเติมได้แล้ว** (`list=purchaseitems` · 3 ก.ย. 2569) — 217 รหัส · 234 บรรทัด
//    ⚠️ **แต่ท่อนี้ยังไม่รับช่วงวันที่** ⇒ ตารางรายสินค้าเป็น "ทุกช่วงเวลา" ไม่ใช่ช่วงที่เลือกด้านบน
//       ต้องเขียนกำกับให้ชัด ไม่งั้นคนอ่านจะนึกว่ามันขยับตามตัวกรอง แล้วสรุปตัวเลขผิด
//
// ⚠️ **"ไม่มียอดซื้อในช่วงนี้" ≠ "ร้านไม่เคยซื้อของ"**
//    ZORT เองก็ขึ้น "ไม่มียอดซื้อ" ในช่วง 3 เดือนล่าสุด เพราะใบซื้อทั้ง 32 ใบเก่ากว่านั้น
//    ถ้าจอเงียบ ๆ ว่าง คนอ่านจะสรุปผิดทันที ⇒ ต้องบอกว่ามีกี่ใบและใบล่าสุดเมื่อไหร่
import { คลาสตัวเลือก } from '@/components/zort/formCtl'
import Link from 'next/link'
import StoreScopeLine from '@/components/zort/StoreScopeLine'
import StorePicker, { type StoreId } from '@/components/zort/StorePicker'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortLineChart from '@/components/zort/ZortLineChart'
import StoreEcho from '@/components/zort/StoreEcho'
import CategorySeriesChart, { useCategorySeries } from '@/components/zort/CategorySeriesChart'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { fmtMoney, fmtNum, ต้นเดือนย้อนหลังแบบZORT } from '@/lib/format'
import Card from '@/components/ui/Card'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { SKIP } from '@/components/ui/ErrorBox'
import {
  PageHead, TableWrap, TD, TDR, EmptyState, thaiDate, thaiShort, TH_KANIT, THR_KANIT,
} from '@/components/zort'

interface Po { number: string; vendor?: string; po_date?: string; amount?: number; status?: string }
interface Resp { total?: number; amount?: number; rows?: Po[]
  /** 🏬 ร้านที่ท่อใช้จริง + ท่อเลือกให้เองไหม — **ชั้นบน ไม่ได้อยู่ใน `applied`**
   *  ยิงยืนยัน 17 ก.ย. 2569: ไม่ส่ง store ⇒ z1 + storeDefaulted:true · ส่ง z2 ⇒ z2 + false */
  store?: string | null
  storeDefaulted?: boolean
  /** ขอบเขตร้านของข้อมูลชุดนี้ — **ข้อความมาจากท่อ จอไม่แต่งเอง** (ใบ t_mu2kxy6u)
   *  🔴 มาจากคำตอบ `list=purchases` เท่านั้น — **`list=purchaseitems` ไม่ส่งช่องนี้มา** (ยิงตรวจแล้ว 15 ก.ย.)
   *     ⇒ ห้ามเอาของจากเส้นแรกไปติดป้ายให้ตารางรายสินค้าที่มาจากเส้นที่สอง เป็นคนละคำตอบ */
  storeScope?: string
  /** ⚠️ **สถานะที่สาม** — "ทำต่อไม่ได้" (คลังเงายังไม่พร้อม) ไม่ใช่ error และไม่ใช่ข้อมูลว่าง
   *  ท่อจะไม่ส่งช่องข้อมูลมาด้วยเมื่อมีค่านี้ ⇒ ต้องเช็คก่อนตัวกัน "ตอบมาไม่ครบ" เสมอ */
  skip?: string }
/** แถวของตารางรายสินค้า · เมื่อจัดกลุ่ม (by≠sku) ท่อส่ง `groupKey` มาแทน `sku`/`name` */
interface ItemRow {
  sku?: string; name?: string; qty?: number; amount?: number; orders?: number; lastDate?: string
  groupKey?: string; skus?: number
}
interface ItemsResp {
  skus?: number; lines?: number; amount?: number; rows?: ItemRow[]
  /** ขอบเขตร้านของ **เส้นนี้เอง** — ท่อเพิ่มให้ 15 ก.ย. 2569 (gucut-web ab69ec5)
   *  🚫 ห้ามยืมค่าจาก `list=purchases` มาใช้แทน แม้จะเป็นเรื่องซื้อเหมือนกัน (คนละคำตอบ) */
  storeScope?: string
  /** ⚠️ ท่อส่งธงบอกการตัดมาเองแล้ว (5 ก.ย. 2569) — จอไม่ต้องเดาจากการเทียบตัวเลขอีก
   *  `truncated` = ยังมีของเหลืออีกนอกเหนือจากที่ส่งมา (คนละเรื่องกับ `limitClamped`
   *  ซึ่งแปลว่า "ให้น้อยกว่าที่ขอเพราะชนเพดาน") */
  total?: number; shown?: number; truncated?: boolean
  /** 🗓️ ขอบเขตวันของ **เส้นนี้เอง** (ท่อ gucut-web e3071fb · 16 ก.ย. 2569)
   *  🔴 **ที่มาของบั๊กที่ฝั่งท่อจับได้**: ก่อนหน้านี้ตารางรายสินค้า **ไม่มีตัวกรองวันเลย**
   *     ⇒ กดเลือกช่วงไหนก็เป็นยอด "ตลอดกาล" ตลอด ในขณะที่กล่องสรุป/กราฟ/ตารางใบซื้อกรองตามช่วง
   *     ⇒ จอเดียวสองขอบเขตโดยไม่มีอะไรบอก · ตอนนี้ท่อรับ from/to แล้ว ⇒ ส่งทุกครั้ง + เช็ค applied */
  dateScope?: string
  applied?: { from?: string | null; to?: string | null; by?: string | null }
  /** 🔴 ท่อตัดใบซื้อที่ยกเลิกออกให้แล้วหรือยัง (gucut-web 5a8f55d · 15 ก.ย. 2569)
   *  `true` = ตารางรายสินค้า **ไม่นับใบยกเลิก** เหมือนรายงานยอดซื้อของ ZORT
   *  `undefined` = ท่อรุ่นก่อนหน้า ⇒ **ยังนับรวมอยู่** ⇒ จอต้องเขียนเตือนแบบเดิม
   *  ⚠️ ผูกข้อความไว้กับช่องนี้ ไม่ใช่กับวันที่ deploy — ช่วงคาบเกี่ยวจะได้ไม่พูดผิด */
  excludesCancelled?: boolean
  limitClamped?: boolean; limitNote?: string
}

import { ถังของช่วง, ถังของวัน } from '@/lib/report-buckets'
import type { Grain } from '@/lib/report-buckets'
const GRAINS: { id: Grain; label: string }[] = [
  { id: 'day', label: 'วัน' },
  { id: 'month', label: 'เดือน' },
  { id: 'quarter', label: 'ไตรมาส' },
  { id: 'year', label: 'ปี' },
]

/* 🗓️ วันของร้าน (UTC+7) — ตัวช่วยชุดเดียวกับ isoAgo/todayIso
   ⚠️ ทั้งสามตัวต้องบวก 7 เหมือนกันหมด ไม่งั้นต้นช่วงกับปลายช่วงคิดคนละเขตเวลา (เคยพลาดมาแล้ว) */
function dayAgoIso(days: number) {
  const t = new Date(Date.now() + 7 * 3600e3)
  t.setDate(t.getDate() - days)
  return t.toISOString().slice(0, 10)
}
/** วันที่ 1 ของเดือนย้อนหลัง N เดือน (0 = เดือนนี้) */
function monthStartIso(backMonths: number) {
  const t = new Date(Date.now() + 7 * 3600e3)
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - backMonths, 1)).toISOString().slice(0, 10)
}
/** วันสุดท้ายของเดือนย้อนหลัง N เดือน */
function monthEndIso(backMonths: number) {
  const t = new Date(Date.now() + 7 * 3600e3)
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - backMonths + 1, 0)).toISOString().slice(0, 10)
}

/* 🗓 "ย้อนหลัง 1/3 เดือน" แบบ ZORT = วันที่ 1 ของเดือนที่ถอยไป (16 ต.ค. 2569 · วัดจากจอรายการขาย/รายงานลูกค้าของ ZORT
   ซึ่งใช้ตัวเลือกช่วงวันตัวเดียวกัน) · 6 เดือน/1 ปียังไม่ได้วัด ⇒ ใช้ isoAgo (วันเดียวกันของเดือนที่ถอยไป) ตามเดิม */
const ต้นเดือนแบบZORT = (n: 1 | 3) => ต้นเดือนย้อนหลังแบบZORT(n) ?? isoAgo(n)
function isoAgo(months: number) {
  // ⚠️ ต้องบวก 7 เหมือน todayIso ไม่งั้นต้นช่วงกับปลายช่วงคิดคนละเขตเวลา
  const t = new Date(Date.now() + 7 * 3600e3)
  t.setMonth(t.getMonth() - months)
  return t.toISOString().slice(0, 10)
}
/* 🔴 **วันแบบ UTC ไม่ใช่วันของร้าน** (แก้ 5 ก.ย. 2569 ตอนไล่ตรวจทั้งระบบ)
   ร้านอยู่ไทย UTC+7 · `new Date().toISOString()` ให้วันแบบ UTC
   ⇒ **ตี 1 ถึง 7 โมงเช้าเวลาไทย จะได้ "เมื่อวาน"** ⇒ ช่วงวันที่ตั้งต้นจบที่เมื่อวาน
      ใบซื้อที่ทำเช้านั้นหายจากรายงานเงียบ ๆ และไม่มีอะไรฟ้อง
   (ร้านนี้ทำงานตี 3 จริง — ชั่วโมงที่บั๊กนี้ทำงานพอดี) */
function todayIso() { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10) }

/* 🔴 `bucketOf` กับลูปเติมช่องว่าง **ย้ายไป `lib/report-buckets.ts` แล้ว** (20 ก.ย. 2569)
   เหตุ: ลูปเดิมใช้ `new Date(`${from}T00:00:00`).toISOString()` ⇒ พาร์สเป็นเวลาไทย
   แล้วแปลงกลับเป็น UTC ⇒ **ถอยหนึ่งวัน** ⇒ grain='month' ช่วง 1–30 ก.ย. ได้โครงแค่ `2026-08`
   ⇒ เดือนที่ไม่มีใบซื้อยังหายจากกราฟ **ตรงข้ามกับเหตุผลที่คอมเมนต์เดิมอ้างไว้**
   ⇒ ย้ายไป lib เพราะตรรกะที่อยู่ในเพจ **ทดสอบไม่ได้เลย** · มีเทสตรึงแล้ว 8 เคส
      (พิสูจน์อำนาจแล้ว: ปลูก `toISOString()` กลับ ⇒ ตก 4 เคส) */

/** กราฟเส้นแบบ ZORT — เส้นเดียว จุดกลม เส้นแนวนอนจาง ๆ · SVG ล้วน ไม่พึ่งไลบรารี */
function BuyChart({ points }: { points: { label: string; value: number }[] }) {
  const W = 640, H = 210, L = 54, R = 10, T = 12, B = 34
  const max = Math.max(...points.map((p) => p.value), 0)
  // ⚠️ ทุกจุดเป็นศูนย์ต้องยังวาดเส้นฐานให้เห็น — กราฟเปล่าดูเหมือนกราฟพัง
  const top = max > 0 ? max : 40
  const ticks = 4
  const x = (i: number) => points.length <= 1 ? L : L + ((W - L - R) * i) / (points.length - 1)
  const y = (v: number) => T + (H - T - B) * (1 - v / top)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="กราฟยอดซื้อ">
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const v = (top / ticks) * i
        return (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-gray-200" strokeWidth={1} />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">
              {/* 🔴 ยอดน้อยกว่า 4 ⇒ เส้นแบ่งเป็นเศษ (0.25 · 0.5 · 0.75) · ปัดเป็นจำนวนเต็มเคยขึ้น "1 1 1 0 0" (19 ต.ค. 2569) ⇒ แสดงเศษ */}
              {v >= 1000 ? `${Math.round(v / 1000)}K` : Number.isInteger(v) ? v : v.toFixed(v < 1 ? 2 : 1)}
            </text>
          </g>
        )
      })}
      <path d={line} fill="none" strokeWidth={2} className="stroke-[#7c9cf0]" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={p.label} cx={x(i)} cy={y(p.value)} r={3.5} className="fill-[#5b7fe0]" />)}
      {points.map((p, i) => (
        <text key={`t-${p.label}`} x={x(i)} y={H - 12} textAnchor="middle" className="fill-gray-500 text-[10px]">{p.label}</text>
      ))}
      <text x={(L + W - R) / 2} y={H - 1} textAnchor="middle" className="fill-gray-400 text-[10px]">ช่วงเวลา</text>
    </svg>
  )
}

/** วันที่กรอกครบแล้วหรือยัง — `<input type=date>` ยิง `onChange` **ทุกครั้งที่ช่องใดช่องหนึ่งขยับ**
 *  ⇒ ระหว่างพิมพ์ปี จะได้ค่ากลางทางอย่าง `0002-09-01` · `0202-09-01` แล้วยิงท่อไปด้วย
 *  ⇒ เปลืองคำขอ D1 และจอโชว์ผลของช่วงวันที่ไม่มีอยู่จริงชั่วขณะ
 *  (เจอ 18 ก.ย. 2569 ตอนไล่หาจอที่ยิงท่อทุกตัวอักษร ต่อจากจอสินค้าบน Marketplace) */
const วันครบ = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0, 4)) >= 1000

/* ZORT: หัวคอลัมน์ที่เรียงได้เป็นสีลิงก์ (ภาพ /Dashboard/BuyReport) */
const หัวฟ้า = เหมือนZORT ? '!text-[#337ab7]' : ''

/* วัดภาพ ZORT /Dashboard/BuyReport 6 ธ.ค. (กราฟอยู่ x848): แกน 0 y521 จาก x905–1382 · ขีด 40 y337 · จุดกลางช่อง 4 ช่อง */
const ผังกราฟZ = { L: 57, R: 534, T: 58.5, B: 242.5, แบบแถบ: true, ชื่อY: 285, ป้ายเลื่อน: -25, ป้ายขนาด: 14,
  /* ภาพ ZORT 19 ธ.ค. (20261219/03.png): เส้นตรงพิกเซล (+0.5) · เส้นหลัก #ccc เส้นครึ่ง #ebebeb · ป้ายเดือนกว้างกว่า 14% · ป้าย Y ซ้ายกว่า 5 · คำว่า ยอดซื้อรวม ซ้ายกว่า 5 */
  สีเส้น: '#cccccc', เส้นครึ่ง: '#ebebeb', ป้ายXขนาด: 12.5, ชื่อขนาด: 12.5, ชื่อหนา: true, ป้ายYห่าง: 13, ตัวป้ายเลื่อน: -5 } /* ป้ายเส้น: ภาพปล่อย POST 7 ธ.ค. 18:47 */

const zw3 = (n: number) => (เหมือนZORT ? { width: n } : undefined)  // ความกว้างคอลัมน์ตามภาพ ZORT /Dashboard/BuyReport

export default function BuyReportPage() {
  const [rows, setRows] = useState<Po[] | null>(null)
  const [all, setAll] = useState<Resp | null>(null)
  const [from, setFrom] = useState(ต้นเดือนแบบZORT(3))
  const [to, setTo] = useState(todayIso())
  const [adv, setAdv] = useState(false)
  const [grain, setGrain] = useState<Grain>('month')
  const [q, setQ] = useState('')
  /* 🏬 ร้านที่กำลังดู — **ส่งให้ทั้งสองเส้น** (`list=purchases` และ `list=purchaseitems`)
     ไม่งั้นตารางรายใบกับตารางรายสินค้าจะเป็นคนละร้านโดยที่จอดูปกติทุกประการ
     (คลาสเดียวกับ "อย่าเอาตัวเลขจากแหล่งหนึ่งไปโชว์คู่กับของจากอีกแหล่ง" ใน CLAUDE.md) */
  const [store, setStore] = useState<StoreId>('')
  /** กล่องกราฟ: ยอดซื้อรวม | ยอดซื้อตามหมวดหมู่ (ตัววาดร่วมกับจอยอดขาย) */
  const [chartView, setChartView] = useState<'total' | 'cat'>('total')
  /* 📈 ยอดซื้อตามหมวดหมู่ — ช่วงวันและร้านเดียวกับตารางของจอนี้ · โหลดเมื่อเลือกมุมนี้เท่านั้น */
  const catSeries = useCategorySeries('buy', from, to, store, chartView === 'cat')
  /** 📦 จัดกลุ่มตารางรายสินค้า — ผังเดียวกับ dropdown `tableoption` ของ ZORT
   *  ⚠️ `user` (ผู้ใช้งาน) ท่อตอบ ok:false เพราะกระจกใบซื้อไม่มีผู้สร้างใบ ⇒ ปิดตัวเลือกไว้พร้อมเหตุผล */
  const [by, setBy] = useState<'sku' | 'category' | 'vendor' | 'warehouse'>('sku')
  const [items, setItems] = useState<ItemsResp | null>(null)
  const [itemsErr, setItemsErr] = useState('')
  const [itemQ, setItemQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (storeId = store, byId: 'sku' | 'category' | 'vendor' | 'warehouse' = by, fromDay = from, toDay = to) => {
    setLoading(true)
    setError('')
    try {
      const st = storeId ? `&store=${storeId}` : ''
      // ใบซื้อมีหลักสิบใบ ดึงมาทั้งหมดครั้งเดียวแล้วกรองช่วงเวลาในเครื่อง
      /* 🗓️ **ตารางรายสินค้าต้องกรองช่วงเดียวกับที่จอเลือก** (ท่อรับ from/to แล้ว · e3071fb)
         ก่อนหน้านี้เส้นนี้ไม่มีตัวกรองวัน ⇒ เป็นยอดตลอดกาลเสมอ ในขณะที่กล่องสรุป/กราฟกรองตามช่วง
         ⇒ จอเดียวสองขอบเขต **โดยไม่มีอะไรบอก** (ฝั่งท่อจับได้ 16 ก.ย. 2569) */
      const range = `&from=${fromDay}&to=${toDay}`
      const [res, iRes] = await Promise.all([
        /* 🗓️ **กรองวันที่เซิร์ฟเวอร์แล้ว** (ท่อ gucut-web 1d84c47 · 16 ก.ย. 2569)
           ของเดิมดึง 200 ใบแรกมากรองวันในเครื่อง ⇒ ถ้าร้านมีใบซื้อเกิน 200 ใบ
           **ใบที่เกินจะหายเงียบ ๆ** และยอดจะต่ำกว่าจริงโดยไม่มีอะไรฟ้อง (ฝั่งท่อจดเตือนไว้)
           ตอนนี้ส่ง from/to ไปพร้อมกัน ⇒ ท่อคัดให้ทั้งสรุป/แท็บ/แถว ด้วยเงื่อนไขชุดเดียวกัน */
        fetch(`/api/web/core?list=purchases&limit=200${st}${range}`),
        // ⚠️ ล้มก็ไม่ทำให้ทั้งจอพัง แต่ต้องจำไว้ว่าล้มเพราะอะไร (ท่อพัง ≠ ไม่มีของ)
        fetch(`/api/web/core?list=purchaseitems&limit=200${st}${range}&by=${byId}`).then((r) => r.json()).catch(() => null),
      ])
      /* 🔴 **เส้นนี้ตอบ error เป็น HTTP 200 + ok:false** (ธรรมเนียม okJson ของท่อ)
         ⇒ ดู `ok` ไม่ใช่ status · และ **ต้องเช็คว่าท่อใช้ช่วงวัน/การจัดกลุ่มที่เราส่งไปจริง**
            ถ้าไม่ตรง แปลว่าตัวเลขที่เห็นเป็นของขอบเขตอื่น ⇒ ห้ามเอามาโชว์เฉย ๆ */
      const iOk = iRes && iRes.ok !== false && typeof iRes.error !== 'string'
      const usedFrom = iRes?.applied?.from ?? null
      const usedTo = iRes?.applied?.to ?? null
      const usedBy = iRes?.applied?.by ?? null
      const mismatch = iOk && (usedFrom !== fromDay || usedTo !== toDay || (usedBy ?? 'sku') !== byId)
      setItems(iOk && !mismatch ? iRes : null)
      setItemsErr(!iRes
        ? 'ยิงไปที่ท่อรายการสินค้าในใบซื้อไม่สำเร็จ'
        : (typeof iRes.error === 'string' && iRes.error) ? iRes.error
          : mismatch
            ? `ท่อไม่ได้ใช้เงื่อนไขที่จอส่งไป (ขอ ${fromDay}–${toDay} แบบ ${byId} · ท่อใช้ ${usedFrom ?? 'ทั้งหมด'}–${usedTo ?? 'ทั้งหมด'} แบบ ${usedBy ?? 'sku'}) ⇒ ไม่แสดงตัวเลขที่ขอบเขตไม่ตรง`
            : '')
      const j: Resp = await res.json()
      if (!res.ok || (j as { error?: string })?.error) {
        throw new Error((j as { error?: string })?.error ?? `HTTP ${res.status}`)
      }
      /* 🔴 ตอบ 200 แต่ไม่มีช่อง rows = ยังไม่รู้ ไม่ใช่ "ไม่มียอดซื้อในช่วงนี้"
         (เจอด้วยท่อปลอมโหมดตอบ {} 6 ก.ย. 2569 — จอขึ้น "ไม่มียอดซื้อ 0 ใบ" โดยไม่มีกล่องแดง) */
      /* ลำดับสำคัญ: skip (ทำต่อไม่ได้) ต้องมาก่อน "ตอบมาไม่ครบ" ไม่งั้นจอขึ้นแดงทุกครั้งที่คลังเงายังไม่พร้อม */
      if (j?.skip) throw new Error(SKIP + j.skip)
      if (!j || !('rows' in j)) throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มีรายการใบซื้อ) — ยังสรุปยอดซื้อไม่ได้')
      /* 🔴 **ด่านช่วงวันของใบซื้อ** — จอไม่กรองวันเองแล้ว ⇒ ถ้าท่อไม่ได้ใช้ช่วงที่ส่งไป
         ตัวเลขทั้งหน้าจะเป็นของช่วงอื่นโดยดูปกติทุกประการ ⇒ ต้องล้มให้เห็น ไม่ใช่โชว์ต่อ */
      const pFrom = (j as { applied?: { from?: string | null } })?.applied?.from ?? null
      const pTo = (j as { applied?: { to?: string | null } })?.applied?.to ?? null
      if (pFrom !== fromDay || pTo !== toDay) {
        throw new Error(`ท่อไม่ได้ใช้ช่วงวันที่จอส่งไป (ขอ ${fromDay}–${toDay} · ท่อใช้ ${pFrom ?? 'ทั้งหมด'}–${pTo ?? 'ทั้งหมด'}) ⇒ ไม่แสดงตัวเลขที่ขอบเขตไม่ตรง`)
      }
      setAll(j)
      setRows(Array.isArray(j.rows) ? j.rows : [])
    } catch (e) {
      setRows(null)
      setAll(null)
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [store, by, from, to])

  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* 🔄 **เลิกกรองวันในเครื่องแล้ว** — ท่อกรองให้ที่เซิร์ฟเวอร์ (ส่ง from/to ไปกับคำขอ)
     ⚠️ ยังกรองซ้ำในเครื่องอีกชั้นไม่ได้ เพราะจะตัดแถวที่ท่อคัดมาแล้วทิ้งซ้ำโดยไม่มีเหตุผล
        (และถ้าท่อเปลี่ยนนิยามวันเมื่อไหร่ สองฝั่งจะไม่ตรงกันเงียบ ๆ)
     🔴 ตัวที่คุมความถูกต้องคือ **ด่าน `applied.from/to`** ข้างล่าง ไม่ใช่การกรองซ้ำ */
  const inRange = rows ?? []
  const sum = inRange.reduce((a, r) => a + (Number(r.amount) || 0), 0)
  /* 🔴 **ใบซื้อที่ยกเลิกถูกนับรวมอยู่ในยอดนี้** — และ **ZORT ไม่นับ**
     📏 อ่านจอ ZORT เอง 15 ก.ย. 2569 (`/Dashboard/BuyReport` ช่วงตั้งต้น "ย้อนหลัง 3 เดือน"):
        จอขึ้นว่า **"ไม่มียอดซื้อ"** ทั้งที่ช่วงนั้นมีใบซื้ออยู่ 1 ใบในกระจกของเรา
        คือ PO ทดสอบสถานะ Voided ยอด ฿1 ⇒ ถ้า ZORT นับใบยกเลิก จอต้องขึ้น ฿1 ไม่ใช่ "ไม่มียอดซื้อ"
     ✅ ช่วงที่มีใบยกเลิกปนกับใบสำเร็จ — **พิสูจน์แล้ว 16 ต.ค. 2569** ว่า ZORT ไม่นับเหมือนกัน (ดูที่ `หัวยอด` ข้างล่าง)
     ⇒ หัวการ์ด **หักใบยกเลิกออก** แล้ว · ตารางรายใบยังแสดงใบยกเลิกพร้อมกำกับ (แท็บของ ZORT ก็แสดง)
        (กติกาเดียวกับใบยกเลิกในจอยอดขาย — ดู CLAUDE.md ข้อแท็บ) */
  const voided = inRange.filter((r) => String(r.status ?? '') === 'Voided')
  const voidedSum = voided.reduce((a, r) => a + (Number(r.amount) || 0), 0)
  /* 🔴 **ยอดนี้บวกจากแถวที่ดึงมาได้เท่านั้น** — จอขอ limit=200
     วันนี้ใบซื้อทั้งหมด 32 ใบ จึงยังครบ แต่วันที่เกิน 200 ยอดจะน้อยกว่าจริงแบบเงียบ ๆ
     ⇒ เทียบจำนวนแถวกับตัวนับของท่อ แล้วเตือนทันทีที่ชนเพดาน ไม่ต้องรอให้มีคนสังเกต */
  const cutRows = Boolean(all && typeof all.total === 'number' && (rows?.length ?? 0) < all.total)
  /* 🔑 **หัวการ์ดต้องใช้ยอดของทั้งช่วงจากท่อ ไม่ใช่ผลบวกของแถวที่โหลดมา** (A2 ในใบสำรวจ t_mu5bhh84 · 18 ก.ย. 2569)
     ท่อส่ง `amount` (ยอดทั้งช่วง) + `total` (จำนวนใบทั้งช่วง) มาอยู่แล้ว · แถวถูกตัดที่ 200 เมื่อไหร่ ผลบวกจากแถวจะต่ำกว่าจริงเงียบ ๆ
     ⚠️ กราฟกับตารางยังคิดจากแถวที่โหลดมา ⇒ ตอนถูกตัดต้องมีคำเตือน (กล่องข้างบน) · ไม่มี `amount` = ท่อรุ่นเก่า ⇒ ถอยไปใช้ผลบวกแถว */
  const ยอดทั้งช่วง = typeof all?.amount === 'number' ? all.amount : null
  const จำนวนใบทั้งช่วง = typeof all?.total === 'number' ? all.total : null
  /* ✅ **พิสูจน์แล้ว 16 ต.ค. 2569: ZORT ไม่นับใบซื้อที่ยกเลิก แม้ช่วงจะมีใบปนกัน**
     /Dashboard/BuyReport ค้างช่วง 1/1/2566–18/9/2569 ขึ้น 6,001,652.2 · ท่อช่วงเดียวกัน 32 ใบ (สำเร็จ 31 + ยกเลิก 1)
     รวมทุกใบ 6,001,653.2 · ไม่รวมใบยกเลิก 6,001,652.2 = ZORT เป๊ะ
     ⇒ หัวการ์ดหักใบยกเลิกออกแบบ ZORT · แต่ทำได้เฉพาะตอนแถวโหลดครบ (รู้ยอดใบยกเลิกทั้งช่วง)
     ⇒ ถูกตัดแถว ⇒ ไม่รู้ยอดใบยกเลิกครบ ⇒ คงยอดท่อไว้แล้วเขียนว่ายังรวมใบยกเลิก (ไม่เดาหัก) */
  const หักยกเลิกได้ = !cutRows
  const หัวยอด = (ยอดทั้งช่วง ?? sum) - (หักยกเลิกได้ ? voidedSum : 0)
  const จำนวนใบหัว = (จำนวนใบทั้งช่วง ?? inRange.length) - (หักยกเลิกได้ ? voided.length : 0)

  const กราฟ = useMemo(() => {
    const m = new Map<string, { label: string; value: number }>()
    // เติมช่องว่างของช่วงเวลาให้ครบก่อน ไม่งั้นเดือนที่ไม่มีใบซื้อจะหายไปจากกราฟ
    const { ถัง, ชนเพดาน } = ถังของช่วง(from, to, grain)
    for (const b of ถัง) if (!m.has(b.key)) m.set(b.key, { label: b.label, value: 0 })

    for (const r of inRange) {
      if (!r.po_date) continue
      /* 🔴 **กราฟต้องนับด้วยกติกาเดียวกับหัวการ์ด** (เจอ 19 ต.ค. 2569 ด้วยภาพจอ)
         หัวการ์ดขึ้น "ไม่มียอดซื้อ · ไม่นับใบยกเลิก 1 ใบ (1 บาท)" แต่กราฟมียอดพุ่งที่ ก.ย. = ใบยกเลิกใบนั้น
         ⇒ ตัวเลขกับกราฟมาคนละกติกาวางคู่กัน (CLAUDE.md กฎแท็บข้อ 4) ⇒ หักใบยกเลิกเมื่อหัวการ์ดหัก (`หักยกเลิกได้`) เท่านั้น
            ถูกตัดแถว ⇒ หัวการ์ดยังรวมใบยกเลิก (และเขียนบอก) ⇒ กราฟก็รวมเหมือนกัน */
      if (หักยกเลิกได้ && String(r.status ?? '') === 'Voided') continue
      const b = ถังของวัน(r.po_date, grain)
      const slot = m.get(b.key) ?? { label: b.label, value: 0 }
      slot.value += Number(r.amount) || 0
      m.set(b.key, slot)
    }
    return {
      points: Array.from(m.entries()).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, v]) => v),
      /* 🔑 ลูปถูกตัดเพราะชนเพดาน = **กราฟขาดท้าย** ⇒ ต้องเขียนบนจอ ห้ามโชว์กราฟเงียบ ๆ */
      โครงขาด: ชนเพดาน,
    }
  }, [inRange, from, to, grain, หักยกเลิกได้])
  const points = กราฟ.points

  const itemAll = Array.isArray(items?.rows) ? items!.rows! : []
  const itemRows = itemAll.filter((r) => {
    const s2 = itemQ.trim().toLowerCase()
    return !s2 || String(r.sku ?? '').toLowerCase().includes(s2) || (r.name ?? '').toLowerCase().includes(s2)
  })
  /** 🔴 **ท่อตัดที่ 200 แถวเสมอ ไม่ว่าจะขอเท่าไหร่** — จอนี้เคยขอ `limit=500` แล้วเชื่อว่าได้ครบ
   *  ของจริง: สรุปบอก 217 รหัส แต่ตารางมี 200 แถว **ไม่มีอะไรฟ้อง** (เจอตอนยิงจริง 4 ก.ย. 2569)
   *  ✅ **5 ก.ย. 2569 ท่อส่ง `truncated` + `total`/`shown` มาแล้ว** ⇒ อ่านจากท่อเป็นหลัก
   *     เก็บวิธีเทียบกับ `skus` ไว้เป็นทางถอยกลับ เผื่อ endpoint เก่าที่ยังไม่มีธง
   *     ⚠️ ห้ามทิ้งทางถอยกลับ — จอกับท่อ deploy คนละรอบเสมอ */
  const itemsCut = items?.truncated === true && Number(items?.total) > 0
    ? Math.max(0, Number(items.total) - Number(items.shown ?? itemAll.length))
    : Math.max(0, Number(items?.skus ?? 0) - itemAll.length)
  /** ⚠️ ฐานของคอลัมน์ % คือ **ผลรวมของแถวที่แสดงจริง** ไม่ใช่ยอดรวมในบรรทัดสรุป
   *  สองค่านี้ต่างกันเมื่อมีแถวถูกตัด ⇒ ต้องเขียนกำกับ ไม่งั้น % รวมกันไม่ครบ 100 แบบไร้คำอธิบาย */
  const itemsTotal = itemAll.reduce((a, r) => a + (Number(r.amount) || 0), 0)

  const listed = inRange.filter((r) => {
    const s = q.trim().toLowerCase()
    return !s || String(r.number ?? '').toLowerCase().includes(s) || (r.vendor ?? '').toLowerCase().includes(s)
  })

  const [ดูรายใบ, setดูรายใบ] = useState(false)
  /** กันสูตรใน Excel (CSV formula injection) — ค่าขึ้นต้น = + - @ แท็บ ⇒ เติม ' นำหน้า (ผู้ตรวจ 03:01 P3)
   *  ยกเว้นตัวเลขล้วน (-100) ให้ Excel ยังรวม SUM ได้ (ผู้ตรวจ 03:26 P3) */
  const ช่องCSV = (v: unknown) => { const t = String(v ?? ''); const ปลอดภัย = /^[=+\-@\t\r]/.test(t) && !/^-?\d+(\.\d+)?$/.test(t) ? `'${t}` : t; return `"${ปลอดภัย.replace(/"/g, '""')}"` }
  function downloadExcel() {
    /* ตรวจ3 21 ธ.ค. (dev 3123 ช่วง 1/9–21/12): การ์ดขึ้น "ไม่มียอดซื้อ" แต่ไฟล์มี PO-202609001 และแถวรวม = 1
       เพราะไฟล์ (1) รวมใบยกเลิกโดยไม่มีช่องสถานะ (2) แถวรวมบวกทุกแถว ไม่ใช่แถวที่ค้นอยู่
       ⇒ เพิ่มช่องสถานะ · แถวรวมบวกเฉพาะแถวในไฟล์ และหักใบยกเลิกด้วยกติกาเดียวกับหัวการ์ด · ยอดที่ไม่รู้เว้นว่าง ไม่ใส่ 0 */
    const head = ['เลขที่ใบซื้อ', 'วันที่', 'ผู้ขาย', 'สถานะ', 'ยอดซื้อ (บาท)']
    const ยกเลิก = (r: (typeof listed)[number]) => String(r.status ?? '') === 'Voided'
    const body = listed.map((r) => [r.number, r.po_date ?? '', r.vendor ?? '', ยกเลิก(r) ? 'ยกเลิก' : String(r.status ?? ''), r.amount == null ? '' : String(r.amount)])
    /* แถวที่นับรวมแต่ท่อไม่ส่งยอด ⇒ ยอดรวมไม่รู้ (เว้นว่าง + บอกในป้าย) ห้ามนับเป็น 0 เงียบ ๆ */
    const แถวที่นับ = listed.filter((r) => !(หักยกเลิกได้ && ยกเลิก(r)))
    const ยอดไม่ครบ = แถวที่นับ.some((r) => !(typeof r.amount === 'number' && Number.isFinite(r.amount)))
    const รวมไฟล์ = ยอดไม่ครบ ? null : แถวที่นับ.reduce((t, r) => t + (r.amount as number), 0)
    const csv = [head, ...body, [หักยกเลิกได้ ? 'รวม (ไม่นับใบยกเลิก แบบหัวการ์ด)' : 'รวม (รวมใบยกเลิก — แถวถูกตัด หักไม่ได้)', '', '', รวมไฟล์ === null ? 'ไม่รู้ยอดรวม — บางใบท่อไม่ส่งยอด' : '', รวมไฟล์ === null ? '' : String(รวมไฟล์)]]
      .map((r) => r.map(ช่องCSV).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `ยอดซื้อ-${from}-ถึง-${to}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  /** Download Excel ของการ์ดยอดซื้อรายสินค้า (ปุ่มขวาล่างแบบ ZORT) — ส่งออกแถวที่จอแสดงอยู่ตรง ๆ ไม่คิดเลขใหม่ */
  function downloadItemsExcel() {
    const head = [by === 'sku' ? 'รหัสสินค้า' : 'กลุ่ม', by === 'sku' ? 'สินค้า' : 'จำนวนรหัสในกลุ่ม', 'จำนวน', 'ยอดซื้อ (บาท)']
    const body = itemRows.map((r) => [by === 'sku' ? (r.sku ?? '') : (r.groupKey ?? ''), by === 'sku' ? (r.name ?? '') : String(r.skus ?? ''), String(r.qty ?? ''), String(r.amount ?? '')])
    /* ไฟล์ไม่ครบ (ตัดแถว/กรองคำค้น) ⇒ บอกในบรรทัดแรก + ชื่อไฟล์ ไม่ให้ยอดใน Excel อ่านเหมือนครบ (ผู้ตรวจ 03:01 P2) */
    const ไม่ครบ = [itemsCut > 0 ? `ขาดอีก ${itemsCut} รหัสที่ระบบตัดไว้` : '', itemQ.trim() ? `กรองด้วยคำค้น "${itemQ.trim()}"` : ''].filter(Boolean)
    const หมายเหตุ = ไม่ครบ.length ? [[`⚠️ ไฟล์นี้ไม่ครบ: ${ไม่ครบ.join(' · ')} — มีเฉพาะ ${body.length} แถวที่จอแสดง`]] : []
    const csv = [...หมายเหตุ, head, ...body].map((r) => r.map(ช่องCSV).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `ยอดซื้อรายสินค้า-${from}-ถึง-${to}${ไม่ครบ.length ? '-ไม่ครบ' : ''}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const newest = (rows ?? []).reduce((a: string, r) => (r.po_date && r.po_date > a ? r.po_date : a), '')

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'md:pb-[45px] md:!pr-[39px]' : ''}`}>{/* ZORT: การ์ดสุดท้าย→ท้ายหน้าห่าง 87 */}{/* 29 ธ.ค. c2 (ภาพ z2812c/z17 VH1160): ZORT ทุกการ์ดจบขวา x1395 (เรา 1410) ⇒ ขวา 24+15 — น่าจะเป็นช่องแถบเลื่อนของ ZORT ในภาพนี้ */}
      <PageHead
        title="ยอดซื้อ"
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — จอ ZORT /Dashboard/BuyReport ไม่มี (ภาพที่เก็บไว้) */
        /* 🧩 ฟีเจอร์เสริมของเรา (ZORT ไม่มี) ⇒ ย่อเป็น ⓘ บนแถวหัวจอ (CEO 02:37 — กติกาทุกหน้า) · กดแล้วตารางเปิดเต็มที่ตำแหน่งเดิม */
        actions={เหมือนZORT ? <button type="button" onClick={() => setดูรายใบ((v) => !v)} aria-expanded={ดูรายใบ} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37" className="text-[12.5px] text-gray-500 hover:underline">ⓘ ตารางรายใบ</button> : undefined}
      />

      {/* 🏬 เลือกร้าน — ส่งให้ทั้งตารางรายใบและตารางรายสินค้า (ยิงทั้งสองเส้นด้วย store เดียวกัน) */}
      {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีแถวเลือกร้าน ⇒ ตัวเลือกร้านย้ายไปท้ายบรรทัดช่วงวัน (ท่าเดียวกับจอรายการซื้อ) */}
      {!เหมือนZORT && <StorePicker value={store} disabled={loading}
        onChange={(v) => { setStore(v); load(v) }}
        note="ยอดซื้อทั้งหน้านี้เป็นของร้านที่เลือกเท่านั้น — เส้นใบซื้อตอบทีละร้าน" />}

      {/* 🔴 เทียบว่าท่อใช้ร้านเดียวกับที่จอขอจริง (เดิมส่ง store= ไปแล้วไม่เคยอ่านคำตอบ) */}
      <StoreEcho ขอ={store} ได้={all?.store} ท่อเลือกให้={all?.storeDefaulted} />

      {/* 📐 โหมดเหมือน ZORT (ภาพ /Dashboard/BuyReport 19 ต.ค. 2569): บรรทัดช่วงวัน Kanit 24 ห่างหัวจอ ~24 */}
      <div className={เหมือนZORT ? 'flex flex-wrap items-center gap-x-[17px] gap-y-2 mt-[32px] mb-[29px]' : 'flex flex-wrap items-center gap-3 -mt-1 mb-4'}>
        <p className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[20px] leading-[30px] font-normal text-[#3e3e3e]" : 'text-[17px] font-semibold text-gray-800'}>
          {เหมือนZORT && from === ต้นเดือนแบบZORT(3) ? <>ย้อนหลัง 3 เดือน ({thaiShort(from)} - {thaiShort(to)})</> : <>{thaiShort(from)} – {thaiShort(to)}</>}
        </p>
        <button onClick={() => setAdv((v) => !v)} className={`hover:underline ${เหมือนZORT ? 'text-[14px] text-[#868e96]' : 'text-[12.5px] text-blue-600'}`}>{/* ZORT: 14px #868e96 (DOM 1 ธ.ค.) */}
          ค้นหาขั้นสูง
        </button>
        {เหมือนZORT && store === 'z2' && <div className="ml-auto min-w-0"><StorePicker value={store} disabled={loading}
          onChange={(v) => { setStore(v); load(v) }}
          note="ยอดซื้อทั้งหน้านี้เป็นของร้านที่เลือกเท่านั้น — เส้นใบซื้อตอบทีละร้าน" /></div>}
      </div>

      {adv && (
        <div className="bg-white border border-gray-200 rounded-md px-4 py-3 mb-4 flex flex-wrap items-end gap-4">
          <label className="text-[12.5px] text-gray-600">
            ตั้งแต่
            <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); if (วันครบ(e.target.value)) void load(store, by, e.target.value, to) }}
              className="block mt-1 text-[12.5px] border border-gray-300 rounded px-2.5 py-1.5" />
          </label>
          <label className="text-[12.5px] text-gray-600">
            ถึง
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); if (วันครบ(e.target.value)) void load(store, by, from, e.target.value) }}
              className="block mt-1 text-[12.5px] border border-gray-300 rounded px-2.5 py-1.5" />
          </label>
          {/* 🗓️ ช่วงสำเร็จรูปให้ครบตามที่ ZORT มี (กดดูจอ ZORT เอง 16 ก.ย. 2569:
                 1/3/6 เดือน · 1 ปี · วันนี้ · เมื่อวานนี้ · เดือนนี้ · เดือนที่แล้ว)
                 ⚠️ ทุกปุ่มตั้งทั้ง `from` และ `to` เอง ⇒ ไม่มีปุ่มไหนที่กดแล้วได้ช่วงครึ่ง ๆ */}
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              ['วันนี้', () => [todayIso(), todayIso()]],
              ['เมื่อวานนี้', () => [dayAgoIso(1), dayAgoIso(1)]],
              ['เดือนนี้', () => [monthStartIso(0), todayIso()]],
              ['เดือนที่แล้ว', () => [monthStartIso(1), monthEndIso(1)]],
              ['ย้อนหลัง 1 เดือน', () => [ต้นเดือนแบบZORT(1), todayIso()]],
              ['ย้อนหลัง 3 เดือน', () => [ต้นเดือนแบบZORT(3), todayIso()]],
              ['ย้อนหลัง 6 เดือน', () => [isoAgo(6), todayIso()]],
              ['ย้อนหลัง 1 ปี', () => [isoAgo(12), todayIso()]],
            ] as [string, () => [string, string]][]).map(([label, range]) => {
              const [f, t] = range()
              const on = from === f && to === t
              return (
                <button
                  key={label}
                  type="button"
                  /* 🔴 เปลี่ยนช่วงวันแล้ว **ต้องยิงใหม่** เพราะตารางรายสินค้ากรองที่เซิร์ฟเวอร์แล้ว
                     (ของเดิมกรองในเครื่องอย่างเดียวจึงไม่ต้องยิง — ลืมข้อนี้จะได้ตารางของช่วงก่อน) */
                  onClick={() => { setFrom(f); setTo(t); void load(store, by, f, t) }}
                  className={`text-[12.5px] rounded-full px-2.5 py-1 border ${
                    on ? 'bg-[#eef1fa] border-[#4165ed] text-[#2b3f9e] font-medium'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}`} aria-pressed={on}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {cutRows && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
          🔴 <b>ใบซื้อถูกตัด</b> — ท่อบอกว่ามี {fmtNum(Number(all?.total) || 0)} ใบ แต่จอดึงมาได้ {fmtNum(rows?.length ?? 0)} ใบ
          {' '}⇒ <b>ยอดรวมและกราฟด้านล่างยังไม่ครบ</b> อย่าเพิ่งเอาไปตัดสินใจ
        </div>
      )}

      {error && <ErrorBox title="ดึงยอดซื้อไม่ได้">{error}</ErrorBox>}
      {loading && !rows && <LoadingState />}

      {rows && (
        <>
          {/* 📐 โหมดเหมือน ZORT: การ์ดคู่สูงอย่างน้อย 426 ตามภาพ ZORT (การ์ดกราฟของ ZORT สูงคงที่ แม้ข้อมูลน้อย) */}
          <div className={เหมือนZORT ? 'grid grid-cols-1 lg:grid-cols-2 gap-[30px] items-start -mb-[12px] [&>*]:min-h-[426px] [&>*:last-child]:min-h-[438px]' : 'grid grid-cols-1 lg:grid-cols-2 gap-4'}>
            <Card padded={!เหมือนZORT} className={เหมือนZORT ? 'px-5 py-[14px]' : ''}>
              {เหมือนZORT ? <div className="mb-1"><ZortCardTitle วงเล็ก รูป="🛒">สรุปยอดซื้อ</ZortCardTitle></div> : <div className="flex items-center gap-2 mb-1">
                <span className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center text-[15px]">🛒</span>
                <p className="text-[15px] font-semibold text-gray-900">สรุปยอดซื้อ</p>
              </div>}
              {/* 📐 ZORT วางยอด/คำว่าไม่มียอดซื้อ กลางการ์ดสูง (ภาพ 29 พ.ย. 2569) */}
              <div className={`flex flex-col items-center justify-center ${เหมือนZORT ? 'pt-[150px] pb-12' : 'py-12'}`}>
                {หัวยอด > 0
                  ? (
                    <p className="font-['Lato','Boon',sans-serif] text-[36px] font-semibold text-[#337ab7] leading-none">
                      {fmtMoney(หัวยอด)}<span className="text-[15px] text-gray-500 font-normal"> บาท</span>
                    </p>
                  )
                  : <p className={`${เหมือนZORT ? "font-['Lato'] text-[36px] font-semibold text-[#337ab7] leading-[44px] -mt-[8.5px] mb-[7px]" : "text-[30px] font-bold text-blue-600 leading-none"}`}>ไม่มียอดซื้อ</p>}{/* 29 ธ.ค. c2 (ภาพ z2812c/z17): หมึก ZORT เริ่ม y394 เรา 396 ⇒ ขึ้น 2 · mb ชดเชยให้ปุ่มอยู่ที่เดิม (ตรงแล้ว) */}
                {/* โหมดเหมือน ZORT: การ์ดมีแค่ยอด — บรรทัดนับใบอยู่หลังปุ่ม ⓘ · มีคำเตือนเมื่อไหร่โชว์เสมอ */}
                <p className={`text-[12.5px] text-gray-500 mt-2 ${เหมือนZORT && !cutRows && !(voided.length > 0 && !หักยกเลิกได้) ? 'zort-note' : ''}`}>
                  {fmtNum(จำนวนใบหัว)} ใบ ในช่วงที่เลือก
                  {voided.length > 0 && (หักยกเลิกได้
                    ? <span className="block text-gray-400">ไม่นับใบยกเลิก {fmtNum(voided.length)} ใบ ({fmtMoney(voidedSum)} บาท) แบบ ZORT</span>
                    : <span className="block text-amber-800">⚠️ ยอดนี้ยังรวมใบยกเลิก — โหลดแถวมาไม่ครบ จึงหักออกไม่ได้</span>)}
                  {cutRows && <span className="block text-amber-800">⚠️ กราฟและตารางข้างล่างคิดจาก {fmtNum(inRange.length)} ใบที่โหลดมาเท่านั้น</span>}
                </p>
                <button onClick={downloadExcel}
                  className={เหมือนZORT ? `mt-[2px] ${ZORT_EXPORT_BTN}` : 'mt-5 text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded px-3.5 py-1.5 hover:bg-gray-50'}>
                  {เหมือนZORT && <ไอคอนไฟล์ />}Download Excel
                </button>
              </div>
            </Card>

            <Card padded={!เหมือนZORT} className={เหมือนZORT ? 'pl-[13px] pr-[20px] py-[11px]' : ''}>{/* 6 ธ.ค.: ภาพ 941 ไม่มีแถบเลื่อน ตัวเลือก/ปุ่มช่วงจบขวา x1390 ⇒ ขวา 20 */}{/* ZORT: การ์ดรายงานช่องในข้าง 13 (DOM 1 ธ.ค.: การ์ด x835 กราฟ x848) */}
              <div className={`flex items-center justify-between gap-2 ${เหมือนZORT ? 'mb-[25px]' : 'mb-2'}`}>
                {เหมือนZORT ? <ZortCardTitle วงเล็ก รูป="↗">รายงาน</ZortCardTitle> : <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-sky-50 flex items-center justify-center text-[15px]">📈</span>
                  <p className="text-[15px] font-semibold text-gray-900">รายงาน</p>
                </div>}
                {/* 🔄 **เปลี่ยนจากป้ายนิ่งเป็น dropdown ปิดตัวเลือก 4 ต.ค. 2569** (ตอนเทียบ ZORT ทุกหน้า)
                    เดิมเป็น `<span>` คำว่า "ยอดซื้อรวม" เพราะเรามีชนิดเดียวจริง ๆ — เจตนาถูก
                    แต่ผลคือ **คนอ่านไม่รู้เลยว่า ZORT มีมุมมองที่สองอยู่** ⇒ เทียบสองจอแล้วคิดว่าตรงกันแล้ว
                    อ่าน DOM สด `/Dashboard/BuyReport` 4 ต.ค. 2569: select `typeoption` มีสองค่า
                      **ยอดซื้อรวม · ยอดซื้อตามหมวดหมู่**
                    ⇒ โชว์ทั้งสองค่า แล้ว **ปิด (disabled) ตัวที่ยังทำไม่ได้พร้อมเหตุผล**
                       ไม่ใช่ปุ่มหลอก เพราะกดไม่ได้และบอกเหตุไว้ตรงนั้น (ท่าเดียวกับจอยอดขาย `/sales`)
                    ⚠️ ข้อมูลรายหมวด **มีแล้ว** — ตารางข้างล่างในจอนี้จัดกลุ่มตามหมวดได้อยู่ (`by=category`)
                       ที่ขาดคือ "กราฟรายหมวด" ⇒ เหตุผลต้องเขียนว่าจอยังไม่ได้ทำ ไม่ใช่ข้อมูลไม่มี
                    🔄 **แก้เหตุผลอีกรอบ 16 ต.ค. 2569** — อ่านกราฟจริงของ ZORT ด้วย --เลือก typeoption=1 แล้ว:
                       เป็นเส้นหนึ่งเส้นต่อหมวด **ตามช่วงเวลา** ⇒ ต้องมียอดรายหมวด×ช่วงเวลา ซึ่งท่อยังไม่ส่ง (มีแต่ยอดรวมทั้งช่วง)
                       ⇒ ประโยค "ข้อมูลมีแล้ว" เป็นเท็จสำหรับกราฟนี้ · ขอท่อแล้ว (series=day|month) */}
                <select
                  value={chartView}
                  onChange={(e) => setChartView(e.target.value === 'cat' ? 'cat' : 'total')}
                  /* 📏 วัด DOM /Dashboard/BuyReport 20 ต.ค. 2569: Boon 14 สูง 40 กว้าง 149 */
                  className={คลาสตัวเลือก("font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white text-gray-700 max-w-full min-w-0", 'w-[149px] max-w-full relative top-[9px]')}
                >
                  <option value="total">ยอดซื้อรวม</option>
                  <option value="cat">ยอดซื้อตามหมวดหมู่</option>
                </select>
              </div>
              {chartView === 'cat'
                ? <CategorySeriesChart data={catSeries.data} err={catSeries.err} />
                /* 📐 โหมดเหมือน ZORT: กราฟเส้นแบบ ZORT มีจุด (DOM /Dashboard/BuyReport 21 ต.ค. 2569: svg 449×300 · คำอธิบาย ยอดซื้อรวม · ป้ายเดือนเอียง) — ตัวร่วมกับจอยอดขาย */
                : เหมือนZORT ? <div className="w-[528px] max-w-full ml-[7px]">{/* 29 ธ.ค. c2 (ภาพ z2812c/z17): กล่องเทา ZORT x848–1376 เรา x841 ⇒ เลื่อนเฉพาะกราฟขวา 7 (หัว/ตัวเลือกคงที่) */}<ZortLineChart จุด กว้างวิว={528} ผัง={ผังกราฟZ} legend="ยอดซื้อรวม" ป้ายกำกับ="กราฟยอดซื้อ" points={points} /></div> : <BuyChart points={points} />}
              {chartView === 'total' && กราฟ.โครงขาด && (
                <p className="text-[12.5px] text-amber-800 mt-1">
                  ⚠️ <b>ช่วงวันที่เลือกยาวเกินที่กราฟไล่ได้</b> — โครงเวลาถูกตัดที่ 400 ช่อง
                  {' '}⇒ <b>กราฟนี้ไม่ครบทั้งช่วง</b> ให้ย่อช่วงวัน หรือเปลี่ยนความละเอียดเป็นเดือน/ปี
                </p>
              )}
              {/* มุมรายหมวดยังมีแค่รายเดือน ⇒ ซ่อนปุ่มช่วงเวลา (กดแล้วไม่เกิดอะไร = ปุ่มหลอก) */}
              {chartView === 'total' && <div className={`flex items-center ${เหมือนZORT ? 'mt-[12px] justify-between' : 'mt-2 justify-end gap-1'}`}>
                {/* 📐 ZORT มีไอคอนสลับกราฟเส้น/แท่งมุมซ้ายล่าง — ของเรามีกราฟเส้นแบบเดียว ⇒ ไอคอนแท่งจาง กดไม่ได้ */}
                {เหมือนZORT && (
                  <span className="flex items-center gap-2 text-[#4165ed]">
                    <svg aria-label="กราฟเส้น (กำลังแสดง)" role="img" width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1 1v12h14" /><path d="M3 10l3-4 3 2 5-6" /></svg>
                    <span aria-disabled="true" title="กราฟแท่ง — จอนี้ยังมีแต่กราฟเส้น" className="opacity-30 cursor-not-allowed"><svg aria-hidden width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1 1v12h14" /><path d="M4 12V8M7 12V5M10 12V7M13 12V3" /></svg></span>
                  </span>
                )}
                <span className={เหมือนZORT ? 'flex items-center' : 'contents'}>
                {GRAINS.map((g) => (
                  <button key={g.id} onClick={() => setGrain(g.id)}
                    className={เหมือนZORT
                      /* 📐 ZORT: กลุ่มปุ่มกรอบติดกัน ตัวที่เลือกขีดเส้นใต้ (แบบเดียวกับจอยอดขาย) */
                      ? `text-[12px] px-[9px] h-[28px] bg-white border border-[#ced4da] -ml-px first:ml-0 first:rounded-l last:rounded-r text-[#3e3e3e] hover:bg-gray-50 ${grain === g.id ? 'underline' : ''}`
                      : `text-[12.5px] px-2.5 py-1 rounded border ${grain === g.id ? 'border-gray-400 text-gray-900 font-semibold underline' : 'border-gray-200 text-gray-500'}`} aria-pressed={grain === g.id}>
                    {g.label}
                  </button>
                ))}
                </span>
              </div>}
            </Card>
          </div>

          {/* ⚠️ กล่องนี้คือส่วนที่กัน "ว่าง = ไม่เคยซื้อของ" — ห้ามถอด */}
          {sum === 0 && (all?.total ?? 0) > 0 && (
            <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 mt-3 leading-relaxed">
              ช่วงที่เลือกไม่มีใบซื้อ <b>แต่ไม่ได้แปลว่าร้านไม่เคยซื้อของ</b> — ในคลังเงามีใบซื้อทั้งหมด
              {/* ตรวจแล้ว: กล่องนี้เรนเดอร์เฉพาะเมื่อ `(all?.total ?? 0) > 0` (เงื่อนไขข้างบน) ⇒ ตรงนี้ total เป็นตัวเลข > 0 เสมอ · `?? 0` เข้าไม่ถึง */}
              <b> {fmtNum(all?.total ?? 0)} ใบ</b>
              {/* 🔴 **ยอดรวมที่ท่อไม่ได้ส่งมา ห้ามเขียนว่า "รวม 0 บาท"** (เจอตอนกวาดจริง 14 ก.ย. 2569)
                  กล่องนี้มีไว้บอกว่า "ร้านเคยซื้อของนะ" ⇒ ถ้าเติม 0 ลงไปด้วย มันจะกลายเป็น
                  "เคยซื้อ 2 ใบ มูลค่ารวมศูนย์บาท" ซึ่งเป็นคนละเรื่องและไม่มีอะไรฟ้อง
                  ⚠️ โรคเดียวกับจอการเงินที่บวกแถวว่างแล้วบอกว่ารายรับศูนย์บาท */}
              {typeof all?.amount === 'number'
                ? <> รวม <b>{fmtMoney(all.amount)} บาท</b></>
                : <> (<b>ยังไม่รู้ยอดรวม</b> — ท่อไม่ได้ส่งมา ไม่ใช่ว่าเป็นศูนย์)</>}
              {newest && <> · ใบล่าสุด <b>{thaiDate(newest)}</b></>} ⇒ กด <b>ค้นหาขั้นสูง</b> แล้วขยายช่วงเวลา
            </div>
          )}

          {/* ── ตารางยอดซื้อรายสินค้าแบบ ZORT ── */}
          <Card padded={false} className={เหมือนZORT ? 'mt-[42px]' : 'mt-4'}>
            <div className={`flex flex-wrap items-center gap-3 px-4 md:px-5 ${เหมือนZORT ? 'pt-[20px] pb-[20px] md:!pr-[20px]' : 'pt-4 pb-2'}`}>{/* 6 ธ.ค. ภาพ ZORT: ตัวเลือก/ช่องค้นหาเริ่มซ้ายกว่าเรา 12 */}
              {เหมือนZORT ? <div className="mr-auto flex items-center gap-[6px]"><ZortCardTitle รูป="▥">ยอดซื้อ</ZortCardTitle>
                {/* ZORT มีปุ่มรีเฟรชหลังชื่อการ์ด — ของเราโหลดข้อมูลทั้งจอใหม่ (GET อย่างเดียว) */}
                <button type="button" onClick={() => load()} disabled={loading} title="โหลดยอดซื้อใหม่" aria-label="โหลดยอดซื้อใหม่"
                  className="text-[#3e3e3e] disabled:opacity-40 disabled:cursor-wait">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M13.5 6.5A5.6 5.6 0 0 0 3.2 4.6M2.5 9.5a5.6 5.6 0 0 0 10.3 1.9" /><path d="M3 2v2.8h2.8M13 14v-2.8h-2.8" /></svg>
                </button></div> : <div className="flex items-center gap-2 mr-auto">
                <span className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center text-[15px]">📊</span>
                <p className="text-[15px] font-semibold text-gray-900">ยอดซื้อ</p>
              </div>}
              {/* 📦 dropdown จัดกลุ่ม — ผังเดียวกับ `tableoption` ของ ZORT
                     (สินค้า · หมวดหมู่ · ผู้ติดต่อ · ผู้ใช้งาน · คลัง/สาขา)
                     🔴 "ผู้ใช้งาน" ปิดไว้พร้อมเหตุผล — ท่อตอบ ok:false ว่ากระจกใบซื้อไม่ได้เก็บผู้สร้างใบ
                        (เปิดให้เลือกแล้วขึ้นแดงทีหลัง = ปุ่มหลอก) */}
              <select
                value={by}
                onChange={(e) => {
                  const v = e.target.value as 'sku' | 'category' | 'vendor' | 'warehouse'
                  setBy(v); void load(store, v)
                }}
                /* 📏 วัด DOM /Dashboard/BuyReport 20 ต.ค. 2569: ตัวเลือกจัดกลุ่ม Boon 14 สูง 40 กว้าง 200 */
                className={คลาสตัวเลือก("font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white text-gray-700", 'w-[200px] max-w-full')}
              >
                <option value="sku">สินค้า</option>
                <option value="category">หมวดหมู่</option>
                <option value="vendor">ผู้ติดต่อ</option>
                {/* ลำดับตาม ZORT: สินค้า · หมวดหมู่ · ผู้ติดต่อ · ผู้ใช้งาน · คลัง/สาขา (อ่านจอจริง 16 ต.ค. 2569) */}
                <option value="user" disabled>ผู้ใช้งาน (กระจกใบซื้อไม่เก็บผู้สร้างใบ)</option>
                <option value="warehouse">คลัง/สาขา</option>
              </select>
              <span className={`relative inline-block ${เหมือนZORT ? 'ml-[12px]' : ''}`}>{/* ภาพ 19 ธ.ค.: ช่องค้นหาจบ x1390 ห่างตัวเลือก 24 สูง 40 ตัว 14 */}
                {เหมือนZORT && <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#adb5bd" strokeWidth="2" className="absolute left-[20px] top-1/2 -translate-y-1/2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>}
                <input value={itemQ} onChange={(e) => setItemQ(e.target.value)} placeholder="พิมพ์คำค้นหา"
                  className={`text-[12.5px] border border-gray-300 w-[200px] ${เหมือนZORT ? 'rounded-full pl-[42px] pr-3 h-10 !text-[14px] !border-[#adb5bd]' : 'rounded px-2.5 py-1.5'}`} />
              </span>
            </div>

            {/* 🔴 **ป้ายบอกขอบเขตของตารางทั้งใบ ต้องอยู่เหนือตาราง** (ย้ายขึ้นมา 12 ก.ย. 2569)
                เดิมอยู่ใต้ตาราง (ซึ่งยาวได้ถึง 200 แถว) ⇒ คนเลือกช่วงวันที่ไว้ข้างบน
                แล้วอ่านตารางนี้ว่าเป็นของช่วงนั้น — ผิดทั้งใบ โดยไม่มีอะไรดูขัดตา
                กฎที่ CEO ยกขึ้นเป็นกติกา 12 ก.ย.: ป้ายขอบเขตมาก่อนตัวเลข ·
                รายละเอียดวิธีคิด (เช่น "ที่ขาดคือรหัสยอดน้อยสุด") ปล่อยไว้ท้ายตารางได้ */}
            {items && (
              <p className={`text-[12.5px] text-amber-900 bg-amber-50 border-y border-amber-300 px-4 py-2.5 leading-relaxed ${
                /* ยอดสองชั้นต่างกัน = ต้องเห็นเสมอ · ตรงกัน = เป็นข้อมูลประกอบ อยู่หลังปุ่ม ⓘ */
                เหมือนZORT && !(typeof all?.amount === 'number' && Math.abs((items.amount ?? 0) - all.amount) > 1) ? 'zort-note' : ''}`}>
                {/* 🔄 **ข้อความนี้เคยเขียนว่า "ตารางนี้เป็นยอดทุกช่วงเวลา ไม่ได้ขยับตามช่วงวันที่"**
                       ซึ่งจริงตอนนั้น (ท่อไม่รับ from/to) แต่ **16 ก.ย. 2569 ท่อรับแล้ว** (gucut-web e3071fb)
                       ⇒ ถ้าปล่อยไว้จะกลายเป็นคำโกหกทันที · ตอนนี้ตารางนี้กรองช่วงเดียวกับหัวจอแล้ว
                       (ป้ายวันจริงมาจาก `dateScope` ของท่อ อยู่ใต้บรรทัดนี้) */}
                📦 ในช่วงที่เลือก: รวม <b>{fmtNum(items.skus ?? 0)}</b> {by === 'sku' ? 'รหัส' : 'กลุ่ม'}
                จาก <b>{fmtNum(items.lines ?? 0)}</b> บรรทัด เป็นเงิน <b>{fmtMoney(items.amount ?? 0)}</b> บาท
                {typeof all?.amount === 'number' && Math.abs((items.amount ?? 0) - all.amount) > 1 && (
                  <>
                    {' '}· ต่างจากยอดรวมใบซื้อในหัวจอ <b>{fmtMoney(Math.abs(all.amount - (items.amount ?? 0)))}</b> บาท
                    {/* 🔴 สองยอดนี้คิดคนละชั้น — เขียนไว้ ไม่ใช่ปล่อยให้คนคิดว่าตัวใดตัวหนึ่งผิด */}
                    <br /><span className="text-gray-500">
                      ยอดตารางนี้คิดจาก<b>บรรทัดสินค้า</b> · ยอดในหัวจอคิดจาก<b>หัวใบ</b>
                      {' '}⇒ ต่างกันได้เมื่อบางใบไม่มีรายการสินค้าแนบมา หรือหัวใบมีค่าใช้จ่ายอื่นรวมอยู่
                    </span>
                  </>
                )}
              </p>
            )}

            {/* 🏬 ขอบเขตร้านของ **ตารางรายสินค้า** — อ่านจากคำตอบ `list=purchaseitems` (`items`) เท่านั้น
                🔴 **แก้ความผิดพลาดของผมเอง 15 ก.ย. 2569 (ใบ t_mu2lhpff)**
                   รอบก่อน (c092304) ผมวาง `all?.storeScope` (มาจาก `list=purchases`) ไว้ตรงนี้
                   ทั้งที่ตารางข้างล่างนี้เป็น **ตารางรายสินค้า** ที่มาจากอีกเส้นหนึ่ง
                   ⇒ เป็นการ **ยืมป้ายข้ามคำตอบ** ซึ่งเป็นสิ่งที่ตัวเองเขียนห้ามไว้ในคอมเมนต์เดียวกัน
                   ⇒ ตอนนั้น `purchaseitems` ยังไม่ส่งช่องนี้ ป้ายจึง "ดูถูก" เพราะสองเส้นเป็น z1 พอดี
                      **นั่นคืออาการที่อันตรายที่สุด — ถูกด้วยความบังเอิญ**
                   ⇒ ตอนนี้ท่อส่งแล้ว (gucut-web ab69ec5) จึงอ่านของตัวเองได้ตรง ๆ
                ⚠️ ไม่มีช่อง = ไม่แสดง · ห้ามยืมจากเส้นอื่นแม้จะเป็นเรื่องซื้อเหมือนกัน */}
            <div className={เหมือนZORT ? 'zort-note' : undefined}><StoreScopeLine scope={items?.storeScope} /></div>
            {/* 🗓️ **ขอบเขตวันของตารางนี้ มาจากท่อ (`dateScope`) ไม่ใช่จอเขียนเอง**
                   เพราะบั๊กที่เพิ่งแก้คือ "ตารางนี้เป็นยอดตลอดกาลทั้งที่จอเลือกช่วงไว้"
                   ⇒ ให้ท่อเป็นคนบอกว่ากรองด้วยวันอะไร จะได้ไม่มีวันหลุดอีก */}
            {items?.dateScope && (
              <p className={`text-[11.5px] text-gray-500 px-4 md:px-5 pb-1 ${เหมือนZORT ? 'zort-note' : ''}`}>🗓️ {items.dateScope}</p>
            )}

            <TableWrap>
              <table className="w-full min-w-[760px]">
                <thead className={เหมือนZORT ? 'bg-white' : 'bg-white border-b border-gray-200'}>{/* ZORT หัวตารางสูง 44 ไม่มีเส้นใต้ */}
                  <tr>
                    {/* หัวคอลัมน์เปลี่ยนตามการจัดกลุ่ม — ไม่งั้นคนอ่านว่า "รหัสสินค้า" แต่เห็นชื่อหมวด */}
                    <th className={`${TH_KANIT} ${หัวฟ้า}`} style={zw3(264)}>{
                      by === 'sku' ? 'รหัสสินค้า'
                        : by === 'category' ? 'หมวดหมู่'
                          : by === 'vendor' ? 'ผู้ติดต่อ (ผู้ขาย)' : 'คลัง / สาขา'
                    }</th>
                    <th className={`${TH_KANIT} ${หัวฟ้า}`} style={zw3(200)}>{by === 'sku' ? 'สินค้า' : 'จำนวนรหัสในกลุ่ม'}</th>
                    <th className={`${THR_KANIT} ${หัวฟ้า}`} style={zw3(172)}>จำนวน</th>
                    <th className={`${THR_KANIT} ${หัวฟ้า}`} style={zw3(342)}>ยอดซื้อ (บาท)</th>
                    <th className={THR_KANIT} style={zw3(81)}>ยอดซื้อ (%)</th>
                    {เหมือนZORT && <th className={THR_KANIT} aria-hidden />}{/* ZORT: คอลัมน์ว่างท้าย (ภาพ /Dashboard/BuyReport 29 พ.ย.: หัวคอลัมน์จบที่ x1289) */}
                  </tr>
                </thead>
                <tbody>
                  {/* ZORT: แถวว่างคำว่า ไม่มีข้อมูล ตัว 14 สีเข้ม ใต้หัว 33 (ภาพ 19 ธ.ค.) · ดึงพังยังใช้กล่องเตือนเดิม */}
                  {itemRows.length === 0 && เหมือนZORT && !itemsErr && (
                    <tr><td colSpan={6} className="pt-[33px] pb-[66px] text-center text-[14px] leading-5 text-[#3e3e3e]">{loading ? 'กำลังโหลด…' : 'ไม่มีข้อมูล'}</td></tr>
                  )}
                  {itemRows.length === 0 && !(เหมือนZORT && !itemsErr) && (
                    <EmptyState
                      cols={เหมือนZORT ? 6 : 5}
                      icon={itemsErr ? '⚠️' : เหมือนZORT ? '' : '📦'}
                      title={itemsErr ? 'ดึงรายการสินค้าในใบซื้อไม่ได้' : 'ไม่มีข้อมูล'}
                      detail={itemsErr
                        ? `ตารางนี้ว่างเพราะระบบถามข้อมูลไม่สำเร็จ ไม่ใช่เพราะไม่เคยซื้อสินค้า — ${itemsErr}`
                        : เหมือนZORT ? undefined : (itemQ ? 'ไม่พบสินค้าที่ค้นหา' : 'ยังไม่มีรายการสินค้าในใบซื้อ')} />
                  )}
                  {itemRows.map((r) => (
                    /* 🔴 โหมดจัดกลุ่ม (by≠sku) ท่อส่ง `groupKey` มาแทนรหัส/ชื่อ
                       ⇒ คอลัมน์แรกต้องเปลี่ยนความหมายด้วย ไม่ใช่โชว์ช่องว่างเพราะไม่มี `sku` */
                    <tr key={r.sku ?? r.groupKey} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                      <td className={`${TD} ${by === 'sku' ? 'text-blue-600' : 'text-gray-700'} whitespace-nowrap`}>
                        {by === 'sku' ? r.sku : (r.groupKey || '—')}
                      </td>
                      <td className={TD}>
                        {by === 'sku' && r.sku
                          ? (
                            <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="text-[#337ab7] hover:underline">
                              {r.name || '—'}
                            </Link>
                          )
                          : (
                            <span className="text-gray-500">
                              {typeof r.skus === 'number' ? `${fmtNum(r.skus)} รหัสสินค้าในกลุ่มนี้` : '—'}
                            </span>
                          )}
                        {r.lastDate && (
                          <span className="block text-[11.5px] text-gray-400">
                            ซื้อล่าสุด {thaiDate(r.lastDate)}{r.orders ? ` · ${fmtNum(r.orders)} ใบ` : ''}
                          </span>
                        )}
                      </td>
                      {/* 🔴 ช่องพวกนี้เป็น optional ในชนิดข้อมูล ⇒ `?? 0` ทำให้ "ท่อไม่ส่งมา" กลายเป็นเลข 0
                          ในตารางที่คนเอาไปดูว่าซื้อของตัวไหนไปเท่าไหร่ (แก้ 16 ก.ย. 2569)
                          ⇒ ไม่มีค่า ⇒ ขีด ตามธรรมเนียมของทั้งระบบ · มีค่า 0 จริงยังโชว์ 0 เหมือนเดิม */}
                      <td className={TDR}>{typeof r.qty === 'number' ? fmtNum(r.qty) : <span className="text-gray-300">—</span>}</td>
                      <td className={TDR}>{typeof r.amount === 'number' ? fmtMoney(r.amount) : <span className="text-gray-300">—</span>}</td>
                      <td className={TDR}>
                        {typeof r.amount === 'number' && itemsTotal > 0
                          ? `${((r.amount / itemsTotal) * 100).toFixed(1)}%`
                          : <span className="text-gray-300">—</span>}
                      </td>
                      {เหมือนZORT && <td aria-hidden />}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            {เหมือนZORT && (
              <div className="flex justify-end px-5 pb-[25px] -mt-[16px] relative">{/* ZORT: Download Excel ขวาล่างในการ์ดรายสินค้า (ภาพ /Dashboard/BuyReport 29 พ.ย.) */}
                <button onClick={downloadItemsExcel} disabled={loading || !!itemsErr} className={`${ZORT_EXPORT_BTN} disabled:cursor-not-allowed`} title={itemsErr ? 'ดึงรายการสินค้าไม่สำเร็จ — ส่งออกไม่ได้ (ไฟล์จะอ่านเหมือนไม่มีการซื้อ)' : loading ? 'กำลังโหลด…' : itemRows.length === 0 ? 'ยังไม่มีแถว — ไฟล์จะมีแค่หัวคอลัมน์' : undefined}><ไอคอนไฟล์ />Download Excel</button>
              </div>
            )}

            {/* 🔴 **ห้ามตัดแถวเงียบ** — บรรทัดสรุปข้างบนบอก 217 รหัส แต่ตารางมี 200 แถว
                บรรทัดสรุปที่ถูก + ตารางที่ไม่ครบ = อ่านแล้วเข้าใจผิดว่าเห็นครบทุกรหัสแล้ว
                ซึ่งอันตรายกว่าตัวเลขผิดตรง ๆ เพราะไม่มีอะไรดูขัดตา
                ✅ ตอนนี้ท่อส่ง `truncated` มาเองแล้ว ⇒ อ่านจากท่อก่อน แล้วค่อยถอยไปเทียบ `skus` */}
            {itemsCut > 0 && (
              <p className="text-[12.5px] text-gray-600 bg-gray-50 border-t border-gray-200 px-4 py-2.5 leading-relaxed">
                ตารางนี้แสดง <b>{fmtNum(itemAll.length)}</b> จาก <b>{fmtNum(Number(items?.skus ?? 0))}</b> รหัส
                — ขาดอีก <b>{fmtNum(itemsCut)}</b> รหัส เป็นเงิน{' '}
                <b>{fmtMoney(Math.max(0, Number(items?.amount ?? 0) - itemsTotal))}</b> บาท
                (ท่อคืนได้สูงสุด 200 แถวต่อครั้ง · ที่ขาดคือรหัสที่ยอดเงินน้อยที่สุด) ·
                คอลัมน์ <b>%</b> คิดจากผลรวมของ <b>แถวที่แสดงจริง</b> ไม่ใช่ยอดรวมในบรรทัดข้างบน
              </p>
            )}
          </Card>

          {/* ── ตารางรายใบซื้อ (ของเราเอง ZORT ไม่มีจอนี้) ──
              📐 โหมดเหมือน ZORT (REA 20 ต.ค. 2569: จอ ZORT มีตารางรายสินค้าตารางเดียว) ⇒ พับไว้ใต้บรรทัดสรุป ไม่ลบ */}
          {(!เหมือนZORT || ดูรายใบ) && <div className={เหมือนZORT ? 'mt-4' : ''}>
          <ZortLookFold เปิดไว้={เหมือนZORT && ดูรายใบ} tone="gray" สรุป={<>ตารางยอดซื้อรายใบ — ของเราเพิ่มเอง (ZORT มีแต่ตารางรายสินค้า)</>}>
          <Card padded={false} className="mt-4">
            <div className="flex flex-wrap items-center gap-3 px-4 md:px-5 pt-4 pb-2">
              <div className="flex items-center gap-2 mr-auto">
                <span className="w-7 h-7 rounded-lg bg-violet-50 flex items-center justify-center text-[15px]">🧾</span>
                <p className="text-[15px] font-semibold text-gray-900">ยอดซื้อ รายใบ</p>
              </div>
              {/* ZORT ให้เลือกดูรายสินค้า/รายผู้ขาย — เรามีแค่รายใบซื้อจริง ๆ จึงเขียนตามที่มี */}
              <span className="text-[12.5px] text-gray-600 border border-gray-300 rounded px-2.5 py-1.5">รายใบซื้อ</span>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="พิมพ์คำค้นหา"
                className="text-[12.5px] border border-gray-300 rounded px-2.5 py-1.5 w-[200px]" />
            </div>

            {/* 🏬 ขอบเขตร้านของ **ตารางรายใบซื้อ** — อ่านจากคำตอบ `list=purchases` (`all`)
                คนละคำตอบกับตารางรายสินค้าข้างบน ⇒ แต่ละตารางถือป้ายของตัวเอง */}
            <StoreScopeLine scope={all?.storeScope} />

            {/* 🔴 **สองตารางในหน้านี้นับใบยกเลิกไม่เหมือนกัน — ต้องเขียน ห้ามวางคู่กันเฉย ๆ**
                   · ตารางรายสินค้า (`list=purchaseitems`) ตัดใบยกเลิกออกแล้ว ถ้าท่อส่ง `excludesCancelled: true`
                   · ตารางรายใบ (`list=purchases`) **ยังรวมใบยกเลิก** ตามแท็บของ ZORT (ฝั่งท่อตั้งใจ)
                   ⇒ ผลต่างระหว่างสองตาราง = ยอดของใบยกเลิกพอดี · ไม่เขียนไว้ คนจะนึกว่าตัวใดตัวหนึ่งผิด
                   (กติกาข้อ 4 เรื่องแท็บใน CLAUDE.md: เลขจากคนละแหล่งห้ามวางคู่กันโดยไม่บอกว่าต่างตรงไหน) */}
            {voided.length > 0 && (
              <p className="mx-4 md:mx-5 mb-2 text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 leading-relaxed">
                ⚠️ ตารางนี้ <b>รวมใบซื้อที่ยกเลิกไว้ {fmtNum(voided.length)} ใบ</b> (รวม {fmtMoney(voidedSum)} บาท)
                {' '}— ตามแท็บของ ZORT ที่รวมใบยกเลิกไว้เหมือนกัน
                {items?.excludesCancelled
                  ? <><br />⇒ แต่ <b>ตารางรายสินค้าข้างบนไม่นับใบยกเลิก</b> (เหมือนรายงานยอดซื้อของ ZORT)
                    {' '}⇒ <b>สองตารางจะต่างกันเท่ากับยอดนี้พอดี</b> ไม่ใช่ตัวใดตัวหนึ่งผิด</>
                  : <><br />⇒ และ<b>ตารางรายสินค้าข้างบนก็ยังนับรวมอยู่</b> ⇒ ยอดของเรา<b>สูงกว่ารายงานยอดซื้อของ ZORT</b>
                    {' '}ซึ่งไม่นับใบยกเลิก (อ่านจอ ZORT เทียบเองแล้ว 15 ก.ย. 2569)</>}
              </p>
            )}

            <TableWrap>
              <table className="w-full min-w-[720px]">
                <thead className="bg-white border-b border-gray-200">
                  <tr>
                    <th className={TH_KANIT}>เลขที่ใบซื้อ</th>
                    <th className={TH_KANIT}>ผู้ขาย</th>
                    <th className={TH_KANIT}>วันที่</th>
                    <th className={THR_KANIT}>ยอดซื้อ (บาท)</th>
                    <th className={THR_KANIT}>ยอดซื้อ (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {listed.length === 0 && (
                    <EmptyState cols={5} icon="🧾" title="ไม่มีข้อมูล"
                      detail={q ? 'ไม่พบใบซื้อที่ค้นหาในช่วงเวลานี้' : 'ช่วงเวลาที่เลือกไม่มีใบซื้อ — ลองขยายช่วงที่ค้นหาขั้นสูง'} />
                  )}
                  {listed.map((r) => (
                    <tr key={r.number} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                      <td className={`${TD} text-blue-600 whitespace-nowrap`}>{r.number}</td>
                      <td className={TD}>{r.vendor || <span className="text-gray-400">-</span>}</td>
                      <td className={`${TD} text-gray-600 whitespace-nowrap`}>{r.po_date ? thaiDate(r.po_date) : '-'}</td>
                      <td className={TDR}>{fmtMoney(Number(r.amount) || 0)}</td>
                      <td className={TDR}>{sum > 0 ? `${(((Number(r.amount) || 0) / sum) * 100).toFixed(1)}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </Card>

          <p className="text-[12.5px] text-gray-500 mt-2 leading-relaxed">
            ZORT มีเฉพาะตาราง<b>รายสินค้า</b> · ตาราง<b>รายใบ</b> เป็นของเพิ่มของเราเอง
            ตารางรายสินค้าข้างบนก็ใช้ช่วงเวลาเดียวกัน (ส่ง from/to ไปที่ท่อ) — ตารางนี้แยกให้ดูรายใบ
          </p>
          </ZortLookFold>
          </div>}
        </>
      )}
      {เหมือนZORT && store !== 'z2' && (
        <ZortLookFold tone="gray" สรุป="ⓘ เลือกดูร้านอื่น (หน้าร้าน z2)">
          <StorePicker value={store} disabled={loading} onChange={(v) => { setStore(v); load(v) }} />
        </ZortLookFold>
      )}
    </div>
  )
}
