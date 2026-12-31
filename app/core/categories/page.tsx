'use client'
// หมวดหมู่สินค้า — **หมวดจริงจาก ZORT** ไม่ใช่หมวดที่เดาจากชื่อสินค้าอีกแล้ว
//
// **หน้าตาลอกจาก `zort-ui/26-zort-หมวดหมู่-42หมวด.jpg`**
// ผัง: ชื่อจอ → "จำนวน N รายการ" → ปุ่มขวาบน → ช่องค้นหา → แถบบอกที่มาของมูลค่า + ปุ่มอัพเดท
//      → ตาราง ชื่อหมวดหมู่ · จำนวน SKU · มูลค่าสินค้าคงเหลือ · มูลค่าสินค้าพร้อมขาย
//
// 💡 บทเรียนที่ทำให้หน้านี้เกิด: โค้ดฝั่งเซิร์ฟเวอร์เคยเขียนคอมเมนต์ไว้เองว่า
//    "ZORT ไม่มีหมวดหมู่ในข้อมูลสินค้า" แล้วทุกคนเชื่อตามนั้นมาตลอด
//    จนเจ้าของร้านสั่งให้ไปเปิดดูของจริง — **มันมีมาตั้งแต่แรก 42 หมวด**
//    เราสร้างของทดแทน (เดาจากชื่อ ครอบคลุม 52%) ที่แย่กว่าของจริงที่มีอยู่แล้ว
//    ⇒ **คำกล่าวอ้างว่า "ระบบต้นทางไม่มีข้อมูลนี้" ต้องไปเปิดดูก่อนเสมอ**
//
// ⚠️ **มูลค่าเทียบกับ ZORT ตรง ๆ ไม่ได้ และต้องเขียนบอกบนจอ**
//    ZORT ใช้ต้นทุนถัวเฉลี่ยเคลื่อนที่ (คิดจากประวัติการซื้อทุกครั้ง)
//    ของเรามีแค่ราคาซื้อตั้งต้นในทะเบียนสินค้า ⇒ ตัวเลขคนละความหมาย
//    ⚠️ ราคาขายบังเอิญใกล้เลข ZORT มากกว่าต้นทุน — **ห้ามเลือกอันนั้นเพราะมันใกล้กว่า**
//       ได้จอที่หน้าตาเหมือนแต่ตัวเลขคนละเรื่อง แล้วคนที่เอาไปเทียบจะเชื่อว่าตรงกัน
//       **ใกล้ไม่ใช่เหมือน**
import ZortPopupLink from '@/components/zort/ZortPopupLink'
import NoImportButton, { นำเข้าไฟล์เดียว } from '@/components/zort/NoImportButton'
import { HEAD_BTN } from '@/components/zort/headBtn'
import { useCallback, useEffect, useMemo, useState } from 'react'
import SortHead, { type สถานะเรียง } from '@/components/zort/SortHead'
import ExportButton from '@/components/zort/ExportButton'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { fmtMoney, fmtNum, thaiDate } from '@/lib/format'
import { parseUtc } from '@/components/zort/DataFreshness'
import LoadingState from '@/components/ui/LoadingState'
import { categoryCoverage } from '@/lib/category-net'
import { skuScopeNote } from '@/lib/sku-scope'
import ErrorBox, { isSkip } from '@/components/ui/ErrorBox'
import {
  TH_KANIT, THR_KANIT, ROW_LINK, PageHead, TableWrap, TD, TDR, EmptyState, RowMenu,
  RowCheck, BulkBar, TH_CHECK, TD_CHECK,
  PageNav, กว้างช่องติ๊ก } from '@/components/zort'
import { useRowPick, useCopyList, CopyBtn } from '@/components/zort/RowPick'
import { เหมือนZORT, กว้างZ } from '@/lib/โหมดเหมือนzort'

interface Row {
  /** categoryid ของ ZORT (ท่อ 6 ธ.ค. · CEO 1206-063221) · null = ถังรวม (ไม่ใช่หมวดจริง) */
  zortId?: string | null
  /** false = แถวที่ไม่อยู่บนจอ ZORT (ถังรวม) */
  onZortScreen?: boolean
  /** ดาว/ลำดับจากจอ ZORT (ท่อ 3d8e956a ใบ 1208-181054 · อ่านจากภาพถ่ายคู่) — null = ไม่รู้ ห้ามวาดดาว/ห้ามเดาลำดับ */
  favorite?: boolean | null
  zortOrder?: number | null

  name: string
  skus: number
  /** 🟢 ค่าที่ **คัดมาจากจอ ZORT ของจริง** (ต้นทุนเฉลี่ยถ่วงน้ำหนัก ซึ่ง API ไม่เปิดให้ดึง)
   *  ⚠️ เป็นค่าที่ "คัดมา" ไม่ใช่ "คิดเอง" ⇒ ซื้อของเข้าใหม่แล้วจะเก่าจนกว่าจะคัดใหม่
   *     ต้องโชว์วันที่คัดควบไปเสมอ (กติกาเดียวกับสูตรสินค้าชุด) */
  zortValue?: number | null
  zortAvailable?: number | null
  zortSkus?: number | null
  onhand_value?: number
  available_value?: number
  onhand_value_sell?: number
  available_value_sell?: number
  no_cost?: number
  services?: number
  zort?: boolean
}
interface Resp {
  zortCollectedAt?: string
  zortTotalValue?: number
  zortCategories?: number
  categories?: number
  total?: number
  uncategorised?: number
  noCost?: number
  valueBasis?: string
  matchesZort?: boolean
  /** ประโยคอธิบายที่มาของหมวดทั้งจอ — อ่านจากท่อ ห้ามเขียนเอง */
  zortNote?: string
  rows?: Row[]
}

/** เฉดสีจริงของ ZORT — อ่านค่าจาก DOM ของเขา ไม่ได้เทียบด้วยตาจากภาพ
 *  ⚠️ ใช้ค่าตรง ๆ ไม่ใช้สีสำเร็จของ Tailwind เพราะ emerald-600/red-500 ใกล้แต่ไม่เท่า
 *     กฎของเจ้าของร้านคือ "เหมือน 100%" — และ **ใกล้ไม่ใช่เหมือน** */
const ZORT_GREEN = 'rgb(19,175,130)'
const ZORT_RED = 'rgb(242,87,87)'

export default function CoreCategoriesPage() {
  const router = useRouter()
  const [d, setD] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  /** มูลค่าคิดจากอะไร — สามแบบ
   *  `zort` = ต้นทุนเฉลี่ยที่คัดมาจากจอ ZORT (**ตรงกับ ZORT เป๊ะ** — ตั้งเป็นค่าเริ่มต้น
   *           เพราะเป็นเลขที่เจ้าของร้านเอาไปใช้กับบัญชีจริง)
   *  `cost` = ราคาซื้อในทะเบียนสินค้าของเรา — **ต่ำกว่าความจริง 2-3 เท่า** พิสูจน์แล้ว
   *  `sell` = ราคาขาย */
  const [basis, setBasis] = useState<'zort' | 'cost' | 'sell'>('zort')
  /* เลขฝั่ง ZORT สำหรับตาข่ายข้ามแหล่ง — undefined = ยังไม่รู้ (ไม่ใช่ 0) */
  const [zort, setZort] = useState<{ zortTotal?: number; noSkuInZort?: number; zortCountedAt?: string } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      /* 🔎 **ตัวหารของตาข่ายต้องมาจากนอกกอง** ⇒ ขอเลขที่ ZORT บอกมาด้วย (คำขอเบา limit=1)
         ⚠️ ถ้าขอไม่ได้ ให้เป็น null = "ยังตรวจไม่ได้" **ห้ามตีเป็น 0 หรือถือว่าผ่าน** */
      const [res, zres] = await Promise.all([
        fetch('/api/web/core?list=categories'),
        fetch('/api/web/core?list=stock&limit=1').catch(() => null),
      ])
      const j = await res.json()
      if (!res.ok || j?.error) throw new Error(j?.error ?? `HTTP ${res.status}`)
      setD(j)
      const zj = zres ? await zres.json().catch(() => null) : null
      setZort(
        zj && typeof zj.zortTotal === 'number'
          /* 🔴 **ห้าม `Number(x) || 0`** (แก้ 18 ก.ย. 2569) — ท่อไม่ส่งช่องนี้มา ⇒ ได้ 0
             ⇒ ตาข่ายจะบวก "ไม่มีรหัส 0" แล้วประกาศว่าไม่ครบ ทั้งที่ยังไม่รู้จำนวน
             (ไม่รู้ ≠ ศูนย์ · CTO กำชับข้อ 3 ของงานป้ายขอบเขต) */
          ? {
            zortTotal: zj.zortTotal,
            noSkuInZort: typeof zj.noSkuInZort === 'number' ? zj.noSkuInZort : undefined,
            zortCountedAt: zj.zortCountedAt,
          }
          : null,
      )
    } catch (e) {
      setD(null) // ไม่โชว์ของค้าง
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  /* ↕️ หัว ชื่อหมวดหมู่ กดเรียงแบบ ZORT (หัวเดียวที่ ZORT เรียงได้ · DOM 21 ต.ค. 2569)
     ท่อเส้นนี้ไม่รับ sort แต่ส่งมา **ครบทุกหมวดในครั้งเดียว** (43 แถว ไม่มี limit) ⇒ เรียงในเครื่องคือเรียงทั้งชุดจริง ไม่ใช่ปุ่มหลอก
     ยังไม่กด = ลำดับเดิมของท่อ (SKU มากก่อน) */
  const [เรียง, setเรียง] = useState<สถานะเรียง>(null)
  const rows = useMemo(() => {
    const all = Array.isArray(d?.rows) ? d!.rows! : []
    const s = q.trim().toLowerCase()
    const กรอง = s ? all.filter((r) => (r.name || '').toLowerCase().includes(s)) : all
    const ทิศ = เรียง?.dir === 'asc' ? 1 : -1
    const ลำดับ = เรียง?.sort !== 'name' ? กรอง
      : [...กรอง].sort((a, b) => ทิศ * String(a.name || '').localeCompare(String(b.name || ''), 'th'))
    // ถังรวมของที่ยังไม่ได้จัดหมวดเป็นแถวที่ ZORT ไม่มี — โหมดเหมือน ZORT ย้ายไปท้ายตาราง ไม่แทรกกลาง
    if (!เหมือนZORT) return ลำดับ
    /* 📐 โหมด ZORT (CEO 1206-063221): แถวที่ไม่อยู่บนจอ ZORT (ถังรวม · onZortScreen false) ไม่แสดง/ไม่นับ
       · ยังไม่กดเรียง = zortId น้อย→มาก (วัดจากภาพ ZORT ว่าตรงลำดับจอสำหรับหมวดไม่ติดดาว — ไม่ใช่ค่าที่ ZORT ประกาศ)
       · หมวดติดดาวที่ ZORT ยกขึ้นบนสุด: API ไม่มีข้อมูลดาว ⇒ ไม่ปักดาว/ไม่ยกกลุ่มเอง (บอกบนจอ) */
    const บนจอ = ลำดับ.filter((r) => r.onZortScreen !== false && !(r.onZortScreen === undefined && r.name?.includes('ยังไม่ได้จัดหมวด')))
    if (เรียง?.sort === 'name') return บนจอ
    return [...บนจอ].sort((a, b) => {
      /* ใบ 1208-181054: มีลำดับจากจอ ZORT (zortOrder) ⇒ ใช้ก่อน · ไม่มี = ต่อท้ายตาม zortId เดิม */
      const oa = typeof a.zortOrder === 'number' ? a.zortOrder : null, ob = typeof b.zortOrder === 'number' ? b.zortOrder : null
      if (oa !== null || ob !== null) { if (oa === null) return 1; if (ob === null) return -1; if (oa !== ob) return oa - ob }
      const x = Number(a.zortId), y = Number(b.zortId)
      if (Number.isFinite(x) && Number.isFinite(y)) return x - y
      return Number.isFinite(x) ? -1 : Number.isFinite(y) ? 1 : 0
    })
  }, [d, q, เรียง])
  /* 📐 โหมด ZORT: ZORT แบ่งหน้า 20 แถว + ปุ่มเลขหน้า (DOM /Product/Categorylist 1 ธ.ค.: 42 รายการ · หน้า 1 2 3)
     ข้อมูลทั้งชุดอยู่ในมือแล้ว ⇒ แบ่งหน้าในจอ · การเรียง/ค้นยังคิดบนทั้งชุดเหมือนเดิม */
  const [หน้าZ, setหน้าZ] = useState(0)
  const [ต่อหน้าZ, setต่อหน้าZ] = useState(20)
  useEffect(() => { setหน้าZ(0) }, [q, basis, เรียง, rows.length])
  const แถวบนจอ = เหมือนZORT ? rows.slice(หน้าZ, หน้าZ + ต่อหน้าZ) : rows
  /* ติ๊กเลือกทั้งหน้า = เฉพาะแถวที่เห็นในหน้านี้ (ผู้ตรวจ 07:06 P2) */
  const เลือก = useRowPick(แถวบนจอ, (r) => String(r.name ?? ''), d)
  const { msg: copyMsg, copy: คัดลอก } = useCopyList()

  const onhandOf = (r: Row) => (
    basis === 'zort' ? (r.zortValue ?? undefined)
      : basis === 'cost' ? r.onhand_value : r.onhand_value_sell
  )
  const availOf = (r: Row) => (
    basis === 'zort' ? (r.zortAvailable ?? undefined)
      : basis === 'cost' ? r.available_value : r.available_value_sell
  )

  /** สีของตัวเลขมูลค่าใน ZORT — **ไม่ใช่แดงตลอดอย่างที่เราเคยทำ**
   *  ฝั่งเซิร์ฟเวอร์อ่านค่าสีจาก DOM ของ ZORT จริงมาให้ ตรงกัน 10/10 แถว:
   *    เขียว rgb(19,175,130) เมื่อ **คงเหลือ = พร้อมขาย** (รวมกรณี 0/0)
   *    แดง  rgb(242,87,87)  เมื่อ **ต่างกัน** = มีของถูกจองไว้ในออเดอร์ที่ยังไม่ตัด
   *  ⚠️ สีจึงมีความหมาย ไม่ใช่ของตกแต่ง — ทำแดงหมดคือทิ้งข้อมูลไปหนึ่งชั้น */
  const val = (n?: number, same?: boolean) => {
    if (typeof n !== 'number') return <span className="text-gray-300">—</span>
    return <span className={เหมือนZORT ? "font-semibold font-['Lato','Boon',sans-serif]" : undefined} style={{ color: same ? ZORT_GREEN : ZORT_RED }}>{fmtMoney(n)}</span>  // ZORT: Lato 600 (computed style 1 ธ.ค.)
  }

  /** วันคัดมูลค่าแบบจอ ZORT "25 ธ.ค. 2026 19:29" (ปี ค.ศ. · เวลาไทย) — c19 31 ธ.ค. แบบเดียวกับ /core/branches
   *  ✅ แปลงเวลาได้: ค่ามาจาก category_values.at ที่ท่อเขียนด้วย datetime('now') ของ SQLite = UTC เสมอ (core-products.mjs)
   *  อ่านไม่ออก = ใช้ thaiDate เดิม (ไม่เดาเวลา) */
  const วันคัดแบบZORT = (raw?: string) => {
    const t0 = parseUtc(raw)
    if (!t0) return thaiDate(raw)
    const t = new Date(t0.getTime() + 7 * 3600e3), iso = t.toISOString()
    return `${thaiDate(iso.slice(0, 10)).replace(/\d{4}$/, String(t.getUTCFullYear()))} ${iso.slice(11, 16)}`
  }

  // แถวพิเศษที่ ZORT ไม่มี — สินค้าที่ยังไม่ได้จัดหมวดในระบบเขา
  const extraBucket = rows.some((r) => r.name?.includes('ยังไม่ได้จัดหมวด'))
  const totalSkus = rows.reduce((a, r) => a + (Number(r.skus) || 0), 0)
  const totalOnhand = rows.reduce((a, r) => a + (Number(onhandOf(r)) || 0), 0)
  /* 🔴 **ตัวนับนี้เคยอยู่ผิดที่มาตลอด** (แก้ 5 ก.ย. 2569)
     เดิมนับ `r.zort === false` ที่จอนี้เพื่อบอกว่า "หมวดไหนเดาจากชื่อสินค้า"
     แต่จอนี้ไม่มีการเดาเลยสักหมวด — ทุกแถวมาจากคอลัมน์ category ในทะเบียนสินค้า ZORT
     แถวเดียวที่ `zort === false` คือ **ถังรวมของที่ยังไม่ได้จัดหมวด** ซึ่งคนละความหมาย
     ⇒ ตัวนับ "หมวดที่จัดให้เอง" ตัวจริงอยู่ที่จอ POS (`list=poscats` · 15 จาก 57 หมวด)
        ย้ายไปติดจุดไว้ที่นั่นแล้ว
     ⇒ ที่นี่แสดง `zortNote` จากท่อแทน ซึ่งอธิบายที่มาของทั้งจอในประโยคเดียว */
  const notFromZort = rows.filter((r) => r.zort === false).length
  /** ⓘ บนแถวหัวจอ (CEO 02:37): สรุปรวม + หมายเหตุของเรา — กดแล้วกางที่เดิม · ⚠️ คำเตือนไม่ครบยังโชว์เองเสมอ */
  const [ดูสรุป, setดูสรุป] = useState(false)
  /* คำเตือนนับจากทั้งชุดก่อนกรองคำค้น (ผู้ตรวจ 09:08 — totalSkus บวกจากแถวที่กรองแล้ว พิมพ์ค้นจะกลายเป็น 'ไม่ครบ' ปลอม) */
  /* แถวไหนท่อไม่ส่ง skus ⇒ ผลบวกไม่รู้ (null → ตาข่ายขึ้น "ตรวจไม่ได้") ห้ามนับเป็น 0 แล้วขึ้นไม่ครบ/ครบผิด ๆ */
  const แถวนับรหัส = Array.isArray(d?.rows) ? d!.rows! : []
  const skuทั้งชุด = แถวนับรหัส.every((r) => typeof r.skus === 'number' && Number.isFinite(r.skus)) ? แถวนับรหัส.reduce((a, r) => a + r.skus, 0) : null
  const ครอบไม่ครบ = categoryCoverage({ sumSkus: skuทั้งชุด, zortTotal: zort?.zortTotal, noSkuInZort: zort?.noSkuInZort }).state === 'gap'
  /* คำเตือนในกล่องสรุปต้องโชว์เองทุกแบบ (ผู้ตรวจ 07:06 P2): ไม่ครบ · ตรวจไม่ได้ · มีแถวไม่ได้มาจาก ZORT · ท่อไม่บอกจำนวนหมวด */
  const covState = categoryCoverage({ sumSkus: skuทั้งชุด, zortTotal: zort?.zortTotal, noSkuInZort: zort?.noSkuInZort }).state
  /* นับจากแถวทั้งชุดก่อนกรองคำค้น (ผู้ตรวจ 07:37 P2) — พิมพ์ค้นแล้วกล่องต้องไม่กางเองเพราะแถวน้อยลง */
  const แถวทั้งชุด = Array.isArray(d?.rows) ? d!.rows! : []
  /* 📐 โหมด ZORT (ส้ม live12 แถว 34 · แบบเดียวกับจอสินค้า CEO 07:27): คำเตือนนับขึ้นปุ่ม ⓘ สีเหลือง (เห็นโดยไม่กด)
     แล้วค่อยกางเมื่อกด ⇒ ไม่ดันตารางลงเองอีก · ถังรวม "(ยังไม่ได้จัดหมวด)" ไม่นับเป็นคำเตือน
     เพราะมีแถวนี้ทุกครั้ง (zort=false · 42 หมวด + 1 ถัง) และหัวจอบอกไว้แล้ว "(+1 กลุ่มที่ยังไม่ได้จัดหมวด)"
     — เดิมสองเงื่อนไขนี้จริงตลอด ⇒ กล่องสรุปกางเองทุกครั้งในโหมด ZORT */
  const เป็นถังรวม = (r: Row) => r.zort === false && r.onZortScreen === false && (r.zortId == null)
  const ไม่ได้มาจากZORTจริง = แถวทั้งชุด.filter((r) => r.zort === false && !เป็นถังรวม(r)).length
  const หมวดจริงทั้งชุด = แถวทั้งชุด.filter((r) => !เป็นถังรวม(r)).length
  const จำนวนเตือนZ = [ครอบไม่ครบ, covState === 'unknown', ไม่ได้มาจากZORTจริง > 0,
    d != null && typeof d.categories !== 'number',
    d != null && typeof d.categories === 'number' && d.categories !== หมวดจริงทั้งชุด].filter(Boolean).length
  const โชว์สรุป = เหมือนZORT ? ดูสรุป : true

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "md:pr-[39px]" : ""}`}>{/* 29 ธ.ค. ภาพ ZORT z2812b/z34: หัวจอ/แถบข้อมูล/ตาราง/เลขหน้าจบขวา x1395 (ของเราจบ 1410) — แบบเดียวกับ /core/bundles */}
      <PageHead
        title="หมวดหมู่"
        summary={
          /* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" — กล่องแดงข้างล่างบอกว่าพังแล้ว
             แต่หัวจอยังบอกว่ากำลังโหลด ⇒ คนรอต่อไปเรื่อย ๆ โดยไม่รู้ว่าจบแล้ว
             (เจอด้วยการเปิดจอตอนดึงข้อมูลไม่ได้ 6 ก.ย. 2569 — อ่านโค้ดแล้วไม่เห็น
              เพราะสองข้อความอยู่คนละที่ในไฟล์ และแต่ละอันถูกของมันเอง) */
          error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง') :
          d
            ? (
              <>
                {/* ⚠️ **หัวจอต้องนับให้ตรงกับจำนวนแถวที่เห็น** — เดิมเขียน "42 รายการ"
                    แต่ในตารางมี 43 แถว เพราะมีกลุ่ม "(ยังไม่ได้จัดหมวดใน ZORT)" 139 SKU
                    ซึ่ง **ถูกต้องที่จะมี** (เป็นของจริงที่ ZORT ซ่อนไว้) แต่คนนับแล้วงง
                    ⇒ เขียนแยกให้ชัด · คง "42" ไว้เพราะนั่นคือเลขที่คนเอาไปเทียบกับ ZORT */}
                {/* 📐 โหมดเหมือน ZORT: รูปคำ จำนวน N รายการ แบบ ZORT · กลุ่มที่ยังไม่ได้จัดหมวด **ยังเห็นบนบรรทัด** (ตัวเทาเล็ก) — หัวจอต้องอธิบายแถวที่ 43 ได้ */}
                จำนวน {typeof d.categories === 'number' ? fmtNum(d.categories) : 'ไม่รู้ (ท่อไม่ได้ส่งมา)'} {เหมือนZORT ? 'รายการ' : 'หมวด'}
                {extraBucket && (เหมือนZORT
                  ? <span className="zort-note-inline text-[13px] text-gray-400"> (+1 กลุ่มที่ยังไม่ได้จัดหมวด)</span>
                  : <> + 1 กลุ่มที่ยังไม่ได้จัดหมวด</>)}
              </>
            )
            : 'กำลังโหลด…'
        }
        actions={
          <>
            {เหมือนZORT && d && <button type="button" onClick={() => setดูสรุป((v) => !v)} aria-expanded={ดูสรุป} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37" className={`mr-2 text-[12.5px] hover:underline ${จำนวนเตือนZ > 0 ? 'text-amber-800 font-semibold' : 'text-gray-500'}`}>{จำนวนเตือนZ > 0 ? `⚠️ ⓘ คำเตือน ${จำนวนเตือนZ} ข้อ` : 'ⓘ สรุปรวมและหมายเหตุ'}</button>}
            {/* 🔁 ปุ่ม "รีเฟรช" บนหัวจอเอาออก 16 ต.ค. 2569 — ZORT ไม่มี (อ่านจอ ZORT รายการนี้) */}
            {/* ZORT มีสองปุ่มนี้ — พาไปหน้าที่บอกว่ายังไม่ได้ทำ ไม่ทำปุ่มหลอก */}
            {/* 🔴 **ถอดปุ่ม "นำเข้าไฟล์ (Excel)" ออก** (15 ก.ย. 2569)
                เดิมชี้ไป `?kind=product` ทั้งที่จอนี้แสดงหมวดหมู่ ไม่ใช่สินค้า
                ⇒ คนกดเพราะอยากนำเข้าหมวดหมู่ แต่ไปโผล่หน้านำเข้า**สินค้า** ซึ่งคอลัมน์คนละชุด
                ⇒ ปุ่มที่กดแล้วเกิดอะไรขึ้นจริงแต่ไม่ใช่สิ่งที่คนตั้งใจ **หลอกกว่าปุ่มที่กดแล้วเงียบ**
                ⇒ หน้านำเข้ายังไม่รับชนิดนี้ ⇒ ไม่มีปุ่ม (ฝั่งท่อกำชับ: ชนิดที่ยังไม่รับ อย่าให้ปุ่มโผล่) */}
            <NoImportButton ของ="หมวดหมู่" ป๊อปอัป={{ title: 'นำเข้าหมวดหมู่', fields: นำเข้าไฟล์เดียว }} />
            <ZortPopupLink คีย์="category" href="/core/soon/category-add">เพิ่มหมวดหมู่</ZortPopupLink>
          </>
        }
      />

      {/* 📐 โหมดเหมือน ZORT: ระยะช่องค้นหาเดียวกับ SearchRow ร่วม (pt-1 mb-5) */}
      <div className={เหมือนZORT ? 'pt-1 mb-5 relative max-w-[400px]' : 'mb-3'}>
        {/* 📐 โหมดเหมือน ZORT: แว่นเส้นในช่องค้นหาแบบจออื่น (วาดเอง) */}
        {เหมือนZORT && (
          /* 29 ธ.ค.: ขนาด/ตำแหน่งเดียวกับแว่นใน SearchRow ร่วม (components/zort) — ภาพ z34 แว่น ZORT เริ่ม x250 ของเดิม 246 */
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#868e96" strokeWidth={1.4} strokeLinecap="round"
            className="absolute left-4 top-[calc(50%+2px)] -translate-y-1/2 pointer-events-none"><circle cx={7} cy={7} r={5.5} /><path d="M11 11l4 4" /></svg>
        )}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ค้นหา"
          aria-label="ค้นหาหมวดหมู่"
          className={`w-full max-w-[400px] h-10 text-[14px] text-[#3e3e3e] border border-[#adb5bd] rounded-[24px] ${เหมือนZORT ? 'pl-[42px] pr-4' : 'px-4'} py-2 outline-none focus:border-[#868e96]`}
        />
      </div>

      {error && <ErrorBox title="ดึงหมวดหมู่ไม่ได้">{error}</ErrorBox>}
      {loading && !d && <LoadingState />}

      {d && (
        <>
          {/* แถบเทาบอกที่มาของมูลค่า — ZORT มีแถบนี้พร้อมปุ่มอัพเดทมุมขวา */}
          {/* 📐 โหมดเหมือน ZORT — วัด DOM /Product/Categorylist 18 ต.ค. 2569: กล่องขาว p-3 ขอบมน 6 มีเงา · ตัวหนังสือ Boon 16 #3e3e3e
              (เนื้อความ + ปุ่มสลับของเราคงเดิม ตามที่เจ้าของร้านเลือก) */}
          <div className={เหมือนZORT
            ? 'bg-white shadow rounded-[6px] p-3 mb-5 min-h-[56px] flex flex-wrap items-center gap-3'
            : 'bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mb-3 flex flex-wrap items-center gap-3'}>
            <p className={`${เหมือนZORT ? 'text-[16px] text-[#3e3e3e]' : 'text-[12.5px] text-gray-700'} min-w-0 flex-1`}>
              มูลค่าสินค้าคงเหลือ, มูลค่าสินค้าพร้อมขาย
              {/* 📐 โหมดเหมือน ZORT: กล่องนี้ของ ZORT บรรทัดเดียว ⇒ "คิดจาก…" ย้ายเข้า ⓘ (ปุ่มสลับที่เลือกอยู่บอกฐานอยู่แล้ว) */}
              {!เหมือนZORT && <>{' '}· คิดจาก
              <b>
                {basis === 'zort' ? 'ต้นทุนเฉลี่ยถ่วงน้ำหนัก (คัดมาจากจอ ZORT)'
                  : basis === 'cost' ? 'ราคาซื้อในทะเบียนสินค้า' : 'ราคาขาย'}
              </b></>}
              {/* ⚠️ ค่าที่คัดมาต้องโชว์วันที่คัดเสมอ — ไม่งั้นคนอ่านนึกว่าเป็นค่าสด
                  ซื้อของเข้าใหม่แล้วเลขนี้จะเก่าทันทีโดยไม่มีอะไรฟ้อง */}
              {/* 🔴 **เดิมโชว์ค่าดิบ `2026-09-15 18:09:12`** — ปี ค.ศ. บนจอที่ทั้งร้านอ่าน พ.ศ.
                  (โรคเดียวกับที่แก้ไปแล้วในจอใบสั่งซื้อ 14 ก.ย. 2569 · คลาส "ค่าดิบจากท่อขึ้นจอ")
                  ⚠️ **ไม่แปลงเวลา** เพราะชื่อฟิลด์ไม่ได้บอกโซนเวลา (`zortCollectedAt` ไม่ลงท้าย `Utc`)
                     แปลงมั่วจะเลื่อนไป 7 ชั่วโมง ⇒ โชว์แค่วันที่ (ปลอดภัยกับทุกโซน)
                     และเก็บค่าดิบไว้ใน tooltip ให้ตรวจย้อนได้ · ขอฝั่งท่อเปลี่ยนชื่อเป็น `…AtUtc` แล้ว */}
              {basis === 'zort' && d.zortCollectedAt && (
                เหมือนZORT
                  /* 📐 ZORT: "วันที่อัพเดทล่าสุด: <วัน>" (CEO 06:37 ส่วนอื่นของกล่องทำตาม ZORT) — วันของเรา = วันที่คัดค่ามาจาก ZORT (บอกใน title) */
                  ? <span title={`วันที่คัดค่าชุดนี้มาจาก ZORT (เวลาไทย) · ค่าที่ท่อส่งมา: ${d.zortCollectedAt} UTC (ท่อเขียนด้วย datetime('now') ของ SQLite)`}>
                      {' '}วันที่อัพเดทล่าสุด: <span data-zone-ink="1" data-zone="วันที่คัดค่ามา (คนละวันกับภาพ ZORT)">{วันคัดแบบZORT(d.zortCollectedAt)}</span>
                    </span>
                  : <span className="text-gray-500" title={`ค่าที่ท่อส่งมา: ${d.zortCollectedAt} (ยังไม่ระบุโซนเวลา)`}>
                      {' '}· คัดมาเมื่อ {thaiDate(d.zortCollectedAt)}
                    </span>
              )}
              {/* ⚠️ ZORT เขียน "วันที่อัพเดทล่าสุด: 2 ก.ย. 2026 08:33" ตรงนี้ + ปุ่มอัพเดท
                  ของเราไม่มีเวลานั้นให้แสดง เพราะเลขคิดสดจากทะเบียนสินค้าในคลังเงาทุกครั้งที่เปิดจอ
                  ⇒ เขียนความจริงแทนการใส่เวลาปลอมให้หน้าตาเหมือน */}
              {/* ✅ **เจ้าของร้านเลือกเองแล้ว 3 ก.ย. 2569: เก็บปุ่มสลับของเราไว้**
                  ZORT ตรงนี้เป็น "วันที่อัพเดทล่าสุด + ปุ่มอัพเดท" — เป็นข้อยกเว้นของกฎ
                  "เหมือน 100%" ที่เจ้าของร้านสั่งเอง (กรณีเดียวกับจอการเงินที่เขาให้เก็บของเราไว้)
                  ⚠️ ห้ามเปลี่ยนกลับให้เหมือน ZORT โดยไม่ถามเขาก่อน */}
              {/* 🎯 โหมดเหมือน ZORT: ZORT การ์ดนี้บรรทัดเดียว ⇒ คำอธิบายย้ายเป็น ⓘ (ปุ่มสลับยังอยู่ตามที่เจ้าของร้านเลือก) */}
              {เหมือนZORT && <span className="text-gray-400 cursor-help" title={(basis === 'zort' && d.matchesZort ? `✅ ตัวเลขชุดนี้ตรงกับ ZORT${typeof d.zortTotalValue === 'number' ? ` · รวมทุกหมวด ${fmtMoney(d.zortTotalValue)} บาท` : ''}${d.zortCollectedAt ? ` · คัดเมื่อ ${thaiDate(d.zortCollectedAt)}` : ''}\n⚠️ เป็นค่าที่คัดมา ไม่ใช่คิดเอง — ซื้อของเข้าใหม่แล้วเลขนี้จะเก่าจนกว่าจะคัดใหม่ · หมวด (ยังไม่ได้จัดหมวดใน ZORT) ไม่มีค่าคัดมา\n⚠️ ราคาซื้อในทะเบียนของเราต่ำกว่าต้นทุนจริง 2-3 เท่า ⇒ ดู ตามต้นทุน ได้ แต่อย่าเอาไปใช้กับบัญชี\n\n` : '') + `คิดจาก${basis === 'zort' ? 'ต้นทุนเฉลี่ยถ่วงน้ำหนัก (คัดมาจากจอ ZORT)' : basis === 'cost' ? 'ราคาซื้อในทะเบียนสินค้า' : 'ราคาขาย'} · `+"คิดสดจากทะเบียนสินค้าในคลังเงาทุกครั้งที่เปิดจอ — ไม่ใช่ภาพถ่ายสต็อกรายวัน จึงไม่มี วันที่อัพเดทล่าสุด แบบ ZORT · ปุ่มสลับวิธีคิดมูลค่าเป็นของเราเอง (เจ้าของร้านเลือกให้เก็บไว้ เพราะต้นทุนกับราคาขายต่างกันหลักสิบล้าน)"}> ⓘ</span>}
              {!เหมือนZORT && <span className="block text-[11.5px] text-gray-500 mt-0.5">
                คิดสดจากทะเบียนสินค้าในคลังเงาทุกครั้งที่เปิดจอ — ไม่ใช่ภาพถ่ายสต็อกรายวัน
                จึงไม่มี &quot;วันที่อัพเดทล่าสุด&quot; แบบ ZORT · ปุ่มสลับวิธีคิดมูลค่าเป็นของเราเอง
                (เจ้าของร้านเลือกให้เก็บไว้ เพราะต้นทุนกับราคาขายต่างกันหลักสิบล้าน)
              </span>}
            </p>
            {/* 📱 ปุ่มสลับวิธีคิดมูลค่าสามปุ่มกว้างเกินจอ 375 (หน้ากว้าง 391 · 21 ต.ค. 2569) ⇒ ตัดบรรทัดได้ ไม่ล้นจอ */}
            {/* CEO 06:37: คำสั่งเจ้าของร้าน 3 ก.ย. ชนะกติกา ⓘ — คงปุ่มไว้ตามเดิม โซนเฉพาะกลุ่มปุ่ม */}
            <div data-zone="ปุ่มฐานมูลค่า 3 แบบ — เจ้าของร้านสั่งเก็บ 3 ก.ย. 2569" className="flex flex-wrap items-center gap-1.5 max-w-full">
              <button
                onClick={() => setBasis('zort')}
                className={`text-[12.5px] rounded-full px-3 py-1 border ${
                  basis === 'zort' ? 'bg-white border-gray-400 text-gray-800 font-semibold' : 'border-transparent text-gray-500'
                }`} aria-pressed={basis === 'zort'}
              >
                ต้นทุนเฉลี่ย (ตรงกับ ZORT)
              </button>
              <button
                onClick={() => setBasis('cost')}
                className={`text-[12.5px] rounded-full px-3 py-1 border ${
                  basis === 'cost' ? 'bg-white border-gray-400 text-gray-800 font-semibold' : 'border-transparent text-gray-500'
                }`} aria-pressed={basis === 'cost'}
              >
                ตามต้นทุน
              </button>
              <button
                onClick={() => setBasis('sell')}
                className={`text-[12.5px] rounded-full px-3 py-1 border ${
                  basis === 'sell' ? 'bg-white border-gray-400 text-gray-800 font-semibold' : 'border-transparent text-gray-500'
                }`} aria-pressed={basis === 'sell'}
              >
                ตามราคาขาย
              </button>
            </div>
          </div>

          {/* ⚠️ ข้อความนี้ห้ามถอด — ตัวเลขหน้าตาเหมือน ZORT แต่คิดคนละวิธี
              ไม่บอก = คนเอาไปเทียบแล้วเชื่อว่าตรงกัน ทั้งที่ต่างกันหลักแสน */}
          {/* 🎯 โหมดเหมือน ZORT: กล่องเขียว 3 บรรทัด ⇒ บรรทัดเดียว ข้อความยืนยันยังอยู่บนจอ · คำเตือนสองข้อใน title (ไม่ถอด) */}
          {/* 📐 โหมดเหมือน ZORT (19 ต.ค. 2569 บ่าย): บรรทัดนี้ย้ายเข้า ⓘ ของกล่องข้างบน — ไม่ดันตารางลง
               (คำเตือนสองข้อเดิมก็อยู่ใน title อยู่แล้ว ⇒ เห็นได้เท่าเดิม · "ตรงกับ ZORT" + ยอดรวม + วันคัด ไปอยู่ใน title เดียวกัน) */}
          {!เหมือนZORT && basis === 'zort' && d.matchesZort && (
            <div className="text-[12.5px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
              ✅ <b>ตัวเลขชุดนี้ตรงกับ ZORT</b> — เป็นต้นทุนเฉลี่ยถ่วงน้ำหนักที่<b>คัดมาจากจอ ZORT</b>
              {typeof d.zortTotalValue === 'number' && <> · รวมทุกหมวด <b>{fmtMoney(d.zortTotalValue)}</b> บาท</>}
              {d.zortCollectedAt && (
                <span title={`ค่าที่ท่อส่งมา: ${d.zortCollectedAt} (ยังไม่ระบุโซนเวลา)`}>
                  {' '}· คัดเมื่อ {thaiDate(d.zortCollectedAt)}
                </span>
              )}
              <br />
              ⚠️ <b>เป็นค่าที่คัดมา ไม่ใช่คิดเอง</b> — ซื้อของเข้าใหม่แล้วเลขนี้จะเก่าจนกว่าจะคัดใหม่
              {' '}(ปีนี้มีใบซื้อใบเดียว 10 มี.ค. จึงแทบไม่ขยับ) · หมวด
              {' '}<b>&quot;(ยังไม่ได้จัดหมวดใน ZORT)&quot;</b> ไม่มีค่าคัดมา เพราะ ZORT ไม่มีแถวนั้น
              <br />
              ⚠️ <b>ราคาซื้อในทะเบียนของเราต่ำกว่าต้นทุนจริง 2-3 เท่า</b> (อะไหล่ 7800 Turbo:
              เรา ฿236,399 · ZORT ฿750,957) ⇒ กดดู &quot;ตามต้นทุน&quot; ได้ แต่<b>อย่าเอาไปใช้กับบัญชี</b>
            </div>
          )}

          {basis !== 'zort' && d.matchesZort === false && (
            <div className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
              ⚠️ <b>มูลค่ายังเทียบกับ ZORT ตรง ๆ ไม่ได้</b> — ZORT ใช้ต้นทุนถัวเฉลี่ยเคลื่อนที่
              ซึ่งคิดจากประวัติการซื้อทุกครั้ง ส่วนเรามีแค่ราคาซื้อตั้งต้นในทะเบียนสินค้า
              ⇒ ใช้ดู<b>สัดส่วนระหว่างหมวด</b>ได้ แต่อย่าเอาตัวเลขไปเทียบกับ ZORT ทีละบาท
              {typeof d.noCost === 'number' && d.noCost > 0 && (
                <> · มีสินค้า <b>{fmtNum(d.noCost)}</b> ตัวที่ยังไม่ได้กรอกราคาซื้อ จึงคิดเป็น 0</>
              )}
            </div>
          )}

          <div className={เหมือนZORT ? '[&_tbody_tr]:!h-[41.16px]' : 'contents'}>{/* 30 ธ.ค. c6 (ภาพ z2812b/z34): แถวลาย ZORT 386→1127 = 20 แถว 345→1168 ≈ 41.16 ต่อแถว · TableWrap บังคับ 41.3 ⇒ ท้ายตารางเลื่อน +2–3px — เฉพาะจอนี้ แบบ /core/transfers */}
          <TableWrap>
            <table className="w-full min-w-[720px]">
              {/* 🔃 ช่องที่ **จอ ZORT กดเรียงได้** (วัดจอจริง 16 ก.ย. 2569) — ของเรายังเรียงไม่ได้
                  เพราะท่อเมิน `sort` ⇒ ติด tooltip บอก ไม่ทำปุ่มหลอก · ติดเฉพาะช่องที่วัดมาแล้ว */}
              <thead className="bg-white border-b border-gray-200">
                <tr>
                  {/* ☑️ ZORT ขึ้นต้นตารางด้วยช่องติ๊ก (ภาพ /Product/Categorylist) — คำสั่งชุดของ ZORT เขียนกลับ ⇒ เราคัดลอกชื่อหมวดได้อย่างเดียว */}
                  {/* c19 31 ธ.ค. (ส้ม ภาพ ZORT m1720/z34): ช่องติ๊ก ZORT x264–276 หัวชื่อเริ่ม x320 (ภาพ z2812b 28 ธ.ค. ยัง x238/268) ⇒ ช่องติ๊กรวม 81 = 29 + 52 · ชื่อ 448→396 (คอลัมน์ขวา 699/874/1107 ตรงกันอยู่แล้ว) */}
                  {เหมือนZORT && <th className={TH_CHECK} style={กว้างช่องติ๊ก(81)}><RowCheck label="เลือกทั้งหน้า" checked={เลือก.ติ๊กทั้งหน้า} indeterminate={เลือก.ติ๊กบางส่วน} onChange={เลือก.ทั้งหน้า} /></th>}
                  {/* 📏 DOM ZORT /Product/Categorylist ที่ 1440 (1 ธ.ค.): ☐29 · ชื่อ 448 · SKU 175 · มูลค่า 233 · 233 · ⋮ 47 */}
                  <th className={TH_KANIT} style={กว้างZ(เหมือนZORT ? 396 : 448)}><SortHead label="ชื่อหมวดหมู่" field="name" firstDir="asc" current={เรียง} supported={Array.isArray(d?.rows)} onSort={setเรียง} fallbackTitle="กำลังโหลดรายชื่อหมวด — เรียงได้เมื่อโหลดครบ" /></th>
                  <th className={THR_KANIT} style={กว้างZ(175)}>จำนวน SKU</th>
                  <th className={THR_KANIT} style={กว้างZ(233)}>มูลค่าสินค้าคงเหลือ</th>
                  <th className={THR_KANIT} style={กว้างZ(233)}>มูลค่าสินค้าพร้อมขาย</th>
                  <th className={TH_KANIT} style={{ width: เหมือนZORT ? 47 : 90 }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  q
                    ? <EmptyState cols={เหมือนZORT ? 6 : 5} icon="🔍" title="ไม่พบหมวดหมู่ที่ค้นหา" detail="ลองพิมพ์คำสั้นลง" />
                    : <EmptyState cols={เหมือนZORT ? 6 : 5} icon="🗂️" title="ยังไม่มีหมวดหมู่"
                        detail="หมวดหมู่ดึงมาจาก ZORT — เพิ่มหมวดที่ ZORT แล้วรอบซิงก์ถัดไปจะเข้ามาเอง" />
                )}
                {แถวบนจอ.map((r) => (
                  <tr key={r.name} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                    {เหมือนZORT && <td className={TD_CHECK}><RowCheck label={`เลือก ${r.name ?? ''}`} checked={เลือก.เลือกอยู่(r)} onChange={(v) => เลือก.สลับ(r, v)} /></td>}
                    <td className={TD}>
                      {/* กดชื่อหมวด → จอสินค้ากรองหมวดนั้น (ZORT กดได้ ของเราต้องกดได้ —
                          เจ้าของร้านจับได้ 8 ก.ย. 2569 · ท่อรับ &category= จับคู่ตรงตัวแล้ว 66d2c0f
                          รวมแถวพิเศษ '(ยังไม่ได้จัดหมวดใน ZORT)' ด้วย — ท่อรู้จักค่านี้) */}
                      {/* 29 ธ.ค. c6 (วัดพิกเซลภาพ z2812b/z34): ดาว ZORT 15×15 เหลือง #ffff00 ขอบเทา #808080 · ชื่อเริ่มห่างดาว 6px
                          (เดิมเป็นอักษร ★ ส้ม 9px ⇒ ชื่อเลื่อนซ้าย 2px ทุกแถวที่ติดดาว) · วาดเองจากรูปทรงพื้นฐาน */}
                      {เหมือนZORT && r.favorite === true && (
                        <span className="inline-block mr-[3px] align-[-1px]" title="หมวดโปรด (อ่านจากจอ ZORT)" aria-label="หมวดโปรด">
                          <svg aria-hidden width="15" height="15" viewBox="0 0 15 15" className="block">
                            <path d="M7.50 0.40L9.44 5.33L14.73 5.65L10.64 9.02L11.97 14.15L7.50 11.30L3.03 14.15L4.36 9.02L0.27 5.65L5.56 5.33Z" fill="#ffff00" stroke="#808080" strokeWidth="1" strokeLinejoin="round" />
                          </svg>
                        </span>
                      )}
                      <Link href={`/core/stock?category=${encodeURIComponent(r.name ?? '')}`}
                        className={ROW_LINK}>{r.name}</Link>
                      {/* ⚠️ หมวดที่ยัง "เดาจากชื่อสินค้า" ต้องดูออก — ไม่งั้นเข้าใจว่าทุกหมวดมาจาก ZORT */}
                      {r.zort === false && (
                        <span className="ml-1.5 text-[10px] text-gray-600 bg-gray-100 rounded px-1.5 py-0.5">
                          เดาจากชื่อสินค้า
                        </span>
                      )}
                      {Number(r.no_cost) > 0 && (
                        <span className="ml-1.5 text-[10px] text-amber-800 bg-amber-100 rounded px-1.5 py-0.5">
                          ไม่มีราคาซื้อ {fmtNum(Number(r.no_cost) || 0)}
                        </span>
                      )}
                    </td>
                    {/* เลขจำนวน SKU ของ ZORT เป็นสีเขียวเสมอ ไม่ขึ้นกับเงื่อนไขอะไร */}
                    {/* ⚠️ ZORT ส่งจำนวน SKU มาด้วย — ถ้าไม่ตรงกับของเราต้องเห็นทันที
                        ไม่ตรง = กระจกสินค้าขาดหรือเกินในหมวดนั้น ซึ่งเป็นเรื่องใหญ่กว่ามูลค่า */}
                    {/* 📏 ZORT ช่องจำนวน SKU = Lato สีเขียว rgb(19,175,130) (ดูภาพจอคู่กัน 18 ต.ค. 2569)
                        🔴 17 ต.ค. เราถอดสีเขียวออกเพราะวัด getComputedStyle ได้ #3e3e3e — แต่นั่นคือสีของ <td>
                           ZORT ทาสีที่ตัวลูกข้างใน ⇒ วัดผิดชั้น ⇒ คืนสีเขียว */}
                    <td className={`${TDR} font-['Lato','Boon',sans-serif] ${เหมือนZORT ? 'font-semibold' : ''}`} style={{ color: ZORT_GREEN }}>
                      {fmtNum(r.skus)}
                      {typeof r.zortSkus === 'number' && r.zortSkus !== r.skus && (
                        <span className="block text-[10px] text-amber-700" title="จำนวนใน ZORT ไม่ตรงกับคลังเงา">
                          ZORT {fmtNum(r.zortSkus)}
                        </span>
                      )}
                    </td>
                    <td className={TDR}>
                      {basis === 'zort' && r.zortValue == null
                        // ⚠️ ไม่มีค่าคัดมา ≠ มูลค่าศูนย์ — ต้องขีด ห้ามโชว์ 0
                        ? <span className="text-gray-300" title="ZORT ไม่มีหมวดนี้ จึงไม่มีค่าให้คัด">—</span>
                        : val(onhandOf(r), onhandOf(r) === availOf(r))}
                    </td>
                    <td className={TDR}>
                      {basis === 'zort' && r.zortAvailable == null
                        ? <span className="text-gray-300">—</span>
                        : val(availOf(r), onhandOf(r) === availOf(r))}
                    </td>
                    <td className={`${TD} ${เหมือนZORT ? 'text-left' : 'text-right'}`}>
                      {/* 30 ธ.ค. c13: ⋮ ของ ZORT เป็นจุดกลมเข้ม (ภาพ z2812b/z34 คอลัมน์ x1366) ⇒ จุดหนา แบบแถวคลัง/แถวโอน */}
                      <RowMenu จุดหนา
                        items={[
                          // ลำดับตาม ZORT (⋮ หมวดหมู่: ปักหมุด · ดูภาพรวม · แก้ไข · ลบ) — เรามีเฉพาะที่ทำได้จริง
                          { label: 'ดูภาพรวม', onClick: () => router.push(`/core/categories/detail?name=${encodeURIComponent(r.name ?? '')}`) },
                          {
                            label: 'คัดลอกชื่อหมวดหมู่',
                            onClick: () => { navigator.clipboard?.writeText(r.name ?? '').catch(() => {}) },
                          },
                          { label: 'เปิดใน POS', onClick: () => router.push('/core/pos') },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {โชว์สรุป && <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 border-t border-gray-200 bg-white text-[12.5px] text-gray-600">
              <span>
                {/* 🔴 **หัวจอกับท้ายจอต้องไม่พูดเรื่องเดียวกันคนละอย่าง** (เจอตอนกวาดจริง 14 ก.ย. 2569)
                    หัวจอขึ้นว่า "จำนวน ไม่รู้ (ท่อไม่ได้ส่งมา) หมวด" แต่ท้ายจอขึ้น "รวม 1 หมวด"
                    ⇒ คนอ่านเชื่อเลขท้ายจอว่าเป็นจำนวนทั้งหมด ทั้งที่มันคือ "จำนวนแถวที่ดึงมาได้"
                    ⇒ กฎของโปรเจกต์: หมวดที่มีของ N แสดง M ต้องเขียนให้ครบ ห้ามวางเลขคู่กันเฉย ๆ */}
                รวม {fmtNum(rows.length)} หมวด
                {typeof d.categories !== 'number' && (
                  <span className="text-amber-700"> (เท่าที่ดึงมาได้ — ท่อไม่ได้บอกว่าทั้งหมดมีกี่หมวด)</span>
                )}
                {typeof d.categories === 'number' && d.categories !== rows.length && (
                  <span className="text-amber-700"> จาก {fmtNum(d.categories)} หมวดที่ท่อบอกว่ามี</span>
                )}
                {' '}· {fmtNum(totalSkus)} SKU · มูลค่าคงเหลือรวม {fmtMoney(totalOnhand)}
                {/* 🔴 **ตาข่ายเดิมที่เคยอยู่ตรงนี้เป็น tautology — ถอดแล้ว 12 ก.ย. 2569**
                    ของเดิมเทียบ "ผลบวก skus ที่จอบวกเอง" กับ `d.total` ของท่อ
                    และเขียนคอมเมนต์ว่า "ตาข่ายข้ามแหล่ง" ⇒ **แต่ `d.total` ของท่อคือผลบวกของ
                    แถวชุดเดียวกันนั้นเอง** (netlify/lib/pos.mjs: total: rows.reduce(...))
                    ⇒ เอาผลบวกไปเทียบกับผลบวกของตัวเอง = เขียวตลอดกาล ไม่มีวันฟ้องอะไร
                    🔑 และอันตรายกว่าการไม่มีตาข่าย เพราะคนอ่านรอบหน้าเห็นว่า "มีแล้ว"
                       แล้วไม่สร้างของจริง (CEO คัดข้อนี้มาแก้เพราะเหตุนี้ ไม่ใช่เพราะมันเขียว)

                    **ของจริง**: ตัวหารมาจาก ZORT ซึ่งอยู่นอกกองของเรา
                      ผลบวกหมวด (จอบวก) + ตัวที่ ZORT มีแต่ไม่มีรหัส = จำนวนสินค้าที่ ZORT บอก
                    ⚠️ วัดจริงก่อนตั้งเกณฑ์ (12 ก.ย. 2569): 2,672 + 226 = 2,898 ✅ ลงตัวพอดี
                       ⇒ ส่วนต่าง 226 **มีเหตุผล**: สินค้าใน ZORT ที่ไม่มีรหัส เราจับคู่ไม่ได้
                         จึงไม่เคยเข้าคลังเงา (ดูคำอธิบายเต็มใน netlify/lib/core-products.mjs)
                       ⇒ ไม่บังคับให้ "เท่ากันเฉย ๆ" และไม่ตั้งค่าเผื่อลอย ๆ — ยอมรับส่วนต่างนี้
                         **เฉพาะจำนวนที่ ZORT ยืนยันเองว่าไม่มีรหัส** เท่านั้น
                    ⚠️ สินค้าหนึ่งตัวอยู่ได้หมวดเดียว (คอลัมน์ category เดียว) และตัวที่ไม่มีหมวด
                       ถูกนับในถัง "(ยังไม่ได้จัดหมวดใน ZORT)" อยู่แล้ว ⇒ ผลบวกจึงครอบทุกตัวจริง */}
                {(() => {
                  /* 🔑 คิดที่ lib/category-net.ts ที่เดียว แล้วจอแค่เอามาแสดง
                     ⇒ ตัวทดสอบเรียก **ฟังก์ชันตัวเดียวกับที่จอใช้** ไม่ใช่เลียนแบบตรรกะ
                        (บทเรียนเช้าวันเดียวกัน: เทสที่เลียนแบบ เขียวทั้งที่ของพัง) */
                  const cov = categoryCoverage({ sumSkus: skuทั้งชุด, zortTotal: zort?.zortTotal, noSkuInZort: zort?.noSkuInZort })
                  if (cov.state === 'unknown') {
                    /* สามสถานะ: ตรวจได้ · ตรวจไม่ได้ · ไม่ตรง — ห้ามยุบ "ตรวจไม่ได้" เป็น "ผ่าน" */
                    return <span className="text-gray-500"> · ⏳ ยังเทียบกับจำนวนสินค้าใน ZORT ไม่ได้ (ไม่ได้ตัวเลขฝั่ง ZORT มา)</span>
                  }
                  if (cov.state === 'ok') {
                    return (
                      <span className="text-gray-400"> · ✅ ครบตามที่ ZORT มี: {fmtNum(cov.sumSkus)} + {fmtNum(cov.noSkuInZort ?? 0)} (ไม่มีรหัส) = {fmtNum(cov.zortTotal ?? 0)}</span>
                    )
                  }
                  return (
                    <span className="text-amber-700"> · ⚠️ ไม่ครบตามที่ ZORT มี — ผลบวกหมวด {fmtNum(cov.sumSkus)}
                      {' '}+ ไม่มีรหัส {fmtNum(cov.noSkuInZort ?? 0)} ≠ ZORT {fmtNum(cov.zortTotal ?? 0)}
                      {' '}({(cov.gap ?? 0) > 0 ? 'ขาด' : 'เกิน'} {fmtNum(Math.abs(cov.gap ?? 0))} รหัส) — อย่าเพิ่งใช้ตารางนี้ตัดสินใจ</span>
                  )
                })()}
              </span>
              {d.zortNote
                ? <span className="text-gray-400">{d.zortNote}</span>
                : notFromZort > 0 && (
                  <span className="text-gray-400">
                    มี {fmtNum(notFromZort)} แถวที่ไม่ได้มาจากทะเบียนหมวดของ ZORT
                  </span>
                )}
            </div>}
          </TableWrap>
          </div>
          {เหมือนZORT && (
            /* 29 ธ.ค. c6: ปุ่มเลขหน้า ZORT ขอบปุ่มบน y1188 (ภาพ z2812b/z34)
               30 ธ.ค. c6: แถว 41.16 ทำการ์ดตารางสั้นลง 2px ⇒ ห่าง 20 ให้ปุ่มคงที่ 1188 */
            <div className="mt-[20px]">
              <PageNav ผังZORT offset={หน้าZ} perPage={ต่อหน้าZ} total={rows.length} rowsOnPage={แถวบนจอ.length}
                onGo={(off) => setหน้าZ(Math.max(0, off))} onPerPage={(n) => { setต่อหน้าZ(n); setหน้าZ(0) }} />
            </div>
          )}
          {เลือก.ที่เลือก.length > 0 && (
            <BulkBar>
              <b>เลือก {เลือก.ที่เลือก.length.toLocaleString('th-TH')} หมวด</b>
              <CopyBtn label="คัดลอกชื่อหมวด" values={เลือก.ที่เลือก.map((r) => String(r.name ?? '')).filter(Boolean)} onCopy={(v) => { void คัดลอก(v, 'หมวด') }} emptyWhy="ไม่มีชื่อหมวด" />
              <button type="button" onClick={เลือก.ล้าง} className="text-blue-600 hover:underline">ล้างที่เลือก</button>
              {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
              <span className="text-gray-500 basis-full">⚠️ คำสั่งชุดของ ZORT (ปักหมุด · ลบ) เขียนกลับไปที่ ZORT — ของเรายังทำไม่ได้</span>
            </BulkBar>
          )}

          {/* 📤 ผัง ZORT: "Export to Excel ▾" อยู่ใต้ตาราง ชิดซ้าย (อ่านจอ ZORT รายการนี้) · โหมด ZORT ห่างตัวแบ่งหน้า 24 + ท้าย 5 (ภาพ 29 พ.ย.) */}
          <div className={`${เหมือนZORT ? 'mt-[24px] mb-[5px]' : 'mt-3'} flex items-center gap-2`}>
            {/* 📤 ZORT มี "Export to Excel" ที่จอนี้ (อ่านจากจอจริง 15 ก.ย. 2569: `exportfile()`)
                ⇒ ใช้ปุ่มกลางตัวเดิม ไม่เขียนตัวส่งออกใหม่
                🔴 **ไฟล์ต้องบอกว่าคิดมูลค่าจากฐานไหน และคัดมาเมื่อไหร่**
                   เพราะจอนี้สลับฐานได้ 3 แบบ (ต้นทุนเฉลี่ยจาก ZORT · ราคาซื้อ · ราคาขาย)
                   และต่างกันหลักสิบล้าน ⇒ ไฟล์ที่ไม่บอกฐาน = เลขที่เทียบกับใครไม่ได้
                   (วัดเอง 15 ก.ย.: ราคาซื้อ 10.69 ล้าน · ต้นทุนเฉลี่ยของ ZORT 16.06 ล้าน · ราคาขาย 26.48 ล้าน)
                ⚠️ จอนี้ท่อส่งหมวดมาครบในคำขอเดียว (ไม่แบ่งหน้า) ⇒ fetchPage คืนทั้งชุดที่ offset 0
                   และ **ส่งออกตามคำค้นที่กรองอยู่บนจอ** ไม่ใช่ทั้งชุดเสมอ */}
            <ExportButton
              label="📗 Export to Excel"
              disabled={loading || !d}
              spec={{
                filename: 'หมวดหมู่สินค้า',
                scope: `คิดมูลค่าจาก${basis === 'zort' ? 'ต้นทุนเฉลี่ย ZORT' : basis === 'cost' ? 'ราคาซื้อ' : 'ราคาขาย'}`,
                title: 'หมวดหมู่สินค้า — มูลค่าคงเหลือและพร้อมขาย',
                filters: [
                  ['คำค้นหา', q.trim() || '(ไม่ได้ค้น — ทุกหมวด)'],
                  ['ฐานที่ใช้คิดมูลค่า', basis === 'zort'
                    ? `ต้นทุนเฉลี่ยถ่วงน้ำหนัก คัดมาจากจอ ZORT${d?.zortCollectedAt ? ` (คัดเมื่อ ${d.zortCollectedAt})` : ''}`
                    : basis === 'cost' ? 'ราคาซื้อในทะเบียนสินค้า' : 'ราคาขาย'],
                ],
                note: [
                  /* 🔴 ขอบเขตต้องอยู่ในหัวไฟล์ (CTO กำชับข้อ 5 · 18 ก.ย. 2569)
                     อ่านจำนวนจากท่อทุกครั้ง — ท่อไม่บอก ⇒ ฟังก์ชันจะไม่ใส่จำนวนให้เอง */
                  skuScopeNote(zort?.noSkuInZort),
                  basis === 'zort'
                    ? 'ฐานนี้เป็นค่าที่คัดมาจากจอ ZORT ไม่ใช่คิดสดจากคลังเงา ⇒ ซื้อของเข้าใหม่แล้วเลขจะเก่าจนกว่าจะคัดใหม่'
                    : 'ฐานนี้คิดสดจากทะเบียนสินค้าในคลังเงา — ไม่ตรงกับเลขบนจอ ZORT เพราะ ZORT คิดด้วยต้นทุนเฉลี่ย',
                  typeof d?.noCost === 'number' && d.noCost > 0
                    ? `สินค้า ${d.noCost} ตัวยังไม่รู้ต้นทุน — ไม่ได้นับเป็น 0 ⇒ มูลค่าจริงสูงกว่าในไฟล์นี้`
                    : '',
                  typeof d?.uncategorised === 'number' && d.uncategorised > 0
                    ? `สินค้า ${d.uncategorised} ตัวยังไม่ได้จัดหมวด — อยู่ในแถว "ยังไม่จัดหมวด" ไม่ได้หายไป`
                    : '',
                ].filter(Boolean).join(' · '),
                header: ['ชื่อหมวดหมู่', 'จำนวน SKU', 'จำนวน SKU ที่ ZORT นับ', 'มูลค่าสินค้าคงเหลือ', 'มูลค่าสินค้าพร้อมขาย', 'สินค้าที่ยังไม่รู้ต้นทุน', 'เป็นหมวดในทะเบียน ZORT'],
                /* 🔴 ช่องที่ไม่รู้คืน null ห้ามคืน 0 — ฐาน zort มีหมวดที่ ZORT ไม่ได้ให้เลขมา */
                toRow: (r: Row) => [
                  r.name ?? null,
                  typeof r.skus === 'number' ? r.skus : null,
                  typeof r.zortSkus === 'number' ? r.zortSkus : null,
                  onhandOf(r) ?? null,
                  availOf(r) ?? null,
                  typeof r.no_cost === 'number' ? r.no_cost : null,
                  r.zort === false ? 'ไม่ใช่' : r.zort === true ? 'ใช่' : null,
                ],
                fetchPage: async (offset) => (
                  offset === 0 ? { rows, total: rows.length } : { rows: [], total: rows.length }
                ),
              }}
            />
          </div>

          {/* ⚠️ เรื่องลำดับ + ดาว — ตอนนี้เรารู้ "เหตุผลจริง" แล้ว ไม่ใช่แค่ "ไม่มีข้อมูล"
              เปิดเมนู ⋮ ใน ZORT เทียบสองแถว: มีดาว → "ถอนหมุดจากบนสุด" · ไม่มีดาว → "ปักหมุดไว้บนสุด"
              ⇒ ดาว = หมวดที่ปักหมุด และนั่นคือเหตุผลที่ ZORT เรียง โซ่ → บาร์ → เลื่อยยนต์ → อะไหล่
                 ไม่ใช่ลำดับที่ตั้งเอง · ข้อมูลนี้ไม่มีใน API (ไม่มี Category endpoint เลยสักตัว)
              ⇒ **ห้ามใส่ดาวมั่ว และห้ามเดาลำดับให้เหมือน** */}
          {(!เหมือนZORT || ดูสรุป) && <>
          <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mt-2 leading-relaxed">
            <b>ทำไมลำดับไม่ตรงกับ ZORT</b> — ที่ ZORT เรียง โซ่ → บาร์ → เลื่อยยนต์ แล้วค่อยอะไหล่
            เพราะ 12 หมวดแรกถูก <b>ปักหมุดไว้บนสุด</b> (ดาวเหลืองหน้าชื่อ) ไม่ใช่ลำดับที่ตั้งค่าไว้ ·
            การปักหมุดเป็นข้อมูลที่ <b>API ไม่เปิดให้ดึง</b> (ZORT ไม่มี endpoint หมวดหมู่เลยสักตัว)
            ⇒ จอนี้เรียงตามจำนวน SKU มากไปน้อยแทน และ<b>ไม่ใส่ดาว</b>
            เพราะใส่โดยไม่รู้ว่าหมวดไหนถูกปักหมุดจริงคือการเดา
          </div>

          <p className="text-[12.5px] text-gray-500 mt-2 leading-relaxed">
            หมวดหมู่ชุดนี้<b>ดึงมาจาก ZORT ของจริง</b> ไม่ใช่หมวดที่เดาจากชื่อสินค้าเหมือนก่อน ·
            {typeof d.uncategorised === 'number' && (
              <> สินค้าที่ ZORT ยังไม่ได้จัดหมวด <b>{fmtNum(d.uncategorised)}</b> ตัว
                ระบบเดาหมวดให้จากชื่อ (แถวที่มีป้าย &quot;เดาจากชื่อสินค้า&quot;)</>
            )}
            <br />
            แก้หมวดที่นี่ไม่มีผลกับ ZORT และแก้ที่ ZORT จะเข้ามาที่นี่ในรอบซิงก์ถัดไป
          </p>
          </>}
        </>
      )}
    </div>
  )
}
