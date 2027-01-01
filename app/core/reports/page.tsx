'use client'
// รายงาน → สินค้า — **ลอกจาก `zort-ui/57-zort-รายงาน-สินค้า.jpg`**
// ผัง: ชื่อจอ "สินค้า" → สองการ์ดคู่ (สรุปมูลค่าสินค้าทั้งหมด | มูลค่าสินค้าคงเหลือรายคลัง) → สินค้าจม → สต็อกที่ต้องดู → ล็อตใกล้หมดอายุ (ลำดับตาม ZORT 16 ต.ค. 2569)
//      → การ์ด "สินค้าจม": รหัสสินค้า · สินค้า (หมวดหมู่ตัวเล็กใต้ชื่อ) · วันที่ขายล่าสุด ·
//        จำนวนคงเหลือ · มูลค่าสินค้าคงเหลือ (บาท)
//
// ⚠️ จอนี้เคยเป็นรายงาน "ยอดรายเดือน · ช่องทาง · สินค้าขายดี" ซึ่ง **ซ้ำกับจอยอดขาย**
//    และไม่ตรงกับชื่อเมนู (รายงาน → สินค้า) ⇒ จัดใหม่ตาม ZORT
//    ของเดิมไม่ได้หาย — การวิเคราะห์ยอดขายอยู่ที่ รายงาน → ยอดขาย (/sales) ครบอยู่แล้ว
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import SortHead, { type สถานะเรียง } from '@/components/zort/SortHead'
import { fmtMoney, fmtNum } from '@/lib/format'
import Card from '@/components/ui/Card'
import ExportButton, { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import PageNav from '@/components/zort/PageNav'
import ZortPie from '@/components/zort/ZortPie'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { คลาสตัวเลือก, คลาสช่องค้น, แว่นช่องค้น } from '@/components/zort/formCtl'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import ZortFoldIf from '@/components/zort/ZortFoldIf'
import {
  PageHead, TableWrap, TH, TD, TDR, EmptyState, thaiDate, TH_KANIT, THR_KANIT,
} from '@/components/zort'
/* 📏 1 ม.ค. c2 (แถว 18 · วัด3 ดูตา s0700): วงไอคอนหัวการ์ด ZORT จอนี้กว้าง 27 ทุกใบ (ภาพ s0700/z18 วัดพิกเซล)
     การ์ดคู่บน: วง x254 y160 ชื่อเริ่ม x294 · ของเราเดิมวง 26 y162 ⇒ วง 27 ยกขึ้น 1.5
     การ์ดล่าง 3 ใบ (สินค้าจม/สินค้าใกล้หมด/ล็อตใกล้หมดอายุ): วง x254 ชื่อเริ่ม x299 · ของเราเดิมวง 34 x250 ชื่อ x297 */
const วงบนZ = 'w-[27px] h-[27px] ml-[4px] mr-[3px] relative top-[1px]'
const วงล่างZ = 'w-[27px] h-[27px] ml-[4px] mr-[6px] relative top-[1px]'
/* 1 ม.ค. c16 แถว 18 (วัด3 · ภาพ s1030/z18 เทียบเว็บจริง b3425f11): การ์ดล่าง 3 ใบ ขอบการ์ดตรง แต่วงต่ำกว่า ZORT 1px (y593 vs 592) ชื่อต่ำ 2px (y597 vs 595)
   ⇒ ยกหัวทั้งก้อน 2 แล้ววงกลับลง 1 · ห่างชื่อ 12→10 */
const ห่างล่างZ = 'gap-[10px] relative -top-[2px]' /* ชื่อ ZORT เริ่ม x298 (เดิม gap 12 = x300) */

interface StockResp {
  skip?: string; day?: string; total?: number
  /** มูลค่าคิดจาก **ราคาขาย** */
  value?: number
  /** มูลค่าคิดจาก **ราคาทุนในทะเบียนสินค้า** */
  valueCost?: number
  /** จำนวนรหัสที่ยังไม่ได้กรอกราคาทุน — ทำให้ valueCost ต่ำกว่าความจริงเสมอ */
  noCostSkus?: number
}

// ⚠️ **ตัวเลขของ ZORT ที่เอาไว้เทียบ — วัดจากจอจริง ไม่ใช่คำนวณเอง**
//    ZORT ใช้ต้นทุนเฉลี่ยถ่วงน้ำหนัก (moving average) ซึ่ง API ไม่เปิดให้ดึง
//    ⇒ เราคิดให้ตรงไม่ได้ทั้งสองแบบ · ห้ามเลือกแบบที่ "ใกล้กว่า" แล้วเงียบ
const ZORT_STOCK_VALUE = 16424587.22
const ZORT_CHECKED_AT = '3 ก.ย. 2569'
interface DeadRow {
  sku: string; name?: string; category?: string
  lastSoldAt?: string | null; onhand?: number; value?: number
}
/** ค่าที่คัดมาจากจอหมวดหมู่ของ ZORT — ต้นทุนเฉลี่ยถ่วงน้ำหนักที่ API ไม่เปิดให้ดึง */
interface CatResp {
  zortTotalValue?: number; zortCollectedAt?: string; zortCategories?: number
  /** มูลค่าคงเหลือรายหมวด (ท่อส่งมาในคำตอบเดียวกัน) — ใช้กับมุมมอง "รายหมวดหมู่" ของการ์ดมูลค่า
   *  ⚠️ ฐานคนละอันกับมูลค่ารายคลัง (อันนั้นเป็นเลขที่ ZORT ตอบสด) ⇒ ผลรวมไม่เท่ากันได้ */
  rows?: { cat_name: string; skus?: number; onhand_value?: number }[]
}
interface DeadResp {
  skip?: string; days?: number; total?: number; rows?: DeadRow[]
  /** มูลค่ารวมของสินค้าจมทั้งชุด (คิดจากราคาขาย) */
  value?: number
  /** ประวัติใบขายที่คลังเงามีย้อนไปถึงวันไหน — **ตัวตัดสินว่าคำว่า "ไม่เคยขาย" แปลว่าอะไร** */
  historyFrom?: string
  enoughHistory?: boolean
  cut?: string
  /** ท่อบอกว่าเรียงแบบไหนจริง — ขอ lastsold (แบบ ZORT) · ไม่ตรง ⇒ จอต้องบอก */
  sortApplied?: string
  /** ท่อ 23fbff19 (CTO 21 ต.ค. 2569): ช่องที่เรียงได้ ระดับบนสุด — sku name lastsold qty value · ส่ง dir มาเท่านั้นถึงใช้รูปใหม่ */
  sortsSupported?: string[]
  /** ไล่หน้า — ท่อตอบครั้งละ 50 (16 ต.ค. 2569: total 1,543 · rows 50) · **เดินหน้าด้วย nextOffset เท่านั้น** (pagingNote ของท่อ) */
  offset?: number; limit?: number; nextOffset?: number | null
}

/* ช่วง "สินค้าจม" — ให้ครบตามที่ ZORT มี (กดดูจอ ZORT เอง 16 ก.ย. 2569 · `tableoption` 5 ค่า)
   ⚠️ ท่อรับ `days` เป็นจำนวนเต็มอิสระอยู่แล้ว (ยิงตรวจ: days=7 ⇒ 1,981 · 30 ⇒ 1,789 · 90 ⇒ 1,568)
      ⇒ เพิ่มตัวเลือกได้เลย ไม่ต้องรอท่อ */
/* 🔄 **แก้ถ้อยคำให้ตรง ZORT เป๊ะ 4 ต.ค. 2569** — อ่าน DOM สด `/Dashboard/ProductReport`
   select `tableoption` ของเขาสะกดว่า **"สินค้าจมที่ขายไม่ได้มากกว่า N"** ทั้ง 5 ค่า
   เดิมของเราย่อเป็น "ขายไม่ได้เกิน N" ⇒ ความหมายเดียวกัน **แต่คนละคำ**
   ⚠️ กติกา zort-words: คำบนจอต้องเป็นคำเดียวกับ ZORT ห้ามแปลหรือย่อเอง
      เพราะคนที่ชิน ZORT ค้นหาจากคำ ไม่ใช่จากความหมาย */
/* 🗓 16 ต.ค. 2569: ZORT ตัด "N เดือน" แบบปฏิทิน (วันเดียวกันของ N เดือนก่อน) ไม่ใช่นับถอย 30/90 วัน
   ⇒ ท่อเพิ่ม `months=` ให้ (3841b6f7) · 7 วันยังเป็นจำนวนวันตามคำของ ZORT
   และ ZORT เรียง "วันที่ขายล่าสุด" ใหม่→เก่า ⇒ ส่ง `sort=lastsold` (ท่อตอบ sortApplied กลับมา) */
const DEAD_RANGES: { days: number; label: string; months?: number }[] = [
  { days: 7, label: 'สินค้าจมที่ขายไม่ได้มากกว่า 7 วัน' },
  { days: 30, label: 'สินค้าจมที่ขายไม่ได้มากกว่า 1 เดือน', months: 1 },
  { days: 90, label: 'สินค้าจมที่ขายไม่ได้มากกว่า 3 เดือน', months: 3 },
  { days: 180, label: 'สินค้าจมที่ขายไม่ได้มากกว่า 6 เดือน', months: 6 },
  { days: 365, label: 'สินค้าจมที่ขายไม่ได้มากกว่า 1 ปี', months: 12 },
]
/** พารามิเตอร์ช่วงของเส้น deadstock — ที่เดียว ใช้ทั้งโหลดแรก · เปลี่ยนหน้า · ส่งออก (สามที่ต้องตรงกันเสมอ) */
const deadQs = (days: number, เรียง: สถานะเรียง = null, แถว?: number) => {
  const m = DEAD_RANGES.find((r) => r.days === days)?.months
  /* ไม่ได้กดหัวคอลัมน์ ⇒ ส่ง lastsold ไม่ส่ง dir = ความหมายเดิมของท่อ (ใหม่→เก่า แบบ ZORT) · กดแล้ว ⇒ ส่ง sort+dir ตามหัวที่กด */
  /* โหมด ZORT: หน้าละสิบแถวแบบ ZORT (/Dashboard/ProductReport ภาพปล่อย POST 7 ธ.ค.) · โหมดปกติ = ค่าปริยายของท่อ */
  return `${m ? `months=${m}` : `days=${days}`}&${เรียง ? `sort=${เรียง.sort}&dir=${เรียง.dir}` : 'sort=lastsold'}${แถว ? `&limit=${แถว}` : เหมือนZORT ? '&limit=10' : ''}`
}

export default function CoreProductReportPage() {
  const [stock, setStock] = useState<StockResp | null>(null)
  const [dead, setDead] = useState<DeadResp | null>(null)
  const [cat, setCat] = useState<CatResp | null>(null)
  const [deadErr, setDeadErr] = useState('')
  const [catErr, setCatErr] = useState('')
  const [deadDays, setDeadDays] = useState(90)
  /* ↕️ หัวคอลัมน์สินค้าจมกดเรียงแบบ ZORT (5 หัว) — ref เพราะสามที่ (โหลดแรก · ไล่หน้า · ส่งออก) ต้องใช้ลำดับเดียวกันเสมอ */
  const [เรียงจม, setเรียงจม] = useState<สถานะเรียง>(null)
  const เรียงจมRef = useRef<สถานะเรียง>(null)
  /* ตรวจ3 31 ธ.ค. (เว็บจริง): สลับช่วงสินค้าจมเร็ว ๆ แล้วคำตอบเก่ากลับมาทีหลัง ⇒ ตัวเลือกขึ้น "1 ปี" แต่ตารางเป็นของ "3 เดือน" (147 หน้า)
     ⇒ นับรอบคำขอสินค้าจม · คำตอบที่ไม่ใช่รอบล่าสุดทิ้ง ไม่เอาขึ้นจอ (ใช้ทั้งโหลดทั้งจอและไล่หน้า) */
  const รอบจมRef = useRef(0)
  /** แถวแรกของหน้าที่เปิดอยู่ (ค่าที่ท่อตอบกลับ ไม่ใช่ค่าที่จอขอ) */
  const [deadBusy, setDeadBusy] = useState(false)
  /** 🏬 มูลค่าคงเหลือรายคลัง (ZORT มีการ์ดนี้) · `stockValue: null` = ยังไม่รู้ ห้ามนับเป็น 0 */
  /* `active` = คลังเปิดใช้อยู่ไหม (ท่อส่งมากับ list=warehouses) · ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ ถือว่าไม่รู้ ไม่ตัดออก */
  const [whs, setWhs] = useState<{ code: string; name?: string; stockValue?: number | null; collectedDayTH?: string | null; active?: number | boolean | null }[] | null>(null)
  /* 💰 **มูลค่าทั้งร้านที่ ZORT แสดง = ผลรวมมูลค่ารายคลังที่ ZORT ตอบ** (16 ต.ค. 2569: 16,179,086.88 + 1,562.32 + 0
     = 16,180,649.2 ตรงกับ "มูลค่าสินค้าทั้งหมด" บน /Dashboard/ProductReport เป๊ะ)
     🔴 เดิมใช้เลข ZORT_STOCK_VALUE ที่พิมพ์ค้างไว้ตั้งแต่ 3 ก.ย. แล้วจอเขียนว่า "เท่ากับที่ ZORT แสดงทั้งร้าน" ทุกวัน
        ทั้งที่ ZORT วันนี้ขึ้น 16,180,649.2 ไม่ใช่ 16,424,587.22 ⇒ คำกล่าวอ้างเน่าเงียบ (ใบ: เลขที่วัดได้ห้ามพิมพ์ค้างไว้)
     ⇒ ใช้ค่าสดเมื่อทุกคลังมีตัวเลข · คลังไหน null = ยังไม่รู้ ⇒ ไม่บวก ถอยไปใช้เลขเก่าพร้อมวันที่ */
  const ยอดZORTสด = Array.isArray(whs) && whs.length > 0 && whs.every((w) => typeof w.stockValue === 'number')
    ? Math.round(whs.reduce((a, w) => a + (w.stockValue as number), 0) * 100) / 100
    : null
  const ยอดZORT = ยอดZORTสด ?? ZORT_STOCK_VALUE
  const ยอดZORTเมื่อ = ยอดZORTสด !== null
    ? `ผลรวมรายคลังที่ ZORT ตอบ${whs?.[0]?.collectedDayTH ? ` (${thaiDate(whs[0].collectedDayTH)})` : ''}`
    : `ตรวจ ${ZORT_CHECKED_AT} — ดึงรายคลังรอบนี้ไม่ได้`
  const [whErr, setWhErr] = useState('')
  /** มุมมองการ์ดมูลค่าคงเหลือ — ผังเดียวกับ dropdown `typeoption` ของ ZORT */
  const [valueBy, setValueBy] = useState<'warehouse' | 'category'>('warehouse')
  /** 📉 ตัวนับสต็อกจากท่อ (`list=stock`) — ท่อส่งมาในคำตอบเดียว ไม่ต้องยิงแยก
   *  🔴 `outOfStock` ของท่อ = **คงเหลือ ≤ 0 (รวมติดลบ)** ส่วน "สินค้าหมด" ของ ZORT = 0 พอดี
   *     ⇒ จอต้องเขียนให้ตรงว่านับอะไร ห้ามตั้งชื่อว่า "สินค้าหมดแบบ ZORT"
   *  🔴 `low` = **เกณฑ์ของระบบเราเอง (คงเหลือ 1–3 ชิ้น)** ไม่ใช่จุดสั่งซื้อรายสินค้าแบบ ZORT
   *     ⇒ ต้องเขียนเกณฑ์ไว้ข้าง ๆ ทุกครั้ง (ฝั่งท่อกำชับ) */
  const [stockCounts, setStockCounts] = useState<{ outOfStock?: number; low?: number; negative?: number; total?: number } | null>(null)
  /* 📉 การ์ด "สินค้าใกล้หมด" แบบ ZORT (CEO อนุมัติเกณฑ์ ใบ 1207-115051 · 7 ธ.ค.):
        คงเหลือ (onhand ไม่ใช่พร้อมขาย) > 0 และ ≤ 10 · เรียงคงเหลือมาก→น้อย แล้ว zortId มาก→น้อย
        เกณฑ์ **อนุมาน** จากการเทียบกับ ZORT (784 รหัส = 79 หน้า · เลขกลาง 39 · 10 แถวแรกตรงลำดับ) — ZORT ไม่เปิดช่องเกณฑ์ทาง API
        ท่อ list=zortproducts เดิม (ไม่เพิ่มเส้น) ⇒ ดึงทุกหน้าแล้วกรองในจอ · null = ยังไม่โหลด/พลาด (ไม่ใช่ไม่มี) */
  const [ใกล้หมด, setใกล้หมด] = useState<{ sku: string | null; name: string; category?: string | null; onhand: number; zortId: number }[] | null>(null)
  const [ใกล้หมดพลาด, setใกล้หมดพลาด] = useState('')
  const [ใกล้หมดหน้า, setใกล้หมดหน้า] = useState(0)
  const [เปิดสต็อกต้องดู, setเปิดสต็อกต้องดู] = useState(false)
  useEffect(() => {
    if (!เหมือนZORT) return
    let dead = false
    ;(async () => {
      try {
        const ทั้งหมด: { sku: string | null; name: string; category?: string | null; onhand: unknown; zortId: unknown }[] = []
        /* ผู้ตรวจ 1212 #1: จบได้ทางเดียวคือท่อบอกว่าหมด (ไม่มี nextOffset) · ครบเพดานรอบ / nextOffset ไม่เดินหน้า = ข้อมูลไม่ครบ ⇒ แจ้งพลาด ไม่โชว์เป็นครบ */
        let ครบ = false
        for (let off = 0, รอบ = 0; รอบ < 40; รอบ++) {
          const d = await fetch(`/api/web/core?list=zortproducts&limit=200&offset=${off}`).then((r) => r.json())
          if (!d || d.error || !Array.isArray(d.rows)) throw new Error(String(d?.error || 'ท่อไม่ส่งแถวมา'))
          ทั้งหมด.push(...d.rows)
          if (typeof d.nextOffset !== 'number') { ครบ = true; break }
          if (d.nextOffset <= off) throw new Error('ท่อไม่เลื่อนหน้า (nextOffset ไม่เดินหน้า) — ดึงไม่ครบ')
          off = d.nextOffset
        }
        if (!ครบ) throw new Error('ดึงรายการสินค้าไม่ครบ (เกินเพดานรอบ) — ไม่แสดงเป็นครบ')
        const แถว = ทั้งหมด
          .filter((r) => typeof r.onhand === 'number' && r.onhand > 0 && r.onhand <= 10 && typeof r.zortId === 'number')
          .map((r) => ({ sku: r.sku, name: r.name, category: r.category, onhand: r.onhand as number, zortId: r.zortId as number }))
          .sort((a, b) => b.onhand - a.onhand || b.zortId - a.zortId)
        if (!dead) { setใกล้หมด(แถว); setใกล้หมดพลาด('') }
      } catch (e) { if (!dead) { setใกล้หมด(null); setใกล้หมดพลาด(String(e instanceof Error ? e.message : e)) } }
    })()
    return () => { dead = true }
  }, [])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (days = deadDays) => {
    const รอบ = ++รอบจมRef.current
    setLoading(true)
    setError('')
    try {
      const [sRes, dRes, cRes, wRes] = await Promise.all([
        fetch('/api/web/core?list=stock&limit=1').then((r) => r.json()),
        // ท่อนี้มีแล้ว · ล้มก็ไม่ทำให้ทั้งจอพัง แค่ตารางสินค้าจมว่าง
        // ⚠️ แต่ต้องจำไว้ว่า "ล้มเพราะอะไร" — ท่อพังกับไม่มีสินค้าจม เขียนเหมือนกันไม่ได้
        fetch(`/api/web/core?list=deadstock&${deadQs(days, เรียงจมRef.current)}`).then((r) => r.json()).catch(() => null),
        // ค่าที่คัดจาก ZORT — ล้มก็แค่ไม่มีบรรทัดเทียบ ไม่ทำให้ทั้งจอพัง
        fetch('/api/web/core?list=categories').then((r) => r.json()).catch(() => null),
        /* 🏬 มูลค่าคงเหลือรายคลัง — ZORT มีการ์ดนี้ในจอเดียวกัน (typeoption: รายคลัง/รายหมวดหมู่)
           ⚠️ คลังที่ ZORT ไม่ส่งตัวเลขมา (`stockValue: null`) = **ยังไม่รู้ ไม่ใช่ 0** ⇒ แยกแถวไว้ */
        fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null),
      ])
      if (รอบ !== รอบจมRef.current) return
      if (sRes?.error) throw new Error(sRes.error)
      setStock(sRes)
      /* 🔴 **ดึงไม่ได้ ≠ ไม่มีข้อมูล** (แก้ 5 ก.ย. 2569 ตอนไล่ตรวจทั้งระบบ)
         เดิมท่อหมวดหมู่ล้ม ⇒ cat = null ⇒ การ์ดมูลค่าตามต้นทุนเฉลี่ย **หายไปทั้งใบเงียบ ๆ**
         คนอ่านจะนึกว่าจอไม่มีข้อมูลนั้น ทั้งที่แค่ยิงไม่ผ่านรอบนี้ (โรคเดียวกับ deadstock ที่ข้าง ๆ กันมีตัวบอกแล้ว) */
      setCat(cRes && !cRes.error ? cRes : null)
      setCatErr(!cRes ? 'ยิงไปที่ท่อหมวดหมู่ไม่สำเร็จ' : (typeof cRes.error === 'string' ? cRes.error : ''))
      setStockCounts(sRes && typeof sRes.outOfStock === 'number'
        ? { outOfStock: sRes.outOfStock, low: sRes.low, negative: sRes.negative, total: sRes.total }
        : null)
      setWhs(wRes && Array.isArray(wRes.warehouses) ? wRes.warehouses : null)
      setWhErr(!wRes ? 'ยิงไปที่ท่อรายชื่อคลังไม่สำเร็จ'
        : (typeof wRes.error === 'string' ? wRes.error
          : (Array.isArray(wRes.warehouses) ? '' : 'ท่อตอบมาไม่ครบ (ไม่มีรายชื่อคลัง)')))
      setDead(dRes && !dRes.error ? dRes : null)
      setDeadErr(!dRes ? 'ยิงไปที่ท่อสินค้าจมไม่สำเร็จ' : (typeof dRes.error === 'string' ? dRes.error : ''))
    } catch (e) {
      if (รอบ !== รอบจมRef.current) return
      /* ตรวจ3 21 ธ.ค.: เดิม setStock(null) ⇒ ท่อสะดุดครั้งเดียวตอนเปลี่ยนตัวเลือกสินค้าจม (dev 3123 เจอ 500 list=stock เป็นพัก ๆ)
         ทั้งจอหายเหลือกล่องแดง ไม่มีปุ่มลองใหม่ (ปุ่มรีเฟรชถูกเอาออกแล้ว) ต้องโหลดหน้าใหม่เอง
         ⇒ เก็บตัวเลขรอบก่อนไว้ + กล่องแดงบอกตรง ๆ ว่าเป็นของรอบก่อน + ปุ่มลองใหม่ */
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      if (รอบ === รอบจมRef.current) setLoading(false)
    }
  }, [deadDays])

  useEffect(() => { load() }, [load])

  /* 📄 ไล่หน้าสินค้าจม — ยิงเฉพาะเส้นนี้ ไม่โหลดทั้งจอใหม่ · offset มาจาก nextOffset ของท่อ (ห้ามบวก limit เอง) */
  const loadDeadPage = useCallback(async (offset: number) => {
    const รอบ = ++รอบจมRef.current
    setDeadBusy(true)
    try {
      const r = await fetch(`/api/web/core?list=deadstock&${deadQs(deadDays, เรียงจมRef.current)}&offset=${offset}`).then((x) => x.json()).catch(() => null)
      if (รอบ !== รอบจมRef.current) return
      setDead(r && !r.error ? r : null)
      setDeadErr(!r ? 'ยิงไปที่ท่อสินค้าจมไม่สำเร็จ' : (typeof r.error === 'string' ? r.error : ''))
    } finally { if (รอบ === รอบจมRef.current) setDeadBusy(false) }
  }, [deadDays])

  function downloadStockValue() {
    if (!stock) return
    const rows = [
      ['รายงานมูลค่าสินค้าทั้งหมด'],
      ['วันที่ภาพถ่ายสต็อก', stock.day ?? ''],
      ['จำนวนรายการ', String(stock.total ?? '')],
      // ⚠️ ไฟล์ที่โหลดออกไปก็ต้องกำกับวิธีคิด ไม่งั้นเลขหลุดออกไปลอย ๆ แล้วถูกเอาไปเทียบผิด
      ['มูลค่ารวม คิดจากราคาขาย (บาท)', String(stock.value ?? '')],
      ['มูลค่ารวม คิดจากราคาทุนในทะเบียนสินค้า (บาท)', String(stock.valueCost ?? '')],
      ['รหัสที่ยังไม่ได้กรอกราคาทุน', String(stock.noCostSkus ?? '')],
      ['ZORT แสดงเท่าไหร่ (ต้นทุนเฉลี่ยถ่วงน้ำหนัก)', String(ยอดZORT)],
      ['ที่มาของเลข ZORT', ยอดZORTเมื่อ],
    ]
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `มูลค่าสินค้าทั้งหมด-${stock.day ?? ''}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const deadRows = (dead?.rows ?? []).filter((r) => {
    const s = q.trim().toLowerCase()
    return !s || String(r.sku ?? '').toLowerCase().includes(s) || (r.name ?? '').toLowerCase().includes(s)
  })

  /** โหมดเหมือน ZORT ใช้ผังการ์ดสรุปแบบ ZORT ได้เฉพาะเมื่อมียอดสดจาก ZORT */
  const โหมดZ = เหมือนZORT && ยอดZORTสด !== null
  /** วงกลมรายคลัง: เฉพาะมุมมองรายคลัง และรู้มูลค่าครบทุกคลัง (มี null = ไม่วาด) */
  const วาดวงคลัง = เหมือนZORT && valueBy === 'warehouse' && !!whs && whs.length > 0 && whs.every((w) => typeof w.stockValue === 'number')
  const ตัวเลือกมูลค่า = (
    <select
      value={valueBy}
      onChange={(e) => setValueBy(e.target.value as 'warehouse' | 'category')}
      className={คลาสตัวเลือก("font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white text-gray-700")}
    >
      <option value="warehouse">รายคลัง</option>
      <option value="category">รายหมวดหมู่</option>
    </select>
  )
  /* 7 ธ.ค. ภาพ ZORT: วงกลมใช้ชุดสีเดียวกับกราฟเส้น (โกดัง #97adfd · KLD #ff8373 วัดจากภาพ) · สีที่ 3–5 = ชุดสี Chart.js ของ ZORT ที่อ่านจาก DOM SaleschannelReport 6 ธ.ค. (ChannelSalesZ) ไม่ได้เดา */
  const สีคลัง = เหมือนZORT ? ['#97adfd', '#ff8373', '#2f8dde', '#ffda83', '#ffa3ca'] : ['#8ea8f8', '#d1d5db', '#f2938c', '#13af82', '#efb15d']
  /* 📐 โหมดเหมือน ZORT (ภาพ 04-รายงาน-สินค้า 29 พ.ย. 2569): วงกลม+ป้ายสีของ ZORT มีแค่ โกดัง · KLD — ไม่มี ANJ (มูลค่า 0)
     ⇒ วงกลมกับป้ายสีวาดเฉพาะคลังที่เปิดใช้ (active ไม่ใช่ false) และมูลค่ามากกว่า 0 — ชิ้น 0 บาทไม่มีพื้นที่ในวงอยู่แล้ว
     ⚠️ ตัดออกจากภาพเท่านั้น · ตารางรายคลังในกล่องพับยังมีครบทุกคลัง · สีคงตามลำดับเดิมของคลัง (ไม่สลับสีเมื่อตัด) */
  const คลังในวง = (whs ?? []).map((w, i) => ({ w, สี: สีคลัง[i % สีคลัง.length] }))
    .filter(({ w }) => w.active !== false && w.active !== 0 && (w.stockValue as number) > 0) // ท่อส่ง active เป็น 1/0/null

  /* ค่าเซลล์ตารางสินค้าจม = ข้อมูล (ZORT โหลดด้วย POST · CEO ใบ 1206-152400 + 1207-060047) — โซนเฉพาะเซลล์ค่า ไม่ครอบหัวตาราง */
  const โซนค่าจม = เหมือนZORT ? 'ค่าตารางสินค้าจม — ข้อมูล (CEO ใบ 1206-152400 · 1207-060047)' : undefined
  /* เนื้อการ์ด "สต็อกที่ต้องดู" ของเรา — โหมดปกติเป็นการ์ดแยก · โหมด ZORT พับเข้าปุ่มสลับในการ์ดสินค้าใกล้หมด */
  const เนื้อสต็อกต้องดู = stockCounts ? (<>
              <p className="text-[15px] font-semibold text-gray-900 mb-2">สต็อกที่ต้องดู</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="border border-gray-200 rounded-md px-3 py-2.5">
                  <p className="text-[12.5px] text-gray-500">คงเหลือ 0 หรือติดลบ</p>
                  <p className="text-[22px] font-semibold text-red-500 leading-tight">{fmtNum(stockCounts.outOfStock ?? 0)}</p>
                  <p className="text-[11.5px] text-gray-400 leading-relaxed">
                    รวมของที่<b>ติดลบ {fmtNum(stockCounts.negative ?? 0)} รหัส</b>ไว้ด้วย
                    {' '}· ZORT นับ &ldquo;สินค้าหมด&rdquo; เฉพาะ 0 พอดี ⇒ เลขนี้จะมากกว่าของ ZORT
                  </p>
                </div>
                <div className="border border-gray-200 rounded-md px-3 py-2.5">
                  <p className="text-[12.5px] text-gray-500">คงเหลือ 1–3 ชิ้น</p>
                  <p className="text-[22px] font-semibold text-amber-600 leading-tight">{fmtNum(stockCounts.low ?? 0)}</p>
                  <p className="text-[11.5px] text-gray-400 leading-relaxed">
                    <b>เกณฑ์ของระบบเราเอง</b> — ไม่ใช่ &ldquo;ใกล้หมด&rdquo; แบบ ZORT
                  </p>
                </div>
                <div className="border border-gray-200 rounded-md px-3 py-2.5">
                  <p className="text-[12.5px] text-gray-500">สินค้าทั้งหมดในทะเบียน</p>
                  <p className="text-[22px] font-semibold text-gray-900 leading-tight">{fmtNum(stockCounts.total ?? 0)}</p>
                  <p className="text-[11.5px] text-gray-400">ใช้เป็นตัวส่วนของสองช่องซ้าย</p>
                </div>
              </div>
              <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3 leading-relaxed">
                ⚠️ <b>แก้ข้อเท็จจริง 7 ธ.ค. 2569:</b> เดิมเขียนว่าการ์ด &ldquo;สินค้าใกล้หมด&rdquo; ของ ZORT ว่างเพราะร้านยังไม่ตั้งกลุ่ม Lead Time — <b>ผิด</b>
                {' '}(ภาพที่ปล่อยให้ ZORT โหลดตารางเห็น 79 หน้า) ⇒ ของจริงคือ <b>คงเหลือ 1–10</b> (อนุมานจากการเทียบ · CEO อนุมัติ)
                {' '}· ตารางนั้นอยู่ในการ์ด &ldquo;สินค้าใกล้หมด&rdquo; โหมดหน้าตา ZORT · กล่องนี้คือเกณฑ์ของเราเอง (ช่องกลาง) คนละตัว
              </p>
              {/* 🔴 ที่ ZORT มีแต่กล่องนี้ยังไม่มี — เขียนไว้ เพราะช่องที่เว้นว่างจะถูกอ่านว่า "ไม่มีอะไรขาด"
                  (กล่อง "ล็อตใกล้หมดอายุ" ย้ายไปเป็นการ์ดของตัวเองตามผัง ZORT แล้ว 16 ต.ค. 2569) */}
              <p className="text-[11.5px] text-gray-500 mt-2 leading-relaxed">
                ℹ️ <b>ที่กล่องนี้ยังไม่มีเทียบกับ ZORT</b> (วัด 4 ต.ค. 2569) —
                {' '}<b>ตัวกรองคลัง</b> ของกล่องสินค้าใกล้หมด (ZORT เลือก ทั้งหมด / โกดัง / KLD / ANJ ได้ · ของเรารวมทุกคลัง)
              </p>
  </>) : null

  /* ปุ่มส่งออกสินค้าจมชุดเดียว ใช้ทั้งแถวเลขหน้าแบบ ZORT และแถวเดิม */
  const ส่งออกจม = dead && (dead.total ?? 0) > 0 ? (
                <ExportButton
                  label="📗 Download Excel"
                  spec={{
                    filename: 'สินค้าจม',
                    title: 'สินค้าจม',
                    scope: DEAD_RANGES.find((r) => r.days === deadDays)?.label ?? `ไม่มีใบขาย ${deadDays} วัน`,
                    note: dead.historyFrom ? `นับจากใบขายที่คลังเงามีตั้งแต่ ${thaiDate(dead.historyFrom)} เท่านั้น · มูลค่าคิดจากราคาขาย ไม่ใช่ต้นทุน` : 'มูลค่าคิดจากราคาขาย ไม่ใช่ต้นทุน',
                    fetchPage: async (off) => {
                      const r = await fetch(`/api/web/core?list=deadstock&${deadQs(deadDays, เรียงจมRef.current, 200)}&offset=${off}`).then((x) => x.json())
                      if (!r || !Array.isArray(r.rows)) throw new Error(r?.error || 'ท่อไม่ส่งแถวมา')
                      return { rows: r.rows as DeadRow[], total: typeof r.total === 'number' ? r.total : null, done: typeof r.nextOffset !== 'number' }
                    },
                    header: ['รหัสสินค้า', 'สินค้า', 'หมวดหมู่', 'วันที่ขายล่าสุด', 'จำนวนคงเหลือ', 'มูลค่าสินค้าคงเหลือ (บาท)'],
                    toRow: (r: DeadRow) => [
                      r.sku, r.name || null, r.category || null,
                      r.lastSoldAt ? thaiDate(r.lastSoldAt) : null,
                      typeof r.onhand === 'number' ? r.onhand : null,
                      typeof r.value === 'number' ? r.value : null,
                    ],
                  }}
                />
  ) : null

  return (
    <div className={เหมือนZORT ? "p-4 md:p-6 md:pr-[39px]" : "p-4 md:p-6"}>{/* 29 ธ.ค. c5: ภาพ ZORT zc1h/z18 การ์ดจบขวา x1395 (ของเรา 1410) ⇒ เว้นขวา 39 แบบ ContactReport */}
      <PageHead
        title="สินค้า"
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — จอ ZORT /Dashboard/ProductReport ไม่มี (ภาพที่เก็บไว้) */
      />

      {error && (
        <div className="mb-4">
          <ErrorBox title={stock ? 'ดึงรายงานรอบนี้ไม่ได้ — ตัวเลขด้านล่างเป็นของรอบก่อน' : 'ดึงรายงานไม่ได้'}>{error}</ErrorBox>
          <button type="button" onClick={() => { void load() }} disabled={loading}
            className="mt-2 h-[30px] px-3 border border-[#adb5bd] rounded-[4px] bg-white text-[13px] text-[#3e3e3e] hover:bg-gray-50 disabled:opacity-50">
            {loading ? 'กำลังลองใหม่…' : 'ลองใหม่'}
          </button>
        </div>
      )}
      {loading && !stock && <LoadingState />}

      {stock && (
        <>
          {/* 📐 โหมดเหมือน ZORT: ตำแหน่งการ์ดคู่ตามภาพ ZORT (เริ่มต่ำกว่าหัวจอ 12 · สูงอย่างน้อย 396 · ห่างการ์ดถัดไป 30) */}
          {/* 📏 วัดซ้ำ 20 ต.ค. 2569 (ภาพ 1600): การ์ด ZORT เริ่ม y=175 ของเรา 160 — mt-3 ยุบรวมกับ mb-4 ของหัวจอ (margin collapse) ⇒ ใส่ 28 เต็ม */}
          <div className={เหมือนZORT ? 'grid grid-cols-1 lg:grid-cols-2 items-start gap-[30px] mt-[28px] [&>*]:min-h-[386px] [&>*:nth-child(2)]:min-h-[396px] [&>*]:!pt-[15px]' : 'grid grid-cols-1 lg:grid-cols-2 gap-4'}>
            <Card>
              {/* 📐 โหมดเหมือน ZORT (ภาพ /Dashboard/ProductReport 19 ต.ค. 2569): การ์ดมีแค่ยอดรวมตัวใหญ่ + ปุ่ม Download Excel
                   ⇒ ใช้เฉพาะตอนมียอดสดจาก ZORT (เลขที่ตรงกับ ZORT) · เนื้อหาเดิมทั้งก้อน (เลขวิธีคิดของเรา + กล่องเตือน) พับไว้ใต้บรรทัดสรุป ไม่ถอด */}
              {โหมดZ ? <div className="mb-2"><ZortCardTitle รูป="🛒" วงคลาส={วงบนZ} ห่างคลาส="gap-[10px] min-h-[34px]">สรุปมูลค่าสินค้าทั้งหมด</ZortCardTitle></div>
                : <p className="text-[15px] font-semibold text-gray-900 mb-2">สรุปมูลค่าสินค้าทั้งหมด</p>}
              {โหมดZ && (
                /* 📏 ZORT ยอดรวมอยู่กลางการ์ดแนวตั้ง (ภาพ 1600: ตัวเลข y≈420 · ของเราเดิม 330 ⇒ ต่ำลง ~72 px CSS) */
                <div className="flex flex-col items-center justify-center pt-[118px] pb-14">{/* 5 ธ.ค. ภาพ ZORT ใหม่: หัวการ์ด −5 · ตัวเลข −15 · ปุ่ม −9 */}
                  <p className="font-['Lato','Boon',sans-serif] text-[36px] font-semibold leading-none" style={{ color: '#337ab7' }} title={`มูลค่าสินค้าทั้งหมด · ${ยอดZORTเมื่อ}`}>
                    {/* 📏 ZORT ไม่เติมศูนย์ท้าย (16,140,723.7 · ภาพ 20 ต.ค. 2569) ⇒ ทศนิยมสูงสุด 2 ไม่บังคับ */}
                    {ยอดZORTสด!.toLocaleString('th-TH', { maximumFractionDigits: 2 })}
                    <span className="text-[15px] text-[#3e3e3e] font-normal ml-[7px]"> บาท</span>{/* 29 ธ.ค. c5 ภาพ z18: ตัวเลขถึง "บาท" ห่าง 11px (ของเรา 4) */}
                  </p>
                  {/* ปุ่มส่งออกค่ากลางแบบ ZORT (เดิมเดาจากภาพ Lato 13 หนา — ค่า DOM จริงคือ Kanit 12/400 · ExportButton แก้ไปแล้ว จอนี้ตกค้าง) */}
                  <button onClick={downloadStockValue} className={`mt-[38px] ${ZORT_EXPORT_BTN}`}>
                    <ไอคอนไฟล์ />Download Excel
                  </button>
                </div>
              )}
              <ZortFoldIf tone="amber" ซ่อนได้={!catErr} พับ={โหมดZ} สรุป={<>{catErr ? '⚠️ ดึงมูลค่าตามต้นทุนเฉลี่ยไม่ได้รอบนี้ · ' : ''}ที่มาของเลข + เลขวิธีคิดของเรา (ราคาขาย · ราคาทุน) — คนละวิธีกับ ZORT ห้ามเทียบทีละบาท</>}>
              <div className="flex flex-col items-center justify-center py-8">
                {/* ⚠️ **ต้องโชว์ทั้งสองแบบพร้อมป้ายกำกับ ห้ามโชว์ตัวเดียวลอย ๆ**
                    เลขนี้ต่างจาก ZORT หลายล้าน คนเปิดสองจอเทียบกันแล้วไม่มีคำอธิบาย
                    = แย่กว่าไม่มีการ์ดนี้เลย (เจ้าของร้านสั่งเอง 3 ก.ย. 2569) */}
                {/* 🟢 เลขที่ตรงกับ ZORT — ขึ้นก่อนเพราะเป็นตัวที่เอาไปใช้กับบัญชีจริง
                    ⚠️ เป็นค่า "คัดมา" ต้องมีวันที่คัดกำกับเสมอ */}
                {catErr && (
                  <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-2 leading-relaxed">
                    ⚠️ ดึงมูลค่าตามต้นทุนเฉลี่ยไม่ได้รอบนี้ — <b>ไม่ได้แปลว่าไม่มีข้อมูล</b> ({catErr})
                  </p>
                )}
                {/* 🟢 หัวการ์ดแบบ ZORT: "มูลค่าสินค้าทั้งหมด" = ผลรวมมูลค่ารายคลังที่ ZORT ตอบ (16 ต.ค. 2569 จอ ZORT ขึ้น 16,177,397.29
                    · เดิมหัวการ์ดเราเป็นยอด 42 หมวดที่คัดมา ต่ำกว่า ZORT ราว 3.5 แสน ⇒ คนเทียบสองจอแล้วเห็นเลขคนละตัว)
                    ⇒ มีค่าสดครบทุกคลัง ⇒ ขึ้นเป็นเลขหลัก · ยอดรายหมวดลดเป็นบรรทัดรอง · ไม่มีค่าสด ⇒ ใช้ผังเดิม (ยอดหมวดเป็นหลัก) */}
                {ยอดZORTสด !== null && (
                  <div className="text-center mb-5">
                    <p className="text-[11.5px] text-gray-500">มูลค่าสินค้าทั้งหมด · {ยอดZORTเมื่อ}</p>
                    <p className="font-['Lato','Boon',sans-serif] text-[36px] font-semibold leading-none mt-0.5" style={{ color: 'rgb(19,175,130)' }}>
                      {/* ทศนิยม 2 ตำแหน่งแบบจอ ZORT (16,177,397.29) — fmtMoney ปัดเหลือ 1 ตำแหน่ง ⇒ เลขดูไม่ตรงกันทั้งที่ค่าเดียวกัน */}
                      {ยอดZORTสด.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      <span className="text-[15px] text-gray-500 font-normal"> บาท</span>
                    </p>
                    {typeof cat?.zortTotalValue === 'number' && (
                      <p className="text-[11.5px] text-gray-500 mt-1">
                        รวมเฉพาะ {cat.zortCategories ?? 0} หมวดที่คัดมาจากจอ ZORT <b>{fmtMoney(cat.zortTotalValue)}</b> บาท
                        {cat.zortCollectedAt && <> (คัดเมื่อ {thaiDate(cat.zortCollectedAt)})</>}
                        {' '}· ส่วนที่ไม่อยู่ในหมวด ≈ {fmtMoney(Math.round((ยอดZORTสด - cat.zortTotalValue) * 100) / 100)} บาท
                        <span className="block text-gray-400">หมวดกับรายคลังคัดมาคนละเวลา ⇒ ส่วนต่างเป็นค่าประมาณ</span>
                      </p>
                    )}
                  </div>
                )}
                {ยอดZORTสด === null && typeof cat?.zortTotalValue === 'number' && (
                  <div className="text-center mb-5">
                    <p className="text-[11.5px] text-gray-500">
                      ต้นทุนเฉลี่ยถ่วงน้ำหนัก · คัดมาจากจอ ZORT {cat.zortCategories ?? 0} หมวด
                    </p>
                    <p className="font-['Lato','Boon',sans-serif] text-[36px] font-semibold leading-none mt-0.5" style={{ color: 'rgb(19,175,130)' }}>
                      {fmtMoney(cat.zortTotalValue)}
                      <span className="text-[15px] text-gray-500 font-normal"> บาท</span>
                    </p>
                    <p className="text-[11.5px] text-gray-500 mt-1">
                      ZORT แสดงมูลค่าสินค้าทั้งหมด <b>{fmtMoney(ยอดZORT)}</b> บาท ({ยอดZORTเมื่อ})
                      {' '}· ส่วนที่ไม่อยู่ใน {cat.zortCategories ?? 0} หมวด ≈ {fmtMoney(Math.round((ยอดZORT - cat.zortTotalValue) * 100) / 100)} บาท
                      {/* ⚠️ สองเลขนี้คัดคนละเวลา (หมวด vs รายคลัง) ⇒ ส่วนต่างเป็น "ประมาณ" ไม่ใช่ยอดหมวดว่าง */}
                      <span className="block text-gray-400">หมวดกับรายคลังคัดมาคนละเวลา ⇒ ส่วนต่างเป็นค่าประมาณ</span>
                    </p>
                    {/* 🔴 เดิมโชว์ค่าดิบปี ค.ศ. + เวลา ⇒ แสดงวันที่แบบ พ.ศ. · ไม่แปลงเวลาเพราะไม่รู้โซน
                        (ชื่อฟิลด์ไม่ลงท้าย `Utc` — ขอฝั่งท่อแก้ชื่อไว้แล้ว) ค่าดิบอยู่ใน tooltip */}
                    {cat.zortCollectedAt && (
                      <p className="text-[11.5px] text-gray-400 mt-0.5"
                        title={`ค่าที่ท่อส่งมา: ${cat.zortCollectedAt} (ยังไม่ระบุโซนเวลา)`}>
                        คัดมาเมื่อ {thaiDate(cat.zortCollectedAt)}
                      </p>
                    )}
                  </div>
                )}
                <p className="text-[11.5px] text-gray-500">คิดจากราคาขาย</p>
                <p className="font-['Lato','Boon',sans-serif] text-[36px] font-semibold text-[#337ab7] leading-none mt-0.5">
                  {typeof stock.value === 'number' ? fmtMoney(stock.value) : '—'}
                  <span className="text-[15px] text-gray-500 font-normal"> บาท</span>
                </p>
                <p className="text-[11.5px] text-gray-500 mt-4">คิดจากราคาทุนในทะเบียนสินค้า</p>
                <p className="text-[22px] font-semibold text-gray-700 leading-none mt-0.5">
                  {typeof stock.valueCost === 'number' ? fmtMoney(stock.valueCost) : '—'}
                  <span className="text-[12.5px] text-gray-500 font-normal"> บาท</span>
                </p>
                {Number(stock.noCostSkus) > 0 && (
                  <p className="text-[11.5px] text-amber-800 mt-1">
                    ⚠️ ยังไม่ได้กรอกราคาทุน {fmtNum(Number(stock.noCostSkus))} รหัส — ตัวเลขทุนจึง<b>ต่ำกว่าความจริง</b>
                  </p>
                )}
                {stock.day && (
                  // ⚠️ ต้องบอกว่าเป็นภาพถ่ายวันไหน ไม่ใช่ยอดสดวินาทีนี้
                  <p className="text-[12.5px] text-gray-500 mt-3">
                    จากภาพถ่ายสต็อกวันที่ {thaiDate(stock.day)} · {fmtNum(stock.total ?? 0)} รายการ
                  </p>
                )}
                <button
                  onClick={downloadStockValue}
                  className="mt-5 text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded px-3.5 py-1.5 hover:bg-gray-50"
                >
                  Download Excel
                </button>
              </div>

              {/* 🔴 กล่องนี้ห้ามถอด — ไม่มีมันคือปล่อยให้คนเชื่อว่าเลขเราควรเท่ากับ ZORT */}
              <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2.5 leading-relaxed">
                {typeof cat?.zortTotalValue === 'number'
                  ? <><b>ตอนนี้เลขบนสุดตรงกับ ZORT แล้ว</b> — สองเลขล่างเป็นวิธีคิดของเราเอง
                      เก็บไว้ดูเทียบ · <b>ราคาซื้อในทะเบียนต่ำกว่าต้นทุนจริง 2-3 เท่า</b>
                      (พิสูจน์รายหมวดแล้ว) ⇒ <b>อย่าเอาไปใช้กับบัญชี</b> · </>
                  : null}
                <b>ทำไมสองเลขล่างไม่ตรงกับ ZORT</b> — ZORT แสดง <b>{fmtMoney(ยอดZORT)} บาท</b>
                {' '}({ยอดZORTเมื่อ}) เพราะ ZORT ใช้ <b>ต้นทุนเฉลี่ยถ่วงน้ำหนัก</b>
                {' '}ที่คิดใหม่ทุกครั้งที่ซื้อของเข้า ซึ่ง <b>API ไม่เปิดให้ดึง</b> ⇒ เราคิดแบบเดียวกันไม่ได้
                {' '}· ตัวเลขทั้งสองแบบข้างบนจึงคร่อมเลขของ ZORT อยู่ (ราคาขายสูงกว่า · ราคาทุนต่ำกว่า)
                {' '}<b>ห้ามเอาไปเทียบทีละบาท</b> ใช้ดูแนวโน้มและสัดส่วนได้
              </div>
              </ZortFoldIf>
            </Card>

            <Card>
              {/* 📐 โหมด ZORT: ตัวเลือก รายคลัง/รายหมวดหมู่ อยู่มุมขวาของหัวการ์ด (DOM ZORT top 160 ระดับเดียวกับหัว)
                   เดิมอยู่ในกล่องพับใต้วงกลม ⇒ พอวาดวงกลม ตัวเลือกถูกพับหายไปด้วย */}
              {/* 📏 1 ม.ค. c2 แถว 18 (วัด3 ดูตา s0745): ลายในวงการ์ดนี้ใช้ "แนวโน้ม" ชุดวาดเองของเรา (ZORT เป็นกราฟเส้น · เดิม ▦ กล่องซ้อน ไม่ใช่ความหมายเดียวกัน) */}
              {เหมือนZORT ? <div className="mb-2 flex items-start justify-between gap-3"><ZortCardTitle รูป="↗" วงคลาส={วงบนZ} ห่างคลาส="gap-[10px] min-h-[34px]">มูลค่าสินค้าคงเหลือรายคลัง</ZortCardTitle><div className="mt-[5px]">{ตัวเลือกมูลค่า}</div></div>
                : <p className="text-[15px] font-semibold text-gray-900 mb-2">มูลค่าสินค้าคงเหลือรายคลัง</p>}
              {/* 📐 โหมดเหมือน ZORT: วงกลมสัดส่วนรายคลังแบบ ZORT — **วาดเฉพาะเมื่อรู้มูลค่าครบทุกคลัง**
                   (มีคลังที่ ZORT ไม่ตอบ = null ⇒ สัดส่วนผิด ⇒ ไม่วาด ใช้ตารางตามเดิม — กฎ "ห้ามวาดจากข้อมูลที่ไม่มี") · ตารางพับไว้ใต้วงกลม */}
              {วาดวงคลัง && คลังในวง.length > 0 && (
                /* 📏 ZORT วงกลมอยู่ต่ำกว่า (ภาพ 1600: จุดกลาง y≈458 · ของเราเดิม 385 ⇒ ต่ำลง ~58 px CSS) */
                /* 📏 ป้ายสีของ ZORT (DOM 20 ต.ค. 2569): Arial 12px #3e3e3e · ชิดขอบบนของวงกลม (ไม่ใช่กึ่งกลาง) · บรรทัดห่าง ~23 */
                <div className="flex items-start justify-center gap-8 flex-wrap pt-[66px] pb-6 md:pr-[56px]">{/* ภาพคู่ 03:50: วง ZORT 183 กลาง y365 */}{/* ภาพ 29 พ.ย.: วงสูงขึ้น 20 · ซ้ายกว่าเดิม ~28 · ขนาด ~185 */}
                  <ZortPie ป้าย="สัดส่วนมูลค่าคงเหลือรายคลัง" ขนาด={193} ชิ้น={คลังในวง.map(({ w, สี }) => ({ ค่า: w.stockValue as number, สี }))} />
                  <div className="font-['Arial',sans-serif] text-[12px] leading-[23px] text-[#3e3e3e]">
                    {คลังในวง.map(({ w, สี }) => (
                      <p key={w.code}><span className="inline-block w-3 h-3 rounded-full align-middle mr-1.5" style={{ background: สี }} />{w.name || w.code}</p>
                    ))}
                  </div>
                </div>
              )}
              {/* 📐 โหมดเหมือน ZORT: การ์ด ZORT ไม่มีบรรทัดท้ายการ์ด ⇒ ตาราง+หมายเหตุฐานคิด พับหลังปุ่ม ⓘ (ซ่อนได้)
                  ข้างในเป็นตัวเลขรายละเอียดกับหมายเหตุสองมุมมองคนละฐาน — ไม่ใช่คำเตือนว่าเลขต่างจาก ZORT (เลขรายคลังคือที่ ZORT ตอบสด) */}
              <ZortFoldIf tone="amber" ซ่อนได้ พับ={วาดวงคลัง && คลังในวง.length > 0} สรุป={<>ตัวเลขรายคลัง/รายหมวด (ตาราง)</>}>
              {/* 🔴 **แก้ข้อความที่เคยผิดชั้น (4 ก.ย. 2569)** — เดิมเขียนว่า
                  "ZORT ไม่เปิดช่องทางให้ดึงสต็อกแยกตามคลัง … เป็นข้อจำกัดของต้นทาง
                   **ไม่ใช่ของที่ยังทำไม่เสร็จ**" ⇒ กลับด้านกับความจริง
                  ตรวจภาพจอ ZORT จริงแล้ว **เขามีข้อมูลนี้ครบ** ทั้งกราฟวงกลมในจอนี้
                  (`57-zort-รายงาน-สินค้า.jpg`) และเป็นตัวเลขในจอคลังสินค้า/สาขา
                  (`25` — โกดัง 16,456,971.3 · KLD 1,562.32 · ANJ 0)
                  ⇒ ที่จริงคือ **API ไม่ส่งมา** ไม่ใช่ **ZORT ไม่มี** ⇒ เป็น ⏳ ไม่ใช่ ❌
                  ⚠️ **ห้ามวาดวงกลม 100% ของคลังเดียว** ยังคงเดิม — วาดจากข้อมูลที่ไม่มีคือการเดา */}
              {/* 🔄 **แก้ของค้าง 16 ก.ย. 2569** — บล็อกเดิมเขียนว่า "API ไม่ส่งค่าแยกรายคลังมา"
                     ซึ่งจริงตอนเขียน แต่ตอนนี้ `list=warehouses` ส่ง `stockValue` รายคลังมาแล้ว
                     (ยิงจริง: NEW 16,296,871.16 · KLD 1,562.32 · ANJ 0)
                     ⇒ ปล่อยไว้คือคำโกหก และทำให้คนคิดว่าต้องไปคัดมือ
                  🔴 `stockValue` เป็น `null` = **ยังไม่รู้** (ZORT ไม่ให้สิทธิ์ดูคลังนั้น) ⇒ แยกแถว ห้ามนับเป็น 0 */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {!เหมือนZORT && ตัวเลือกมูลค่า}
                <span className="text-[11.5px] text-gray-400">
                  {valueBy === 'warehouse'
                    ? 'มูลค่าคงเหลือที่ ZORT ตอบรายคลัง (ถามสดตอนเปิดหน้า)'
                    : 'มูลค่าคงเหลือตามหมวด — ฐานเดียวกับการ์ดบนสุด (ต้นทุนเฉลี่ยที่คัดจาก ZORT)'}
                </span>
              </div>

              {valueBy === 'warehouse' && (
                whErr && !whs
                  ? <p className="text-[12.5px] text-red-700 py-6 text-center">⚠️ ดึงมูลค่ารายคลังไม่ได้: {whErr}</p>
                  : (
                    <table className="w-full text-[14px] text-[#3e3e3e]">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className={TH_KANIT}>คลังสินค้า</th>
                          <th className={THR_KANIT}>มูลค่าคงเหลือ (บาท)</th>
                          <th className={THR_KANIT}>สัดส่วน</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(whs ?? []).map((w) => {
                          const known = (whs ?? []).filter((x) => typeof x.stockValue === 'number')
                          const total = known.reduce((a, x) => a + (x.stockValue as number), 0)
                          return (
                            <tr key={w.code} className="border-b border-gray-100 last:border-0">
                              <td className="py-1.5 text-gray-700">{w.name || w.code} <span className="text-gray-400">({w.code})</span></td>
                              <td className="text-right text-gray-700">
                                {typeof w.stockValue === 'number'
                                  ? fmtMoney(w.stockValue)
                                  : <span className="text-amber-700">ยังไม่รู้</span>}
                              </td>
                              <td className="text-right text-gray-500">
                                {typeof w.stockValue === 'number' && total > 0
                                  ? `${((w.stockValue / total) * 100).toFixed(1)}%`
                                  : <span className="text-gray-300">—</span>}
                              </td>
                            </tr>
                          )
                        })}
                        {!whs && !whErr && (
                          <tr><td colSpan={3} className="py-4 text-gray-400">กำลังถามมูลค่ารายคลัง…</td></tr>
                        )}
                      </tbody>
                    </table>
                  )
              )}

              {valueBy === 'category' && (
                catErr && !cat
                  ? <p className="text-[12.5px] text-red-700 py-6 text-center">⚠️ ดึงมูลค่าตามหมวดไม่ได้: {catErr}</p>
                  : (
                    <table className="w-full text-[14px] text-[#3e3e3e]">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className={TH_KANIT}>หมวดหมู่</th>
                          <th className={THR_KANIT}>รหัสสินค้า</th>
                          <th className={THR_KANIT}>มูลค่าคงเหลือ (บาท)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(cat?.rows ?? []).slice(0, 12).map((r) => (
                          <tr key={r.cat_name} className="border-b border-gray-100 last:border-0">
                            <td className="py-1.5 text-gray-700">{r.cat_name}</td>
                            {/* 🔴 `null` = ยังไม่รู้ **ห้ามกลายเป็น 0** (ฝั่งท่อทัก 16 ก.ย. 2569) — เหมือนกับตารางรายคลัง */}
                            <td className="text-right text-gray-500">
                              {typeof r.skus === 'number' ? fmtNum(r.skus) : <span className="text-gray-300">—</span>}
                            </td>
                            <td className="text-right text-gray-700">
                              {typeof r.onhand_value === 'number'
                                ? fmtMoney(r.onhand_value)
                                : <span className="text-amber-700">ยังไม่รู้</span>}
                            </td>
                          </tr>
                        ))}
                        {(cat?.rows ?? []).length > 12 && (
                          <tr><td colSpan={3} className="py-2 text-[11.5px] text-gray-400">
                            แสดง 12 หมวดแรกจาก {fmtNum((cat?.rows ?? []).length)} หมวด — ดูครบที่จอหมวดหมู่
                          </td></tr>
                        )}
                      </tbody>
                    </table>
                  )
              )}

              <p className="text-[11.5px] text-gray-400 mt-2 leading-relaxed">
                ⚠️ สองมุมมองนี้ <b>คิดคนละฐาน</b> — รายคลังคือตัวเลขที่ ZORT ตอบสด · รายหมวดคิดจากต้นทุนเฉลี่ยที่คัดมา
                {' '}⇒ <b>ผลรวมไม่เท่ากันเป็นเรื่องปกติ</b>
              </p>
              </ZortFoldIf>
            </Card>
          </div>

          <Card padded={false} className={เหมือนZORT ? 'mt-[30px]' : 'mt-4'}>{/* ภาพปล่อย POST 7 ธ.ค.: สองการ์ดบนสูง 386 · ห่างการ์ดสินค้าจม 40 · 29 ธ.ค. c5 ภาพ zc1h/z18: การ์ดซ้าย 386 การ์ดขวา 396 ไม่ยืดเท่ากัน · ห่างการ์ดขวา 30 (สินค้าจมเริ่ม y566 ที่เดิม) */}
            <div className={`flex flex-wrap items-center px-4 md:px-5 ${เหมือนZORT ? 'gap-x-[24px] gap-y-3 min-h-[80px]' : 'gap-3 pt-4 pb-2'}`}>{/* ภาพ 7 ธ.ค.: หัวการ์ดสินค้าจม 80 · 29 ธ.ค. z18: ตัวเลือกห่างช่องค้น 24 */}
              {เหมือนZORT ? <div className="mr-auto"><ZortCardTitle รูป="▥" วงคลาส={วงล่างZ} ห่างคลาส={ห่างล่างZ}>สินค้าจม</ZortCardTitle></div> : <p className="text-[15px] font-semibold text-gray-900 mr-auto">สินค้าจม</p>}
              <select
                value={deadDays}
                onChange={(e) => { setDeadDays(Number(e.target.value)) /* load เปลี่ยนตาม deadDays ⇒ useEffect โหลดให้เองรอบเดียว (เดิมเรียก load(d) ซ้ำ = ยิง 8 เส้นต่อการเลือกครั้งเดียว) */ }}
                className={คลาสตัวเลือก("font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-white", 'w-[200px]')}
              >
                {DEAD_RANGES.map((r) => <option key={r.days} value={r.days}>{r.label}</option>)}
              </select>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="พิมพ์คำค้นหา"
                className={คลาสช่องค้น('text-[12.5px] border border-gray-300 rounded px-2.5 py-1.5 w-[200px]')} style={แว่นช่องค้น}
              />
            </div>

            <div>{/* 7 ธ.ค. ถอดโซน POST: ภาพ ZORT ปล่อย POST (CEO ใบ 1207-060047) มีข้อมูลตารางแล้ว */}
            <TableWrap แถว36>
              <table className="w-full min-w-[760px]">
                <thead className={เหมือนZORT ? 'bg-white' : 'bg-white border-b border-gray-200'}>{/* 29 ธ.ค. z18: ZORT หัวตารางไม่มีเส้นใต้ */}
                  <tr>
                    {(() => {
                      /* ↕️ กดได้เฉพาะช่องที่ท่อประกาศใน sortsSupported (ท่อรุ่นเก่าไม่ประกาศ ⇒ ตัวหนังสือทั้งหมด ไม่ทำปุ่มหลอก)
                         ยังไม่กด ⇒ ลูกศรอยู่ที่ วันที่ขายล่าสุด ใหม่→เก่า (ลำดับตั้งต้นที่ท่อใช้จริง) */
                      const ได้ = (f: string) => Array.isArray(dead?.sortsSupported) && dead!.sortsSupported!.includes(f)
                      const ตอนนี้: สถานะเรียง = เรียงจม ?? (!เหมือนZORT && ได้('lastsold') ? { sort: 'lastsold', dir: 'desc' } : null) /* โหมด ZORT: ยังไม่กด = ไม่มีลูกศร (ภาพ ZORT 7 ธ.ค. · ลำดับตั้งต้นยังเป็นวันที่ขายล่าสุด ใหม่→เก่า) */
                      const กด = (n: { sort: string; dir: 'asc' | 'desc' }) => { เรียงจมRef.current = n; setเรียงจม(n); loadDeadPage(0) }
                      const เหตุ = 'ท่อรุ่นที่ขึ้นอยู่ยังเรียงช่องนี้ไม่ได้ (เรียงได้แค่ตามวันที่ขายล่าสุด) · ขอฝั่งท่อแล้ว'
                      const หัว = (label: string, field: string, cls: string, first: 'asc' | 'desc') => (
                        <th className={cls}><SortHead label={label} field={field} firstDir={first} current={ตอนนี้} supported={ได้(field)} onSort={กด} fallbackTitle={เหตุ} /></th>
                      )
                      return (
                        <>
                          {/* 1 ม.ค. c2 (แถว 18): ไม่ล็อกกว้างคอลัมน์ — ZORT กว้างตามเนื้อหา (ภาพ s2200 หัว x412/544 · ภาพ s0700 ตัวปิด v4 หัว x355/829 เท่าผังอัตโนมัติของเรา) */}
                          {หัว('รหัสสินค้า', 'sku', TH_KANIT, 'asc')}
                          {หัว('สินค้า', 'name', TH_KANIT, 'asc')}
                          {หัว('วันที่ขายล่าสุด', 'lastsold', TH_KANIT, 'desc')}
                          {หัว('จำนวนคงเหลือ', 'qty', THR_KANIT, 'desc')}
                          {หัว('มูลค่าสินค้าคงเหลือ (บาท)', 'value', THR_KANIT, 'desc')}
                        </>
                      )
                    })()}
                  </tr>
                </thead>
                <tbody>
                  {deadRows.length === 0 && (
                    <EmptyState
                      cols={5}
                      icon={deadErr ? '⚠️' : '📦'}
                      title={deadErr ? 'ดึงรายการสินค้าจมไม่ได้' : (dead ? 'ไม่มีสินค้าจมในช่วงนี้' : 'ยังไม่มีข้อมูลสินค้าจม')}
                      detail={deadErr
                        // ⚠️ ห้ามเขียนว่า "ไม่มีสินค้าจม" ตอนท่อพัง — สินค้าจมคือเงินที่ค้างอยู่ในสต็อก
                        //    บอกว่าไม่มีทั้งที่ยังไม่รู้ = ทำให้คนเลิกตามเรื่องที่ควรตาม
                        ? `ตารางนี้ว่างเพราะระบบถามข้อมูลไม่สำเร็จ ไม่ใช่เพราะไม่มีสินค้าจม — ${deadErr}`
                        : (dead
                          ? 'ทุกตัวที่มีของในคลังยังขายได้ในช่วงเวลาที่เลือก — ลองขยายช่วงเวลาด้านบน'
                          : 'ยังไม่ได้รับข้อมูลจากฝั่งเซิร์ฟเวอร์ — จอพร้อมแสดงทันทีที่ข้อมูลมา')}
                    />
                  )}
                  {deadRows.map((r) => (
                    <tr key={r.sku} className={เหมือนZORT ? 'h-[56px] even:bg-[#f8f9fa] hover:bg-[#eef1fa]' : 'border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]'}>
                      <td data-zone={โซนค่าจม} className={`${TD} text-blue-600 whitespace-nowrap`}>{r.sku}</td>
                      <td data-zone={โซนค่าจม} className={TD}>
                        <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="text-[#337ab7] hover:underline">
                          {r.name || '—'}
                        </Link>
                        {r.category && <span className={`block text-[11.5px] ${เหมือนZORT ? 'font-semibold text-[#3e3e3e]' : 'text-gray-400'}`}>หมวดหมู่: {r.category}</span>}
                      </td>
                      {/* ⚠️ ไม่เคยขายเลย ≠ ขายล่าสุดนานแล้ว — ต้องเขียนต่างกัน
                          ⚠️ และคำว่า "ไม่เคยขาย" แรงเกินกว่าที่เรารู้จริง — เรารู้แค่ว่า
                             **ไม่มีใบขายในประวัติที่คลังเงาเก็บไว้** (ย้อนถึง historyFrom เท่านั้น)
                             ของที่ขายไปก่อนหน้านั้นเราไม่มีทางเห็น ⇒ ต้องเขียนขอบเขตกำกับเสมอ */}
                      <td data-zone={โซนค่าจม} className={`${TD} text-gray-600 whitespace-nowrap`}>
                        {r.lastSoldAt
                          ? thaiDate(r.lastSoldAt)
                          : (
                            <span className="text-gray-400">
                              ไม่มีใบขาย{dead?.historyFrom ? `ตั้งแต่ ${thaiDate(dead.historyFrom)}` : 'ในประวัติที่มี'}
                            </span>
                          )}
                      </td>
                      {/* 🔴 คงเหลือที่ "ไม่รู้" ห้ามโชว์ 0 — 0 แปลว่าของหมด ซึ่งพาไปสั่งของผิด
                          (ช่องนี้เป็น optional ในชนิดข้อมูล · ช่องมูลค่าข้าง ๆ ทำถูกอยู่แล้ว ⇒ ทำให้เหมือนกัน) */}
                      <td data-zone={โซนค่าจม} className={TDR}>{typeof r.onhand === 'number' ? fmtNum(r.onhand) : <span className="text-gray-300">—</span>}</td>
                      <td data-zone={โซนค่าจม} className={TDR}>{typeof r.value === 'number' ? fmtMoney(r.value) : <span className="text-gray-300">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            </div>
            {/* 🔴 ตัวนับ (total) กับแถว (ครั้งละ 50) มาคนละขนาด ⇒ ต้องบอกว่าเห็นแถวไหนถึงแถวไหน (CLAUDE.md กฎแท็บข้อ 4)
                ZORT ก็แบ่งหน้าตารางนี้ (1 2 3 … 194) · เดิมจอเราแสดง 50 แถวแรกเฉย ๆ ไม่มีทางไปหน้าถัดไป */}
            {เหมือนZORT && dead && typeof dead.total === 'number' && dead.total > 0 && (
              /* 📐 แถวใต้ตารางแบบ ZORT: เลขหน้า (ซ้าย) + Download Excel (ขวา) · คำเตือนของเราขึ้นเฉพาะตอนเกิดจริง (ไม่ซ่อน) */
              <div className="flex items-center gap-3 px-5 pt-[17px] pb-[25px]">{/* ภาพ 7 ธ.ค.: หัวการ์ด 80 แล้ว ⇒ แถวเลขหน้าเหลือ 50 ให้การ์ดจบที่เดียวกับ ZORT · 29 ธ.ค. zc1f/z18: แถวตาราง 36 แล้ว (เดิม 41.3) ⇒ เลขหน้าห่างแถวสุดท้ายแบบ ZORT +9 · การ์ดจบที่เดียวกับ ZORT +20 */}
                <div className="min-w-0 flex-1">
                  <PageNav ผังZORT ผังรายงาน offset={dead.offset ?? 0} perPage={dead.limit ?? 10} total={dead.total}
                    rowsOnPage={dead.rows?.length ?? 0} disabled={deadBusy} onGo={(off) => { void loadDeadPage(off) }} />
                </div>
                {/* 31 ธ.ค. c5 แถว 18: คำเตือนที่ ZORT ไม่มี ⇒ พับเข้า ⓘ (zort-note-inline · ปุ่ม ⓘ เปิดดูได้) */}
                {!เรียงจม && dead.sortApplied !== 'lastsold' && <span className="zort-note-inline text-[11.5px] text-amber-700">⚠️ ลำดับไม่ใช่วันที่ขายล่าสุด</span>}
                {q.trim() && <span className="zort-note-inline text-[11.5px] text-amber-700">⚠️ ค้นหากรองเฉพาะแถวในหน้านี้</span>}
                {/* โหมด ZORT: กล่องสรุปใต้การ์ด (ZORT ไม่มี) ย่อเป็นธงในแถวเลขหน้า · คำเตือนขอบเขตประวัติยังเห็น · ตัวเลขสรุปอยู่ใน title */}
                {dead.historyFrom && (
                  <span className="zort-note-inline text-[11.5px] text-amber-700 cursor-help truncate"
                    title={`สินค้าจมในช่วงที่เลือก ${fmtNum(dead.total ?? 0)} รหัส${typeof dead.value === 'number' ? ` · มูลค่ารวม ${fmtMoney(dead.value)} บาท (คิดจากราคาขาย ไม่ใช่ต้นทุน)` : ''} · นับจากใบขายที่คลังเงามีตั้งแต่ ${thaiDate(dead.historyFrom)} เท่านั้น — ของที่ขายไปก่อนหน้านั้นระบบมองไม่เห็น จึงอาจมีบางรหัสที่จริง ๆ เคยขายแล้ว`}>
                    ⚠️ นับจากใบขายตั้งแต่ {thaiDate(dead.historyFrom)} ⓘ
                  </span>
                )}
                {ส่งออกจม}
              </div>
            )}
            {!เหมือนZORT && dead && typeof dead.total === 'number' && dead.total > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-5 py-2.5 border-t border-gray-200 text-[12.5px] text-gray-500">
                <span>
                  แสดง {fmtNum((dead.offset ?? 0) + 1)}–{fmtNum((dead.offset ?? 0) + (dead.rows?.length ?? 0))} จาก {fmtNum(dead.total)} รหัส
                  {!เรียงจม && dead.sortApplied !== 'lastsold' && <span className="text-amber-700"> · ⚠️ ลำดับไม่ใช่วันที่ขายล่าสุดแบบ ZORT (ท่อตอบว่าเรียงแบบ {dead.sortApplied || 'ไม่บอก'})</span>}
                  {q.trim() && <span className="text-amber-700"> · ค้นหากรองเฉพาะ {fmtNum(dead.rows?.length ?? 0)} แถวในหน้านี้ (ท่อยังไม่รับคำค้น)</span>}
                </span>
                <span className="flex items-center gap-2">
                  <button type="button" disabled={deadBusy || (dead.offset ?? 0) <= 0}
                    onClick={() => loadDeadPage(Math.max(0, (dead.offset ?? 0) - (dead.limit ?? dead.rows?.length ?? 50)))}
                    className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40">← ก่อนหน้า</button>
                  <button type="button" disabled={deadBusy || typeof dead.nextOffset !== 'number'}
                    onClick={() => { if (typeof dead.nextOffset === 'number') loadDeadPage(dead.nextOffset) }}
                    className="px-2.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40">ถัดไป →</button>
                </span>
              </div>
            )}
            {/* 📗 "Download Excel" ใต้ตารางสินค้าจม — ZORT มีปุ่มนี้ใต้ตัวแบ่งหน้า (อ่านจอจริง 16 ต.ค. 2569)
                ไล่ทุกหน้าด้วย offset ของท่อ · ส่ง limit=200 (เพดานของท่อ deadstock = 200 · core-stock.mjs listDeadStock · nextOffset คิดจาก limit ที่ใช้จริง) · จบเมื่อท่อไม่ส่ง nextOffset */}
            {!เหมือนZORT && ส่งออกจม && (
              <div className="flex justify-end px-4 md:px-5 py-2.5 border-t border-gray-200">
                {ส่งออกจม}
              </div>
            )}
          </Card>

          {!เหมือนZORT && dead && (dead.total ?? 0) > 0 && (
            <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mt-2 leading-relaxed">
              สินค้าจมในช่วงที่เลือก <b>{fmtNum(dead.total ?? 0)}</b> รหัส
              {typeof dead.value === 'number' && <> · มูลค่ารวม <b>{fmtMoney(dead.value)}</b> บาท</>}
              {' '}(คิดจาก<b>ราคาขาย</b> ไม่ใช่ต้นทุน)
              {dead.historyFrom && (
                <>
                  <br />
                  ⚠️ นับจากใบขายที่คลังเงามีตั้งแต่ <b>{thaiDate(dead.historyFrom)}</b> เท่านั้น —
                  ของที่ขายไปก่อนหน้านั้นระบบมองไม่เห็น จึงอาจมีบางรหัสที่จริง ๆ เคยขายแล้ว
                </>
              )}
            </div>
          )}

          {/* 📉 การ์ด "สินค้าหมด / คงเหลือน้อย" — ZORT มีสองการ์ดนี้ในจอเดียวกัน
                 🔴 **ไม่ลอกชื่อ ZORT มาทั้งดุ้น** เพราะนับคนละอย่าง:
                    · ของเรา `out` = คงเหลือ **≤ 0 (รวมติดลบ)** · ของ ZORT "สินค้าหมด" = 0 พอดี
                    · ของเรา `low` = **คงเหลือ 1–3 ชิ้น (เกณฑ์ของระบบเราเอง)**
                      ZORT คิด "ใกล้หมด" จาก **กลุ่ม Lead Time** (`/LeadTimeGroup`) ซึ่ง **ร้านยังไม่ได้ตั้งสักกลุ่ม**
                      ⇒ ตารางฝั่ง ZORT ว่างเพราะคำนวณไม่ได้ ไม่ใช่เพราะไม่มีของใกล้หมด (ฝั่งท่อไล่สเปกมาให้ 16 ก.ย. 2569)
                 ⇒ เขียนเกณฑ์ไว้ข้างตัวเลขทุกตัว ไม่ให้ใครอ่านว่าเท่ากับของ ZORT */}
          {!เหมือนZORT && stockCounts && (
            <Card className="mt-4">
              {เนื้อสต็อกต้องดู}
            </Card>
          )}

          {/* 📉 การ์ด "สินค้าใกล้หมด" แบบ ZORT (/Dashboard/ProductReport ภาพปล่อย POST 7 ธ.ค. · CEO ใบ 1207-115051)
                 การ์ด "สต็อกที่ต้องดู" ของเราพับเข้าปุ่มสลับที่หัวการ์ด (CEO ใบ 1207-114121 ข้อ 2 · ไม่ถอดความสามารถ) */}
          {เหมือนZORT && (
            <Card padded={false} className="mt-[30px]">
              <div className="flex flex-wrap items-center gap-x-[24px] gap-y-3 px-5 min-h-[80px]">{/* ภาพ 7 ธ.ค.: หัวการ์ด 80 · แถว 56 · 1 ม.ค. c2 s2200/z18: ตัวเลือกสองตัว ZORT x951–1150 / x1175–1374 ขอบ #adb5bd สูง 40 แบบการ์ดสินค้าจม ⇒ ช่องห่าง 24 + คลาสตัวเลือกเดียวกัน */}
                <div className="mr-auto flex items-center gap-2">
                  <ZortCardTitle รูป="▥" วงคลาส={วงล่างZ} ห่างคลาส={ห่างล่างZ}>สินค้าใกล้หมด</ZortCardTitle>
                  <span className="text-[13px] text-[#868e96] cursor-help" title="เกณฑ์: คงเหลือ (ไม่ใช่พร้อมขาย) มากกว่า 0 และไม่เกินสิบ เรียงคงเหลือมาก→น้อย แล้วสินค้าใหม่ก่อน — อนุมานจากการเทียบกับ ZORT 7 ธ.ค. 2569 (จำนวนรหัส/เลขหน้า/ลำดับแถวแรกตรงกัน) เพราะ ZORT ไม่เปิดช่องเกณฑ์ทาง API · ตรวจหน้าสุดท้าย 7 ธ.ค.: ต่างจาก ZORT หนึ่งรหัส (00753) ยังไม่ทราบเหตุ — ไม่ได้ตัดทิ้ง">ⓘ</span>
                  {stockCounts && (
                    <button type="button" onClick={() => setเปิดสต็อกต้องดู((v) => !v)} aria-expanded={เปิดสต็อกต้องดู}
                      className="zort-note-inline text-[12px] text-[#4165ed] hover:underline">{เปิดสต็อกต้องดู ? 'ซ่อนสต็อกที่ต้องดู' : 'สต็อกที่ต้องดู ▾'}</button>
                  )}
                </div>
                <select disabled title="ZORT สลับ สินค้าใกล้หมด/สินค้าหมด ได้ — ของเรายังมีแบบเดียว" className={`${คลาสตัวเลือก("text-[13px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e]", 'w-[200px]')} w-[200px] disabled:opacity-100 disabled:text-[#3e3e3e] cursor-not-allowed`}>
                  <option>สินค้าใกล้หมด</option>
                </select>
                <select disabled title="ตัวกรองคลังยังไม่ทำ — ตัวเลขเป็นรวมทุกคลัง" className={`${คลาสตัวเลือก("text-[13px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e]", 'w-[200px]')} w-[200px] disabled:opacity-100 disabled:text-[#3e3e3e] cursor-not-allowed`}>
                  <option>ทั้งหมด</option>
                </select>
              </div>
              {เปิดสต็อกต้องดู && stockCounts && <div className="px-5 pb-4">{เนื้อสต็อกต้องดู}</div>}
              <TableWrap แถว36>{/* 31 ธ.ค. c5 s2200/z18: แถวบรรทัดเดียว ZORT สูง 36 (ค่าตั้งต้น TableWrap 41.3) */}
                <table className="w-full min-w-[560px] text-[14px] text-[#3e3e3e]">
                  <thead className="bg-[#e8ecef]">
                    <tr className="h-[44px] text-[#337ab7]">
                      <th className="text-left pl-2 font-normal font-['Kanit','Boon',sans-serif] w-[182px]">รหัสสินค้า</th>{/* 1 ม.ค. c16 ภาพ s1030/z18: หัว/เนื้อคอลัมน์สินค้า ZORT เริ่ม x421/422 (เว็บจริงเดิม 406/407) ⇒ 167→182 · 29 ธ.ค. c5 ภาพ z18 เต็มหน้า: ชื่อสินค้าเริ่ม x405 (ของเรา 424) · หัวคอลัมน์ตัวบาง Kanit แบบหัวตารางสินค้าจม */}
                      <th className="text-left px-2 font-normal font-['Kanit','Boon',sans-serif]">สินค้า</th>
                      <th className="text-right pr-2 font-normal font-['Kanit','Boon',sans-serif]">จำนวนคงเหลือ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ใกล้หมด === null && <tr><td colSpan={3} className="py-6 text-center text-[12.5px] text-gray-500">{ใกล้หมดพลาด ? `ดึงรายการไม่สำเร็จ: ${ใกล้หมดพลาด} — ไม่ได้แปลว่าไม่มีสินค้าใกล้หมด` : 'กำลังโหลด…'}</td></tr>}
                    {ใกล้หมด && ใกล้หมด.length === 0 && <tr><td colSpan={3} className="py-6 text-center text-[12.5px] text-gray-500">ไม่มีสินค้าที่คงเหลือหนึ่งถึงสิบชิ้น</td></tr>}
                    {(ใกล้หมด ?? []).slice(ใกล้หมดหน้า, ใกล้หมดหน้า + 10).map((r) => ( /* coerce-ok: null = กำลังโหลด/พลาด มีแถวบอกเหตุแยกด้านบน */
                      <tr key={r.zortId} className="even:bg-[#f8f9fa]">{/* ภาพ 7 ธ.ค.: แถวสลับสี ไม่มีเส้นคั่น · 31 ธ.ค. c5 s2200/z18: ZORT ไม่ล็อกความสูงแถว (สูงตามเนื้อ · บรรทัด 20 แบบ TD โหมด ZORT ⇒ บรรทัดเดียว 36) ⇒ เอา h-[56px] ออก ใส่ leading-5 */}
                        <td className="pl-2 py-2 leading-5 text-[#337ab7] whitespace-nowrap align-top">{r.sku ?? '—'}</td>
                        <td className="px-2 py-2 leading-5 align-top">
                          {r.sku ? <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="text-[#337ab7] hover:underline">{r.name}</Link> : r.name}
                          {r.category && <span className="block text-[12px] font-normal text-[#3e3e3e]">หมวดหมู่: {r.category}</span>}{/* 29 ธ.ค. z18: ZORT บรรทัดหมวดหมู่ตัวบาง 12 */}
                        </td>
                        <td className="pr-2 py-2 leading-5 font-['Lato','Boon',sans-serif] text-right align-top">{fmtNum(r.onhand)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
              {ใกล้หมด && ใกล้หมด.length > 0 && (
                <div className="flex items-center gap-3 px-5 pt-[20px] pb-[22px]">{/* ภาพ 7 ธ.ค.: แถวเลขหน้า 72 · v2120/z18: ปุ่มเลขหน้าห่างแถวสุดท้าย 20 */}
                  <div className="min-w-0 flex-1">
                    <PageNav ผังZORT ผังรายงาน offset={ใกล้หมดหน้า} perPage={10} total={ใกล้หมด.length} rowsOnPage={Math.min(10, ใกล้หมด.length - ใกล้หมดหน้า)} onGo={setใกล้หมดหน้า} />
                  </div>
                  <ExportButton label="Download Excel" spec={{
                    filename: 'สินค้าใกล้หมด',
                    title: 'สินค้าใกล้หมด (คงเหลือ 1–10)',
                    scope: 'คงเหลือมากกว่า 0 และไม่เกินสิบ · รวมทุกคลัง · เกณฑ์อนุมานจากการเทียบกับ ZORT 7 ธ.ค. 2569',
                    fetchPage: async () => ({ rows: ใกล้หมด, total: ใกล้หมด.length, done: true }),
                    header: ['รหัสสินค้า', 'สินค้า', 'หมวดหมู่', 'จำนวนคงเหลือ'],
                    toRow: (r) => [r.sku, r.name, r.category ?? null, r.onhand],
                  }} />
                </div>
              )}
            </Card>
          )}

          {/* 🧾 การ์ด "ล็อตใกล้หมดอายุ" — ผังเดียวกับ ZORT (/Dashboard/ProductReport อ่านจอจริง 16 ต.ค. 2569:
                 หัวการ์ด + ตัวเลือกคลัง `lowexpirylotwarehouseid` + ตาราง ล็อต/สินค้า/วันหมดอายุ/จำนวนคงเหลือ · ZORT ขึ้น 0 แถว)
                 ระบบเรายังไม่เก็บล็อต/วันหมดอายุ ⇒ แสดงผังพร้อมเหตุ ไม่เดาแถว · ตัวเลือกคลังปิดไว้เพราะไม่มีอะไรให้กรอง */}
          {เหมือนZORT ? (
            /* 📐 การ์ดล็อตแบบ ZORT (ภาพปล่อย POST 7 ธ.ค.: ZORT ขึ้น 'ไม่มีข้อมูล' + Download Excel) · ของเรายังไม่เก็บล็อต ⇒ บอกเหตุบรรทัดเดียว ไม่เดาแถว */
            <Card padded={false} className="mt-[30px] mb-[30px]">{/* 31 ธ.ค. c5 s2200/z18: การ์ด ZORT มีระยะล่าง 30 (การ์ดสุดท้ายห่างท้ายหน้า 30 ก่อนแถบลิขสิทธิ์) */}
              <div className="flex flex-wrap items-center gap-3 px-5 min-h-[80px]">{/* ภาพ 7 ธ.ค.: หัวการ์ด 80 · แถวว่าง 80 · แถวปุ่ม 75 */}
                <div className="mr-auto"><ZortCardTitle รูป="▥" วงคลาส={วงล่างZ} ห่างคลาส={ห่างล่างZ}>ล็อตใกล้หมดอายุ</ZortCardTitle></div>
                <select disabled title="ระบบเรายังไม่เก็บล็อต — ตัวกรองคลังยังไม่มีผล" className="text-[13px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[200px] disabled:opacity-100 disabled:text-[#3e3e3e]">
                  <option>ทั้งหมด</option>
                  {(whs ?? []).map((w) => <option key={w.code}>{w.name || w.code}</option>) /* coerce-ok: select ปิดอยู่ · คลังยังไม่โหลด = มีแค่ ทั้งหมด ไม่ใช่การนับ */}
                </select>
              </div>
              {/* 1 ม.ค. c2 แถว 18 (วัด3 s1030): ตารางล็อตในการ์ด ZORT ไม่มีเงา (ของเราเงา ZORT_TABLE_SHADOW ล้นใต้แถวว่าง y1942–1950 และล้นขอบการ์ดซ้ายขวา 6px) ⇒ ปิดเงาเฉพาะตารางนี้ ไม่แตะ TableWrap กลาง */}
              <div className="[&>.zort-table]:![box-shadow:none]">
              <TableWrap>
                {/* ZORT: สี #3e3e3e ตัวปกติ 14px สูง 44 · 31 ธ.ค. c5 s2200/z18: คอลัมน์กว้างตามหัว (ไม่ใช่ 4 ช่องเท่ากัน: ล็อต/สินค้า/วันหมดอายุ เริ่ม x238/417/624 ⇒ สองช่องแรก 15.4%/17.8% ที่เหลือตามหัว) ⇒ เอา table-fixed + w-1/4 ออก */}
                <table className="w-full min-w-[560px] text-[14px] text-[#3e3e3e]">
                  <thead className="bg-[#e8ecef]"><tr className="h-[44px] text-[#3e3e3e]">{/* 1 ม.ค. c2 แถว 18 (วัด3 s0745): หัวตารางล็อต ZORT เป็น Kanit 14 — กว้างคำเท่าหัวตารางสินค้าใกล้หมด (จำนวนคงเหลือ 82 vs 83 px · เดิมของเรา 71) */}
                    <th className="w-[15.4%] text-left pl-2 font-normal font-['Kanit','Boon',sans-serif]">ล็อต</th><th className="w-[17.8%] text-left px-2 font-normal font-['Kanit','Boon',sans-serif]">สินค้า</th>
                    <th className="text-left px-2 font-normal font-['Kanit','Boon',sans-serif]">วันหมดอายุ</th><th className="text-right pr-2 font-normal font-['Kanit','Boon',sans-serif]">จำนวนคงเหลือ</th>{/* s1030: ZORT หัวนี้ขวาสุด x1385 ของเรา 1373 (pr-5) ⇒ pr-2 แบบหัวตารางสินค้าใกล้หมด */}
                  </tr></thead>
                  <tbody><tr><td colSpan={4} className="h-[80px] pt-[4px] text-center text-[14px] text-[#3e3e3e] font-light font-['Kanit','Boon',sans-serif]"
                    title="ตารางนี้ว่างเพราะระบบเรายังไม่เก็บข้อมูลล็อต/วันหมดอายุ ไม่ได้แปลว่าตรวจแล้วไม่มี (ฝั่ง ZORT ขึ้น ไม่มีข้อมูล เช่นกัน · ภาพ 7 ธ.ค.)">ไม่มีข้อมูล</td></tr></tbody>{/* s1030: คำ ไม่มีข้อมูล ของ ZORT กว้าง 56 เข้ม #3e3e3e (ของเรา 49 จางกว่า) = Kanit 14 แบบหัวตาราง · บรรทัดของ ZORT ต่ำกว่าของเรา 2px ⇒ pt-[4px] (แถวยังสูง 80) · วัด3 เว็บจริง b3425f11: ของเราเข้มกว่า ZORT (หมึกรวม 44.2k vs 35.3k · หัวตารางสองฝั่งเท่ากันทุกพิกเซล ⇒ ต่างที่น้ำหนักตัว ไม่ใช่สี ZORT ยังมีจุด #3e3e3e) ⇒ font-light (Kanit 300) ได้ 34.2k */}
                </table>
              </TableWrap>
              </div>
              <div className="flex justify-end items-center gap-3 px-5 h-[75px]">
                {/* 31 ธ.ค. c5: เหตุที่ว่าง (ZORT ไม่มีบรรทัดนี้) ย้ายออกจากเซลล์มาไว้แถวปุ่ม พับเข้า ⓘ · ปุ่มสีปกติ กดแล้วบอกเหตุ ไม่ยิงอะไร */}
                <span className="zort-note-inline mr-auto text-[12px] text-amber-700">⚠️ ระบบเรายังไม่เก็บล็อต/วันหมดอายุ — ตารางว่างไม่ได้แปลว่าตรวจแล้วไม่มี</span>
                <button type="button" className={ZORT_EXPORT_BTN} title="ยังไม่มีข้อมูลล็อตให้ส่งออก" onClick={() => window.alert('ยังส่งออกไม่ได้ — ระบบเรายังไม่เก็บข้อมูลล็อต/วันหมดอายุ จึงไม่มีอะไรให้ดาวน์โหลด')}><ไอคอนไฟล์ />Download Excel</button>
              </div>
            </Card>
          ) : (
          <Card padded={false} className="mt-4">
            <div className="flex flex-wrap items-center gap-3 px-4 md:px-5 pt-4 pb-2">
              <p className="text-[15px] font-semibold text-gray-900 mr-auto">ล็อตใกล้หมดอายุ</p>
              <select disabled title="ระบบเรายังไม่เก็บล็อต — ตัวกรองคลังยังไม่มีผล" className={คลาสตัวเลือก("font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-gray-50 text-gray-400 max-w-full", 'w-[200px] max-w-full disabled:bg-[#e9ecef]')}>
                <option>ทั้งหมด</option>
                {(whs ?? []).map((w) => <option key={w.code}>{w.name || w.code}</option>)}
              </select>
            </div>
            
            <TableWrap>
              <table className="w-full min-w-[560px]">
                <thead className="bg-white border-b border-gray-200">
                  <tr>
                    <th className={TH_KANIT}>ล็อต</th>
                    <th className={TH_KANIT}>สินค้า</th>
                    <th className={TH_KANIT}>วันหมดอายุ</th>
                    <th className={THR_KANIT}>จำนวนคงเหลือ</th>
                  </tr>
                </thead>
                <tbody>
                  <EmptyState
                    cols={4}
                    icon="🧾"
                    title="ระบบเรายังไม่เก็บข้อมูลล็อต"
                    detail="ตารางนี้ว่างเพราะยังไม่มีข้อมูลล็อต/วันหมดอายุในระบบเรา ไม่ได้แปลว่าตรวจแล้วไม่มี · ฝั่ง ZORT ตารางนี้ก็ว่างเช่นกัน (อ่านจอ ZORT 16 ต.ค. 2569 · ทุกคลัง)"
                  />
                </tbody>
              </table>
            </TableWrap>
            
          </Card>
          )}

          <p className={`${เหมือนZORT ? 'zort-note ' : ''}text-[12.5px] text-gray-500 mt-2 leading-relaxed`}>{/* 31 ธ.ค. c5: ZORT ไม่มีบรรทัดนี้ ⇒ โหมด ZORT พับเข้า ⓘ */}
            การวิเคราะห์ยอดขาย (ยอดรายเดือน · ช่องทางที่ทำเงิน · สินค้าขายดี) ย้ายไปอยู่ที่
            <b> รายงาน → ยอดขาย</b> ซึ่งตรงกับผังของ ZORT · จอนี้เป็นรายงาน<b>สินค้า</b> ตามชื่อเมนู
          </p>
        </>
      )}
    </div>
  )
}
