'use client'
// รายการซื้อ — **ใบสั่งซื้อ (PO) จาก ZORT** อ่านจากกระจกในคลังเงา ไม่ได้ยิง ZORT สด
//
// **หน้าตาลอกจาก `zort-ui/27-zort-รายการซื้อ.jpg`**
// ผัง: ชื่อจอ → "จำนวน N รายการ, มูลค่าทั้งหมด X บาท | ตรวจสอบการรับสินค้าเข้า"
//      → ปุ่ม นำเข้าไฟล์ (Excel) · สร้าง · สร้างอย่างง่าย
//      → แถวค้นหา → แท็บ ทั้งหมด · รอโอน · รอชำระ · สำเร็จ
//      → ตาราง # · วันที่ · รายการ · ผู้ติดต่อ · มูลค่า · สถานะ · ชำระเงิน · ⋮
//
// ⚠️ **จอนี้คนละอย่างกับ "สั่งของกับโรงงาน" ที่ร้านใช้อยู่** (ย้ายไป /core/factory-orders)
//    ของเดิมอ่าน /api/sheets = ระบบสั่งของกับโรงงาน (สินค้า · มัดจำ · กำหนดส่ง)
//    ส่วนจอนี้คือใบสั่งซื้อของ ZORT ⇒ **คนละข้อมูล คนละความหมาย**
//    เคยคิดจะดัดจอเดิมให้หัวคอลัมน์ตรงภาพแล้วจบ ซึ่งง่ายกว่าและดูเหมือนเสร็จทันที
//    แต่จะได้จอที่ **หน้าตาผ่านแต่ข้อมูลผิดความหมาย** — "เหมือน ZORT 100%"
//    หมายถึงเหมือนทั้งหน้าตาและความหมายของข้อมูล ไม่ใช่เหมือนแค่หน้าตา
import ZortLookFold from '@/components/zort/ZortLookFold'
import { HEAD_BTN } from '@/components/zort/headBtn'
import { useCallback, useEffect, useRef, useState } from 'react'
import SortHead, { SortNotApplied, type สถานะเรียง } from '@/components/zort/SortHead'
import StoreScopeLine, { StoreScopeInline } from '@/components/zort/StoreScopeLine'
import StorePicker, { storeLabel, type StoreId } from '@/components/zort/StorePicker'
import StoreEcho from '@/components/zort/StoreEcho'
import { PURCHASE_STATUS, PAY_STATUS, zortWord } from '@/lib/zort-words'
import Link from 'next/link'
import { fmtMoney, fmtNum } from '@/lib/format'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { TH_NO, ROW_LINK, TD_NO,
  PageHead, SearchRow, Tabs, Pill, TableWrap, TH, THR, TD, TDR,
  LinkText, RowMenu, EmptyState, thaiDate, PaymentPill, summaryLine, PageNav, RowCheck, BulkBar, THC, TDC, คลังใต้ป้าย, TH_CHECK, TD_CHECK, กว้างช่องติ๊ก } from '@/components/zort'
import ImportButton from '@/components/zort/ImportButton'
import ExportButton from '@/components/zort/ExportButton'
import AdvancedSearch, { type AdvField } from '@/components/zort/AdvancedSearch'
import { ขอบเขตกรองในเครื่อง, หน้าในเครื่อง } from '@/lib/client-filter-scope'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface Row {
  number: string
  vendor: string
  po_date: string
  status: string
  amount: number
  payment_status?: string
  warehouse?: string
  /** โน้ตของใบซื้อ — ฝั่งท่อเพิ่ม 6 ก.ย. 2569 (มาจาก description ของ ZORT)
   *  ⚠️ ขึ้นเว็บพร้อมกันรอบ 21:00 — ก่อน deploy ฝั่งท่อ ช่องนี้จะ undefined ซึ่งจอกันไว้แล้ว */
  note?: string | null
}
interface Resp {
  /** 🏬 ร้านที่ท่อใช้จริง + ท่อเลือกให้เองหรือเปล่า — ยิงยืนยันครบ 4 เส้น 17 ก.ย. 2569
   *  (ไม่ส่ง store ⇒ z1 + storeDefaulted:true · ส่ง z2 ⇒ z2 + false · ค่ามั่ว ⇒ 400)
   *  ⚠️ **ไม่ได้อยู่ใน `applied`** แต่อยู่ชั้นบน ⇒ ต้องอ่านจากตรงนี้ */
  store?: string | null
  storeDefaulted?: boolean
  /** ขอบเขตร้านของข้อมูลชุดนี้ — **ข้อความมาจากท่อ จอไม่แต่งเอง** (ใบ t_mu2kxy6u)
   *  ไม่มีช่อง = ไม่แสดง · ห้ามพิมพ์ z1 ตายตัว (วันที่ท่อดึง z2 เข้ามา ข้อความจะเป็นเท็จเงียบ ๆ) */
  storeScope?: string

  skip?: string
  /** 🔴 **ขอบเขตช่วงวันของชุดนี้ — ท่อส่งมาตลอด แต่จอไม่เคยแสดง** (เจอ 18 ก.ย. 2569 · งาน S5)
   *  ค่าจริงวันนี้: "ทุกวันที่ (ไม่ได้กรองช่วงวัน)" ⇒ คนอ่านเลข 33 ใบ ควรรู้ว่าเป็นของทุกช่วงเวลา
   *  ไม่ใช่ของเดือนนี้ · ตระกูลเดียวกับ skipConflict ที่ท่อส่งมาแต่จอเงียบ */
  dateScope?: string
  total: number
  amount: number
  limit: number
  offset: number
  byStatus?: { status: string; c: number }[]
  /** เงื่อนไขที่ท่อ **ใช้จริง** — มีไว้ให้จอตรวจว่าที่ขอไปกับที่ได้มาตรงกันไหม
   *  🔴 กฎประจำโปรเจกต์: **ตอบ 200 ไม่ได้แปลว่าทำให้** ⇒ ถ้าท่อบอกมาแล้ว จอต้องเอามาเทียบ
   *  ⚠️ ท่อรุ่นก่อนไม่มีช่องนี้ (undefined) ⇒ ห้ามถือว่า "ไม่ตรง" ต้องข้ามการตรวจไปเฉย ๆ */
  applied?: { status?: string | null; q?: string | null; limit?: number | null; offset?: number | null; from?: string | null; to?: string | null
    /** ท่อรุ่นที่เรียงได้ (CTO 20 ต.ค. 2569 · 7 ช่อง date number vendor status amount payment warehouse) สะท้อนสามคีย์นี้
     *  🔑 มีคีย์ sortDefaulted = ท่อรองรับ · เชื่อว่าเรียงจริงเฉพาะ sortDefaulted === false */
    sort?: string | null; dir?: string | null; sortDefaulted?: boolean }
  rows: Row[]
}

/* 📐 โหมด ZORT: ค่าเริ่มต้นหน้าละ 20 แบบ ZORT (วัด /Buy/list 30 พ.ย.) · แต่ยังดึงครั้งละ ≥50 เพราะแท็บสถานะกรองในเครื่อง (ท่อเมิน status) ⇒ ตัวนับแท็บถูก แสดงแค่หน้าละ perPage */
const PAGE = เหมือนZORT ? 20 : 50
const ดึงอย่างน้อย = 50

// ชื่อสถานะในคลังเงาเป็นภาษาอังกฤษดิบจาก ZORT — **แปลบนจอเท่านั้น**
// ค่าที่ส่งกลับ API ต้องเป็นค่าดิบ ไม่งั้นกรองไม่ตรง (กติกาเดียวกับจอรายการขาย)
/* คำสถานะมาจาก `lib/zort-words.ts` ที่เดียว — เดิมไฟล์นี้มีแผนที่คำของตัวเอง
   ⇒ ค่าเดียวกันแปลไม่เหมือนกันข้ามจอ และค่าที่ไม่อยู่ในแผนที่หลุดเป็นอังกฤษออกจอ
   (ใบ t_mu23dljn · ทุกคำในไฟล์นั้นอ่านมาจากจอ ZORT จริง ไม่มีคำไหนแปลเอง) */
const statusTh = (s?: string) => {
  const w = zortWord(PURCHASE_STATUS, s)
  return w.text || 'ไม่ระบุสถานะ'
}
const statusTone = (s: string) =>
  s === 'Success' ? 'green' : s === 'Voided' ? 'red' : s ? 'orange' : 'gray'

/** เหตุที่ช่องในแผงค้นหาขั้นสูงของจอรายการซื้อปิดไว้ — ที่เดียว ใช้ทั้งช่องที่ปิดและรายการ ไม่มีให้กรอง */
const เหตุปิดใบซื้อ = {
  /* 🔬 ตามหลัก "ดูของที่แถวส่งมาแล้วก่อนขอใหม่": แถว list=purchases มี 8 ช่อง (วัด 15 ต.ค. 2569 · ยิงซ้ำ 20 ต.ค. 2569 เท่าเดิม)
     amount id number payment_status po_date status vendor warehouse ⇒ ช่องพวกนี้ไม่มีค่าในแถวเลย */
  ไม่มีช่อง: 'แถวที่ท่อส่งมาไม่มีช่องนี้ (วัด 15 ต.ค. 2569: มีแค่ เลขที่ · วันที่ · ผู้ติดต่อ · คลัง · มูลค่า · สถานะ · ชำระเงิน) — รอท่อ',
  สถานะ: 'ท่อยังไม่รับเป็นตัวกรอง — ยิงยืนยันซ้ำ 18 ก.ย. 2569 (ส่ง status= แล้ว total ค้าง 33) · แท็บด้านบนกรองสถานะให้แล้ว (กรองในเครื่อง)',
}

const zw = (n: number) => (เหมือนZORT ? { width: n } : undefined)
export default function CorePurchasesPage() {
  const [q, setQ] = useState('')
  /* 🏬 ร้านที่กำลังดู (ท่อ gucut-web 0932fac · 15 ก.ย. 2569) — ยิงจริง: z1 33 ใบ · z2 64 ใบ = ZORT ทั้งคู่ */
  const [store, setStore] = useState<StoreId>('')
  const [tab, setTab] = useState('all')
  const [หน้ากรอง, setหน้ากรอง] = useState(0)  // หน้าที่เปิดอยู่ ตอนกรองในเครื่อง (แท็บ/ค้นหาขั้นสูง)
  const [offset, setOffset] = useState(0)
  /* ☑️ เลือกหลายใบ — ZORT `/Buy/list` ติ๊กแล้วมีเมนู "คำสั่ง" 7 อย่าง (วัดจอจริง 16 ก.ย. 2569):
       ปักหมุดบนสุด · ถอนหมุด · เพิ่ม Tag · โอนสินค้าทั้งหมด · ชำระเต็มจำนวน · ซ่อน · ลบรายการ · ยกเลิกรายการ
     และ "พิมพ์เอกสาร" มีแบบเดียว: ใบแปะจดหมาย/กล่อง (ต้องใช้ที่อยู่ ⇒ ท่อยังไม่ส่งมา)
     ⚠️ ทุกคำสั่งของ ZORT **เขียนกลับไปที่ ZORT** ⇒ เราทำได้แค่คัดลอกเลขที่ใบ
        ⇒ ใส่เท่าที่ทำได้จริง + เขียนบอกที่เหลือ **ห้ามทำปุ่มหลอก** */
  const [picked, setPicked] = useState<string[]>([])
  const [copyMsg, setCopyMsg] = useState('')
  /* 🏬 ชื่อคลังใต้สถานะ — ZORT เขียน `โกดัง` ใต้ป้ายสถานะ (อ่าน /Buy/list 15 ต.ค. 2569 20:5x)
     ของเราเคยโชว์รหัสดิบ `NEW` ⇒ แปลงด้วยตัวเดียวกับจอขาย (lib/warehouse-names) · อ่านไม่ได้ ⇒ บอกว่าเป็นรหัส */
  const [ชื่อคลัง, setชื่อคลัง] = useState<{ names: Record<string, string>; อ่านไม่ได้: boolean } | null>(null)
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลัง(ชื่อคลังจากคำตอบ(j)))
  }, [])
  const ป้ายคลัง = (code: string) =>
    ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[code] ? ชื่อคลัง.names[code] : null
  const copyNumbers = async (list: string[]) => {
    try {
      await navigator.clipboard.writeText(list.join(','))
      setCopyMsg(`คัดลอกแล้ว ${list.length.toLocaleString('th-TH')} เลขที่ใบ`)
    } catch {
      setCopyMsg('คัดลอกไม่สำเร็จ — เบราว์เซอร์ไม่อนุญาตให้เขียนคลิปบอร์ด')
    }
    setTimeout(() => setCopyMsg(''), 6000)
  }
  const [perPage, setPerPage] = useState(PAGE)
  /* ช่วงวันที่ใบซื้อ — ท่อเทียบกับ `po_date` (ท่อเรียกว่า "วันที่ใบซื้อ" ใน dateScope) */
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [advOpen, setAdvOpen] = useState(false)
  /* 🖥️ ตัวกรองที่กรอง **ในเบราว์เซอร์** จากช่องที่แถวส่งมาแล้ว (15 ต.ค. 2569 · จอเหมือน ZORT /Buy/list)
     แถว list=purchases มี number · amount · vendor · warehouse อยู่แล้ว แต่แผงเดิมมีแค่ช่วงวัน
     ⇒ ไม่ต้องรอท่อ · ⚠️ ครอบทั้งชุดเฉพาะตอน `loadedAll` — ไม่ครบ ⇒ บรรทัดใต้แท็บบอกว่ากรองเฉพาะที่โหลดมา */
  const ว่างเปล่า = { เลข: '', ตั้งแต่: '', ถึง: '', ผู้ติดต่อ: '', คลัง: '', ชำระ: '' }
  const [ร่าง, setร่าง] = useState(ว่างเปล่า)
  const [กรอง, setกรอง] = useState(ว่างเปล่า)
  const [data, setData] = useState<Resp | null>(null)
  const ทั้งชุดRef = useRef<number | null>(null)  // จำนวนทั้งชุดล่าสุดที่ท่อบอก — ใช้ขอให้พอทั้งชุดตอนกรองในเครื่อง
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  /* ↕️ การเรียงตามหัวคอลัมน์แบบ ZORT — เก็บใน ref เพราะ load ถูกเรียกจากเลขหน้า/ตัวกรองด้วย (setState ไม่ทันในรอบเดียว) */
  const [เรียง, setเรียง] = useState<สถานะเรียง>(null)
  const เรียงRef = useRef<สถานะเรียง>(null)
  const load = useCallback(async (off = 0, tabId = tab, storeId = store, size = perPage, f = from, t = to) => {
    setLoading(true)
    setError('')
    try {
      /* กรองในเครื่องต้องมีข้อมูลครบชุด ⇒ ดึงให้พอทั้งชุดที่รู้ (สูงสุด 500) · ผู้ตรวจ GPT ชี้ 16:16 */
      const qs = new URLSearchParams({ list: 'purchases', limit: String(Math.min(500, Math.max(size, ดึงอย่างน้อย, typeof ทั้งชุดRef.current === 'number' ? ทั้งชุดRef.current : 0))), offset: String(off) })
      /* 🔴 **เลิกส่ง `status` ไปท่อ — ท่อเมินพารามิเตอร์นี้** (ยิงพิสูจน์ 16 ก.ย. 2569)
         ยิง `status=Voided` · `Success` · `Pending` ⇒ ได้ **33 แถวเท่ากันทุกครั้ง** และแถวมีสถานะปนกัน
         (`applied` ของท่อไม่มีช่อง status ด้วย) ⇒ เดิมกดแท็บ "สำเร็จ" แล้วยังเห็นใบยกเลิกปนอยู่
         และกดแท็บ "รอโอน (0)" ก็ยังเห็น 33 แถว ⇒ **ตัวนับกับตัวแถวคนละกติกา** (กฎแท็บใน CLAUDE.md)
         ⇒ กรองในเครื่องแทน (ใบซื้อทั้งร้าน 33 ใบ · หน้าละ 50 ⇒ โหลดครบในหน้าเดียว = กรองครบทั้งชุด)
            และถ้าวันไหนใบเกินหนึ่งหน้า จะมีข้อความบอกว่ากรองเฉพาะที่โหลดมา */
      /* ✅ **ท่อรับ `from`/`to` จริง** — ยิงยืนยัน 18 ก.ย. 2569: total 33 → 32 · `applied` สะท้อนกลับ
         · amount 6,243,403.20 → 6,001,653.20 ⇒ ต่างกัน 241,750 = ใบเก่ากว่า 1/1/2566 หนึ่งใบ
         ⚠️ **คนละเรื่องกับ `status` ที่ท่อยังเมิน** — อย่าเขียนรวมว่า "ท่อไม่รับตัวกรอง" */
      if (f) qs.set('from', f)
      if (t) qs.set('to', t)
      if (storeId) qs.set('store', storeId)
      /* 🔀 ท่อรับ status แล้ว (CEO 30 พ.ย. 18:00 · caca241f) ⇒ ส่งไปให้กรอง+นับ+แบ่งหน้าที่เซิร์ฟเวอร์
         ⚠️ เชื่อผลก็ต่อเมื่อ applied.status สะท้อนค่าที่ขอกลับมา — ท่อรุ่นเก่าเมิน (คืน undefined) ⇒ ถอยไปกรองในเครื่อง */
      if (tabId !== 'all') qs.set('status', tabId)
      if (q.trim()) qs.set('q', q.trim())
      if (เรียงRef.current) { qs.set('sort', เรียงRef.current.sort); qs.set('dir', เรียงRef.current.dir) }
      const res = await fetch(`/api/web/core?${qs}`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
      /* ครั้งแรกยังไม่รู้จำนวนทั้งชุด ⇒ ถ้าดึงมาน้อยกว่าทั้งชุด (และไม่เกิน 500) ดึงใหม่ครั้งเดียวให้ครบ — กรองในเครื่องจะได้ไม่ขาด (ผู้ตรวจ GPT ชี้ 16:47)
         ไม่วนซ้ำ: รอบสองขอ limit = total แล้ว เงื่อนไข limit < total จะเป็นเท็จ */
      const ขอไป = Number(qs.get('limit'))
      if (off === 0 && typeof d.total === 'number' && ขอไป < d.total && d.total <= 500 && (ทั้งชุดRef.current ?? 0) < d.total) {
        ทั้งชุดRef.current = d.total
        return load(off, tabId, storeId, size, f, t)
      }
      setData(d)
      if (typeof d.total === 'number') ทั้งชุดRef.current = d.total
      setOffset(off)
      setPicked([])
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [q, tab, store, perPage, from, to])

  useEffect(() => { load(0) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const allRows = data?.rows ?? []
  /* กรองตามแท็บในเครื่อง — ค่าดิบตรงกับที่ท่อส่งมา (Success · Voided · Waiting · WaitingPayment) */
  const กรองอยู่ = Object.values(กรอง).some((v) => v.trim() !== '')
  const ผ่านตัวกรอง = (r: Row) => {
    const ม = Number(r.amount)
    if (กรอง.เลข.trim() && !String(r.number ?? '').toLowerCase().includes(กรอง.เลข.trim().toLowerCase())) return false
    if (กรอง.ผู้ติดต่อ.trim() && !String(r.vendor ?? '').toLowerCase().includes(กรอง.ผู้ติดต่อ.trim().toLowerCase())) return false
    if (กรอง.คลัง && (r.warehouse ?? '') !== กรอง.คลัง) return false
    if (กรอง.ชำระ && (r.payment_status ?? '') !== กรอง.ชำระ) return false
    /* มูลค่าที่ไม่ใช่ตัวเลข (ท่อไม่ส่ง) ⇒ ตัดสินไม่ได้ ⇒ ไม่ผ่านเมื่อมีเงื่อนไขมูลค่า (ห้ามเดาเป็น 0) */
    if (กรอง.ตั้งแต่.trim() && !(Number.isFinite(ม) && ม >= Number(กรอง.ตั้งแต่))) return false
    if (กรอง.ถึง.trim() && !(Number.isFinite(ม) && ม <= Number(กรอง.ถึง))) return false
    return true
  }
  /** ท่อกรองสถานะให้จริงไหม — ตรวจจาก applied.status ที่ท่อสะท้อนกลับ (ห้ามเดาจากว่าส่งไปแล้ว) */
  const ท่อกรองสถานะ = tab === 'all' || data?.applied?.status === tab
  const rows = (ท่อกรองสถานะ ? allRows : allRows.filter((r) => (r.status ?? '') === tab)).filter(ผ่านตัวกรอง)
  const คลังที่มี = Array.from(new Set(allRows.map((r) => r.warehouse).filter((w): w is string => !!w))).sort()
  /** ค่าสถานะชำระเงินที่มีจริงในแถวที่โหลดมา (แถวมี payment_status · วัด 15 ต.ค. 2569) — ป้ายจากทะเบียนคำ ZORT ไม่พิมพ์ค่าดิบ */
  const ชำระที่มี = Array.from(new Set(allRows.map((r) => r.payment_status).filter((w): w is string => !!w))).sort()
  /** โหลดมาครบทั้งชุดหรือยัง — ใช้ตัดสินว่าการกรองในเครื่องครอบทั้งชุดไหม */
  /* 🔴 ตัดสินจากฟังก์ชันกลางทุกครั้ง — เดิม `offset + โหลดมา >= ทั้งหมด` ได้ "ครบ" ตอนอยู่หน้าสุดท้าย
     ทั้งที่ในเครื่องมีแค่แถวของหน้านั้น (เจอ 15 ต.ค. 2569 · เทส client-filter-scope ปลูกเคสนี้ไว้) */
  const ขอบเขตกรอง = ขอบเขตกรองในเครื่อง({ โหลดมา: allRows.length, ทั้งหมด: data?.total, offset })
  const loadedAll = ขอบเขตกรอง.ขอบเขต === 'ครบ'
  /* 🔴 ผู้ตรวจ GPT ชี้ 15:51: อยู่แท็บ/กรอง ⇒ กรองในเครื่อง แล้วแบ่งหน้าด้วย offset ของข้อมูลดิบ = แถวซ้ำ/ข้ามได้
     ⇒ กรองอยู่: ดึงจาก offset 0 ครั้งเดียว แล้วแบ่งหน้าในเครื่องบนชุดที่กรองแล้ว (หน้ากรอง) · ไม่กรอง: แบ่งหน้าที่ท่อเหมือนเดิม */
  const กรองในเครื่อง = !ท่อกรองสถานะ || กรองอยู่  // ท่อกรองสถานะแล้ว + ไม่มีตัวกรองขั้นสูง ⇒ แบ่งหน้าที่เซิร์ฟเวอร์
  /* แบ่งหน้าตอนกรองในเครื่องใช้ฟังก์ชันกลางที่มีเทส (lib/client-filter-scope.ts · CEO 17:57: แก้ที่ราก ไม่แก้ทีละจุด) */
  const ผลหน้ากรอง = หน้าในเครื่อง({ แถวที่กรอง: rows, หน้า: หน้ากรอง, ต่อหน้า: perPage, โหลดมา: allRows.length, ทั้งหมด: data?.total })
  const แสดง = กรองในเครื่อง ? ผลหน้ากรอง.แถว : rows.slice(0, perPage)  // แถวที่อยู่บนจอหน้านี้
  const shown = offset + แสดง.length
  const byStatus = Array.isArray(data?.byStatus) ? data!.byStatus! : []
  /** ท่อรุ่นนี้เรียงได้ไหม — ดูจาก "มีคีย์ sortDefaulted ในคำตอบ" ไม่ใช่ค่า (ไม่ส่ง sort ⇒ ท่อรุ่นใหม่ตอบ true แต่ยังรองรับ) */
  const รองรับเรียง = !!data?.applied && 'sortDefaulted' in data.applied
  /** ขอให้เรียงแล้วแต่ท่อตอบว่าใช้ค่าตั้งต้น ⇒ ลำดับบนจอไม่ใช่ที่กด — ต้องบอก ห้ามปล่อยให้คนเชื่อว่าเรียงแล้ว */
  const เรียงไม่ติด = !!เรียง && รองรับเรียง && data?.applied?.sortDefaulted !== false
  const เหตุเรียงไม่ได้ = 'จอ ZORT กดหัวคอลัมน์นี้เพื่อเรียงได้ — ของเรายังเรียงไม่ได้ เพราะท่อเส้นนี้ไม่รับ sort (ยิงทดสอบ 16 ก.ย. 2569: ส่งค่าอะไรไปก็ได้ลำดับเดิมทุกครั้ง) · ขอฝั่งท่อไว้แล้ว · ระหว่างนี้ใช้ตัวกรอง/ช่องค้นหาแทน'
  const เปลี่ยนเรียง = (n: { sort: string; dir: 'asc' | 'desc' }) => { เรียงRef.current = n; setเรียง(n); load(0) }
  /* 🔴 **ท่อไม่ส่ง byStatus ≠ ทุกสถานะเป็นศูนย์** (เจอด้วยท่อปลอมโหมด partialgood 16 ก.ย. 2569)
     เดิม `countOf()` คืน 0 เสมอเมื่อไม่มีข้อมูล ⇒ แท็บขึ้น "สำเร็จ (0)" ทั้งที่ความจริงคือ **ยังไม่รู้**
     ⇒ คนอ่านจะสรุปว่าไม่มีใบสำเร็จเลย ซึ่งเป็นการตัดสินใจผิดจากเลขที่เราไม่ได้รู้จริง
     ⚠️ ยังต้องโชว์ **ทุกแท็บ** ตามกฎ (แท็บคือสารบัญ) — แค่ไม่ใส่เลขในวงเล็บเมื่อไม่รู้
        (Tabs รับ count เป็น optional อยู่แล้ว ⇒ undefined = ไม่มีวงเล็บ) */
  /* ⚠️ **ตรวจเนื้อ ไม่ใช่ตรวจว่ามีก้อน** — ท่อปลอมส่ง `byStatus: [{}]` (อาเรย์ที่มีก้อนว่าง)
     ถ้าเช็คแค่ length > 0 จะนับว่า "รู้แล้ว" แล้วกลับไปโชว์ (0) เหมือนเดิม
     ⇒ ต้องมีอย่างน้อยหนึ่งแถวที่มีทั้ง `status` (ข้อความ) และ `c` (ตัวเลข) จริง ๆ */
  const รู้ตัวนับ = byStatus.some((x) => typeof x?.c === 'number' && typeof x?.status === 'string')
  const countOf = (s: string) => (รู้ตัวนับ ? (byStatus.find((x) => x.status === s)?.c ?? 0) : undefined)

  // ⚠️ **แท็บที่เป็น 0 ก็ต้องโชว์** — ZORT โชว์ "รอโอน (0) · รอชำระ (0)" ไว้เสมอ
  //    ถ้าโชว์เฉพาะแท็บที่มีของ วันที่มีใบรอชำระเข้ามาแท็บจะโผล่มาเองแบบไม่มีใครคาด
  //    และคนใช้จะไม่รู้ว่าเคยมีตัวกรองนี้อยู่ตลอด
  const แท็บตายตัว = ['Waiting', 'WaitingPayment', 'Success']
  /* 🔴 **สถานะที่ท่อรายงานว่ามีอยู่จริง แต่ไม่มีแท็บรองรับ** (เจอด้วยการกดจริง 18 ก.ย. 2569)
     ตอนนั้น: ทั้งหมด (33) · รอโอน (0) · รอชำระ (0) · สำเร็จ (32) ⇒ **0+0+32 ≠ 33**
     ใบที่หายคือ `Voided` 1 ใบ ซึ่ง `byStatus` ของท่อรายงานอยู่ตรง ๆ แต่รายชื่อแท็บ**พิมพ์มือ**
     ⇒ คนกดครบทุกแท็บก็ไม่มีวันเจอใบนั้น และไม่มีอะไรบอกว่ามันมีอยู่
     🔑 กติกาเดิมของเรา: **แท็บคือสารบัญของข้อมูลทั้งหมด** ⇒ สารบัญต้องมาจากข้อมูล ไม่ใช่จากความจำคนเขียน
        (คลาสเดียวกับรายชื่อจอในตัวกวาดที่ขาด 28 จอ วันเดียวกัน)
     ⚠️ ไม่ลบแท็บตายตัวทิ้ง — ZORT โชว์ "รอโอน (0) · รอชำระ (0)" ไว้เสมอ (เหตุผลอยู่ข้างบน)
     🔶 **ยังไม่ยืนยันว่าจอ ZORT `/Buy/list` มีแท็บ "ยกเลิก" ด้วยหรือเปล่า** — วันที่ทำ ZORT ตอบ 500
        ทั้งหมวด ⇒ เปิดดูไม่ได้ · บันทึกที่เรามีของจอนั้นจดไว้แค่ จำนวนต่อหน้า · หัวคอลัมน์ · คำสั่งติ๊กเลือก
        ⇒ ถือว่าแท็บนี้ **รอการยืนยัน** ไม่ใช่ "ลอกมาแล้ว" · ถ้า ZORT ไม่มี ต้องตัดสินใหม่ว่าจะคงไว้ไหม
        (กติกา: ของที่เราคิดขึ้นเอง ห้ามอยู่ในจอที่กำลังลอก ZORT — แต่ปล่อยใบยกเลิกให้หาไม่เจอก็ผิดกติกาแท็บ
         ⇒ เลือกทางที่ **ข้อมูลไม่ถูกซ่อน** ไว้ก่อน แล้วเขียนกำกับว่ายังไม่ยืนยัน) */
  const สถานะเกินรายชื่อ = byStatus
    .map((x) => x?.status)
    .filter((s): s is string => typeof s === 'string' && !!s && !แท็บตายตัว.includes(s))
  const tabs = [
    { id: 'all', label: 'ทั้งหมด', count: data?.total },
    { id: 'Waiting', label: 'รอโอน', count: countOf('Waiting') },
    { id: 'WaitingPayment', label: 'รอชำระ', count: countOf('WaitingPayment') },
    { id: 'Success', label: 'สำเร็จ', count: countOf('Success') },
    /* คำมาจาก `zort-words` — ไม่รู้จักให้โชว์คำดิบ + ⚠️ ห้ามเดาคำแปล */
    // ZORT ไม่มีแท็บยกเลิกในจอนี้ (ใบยกเลิกยังอยู่ใน ทั้งหมด พร้อมป้ายสถานะ)
    ...สถานะเกินรายชื่อ.filter((st) => !(เหมือนZORT && st === 'Voided')).map((st) => ({
      id: st,
      label: zortWord(PURCHASE_STATUS, st).known ? zortWord(PURCHASE_STATUS, st).text : `${st} ⚠️`,
      count: countOf(st),
    })),
  ]
  /* ⚠️ กติกา: **"ทั้งหมด" ที่รวมใบยกเลิกไว้ ต้องเขียนกำกับว่ารวมไว้เท่าไหร่**
     ไม่งั้นคนเห็นยอดสูงกว่าที่คาดแล้วไม่รู้ว่าทำไม · ซ่อนบรรทัดนี้ตอนอยู่แท็บยกเลิกเอง (จะซ้ำกับเลขหลัก) */
  const ยกเลิกในทั้งหมด = countOf('Voided')

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "lg:!pr-[39px]" : ""}`}>{/* 29 ธ.ค. ภาพ ZORT /Buy/list: การ์ด/ปุ่มจบขวา x1395 (ของเรา 1410) ⇒ เว้นขวา 39 แบบหน้า /Buy/Add */}
      <PageHead
        title="รายการซื้อ"
        summary={
          /* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" — กล่องแดงข้างล่างบอกว่าพังแล้ว
             แต่หัวจอยังบอกว่ากำลังโหลด ⇒ คนรอต่อไปเรื่อย ๆ โดยไม่รู้ว่าจบแล้ว
             (เจอด้วยการเปิดจอตอนดึงข้อมูลไม่ได้ 6 ก.ย. 2569 — อ่านโค้ดแล้วไม่เห็น
              เพราะสองข้อความอยู่คนละที่ในไฟล์ และแต่ละอันถูกของมันเอง) */
          error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง') :
          /* สถานะที่สามมาทาง `data.skip` ได้ด้วย ⇒ หัวจอต้องพูดเรื่องเดียวกับกล่องเหลือง
             (ไม่งั้นหัวจอเข้าสาขาปกติแล้วรายงานจำนวน/ความล้มเหลว คนละเรื่องกับกล่อง) */
          data?.skip ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' :
          data
            ? <>
              {/* ⚠️ ลอกคำต่อคำจากภาพ — ซูมอ่านทีละคำแล้ว ไม่ได้อ่านรวมแล้วพิมพ์ตาม
                  ZORT เขียน "ตรวจสอบการ**นับ**สินค้าเข้า" ไม่ใช่ "รับ"
                  นับ = ตรวจนับสต็อกจริง · รับ = รับของเข้าคลัง คนละงานกัน
                  ครั้งแรกอ่านเป็น "รับ" เพราะสมองเติมคำที่คุ้นให้เอง */}
              {summaryLine(data.total, data.amount)}
              {' | '}
              {/* ✅ แก้ 14 ก.ย. 2569 (t_mu0tx40g): เดิมชี้ /core/soon/stock-count — ตอนนี้ตรวจนับ/รับของทำได้ในหน้าใบสั่งซื้อรายใบ
                  (ต้องรู้ id ของใบใน ZORT ก่อน จึงไม่มีหน้ารวมแยก) ⇒ บอกทางตรง ๆ แทนการพาไปหน้า "ยังไม่ได้ทำ" */}
              {/* 🎯 โหมดเหมือน ZORT: ZORT เขียนแค่ "ตรวจสอบการนับสินค้าเข้า" ⇒ วิธีใช้ย้ายไปอยู่ใน title ของ ⓘ */}
              {เหมือนZORT
                ? <Link href="/core/receive" className="text-[#337ab7] hover:underline" title={'ตรวจนับ/รับของเข้า: ใส่เลขที่ใบที่จอรับสินค้า หรือกดเลขที่ใบแล้วใช้ช่อง "รับของ / ตรวจนับ"'}>ตรวจสอบการนับสินค้าเข้า</Link>
                : <span className="text-gray-600">ตรวจสอบการนับสินค้าเข้า: <b>กดเลขที่ใบ</b> แล้วใช้ช่อง &ldquo;รับของ / ตรวจนับ&rdquo;</span>}
            </>
            : 'กำลังโหลด…'
        }
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT ไม่มี (มีปุ่มวงกลมมุมขวาแถบแท็บ ซึ่งเรามีแล้ว) */}
            {/* ปุ่มตามภาพ ZORT — พาไปหน้าที่บอกว่ายังไม่ได้ทำ ไม่ทำปุ่มหลอก */}
            <ImportButton kind="po" />
            {/* 🔴 เคยชี้ไป /core/soon/buy-create ทั้งที่หน้าจริงมีตั้งแต่ 6 ก.ย. 2569 (แก้ 14 ก.ย.)
                ⇒ คนกดปุ่ม "สร้าง" แล้วอ่านว่า "ยังไม่ได้ทำ" มา 8 วัน
                🔴 **บรรทัดนี้เคยเขียนว่า "ปุ่มส่งจริงในหน้านั้นยังปิดอยู่โดยตั้งใจ
                   (เจ้าของร้านอนุมัติการเขียนจริงเฉพาะใบเสนอราคา)" — เป็นเท็จมา 5 วัน**
                   ท่านประธานสั่งเปิด `/core/purchases/new` ตั้งแต่ 14 ก.ย. 2569 (ใบ t_mu1bh3s7)
                   แต่ข้อความนี้ไม่ได้ผูกกับสวิตช์จริง จึงไม่มีอะไรฟ้องตอนสวิตช์เปลี่ยน
                   ⇒ ย้ายสถานะไปที่ `lib/real-send.ts` ที่เดียว (ใบ S4 · 19 ก.ย. 2569)
                   ⚠️ หน้านั้น **ส่งจริงเข้า ZORT ได้แล้ว** (เฉพาะใบปกติ · โหมด ?quick=1 ยังปิด) */}
            <Link href="/core/purchases/new"
              className={HEAD_BTN}
              style={{ background: '#4165ed' }}>
              สร้าง
            </Link>
            {/* ✅ แก้ 14 ก.ย. 2569 (t_mu0tx40g): เดิมชี้ /core/soon/buy-create-quick
                ZORT ไม่มีเส้นแยกสำหรับแบบง่าย ⇒ ใช้หน้าเดียวกับ "สร้าง" โหมด ?quick=1 (สถานะสำเร็จ + จ่ายเงินในใบเดียว) */}
            <Link href="/core/purchases/new?quick=1"
              className={HEAD_BTN}
              style={{ background: '#4165ed' }}>
              สร้างอย่างง่าย
            </Link>
          </>
        }
      />

      <SearchRow
        value={q}
        onChange={setQ}
        onSubmit={() => load(0)}
        placeholder="เลขที่ใบสั่งซื้อ หรือชื่อผู้ขาย"
        zortPlaceholder="พิมพ์คำค้นหา" /* คำในช่องของ ZORT (REA 20 ต.ค. 2569) */
        /* ผัง ZORT ข้างช่องค้นมีแค่ "ค้นหาขั้นสูง" (ลิงก์ "ค้นหา ·" เอาออก 16 ต.ค. 2569 — กด Enter ในช่องค้นแทน) */
        advanced={<LinkText onClick={() => setAdvOpen((v) => !v)}>ค้นหาขั้นสูง</LinkText>}
      />

      {/* 🔎 ช่วงวันที่ใบซื้อ — ท่อรับจริง (ยิงยืนยัน 18 ก.ย. 2569) */}
      <AdvancedSearch
        open={advOpen}
        /* 📐 ลำดับช่องตาม DOM แผง searchAdvance ของ ZORT /Buy/list (อ่านของที่ซ่อนอยู่ 20 ต.ค. 2569)
           ช่องที่ท่อยังไม่ส่งค่ามา วาดไว้ตำแหน่งเดียวกับ ZORT แต่ปิด — เหตุมาจาก เหตุปิดใบซื้อ ที่เดียวกับรายการข้างล่าง */
        fields={[
          { label: 'หมายเลขรายการ', kind: 'text', value: ร่าง.เลข, onChange: (v) => setร่าง({ ...ร่าง, เลข: v }), placeholder: 'หมายเลขรายการ', width: 150 },
          { label: 'มูลค่าเริ่มต้น', kind: 'number', value: ร่าง.ตั้งแต่, onChange: (v) => setร่าง({ ...ร่าง, ตั้งแต่: v }), placeholder: '0', width: 120 },
          { label: 'จนถึงมูลค่า', kind: 'number', value: ร่าง.ถึง, onChange: (v) => setร่าง({ ...ร่าง, ถึง: v }), placeholder: '999,999', width: 120 },
          { label: 'อ้างอิง', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'ผู้ใช้งาน', kind: 'select', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'Tag', kind: 'text', value: '', onChange: () => {}, width: 120, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'คลัง / สาขา', kind: 'select', value: ร่าง.คลัง, onChange: (v) => setร่าง({ ...ร่าง, คลัง: v }),
            options: [{ value: '', label: 'คลัง / สาขา - ทั้งหมด' }, ...คลังที่มี.map((w) => ({ value: w, label: ป้ายคลัง(w) ?? `รหัสคลัง ${w}` }))], width: 170 },
          { label: 'สินค้า', kind: 'text', value: '', onChange: () => {}, width: 160, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'Serial no', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'แสดงรายการที่ถูกซ่อน', kind: 'check', value: false, onChange: () => {}, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'ชื่อผู้ติดต่อ', kind: 'text', value: ร่าง.ผู้ติดต่อ, onChange: (v) => setร่าง({ ...ร่าง, ผู้ติดต่อ: v }), placeholder: 'ชื่อผู้ติดต่อ', width: 160 },
          { label: 'เบอร์โทรศัพท์', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'อีเมลผู้ติดต่อ', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'การโอนสินค้า', kind: 'select', value: '', onChange: () => {}, width: 140, ปิดไว้: เหตุปิดใบซื้อ.สถานะ },
          { label: 'สถานะการชำระเงิน', kind: 'select', value: ร่าง.ชำระ, onChange: (v) => setร่าง({ ...ร่าง, ชำระ: v }), width: 150,
            options: [{ value: '', label: 'ทั้งหมด' }, ...ชำระที่มี.map((v) => ({ value: v, label: zortWord(PAY_STATUS, v).text }))] },
          { label: 'ตั้งแต่วันที่', kind: 'date', value: from, onChange: (v) => setFrom(v) },
          { label: 'ถึงวันที่', kind: 'date', value: to, onChange: (v) => setTo(v) },
          { label: 'วันที่ชำระเงิน', kind: 'date', value: '', onChange: () => {}, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
          { label: 'วันที่โอนสินค้า', kind: 'date', value: '', onChange: () => {}, ปิดไว้: เหตุปิดใบซื้อ.ไม่มีช่อง },
        ] as AdvField[]}
        onApply={() => { setกรอง(ร่าง); setหน้ากรอง(0); load(0, tab, store, perPage, from, to) }}
        onClear={() => { setร่าง(ว่างเปล่า); setกรอง(ว่างเปล่า); setหน้ากรอง(0); setFrom(''); setTo(''); load(0, tab, store, perPage, '', '') }}
        canClear={!!(from || to) || กรองอยู่ || Object.values(ร่าง).some((v) => v.trim() !== '')}
        serverFiltered="ช่วงวันที่ใบซื้อ · ร้าน · คำค้น"
        clientFiltered={`หมายเลข · มูลค่า · ผู้ติดต่อ · คลัง · สถานะการชำระเงิน: ${ขอบเขตกรอง.บรรทัด}`}
        notAvailable={[
          ...(['อ้างอิง', 'ผู้ใช้งาน (คนสร้างใบ)', 'Tag', 'สินค้า', 'Serial no', 'แสดงรายการที่ถูกซ่อน',
            'เบอร์โทรศัพท์', 'อีเมลผู้ติดต่อ', 'วันที่ชำระเงิน', 'วันที่โอนสินค้า'].map((what) => ({ what, why: เหตุปิดใบซื้อ.ไม่มีช่อง }))),
          { what: 'การโอนสินค้า (สำเร็จ · ยกเลิก · รอโอน)', why: เหตุปิดใบซื้อ.สถานะ },
        ]}
      />

      {/* 🔴 **กับดักปี พ.ศ. — ดักไว้เพราะมีคนเหยียบจริงวันนี้**
          ท่อรับค่าไปตรง ๆ แล้วคืน 0 ใบเงียบ ๆ ถ้าใส่ปี พ.ศ. (`from=2566-01-01`)
          ⇒ คนอ่านจะเชื่อว่า "ช่วงนั้นไม่มีใบซื้อ" ทั้งที่เป็นเรื่องรูปแบบวันที่
          ⚠️ อ่านจาก `applied` ที่ท่อสะท้อนกลับ ไม่ใช่จากค่าที่จอส่งไป (ท่ออาจแปลงค่าเอง) */}
      {(() => {
        const ปี = (x?: string | null) => Number(String(x ?? '').slice(0, 4))
        const พศ = [data?.applied?.from, data?.applied?.to].filter((x) => ปี(x) > 2400)
        if (!พศ.length) return null
        return (
          <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
            ⚠️ <b>วันที่ที่ส่งไปเป็นปี พ.ศ.</b> ({พศ.join(' · ')}) — ท่อคิดเป็นปี ค.ศ. ⇒ มักได้ <b>0 ใบ</b>
            {' '}ทั้งที่ช่วงนั้นมีใบอยู่ · ใส่เป็นปี ค.ศ. (เช่น 2023) แทน
          </p>
        )
      })()}

      {error && <ErrorBox title="ดึงรายการซื้อไม่ได้">{error}</ErrorBox>}
      {loading && !data && <LoadingState />}
      {/* ⚠️ สถานะที่สาม (ท่อตอบ 200 + ช่อง `skip`) ต้องเป็น **เหลือง** และคุมสไตล์จาก ErrorBox ที่เดียว
          เดิมเป็นกล่องขาว/เทา ⇒ อ่านเหมือนข้อความประกอบ ไม่ใช่สถานะของจอ (แก้ยกชุด 16 ก.ย. 2569) */}
      {data?.skip && <ErrorBox>{SKIP + data.skip}</ErrorBox>}

      {data && !data.skip && (
        <>
          {/* ผัง ZORT (ภาพ 27): ปุ่มรีเฟรชวงกลมมุมขวาแถบแท็บ — ชั้นแถบแท็บ จุดบอดประจำ (จอที่ 4 แล้ว) */}
          {/* 📐 โหมดเหมือน ZORT (ภาพ /Quotation/list · /Sell/list 19 ต.ค. 2569): แถบแท็บอยู่บนการ์ดขาวเดียวกับตาราง ไม่มีช่องซ้าย (วัด DOM: ระยะเยื้องมาจากช่องในของปุ่มแท็บเอง) (ใบเสนอราคา 29.0 → 15.2) */}
          <div className={เหมือนZORT ? 'flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 bg-white pr-4' : 'flex items-end justify-between gap-3'}>
            {/* 🔴 แท็บห้ามถูกบีบจนตกขอบ (เห็นจริงบน preview 19 ต.ค.: แท็บ "ยกเลิก (1)" หายไปหลังแถบเลื่อน) ⇒ shrink-0 · ให้ตัวเลือกร้านเป็นฝ่ายตัดบรรทัด
                · จอเล็กกว่า lg: แถบแท็บเลื่อนแนวนอนในกล่องตัวเอง (ไม่ดันทั้งหน้า — ใบซื้อเคยกว้าง 516 บนจอ 375 · 810 บนจอ 768 ที่มีแถบซ้าย · 21 ต.ค. 2569) */}
            <div className={เหมือนZORT ? 'min-w-0 max-w-full overflow-x-auto lg:shrink-0 lg:max-w-none lg:overflow-visible lg:[&_[role=tab]]:!pt-[12px] lg:[&_[role=tab]]:!pb-[8px]' : 'contents'}>{/* 1 ม.ค. c9 (แถว 27 ภาพ s0745/z27 ↔ เว็บจริง 12:03): ZORT เส้นใต้แท็บ y268-270 หัวตารางเริ่ม y271 · ตัวหนังสือแท็บ y240 — ของเราปุ่มแท็บสูง 49 หัวตารางเริ่ม y273 ตัวหนังสือ y239 ⇒ ปุ่มแท็บหน้านี้ 12/8 (สูง 47) ตารางทั้งก้อนขึ้น 2px */}
            <Tabs แถบขาว /* ระยะแท็บ 36 + เส้นใต้ 3px เท่า ZORT /Buy/list (ภาพ 29 พ.ย.) */
              tabs={tabs}
              active={tab}
              onChange={(id) => { setTab(id); setหน้ากรอง(0); load(0, id) }}
            />
            </div>
            {เหมือนZORT && store === 'z2' && (
              <div className="ml-auto min-w-0">
                {/* ขอบเขตร้านเข้า ⓘ เพื่อให้พอดีแถว · หมายเหตุใบยกเลิกยังขึ้นบนจอ (กฎแท็บ: ยอดทั้งหมดรวมใบยกเลิกต้องบอก) */}
                <StorePicker value={store} disabled={loading}
                  onChange={(v) => { setStore(v); load(0, tab, v) }}
                  ต่อท้าย={<>{data?.storeScope && <span className="text-[11.5px] text-gray-400 cursor-help" title={`🏬 ${data.storeScope}`}>ⓘ</span>}{tab === 'all' && typeof ยกเลิกในทั้งหมด === 'number' && ยกเลิกในทั้งหมด > 0 && <span className="text-[11.5px] text-amber-800"> · ⚠️ รวมยกเลิก {fmtNum(ยกเลิกในทั้งหมด)}</span>}</>} />
              </div>
            )}
            <button onClick={() => load(0, tab)} disabled={loading} aria-label="โหลดใหม่" title="โหลดใหม่"
              className={`${เหมือนZORT ? '' : 'mb-2 '}shrink-0 w-7 h-7 grid place-items-center rounded border border-gray-300
                bg-white text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed`}>
              {loading ? '⏳' : '⟳'}
            </button>
          </div>

          {/* ✅ **ด่านเทียบ "ที่ขอไป" กับ "ที่ท่อใช้จริง"** — ท่อส่ง `applied` มาให้แล้ว
              🔴 เหตุ: ถ้าวันหนึ่งท่อเมินคำค้นหรือหั่น `limit` ลงเงียบ ๆ จอจะโชว์ของชุดอื่น
                 โดยไม่มีอะไรฟ้อง (คลาสเดียวกับที่เจอกับ `status` ของเส้นนี้เอง)
              ⚠️ ท่อรุ่นก่อนไม่ส่ง `applied` ⇒ ข้ามการตรวจ ไม่ใช่ฟ้องว่าไม่ตรง */}
          {data?.applied && (
            (q.trim() ? (data.applied.q ?? '') !== q.trim() : !!(data.applied.q ?? '')) ||
            (typeof data.applied.limit === 'number' && data.applied.limit < Math.max(perPage, ดึงอย่างน้อย)) ||
            (typeof data.applied.offset === 'number' && data.applied.offset !== offset)
          ) && (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-2">
              ⚠️ <b>ท่อใช้เงื่อนไขไม่ตรงกับที่จอส่งไป</b> — จอขอ: คำค้น “{q.trim() || '(ไม่ได้ค้น)'}” ·
              ครั้งละ {fmtNum(perPage)} · เริ่มที่แถว {fmtNum(offset)}
              {' '}· ท่อใช้จริง: คำค้น “{data.applied.q || '(ไม่ได้ค้น)'}” ·
              ครั้งละ {typeof data.applied.limit === 'number' ? fmtNum(data.applied.limit) : 'ไม่บอก'} ·
              เริ่มที่แถว {typeof data.applied.offset === 'number' ? fmtNum(data.applied.offset) : 'ไม่บอก'}
              <span className="block mt-0.5 text-gray-600">⇒ ตัวเลขและแถวที่เห็นเป็นของเงื่อนไขที่ท่อใช้ ไม่ใช่ของที่เพิ่งกด</span>
            </p>
          )}

          {/* 🔴 **แท็บนี้กรองในเครื่อง ไม่ใช่ที่เซิร์ฟเวอร์** — ต้องเขียนไว้ตามกฎแท็บใน CLAUDE.md
                 ท่อเมินพารามิเตอร์ `status` (ยิงพิสูจน์ 16 ก.ย. 2569: ส่ง Voided/Success/Pending
                 ได้ 33 แถวเท่ากันทุกครั้ง สถานะปนกัน) ⇒ เดิมกดแท็บแล้วแถวไม่เปลี่ยน
              ⚠️ ตัวเลขบนแท็บมาจาก `byStatus` ของท่อ = **ทั้งชุด** ส่วนแถวมาจากที่โหลดมา
                 ⇒ ถ้าวันไหนโหลดไม่ครบ ต้องบอกตรง ๆ ว่ากรองเฉพาะที่โหลดมา */}
          {/* ยอด "ทั้งหมด" รวมใบยกเลิกไว้ด้วย ⇒ ต้องเขียนกำกับ (กติกาแท็บใน CLAUDE.md)
              ซ่อนตอนอยู่แท็บยกเลิกเอง เพราะจะซ้ำกับตัวเลขหลัก · หายเองถ้าไม่มีใบยกเลิก */}
          {!เหมือนZORT && tab === 'all' && typeof ยกเลิกในทั้งหมด === 'number' && ยกเลิกในทั้งหมด > 0 && (
            <p className="text-[11.5px] text-amber-800 mb-1">
              ⚠️ ยอด <b>ทั้งหมด</b> รวม<b>ใบยกเลิก {fmtNum(ยกเลิกในทั้งหมด)} ใบ</b>ไว้ด้วย —
              กดแท็บยกเลิกเพื่อดูว่าใบไหน
            </p>
          )}

          {กรองอยู่ && (
            /* 🔴 กฎแท็บข้อ 4: เลขในแท็บ/บรรทัดสรุปเป็นของทั้งชุด แถวเป็นของที่กรองแล้ว ⇒ ต้องเขียนบอก */
            <p className="text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-2 py-1 mb-1">
              กรองตามเงื่อนไขค้นหาขั้นสูงแล้ว เหลือ <b>{fmtNum(rows.length)}</b> ใบ
              {' '}— <b>เลขในแท็บและบรรทัดสรุปด้านบนยังนับทั้งชุด</b> ไม่ได้กรองตามเงื่อนไขนี้
              {ขอบเขตกรอง.ขอบเขต !== 'ครบ' && <span className="block mt-0.5">{ขอบเขตกรอง.บรรทัด}</span>}
            </p>
          )}
          {tab !== 'all' && (
            <p className="text-[11.5px] text-gray-500 mb-1">
              {loadedAll
                /* สาขานี้เข้าได้เฉพาะตอน loadedAll = true ซึ่งบังคับว่า total เป็นตัวเลขแล้ว
                   ⇒ ไม่ต้องมี `?? 0` (และด่าน check-unknown-vs-zero จะได้ไม่ต้องยกเว้นจุดนี้) */
                ? <>กรองในเบราว์เซอร์ — โหลดใบซื้อมาครบทั้ง {fmtNum(Number(data?.total))} ใบแล้ว จึงเท่ากับกรองทั้งชุด
                  {' '}· เหลือ <b>{fmtNum(rows.length)}</b> ใบในแท็บนี้</>
                : <>⚠️ กรองในเบราว์เซอร์ <b>เฉพาะ {fmtNum(allRows.length)} ใบที่โหลดมา</b>
                  {' '}({typeof data?.total === 'number'
                    ? <>ทั้งหมด {fmtNum(Number(data.total))} ใบ</>
                    : <>ยังไม่รู้ว่าทั้งชุดมีกี่ใบ — ท่อไม่ได้บอกจำนวน</>}) — ตัวเลขบนแท็บเป็นของทั้งชุด</>}
              {' '}· <span className="text-gray-400">ท่อยังไม่รับตัวกรองสถานะ — ยิงยืนยันซ้ำ 18 ก.ย. 2569 (ส่ง status= แล้ว total ค้าง 33 เท่าเดิม) · ขอไว้แล้ว</span>
            </p>
          )}

          {/* 🏬 ขอบเขตร้าน — อ่านจากคำตอบท่อ ไม่พิมพ์ z1 ตายตัว (ใบ t_mu2kxy6u) */}
          {/* 📐 โหมดเหมือน ZORT: ตัวเลือกร้านย้ายขึ้นไปอยู่ในแถบแท็บ (ดูข้างบน) — ZORT ไม่มีแถวเลือกร้าน
              แถวนี้ดันตารางลง ~50px ⇒ ลายแถวเหลื่อมเฟสกับ ZORT ทุกแถว (วัด 19 ต.ค. 2569) · นอกโหมดอยู่ที่เดิม */}
          {!เหมือนZORT && <StorePicker value={store} disabled={loading}
            onChange={(v) => { setStore(v); load(0, tab, v) }} />}
          {!เหมือนZORT && <StoreScopeLine scope={data?.storeScope} />}
          {/* 🔴 ตรวจว่าท่อใช้ร้านเดียวกับที่จอขอจริง — เดิมส่ง store= ไปแล้วไม่เคยอ่านคำตอบ */}
          <StoreEcho ขอ={store} ได้={data?.store} ท่อเลือกให้={data?.storeDefaulted} />

          

          <SortNotApplied show={เรียงไม่ติด} />
          <TableWrap>
            <table className={`w-full min-w-[900px] ${เหมือนZORT ? '[&_tbody_tr]:!h-[40px]' : ''}`}>{/* 31 ธ.ค. c3 (ส้ม · ตัวปิด c2c ภาพ s2200/z27): แถว ZORT ห่างกัน 40 พอดี (y323→1083 ใน 19 แถว) ของเรา 41.3 */}
              {/* 🔃 หัวคอลัมน์ที่ **จอ ZORT กดเรียงได้** มี tooltip บอกว่าของเรายังเรียงไม่ได้
                  (ยิงทดสอบ 16 ก.ย. 2569: ท่อเส้นนี้เมิน `sort=` ทุกค่า รวมค่ามั่ว ⇒ ทำปุ่มไว้ = ปุ่มหลอก)
                  ⚠️ ลอกไปใช้จออื่นได้เฉพาะคอลัมน์ที่ **ไปวัดจอ ZORT มาแล้วจริง ๆ** ห้ามเดา */}
              <thead className={เหมือนZORT ? 'bg-white' : 'bg-white border-b border-gray-200'}>
                <tr>
                  {/* 📐 `#` ก่อนช่องติ๊ก — ตาม ZORT /Buy/list (หัวตาราง `#`,`` วัด 15 ต.ค. 2569) */}
                  {/* 📏 โหมดเหมือน ZORT: ความกว้างตาม DOM /Buy/list ที่ 1280 (21 ต.ค. 2569) # 31 · ติ๊ก 22 · วันที่ 124 · รายการ 142 · ผู้ติดต่อ 342 · มูลค่า 91 · สถานะ 95 · ชำระ 113 */}
                  {/* 📏 29 ธ.ค. 2569 ภาพ ZORT ล่าสุด (ชื่อผู้ติดต่อถูกปิดเป็น ••••• ⇒ ตารางกระจายใหม่): # 48 · ติ๊ก 22 · 198 · 228 · 155 · 105 · 148 · 184 · ท้าย 77 (วัดจากตำแหน่งหัวคอลัมน์ในภาพ) */}
                  {/* 📏 (เดิม) 30 พ.ย. 2569: th ZORT /Buy/list วัดตรงที่ 1440 — # 36 · ติ๊ก 22 · 144 · 164 · 396 · 105 · 110 · 131 · ท้าย 57 */}
                  <th className={`${TH_NO} ${เหมือนZORT ? '!text-center !pl-[5px]' : ''}`} style={{ width: เหมือนZORT ? 48 : 44 }}>#</th>{/* 1 ม.ค. c4 (ส้ม · แถว 27 ภาพ s0700/z27): ภาพใหม่ หมึกหัวคอลัมน์ 1–8 เริ่ม x251 · x283 · x309 · x505 · x730 · (จบ x979) · (กลาง x1063) · (กลาง x1227) ⇒ 48 · 22 · 196 · 225 · 163 · 105 · 151 · 177 · 78 (รวม 1165 เท่าเดิม) */}{/* 31 ธ.ค. c3 (ส้ม · ตัวปิด c2c ภาพ s2200/z27): เคยตั้ง # 108 · ติ๊ก 22 · 133 · 144 · 180 · 105 · 188 · 191 · 94 จากภาพเก่า (ถูกแทนด้วยค่าจาก s0700 ด้านหน้า) */}
                  <th className={TH_CHECK} style={กว้างช่องติ๊ก(22)}>
                    <RowCheck label="เลือกทั้งหน้า"
                      checked={แสดง.length > 0 && picked.length === แสดง.length}
                      indeterminate={picked.length > 0 && picked.length < แสดง.length}
                      onChange={(v) => setPicked(v ? แสดง.map((r) => String(r.number)) : [])} />
                  </th>
                  <th className={TH} style={zw(196)}><SortHead label="วันที่" field="date" firstDir="desc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={TH} style={zw(225)}><SortHead label="รายการ" field="number" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={TH} style={zw(163)}><SortHead label="ผู้ติดต่อ" field="vendor" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={THR} style={zw(105)}><SortHead label="มูลค่า" field="amount" firstDir="desc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={THC} style={zw(151)}><SortHead label="สถานะ" field="status" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={THC} style={zw(177)}><SortHead label="ชำระเงิน" field="payment" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={TH} style={{ width: เหมือนZORT ? 78 : 40 }}></th>
                </tr>
              </thead>
              <tbody>
                {/* ZORT มีแถวซ่อนแถวแรกในตาราง ⇒ แถวที่เห็นแถวแรกได้สีเทา (วัด /Buy/list 30 พ.ย.) — ทำโครงเดียวกันให้สีสลับตรง */}
                {เหมือนZORT && <tr hidden aria-hidden />}
                {rows.length === 0 && (
                  /* 🔴 กรองแล้วไม่เจอ ≠ ไม่มีใบ — ข้อความ "ยังไม่มีใบสั่งซื้อ" ทำให้คนเชื่อว่าร้านไม่มีใบเลย (เจอตอนพิมพ์ทดสอบ 15 ต.ค. 2569) */
                  กรองอยู่
                    ? <EmptyState cols={9} icon="🔍" title="ไม่มีใบที่ตรงเงื่อนไขค้นหาขั้นสูง"
                        detail={ขอบเขตกรอง.ไม่เจอ} />
                  : q
                    ? <EmptyState cols={9} icon="🔍" title="ไม่พบใบสั่งซื้อที่ค้นหา" detail="ลองพิมพ์เลขที่ใบหรือชื่อผู้ขายให้สั้นลง" />
                    : <EmptyState cols={9} icon="🧾" title="ยังไม่มีใบสั่งซื้อในแท็บนี้"
                        detail="ใบสั่งซื้อดึงมาจาก ZORT — เปิดใบใหม่ที่ ZORT แล้วรอบซิงก์ถัดไปจะเข้ามาเอง" />
                )}
                {แสดง.map((r, i) => (
                  <tr key={r.number} className={`border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa] ${picked.includes(String(r.number)) ? 'bg-[#eef1fa]' : ''}`}>
                    <td className={TD_NO}>{(กรองในเครื่อง ? หน้ากรอง * perPage : offset) + i + 1}</td>
                    <td className={`${TD_CHECK} ${เหมือนZORT ? 'relative -top-[7px]' : ''}`}>{/* 31 ธ.ค. c3: ภาพ s2200/z27 ช่องติ๊ก ZORT สูงกว่าเรา 7px เทียบจุดปิดแถวเดียวกัน */}
                      <RowCheck label={`เลือก ${r.number}`}
                        checked={picked.includes(String(r.number))}
                        onChange={(v) => setPicked((old) => (v ? [...old, String(r.number)] : old.filter((x) => x !== String(r.number))))} />
                    </td>
                    {/* 📐 โหมดเหมือน ZORT (DOM /Buy/List 21 ต.ค. 2569): วันที่สีเข้ม #3e3e3e · มูลค่าตัวเลข Lato */}
                    <td className={`${TD} whitespace-nowrap ${เหมือนZORT ? 'text-[#3e3e3e]' : 'text-gray-500'}`}>{thaiDate(r.po_date)}</td>
                    {/* ⚠️ ไม่ทำสีฟ้า เพราะยังไม่มีหน้าปลายทางให้กด — สีฟ้าในตารางคือสัญญาว่ากดได้ */}
                    <td className={TD}>
                      {/* เลขที่ใบ → รายละเอียดรายใบ (แบบแผนข้อ 1 ของ ZORT: เลขเอกสารกดได้เสมอ)
                          เส้น ?purchase= เปิดให้แล้ว 8 ก.ย. 2569 */}
                      {/* 🏬 พก store ไปด้วย — เลขที่ใบของสองร้านซ้ำกันได้ ⇒ ถ้าไม่บอกร้าน หน้ารายใบจะไปเปิดของ z1 เสมอ */}
                      <Link href={`/core/purchases/detail?no=${encodeURIComponent(r.number)}${store ? `&store=${store}` : ''}&nav=1`}
                        className={`${ROW_LINK} whitespace-nowrap`}>{r.number}</Link>
                    </td>
                    <td className={TD}>{r.vendor
                      /* ZORT: ชื่อผู้ติดต่อเป็นลิงก์ไปหน้าผู้ติดต่อ · หน้าเรารับชื่อเต็ม (?name=) และหาเจอทั้งผู้ขาย (ยิงตรวจ 30 พ.ย. 2569) */
                      ? <Link href={`/core/customers/detail?name=${encodeURIComponent(r.vendor)}`} onClick={(e) => e.stopPropagation()}
                          className={`text-[#337ab7] hover:underline ${เหมือนZORT ? 'inline-block max-w-[240px] whitespace-normal' : ''}`}>{r.vendor}</Link>
                      : <span className={เหมือนZORT ? 'text-[#3e3e3e]' : 'text-gray-800'}>{เหมือนZORT ? '-' : '—'}</span>}</td>
                    <td className={`${TDR} ${เหมือนZORT ? "font-['Lato','Boon',sans-serif]" : ''}`}>{fmtMoney(r.amount)}</td>
                    <td className={TDC}>
                      <Pill tone={statusTone(r.status)}>{statusTh(r.status)}</Pill>
                      {/* ZORT เขียนชื่อคลังตัวเล็กใต้ป้ายสถานะ */}
                      {r.warehouse && (ป้ายคลัง(r.warehouse)
                        ? <span className={`${คลังใต้ป้าย} ${เหมือนZORT ? 'min-h-[19px]' : ''}`}>{ป้ายคลัง(r.warehouse)}</span>/* 1 ม.ค. c9 (คุณ1 สั่ง แถว 27): ภาพ s0745/z27 แถวแรก ZORT สูง 58 ของเรา 57 — วัด DOM dev: ป้ายคลังของเราเหลือ 18 (ช่องบน 8 + ล่าง 10) ตอนตัวหนังสือถูกปิด ZORT 19 ⇒ ขั้นต่ำ 19 · ป้ายที่มีตัวหนังสือสูง 30 ไม่กระทบ */
                        : <span className="block text-[11.5px] text-gray-400 mt-0.5"
                            title={ชื่อคลัง === null ? 'กำลังอ่านชื่อคลัง' : 'ดึงชื่อคลังไม่ได้รอบนี้ — นี่คือรหัสคลัง ไม่ใช่ชื่อ'}>
                            รหัสคลัง {r.warehouse}
                          </span>)}
                      {/* ZORT มีลิงก์ "โน้ต" ใต้สถานะทุกแถว (ภาพ 27) — ของเราขึ้นเฉพาะใบที่มีโน้ตจริง
                          ⚠️ ใบที่ไม่มีโน้ตไม่ขึ้นคำว่าโน้ต — ลิงก์ที่กดแล้วว่างเปล่าคือลิงก์หลอก
                             (ZORT ขึ้นทุกแถวเพราะกดแล้วพิมพ์เพิ่มได้ แต่ของเราอ่านอย่างเดียว) */}
                      {typeof r.note === 'string' && r.note.trim() && (
                        <span className="block text-[11.5px] text-gray-500 mt-0.5 max-w-[260px] truncate"
                          title={r.note}>📝 {r.note}</span>
                      )}
                    </td>
                    <td className={TDC}>
                      <PaymentPill value={r.payment_status} />
                    </td>
                    <td className={`${TD} ${เหมือนZORT ? 'text-left' : 'text-right'}`}>
                      <RowMenu
                        items={[
                          { label: 'คัดลอกเลขที่ใบ', onClick: () => { navigator.clipboard?.writeText(r.number).catch(() => {}) } },
                          /* ⛔ เมนู ⋮ ของ ZORT จอซื้อ (อ่าน `<ul>` แถวจริงบน /Buy/list 15 ต.ค. 2569 21:0x · อ่านอย่างเดียว) — 6 รายการ
                             โชว์ครบตามลำดับและคำของเขา เป็นสีเทาพร้อมเหตุ ⇒ คนที่ย้ายมาจาก ZORT หาเจอ และรู้ว่าทำไมยังกดไม่ได้ */
                          ...([
                            ['ปักหมุดไว้บนสุด', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)'],
                            ['คัดลอก', 'ยังทำไม่ได้ — สร้างใบสั่งซื้อใหม่ใน ZORT = เขียนกลับ (จอนี้อ่านอย่างเดียว)'],
                            ['พิมพ์เอกสาร', 'ยังทำไม่ได้ — ยังไม่มีหน้าพิมพ์ใบสั่งซื้อของเรา'],
                            ['พิมพ์ใบแปะจดหมาย/กล่อง', 'ยังทำไม่ได้ — ต้องใช้ที่อยู่ผู้ขาย ซึ่งท่อยังไม่ส่งมา'],
                            ['เพิ่ม Tag', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)'],
                            ['ซ่อน', 'ยังทำไม่ได้ — ซ่อนใบต้องเขียนกลับ ZORT'],
                          ] as const).map(([label, disabled]) => ({ label, disabled })),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!เหมือนZORT && <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 border-t border-gray-200 bg-white">
              <span className="text-[12.5px] text-gray-500">
                {/* 🔴 **อยู่แท็บ/กรองอยู่ ⇒ "จาก Y" ต้องเป็นจำนวนของสิ่งที่กรอง ไม่ใช่ทั้งชุด** (กดทดลอง 16 ต.ค. 2569:
                    แท็บ ยกเลิก (1) ขึ้น "แสดง 1–1 จาก 33 รายการ" ⇒ อ่านเหมือนมี 33 ใบให้เลื่อนดู) — กฎแท็บข้อ 4
                    กรองในเครื่องจากที่โหลดมา ⇒ ถ้าโหลดมาไม่ครบชุด ต้องบอกว่ากรองแค่ที่โหลด */}
                {tab === 'all' && !กรองอยู่
                  ? <>แสดง {fmtNum(offset + 1)}–{fmtNum(shown)} จาก {fmtNum(data.total)} รายการ</>
                  : <>พบ {fmtNum(rows.length)} รายการที่ตรงแท็บ/ตัวกรอง · {loadedAll
                      ? <>จากทั้งหมด {fmtNum(data.total)} รายการ</>
                      : <>กรองเฉพาะ {fmtNum(allRows.length)} รายการที่โหลดมา (ทั้งหมด {fmtNum(data.total)})</>}</>}
              </span>
              <PageNav offset={offset} perPage={perPage} rowsOnPage={แสดง.length}
                total={typeof data.total === 'number' ? data.total : null}
                disabled={loading} onGo={(off) => load(off)}
                  onPerPage={(n) => { setPerPage(n); load(0, undefined, undefined, n) }} />
            </div>}
          </TableWrap>
          {/* 📐 โหมด ZORT: แถบเลขหน้าอยู่นอกตาราง ห่าง 20 · เลขหน้าซ้าย · 'จำนวน N รายการ | จำนวนต่อหน้า' ขวา (วัด /Buy/list 30 พ.ย.)
                อยู่แท็บ/กรองอยู่ ⇒ จำนวนคือของที่กรองแล้ว (ไม่ใช่ทั้งร้าน) */}
          {เหมือนZORT && (
            <div className="mt-[20px]">
              {กรองในเครื่อง
                ? <>
                  {/* นับตามแถวที่กรองแล้วจากชุดที่โหลดมา (รู้จำนวนแน่นอน ⇒ ไม่มีหน้าว่าง) · โหลดไม่ครบชุด ⇒ บอกบนจอ ไม่ซ่อน */}
                  <PageNav ผังZORT จุดชิดZORT offset={หน้ากรอง * perPage} perPage={perPage} rowsOnPage={แสดง.length}
                    total={ผลหน้ากรอง.รวม}
                    disabled={loading} onGo={(off) => setหน้ากรอง(Math.floor(off / perPage))}
                    onPerPage={(n) => { setPerPage(n); setหน้ากรอง(0); load(0, undefined, undefined, n) }} />
                  {ผลหน้ากรอง.ประกาศ && <p className="mt-2 text-[12px] text-amber-800">{ผลหน้ากรอง.ประกาศ}</p>}
                </>
                : <PageNav ผังZORT จุดชิดZORT offset={offset} perPage={perPage} rowsOnPage={แสดง.length}
                    total={typeof data.total === 'number' ? data.total : null}
                    disabled={loading} onGo={(off) => load(off)}
                    onPerPage={(n) => { setPerPage(n); load(0, undefined, undefined, n) }} />}
            </div>
          )}

          {/* 📤 ผัง ZORT: "Export to Excel ▾" อยู่ใต้ตาราง ชิดซ้าย (พิกัดจอ /Buy/list 16 ต.ค. 2569 — หลังแถวสุดท้าย) */}
          {/* ⚠️ ZORT สด 30 พ.ย. ท้ายหน้าชิดกว่าภาพอ้างอิง 29 พ.ย. ~28px — ยึดภาพอ้างอิง (CEO 14:45) จึงไม่ทำให้กล่อง Export สูง 0 */}
          <div className={`${เหมือนZORT ? 'mt-[25px] mb-[6px]' : 'mt-3'} flex items-center gap-2`}>{/* ภาพ /Buy/list: เลขหน้า→Export 25 · Export→ท้ายหน้า 74 */}
            {/* 📤 ZORT มีปุ่มนี้ทุกหน้ารายการ — ส่งออก **ตามตัวกรองที่เลือกอยู่ ครบทุกหน้า** */}
            <ExportButton เมนูZORT={เหมือนZORT} ลูกศรเส้น
              disabled={loading}
              label="📗 Export to Excel"
              spec={{
                filename: 'รายการซื้อ',
                scope: storeLabel(store),
                title: 'รายการซื้อ',
                /* 🔴 ไฟล์ต้องเป็นของร้านเดียวกับที่จอโชว์ — ลืมส่ง store แล้วไฟล์กลายเป็นของ z1 เงียบ ๆ */
                filters: [
                  ['ร้าน', storeLabel(store)],
                  /* 🔴 **ไฟล์นี้ไม่ได้กรองตามแท็บ** — ท่อไม่รับตัวกรองสถานะ ⇒ เขียนให้ตรง
                     เดิมเขียนชื่อแท็บลงไฟล์เฉย ๆ ⇒ คนเปิดไฟล์จะเชื่อว่ากรองแล้ว (ไฟล์โกหกขอบเขตตัวเอง) */
                  ['แท็บสถานะบนจอ', tab === 'all' ? 'ทั้งหมด'
                    : `${tab} — ⚠️ ไฟล์นี้ไม่ได้กรองด้วยสถานะ (ท่อไม่รองรับ) ได้ทุกสถานะ`],
                  ['คำค้นหา', q.trim() || '(ไม่ได้ค้น)'],
                  /* 🔴 ตัวกรองในแผงค้นหาขั้นสูง (หมายเลข · มูลค่า · ผู้ติดต่อ · คลัง · ชำระเงิน) กรองในเครื่องบนจอเท่านั้น
                     ไฟล์ดึงจากท่อใหม่ทั้งชุด ⇒ ต้องเขียนว่าไม่ได้กรองตามแผง ไม่งั้นไฟล์โกหกขอบเขตตัวเองแบบเดียวกับแท็บ (เจอ 20 ต.ค. 2569) */
                  ['ตัวกรองในแผงค้นหาขั้นสูง', กรองอยู่
                    ? '⚠️ ไฟล์นี้ไม่ได้กรองตามแผง (แผงกรองในเครื่องเฉพาะบนจอ) — ได้ทุกแถวตามร้าน/ช่วงวัน/คำค้น'
                    : '(ไม่ได้ใช้)'],
                ],
                fetchPage: async (offsetAt, limit) => {
                  const qs = new URLSearchParams({ list: 'purchases', limit: String(limit), offset: String(offsetAt) })
                  /* 🔴 ท่อเมิน `status` (ยิงพิสูจน์ 16 ก.ย. 2569) ⇒ ไม่ส่งไป และเขียนในไฟล์ว่าไฟล์นี้ได้ทุกสถานะ */
                  if (store) qs.set('store', store)
                  if (q.trim()) qs.set('q', q.trim())
                  const r = await fetch(`/api/web/core?${qs}`)
                  const d = await r.json()
                  if (!r.ok || d?.error) throw new Error(d?.error ?? `HTTP ${r.status}`)
                  return { rows: (Array.isArray(d.rows) ? d.rows : []) as Row[], total: typeof d.total === 'number' ? d.total : null }
                },
                header: ['เลขที่ใบซื้อ', 'วันที่', 'ผู้ขาย', 'คลัง', 'ยอดซื้อ (บาท)', 'สถานะ', 'การชำระเงิน', 'หมายเหตุ'],
                /* 🔴 ช่องที่ท่อไม่ส่ง คืน null ให้เว้นว่าง **ห้ามแทนด้วย 0 หรือ "-"**
                   ในไฟล์ Excel ขีดกลางจะกลายเป็นข้อความ ทำให้คอลัมน์ตัวเลขคำนวณไม่ได้ทั้งคอลัมน์ */
                toRow: (r: Row) => [
                  r.number, r.po_date ?? null, r.vendor ?? null, r.warehouse ?? null,
                  typeof r.amount === 'number' ? r.amount : null,
                  r.status ?? null, r.payment_status ?? null, r.note ?? null,
                ],
              }}
            />
          </div>

          {picked.length > 0 && (
            <BulkBar>
              <b>เลือก {picked.length.toLocaleString('th-TH')} ใบ</b>
              <span className="text-gray-500">(เฉพาะหน้านี้)</span>
              <button type="button" onClick={() => { void copyNumbers(picked) }}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                คัดลอกเลขที่ใบที่เลือก
              </button>
              <button type="button" onClick={() => setPicked([])} className="text-blue-600 hover:underline">ล้างที่เลือก</button>
              {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
              <span className="text-gray-500 basis-full">
                ⚠️ คำสั่งเป็นชุดของ ZORT (ปักหมุด · Tag · โอนสินค้าทั้งหมด · ชำระเต็มจำนวน · ซ่อน · ลบ · ยกเลิกรายการ)
                <b>เรายังทำไม่ได้</b> เพราะต้องเขียนกลับไปที่ ZORT · ส่วนใบแปะจดหมาย/กล่องต้องใช้<b>ที่อยู่ผู้รับ</b>
                ซึ่งท่อยังไม่ส่งมา (ขอไว้แล้ว)
              </span>
            </BulkBar>
          )}


          {/* ขอบเขตช่วงวัน — อ่านจากท่อ ห้ามจอเขียนเอง (ท่อเปลี่ยนกติกาเมื่อไหร่ จอจะโกหกทันที) */}
          {data.dateScope && (
            <p className={`text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2 mt-2 ${เหมือนZORT ? 'zort-note' : ''}`}>
              🗓 ขอบเขตของชุดนี้: <b>{data.dateScope}</b>
            </p>
          )}

          {/* โหมด ZORT: คำอธิบาย/การเทียบยอดย้อนหลังไปหลัง ⓘ (ไม่ใช่คำเตือนว่าตัวเลขผิด — CEO 12:03: ซ่อนได้ถ้าไม่ทำให้ตัวเลขดูสด/ครบกว่าจริง) */}
          <p className={`text-[12.5px] text-gray-500 mt-2 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
            {/* 🔴 **คำอ้างนี้ไม่มีวันที่กำกับมาก่อน — เติมแล้ว 18 ก.ย. 2569 (งาน S5)**
                "ตรงกับ ZORT ทุกบาท" เน่าเร็วกว่าคำอ้างว่าทำไม่ได้ เพราะข้อมูลสองฝั่งขยับทุกวัน
                และอันตรายกว่าในทางปฏิบัติ: คนอ่านแล้ว **เลิกตรวจ** เพราะจอบอกว่าตรงแล้ว
                ⚠️ วันที่เขียนบรรทัดนี้ **ยืนยันซ้ำไม่ได้** — จอ ZORT /Buy/list ตอบ
                   "ไม่สามารถทำรายการได้" และแสดง 0 แถว (ลองสามแบบ · เซสชันท่านประธาน)
                ⇒ เขียนตรง ๆ ว่าตรวจครั้งล่าสุดเมื่อไหร่ ดีกว่าปล่อยให้อ่านว่า "ตรงอยู่ตอนนี้" */}
            ยอดรวม<b>ตรงกับ ZORT ทุกสตางค์</b> — ยืนยัน 18 ก.ย. 2569 ช่วง 1 ม.ค. 2566 – 18 ก.ย. 2569:
            {' '}ZORT <b>6,001,652.20</b> · ของเรา <b>6,001,653.20</b> ⇒ ต่าง <b>฿1.00 พอดี</b>
            {' '}คือใบ <b>PO-202609001 ที่ถูกยกเลิก</b> (ท่อรวมใบยกเลิก · ZORT ไม่รวม) ⇒ หักแล้วตรงเป๊ะ
            {' '}· ส่วนต่างจาก &ldquo;ทุกวันที่&rdquo; คือใบเก่ากว่า 1 ม.ค. 2566 อีก 1 ใบ (฿241,750) —
            {' '}อธิบายได้ครบทั้งสองส่วน ไม่เหลือเศษ
            <br />
            ⚠️ เทียบผ่าน <b>/Dashboard/BuyReport</b> ของ ZORT เพราะจอ <b>/Buy/list</b> ของเขา
            {' '}<b>เปิดไม่ได้</b> (ตอบ &ldquo;ไม่สามารถทำรายการได้&rdquo; · ทำซ้ำได้ 2 เซสชัน 18 ก.ย. 2569)
            <br />
            ชุดที่เห็นตอนนี้ {fmtNum(data.total)} ใบ · {fmtMoney(data.amount)} ·
            จอนี้เป็น<b>ใบสั่งซื้อของ ZORT</b> คนละอย่างกับ{' '}
            <Link href="/core/factory-orders" className="text-[#337ab7] hover:underline">สั่งของกับโรงงาน</Link>
            {' '}ที่ร้านใช้ติดตามมัดจำและกำหนดส่ง
          </p>
        </>
      )}

      {/* โหมดเหมือน ZORT: ZORT บัญชีเดียว ไม่มีตัวเลือกร้าน ⇒ พับไว้ท้ายจอ · เลือกหน้าร้าน (z2) อยู่จะกลับไปแสดงข้างบนด้วย */}
      {เหมือนZORT && store !== 'z2' && (
        <ZortLookFold tone="gray" ซ่อนได้ สรุป="ⓘ เลือกดูร้านอื่น (หน้าร้าน z2) และหมายเหตุตัวเลข">
          <div className="ml-auto min-w-0">
          {/* ขอบเขตร้านเข้า ⓘ เพื่อให้พอดีแถว · หมายเหตุใบยกเลิกยังขึ้นบนจอ (กฎแท็บ: ยอดทั้งหมดรวมใบยกเลิกต้องบอก) */}
          <StorePicker value={store} disabled={loading}
          onChange={(v) => { setStore(v); load(0, tab, v) }}
          ต่อท้าย={<>{data?.storeScope && <span className="text-[11.5px] text-gray-400 cursor-help" title={`🏬 ${data.storeScope}`}>ⓘ</span>}{tab === 'all' && typeof ยกเลิกในทั้งหมด === 'number' && ยกเลิกในทั้งหมด > 0 && <span className="text-[11.5px] text-amber-800"> · ⚠️ รวมยกเลิก {fmtNum(ยกเลิกในทั้งหมด)}</span>}</>} />
          </div>
        </ZortLookFold>
      )}
    </div>
  )
}
