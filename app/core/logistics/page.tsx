'use client'
// รายการขาย → บริการส่งสินค้า — **ลอกจาก `zort-ui/52-zort-บริการส่งสินค้า.jpg`**
// ผัง ZORT: ชื่อจอ "บริการขนส่ง" → "จำนวน N รายการ" → ปุ่ม นำเข้ารายการไฟล์ Excel · ขนส่ง
//   → ช่องค้นหา + ค้นหาขั้นสูง
//   → ตาราง: รายการ (เลขพัสดุ + เลขพัสดุตัวเล็กใต้) · วันที่ · ชื่อผู้รับ · จำนวนรายการขาย ·
//            ชำระเงิน · สถานะ · หมายเลขออเดอร์
//
// 💡 **ไม่พบเส้นอ่านข้อมูลขนส่งของ ZORT** (Logistic · Shipping · Delivery · Logistics → 404 · กวาดซ้ำ 6 ก.ย. 2569)
//    ⚠️ **แต่โมดูล `Shipment` มีตัวตน** — `Shipment/AddShipment` ตอบ 405 (เส้นเขียนมีจริง)
//       ⇒ เขียนว่า "ZORT ไม่มี API ขนส่งเลย" **ไม่ถูก** · ที่ไม่มีคือ **ฝั่งอ่าน**
//       และยังไม่ได้ลองระดับพารามิเตอร์ ⇒ พูดได้แค่ "ยังไม่พบทางอ่าน"
//    แต่ใบขายมีข้อมูลขนส่งครบอยู่ในตัว ⇒ จอนี้อ่านจากกระจกออเดอร์ ไม่ยิง ZORT เพิ่มสักครั้ง
//
// 🔴 **~~จำนวนของเราน้อยกว่า ZORT และห้ามปิดบัง~~ — ข้อความนี้ค้างแล้ว แก้ 19 ก.ย. 2569**
//    เดิมเขียนว่าเราเพิ่งเริ่มเก็บช่องขนส่ง 3 ก.ย. ⇒ ใบเก่ายังไม่มีเลขพัสดุ ⇒ เรามีน้อยกว่า
//    **วัดจริง 16 ก.ย. 2569: ของเรา 35,722 · จอเดียวกันของ ZORT 1,665 ⇒ เรามี *มากกว่า* ~21 เท่า**
//    ⇒ สองจอ **นับคนละประชากร** (ของเรา = ใบขายที่มีข้อมูลขนส่ง · ของเขา = ใบที่จองขนส่งผ่าน ZORT)
//    ⇒ กล่องบนจอถูกแก้ให้ตรงตั้งแต่ 16 ก.ย. แล้ว **แต่หัวไฟล์นี้ยังสั่งตรงกันข้ามอยู่**
//
// 🔑 **ทำไมต้องแก้หัวไฟล์ ไม่ใช่แค่ปล่อยไว้**: บรรทัดพวกนี้เขียนเป็น *คำสั่งให้คนรุ่นถัดไป*
//    ("ห้ามเขียนว่า…" · "ต้องเขียนว่า…") ⇒ คนที่อ่านแล้วทำตาม **จะเขียนข้อความเท็จกลับเข้าไป**
//    ทับของที่เพิ่งแก้ ⇒ คำสั่งที่ค้าง อันตรายกว่าคำบรรยายที่ค้าง เพราะมันสั่งให้ลงมือ
//    ⚠️ การ์ดข้างล่างในไฟล์นี้เตือนเรื่องนี้ไว้เองแล้ว (คอมเมนต์ที่ค้างจะพาคนไปเขียนคำเดิมทับของใหม่)
//       — จับได้ที่คอมเมนต์นั้น แต่พลาดที่หัวไฟล์ ⇒ **ที่ที่ตรวจน้อยที่สุดคือที่ที่อ่านบ่อยที่สุด**
//
// ✅ กติกาที่ใช้จริงตอนนี้: ห้ามเขียนว่า "ทั้งหมด N ใบ" เหมือนเดิม
//    แต่เหตุผลเปลี่ยน — ไม่ใช่เพราะเราขาด แต่เพราะ **สองฝั่งนับคนละอย่าง** ⇒ เขียนกำกับว่านับอะไร
import { HEAD_BTN, HEAD_BTN_GHOST } from '@/components/zort/headBtn'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SALE_STATUS, zortWord } from '@/lib/zort-words'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fmtNum } from '@/lib/format'
import ExportButton from '@/components/zort/ExportButton'
import AdvancedSearch, { AdvancedSearchLink } from '@/components/zort/AdvancedSearch'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip } from '@/components/ui/ErrorBox'
import {
  TH_KANIT, THR_KANIT, ROW_LINK, PageHead, SearchRow, Tabs, TableWrap, TD, TDR, Pill, toneOfStatus, EmptyState, thaiDate, relDay, RowMenu, CarrierMark, PageNav,
 COD_BADGE,} from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { เหมือนZORT, กว้างZ } from '@/lib/โหมดเหมือนzort'

/** 🚚 30 ธ.ค. c7 × c9: แถวพัสดุจริงจาก ZORT Shipment/GetShipmentTransactions (ท่อ gucut-web ?zortshipments=1 · c9 1a7d38af)
 *  ชื่อช่องดิบของ ZORT · ไม่รู้ = null · ชื่อผู้รับมาจาก customerName (ท่อตัดเบอร์/ที่อยู่/อีเมลทิ้งแล้ว)
 *  ⚠️ เป็นเฉพาะพัสดุที่จองผ่านบริการขนส่งของ ZORT — ไม่ใช่ใบขายที่มีเลขพัสดุ (ห้ามเอาใบขายมาแทน) */
interface ShipRow {
  id?: string | null; carrierName?: string | null; shipmentNumber?: string | null; trackingNumber?: string | null
  trackingLink?: string | null; reference?: string | null; reference2?: string | null; status?: string | null; statusKnown?: boolean
  isCOD?: boolean | null; codAmount?: number | null; shippingCost?: number | null
  createdatetimeString?: string | null; updatedatetimeString?: string | null; createdBy?: string | null; recipientName?: string | null
  /** c9: referenceFrom = zort | order-mirror | null · orderNumber = เลขใบขายของเรา (จับคู่เลขพัสดุจากกระจก) ใช้ทำลิงก์เท่านั้น */
  referenceFrom?: string | null; orderNumber?: string | null
}
/** ค่า status ตามเอกสาร ZORT: Pending · Waiting · Shipping · Success · Voided · Failed Shipment
 *  แปลเฉพาะคำที่เห็นบนจอ ZORT จริง (กำลังส่ง · สำเร็จ · ถูกยกเลิก) — Pending/Waiting/Failed Shipment ยังไม่รู้คำไทยของ ZORT ⇒ โชว์ค่าดิบ ไม่เดา */
const สถานะพัสดุ: Record<string, string> = { Shipping: 'กำลังส่ง', Success: 'สำเร็จ', Voided: 'ถูกยกเลิก' }

interface Row {
  id: string; number: string; trackingNo?: string; date?: string
  receiver?: string; carrier?: string; status?: string
  isCod?: boolean; lines?: number
}
interface Resp {
  /** ขอบเขตทั้งหมด (ใช้ทำป้ายบนแท็บ) · `shown` = จำนวนของแท็บที่เลือก (ใช้กับเลขหน้า) */
  total: number; shown?: number; shipped?: number; unshipped?: number; cod?: number
  /** คีย์ใหม่ความหมายเดียว — แถวที่เข้าเงื่อนไขทั้งหมด (แทน shown ที่กำกวมข้ามเส้น) */
  rowsMatched?: number; rowsReturned?: number
  /** ขนส่งที่รวมชื่อสะกดต่าง ๆ เข้าเป็นเจ้าเดียวแล้ว — `names` คือชื่อดิบที่ถูกรวมเข้ามา
   *  ⚠️ **ต้องกดดูชื่อดิบได้เสมอ** วันไหนต้องไล่ว่าใบไหนมาจากชื่อไหน ต้องยังไล่ได้
   *  ⚠️ `carrierUngrouped` = ตาข่ายกันเจ้าใหม่โผล่แล้วถูกกลืนหายเงียบ ๆ */
  carrierGroups?: { carrier: string; c: number; known?: boolean; names?: { name: string; c: number }[] }[]
  carrierUngrouped?: number
  carrierUngroupedNames?: number
  limit: number; offset: number; only?: string | null
  coversFrom?: string; zortShows?: number; note?: string
  /** 📅 คอลัมน์ "วันที่" ของแถวคือวันอะไร — ท่อประกาศเอง (ยิงดู 15 ต.ค. 2569: "วันส่งสินค้า ถ้าไม่มีใช้วันที่สั่ง")
   *  🔴 ของจริง: ใบ TikTok สั่ง 15 ต.ค. แต่แถวขึ้น 17 ต.ค. (= กำหนดส่ง) · จอไม่เคยบอก ⇒ คนเห็นวันในอนาคตแล้วงง
   *  และหัวคอลัมน์ "วันที่" ของ ZORT หน้านี้คือวันจองขนส่ง ⇒ คำเดียวกันคนละความหมาย ต้องเขียนกำกับ */
  dateBasis?: string
  /** ค่าที่ท่อ **ใช้จริง** — `from`/`to`/`carrier` เพิ่มฝั่งท่อ (gucut-web 0585512 · 17 ก.ย. 2569)
   *  ⚠️ **ไม่มีคีย์ = ท่อรุ่นก่อนที่เมินตัวกรองเงียบ** ⇒ ห้ามโชว์ช่อง (null = มีคีย์แต่ไม่ได้กรอง ต่างกัน) */
  applied?: { only?: string | null; q?: string | null; from?: string | null; to?: string | null; carrier?: string | null }
  /** 🔑 ท่อประกาศ **ขอบเขตของตัวนับแต่ละตัว** มาเอง (gucut-web 571db11 · 19 ก.ย. 2569)
   *  เกิดเพราะฝั่งท่อกำลังจะติดป้ายกลางว่า `total = ทั้งชุด` แล้ววัดจริงพบว่า
   *  `total` ขยับตาม `carrier` แต่ **ไม่ขยับตาม `only`** ⇒ ความหมายขึ้นกับว่าเส้นนั้นกรองตรงไหน
   *  ⇒ ทะเบียนกลางเลย **ปฏิเสธที่จะติดป้าย** แล้วให้แต่ละเส้นประกาศเอง
   *  ⚠️ จอต้อง **แสดงประโยคของท่อ ไม่ใช่พิมพ์คำอธิบายของตัวเองคู่ขนาน**
   *     ไม่งั้นวันที่ท่อเปลี่ยนวิธีนับ คำบนจอจะค้างเป็นเท็จเงียบ ๆ (คลาสที่ทีมไล่ปิดทั้งวัน) */
  'ขอบเขตตัวนับ'?: Record<string, string>
  ignored?: { only?: string; carrier?: string }
  rows: Row[]
}

/* 🔢 จำนวนต่อหน้า — ZORT ให้เลือก 10/20/50/100 ทุกจอรายการ
   ยิงทดสอบ 18 ก.ย. 2569: เส้น `list=logistics` รับครบทุกค่า `limitClamped=false`
   ⇒ ค่าตั้งต้นคง 50 ไว้เหมือนเดิม */
const PAGE_เริ่มต้น = 50
/** ท่อ ?zortshipments รับ limit ได้สูงสุดเท่านี้ต่อคำขอ (zort-shipments.mjs ของ c9) — ใช้ทั้งเลขหน้าและ Export */
const พัสดุต่อคำขอสูงสุด = 100
/* คำสถานะมาจาก `lib/zort-words.ts` ที่เดียว — เดิมไฟล์นี้มีแผนที่คำของตัวเอง
   ⇒ ค่าเดียวกันแปลไม่เหมือนกันข้ามจอ และค่าที่ไม่อยู่ในแผนที่หลุดเป็นอังกฤษออกจอ
   (ใบ t_mu23dljn · ทุกคำในไฟล์นั้นอ่านมาจากจอ ZORT จริง ไม่มีคำไหนแปลเอง) */
const statusTh = (s?: string) => {
  const w = zortWord(SALE_STATUS, s)
  return w.text || 'ไม่ระบุสถานะ'
}

/** เหตุที่ช่องในแผงค้นหาขั้นสูงของจอบริการส่งสินค้าปิดไว้ — ที่เดียว ใช้ทั้งช่องที่ปิดและรายการ ไม่มีให้กรอง
 *  อ้างอิง: GET list=logistics 20 ต.ค. 2569 · applied มี only/q/from/to/carrier · สัญญาของเส้น กรองจริง(วัดแล้ว) from/q/to */
const เหตุปิดส่งสินค้า = {
  คำค้นเดียว: 'ท่อมีคำค้นช่องเดียว (q) — พิมพ์เลขรายการหรือชื่อผู้รับในช่องค้นหาด้านบนได้เลย ยังแยกเป็นรายช่องไม่ได้',
  สถานะ: 'กระจกเก็บแต่สถานะใบขาย ไม่มีสถานะการส่งของขนส่ง ⇒ ทำตัวเลือกไปก็กดแล้วไม่ตรงความหมาย',
  ขนส่งพัสดุ: 'รายการพัสดุจาก ZORT (ท่อ zortshipments) กรองได้แค่ช่วงวันที่กับเลขพัสดุ ยังกรองขนส่งไม่ได้',
}

export default function LogisticsPage() {
  const router = useRouter()
  const [data, setData] = useState<Resp | null>(null)
  /* 📐 โหมดเหมือน ZORT: แถวของ ZORT มีแต่พัสดุที่มีเลขแล้ว ⇒ ตั้งต้นที่ชุด "ส่งแล้ว" (ท่อกรอง only=shipped จริง — วัด 18 ก.ย. 2569
     ยังไม่มีเลข + ส่งแล้ว = ทั้งหมดพอดี · และมีด่าน mismatch ข้างล่างฟ้องถ้าแถวหลุดเงื่อนไข) · นอกโหมดตั้งต้นทั้งหมดเหมือนเดิม */
  const [only, setOnly] = useState(เหมือนZORT ? 'shipped' : '')
  /* ตรวจ4 30 ธ.ค.: กดแท็บ "ส่งแล้ว" แล้วกล่องพับ ⓘ ชุดที่แสดง ปิดเอง (เปิดไว้ผูกกับ only) ⇒ กดแท็บอื่นต่อไม่ได้ ⇒ แตะแท็บครั้งแรกแล้วกางค้าง */
  const [แตะแท็บแล้ว, setแตะแท็บแล้ว] = useState(false)
  const [q, setQ] = useState('')
  /* 🔴 CEO ใบ 1206-063320 ข้อ 4: ZORT /Logistics/list = พัสดุบริการขนส่งของ ZORT · API ไม่มีเส้นอ่าน (กวาด 6 โมดูล 404 · Shipment/AddShipment เป็นเส้นเขียน)
     ⇒ โหมด ZORT: ตาราง = "—" + บอกเหตุ · ห้ามเอาใบขายมีเลขพัสดุ (คนละชุด) มาใส่แทน · ชุดของเราเปิดดูเองเป็นมุมมองของเรา */
  const [ดูชุดเรา, setดูชุดเรา] = useState(false)
  const ซ่อนชุดเรา = เหมือนZORT && !ดูชุดเรา
  /* 🚚 โหมด ZORT: แถวพัสดุจริงจาก ZORT (ท่อ ?zortshipments=1) · null = ยังไม่ได้/อ่านไม่ได้ ⇒ คงบรรทัด "—" · ZORT ล้ม (503 unknown) ห้ามแปลว่าว่าง */
  const [พัสดุ, setพัสดุ] = useState<{ rows: ShipRow[]; count: number | null; page: number; per: number; tracking: string; from: string; to: string } | null>(null)
  /* 31 ธ.ค. c13 ตรวจใช้งานแถว 23: ค้นหาขั้นสูง (ช่วงวันที่) เดิมกรองแต่ชุดใบขายของเราที่ซ่อนอยู่ ⇒ มุมมองแบบ ZORT กดแล้วตารางพัสดุไม่ขยับ
     ⇒ ส่ง from/to ไปท่อ ?zortshipments (ท่อ c9 รับ from/to = วันสร้างพัสดุ และสะท้อน applied.from/to กลับมา) · ช่วงที่ใช้ล่าสุดเก็บใน ref ให้เลขหน้า/ค้นเลขพัสดุคงช่วงเดิม */
  const วันพัสดุ = useRef({ from: '', to: '' })
  /* 🔍 30 ธ.ค. t5 (คุณ1 ตัดสินแถว 23): ช่องค้นโหมด ZORT → ส่ง tracking= ไปท่อ c9 (ท่อรับเฉพาะเลขพัสดุเต็ม A-Z a-z 0-9 - _ ยาว 4–40 · ไม่มีค้นข้อความ)
     คำที่ไม่ใช่รูปเลขพัสดุ ⇒ ไม่ยิงท่อ บอกเหตุแทน · ห้ามโชว์แถวชุดเดิมเหมือนกรองแล้ว */
  const [ค้นพัสดุผิด, setค้นพัสดุผิด] = useState('')
  const [พัสดุผิด, setพัสดุผิด] = useState('')
  const [พัสดุโหลด, setพัสดุโหลด] = useState(false)
  /* 30 ธ.ค. c7: ภาพ ZORT dep0720/z23 = 20 ต่อหน้า (1,861 รายการ ⇒ 94 หน้า) ⇒ รายการพัสดุตั้งต้น 20 (ชุดใบขายของเราคง PAGE_เริ่มต้น) */
  const loadพัสดุ = useCallback(async (page = 1, per = 20, tracking = '', วัน?: { from: string; to: string }) => {
    setพัสดุโหลด(true)
    const w = วัน ?? วันพัสดุ.current
    try {
      const qs = new URLSearchParams({ zortshipments: '1', page: String(page), limit: String(Math.min(per, พัสดุต่อคำขอสูงสุด)), ...(tracking ? { tracking } : {}) })
      if (w.from) qs.set('from', w.from)
      if (w.to) qs.set('to', w.to)
      const res = await fetch(`/api/web/core?${qs}`)
      const j = await res.json().catch(() => null)
      /* fallthrough:true = ท่อรุ่นที่ขึ้นอยู่ยังไม่มีเส้นนี้ (คำตอบหน้าแรก HTTP 200) ⇒ ไม่ใช่ "ว่าง" */
      if (j?.fallthrough === true) throw new Error('ท่อ ?zortshipments ยังไม่ขึ้นเว็บ')
      if (!res.ok || !j || j.error || j.ok !== true || !Array.isArray(j.rows)) throw new Error(j?.error ?? `HTTP ${res.status}`)
      /* ท่อรุ่นที่ไม่รู้จัก tracking จะเมินเงียบแล้วส่งชุดเต็มมา ⇒ ต้องสะท้อน applied.tracking กลับมา ไม่งั้นถือว่าค้นไม่ได้ */
      if (tracking && !(Array.isArray(j.applied?.tracking) && j.applied.tracking.includes(tracking))) throw new Error('ท่อไม่ยืนยันว่ากรองเลขพัสดุ (applied.tracking ไม่ตรง) — ยังค้นเลขพัสดุไม่ได้')
      /* ท่อที่เมินช่วงวันที่จะส่งชุดเต็มมาเงียบ ๆ ⇒ ต้องสะท้อน applied.from/to ตรงค่าที่ส่ง ไม่งั้นถือว่ากรองวันที่ไม่ได้ */
      if ((w.from && j.applied?.from !== w.from) || (w.to && j.applied?.to !== w.to)) throw new Error('ท่อไม่ยืนยันว่ากรองช่วงวันที่ (applied.from/to ไม่ตรง) — รายการพัสดุยังกรองวันที่ไม่ได้')
      วันพัสดุ.current = w
      setพัสดุ({ rows: j.rows, count: typeof j.count === 'number' ? j.count : null, page, per, tracking, from: w.from, to: w.to })
      setพัสดุผิด('')
    } catch (e) {
      setพัสดุ(null)
      setพัสดุผิด(String(e instanceof Error ? e.message : e))
    } finally {
      setพัสดุโหลด(false)
    }
  }, [])
  const มีแถวพัสดุ = ซ่อนชุดเรา && !ค้นพัสดุผิด && !!พัสดุ && พัสดุ.rows.length > 0
  /* ส้ม 30 ธ.ค.: ความยาวเลขพัสดุที่ช่องค้นรับ เป็นค่าคงที่ตัวเดียว (ด่านเลขค้างบนจอ: ห้ามพิมพ์เลขตรงในข้อความ) */
  const เลขพัสดุสั้นสุด = 4, เลขพัสดุยาวสุด = 40
  const ค้นพัสดุ = () => {
    const t = q.trim()
    if (!t) { setค้นพัสดุผิด(''); void loadพัสดุ(1, พัสดุ?.per ?? 20); return }
    if (!new RegExp(`^[A-Za-z0-9_-]{${เลขพัสดุสั้นสุด},${เลขพัสดุยาวสุด}}$`).test(t)) { setค้นพัสดุผิด(`"${t.slice(0, เลขพัสดุยาวสุด)}" ไม่ใช่เลขพัสดุเต็ม — ช่องนี้ค้นได้เฉพาะเลขพัสดุเต็ม (ตัวอักษรอังกฤษ ตัวเลข - _ ยาว ${เลขพัสดุสั้นสุด}–${เลขพัสดุยาวสุด} ตัว)`); return }
    setค้นพัสดุผิด('')
    void loadพัสดุ(1, พัสดุ?.per ?? 20, t)
  }
  /** ⓘ บนแถวหัวจอ (CEO 02:37): หมายเหตุของเรา — กดแล้วกางที่ตำแหน่งเดิม ไม่ลบเนื้อ */
  const [ดูหมายเหตุ, setดูหมายเหตุ] = useState(false)
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /* 🔍 ช่วงวัน + ขนส่ง — ZORT มีใน "ค้นหาขั้นสูง" ของจอนี้ */
  const [advOpen, setAdvOpen] = useState(false)
  const [fFrom, setFFrom] = useState('')
  const [fTo, setFTo] = useState('')
  const [fCarrier, setFCarrier] = useState('')

  /* 🔴 **ตาข่ายตัวกรอง** (เพิ่ม 19 ก.ย. 2569) — จอนี้ส่ง 5 ตัวกรอง แต่เดิมมีตาข่ายแค่ `carrier`
     (ผ่าน `ignored.carrier` ซึ่งท่อส่งมาเมื่อชื่อขนส่งไม่ตรงอะไรเลย — ก้อนนั้นอยู่ข้างล่าง ยังอยู่ครบ)
     ⇒ `q`/`from`/`to`/`only` ไม่มีอะไรเทียบเลย
     ⚠️ **ยิงวัดแล้ว 19 ก.ย. 2569**: `carrier=Flash Express` ⇒ 35,781 → 32,499 (กรองจริง)
        และค่าที่ไม่ตรงอะไรเลย ⇒ ท่อคืน `applied.carrier = null` + `ignored = {carrier}` ตรง ๆ
        🔑 **จำนวนแถวแยก "เมินตัวกรอง" กับ "ค่าไม่ตรงอะไรเลย" ไม่ออก — แต่ `ignored` แยกได้**
           ⇒ ตาข่ายจึงต้องอ่านคำประกาศของท่อ ไม่ใช่เดาจากจำนวนแถว
     ⚠️ `only` ของจอใช้ค่าว่างแทน "ไม่กรอง" ⇒ ตรงกับ null ของท่อแล้ว ไม่ต้องแปลง
     📌 `carrier` ใช้กลไกที่ **ดีกว่าการเทียบ `applied`**: อ่าน `ignored.carrier` ที่ท่อประกาศตรง ๆ
        (ท่อบอกเองว่ารอบนี้ทิ้งค่าไหน ⇒ ไม่ต้องเดาจากการเทียบค่า) ⇒ รวมไว้ในคำรับรองด้วย
     เทียบ applied แล้ว: q from to only carrier */
  const ตัวกรองที่ท่อไม่ได้ใช้ = data?.applied
    ? ([
        [q.trim(), data.applied.q ?? '', 'คำค้น'],
        [fFrom, data.applied.from ?? '', 'วันที่เริ่ม'],
        [fTo, data.applied.to ?? '', 'วันที่สิ้นสุด'],
        [only, data.applied.only ?? '', 'แท็บ'],
      ] as const).filter(([ส่ง, ใช้]) => ส่ง !== '' && ส่ง !== ใช้).map(([, , ชื่อ]) => ชื่อ)
    : []
  /** รายชื่อกลุ่มขนส่งตอน **ยังไม่กรองขนส่ง** — กรองแล้ว `carrierGroups` เหลือกลุ่มเดียว ตัวเลือกจะหดตาม */
  const [carrierOpts, setCarrierOpts] = useState<{ carrier: string; c: number; names?: { name: string; c: number }[] }[]>([])
  const [PAGE, setPAGE] = useState(PAGE_เริ่มต้น)
  /** จำนวนต่อหน้าที่ยิงไปจริงล่าสุด — เก็บใน ref เพราะ `load` ไม่ควรผูกกับ state ตัวนี้ */
  const perRef = useRef(PAGE_เริ่มต้น)

  /* ⚠️ รับ "จำนวนต่อหน้า" เป็นพารามิเตอร์ ห้ามอ่านจาก state ในนี้
     (setState ยังไม่มีผลในรอบเดียวกัน — ด่าน check-stale-state-load จับเคสนี้มาแล้ววันนี้) */
  /* 🔴 ตรวจ3 28 ธ.ค.: คำขอรอบเก่าที่พัง (ท่อหมดเวลา 500 ตัวว่าง) มาถึงทีหลังรอบใหม่ที่สำเร็จ
     ⇒ ตารางขึ้นครบ แต่หัวจอ "ดึงข้อมูลไม่สำเร็จ" + กล่องแดงค้าง (เจอบน dev ที่ effect วิ่งสองรอบ · เกิดได้ตอนกดแท็บ/ค้นหาเร็ว ๆ ด้วย)
     ⇒ นับรอบ ทิ้งผลของรอบที่ไม่ใช่ล่าสุด */
  const รอบโหลด = useRef(0)
  const load = useCallback(async (off = 0, onlyId = only, adv?: { from: string; to: string; carrier: string }, ขนาด?: number) => {
    const ของฉัน = ++รอบโหลด.current
    const เก่า = () => ของฉัน !== รอบโหลด.current
    setLoading(true)
    setError('')
    try {
      const ต่อหน้า = ขนาด ?? perRef.current
      const qs = new URLSearchParams({ list: 'logistics', limit: String(ต่อหน้า), offset: String(off) })
      if (onlyId) qs.set('only', onlyId)
      if (q.trim()) qs.set('q', q.trim())
      const a = adv ?? { from: fFrom, to: fTo, carrier: fCarrier }
      if (a.from) qs.set('from', a.from)
      if (a.to) qs.set('to', a.to)
      if (a.carrier) qs.set('carrier', a.carrier)
      const res = await fetch(`/api/web/core?${qs}`)
      const j = await res.json().catch(() => null) /* 500 ตัวว่าง ⇒ บอกรหัส ไม่ใช่ "Unexpected end of JSON input" */
      if (เก่า()) return
      if (!res.ok || !j || j?.error) throw new Error(j?.error ?? `HTTP ${res.status}`)
      setData(j)
      if (!j?.applied?.carrier && Array.isArray(j?.carrierGroups)) setCarrierOpts(j.carrierGroups)
      setOffset(off); perRef.current = ต่อหน้า
    } catch (e) {
      if (!เก่า()) setError(String(e instanceof Error ? e.message : e))
    } finally {
      if (!เก่า()) setLoading(false)
    }
  }, [only, q, fFrom, fTo, fCarrier])

  useEffect(() => { load(0) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (เหมือนZORT) void loadพัสดุ(1) }, [loadพัสดุ])

  const rows = data?.rows ?? []
  const canAdv = Boolean(data?.applied && 'from' in data.applied)
  const tabs = [
    { id: '', label: 'ทั้งหมด', count: data?.total },
    // 🔴 **แท็บ "ยังไม่มีเลขพัสดุ" คือของที่ต้องลงมือจริง** — ท่อส่ง unshipped มาตั้งแต่แรก
    //    แต่จอไม่เคยเอามาใช้ ⇒ ใบที่ยังไม่ได้ส่งจมอยู่ในกอง 558 ใบโดยไม่มีใครเห็น
    { id: 'unshipped', label: 'ยังไม่มีเลขพัสดุ', count: data?.unshipped },
    { id: 'shipped', label: 'ส่งแล้ว', count: data?.shipped },
    { id: 'cod', label: 'เก็บเงินปลายทาง', count: data?.cod },
  ]

  /** จำนวนจริงของแท็บที่เลือกอยู่ — **ห้ามใช้ `data.total` ตอนกรอง**
   *  กติกาที่ตกลงกับฝั่งท่อ (4 ก.ย. 2569):
   *  · `total` = ขอบเขตทั้งหมด ใช้ทำป้ายบนแท็บ
   *  · `shown` = จำนวนของแท็บที่เลือก ใช้กับเลขหน้าและปุ่มถัดไป
   *  ใช้ `total` ตรง ๆ จะได้ "แสดง 7 จาก 559" และปุ่มถัดไปกดได้ทั้งที่ไม่มีหน้าถัดไป
   *  ⚠️ ทางถอยยังต้องมี — จอใหม่อาจเจอท่อเก่าที่ยังไม่ส่ง `shown` ตอน deploy เหลื่อม */
  const tabTotal = Number(
    data?.rowsMatched   // คีย์ใหม่ความหมายเดียว — มาก่อน shown ที่ความหมายกำกวมข้ามเส้น
    ?? data?.shown
    ?? (only === 'unshipped' ? data?.unshipped
      : only === 'shipped' ? data?.shipped
        : only === 'cod' ? data?.cod
          : data?.total)
    ?? data?.total ?? 0
  )
  /* 🔴 **ท่อไม่บอกจำนวน ≠ จำนวนเป็นศูนย์** (เจอด้วยท่อปลอมโหมด partialgood 16 ก.ย. 2569)
     ถ้าทุกคีย์หายไปหมด `tabTotal` จะตกมาเป็น 0 แล้วจอเขียนว่า **"แสดง 1 จาก 0 รายการ"**
     ซึ่งขัดกันในตัวเอง (มีแถวให้เห็น 1 แถว แต่บอกว่าทั้งชุดมี 0)
     ⇒ แยกสถานะ "ไม่รู้จำนวน" ออกมา แล้วให้จอพูดว่าไม่รู้ ไม่ใช่พูดเลข 0 */
  /** ท่อบอกจำนวนของชุดที่เลือกอยู่ตรง ๆ (rowsMatched/shown) — ใช้ตัดสินว่าโหมดเหมือน ZORT เขียนเลขของชุดนี้บนหัวจอได้ไหม */
  const ชุดนี้รู้จำนวน = typeof data?.rowsMatched === 'number' || typeof data?.shown === 'number'
  const รู้จำนวน = [data?.rowsMatched, data?.shown, data?.unshipped, data?.shipped, data?.cod, data?.total]
    .some((v) => typeof v === 'number' && Number.isFinite(v))

  /** 🔴 **ด่านชั้นสอง: ตรวจ "เนื้อข้อมูล" ไม่ใช่แค่คำสะท้อนกลับ**
   *  ด่าน `applied`/`only` เช็คได้แค่ว่าเซิร์ฟเวอร์ **บอกว่า** อ่านตัวกรองแล้ว
   *  ไม่ได้เช็คว่า **ทำจริงไหม** — ของจริง 4 ก.ย. 2569: `only=cod` สะท้อน `cod` กลับมา
   *  แต่คืนแถวชุดเดียวกับตอนไม่กรองทุกประการ (มีใบที่ไม่ใช่ COD ปนมา)
   *  ⇒ แท็บ COD โชว์ของผิดโดยที่ทุกด่านผ่านหมด */
  const mismatch = (() => {
    if (!data || rows.length === 0) return ''
    if (only === 'cod' && rows.some((r) => !r.isCod)) return 'เก็บเงินปลายทาง'
    if (only === 'unshipped' && rows.some((r) => r.trackingNo)) return 'ยังไม่มีเลขพัสดุ'
    if (only === 'shipped' && rows.some((r) => !r.trackingNo)) return 'ส่งแล้ว'
    /* ด่านเดียวกันกับตัวกรองใหม่ — ท่อบอกว่าใช้แล้ว แต่แถวหลุดเงื่อนไข ⇒ ฟ้อง */
    const ap = data.applied
    if (ap?.from && rows.some((r) => r.date && r.date.slice(0, 10) < ap.from!)) return `ตั้งแต่ ${ap.from}`
    if (ap?.to && rows.some((r) => r.date && r.date.slice(0, 10) > ap.to!)) return `ถึง ${ap.to}`
    if (ap?.carrier) {
      const g = carrierOpts.find((x) => x.carrier === ap.carrier)
      const ok = new Set(g?.names?.map((n) => n.name) ?? [ap.carrier])
      if (g && rows.some((r) => !ok.has(r.carrier || '(ยังไม่ระบุขนส่ง)'))) return `ขนส่ง ${ap.carrier}`
    }
    return ''
  })()

  /* เนื้อหมายเหตุ 4 ก้อน — แยกเป็นฟังก์ชันเพื่อวางได้สองแบบ (ที่เดิม / รวมบรรทัดเดียวในโหมดเหมือน ZORT) */
  const โน้ตจองขนส่ง = () => (
      <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
        🚚 จอนี้<b>อ่านข้อมูลขนส่งจากใบขาย</b>เท่านั้น — การ<b>จองขนส่ง/พิมพ์ฉลาก</b>ยังทำที่ ZORT
        <br />
        <span className="text-[12.5px]">
          ⚠️ <b>เลขบนหัวจอนี้เทียบกับจอ “บริการขนส่ง” ของ ZORT ตรง ๆ ไม่ได้</b> — นับคนละหน่วย:
          ที่นี่ 1 แถว = <b>ใบขาย 1 ใบที่มีข้อมูลขนส่ง</b> · ที่ ZORT 1 แถว = <b>การจองขนส่ง 1 ครั้งผ่านระบบเขา</b>
          ⇒ ของเราจึง<b>มากกว่า</b>ของเขามาก ไม่ใช่ฝั่งไหนข้อมูลหาย
          {/* ข้อความนี้จริงเฉพาะท่อรุ่นที่ไม่สะท้อน from กลับ — ท่อใหม่ขึ้นแล้วแผงค้นหาขั้นสูงโผล่แทน */}
          {data && !canAdv && (
            <>
              <br />
              ⚠️ <b>จอนี้ยังกรองตามช่วงวัน / เจ้าขนส่ง / สถานะการส่งไม่ได้</b> (ZORT มี “ค้นหาขั้นสูง”)
              — ยิงตรวจ 17 ก.ย. 2569: ท่อ<b>เมินพารามิเตอร์ทั้งสามเงียบ ๆ</b> (ยอดรวมไม่ขยับเลยสักท่า)
              ⇒ <b>ยังไม่ทำปุ่มไว้ เพราะกดแล้วจะไม่เกิดอะไรขึ้น</b> · ส่งตัวแก้ให้ฝั่งท่อแล้ว รอขึ้นระบบ
            </>
          )}
        </span>
        (เมนู 9 จุด → <b>L Shipping Point</b> ซึ่งตัด “พอยท์” ต่อการจองหนึ่งครั้ง · ร้านใช้อยู่จริง
        โดยรายการล่าสุดที่เห็นคือ 17 ก.ย. 2569 · อ่านจากจอเขาเมื่อ 18 ก.ย. 2569)
      </p>
  )
  const โน้ตประชากร = (data: Resp) => (
          <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
            <b>ตัวเลขจอนี้กับของ ZORT นับคนละประชากร — เทียบตรง ๆ ไม่ได้</b>
            <br />
            · <b>ของเรา</b> = ใบขายในคลังของเราที่<b>มีร่องรอยการส่ง</b> (มีเลขพัสดุ หรือระบุขนส่ง)
            {data.coversFrom && <> · {data.coversFrom}</>}
            {typeof data.zortShows === 'number' && (
              <>
                <br />
                {/* ✅ **ตอบได้แล้ว 18 ก.ย. 2569 — เดิมจอเขียนว่า "ยังไม่รู้ว่า ZORT คัดด้วยเงื่อนไขอะไร"**
                    เปิดจอ ZORT อ่านจริง: `/Logistics/list` ของเขาเป็น **จอจองขนส่ง** (พิมพ์ฉลาก · เลือกน้ำหนัก/กล่อง · เพิ่มผู้รับ)
                    ⇒ ประชากรคือ "พัสดุที่ร้านจองผ่าน ZORT เอง" · พิสูจน์ว่าเป็นชุดย่อยของเราจริง
                       ด้วยการสุ่มเลขพัสดุจากจอเขา 3 ใบ มาค้นในคลังเรา — เจอครบ 3/3 (ใบ SO-2026090xx) */}
                · <b>ของ ZORT</b> จอ &ldquo;บริการขนส่ง&rdquo; แสดง <b>{fmtNum(data.zortShows)}</b> รายการ
                {' '}— <b>คือพัสดุที่ร้านจองผ่าน ZORT เอง</b> (L Shipping Point) ไม่ใช่ทุกใบที่ส่งของ
                {' '}· พิสูจน์แล้ว 18 ก.ย. 2569: สุ่มเลขพัสดุจากจอเขา 3 ใบ ค้นในคลังเรา<b>เจอครบ 3/3</b>
                {' '}⇒ ของเขาเป็น<b>ชุดย่อยของของเรา</b> ส่วนที่เกินมาคือใบมาร์เก็ตเพลสที่แพลตฟอร์มส่งเอง
              </>
            )}
            <br />
            ⇒ ใช้จอนี้ดู<b>ว่าใบไหนส่งด้วยเจ้าไหน</b>ได้ แต่<b>ห้ามเอาจำนวนไปเทียบกับ ZORT</b> ตรง ๆ
            {/* ข้อความ `note` มาจากฝั่งท่อ — โชว์ดิบ ๆ ให้รู้ว่าใครพูด
                ✅ **ป้าย "ท่อนท้ายยังไม่ได้แก้" ถอดออกแล้ว 18 ก.ย. 2569**: ยิงอ่าน note ของจริงวันนี้
                   ท่อแก้ให้ถูกแล้ว (เขียนว่า "คนละหน่วยนับ ⇒ เลขของเรามากกว่ามาก")
                   ⇒ ป้ายเตือนที่ค้างไว้กลายเป็น **ตัวมันเองที่โกหก** — บอกคนอ่านว่าข้อความอีกฝั่งยังผิดทั้งที่แก้แล้ว */}
            {data.note && (
              <>
                <br />
                <span className="text-amber-900/70">
                  <b>ข้อความจากท่อ:</b> {data.note}
                </span>
              </>
            )}
            {/* 📅 คอลัมน์ "วันที่" ของเรา ≠ "วันที่" ของ ZORT หน้านี้ (ของเขา = วันจองขนส่ง) ⇒ ต้องเขียนออกจอ ไม่ใช่ซ่อนใน tooltip
                (ท่านอ่านจากมือถือ ชี้ค้างไม่ได้) · ข้อความมาจาก `dateBasis` ของท่อ ไม่เขียนเดาเอง */}
            {data.dateBasis && (
              <>
                <br />
                📅 คอลัมน์ <b>วันที่</b> ของจอนี้ = <b>{data.dateBasis}</b>
                {' '}⇒ วันที่เลยวันนี้ไป คือ<b>วันกำหนดส่ง</b> ไม่ใช่วันที่สั่ง · (คอลัมน์วันที่ของ ZORT หน้านี้คือวันจองขนส่ง)
              </>
            )}
          </div>
  )
  const โน้ตขนส่ง = (data: Resp) => (
            <div className="text-[12.5px] text-gray-700 bg-white border border-gray-200 rounded-md px-3.5 py-2.5 mb-3">
              <span className="text-gray-500">ขนส่งที่ใช้:</span>{' '}
              {(data.carrierGroups ?? []).map((g) => (
                <details key={g.carrier} className="inline-block align-top mr-3">
                  <summary className="cursor-pointer list-none inline">
                    <CarrierMark name={g.carrier} /> <b>{g.carrier}</b> {fmtNum(g.c)} ใบ
                    {Array.isArray(g.names) && g.names.length > 1 && (
                      <span className="text-gray-400"> (รวมจาก {g.names.length} ชื่อ ▾)</span>
                    )}
                  </summary>
                  <span className="block text-[11.5px] text-gray-500 mt-1 ml-3">
                    {(g.names ?? []).map((n) => (
                      <span key={n.name} className="block">· {n.name} — {fmtNum(n.c)} ใบ</span>
                    ))}
                  </span>
                </details>
              ))}
              {/* ⚠️ ตาข่ายกันเจ้าใหม่โผล่แล้วถูกกลืนหาย — 0 คือค่าที่ถูก ไม่ใช่ค่าที่ไม่มีความหมาย */}
              {Number(data.carrierUngrouped) > 0 && (
                <span className="block text-amber-800 mt-1">
                  ⚠️ มีอีก <b>{fmtNum(Number(data.carrierUngrouped))}</b> ใบจาก{' '}
                  <b title={typeof data.carrierUngroupedNames === 'number' ? undefined : 'ท่อไม่ได้ส่งจำนวนชื่อมา — ไม่รู้ ไม่ใช่ 0'}>{fmtNum(typeof data.carrierUngroupedNames === 'number' ? data.carrierUngroupedNames : null)}</b> ชื่อที่<b>ยังไม่ได้จัดกลุ่ม</b>
                  {' '}— อาจเป็นขนส่งเจ้าใหม่ที่ยังไม่มีในรายชื่อ
                </span>
              )}
            </div>
  )
  const โน้ตCOD = () => (
            <p className="text-[11.5px] text-gray-500 mt-1">
              ℹ️ <b>เก็บเงินปลายทาง</b> เป็นตัวกรอง<b>คนละแกน</b> — ซ้อนกับ &ldquo;ยังไม่มีเลขพัสดุ&rdquo; และ &ldquo;ส่งแล้ว&rdquo;
              ⇒ <b>อย่าเอาตัวเลขทั้งสี่แท็บมาบวกกัน</b> (สองแท็บแรกรวมกันได้เท่ากับทั้งหมดอยู่แล้ว)
            </p>
  )

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'md:pr-[39px]' : ''}`}>{/* 29 ธ.ค. t1 ภาพ z23: การ์ด/ปุ่มหัวจบ x1394 (ของเรา 1409) */}
      <PageHead
        title="บริการขนส่ง"
        summary={
          /* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" — กล่องแดงข้างล่างบอกว่าพังแล้ว
             แต่หัวจอยังบอกว่ากำลังโหลด ⇒ คนรอต่อไปเรื่อย ๆ โดยไม่รู้ว่าจบแล้ว
             (เจอด้วยการเปิดจอตอนดึงข้อมูลไม่ได้ 6 ก.ย. 2569 — อ่านโค้ดแล้วไม่เห็น
              เพราะสองข้อความอยู่คนละที่ในไฟล์ และแต่ละอันถูกของมันเอง) */
          error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง') :
          data
            ? (
              <>
                {/* ⚠️ คำว่า "เท่าที่เก็บได้" ห้ามตัดทิ้ง — เลขนี้ไม่ใช่ยอดขนส่งทั้งหมดของร้าน
                    🔴 **แต่คำนี้ชี้ผิดทาง** (เทียบจอจริง 17 ก.ย. 2569 · ใบ t_mu2u9mym)
                       "เท่าที่เก็บได้" อ่านได้ว่าเลขนี้ **น้อยกว่าความจริง**
                       ของจริงคือมัน **มากกว่าเลขบนจอชื่อเดียวกันของ ZORT หลายสิบเท่า**
                       เพราะนับคนละหน่วย: ที่นี่ 1 แถว = **ใบขาย 1 ใบที่มีข้อมูลขนส่ง**
                       ที่ ZORT 1 แถว = **การจองขนส่ง 1 ครั้งผ่านระบบของเขา** (จอเขามีปุ่มจอง/พิมพ์ฉลาก)
                       ⇒ เขียนหน่วยกำกับ ไม่งั้นคนเปิดสองจอเทียบกันแล้วคิดว่าฝั่งหนึ่งข้อมูลหาย */}
                {/* 📐 โหมดเหมือน ZORT: ใช้รูป "จำนวน N รายการ" แบบ ZORT แต่ **คงคำบอกหน่วยไว้บนบรรทัดเดียวกัน** (ตัวเทาเล็ก)
                    เพราะเลขนี้นับคนละประชากรกับจอ ZORT (มากกว่าหลายสิบเท่า) — ตัดคำบอกหน่วยทิ้ง = คนเทียบสองจอแล้วคิดว่าข้อมูลหาย
                    ส่วนเก็บเงินปลายทาง/ที่มาของข้อมูล ย้ายไปอยู่ใน title ของ ⓘ */}
                {ซ่อนชุดเรา ? (
                  <>
                    จำนวน {!ค้นพัสดุผิด && พัสดุ && พัสดุ.count !== null ? fmtNum(พัสดุ.count) : '—'} รายการ
                    {!ค้นพัสดุผิด && พัสดุ?.tracking && <span className="ml-2 text-[12px] text-[#868e96]">· กรองเลขพัสดุ {พัสดุ.tracking}</span>}
                    {!พัสดุ && !พัสดุโหลด && <span className="ml-2 text-[12px] text-amber-800" title={พัสดุผิด || undefined}>⚠️ อ่านรายการพัสดุจาก ZORT ไม่ได้</span>}
                    <button type="button" onClick={() => setดูชุดเรา(true)} className="ml-2 text-[12px] text-[#337ab7] hover:underline">ⓘ ดูใบขายที่มีเลขพัสดุ (ข้อมูลของเรา)</button>
                  </>
                ) : เหมือนZORT ? (
                  <>
                    {ดูชุดเรา && <button type="button" onClick={() => setดูชุดเรา(false)} className="mr-2 text-[12px] text-[#337ab7] hover:underline">‹ กลับมุมมองแบบ ZORT</button>}
                    {/* 📐 30 พ.ย. 2569: เลขหัวจอ = จำนวนของชุดที่ตารางโชว์ (ตั้งต้น ส่งแล้ว) ถ้าท่อบอกจำนวนของชุดนั้น · ไม่บอก ⇒ ถอยไป total พร้อมคำเตือนเดิมข้างล่าง
                        คำบอกหน่วยในวงเล็บย้ายไปหลัง ⓘ (zort-note-inline) — ข้อความเต็มยังอยู่ใน title และในกล่อง ⚠️ หมายเหตุ ที่ขึ้นบนจอ */}
                    จำนวน {fmtNum(ชุดนี้รู้จำนวน ? tabTotal : data.total)} รายการ
                    <span className="text-[13px] font-normal text-gray-400 cursor-help" title={`ใบขายที่มีข้อมูลขนส่ง — คนละชุดกับจอ ZORT · ${typeof data.cod === 'number' ? `เก็บเงินปลายทาง ${fmtNum(data.cod)} ใบ · ` : ''}อ่านจากกระจกออเดอร์ ไม่ได้ยิง ZORT · จอ ZORT นับการจองขนส่งผ่านระบบของเขา ส่วนจอนี้นับใบขายทุกใบที่มีข้อมูลขนส่ง ⇒ เลขสองจอไม่เท่ากันโดยธรรมชาติ`}>
                      {' '}ⓘ<span className="zort-note-inline"> (ใบขายที่มีข้อมูลขนส่ง — คนละชุดกับจอ ZORT)</span>
                    </span>
                  </>
                ) : <>นับจาก<b>ใบขายที่มีข้อมูลขนส่ง</b> <b>{fmtNum(data.total)}</b> ใบ</>}
                {/* 🔴 **เลขหัวจอกับแถวที่เห็น คนละกติกาเมื่อเลือกแท็บ** — ท่อบอกเองว่า
                    `total` นับ **ก่อน** `only` ⇒ กดแท็บ "ยังไม่มีเลขพัสดุ" แล้วเลขหัวจอไม่ขยับ
                    คนอ่านจะนึกว่าแท็บไม่ทำงาน หรือแย่กว่านั้นคือเชื่อว่าเลขนี้คือจำนวนของแท็บ
                    ⇒ พูดออกมาตรง ๆ ตอนที่ต่างกันจริง · ใช้ประโยคของท่อ ไม่พิมพ์เอง */}
                {only && !(เหมือนZORT && ชุดนี้รู้จำนวน) && (
                  <span className="text-amber-800">
                    {' '}(ยังไม่รวมตัวกรองแท็บ
                    {data['ขอบเขตตัวนับ']?.['🔑 ใช้ตัวไหน']
                      ? ` — ${data['ขอบเขตตัวนับ']!['🔑 ใช้ตัวไหน']}`
                      : ' — จำนวนของแท็บที่เลือกอยู่ดูที่เลขหน้าด้านล่าง'})
                  </span>
                )}
                {!เหมือนZORT && (
                  <>
                    {typeof data.cod === 'number' && <> · เก็บเงินปลายทาง {fmtNum(data.cod)} ใบ</>}
                    {' | '}
                    <span className="text-gray-400">อ่านจากกระจกออเดอร์ ไม่ได้ยิง ZORT</span>
                  </>
                )}
              </>
            )
            : 'กำลังโหลด…'
        }
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" บนหัวจอเอาออก 16 ต.ค. 2569 — ZORT ไม่มี (อ่านจอ ZORT รายการนี้) */}
            {/* 🧩 หมายเหตุของเรา (ZORT ไม่มี) ⇒ ⓘ บนแถวหัวจอ ข้อความหลักโชว์โดยไม่ต้องกด (CEO 02:37) */}
            {เหมือนZORT && data && (
              <button type="button" onClick={() => setดูหมายเหตุ((v) => !v)} aria-expanded={ดูหมายเหตุ} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37"
                className="mr-2 text-[12.5px] text-amber-800 hover:underline">⚠️ ⓘ เลขเทียบ ZORT ตรงไม่ได้</button>
            )}
            <Link href="/core/soon/shipping"
              className={HEAD_BTN_GHOST}>
              นำเข้ารายการไฟล์ Excel
            </Link>
            <Link href="/core/soon/shipping"
              className={HEAD_BTN}
              style={{ background: '#4165ed' }}>
              ขนส่ง
            </Link>
          </>
        }
      />

      {/* 🚚 **การจองขนส่ง/ตัดพอยท์ยังอยู่ที่ ZORT — จอนี้อ่านอย่างเดียว**
          🔬 เจอ 16 ก.ย. 2569 ตอนเปิดเมนู "9 จุด" ของ ZORT (ของที่ยังไม่เคยมีใครเก็บผัง):
             เมนูนั้นมี 3 อย่าง — **L Shipping Point** (`/LogisticPoint/HistoryV2`) · โซเชี่ยลคอมเมิร์ซ · คู่มือ
             จอ L Shipping Point คือระบบ **พอยท์จองขนส่ง**: ประวัติ 2,024 แถว ·
             สถานะมีสามแบบ หักพอยท์ / คืนพอยท์ / เติมพอยท์ · ผูกกับเลขที่ใบขายตรง ๆ
             แถวล่าสุด **15 ก.ย. 2569** (หัก 24 พอยท์ต่อใบในแถวที่เห็น) ⇒ **ร้านใช้อยู่จริงทุกวัน**
          🔴 แปลว่า ถ้าเลิก ZORT **ช่องทางจองขนส่ง/ตัดพอยท์หายไปด้วย** ไม่ใช่แค่จอข้อมูลหาย
             ⇒ เขียนบอกบนจอ เพราะจอนี้คือที่ที่คนจะมาหาเรื่องขนส่ง (เงียบไว้ = เข้าใจว่าเราทำได้แล้ว) */}
      {!เหมือนZORT && โน้ตจองขนส่ง()}

      <SearchRow
        value={q}
        onChange={setQ}
        onSubmit={() => (ซ่อนชุดเรา ? ค้นพัสดุ() : load(0))}
        placeholder={ซ่อนชุดเรา ? 'เลขพัสดุเต็ม' : 'เลขพัสดุ ชื่อผู้รับ เลขที่ใบขาย'}
        zortPlaceholder="พิมพ์คำค้นหา" /* คำในช่องของ ZORT (ภาพ 20 ต.ค. 2569) */
        advanced={
          <>
            {/* ลิงก์ "ค้นหา ·" เอาออก 16 ต.ค. 2569 — ZORT /Logistics/list ข้างช่องค้นมีแค่ "ค้นหาขั้นสูง" (กด Enter ในช่องค้นแทน)
                🔴 โชว์ลิงก์แผงเฉพาะเมื่อท่อ **สะท้อนคีย์ from กลับมา** — ท่อรุ่นก่อนเมินเงียบ
                ⇒ ช่องที่กรอกแล้วไม่มีผลแย่กว่าไม่มีช่อง (กฎข้อ ① ของแผง) */}
            {canAdv && <AdvancedSearchLink open={advOpen} onToggle={() => setAdvOpen((v) => !v)} />}{/* 30 ธ.ค. ส้ม: ml 4 ย้ายเข้า AdvancedSearch (c7 dcc997bc) แล้ว ถอดตัวห่อซ้ำของ t1 ออก ระยะรวมคง 4 */}{/* 29 ธ.ค. t1 ภาพ zc1d/z23: ลิงก์ค้นหาขั้นสูงห่างช่องค้น 19 (ของเรา 15) · ไม่แก้ในคอมโพเนนต์กลางเพราะจออื่นใช้ร่วม */}
          </>
        }
      />
      {/* 🔍 คำบอกตามจริงใต้ช่องค้น (โหมด ZORT): ท่อค้นได้แค่เลขพัสดุเต็ม — ไม่ใช่ชื่อผู้รับ/เลขใบขายแบบ ZORT */}
      {/* 📏 30 ธ.ค. c6 ภาพ dep0720/z23: คำบอกบรรทัดนี้ดันตารางลง 14px (หัวตาราง ZORT y224 เรา y238 ⇒ ทุกแถวเหลื่อม) ⇒ คงไว้ใต้ช่องค้นตำแหน่งเดิม แต่ลอย (absolute) ในช่องว่างระหว่างช่องค้นกับตาราง ไม่กินความสูง */}
      {/* 31 ธ.ค. c13 แถว 23 (ก้อน 1.03% @216,168 = คำบอกบรรทัดนี้ตอนช่องว่าง · ZORT ไม่มี): คำบอกขึ้นเมื่อเริ่มพิมพ์ในช่อง (ก่อนกด Enter) · คำเตือน ⚠️ รูปเลขผิด/ไม่พบ ขึ้นเสมอเหมือนเดิม */}
      {ซ่อนชุดเรา && (q.trim() !== "" || ค้นพัสดุผิด) && <div className="relative h-0"><p className={`absolute left-0 -top-[18px] whitespace-nowrap text-[12px] ${ค้นพัสดุผิด ? 'text-amber-800' : 'text-[#868e96]'}`} role="status">{ค้นพัสดุผิด ? `⚠️ ${ค้นพัสดุผิด}` : 'ค้นได้เฉพาะเลขพัสดุเต็ม (กด Enter · ลบคำแล้วกด Enter = กลับรายการทั้งหมด)'}</p></div>}
      {canAdv && (
        <AdvancedSearch
          open={advOpen}
          /* 📐 ลำดับช่องตาม DOM แผง searchAdvance ของ ZORT /Logistics/list (อ่านของที่ซ่อนอยู่ 20 ต.ค. 2569):
             รายการ · ชื่อผู้รับ · ตั้งแต่วันที่ · ถึงวันที่ · ตัวแทนส่งสินค้า (ติ๊ก 9 เจ้า) · สถานะรายการ (ติ๊ก 5 ค่า)
             ช่องที่ท่อยังกรองไม่ได้ วาดไว้แต่ปิด — เหตุมาจาก เหตุปิดส่งสินค้า ที่เดียวกับรายการข้างล่าง */
          fields={[
            { label: 'รายการ', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: เหตุปิดส่งสินค้า.คำค้นเดียว },
            { label: 'ชื่อผู้รับ', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: เหตุปิดส่งสินค้า.คำค้นเดียว },
            { label: 'ตั้งแต่วันที่', kind: 'date', value: fFrom, onChange: (v) => setFFrom(String(v)) },
            { label: 'ถึงวันที่', kind: 'date', value: fTo, onChange: (v) => setFTo(String(v)) },
            {
              label: 'ขนส่ง',
              kind: 'select',
              value: fCarrier,
              onChange: (v) => setFCarrier(String(v)),
              width: 200,
              options: [{ value: '', label: 'ทั้งหมด' }, ...carrierOpts.map((g) => ({ value: g.carrier, label: `${g.carrier} (${fmtNum(g.c)})` }))],
              /* มุมมองแบบ ZORT: ตารางพัสดุจากท่อ ?zortshipments กรองขนส่งไม่ได้ ⇒ ปิดพร้อมเหตุ ไม่ให้เป็นช่องที่กดแล้วตารางไม่ขยับ */
              ...(ซ่อนชุดเรา ? { ปิดไว้: เหตุปิดส่งสินค้า.ขนส่งพัสดุ } : {}),
            },
            { label: 'สถานะรายการ', kind: 'select', value: '', onChange: () => {}, width: 140, ปิดไว้: เหตุปิดส่งสินค้า.สถานะ },
          ]}
          onApply={() => { load(0); if (ซ่อนชุดเรา) void loadพัสดุ(1, พัสดุ?.per ?? 20, พัสดุ?.tracking ?? '', { from: fFrom, to: fTo }) }}
          onClear={() => {
            setFFrom(''); setFTo(''); setFCarrier('')
            load(0, only, { from: '', to: '', carrier: '' })
            if (ซ่อนชุดเรา) void loadพัสดุ(1, พัสดุ?.per ?? 20, พัสดุ?.tracking ?? '', { from: '', to: '' })
          }}
          canClear={Boolean(fFrom || fTo || fCarrier)}
          serverFiltered={ซ่อนชุดเรา ? 'เลขพัสดุ · ช่วงวันที่' : 'คำค้นหา · แท็บ · ช่วงวันที่ · ขนส่ง'}
          notAvailable={[
            { what: 'รายการ · ชื่อผู้รับ แยกช่อง', why: เหตุปิดส่งสินค้า.คำค้นเดียว },
            { what: 'สถานะการส่ง 5 ค่าแบบ ZORT', why: เหตุปิดส่งสินค้า.สถานะ },
            { what: 'ขนส่งแบบติ๊กหลายเจ้า', why: 'ท่อรับทีละเจ้า' },
            ...(ซ่อนชุดเรา ? [{ what: 'ขนส่ง (ตารางพัสดุจาก ZORT)', why: เหตุปิดส่งสินค้า.ขนส่งพัสดุ }] : []),
          ]}
          extraNote={ซ่อนชุดเรา ? <>วันที่ = <b>วันที่สร้างรายการพัสดุใน ZORT</b> (วันเดียวกับคอลัมน์วันที่ในตาราง)</> : <>วันที่ = <b>วันส่งสินค้า</b> ถ้าใบยังไม่มีวันส่งใช้<b>วันที่สั่ง</b> (วันเดียวกับคอลัมน์วันที่ในตาราง) · ตัวเลือกขนส่งมาจากช่วงวันที่ตอนยังไม่เลือกขนส่ง</>}
        />
      )}
      {ตัวกรองที่ท่อไม่ได้ใช้.length > 0 && (
        <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 mb-2">
          ⚠️ <b>ตัวกรองที่จอส่งกับที่ท่อใช้จริงไม่ตรงกัน</b> — {ตัวกรองที่ท่อไม่ได้ใช้.join(' · ')}
          {' '}⇒ แถวที่เห็น<b>ไม่ได้ถูกกรองด้วยค่านั้น</b>
        </p>
      )}
      {data?.ignored?.carrier && (
        <p className="text-[12.5px] text-amber-800 mb-2">⚠️ ท่อไม่รู้จักขนส่ง &quot;{data.ignored.carrier}&quot; ในช่วงนี้ — <b>ตารางไม่ได้กรองขนส่ง</b></p>
      )}

      {error && <ErrorBox title="ดึงรายการขนส่งไม่ได้">{error}</ErrorBox>}
      {loading && !data && <LoadingState />}

      {data && (
        <>
          {/* 🔴 กล่องนี้คือหัวใจของจอนี้ — ห้ามถอด
              จอที่โชว์ตัวเลขเฉย ๆ จะถูกอ่านว่า "ร้านส่งของไปเท่านี้ครั้ง" ซึ่งผิด

              🔴 **ข้อความเดิมกลายเป็นเท็จแล้ว — แก้ 16 ก.ย. 2569 (งานยืน t_mu2u9mym)**
                 เดิมเขียนว่า "ตัวเลขนี้ยังไม่เท่ากับของ ZORT · ส่วนที่ขาดคือใบเก่าที่ไม่ขยับ
                 · จะเท่ากันเมื่อกวาดใบเก่าย้อนหลังครบ" ซึ่งเขียนไว้ตอนเรามีน้อยกว่า
                 วันนี้ยิงเทียบของจริง: **ของเรา 35,722 · จอเดียวกันของ ZORT 1,665** (อ่านจากจอ ZORT สด)
                 ⇒ เราไม่ได้ "ขาด" แต่**นับคนละประชากร** และข้อความเดิมจะพาคนไปตามหาของที่ไม่หาย
              ✅ **ข้อความ "ยังไม่รู้กติกาของ ZORT" ตรงนี้หมดอายุแล้ว — ตอบได้ 18 ก.ย. 2569**
                 (พิสูจน์ไว้ในคอมเมนต์ถัดลงไปในไฟล์นี้: จอเขาเป็นจอจองขนส่ง · สุ่มเลขพัสดุ 3 ใบ เจอครบ 3/3)
                 ⚠️ เก็บบรรทัดนี้ไว้เพราะ **คอมเมนต์ที่ค้างว่า "ยังไม่รู้" ในไฟล์เดียวกับคำตอบ
                    จะทำให้คนอ่านรอบหน้าไปตามหาคำตอบที่มีอยู่แล้ว** และอาจไปเขียนคำเดิมทับของใหม่
                 (เจอตอนกวาดคำเตือนหมดอายุ 18 ก.ย. 2569 — คลาสเดียวกับป้าย "ท่อนท้ายยังไม่ได้แก้" ที่ถอดไปแล้ว) */}
          {/* 📐 โหมดเหมือน ZORT (18 ต.ค. 2569): จอ ZORT ไปจากช่องค้นหาถึงตารางเลย — ของเรามีบรรทัดพับ 4 บรรทัดดันตารางลง
              ⇒ รวมเป็นบรรทัดเดียวตรงนี้ · คำเตือนสองเรื่องหลักยังอยู่บนบรรทัดสรุป · เนื้อเดิมครบอยู่ข้างใน
              นอกโหมด: วางที่เดิมทุกบล็อกเหมือนก่อน */}
          {เหมือนZORT ? (() => {
            const มีขนส่ง = Array.isArray(data.carrierGroups) && data.carrierGroups.length > 0
            const มีCOD = typeof data?.cod === 'number' && data.cod > 0
            const จำนวน = 2 + (มีขนส่ง ? 1 : 0) + (มีCOD ? 1 : 0)
            return (
              !ดูหมายเหตุ ? null : <ZortLookFold tone="amber" เปิดไว้ สรุป={<>⚠️ หมายเหตุ {จำนวน} ข้อ — จองขนส่งยังทำที่ ZORT · เลขจอนี้เทียบกับ ZORT ตรง ๆ ไม่ได้</>}>
                {โน้ตจองขนส่ง()}
                {โน้ตประชากร(data)}
                {มีขนส่ง && โน้ตขนส่ง(data)}
                {มีCOD && โน้ตCOD()}
              </ZortLookFold>
            )
          })() : โน้ตประชากร(data)}

          {/* สรุปขนส่งรายเจ้า — ZORT มีคอลัมน์นี้เป็นโลโก้ ของเราเป็นชื่อที่ ZORT ส่งมา
              ซึ่งสะกดได้หลายแบบ ⇒ ฝั่งท่อรวมให้แล้ว (a03c019) จอโชว์ชื่อกลุ่มเป็นหลัก
              🔴 **แต่ต้องกดดูชื่อดิบได้เสมอ** — รวมกลุ่มคือการตีความ ไม่ใช่ความจริงดิบ
                 วันไหนต้องไล่ว่าใบไหนมาจากชื่อไหน ต้องยังไล่ได้ ไม่งั้นเราทับข้อมูลต้นทางทิ้ง */}
          {!เหมือนZORT && Array.isArray(data.carrierGroups) && data.carrierGroups.length > 0 && (
            <>{โน้ตขนส่ง(data)}</>
          )}

          {/* 📐 โหมดเหมือน ZORT: ZORT ไม่มีแถบแท็บ ⇒ แท็บของเรา (ทั้งหมด/ยังไม่มีเลขพัสดุ/ส่งแล้ว/เก็บเงินปลายทาง) พับหลังปุ่ม ⓘ กดได้ครบ
              เปิดค้างเองเมื่อกำลังดูแท็บที่ไม่ใช่ตั้งต้น — ไม่ให้คนหลงว่าตารางเป็นชุดไหน */}
          {เหมือนZORT ? (
            <ZortLookFold tone="gray" ซ่อนได้ เปิดไว้={only !== 'shipped' || แตะแท็บแล้ว}
              สรุป={ซ่อนชุดเรา
                ? <>ⓘ ตารางตอนนี้ = พัสดุจาก ZORT · แท็บข้างในเปิดใบขายของเรา (ทั้งหมด / ยังไม่มีเลขพัสดุ / ส่งแล้ว / เก็บเงินปลายทาง)</>
                : <>ⓘ ชุดที่แสดง: {tabs.find((t) => t.id === only)?.label ?? 'ทั้งหมด'} — เปลี่ยนเป็น ทั้งหมด / ยังไม่มีเลขพัสดุ / เก็บเงินปลายทาง ได้</>}>
              {/* 🔍 30 ธ.ค. t3 ตรวจกดแถว 23: มุมมองแบบ ZORT ตาราง = พัสดุจาก ZORT · แท็บกรองชุดใบขายของเราที่ซ่อนอยู่ ⇒ เดิมกดแท็บแล้วตาราง/จำนวนไม่เปลี่ยน แต่สรุปเขียนว่า "ชุดที่แสดง: แท็บนั้น"
                  ⇒ กดแท็บ = เปิดชุดใบขายของเรา (เหมือนปุ่ม ดูใบขายที่มีเลขพัสดุ) · กลับด้วยปุ่ม ‹ กลับมุมมองแบบ ZORT */}
              <Tabs แถบขาว tabs={tabs} active={only} onChange={(id) => { setแตะแท็บแล้ว(true); setดูชุดเรา(true); setOnly(id); load(0, id) }} />
            </ZortLookFold>
          ) : (
          <Tabs แถบขาว tabs={tabs} active={only} onChange={(id) => { setOnly(id); load(0, id) }} />
          )}

          {/* 🔴 **"เก็บเงินปลายทาง" เป็นตัวกรองคนละแกนกับสองแท็บแรก** (วัดของจริง 18 ก.ย. 2569)
              ยังไม่มีเลขพัสดุ 1,181 + ส่งแล้ว 34,583 = 35,764 = ทั้งหมด **พอดีเป๊ะ**
              ⇒ สองแท็บนั้นแบ่งกองกันครบ · ส่วน COD 28,880 **ซ้อนทับทั้งสองกอง**
              ⚠️ วางเรียงกันในแถบเดียวโดยไม่บอก = คนบวกทั้งสี่แล้วได้ 64,644 แล้วคิดว่าตัวเลขพัง */}
          {!เหมือนZORT && (typeof data?.cod === 'number' && data.cod > 0) && (
            <>{โน้ตCOD()}</>
          )}

          {/* ⚠️ เตือนตรง ๆ ว่าตารางข้างล่างไม่ตรงกับแท็บที่กด — **ห้ามเงียบ**
              ตารางที่กรองไม่จริงแต่ดูเหมือนกรองแล้ว คือของที่คนเอาไปตัดสินใจผิดได้ทันที */}
          {mismatch && (
            <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
              ⚠️ <b>ตารางข้างล่างยังไม่ได้ถูกกรองจริง</b> — กดแท็บ &quot;{mismatch}&quot; แล้ว
              แต่ยังมีแถวที่ไม่เข้าเงื่อนไขปนอยู่ · เซิร์ฟเวอร์ตอบกลับมาว่ารับตัวกรองแล้ว
              แต่ข้อมูลที่ส่งมาไม่ตรง ⇒ <b>อย่าเพิ่งใช้ตัวเลขจากแท็บนี้ตัดสินใจ</b> (แจ้งฝั่งท่อแล้ว)
            </div>
          )}

          <TableWrap>
            {/* 📏 โหมดเหมือน ZORT: ความกว้างคอลัมน์ตาม DOM /Logistics/list ที่ 1280 (21 ต.ค. 2569) 174 · 103 · 222 · 133 · 69 · 122 · ที่เหลือเลขออเดอร์
                 (เดิมคอลัมน์รายการกว้าง 274 ⇒ วันที่/ชื่อผู้รับถูกดันขวา ~100) · เป็นค่าแนะนำ เนื้อที่ยาวกว่ายังขยายได้ */}
            <table className="w-full min-w-[900px]">
              <thead className="bg-white border-b border-gray-200">
                <tr>
                  <th className={TH_KANIT} style={กว้างZ(249)}>รายการ</th>
                  <th className={TH_KANIT} style={กว้างZ(146)}><span title={data?.dateBasis ? `วันที่ในคอลัมน์นี้ = ${data.dateBasis}` : undefined}>วันที่</span></th>
                  <th className={TH_KANIT} style={กว้างZ(86)}>ชื่อผู้รับ</th>
                  {/* 📐 โหมดเหมือน ZORT: จำนวนรายการขายจัดกลาง */}
                  <th className={เหมือนZORT ? `${TH_KANIT} !text-center` : THR_KANIT} style={กว้างZ(192)}>จำนวนรายการขาย</th>
                  <th className={`${TH_KANIT} ${เหมือนZORT ? '!text-center' : ''}`} style={กว้างZ(100)}>ชำระเงิน</th>
                  {/* 🔴 **คำว่า "สถานะ" ของสองจอไม่ใช่เรื่องเดียวกัน** (กดอ่านจอ ZORT 16 ก.ย. 2569)
                      ZORT คอลัมน์นี้คือ **สถานะการส่ง** — ตารางเห็นจริง "กำลังส่ง" · "สำเร็จ"
                      (แผงค้นหาของเขามี สำเร็จ · รอชำระ · รอส่ง · กำลังส่ง · ถูกยกเลิก)
                      ของเราได้มาจากท่อเป็น **สถานะใบขาย** (Success/Pending/Voided) ⇒ ไม่มี "กำลังส่ง" เลย
                      ⇒ ตั้งชื่อคอลัมน์ให้ตรงกับของที่มีจริง **ห้ามแปะคำ ZORT ทับของที่ไม่ใช่เรื่องเดียวกัน**
                         (กติกาในสกิล zort-words: เจอสถานะที่เราไม่มี = งานแก้ระบบ ต้องแจ้ง ไม่ใช่แปะคำ) */}
                  <th className={`${TH_KANIT} ${เหมือนZORT ? '!text-center' : ''}`} style={กว้างZ(127)} title={มีแถวพัสดุ ? 'สถานะการส่งจาก ZORT' : 'สถานะของใบขาย — ไม่ใช่สถานะการส่งของบริษัทขนส่ง'}>{มีแถวพัสดุ ? 'สถานะ' : 'สถานะใบขาย'}</th>{/* 30 ธ.ค. c7: แถวพัสดุจาก ZORT = สถานะการส่งจริง ⇒ ใช้คำ "สถานะ" แบบ ZORT ได้ · ชุดใบขายของเราคงคำเดิม */}
                  <th className={`${TH_KANIT} ${เหมือนZORT ? '!text-center' : ''}`} style={กว้างZ(180)}>หมายเลขออเดอร์</th>{/* 📏 DOM ZORT /Logistics/list ที่ 1440 (1 ธ.ค.): 230·137·172·175·91·117·164·23·55 · 🔄 30 ธ.ค. c6 ภาพ dep0720/z23 (ZORT ปรับกว้างตามข้อมูล): ต้นคอลัมน์ วันที่ x479 ชื่อผู้รับ x625 · กลางหัว จำนวน 807 ชำระ 953 สถานะ 1066 ออเดอร์ 1220 · ⋮ x1352 ⇒ 249·146·86·192·100·127·180·23·62 */}
                  {เหมือนZORT && <th aria-hidden style={{ width: 23 }} />}
                  <th className={TH_KANIT} style={{ width: เหมือนZORT ? 62 : 56 }}></th>
                </tr>
              </thead>
              <tbody>
                {ซ่อนชุดเรา ? (
                  มีแถวพัสดุ ? พัสดุ!.rows.map((s, i) => (
                    <tr key={s.id ?? s.trackingNumber ?? i} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]" style={เหมือนZORT ? { height: 39 } : undefined}>{/* 31 ธ.ค. c16 (แถว 23 ภาพ s2200/z23 ตัวปิด c2c): แถว ZORT ห่าง 39 (272→428 ทุก 4 แถว = 156) · TableWrap ตั้งขั้นต่ำ 41.3 ⇒ ตารางเราสูงเกิน ~46 ต่อ 20 แถว · ขั้นต่ำ 39 (แถวที่เนื้อสูงกว่ายังสูงตามเนื้อ) */}
                      <td className={TD}>
                        <span className="flex items-start gap-1.5" title={s.carrierName || 'ไม่ระบุขนส่ง'}>
                          <span className="mt-0.5 shrink-0"><CarrierMark name={s.carrierName ?? undefined} /></span>
                          <span className="min-w-0">
                            {s.trackingNumber
                              ? (s.trackingLink && /^https?:\/\//.test(s.trackingLink)
                                ? <a href={s.trackingLink} target="_blank" rel="noopener noreferrer" className={ROW_LINK}>{s.trackingNumber}</a>
                                : <span className={ROW_LINK}>{s.trackingNumber}</span>)
                              : <span className="text-gray-400">ยังไม่มีเลขพัสดุ</span>}
                            {/* ภาพ ZORT: บรรทัดเล็ก = เลข shipment (SP…) ถ้ามี ไม่มีจึงซ้ำเลขพัสดุ */}
                            {(s.shipmentNumber || s.trackingNumber) && <span className="block text-[12px] leading-[17px] text-gray-400">{s.shipmentNumber || s.trackingNumber}</span>}
                          </span>
                        </span>
                      </td>
                      <td className={`${TD} whitespace-nowrap`} title={s.createdatetimeString ?? undefined}>
                        {s.createdatetimeString && /^\d{4}-\d{2}-\d{2}/.test(s.createdatetimeString) ? relDay(s.createdatetimeString.slice(0, 10)) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className={`${TD} max-w-[200px] truncate`}>{s.recipientName || <span className="text-gray-300">—</span>}</td>
                      {/* ZORT API ไม่มีจำนวนใบขายต่อพัสดุ (c9 ตรวจเอกสาร) ⇒ ขีด ไม่เดา */}
                      <td className={`${TD} text-center font-['Lato','Boon',sans-serif]`}><span className="text-gray-300">—</span></td>
                      <td className={`${TD} text-center ${เหมือนZORT ? '[&>span]:align-top' : ''}`}>
                        {s.isCOD === true ? <span className={COD_BADGE} title={typeof s.codAmount === 'number' ? `เก็บเงินปลายทาง ${fmtNum(s.codAmount)} บาท` : undefined}>COD</span>
                          : s.isCOD === false ? <span className="text-gray-400 text-[12.5px]">โอน/ชำระก่อน</span>
                          : <span className="text-gray-300">—</span>}
                      </td>
                      <td className={`${TD} text-center ${เหมือนZORT ? '[&>span]:align-top' : ''}`}>{/* 31 ธ.ค. c16 แถว 23: ป้ายชิดบน (เหตุผลดูช่องสถานะในตารางใบด้านล่าง) */}{s.status ? <Pill tone={s.status === 'Shipping' ? 'blue' : toneOfStatus(s.status)}>{สถานะพัสดุ[s.status] ?? s.status}</Pill> : <span className="text-gray-300">—</span>}</td>
                      <td className={`${TD} whitespace-nowrap text-center font-['Lato','Boon',sans-serif]`}>{/* 30 ธ.ค. c9 ตรวจ: เลข 8 หลักในจอ ZORT ไม่ตรงช่องไหนของท่อ · reference ที่เติมจากกระจก (SO-…) ไม่ใช่ค่าที่ ZORT แสดง ⇒ ใช้เฉพาะ referenceFrom === 'zort' ไม่งั้น "—" */}
                        {(s.referenceFrom === 'zort' && s.reference) || <span className="text-gray-300">—</span>}</td>
                      <td aria-hidden className={TD} />
                      <td className={`${TD} text-left`}>
                        <RowMenu
                          items={[
                            s.orderNumber /* ลิงก์ไปจอใบขายของเรา (หน้า [number] = เลขใบขาย) */
                              ? { label: 'ดูรายละเอียด', onClick: () => router.push(`/core/logistics/${encodeURIComponent(s.orderNumber ?? '')}`) }
                              : { label: 'ดูรายละเอียด', disabled: 'หาใบขายของพัสดุนี้ไม่เจอ — ดูที่ ZORT' },
                            { label: 'ส่ง SMS ให้ลูกค้า', disabled: 'ยังทำไม่ได้ — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ)' },
                            { label: 'พิมพ์ฉลากจัดส่ง', disabled: 'ยังทำไม่ได้ — พิมพ์ฉลากที่ ZORT' },
                            {
                              label: 'คัดลอกเลขพัสดุ',
                              disabled: s.trackingNumber ? undefined : 'พัสดุนี้ยังไม่มีเลขพัสดุ',
                              onClick: () => { navigator.clipboard?.writeText(s.trackingNumber ?? '').catch(() => {}) },
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                  : <tr><td colSpan={9} className="py-6 text-center text-[13px] text-[#868e96]" title={พัสดุผิด || undefined}>{พัสดุโหลด ? '—' : ค้นพัสดุผิด ? `— ${ค้นพัสดุผิด}` : พัสดุ?.tracking ? `ไม่พบเลขพัสดุ "${พัสดุ.tracking}" ในรายการขนส่งของ ZORT` : พัสดุ ? '— (ZORT ไม่มีรายการพัสดุในชุดนี้)' : '— (อ่านรายการพัสดุจาก ZORT ไม่ได้ — ดูที่ ZORT)'}</td></tr>
                ) : (<>
                {rows.length === 0 && (
                  <EmptyState cols={เหมือนZORT ? 9 : 8} icon="🚚" title="ไม่พบรายการขนส่ง"
                    detail={q ? 'ลองพิมพ์คำสั้นลง หรือค้นด้วยเลขพัสดุเต็ม' : 'ยังไม่มีใบที่มีเลขพัสดุในเงื่อนไขนี้'} />
                )}
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]" style={เหมือนZORT ? { height: 39 } : undefined}>
                    <td className={TD}>
                      {/* ZORT โชว์เลขพัสดุสองบรรทัด (ลิงก์ + เลขเดิมซ้ำตัวเล็ก) และมีโลโก้ขนส่งข้างหน้า
                          ⇒ บรรทัดล่างของเราใส่ **ชื่อขนส่ง** แทนการซ้ำเลขเดิม
                             เพราะเรายังไม่มีโลโก้ ถ้าซ้ำเลขด้วยจะไม่เหลือที่บอกว่าส่งกับเจ้าไหนเลย */}
                      {/* กดแล้วไปใบขายของพัสดุนั้น — ปลายทางมีจริง */}
                      {/* ⚠️ เดิมเขียน `r.trackingNo || r.number` ⇒ ใบที่ยังไม่มีเลขพัสดุ
                          จะโชว์เลขที่ใบขาย**ซ้ำกับคอลัมน์ "หมายเลขออเดอร์" ในแถวเดียวกัน**
                          อ่านแล้วนึกว่าเลขนั้นคือเลขพัสดุ ⇒ ยังไม่มีก็ต้องบอกว่ายังไม่มี */}
                      {เหมือนZORT ? (
                        /* 📐 โหมดเหมือน ZORT (สเปก 30 พ.ย. 2569): โลโก้ขนส่งวงกลมเล็กซ้าย · เลขพัสดุสีลิงก์ · เลขพัสดุซ้ำตัวเล็กสีเทาใต้
                           ชื่อขนส่งย้ายเข้า title ของแถวนี้ (ยังอ่านได้ และอยู่ในไฟล์ Export) · ยังไม่มีเลข ⇒ เขียนว่ายังไม่มี ไม่ซ้ำเลขใบขาย */
                        <span className="flex items-start gap-1.5" title={r.carrier || 'ไม่ระบุขนส่ง'}>
                          <span className="mt-0.5 shrink-0"><CarrierMark name={r.carrier} /></span>
                          <span className="min-w-0">
                            <Link href={`/core/sales/detail?id=${encodeURIComponent(r.id)}`}
                              className={r.trackingNo ? ROW_LINK : 'text-gray-400 hover:underline'}>
                              {r.trackingNo || 'ยังไม่มีเลขพัสดุ'}
                            </Link>
                            {r.trackingNo && <span className="block text-[12px] leading-[17px] text-gray-400">{r.trackingNo}</span>}{/* ZORT fs-xs: แถวสูง 53 (DOM 1 ธ.ค.) */}
                          </span>
                        </span>
                      ) : (
                      <>
                      <Link href={`/core/sales/detail?id=${encodeURIComponent(r.id)}`}
                        className={r.trackingNo ? ROW_LINK : 'text-gray-400 hover:underline'}>
                        {r.trackingNo || 'ยังไม่มีเลขพัสดุ'}
                      </Link>
                      <span className="flex items-center gap-1 text-[11.5px] text-gray-400 mt-0.5">
                        <CarrierMark name={r.carrier} />
                        {r.carrier || 'ไม่ระบุขนส่ง'}
                      </span>
                      </>
                      )}
                    </td>
                    {/* 📐 โหมดเหมือน ZORT: ใบล่าสุดเขียน "วันนี้ / เมื่อวานนี้" (ภาพ /Logistics/list 20 ต.ค. 2569) · วันที่เต็มอยู่ใน title */}
                    <td className={`${TD} whitespace-nowrap`} title={เหมือนZORT && r.date ? thaiDate(r.date) : undefined}>
                      {r.date ? (เหมือนZORT ? relDay(String(r.date).slice(0, 10)) : thaiDate(r.date)) : <span className="text-gray-300">—</span>}
                    </td>
                    <td className={`${TD} max-w-[200px] truncate`}>{r.receiver || <span className="text-gray-300">—</span>}</td>
                    {/* ไม่รู้จำนวนรายการในใบ ⇒ ขีด (0 แปลว่าใบนี้ไม่มีสินค้าเลย ซึ่งคนละเรื่อง) */}
                    <td className={เหมือนZORT ? `${TD} text-center font-['Lato','Boon',sans-serif]` : TDR}>{typeof r.lines === 'number' ? fmtNum(r.lines) : <span className="text-gray-300">—</span>}</td>
                    <td className={เหมือนZORT ? `${TD} text-center [&>span]:align-top` : TD}>
                      {/* ⚠️ COD = เก็บเงินปลายทาง (ยังไม่ได้เงิน) ไม่ใช่ "จ่ายแล้ว" — ห้ามใช้สีเขียว */}
                      {r.isCod
                        ? <span className={COD_BADGE}>COD</span>
                        : <span className="text-gray-400 text-[12.5px]">โอน/ชำระก่อน</span>}
                    </td>
                    <td className={เหมือนZORT ? `${TD} text-center [&>span]:align-top` : TD}>{/* 31 ธ.ค. c16 (แถว 23 ภาพ s2200/z23): ป้าย inline-block สูง 22 ชิดฐานบรรทัด ดันกล่องบรรทัดเป็น 25 ⇒ แถว 41 (ZORT 39) · ชิดบนแทน */}<Pill tone={toneOfStatus(r.status ?? '')}>{statusTh(r.status)}</Pill></td>
                    {/* กดเลขที่ใบ → จอรายละเอียด (ลอกจาก ZORT ที่กดแถวแล้วไป /Logistics/Details) */}
                    <td className={`${TD} whitespace-nowrap ${เหมือนZORT ? "text-center font-['Lato','Boon',sans-serif]" : ''}`}>{/* ZORT: กลาง Lato (DOM 1 ธ.ค.) · ของเราคงเป็นลิงก์ไปจอรายละเอียด (ต่างโดยตั้งใจ) */}
                      <Link href={`/core/logistics/${encodeURIComponent(r.number)}`}
                        className={ROW_LINK}>{r.number}</Link>
                    </td>
                    {เหมือนZORT && <td aria-hidden className={TD} />}{/* ZORT มีคอลัมน์ว่าง 23px ก่อน ⋮ */}
                    <td className={`${TD} ${เหมือนZORT ? 'text-left' : 'text-right'}`}>
                      <RowMenu
                        items={[
                          /* 📐 สามข้อแรกตามเมนูแถวของ ZORT /Logistics/list (อ่าน `.dropdown-menu` 16 ต.ค. 2569 · ไม่ได้กด):
                             ดูรายละเอียด · ส่ง SMS ให้ลูกค้า · พิมพ์ฉลากจัดส่ง — ของเราเพิ่มเองต่อท้าย */
                          { label: 'ดูรายละเอียด', onClick: () => router.push(`/core/logistics/${encodeURIComponent(r.number)}`) },
                          { label: 'ส่ง SMS ให้ลูกค้า', disabled: 'ยังทำไม่ได้ — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ)' },
                          { label: 'พิมพ์ฉลากจัดส่ง', disabled: 'ยังทำไม่ได้ — ต้องใช้ที่อยู่เต็มของผู้รับ ซึ่งเราไม่ได้เก็บ (รอตัดสินเรื่องข้อมูลส่วนบุคคล)' },
                          // ⚠️ ไม่มีเลขพัสดุแล้วยังให้กดคัดลอกได้ = คัดลอกค่าว่างแบบเงียบ ๆ
                          //    คนกดจะไปวางแล้วได้ช่องว่าง โดยไม่มีอะไรบอกว่าเกิดอะไรขึ้น
                          {
                            label: 'คัดลอกเลขพัสดุ',
                            // `disabled` เป็น **ข้อความเหตุผล** ไม่ใช่ boolean — และต้องบอกว่าไปทำที่ไหนต่อ
                            disabled: r.trackingNo
                              ? undefined
                              : 'ใบนี้ยังไม่มีเลขพัสดุ — เลขจะขึ้นเองเมื่อขนส่งรับของแล้ว ดูสถานะได้ที่ใบขาย',
                            onClick: () => { navigator.clipboard?.writeText(r.trackingNo ?? '').catch(() => {}) },
                          },
                          {
                            label: 'เปิดใบขายนี้',
                            onClick: () => router.push(`/core/sales/detail?id=${encodeURIComponent(r.id)}`),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
                </>)}
              </tbody>
            </table>

            {!ซ่อนชุดเรา && <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 border-t border-gray-200 bg-white text-[12.5px] text-gray-600">
              <span>
                แสดง {fmtNum(offset + rows.length)} จาก{' '}
                {รู้จำนวน ? <>{fmtNum(tabTotal)} รายการ</> : <span className="text-amber-700">ยังไม่รู้ว่าทั้งชุดมีกี่รายการ (ท่อไม่ได้บอกจำนวนมา)</span>}
                {only && <span className="text-gray-400"> (เฉพาะแท็บที่เลือก)</span>}
              </span>
              {/* เลขหน้าแบบ ZORT (ชิ้นเดียวกับจอรายการอื่น) — ZORT ไล่หน้าด้วยเลขหน้าเสมอ
                  🔴 **ไม่รู้จำนวนทั้งชุด ⇒ ส่ง total = null** ⇒ PageNav จะไม่คิดเลขหน้าสุดท้ายเอง
                     และเขียนบนจอว่า "ยังไม่รู้ว่าทั้งชุดมีกี่หน้า" แทนการเดา (กฎสามสถานะ)
                  ⚠️ ใช้ยอด **ของแท็บที่เลือก** ไม่ใช่ยอดรวมทุกแท็บ ไม่งั้นปุ่มถัดไปกดได้ทั้งที่ไม่มีของ */}
              <PageNav offset={offset} perPage={PAGE} rowsOnPage={rows.length}
                /* ⚠️ เปลี่ยนจำนวนต่อหน้า ⇒ กลับไปหน้าแรกเสมอ และ **ส่งค่าใหม่เข้าไปในคำสั่งโหลด**
                   (ไม่ใช่หวังให้ setPAGE มีผลทัน — เคสนี้ด่านจับได้ที่จอเอกสารบัญชีมาแล้ววันนี้) */
                onPerPage={(n) => { setPAGE(n); void load(0, only, undefined, n) }}
                total={รู้จำนวน ? tabTotal : null}
                disabled={loading} onGo={(off) => load(off)} />
            </div>}
          </TableWrap>

          {/* 30 ธ.ค. c7: ภาพ ZORT dep0720/z23 แถบเลขหน้าอยู่นอกการ์ด เลขหน้าชิดซ้าย ขวา 'จำนวน N รายการ | จำนวนต่อหน้า [20]' ป้ายชิดขวาสุด ⇒ PageNav ผังZORT (justify-between แบบ /Buy/list) ไม่ใช้ โครงZORT ที่ป้ายติดปุ่ม
              count = null ⇒ ส่ง null ให้ PageNav เขียนว่าไม่รู้จำนวน ไม่เดา */}
          {มีแถวพัสดุ && (
            <div className="mt-[22px]">{/* 31 ธ.ค. c13: ภาพ dep0720/z23 กรอบเลขหน้า y1351 (เดิมเรา 1349) */}
              <PageNav ผังZORT offset={(พัสดุ!.page - 1) * พัสดุ!.per} perPage={พัสดุ!.per} rowsOnPage={พัสดุ!.rows.length}
                total={พัสดุ!.count}
                disabled={พัสดุโหลด} onGo={(off) => { void loadพัสดุ(Math.floor(off / พัสดุ!.per) + 1, พัสดุ!.per, พัสดุ!.tracking) }}
                onPerPage={(n) => { void loadพัสดุ(1, n, พัสดุ!.tracking) }} />
            </div>
          )}

          {/* 📤 ผัง ZORT: "Export to Excel ▾" อยู่ใต้ตาราง ชิดซ้าย (อ่านจอ ZORT รายการนี้) */}
          {/* 31 ธ.ค. c13: ภาพ dep0720/z23 ปุ่ม Export ห่างกรอบเลขหน้า 25px (เดิมเรา 13px) ⇒ โหมด ZORT เว้น 24px */}
          <div className={`${เหมือนZORT ? 'mt-[24px]' : 'mt-3'} flex items-center gap-2`}>
            {/* 📤 ท่านประธานอนุมัติ 18 ก.ย. 2569 ให้ส่งออกได้ทุกจอ **รวมจอนี้ที่มีชื่อผู้รับ**
                ⇒ ไฟล์ต้องเขียนกำกับว่าเป็นข้อมูลลูกค้า และต้องไม่มีที่อยู่/เบอร์ (จอนี้ไม่มีอยู่แล้ว)
                🔴 ขอบเขตต้องเป็นชุดเดียวกับที่จอกรองอยู่เป๊ะ — แท็บ `only` เป็นตัวกรองฝั่งท่อ
                   ลืมส่งไปในไฟล์ = ไฟล์กลายเป็นทั้งกองทั้งที่จอโชว์แค่ "ยังไม่มีเลขพัสดุ" */}
            {/* 31 ธ.ค. c13 ตรวจใช้งานแถว 23: มุมมองแบบ ZORT ตาราง = พัสดุจาก ZORT แต่ปุ่มเดิมส่งออกชุดใบขายของเรา (คนละชุดกับที่เห็น)
                ⇒ มุมมองนี้ส่งออกรายการพัสดุชุดเดียวกับตาราง (ท่อ ?zortshipments ทีละหน้า · ช่วงวันที่/เลขพัสดุเดียวกับจอ) · ช่องที่ท่อไม่มีเว้นว่าง */}
            {ซ่อนชุดเรา ? (
            <ExportButton
              label="📗 Export to Excel"
              disabled={พัสดุโหลด || !มีแถวพัสดุ}
              spec={{
                filename: 'บริการขนส่ง-พัสดุZORT',
                scope: ['รายการพัสดุจาก ZORT',
                  พัสดุ?.tracking ? `เลขพัสดุ ${พัสดุ.tracking}` : '',
                  พัสดุ?.from || พัสดุ?.to ? `${พัสดุ?.from || 'เริ่มแรก'} ถึง ${พัสดุ?.to || 'ล่าสุด'}` : ''].filter(Boolean).join(' · '),
                title: 'บริการขนส่ง (รายการพัสดุจาก ZORT)',
                note: 'ไฟล์นี้มีชื่อผู้รับซึ่งเป็นข้อมูลลูกค้า — ห้ามส่งต่อออกนอกร้าน · อ่านจาก ZORT ตรง ไม่เก็บไว้ที่เรา',
                filters: [
                  ['เลขพัสดุ', พัสดุ?.tracking || '(ไม่ได้ค้น)'],
                  ['ตั้งแต่วันที่ (วันสร้างพัสดุ)', พัสดุ?.from || '(ไม่จำกัด)'],
                  ['ถึงวันที่ (วันสร้างพัสดุ)', พัสดุ?.to || '(ไม่จำกัด)'],
                ],
                limit: พัสดุต่อคำขอสูงสุด,
                fetchPage: async (off, limit) => {
                  const qs = new URLSearchParams({ zortshipments: '1', page: String(Math.floor(off / limit) + 1), limit: String(limit) })
                  if (พัสดุ?.tracking) qs.set('tracking', พัสดุ.tracking)
                  if (พัสดุ?.from) qs.set('from', พัสดุ.from)
                  if (พัสดุ?.to) qs.set('to', พัสดุ.to)
                  const res = await fetch(`/api/web/core?${qs}`)
                  const j = await res.json().catch(() => null)
                  if (!res.ok || !j || j.ok !== true || !Array.isArray(j.rows)) throw new Error(j?.error ?? `HTTP ${res.status}`)
                  return { rows: j.rows as ShipRow[], total: typeof j.count === 'number' ? j.count : null, done: j.rows.length < limit }
                },
                header: ['เลขพัสดุ', 'เลข shipment', 'วันที่', 'ชื่อผู้รับ', 'ขนส่ง', 'เก็บเงินปลายทาง', 'ยอดเก็บเงินปลายทาง', 'สถานะ', 'หมายเลขออเดอร์'],
                toRow: (s: ShipRow) => [
                  s.trackingNumber ?? null, s.shipmentNumber ?? null, s.createdatetimeString ?? null, s.recipientName ?? null, s.carrierName ?? null,
                  s.isCOD === true ? 'ใช่' : s.isCOD === false ? 'ไม่' : null,
                  typeof s.codAmount === 'number' ? s.codAmount : null,
                  s.status ? (สถานะพัสดุ[s.status] ?? s.status) : null,
                  (s.referenceFrom === 'zort' && s.reference) || null,
                ],
              }}
            />
            ) : (
            <ExportButton
              label="📗 Export to Excel"
              disabled={loading || !data || !!error}
              spec={{
                filename: 'บริการขนส่ง',
                scope: [tabs.find((t) => t.id === only)?.label ?? 'ทั้งหมด',
                  q.trim() ? `ค้นหา "${q.trim()}"` : '',
                  fFrom || fTo ? `${fFrom || 'เริ่มแรก'} ถึง ${fTo || 'ล่าสุด'}` : '',
                  fCarrier ? `ขนส่ง ${fCarrier}` : ''].filter(Boolean).join(' · '),
                title: 'บริการขนส่ง (จากกระจกออเดอร์)',
                note: 'ไฟล์นี้มีชื่อผู้รับซึ่งเป็นข้อมูลลูกค้า — ห้ามส่งต่อออกนอกร้าน'
                  + ' · จอนี้อ่านจากกระจกออเดอร์ ไม่ได้ยิง ZORT ⇒ ใบเก่าก่อน '
                  + (data?.coversFrom ?? '3 ก.ย. 2569') + ' ยังไม่มีเลขพัสดุเก็บไว้'
                  + (typeof data?.zortShows === 'number' ? ` (ZORT โชว์ ${data.zortShows} ใบ)` : ''),
                filters: [
                  ['แท็บ', tabs.find((t) => t.id === only)?.label ?? 'ทั้งหมด'],
                  ['คำค้นหา', q.trim() || '(ไม่ได้ค้น)'],
                  ['ตั้งแต่วันที่', fFrom || '(ไม่จำกัด)'],
                  ['ถึงวันที่', fTo || '(ไม่จำกัด)'],
                  ['ขนส่ง', fCarrier || '(ทุกเจ้า)'],
                ],
                fetchPage: async (off, limit) => {
                  const qs = new URLSearchParams({ list: 'logistics', limit: String(limit), offset: String(off) })
                  if (only) qs.set('only', only)
                  if (q.trim()) qs.set('q', q.trim())
                  if (fFrom) qs.set('from', fFrom)
                  if (fTo) qs.set('to', fTo)
                  if (fCarrier) qs.set('carrier', fCarrier)
                  const res = await fetch(`/api/web/core?${qs}`)
                  const j: Resp = await res.json()
                  if (!res.ok) throw new Error(`HTTP ${res.status}`)
                  /* 🔴 ยอดที่ต้องเทียบคือ **จำนวนของแท็บที่เลือก** ไม่ใช่ `total` ของทั้งกอง
                     ใช้ total เมื่อไหร่ ⇒ แท็บย่อยจะถูกตัดสินว่า "ไล่ไม่ครบ" ตลอดกาล
                     แล้วไฟล์จะไม่มีวันออกเลย (ด่านใหม่เข้มกว่าเดิม จึงต้องเลือกเลขให้ถูกตัว) */
                  const n = typeof j?.rowsMatched === 'number' ? j.rowsMatched
                    : typeof j?.shown === 'number' ? j.shown
                    : typeof j?.total === 'number' ? j.total : null
                  return { rows: j?.rows ?? [], total: n }
                },
                header: ['เลขพัสดุ', 'วันที่', 'ชื่อผู้รับ', 'ขนส่ง', 'จำนวนรายการขาย', 'เก็บเงินปลายทาง', 'สถานะ', 'หมายเลขออเดอร์'],
                toRow: (r: Row) => [
                  r.trackingNo ?? null, r.date ?? null, r.receiver ?? null, r.carrier ?? null,
                  /* ⚠️ `lines`/`isCod` ที่ท่อไม่ส่ง ⇒ เว้นว่าง ห้ามเป็น 0 หรือ "ไม่ใช่" */
                  typeof r.lines === 'number' ? r.lines : null,
                  r.isCod === undefined ? null : r.isCod ? 'ใช่' : 'ไม่',
                  r.status ? zortWord(SALE_STATUS, r.status).text : null,
                  r.number ?? null,
                ],
              }}
            />
            )}
          </div>

          <p className={`text-[12.5px] text-gray-500 mt-2 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
            {/* 🔴 ข้อความเดิมตรงนี้เขียนว่า "สะกดหลายแบบ จึงยังจับคู่โลโก้ไม่ได้"
                ซึ่งค้างข้ามวันที่ฝั่งท่อรวมชื่อให้แล้ว (4 ก.ย. 2569) — เขียนใหม่ตามสภาพจริง
                กฎ stale-state-comments แต่เป็นข้อความบนจอ ไม่ใช่คอมเมนต์ */}
            ZORT มีคอลัมน์ <b>บริการขนส่ง</b> เป็น<b>โลโก้</b>ขนส่ง — ของเราขึ้นเป็นชื่อ ·
            ชื่อดิบที่ ZORT ส่งมาสะกดได้หลายแบบ ตอนนี้<b>รวมกลุ่มให้แล้วด้วยการเทียบชื่อตรงตัว</b>
            (ไม่ใช่เดาจากคำที่มีอยู่ในชื่อ) กดที่ชื่อกลุ่มด้านบนเพื่อดูชื่อดิบทั้งหมดได้ ·
            <b> ยังไม่ใส่โลโก้เพราะยังไม่มีไฟล์โลโก้ของขนส่ง</b> — เป็นเรื่องของที่ยังไม่ได้ทำ
            ไม่ใช่ทำไม่ได้
          </p>

          {/* 🔎 ของที่ ZORT มีในจอนี้แต่เรายังไม่มี — กดอ่านแผงจริงของเขา 16 ก.ย. 2569
              เขียนไว้บนจอเพราะคนที่ชิน ZORT จะไล่หา แล้วถ้าไม่บอกจะคิดว่าเราลืม */}
          {!canAdv && <p className={`text-[12.5px] text-gray-500 mt-2 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
            <b>ค้นหาขั้นสูงของ ZORT ในจอนี้มี</b> รายการ · ชื่อผู้รับ · ช่วงวันที่ ·
            ติ๊กเลือก<b>ขนส่ง 9 เจ้า</b> · ติ๊กเลือก<b>สถานะการส่ง 5 ค่า</b>
            (สำเร็จ · รอชำระ · รอส่ง · กำลังส่ง · ถูกยกเลิก) —
            ของเรายัง<b>มีแต่ช่องค้นหาเดียว</b> เพราะท่อของจอนี้รับแค่คำค้นหา
            (<b>ยิงตรวจซ้ำ 16 ก.ย. 2569</b>: ส่ง <code>from</code> · <code>to</code> · <code>carrier</code> ·
            {' '}<code>status</code> · <code>shipStatus</code> ⇒ จำนวนคงที่ <b>35,724 ทุกครั้ง</b> ·
            {' '}ส่ง <code>q</code> ⇒ เปลี่ยนเป็น 32,566 ⇒ ท่อรู้จักแต่คำค้นหา ·
            {' '}และช่อง <code>applied</code> ที่ท่อตอบมีแค่ 4 คีย์ <code>only · limit · offset · q</code>
            {' '}⇒ <b>คีย์ที่ไม่อยู่ในนั้นคือคีย์ที่ท่อไม่รู้จัก</b>) ⇒ ถ้าใส่ช่องพวกนั้นตอนนี้
            จะเป็นช่องที่กรอกแล้วไม่มีผล ซึ่งแย่กว่าไม่มีช่อง · <b>ขอฝั่งท่อไว้แล้ว</b>
          </p>}
        </>
      )}
    </div>
  )
}
