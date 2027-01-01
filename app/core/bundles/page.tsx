'use client'
// สินค้าเป็นชุด — **หน้าตาลอกจาก `zort-ui/29-zort-สินค้าเป็นชุด-360รายการ.jpg`**
// ผัง: ชื่อจอ → "จำนวน N รายการ" → ปุ่ม นำเข้าไฟล์ (Excel) · เพิ่มสินค้าเป็นชุดใหม่
//      → ช่องค้นหา → ตาราง # · รหัส · สินค้าเป็นชุด(รูป+ชื่อ) · ราคาสินค้ารวม ·
//        ราคาขาย · คงเหลือ · พร้อมขาย · วันหมดอายุรายการ · สถานะ · ⋮
// ⚠️ จำนวนมีหน่วย **SET** ต่อท้าย และเลขติดลบเป็นสีแดง (ของจริงมีติดลบอยู่หลายชุด)
//
// 🔴 **สองข้อที่ต้องเขียนบนจอ ห้ามข้าม**
//  1. **ดึงรายการสินค้าในชุดจาก ZORT ไม่ได้** — ⚠️ **เหตุผลไม่ใช่ "ไม่มีเส้น"** (แก้คำ 6 ก.ย. 2569)
//     `Bundle/GetBundleDetail` **มีอยู่จริง** แต่ยิงด้วยรหัสจริงแล้ว **ส่ง `list` ว่างกลับมา**
//     ⇒ **"เส้นมีอยู่" ไม่ได้แปลว่า "ได้ข้อมูล"** — สองอย่างนี้ต้องเขียนแยก
//     ไม่งั้นคนรอบหน้าเห็นว่าเส้นมี แล้วนึกว่าเราแค่ยังไม่ได้เขียนโค้ดเรียก
//     ⇒ เรารู้ว่ามีชุดอะไร ราคาเท่าไหร่ เหลือกี่ชุด **แต่ไม่รู้ว่าในชุดมีอะไรบ้าง**
//     ⇒ คอลัมน์ "ราคาสินค้ารวม" ของ ZORT คำนวณไม่ได้เลย เพราะมันคือผลรวมราคาส่วนประกอบ
//     ⚠️ **ห้ามเดาส่วนประกอบจากชื่อชุด** — เดาผิดคือตัดสต็อกผิดตัว
//  2. **เรื่องนี้กระทบสต็อกโดยตรง** ขายชุดหนึ่งชุดต้องตัดของหลายตัว
//     ตราบใดที่คลังเงายังไม่รู้จักส่วนประกอบ การตัดสต็อกจะไม่ตรงความจริงทุกครั้งที่ขายชุด
//     (แม้แต่ ZORT เองก็มีชุดคงเหลือติดลบ แปลว่ามันก็ตามไม่ทันเหมือนกัน)
import ZortPopupLink from '@/components/zort/ZortPopupLink'
import NoImportButton from '@/components/zort/NoImportButton'
import { HEAD_BTN } from '@/components/zort/headBtn'
import { useCallback, useEffect, useRef, useState } from 'react'
import { สีจำนวนZORT } from '@/components/zort/qtyColor'
import SortHead, { SortNotApplied, type สถานะเรียง } from '@/components/zort/SortHead'
import Link from 'next/link'
import AdvancedSearch, { AdvancedSearchLink } from '@/components/zort/AdvancedSearch'
import { fmtMoney, fmtNum } from '@/lib/format'
import { recipeFreshness, thaiMoment, stockSyncFreshness, agoText, ป้ายรอบซิงก์ } from '@/lib/recipe-fresh'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { MarketStaleBar } from '@/components/zort/DataFreshness'
import { useSkuImages } from '@/lib/sku-images'
import { TH_NO, ROW_LINK, TD_NO,
  PageHead, SearchRow, TableWrap, Tabs, TH, THR, TD, TDR,
  LinkText, RowMenu, EmptyState, thaiDate, MarketLogos, MarketCoverage, MarketUnreliableBanner, MarketGuessNote, PageNav, RowCheck, BulkBar, TH_CHECK, TD_CHECK, กว้างช่องติ๊ก } from '@/components/zort'
import { useRowPick, useCopyList, CopyBtn } from '@/components/zort/RowPick'
import ExportButton from '@/components/zort/ExportButton'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortNoImage from '@/components/zort/ZortNoImage'

interface Row {
  sku: string
  name: string
  sellprice?: number
  onhand?: number
  available?: number
  active?: boolean
  unit?: string
  /** ผลรวมราคาขายของส่วนประกอบ × จำนวน — **null = มีชิ้นส่วนที่ยังไม่มีราคา**
   *  ⚠️ null ไม่ใช่ 0 · ถ้าคิด 0 จะได้ราคารวมต่ำกว่าจริงแบบดูสมเหตุสมผล จับไม่ได้ด้วยตา */
  itemsValue?: number | null
  itemCount?: number
  /** ช่องทางที่ชุดนี้ลงขายอยู่จริง — ZORT โชว์โลโก้ตรงคอลัมน์ Marketplace */
  marketplaces?: string[]
  /** จับคู่รหัสได้ยังไง (`exact` | `base`) + รหัสเต็มบนแพลตฟอร์มถ้าเป็นการเดา
   *  ⚠️ ต้องโชว์ให้เห็นว่าแถวไหนมาจากการเดา — 98% ตรงตัว แต่ ~1% เดา */
  marketplacesBy?: Record<string, string>
  marketplacesFrom?: Record<string, string[]>
}
interface BundleItem { line?: number; sku: string; name: string; qty: number }
interface Resp {
  skip?: string
  total: number
  active?: number
  inactive?: number
  /* 🔑 เกณฑ์ความสด **มาจากท่อ** (ฝั่งท่อ b33e3f7 · คิดจาก cron จริงในสารบัญที่ build สร้าง)
     ⚠️ สามสถานะ: มีเลข = ใช้เลขนั้น · `null` = ท่ออ่าน cron ไม่ได้ ⇒ ไม่รู้รอบ
        · **ไม่มีคีย์เลย** = ท่อรุ่นเก่า ⇒ ใช้เกณฑ์สำรองแต่ต้องประกาศบนจอ */
  recipeExpectedEveryHours?: number | null
  recipeStaleAfterHours?: number | null
  recipeExpectedCron?: string | null
  recipeExpectedNote?: string | null
  /* ⚠️ **คนละงานกับสูตรชุดแล้ว** (ฝั่งท่อแยก `bundle-stock-sync` ออกมา 19 ก.ย. 2569)
     ห้ามเอาเกณฑ์ของสูตร (25 ชม.) มาตัดสินสต็อก (2 ชม.) — จะเงียบ 25 ชม. ทั้งที่ควรร้องตั้งแต่ 2 */
  stockExpectedEveryHours?: number | null
  stockStaleAfterHours?: number | null
  negative?: number
  /** ✅ ท่อเปิดให้ 18 ก.ย. 2569 (gucut-web 8af6ef0) — **ตัวนับที่เดินตามตัวกรอง `only`**
   *  `total` ยัง**ข้าม** only โดยตั้งใจ (แท็บต้องเห็นของทุกกอง เหมือนกติกา byStatus ของใบโอน)
   *  🚫 **ห้ามอ่าน `shown`** — ฝั่งท่อประกาศว่าเลิกใช้เพราะความหมายกำกวม (CEO กำชับ)
   *  ⚠️ `truncated` คือตัวบอกว่ายังมีหน้าถัดไป — **ห้ามคำนวณเอาจาก total** */
  rowsMatched?: number
  rowsReturned?: number
  truncated?: boolean
  only?: string | null
  note?: string
  /** 🔴 **สูตรเปลี่ยนล่าสุดเมื่อไหร่** ไม่ใช่ "ตรวจล่าสุด" — สูตรที่ไม่เคยเปลี่ยนจะค้างตลอดไป */
  collectedAt?: string
  recipeAt?: string | null
  /** ไปถาม ZORT ล่าสุดเมื่อไหร่ (UTC) · null = ไม่รู้ ⇒ **ห้ามเขียนว่าซิงก์หยุด** */
  recipeCheckedAt?: string | null
  /** 🆕 เหตุที่ยังไม่มีเวลาตรวจ (ท่อ 28 ก.ย. 2569) — null = มีเวลาแล้ว · ไม่มีคีย์ = ท่อรุ่นเก่า
   *  ⚠️ ข้อความเป็นของท่อ จอไม่แต่งเอง */
  recipeCheckedAtWhy?: string | null
  /** 🔴 **ซิงก์ตัวเลขสต็อกชุด (คงเหลือ/พร้อมขาย) ครบรอบล่าสุด (UTC)** · null = ไม่รู้
   *  ⚠️ **คนละนาฬิกา และตั้งแต่ 19 ก.ย. 2569 คนละงานจริง ๆ แล้ว**
   *     สูตร = `bundle-recipe-sync` (วันละครั้ง) · ตัวเลขสต็อก = `bundle-stock-sync` (ชั่วโมงละครั้ง)
   *     ก่อนหน้านั้นเป็นงานเดียวกัน ⇒ สองเวลานี้เคยห่างกัน **ไม่กี่วินาที** ซึ่งเป็นเบาะแสที่ทำให้จับได้
   *     (วัดได้ 2 ครั้ง: 8 วินาที และ 4 วินาที — **ไม่ใช่ค่าคงที่** อย่าเอาเลขใดเลขหนึ่งไปทำเกณฑ์)
   *     🔑 ตอนแรกผมเขียนตรงนี้ว่า "8 วินาทีเสมอ" ซึ่งผิดสองชั้น: วัดแค่สองครั้ง และสองครั้งนั้นไม่เท่ากัน
   *        ⇒ ตัวอย่างของการเอาตัวอย่างไม่กี่ตัวมาเขียนเป็นกฎ แล้วคนอ่านรอบหน้าจะเชื่อว่าพิสูจน์แล้ว
   *     🚫 รอบของทั้งคู่มาจากท่อ (`recipeExpectedEveryHours` / `stockExpectedEveryHours`) **ห้ามพิมพ์เอง**
   *     เอามาปนกันคือสิ่งที่ฝั่งท่อกำชับห้าม (ดู lib/recipe-fresh.ts) */
  stockSyncedAt?: string | null
  /** 🆕 เหตุที่ยังไม่มีเวลาซิงก์สต็อกชุด (ท่อ 28 ก.ย. 2569) */
  stockSyncedAtWhy?: string | null
  checkedMarketplaces?: string[]
  /** เจ้าที่ยิงแล้วล่ม + เหตุผล · เจ้าที่ยังไม่ได้เชื่อมร้าน + เหตุผล · เวลาที่ถามล่าสุด (UTC)
   *  ⚠️ "ล่ม" กับ "ยังไม่ได้เชื่อม" คนละเรื่อง — อันหลังเจ้าของร้านกดเองได้เลย */
  marketplacesFailed?: Record<string, string>
  marketplacesNotConnected?: Record<string, string>
  /** ช่องทางที่ตอบมาแล้วแต่เชื่อไม่ได้ — ข้อมูลขึ้นจอไปแล้วและหน้าตาเหมือนของจริง */
  marketplacesUnreliable?: Record<string, string>
  marketplacesAt?: string
  /** เฉพาะตอนได้ของเก่าระหว่างรีเฟรชเบื้องหลัง — **ไม่มีฟิลด์ = ของสด** (สัญญาท่อ 7 ก.ย. 2569)
   *  จอต้องขึ้น MarketStaleBar เสมอเมื่อ true — ห้ามแสดงเหมือนของสด (ฝั่งท่อขอไว้ตรง ๆ) */
  marketplacesStale?: boolean
  marketplacesStaleMs?: number
  bundlesWithItems?: number
  lines?: number
  limit?: number
  offset?: number
  rows: Row[]
}

const PAGE = เหมือนZORT ? 20 : 50  // โหมด ZORT: หน้าละ 20 แบบ ZORT (วัด /Bundle/list 30 พ.ย.) · แบ่งหน้าที่ท่อ

/** จำนวนพร้อมหน่วย เช่น "15 SET" — ติดลบเป็นสีแดงเหมือน ZORT
 *
 *  🔴 `maybeNegative` = คอลัมน์ที่ **ศูนย์อาจไม่ใช่ศูนย์จริง** (ใช้กับ "พร้อมขาย" เท่านั้น)
 *     ฝั่งท่อยิงค่าดิบเทียบเมื่อ 22:10 (14 ก.ย. 2569): ชุด 00073-11.8-NW
 *     ZORT API ส่ง `availablestock = '0'` ขณะที่ **จอ ZORT เองโชว์ -10** (ทั้งรายการสรุปและรายละเอียด)
 *     สาเหตุยังไม่รู้ ⇒ ระหว่างนี้ **ห้ามปล่อยให้ 0 อ่านว่า "ยังมีของพอดี ๆ ไม่ติดลบ"**
 *     เพราะคนจะรับออเดอร์ต่อทั้งที่ของขาดอยู่ — ตระกูลเดียวกับ "ไม่รู้ถูกแสดงเป็น 0"
 *     ⚠️ ทำเป็นคำกำกับ **ไม่ใช่เดาค่าเป็น -10** — เราไม่รู้ว่าติดลบเท่าไหร่หรือติดลบจริงไหม */
/* 📐 โหมดเหมือน ZORT — วัด /Bundle/list 18 ต.ค. 2569 (อ่าน DOM อย่างเดียว):
   หัวคอลัมน์ Kanit 14 มาจาก TH ร่วมแล้ว · รหัส/สินค้าเป็นชุด เป็นลิงก์น้ำเงิน #337ab7
   วันหมดอายุ/สถานะ จัดกลาง · สถานะเป็นป้ายกลม 14px rgb(31,144,112) บน rgb(206,255,241)
   ตัวเลขคงเหลือ/พร้อมขาย Lato 600 มีสี: ≤0 แดง rgb(242,87,87) · 1–4 เหลือง rgb(239,177,93) · ≥5 เขียว rgb(19,175,130)
   (เกณฑ์ 5 มาจากของที่เห็นบนจอเขา: 4 = เหลือง · 5 = เขียว · ไม่ใช่เลขที่เราตั้งเอง) */
const หัวC = เหมือนZORT ? TH.replace('text-left', 'text-center') : TH
/* ✅ ZORT ทำหัว รหัส/สินค้าเป็นชุด เป็นลิงก์น้ำเงินกดเรียงได้ — เดิมท่อไม่รับ sort จึงคงสีเข้ม (กันปุ่มหลอก · ถามท่านประธาน 19 ต.ค. 2569)
   20 ต.ค. 2569 ท่อรับ sort/dir แล้ว ⇒ ใช้ SortHead ซึ่งเป็นลิงก์ **เฉพาะเมื่อท่อประกาศ applied.sortDefaulted** (ท่อรุ่นเก่ายังเป็นตัวหนังสือเข้ม) */

function Qty({ n, unit, maybeNegative }: { n?: number; unit?: string; maybeNegative?: boolean }) {
  if (typeof n !== 'number') return <span className="text-gray-300">—</span>
  const u = (unit || 'SET').trim()
  const suspect = maybeNegative && n === 0
  return (
    <span className={เหมือนZORT ? "font-['Lato',sans-serif] font-semibold" : n < 0 ? 'text-red-500 font-semibold' : 'text-gray-800'}
      style={เหมือนZORT ? { color: สีจำนวนZORT(n) } : undefined}>
      {fmtNum(n)}{u ? ` ${u}` : ''}
      {suspect && (
        <span className="text-amber-600 font-semibold cursor-help ml-0.5"
          title="0 อาจหมายถึงติดลบ — ZORT API ไม่ส่งค่าติดลบของพร้อมขาย (ยิงค่าดิบเทียบแล้ว 14 ก.ย. 2569: API ส่ง 0 ขณะที่จอ ZORT โชว์ -10) ⇒ ห้ามอ่านว่าของยังไม่ขาด">
          ⚠
        </span>
      )}
    </span>
  )
}

const zw = (n: number) => (เหมือนZORT ? { width: n } : undefined)
export default function CoreBundlesPage() {
  const [q, setQ] = useState('')
  const [offset, setOffset] = useState(0)
  const [perPage, setPerPage] = useState(PAGE)
  /* แท็บ เปิด/ปิดใช้งาน — ลอกจากจอสินค้าซึ่งลอก ZORT มาอีกที
     🔴 **ไม่ได้ทำมาก่อนโดยตั้งใจ** — ก่อน 18 ก.ย. 2569 ท่อกรอง only ได้ที่ระดับแถว
        แต่ `total` ไม่เดินตาม ⇒ แท็บจะขึ้น "ปิดใช้งาน (360)" แล้วกดได้ 0 แถว
        (กฎแท็บข้อ 2: เลขในวงเล็บคือคำสัญญา) · ตอนนี้ท่อส่ง rowsMatched มาแล้วจึงทำได้ */
  const [tab, setTab] = useState<'all' | 'active' | 'inactive'>('all')
  const [data, setData] = useState<Resp | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const imgOf = useSkuImages()
  // ส่วนประกอบในชุด — โหลดตอนกดกางเท่านั้น (360 ชุดถ้าโหลดหมดตั้งแต่แรกคือเปล่าประโยชน์)
  const [hoverSku, setHoverSku] = useState<string | null>(null)
  const [items, setItems] = useState<Record<string, BundleItem[] | 'loading' | 'error'>>({})

  // ⚠️ ZORT โชว์รายการในชุดเป็น **ป๊อปอัพตอนเอาเมาส์ชี้ชื่อชุด** (ไม่ใช่กางแถว)
  //    และกดที่ชื่อจะไปหน้ารายละเอียดของชุด ⇒ ทำทั้งสองอย่างตามต้นแบบ
  const showItems = useCallback(async (sku: string) => {
    setHoverSku(sku)
    if (items[sku] && items[sku] !== 'error') return
    setItems((m) => ({ ...m, [sku]: 'loading' }))
    try {
      const res = await fetch(`/api/web/core?list=bundleitems&sku=${encodeURIComponent(sku)}`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
      setItems((m) => ({ ...m, [sku]: Array.isArray(d?.rows) ? d.rows : [] }))
    } catch {
      setItems((m) => ({ ...m, [sku]: 'error' }))
    }
  }, [items])

  /* ↕️ หัวคอลัมน์กดเรียงแบบ ZORT (รหัส · สินค้าเป็นชุด) — ท่อรับ sort/dir ตั้งแต่ 20 ต.ค. 2569 (sku · name · …) · ref เพราะ load ถูกเรียกจากเลขหน้า/แท็บ */
  /* 🗂 โหมด ZORT: ลำดับตั้งต้น = ใหม่สุดก่อน (sort=created desc) เหมือน ZORT /Bundle/list
     ท่อเพิ่มให้ 1 ธ.ค. (2165e67a · CEO ยิงยืนยันแถวแรก 00073-30-KK · 25 · 22 ตรง ZORT) */
  const ตั้งต้นZ: สถานะเรียง = เหมือนZORT ? { sort: 'created', dir: 'desc' } : null
  const [เรียง, setเรียง] = useState<สถานะเรียง>(ตั้งต้นZ)
  const เรียงRef = useRef<สถานะเรียง>(ตั้งต้นZ)
  /** ⓘ บนแถวหัวจอ (CEO 02:37): กล่องสูตรซิงก์ (ตอนปกติ) + บรรทัด Marketplace ของเรา — กดแล้วกางที่เดิม */
  const [ดูหมายเหตุ, setดูหมายเหตุ] = useState(false)
  const load = useCallback(async (off = 0, size = perPage, tabId = tab) => {
    setLoading(true)
    setError('')
    try {
      // ⚠️ จอนี้ต้องส่ง marketplaces=1 ถึงจะได้โลโก้ช่องทาง (ต่างจาก list=stock ที่ส่งมาให้เลย)
      const qs = new URLSearchParams({ list: 'bundles', limit: String(size), offset: String(off), marketplaces: '1' })
      if (q.trim()) qs.set('q', q.trim())
      /* แท็บ = ตัวกรองฝั่งเซิร์ฟเวอร์จริง (ท่อรับ only=active|inactive · ค่าอื่นตีกลับ ไม่ใช่เมินเงียบ) */
      if (tabId !== 'all') qs.set('only', tabId)
      if (เรียงRef.current) { qs.set('sort', เรียงRef.current.sort); qs.set('dir', เรียงRef.current.dir) }
      const res = await fetch(`/api/web/core?${qs}`)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
      setData(d)
      setOffset(off)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [q, perPage, tab])

  useEffect(() => { load(0) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  /* 🔍 ค้นหาขั้นสูงแบบ ZORT /Bundle/list (อ่านแผงจริง 30 พ.ย. 2569: รหัสสินค้า · ชื่อสินค้า · ราคาขาย · แสดงสินค้าที่ถูกลบ)
     ท่อกรองได้แค่ q (ค้นทั้งรหัสและชื่อ) ⇒ รหัส/ชื่อ ใช้ได้จริง · ราคา/สินค้าที่ถูกลบ ปิดพร้อมเหตุ */
  const [advOpen, setAdvOpen] = useState(false)
  const [advSku, setAdvSku] = useState('')
  const [advName, setAdvName] = useState('')
  const [สั่งค้น, setสั่งค้น] = useState(0)
  useEffect(() => { if (สั่งค้น) load(0) }, [สั่งค้น]) // eslint-disable-line react-hooks/exhaustive-deps
  /** ท่อรุ่นที่เรียงได้สะท้อน applied.sortDefaulted — มีคีย์ = รองรับ · เชื่อว่าเรียงจริงเฉพาะ false */
  const ที่ใช้เรียง = (data as { applied?: { sortDefaulted?: boolean } } | null)?.applied
  const รองรับเรียง = !!ที่ใช้เรียง && 'sortDefaulted' in ที่ใช้เรียง
  const เรียงไม่ติด = !!เรียง && รองรับเรียง && ที่ใช้เรียง?.sortDefaulted !== false
  const เปลี่ยนเรียง = (n: { sort: string; dir: 'asc' | 'desc' }) => { เรียงRef.current = n; setเรียง(n); load(0) }

  /* ความสดของการซิงก์สูตรชุด — ตรรกะอยู่ที่ lib/recipe-fresh.ts ที่เดียว (มีเทสคุม)
     ⚠️ ส่ง checkedAt ก่อน changedAt **ห้ามสลับ** — สลับแล้วจอจะขึ้นว่าซิงก์หยุดทั้งที่ปกติ */
  /* 🔑 เกณฑ์มาจากท่อ (`recipeStaleAfterHours`) ไม่ใช่เลขฝังในจอ — ฝั่งท่อคิดจาก cron จริง
     ⚠️ ส่งค่าดิบไปตรง ๆ **ห้ามแปลง `?? ค่าอะไร`** เพราะ undefined (ท่อรุ่นเก่า)
        กับ null (ท่ออ่าน cron ไม่ได้) ต้องออกคนละทาง — ดู lib/recipe-fresh.ts */
  /* 🆕 เหตุที่ยังไม่รู้เวลาตรวจ — ท่อเติมให้ 28 ก.ย. 2569 (`recipeCheckedAtWhy`)
     ⇒ แยก "ยังไม่เคยตรวจเลย" ออกจาก "อ่านค่าที่จดไว้ไม่ได้" ซึ่งพาไปคนละทางแก้ */
  const fresh = recipeFreshness(data?.recipeCheckedAt, data?.recipeAt ?? data?.collectedAt,
    Date.now(), data?.recipeStaleAfterHours, data?.recipeCheckedAtWhy)
  const รอบ = ป้ายรอบซิงก์(data?.recipeExpectedEveryHours)
  /** เจ้าที่เช็คไม่ได้ / ยังไม่เชื่อม (มาจากท่อ) — ใช้ทำบรรทัดเตือนบรรทัดเดียวในโหมด ZORT */
  const คำเตือนตลาด = { ล้ม: Object.keys(data?.marketplacesFailed ?? {}), ไม่เชื่อม: Object.keys(data?.marketplacesNotConnected ?? {}) }
  const รอบสต็อก = ป้ายรอบซิงก์(data?.stockExpectedEveryHours)
  /* 🔴 **นาฬิกาที่สอง** — ความสดของ *ตัวเลข* คงเหลือ/พร้อมขาย (คนละอันกับความสดของ *สูตร*)
     ⚠️ ห้ามส่ง recipeCheckedAt/recipeAt เข้าตัวนี้ (ฝั่งท่อกำชับ · เทสข้อ ⑤ ดักไว้) */
  /* ⚠️ เกณฑ์ของ **สต็อก** ไม่ใช่ของสูตร — ส่งค่าดิบ ห้าม `?? อะไร` (undefined ≠ null) */
  const stock = stockSyncFreshness(data?.stockSyncedAt, Date.now(), data?.stockStaleAfterHours,
    data?.stockSyncedAtWhy)

  const rows = data?.rows ?? []
  const เลือก = useRowPick(rows, (r) => String(r.sku), data)
  const { msg: copyMsg, copy: คัดลอก } = useCopyList()
  const shown = offset + rows.length
  /* จำนวนของแท็บที่เลือกอยู่ — มาจากท่อเสมอ ห้ามจอนับเอง
     แท็บ "ทั้งหมด" ⇒ total (ซึ่งข้าม only อยู่แล้ว) · แท็บอื่น ⇒ rowsMatched ที่เดินตาม only
     🚫 ห้ามอ่าน `shown` ของท่อ (เลิกใช้แล้ว) — `shown` ตัวนี้เป็นของจอเอง คนละตัวกัน */
  const จำนวนแท็บนี้ = tab === 'all'
    ? (typeof data?.total === 'number' ? data.total : undefined)
    : (typeof data?.rowsMatched === 'number' ? data.rowsMatched : undefined)

  /* กล่องสถานะสูตรชุด — ใช้สองที่ (บนตารางเมื่อเป็นคำเตือน · ใต้ตารางเมื่อปกติ) */
  const กล่องสูตร = data && !data.skip ? (
    <div className={`text-[12.5px] rounded-md px-3.5 py-2.5 mb-3 leading-relaxed border ${
      fresh.state === 'stale' ? 'text-amber-900 bg-amber-50 border-amber-300'
        : (fresh.state === 'unknown' || fresh.state === 'ไม่รู้รอบ') ? 'text-gray-700 bg-gray-50 border-gray-300'
          : 'text-emerald-900 bg-emerald-50 border-emerald-200'}`}>
      {fresh.state === 'ok' && (
        <>✅ <b>สูตรชุดซิงก์จาก ZORT อัตโนมัติ{รอบ && ` ${รอบ}`}</b> — ตรวจกับ ZORT ล่าสุด
          {' '}<b>{thaiMoment(fresh.checkedThai)}</b>{fresh.ageHours !== null && <> ({fresh.ageHours} ชม.ที่แล้ว)</>}</>
      )}
      {fresh.state === 'stale' && (
        <>🔴 <b>สูตรชุดควรซิงก์{รอบ && ` ${รอบ}`} แต่ตรวจล่าสุดเมื่อ {thaiMoment(fresh.checkedThai)}</b>
          {fresh.ageHours !== null && <> ({fresh.ageHours} ชม.ที่แล้ว)</>}
          {' '}⇒ <b>ตัวซิงก์น่าจะหยุด</b> · ตัวเลขที่นี่อาจเก่ากว่าของจริงใน ZORT</>
      )}
      {/* 🔴 ท่อบอกเองว่าอ่านรอบไม่ได้ ⇒ **มีอายุ แต่ไม่มีเส้นแบ่ง** ⇒ ตัดสินไม่ได้
          ห้ามถอยไปใช้เลขฝัง (ฝั่งท่อกำชับ: ถอยเมื่อไหร่ก็กลับไปมีสองแหล่งความจริง) */}
      {fresh.state === 'ไม่รู้รอบ' && (
        <>⚠️ <b>ยังไม่รู้ว่าสูตรชุดควรซิงก์รอบไหน</b> (ท่ออ่านตารางงานไม่ได้)
          {' '}— ตรวจล่าสุด <b>{thaiMoment(fresh.checkedThai)}</b>
          {fresh.ageHours !== null && <> ({fresh.ageHours} ชม.ที่แล้ว)</>}
          {' '}⇒ <b>บอกไม่ได้ว่าสดหรือหยุด</b> ไม่ใช่ว่าปกติ</>
      )}
      {/* ⚠️ ทางถอยต้อง **พูดออกมา** ไม่ใช่ตัดสินเงียบ ๆ ด้วยเลขที่ตกลงกันไว้เมื่อวาน */}
      {fresh.ใช้ค่าสำรอง && (
        <span className="block text-[11.5px] text-gray-500 mt-1">
          (ท่อรุ่นนี้ยังไม่ส่งรอบมาให้ — ตัดสินด้วยเกณฑ์สำรองที่ตกลงกันไว้ ไม่ใช่รอบที่ท่อยืนยัน)
        </span>
      )}
      {fresh.state === 'unknown' && (
        <>⚠️ <b>ยังไม่รู้ว่าตรวจกับ ZORT ล่าสุดเมื่อไหร่</b>
          {/* 🔑 เหตุมาจากท่อตรง ๆ **จอไม่แต่งเอง** — สองเหตุนี้พาไปคนละทางแก้:
              "ยังไม่เคยตรวจเลย" = รอรอบถัดไป · "อ่านไม่ได้" = ของมีแต่พัง ต้องไปไล่
              ⚠️ ท่อรุ่นเก่าไม่ส่งเหตุมา ⇒ ต้องเขียนว่ายังไม่รู้เหตุ ห้ามเดาให้ */}
          {fresh['เหตุที่ยังไม่รู้']
            ? <> — ท่อบอกเหตุว่า: <b>{fresh['เหตุที่ยังไม่รู้']}</b></>
            : <> (ท่อไม่ได้ส่งเวลามา และ<b>ยังไม่ได้บอกเหตุ</b>)</>}
          {' '}— <b>ไม่ได้แปลว่าซิงก์หยุด</b> แค่บอกความสดไม่ได้</>
      )}
      {fresh.changedThai && (
        <span className="block mt-1">
          สูตรในชุด<b>เปลี่ยนล่าสุด</b> {thaiMoment(fresh.changedThai)}
          {' '}<span className="opacity-70">(ชุดที่ไม่มีใครแก้ เวลานี้จะไม่ขยับ — คนละอันกับเวลาตรวจ)</span>
        </span>
      )}
      {/* ⚠️ เลขนี้นับจาก **คงเหลือ** เท่านั้น — ต้องเขียนให้ชัด ไม่งั้นคนอ่านว่าครอบพร้อมขายด้วย
             แล้วเชื่อว่า "พร้อมขายไม่ติดลบเลย" ทั้งที่ ZORT API ไม่ส่งค่าติดลบของพร้อมขายมาให้เรานับ */}
      {typeof data.negative === 'number' && data.negative > 0 && (
        <span className="block mt-1">
          ตอนนี้มีชุดที่<b>คงเหลือ</b>ติดลบ <b>{fmtNum(data.negative)} ชุด</b> —
          ZORT เองก็มีติดลบเหมือนกัน แปลว่าแม้แต่ต้นทางก็ตามไม่ทัน
          {' '}<span className="opacity-70">(นับจากคอลัมน์คงเหลือเท่านั้น —
            <b> พร้อมขายติดลบกี่ชุด เรานับไม่ได้</b> เพราะ ZORT API ส่งมาเป็น 0)</span>
        </span>
      )}
    </div>
  ) : null

  return (
    /* 29 ธ.ค. ภาพคู่ z32 VH3074: กล่องตาราง/ปุ่ม Marketplace Dashboard ของ ZORT จบที่ x1395 (เรา 1410) ⇒ ขอบขวาโหมด ZORT 39 */
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "md:pr-[39px]" : ""}`}>
      <PageHead
        title="สินค้าเป็นชุด"
        /* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" (แก้ 6 ก.ย. 2569) */
        summary={error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง')
          /* สถานะที่สามมาทาง data.skip ได้ด้วย ⇒ หัวจอต้องพูดเรื่องเดียวกับกล่องเหลือง */
          : data?.skip ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง'
          : data ? `จำนวน ${fmtNum(data.total)} รายการ` : 'กำลังโหลด…'}
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" บนหัวจอเอาออก 16 ต.ค. 2569 — ZORT ไม่มี (อ่านจอ ZORT รายการนี้) */}
            {/* 🔴 **ถอดปุ่ม "นำเข้าไฟล์ (Excel)" ออก** (15 ก.ย. 2569)
                เดิมชี้ไป `?kind=product` ทั้งที่จอนี้แสดงสินค้าเป็นชุด ไม่ใช่สินค้า
                ⇒ คนกดเพราะอยากนำเข้าสินค้าเป็นชุด แต่ไปโผล่หน้านำเข้า**สินค้า** ซึ่งคอลัมน์คนละชุด
                ⇒ ปุ่มที่กดแล้วเกิดอะไรขึ้นจริงแต่ไม่ใช่สิ่งที่คนตั้งใจ **หลอกกว่าปุ่มที่กดแล้วเงียบ**
                ⇒ หน้านำเข้ายังไม่รับชนิดนี้ ⇒ ไม่มีปุ่ม (ฝั่งท่อกำชับ: ชนิดที่ยังไม่รับ อย่าให้ปุ่มโผล่) */}
            {เหมือนZORT && data && <button type="button" onClick={() => setดูหมายเหตุ((v) => !v)} aria-expanded={ดูหมายเหตุ} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37" className="mr-2 text-[12.5px] text-gray-500 hover:underline">ⓘ ที่มาของตัวเลข</button>}
            <NoImportButton ของ="สินค้าเป็นชุด" />
            <ZortPopupLink คีย์="bundle-add" href="/core/bundles/new" หน้าเต็ม>เพิ่มสินค้าเป็นชุดใหม่</ZortPopupLink>
          </>
        }
      />

      <SearchRow
        value={q}
        onChange={setQ}
        onSubmit={() => load(0)}
        placeholder="ค้นหา รหัสชุด หรือชื่อชุด"
        zortPlaceholder="ค้นหา" /* คำในช่องของ ZORT (REA 20 ต.ค. 2569) */
        advanced={เหมือนZORT ? <AdvancedSearchLink open={advOpen} onToggle={() => setAdvOpen((v) => !v)} /> : undefined}
        /* ลิงก์ "ค้นหา" เอาออก 16 ต.ค. 2569 — ZORT ไม่มี · กด Enter ในช่องค้นแทน */
      />
      {เหมือนZORT && (
        <AdvancedSearch
          open={advOpen}
          fields={[
            { label: 'รหัสสินค้า', kind: 'text', value: advSku, onChange: (v) => setAdvSku(String(v)), width: 180 },
            { label: 'ชื่อสินค้า', kind: 'text', value: advName, onChange: (v) => setAdvName(String(v)), width: 220 },
            { label: 'ราคาขาย', kind: 'number', value: '', onChange: () => {}, width: 140, ปิดไว้: 'ท่อยังกรองช่วงราคาไม่ได้' },
            { label: 'แสดงสินค้าที่ถูกลบ', kind: 'check', value: false, onChange: () => {}, ปิดไว้: 'กระจกของเราไม่เก็บชุดที่ถูกลบ' },
          ]}
          onApply={() => { setQ((advSku || advName).trim()); setสั่งค้น((n) => n + 1) }}
          onClear={() => { setAdvSku(''); setAdvName(''); setQ(''); setสั่งค้น((n) => n + 1) }}
          canClear={!!advSku || !!advName}
          serverFiltered="รหัสสินค้า หรือ ชื่อสินค้า (ระบบค้นทั้งรหัสและชื่อด้วยคำเดียวกัน)"
          notAvailable={[{ what: 'ราคาขาย · แสดงสินค้าที่ถูกลบ', why: 'ท่อกรองได้แค่คำค้น' }]}
          extraNote="ใส่ช่องเดียว — ถ้าใส่ทั้งสองช่อง จะค้นด้วยรหัสสินค้า"
        />
      )}

      {/* แท็บ เปิด/ปิดใช้งาน — ผังเดียวกับจอสินค้า (ลอก ZORT มาอีกที)
          🔑 **ตัวนับมาจากท่อทั้งสามกอง และไม่ถูกกรองด้วยแท็บที่เลือก** (`total`/`active`/`inactive`
             ข้าม only โดยตั้งใจ) ⇒ กดแท็บไหนอยู่ เลขของแท็บอื่นก็ยังถูก (กฎแท็บข้อ 1)
          ⚠️ ไม่รู้ตัวนับ ⇒ ส่ง undefined ให้ Tabs ⇒ **ไม่มีวงเล็บ** ดีกว่าโชว์ 0 ที่แปลว่าไม่รู้ */}
      {/* 📐 โหมดเหมือน ZORT: จอ ZORT ไม่มีแท็บนี้ ⇒ ไม่วาด **เฉพาะตอนที่ไม่มีชุดปิดใช้งานเลย** (ท่อบอก inactive = 0 · แท็บกรองอะไรไม่ได้)
          วันที่มีชุดปิดใช้งาน หรือท่อไม่บอกจำนวน (ไม่รู้ ≠ 0) ⇒ แท็บกลับมาเอง — ไม่ทำให้ตัวกรองหายถาวร */}
      {data && !(เหมือนZORT && data.inactive === 0 && tab === 'all') && (
        <Tabs
          tabs={[
            { id: 'all', label: 'ทั้งหมด', count: typeof data.total === 'number' ? data.total : undefined },
            { id: 'active', label: 'เปิดใช้งาน', count: typeof data.active === 'number' ? data.active : undefined },
            { id: 'inactive', label: 'ปิดใช้งาน', count: typeof data.inactive === 'number' ? data.inactive : undefined },
          ]}
          active={tab}
          onChange={(id) => { const t = id as typeof tab; setTab(t); load(0, perPage, t) }}
        />
      )}

      {/* 🔴 คำเตือนว่าข้อมูลเชื่อไม่ได้ — **ต้องอยู่หัวจอ เหนือตาราง**
          เคยวางท้ายตารางแล้วไม่มีใครเห็น แม้แต่คนที่ตั้งใจหา (4 ก.ย. 2569) */}
      <MarketUnreliableBanner unreliable={data?.marketplacesUnreliable} />
      {/* คำอธิบายจุดส้มมุมโลโก้ — เดิมอยู่แค่ใน title ซึ่งมือถือไม่มี hover · โชว์เฉพาะตอนมีแถวที่เดาจริง */}
      <MarketGuessNote rows={rows} />

      {error && <ErrorBox title="ดึงสินค้าเป็นชุดไม่ได้">{error}</ErrorBox>}
      {loading && !data && <LoadingState />}
      {/* ⚠️ สถานะที่สาม (ท่อตอบ 200 + ช่อง `skip`) ต้องเป็น **เหลือง** และคุมสไตล์จาก ErrorBox ที่เดียว
          เดิมเป็นกล่องขาว/เทา ⇒ อ่านเหมือนข้อความประกอบ ไม่ใช่สถานะของจอ (แก้ยกชุด 16 ก.ย. 2569) */}
      {data?.skip && <ErrorBox>{SKIP + data.skip}</ErrorBox>}

      {data && !data.skip && (
        <>
          {/* 🔴 **ข้อความเดิมกลายเป็นเท็จแล้ว** — เดิมเขียนว่า "ภาพนิ่งเก็บครั้งเดียว ไม่ได้ซิงก์เอง"
              ฝั่งท่อทำให้ซิงก์สูตรอัตโนมัติแล้ว (gucut-web a17692b · ตรวจ 360/360 · แจ้ง 14 ก.ย. 2569)
              ⚠️ รอบเปลี่ยนเป็นวันละครั้งเมื่อ 18 ก.ย. 2569 (aacde9e · ลดเครดิต 69%) ⇒ **ห้ามพิมพ์รอบซ้ำตรงนี้**
              ⇒ ปล่อยไว้ = จอเตือนเรื่องที่ไม่มีอยู่แล้ว และคนจะไม่เชื่อคำเตือนอันอื่นด้วย
              🔴 **สองเวลาคนละเรื่อง ห้ามสลับ**: สูตรเปลี่ยนล่าสุด (ค้างได้ถ้าไม่มีใครแก้)
                 กับ ตรวจกับ ZORT ล่าสุด (อันนี้คือความสด) — ดู lib/recipe-fresh.ts */}
          {/* 📐 กล่องสูตรชุด: **คำเตือน** (หยุด/ไม่รู้) อยู่บนตารางเหมือนเดิม · สถานะปกติสีเขียวย้ายไปใต้ตาราง (17 ต.ค. 2569)
              ZORT /Bundle/list มีแค่หัวจอ → ค้นหา → ตาราง ⇒ ของที่เราเพิ่มเองไม่ขวางบนตาราง แต่คำเตือนต้องเห็นโดยไม่ต้องเลื่อน */}
          {fresh.state !== 'ok' && กล่องสูตร}

          {/* 🔴 **คอมเมนต์ตรงนี้เคยเขียนว่า "⇒ ถอดออก" ซึ่งไม่จริง** (แก้ 19 ก.ย. 2569 · ใบ S4)
              แท็บยัง **เรนเดอร์อยู่จริง** ที่บล็อก `<Tabs>` ข้างบนในไฟล์เดียวกันนี้
              และเปิดจอจริงบน production ดูแล้วเห็นครบ: ทั้งหมด (360) · เปิดใช้งาน (360) · ปิดใช้งาน (0)
              ⇒ คอมเมนต์กับโค้ดขัดกันเองในไฟล์เดียว · คนอ่านรอบหน้าจะเชื่อคอมเมนต์
                 แล้วไปตามหาโค้ดที่ "ถอดออกแล้ว" ซึ่งไม่มีอยู่ หรือแย่กว่านั้นคือถอดของที่ยังใช้อยู่ทิ้ง
              🔑 บทเรียนเดียวกับทั้งใบ S4: **ข้อความที่เล่าสภาพ ต้องผูกกับของจริง หรือไม่ก็อย่าเขียน**

              ⚠️ ของที่ยังไม่ตัดสิน และ **ต้องให้เจ้าของร้านตัดสิน ไม่ใช่เราถอดเอง**:
                 ZORT ไม่มีแท็บในจอนี้ (หลังแถวค้นหาคือหัวตารางเลย) แต่กฎคือ "เหมือน ZORT 100%"
                 ⇒ การมีแท็บคือส่วนต่างที่จงใจหรือหลงเหลือ — ยังไม่มีใครตัดสิน
                 🚫 ห้ามถอดเองเพราะอ่านคอมเมนต์เก่าแล้วคิดว่าเคยตกลงกันไว้ (ตัวกรองฝั่งท่อคือ `only=active|inactive`) */}

          {/* 🕰 คอลัมน์ Marketplace มาจากแคชเซิร์ฟเวอร์ที่ "คืนของเก่าก่อน" ได้ — แถบนี้ห้ามถอด */}
          <MarketStaleBar stale={data.marketplacesStale} staleMs={data.marketplacesStaleMs} at={data.marketplacesAt} />

          {/* 🔴 **อายุของตัวเลขคงเหลือ/พร้อมขาย ต้องอยู่ติดหัวคอลัมน์ ไม่ใช่ท้ายตาราง**
              (เจ้าของร้านสั่งตรง 14 ก.ย. 2569 · ท้ายตารางไม่มีใครเห็น — บทเรียนเดิมของแถบ Marketplace)
              ที่มา: จอเคยยืนยันคงเหลือ 41 พร้อมขาย 23 ขณะที่ ZORT เป็น 18 / -10
                     เพราะตาราง bundles ไม่มีอะไรซิงก์ให้เลย (ค้าง 187/360)
              ⇒ ตัวเลขที่ไม่บอกอายุ = คำยืนยันที่พิสูจน์ไม่ได้ · จัดชิดขวาให้อยู่แนวคอลัมน์สองอันนั้น */}
          {/* 🎯 โหมดเหมือน ZORT: ตอนตัวเลขสด (ok) แถบนี้ย้ายไปอยู่ใน title ของนาฬิกาบนหัวคอลัมน์ — ยังติดคอลัมน์ตามที่เจ้าของร้านสั่ง
              ตอนเก่า/ไม่รู้ = คำเตือน ⇒ แถบยังขึ้นเต็ม */}
          {!(เหมือนZORT && stock.state === 'ok') && <div className={`flex justify-end text-[12.5px] leading-relaxed rounded-t-md px-3 py-1.5 border border-b-0 ${
            stock.state === 'stale' ? 'text-amber-900 bg-amber-50 border-amber-300'
              : (stock.state === 'unknown' || stock.state === 'ไม่รู้รอบ') ? 'text-gray-600 bg-gray-50 border-gray-300'
                : 'text-gray-600 bg-white border-gray-200'}`}>
            <span>
              {stock.state === 'ok' && (
                <>🕰 <b>คงเหลือ / พร้อมขาย</b> ซิงก์จาก ZORT ล่าสุด <b>{thaiMoment(stock.syncedThai)}</b>
                  {' '}({agoText(stock.ageMinutes)}){รอบสต็อก && <> · ซิงก์{รอบสต็อก}</>}</>
              )}
              {stock.state === 'stale' && (
                <>🔴 <b>ตัวเลขคงเหลือ / พร้อมขาย อาจเก่ากว่าของจริง</b> — ซิงก์ล่าสุด
                  {' '}<b>{thaiMoment(stock.syncedThai)}</b> ({agoText(stock.ageMinutes)})
                  {รอบสต็อก && <> ทั้งที่ควรซิงก์{รอบสต็อก}</>} ⇒ <b>ตัวซิงก์น่าจะหยุด</b></>
              )}
              {stock.state === 'unknown' && (
                <>⚠️ <b>ยังไม่รู้ว่าตัวเลขคงเหลือ / พร้อมขาย ซิงก์ล่าสุดเมื่อไหร่</b> (ท่อไม่ได้ส่งเวลามา)
                  {' '}— ไม่ได้แปลว่าซิงก์หยุด แค่บอกอายุของตัวเลขไม่ได้</>
              )}
            </span>
          </div>}
          {/* 19 ธ.ค. ภาพคู่ /Bundle/list (ZORT โหลดข้อมูลเอง): เหนือตารางมีปุ่ม Marketplace Dashboard ชิดขวา สูง 28 · ห่างตาราง 23
              ⇒ ตารางของ ZORT เริ่มต่ำกว่าเรา 51px · ปลายทางเดียวกับปุ่มเดียวกันบนจอสินค้า (/core/marketplace) */}
          {เหมือนZORT && (
            <div className="flex justify-end mb-[23px]">
              <Link href="/core/marketplace"
                className="inline-flex items-center h-[28px] px-[8px] font-['Kanit',sans-serif] text-[13px] font-normal text-[#3e3e3e] bg-white border border-[#ced4da] rounded-[4px] hover:bg-gray-50">
                Marketplace Dashboard
              </Link>
            </div>
          )}
          <SortNotApplied show={เรียงไม่ติด} />
          <TableWrap>
            <table className={`w-full min-w-[940px] ${เหมือนZORT ? '[&_tbody_td]:!pt-[7px] [&_tbody_td]:!pb-[13px]' : ''}`}>{/* 31 ธ.ค. c3 (ส้ม · ตัวปิด c2c ภาพ s2200/z32): แถว ZORT สูง 58/68 ของเรา 44/52 (ลายเดียวกัน ต่างคงที่ 14) ⇒ ช่องบนล่างเซลล์ 8→15 */}
              {/* 🔃 ช่องที่ **จอ ZORT กดเรียงได้** (วัดจอจริง 16 ก.ย. 2569) — ของเรายังเรียงไม่ได้
                  เพราะท่อเมิน `sort` ⇒ ติด tooltip บอก ไม่ทำปุ่มหลอก · ติดเฉพาะช่องที่วัดมาแล้ว */}
              <thead className={เหมือนZORT ? 'bg-white' : 'bg-white border-b border-gray-200'}>
                <tr className={เหมือนZORT ? '[&>th]:!pt-[12px] [&>th]:!pb-[12px]' : ''}>{/* 1 ม.ค. c10 (ภาพ s0745/z32 z32b + s0700/z32 ตัวปิด v7 ตรงกันสามรอบ — ตัวปิดล็อกกว้างช่องแล้ว จึงเป็นผังจริงของ ZORT): หัวตารางบรรทัดเดียว สูง 45 (y276–321 ตัวหนังสือห่างขอบบนล่าง 14/14 · เดิมเรา 13/8 ⇒ บน 12 ล่าง 6→12 · เว็บจริง 8c7b20e8: หัวเราเริ่ม y275 ZORT 276 ⇒ บน 13→12 ให้ตัวหนังสือ y290 ตรง · ตัวหนังสือในแถว ZORT ห่างขอบบน 8 ล่าง 12 เรา 11/9 ⇒ ช่องเซลล์บน 7 ล่าง 13) · แถวปกติ 48 แถวมีโลโก้ 68 · ตำแหน่งหัว # 238 ติ๊ก 257 รหัส 282 ชื่อ 422 ขอบขวาเลข 654/764/880/997 กลางวันหมดอายุ 1069 สถานะ 1186 Marketplace 1298 ⇒ # 23 ติ๊ก 21 รหัส 140 ชื่อชุด 135 ราคารวม 114 ราคาขาย 110 คงเหลือ 116 พร้อมขาย 117 วันหมดอายุ 127 สถานะ 107 Marketplace 117 ท้าย 38 (รวม 1165 เท่าเดิม) · ค่าด้านล่างของ c3 เป็นผังใต้ตัวปิด c2c ที่ยังยืดช่องได้ */}{/* 31 ธ.ค. c3 กว้างคอลัมน์ใต้ตัวปิด c2c (ภาพ s2200/z32 จุด # x236–268 ติ๊ก 275 รหัส 298 ชื่อ 430 ขอบเลข 661/782/894/1005 กลางวันหมดอายุ 1073 ป้าย 1190 Connect 1303 ⋮ 1375): # 44 รหัส 132 ชื่อชุด 136 ราคารวม 114 ราคาขาย 121 คงเหลือ 112 พร้อมขาย 111 วันหมดอายุ 121 สถานะ 113 Marketplace 113 ท้าย 35 (รวม 1165) · ช่อง ⋮ ไม่มีช่องซ้ายขวา เลื่อนซ้าย 2 · ป้ายสถานะ Lato นำ (ไทยตกไป Kanit เท่าเดิม · จุดปิด ZORT กว้าง 33 เรา 19) · ป้ายสถานะ Lato นำ (ไทยตกไป Kanit เท่าเดิม) จุดปิดของ ZORT กว้าง 33 เรา 19 · (s2200/z32 ตัวปิด c2c): หัว ZORT บรรทัดแรก y290 ท้าย y322 แถวแรกจุด y356 · เรา 292/324/364 ⇒ ช่องบนหัวสองบรรทัด 14→12 · ช่องล่างหัว 12→6 */}
                  {/* 📏 โหมดเหมือน ZORT: ความกว้างตาม DOM /Bundle/list ที่ 1280 (21 ต.ค. 2569) · # รวมช่องติ๊ก 13 ของ ZORT (24+13) */}
                  {/* 📏 th ZORT /Bundle/list วัดตรงที่ 1440 (30 พ.ย.): # 24 · ติ๊ก 13 · 134 · 137 · 123 · 123 · 112 · 112 · 123 กลาง · 113 กลาง · 112 กลาง · ท้าย 38 */}
                  {/* 📏 19 ธ.ค. ภาพคู่: ช่องติ๊กของเรากว้างจริง 22 (ZORT 13) ⇒ ชื่อชุดเริ่มขวากว่า ZORT 12px และตัดบรรทัดเพิ่ม (แถวสูงกว่า 20px)
                      ⇒ รหัส 125 (ตัดกลางคำแบบ ZORT '00073-OnlyMachin|e') · ชื่อชุด 137 (ค่าวัดเดิม) ให้ชื่อตัดบรรทัดตรงภาพ ZORT (ไม่แตะช่องติ๊กกลางที่จออื่นใช้) */}
                  <th className={`${TH_NO} ${เหมือนZORT ? '!text-center !px-0' : ''}`} style={{ width: เหมือนZORT ? 23 : 44 }}>#</th>
                  {/* ☑️ ZORT มีช่องติ๊กหลัง # (คำสั่งชุดของ ZORT เขียนกลับ ⇒ เราคัดลอกรหัสที่เลือกได้อย่างเดียว) */}
                  {/* 📏 แถว 32 (ภาพ ZORT r2112/z32): ช่องติ๊ก 13 แล้วรหัสเริ่ม x275 · ของเราเป้ากด min-w 22 ดันรหัสไป x284 ⇒ ปลด min-w เฉพาะจอนี้ (แบบ /core/files · เป้ากดยังสูง 22)
                      แล้วคืน 9px ให้คอลัมน์รหัส 125→133 ให้ชื่อชุดยังเริ่ม x409 ตัดบรรทัดเท่าเดิม 
                      📏 30 ธ.ค. v2110/z32: กล่องรูป ZORT x412 เรา x423 ⇒ รหัส 133→122 ชื่อชุด 137→148 (ช่องราคาเริ่มที่เดิม ชื่อกว้างเท่าเดิม) 
                      📏 30 ธ.ค. v2110/z32 ขอบขวาคอลัมน์ ZORT (จากตัวเลขชิดขวา): ราคารวม 665 ราคาขาย 793 คงเหลือ 908 พร้อมขาย 1023 · กลางวันหมดอายุ 1079 สถานะ 1186 ปุ่ม Connect 1288 เมนู 1367
                      เรา 674/797/906/1015 ⇒ ความกว้าง รหัส 116 ราคารวม 114 ราคาขาย 128 คงเหลือ/พร้อมขาย 115 วันหมดอายุ 113 สถานะ 100 Marketplace 105 ท้าย 54 (ผลรวมเท่าเดิม) */}
                  {เหมือนZORT && <th className={`${TH_CHECK} [&_*]:!min-w-0 !align-bottom`} style={กว้างช่องติ๊ก(21)}><RowCheck label="เลือกทั้งหน้า" checked={เลือก.ติ๊กทั้งหน้า} indeterminate={เลือก.ติ๊กบางส่วน} onChange={เลือก.ทั้งหน้า} /></th>}
                  <th className={TH} style={zw(140)}><SortHead label="รหัส" field="sku" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle="จอ ZORT กดหัวคอลัมน์นี้เพื่อเรียงได้ — ของเรายังเรียงไม่ได้ เพราะท่อเส้นนี้ไม่รับ sort (ยิงทดสอบ 16 ก.ย. 2569) · ขอฝั่งท่อไว้แล้ว" /></th>
                  <th className={TH} style={zw(135)}><SortHead label="สินค้าเป็นชุด" field="name" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle="จอ ZORT กดหัวคอลัมน์นี้เพื่อเรียงได้ — ของเรายังเรียงไม่ได้ เพราะท่อเส้นนี้ไม่รับ sort (ยิงทดสอบ 16 ก.ย. 2569) · ขอฝั่งท่อไว้แล้ว" /></th>
                  <th className={THR} style={zw(114)}>ราคาสินค้ารวม</th>
                  <th className={THR} style={zw(110)}>ราคาขาย</th>
                  {/* 🕰 สองคอลัมน์นี้คือของที่แถบอายุข้างบนกำกับอยู่ — ใส่นาฬิกาให้ชี้ตรงกัน
                      ไม่งั้นแถบลอยอยู่ข้างบนแล้วคนเดาไม่ออกว่ามันพูดถึงคอลัมน์ไหน */}
                  <th className={THR} style={zw(116)} title={`ตัวเลขนี้ซิงก์จาก ZORT${รอบสต็อก ? ` ${รอบสต็อก}` : ''}${stock.state === 'ok' ? ` — ล่าสุด ${thaiMoment(stock.syncedThai)} (${agoText(stock.ageMinutes)})` : ' — ดูอายุที่แถบเหนือตาราง'}`}>
                    คงเหลือ <span className={`opacity-50 font-normal ${เหมือนZORT ? 'zort-note-inline' : ''}`}>🕰</span>
                  </th>
                  <th className={THR} style={zw(117)} title={`ตัวเลขนี้ซิงก์จาก ZORT${รอบสต็อก ? ` ${รอบสต็อก}` : ''}${stock.state === 'ok' ? ` — ล่าสุด ${thaiMoment(stock.syncedThai)} (${agoText(stock.ageMinutes)})` : ' — ดูอายุที่แถบเหนือตาราง'} · และ 0 อาจหมายถึงติดลบ เพราะ ZORT API ไม่ส่งค่าติดลบของพร้อมขาย`}>
                    พร้อมขาย <span className={`opacity-50 font-normal ${เหมือนZORT ? 'zort-note-inline' : ''}`}>🕰</span>
                  </th>
                  <th className={หัวC} style={zw(127)}>วันหมดอายุรายการ</th>
                  <th className={หัวC} style={zw(107)}>สถานะ</th>
                  <th className={เหมือนZORT ? หัวC : TH} style={zw(117)}>Marketplace</th>
                  <th className={TH} style={{ width: เหมือนZORT ? 38 : 40 }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  q
                    ? <EmptyState cols={เหมือนZORT ? 12 : 11} icon="🔍" title="ไม่พบชุดที่ค้นหา" detail="ลองพิมพ์รหัสชุดหรือชื่อชุดให้สั้นลง" />
                    : <EmptyState cols={เหมือนZORT ? 12 : 11} icon="📦" title="ยังไม่มีสินค้าเป็นชุด"
                        detail="ชุดสินค้าดึงมาจาก ZORT — สร้างชุดที่ ZORT แล้วรอบซิงก์ถัดไปจะเข้ามาเอง" />
                )}
                {rows.map((r, i) => (
                  <tr key={r.sku} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                    <td className={TD_NO}>{offset + i + 1}</td>
                    {เหมือนZORT && <td className={`${TD_CHECK} [&_*]:!min-w-0`}><RowCheck label={`เลือก ${r.sku}`} checked={เลือก.เลือกอยู่(r)} onChange={(v) => เลือก.สลับ(r, v)} /></td>}
                    <td className={`${TD} ${เหมือนZORT ? 'break-all !text-[13px]' : 'whitespace-nowrap text-gray-700 font-medium'}`}>{r.sku}</td>{/* 1 ม.ค. c7 (s0745/z32b · ส้ม วัด3 ②): ตัวอักษรรหัส ZORT ระยะ 7.7px/ตัว เรา 8.2 (ชื่อชุดสองฝั่ง 8 เท่ากัน) ⇒ รหัส ZORT 13px ⇒ ตัดบรรทัด 16+1 เท่า ZORT */}{/* ZORT: รหัส 400 #3e3e3e (DOM 1 ธ.ค.) */}
                    {/* รูปอยู่ในคอลัมน์ชื่อ แบบเดียวกับจอสินค้าของ ZORT */}
                    <td className={TD}>
                      <span className={`flex items-start ${เหมือนZORT ? 'gap-2' : 'gap-2.5'}`}>
                        {imgOf(r.sku)
                          ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={imgOf(r.sku) as string} alt="" loading="lazy"
                              className={เหมือนZORT ? 'w-[50px] h-[50px] rounded-[3px] object-cover bg-white shrink-0' /* 19 ธ.ค. กล่องรูป ZORT 50×50 เท่ากล่องไม่มีรูป — รูปจริงของเรา 40 ทำให้ชื่อกว้างกว่าและแถวเตี้ยกว่า ZORT */ : 'w-10 h-10 rounded border border-gray-200 object-cover bg-white shrink-0'} />
                          )
                          : <ZortNoImage />}
                        <span
                          className="relative min-w-0"
                          onMouseEnter={() => showItems(r.sku)}
                          onMouseLeave={() => setHoverSku(null)}
                        >
                          <Link href={`/core/bundles/${encodeURIComponent(r.sku)}`} className={`${ROW_LINK} ${เหมือนZORT ? 'break-all' : ''}`}>{/* ZORT ตัดชื่อกลางคำ (ภาพ 29 พ.ย. 'NEWWAV E 7800 SU…') */}
                            {r.name || '—'}
                          </Link>
                          {hoverSku === r.sku && (
                            <span className="absolute left-0 top-full z-20 mt-1 w-[420px] bg-white border border-gray-200 rounded-lg shadow-[0_12px_32px_-12px_rgba(15,23,42,0.3)] p-3.5 block">
                              <span className="block text-[12.5px] font-semibold text-gray-900">{r.name}</span>
                              <span className="block text-[11.5px] text-gray-400 mt-0.5 mb-1.5">รายการ</span>
                              {items[r.sku] === 'loading' && <span className="block text-[12.5px] text-gray-400">กำลังโหลด…</span>}
                              {items[r.sku] === 'error' && <span className="block text-[12.5px] text-red-600">ดึงรายการในชุดไม่ได้</span>}
                              {Array.isArray(items[r.sku]) && (items[r.sku] as BundleItem[]).length === 0 && (
                                <span className="block text-[12.5px] text-gray-500">ชุดนี้ยังไม่มีรายการส่วนประกอบที่เก็บไว้</span>
                              )}
                              {Array.isArray(items[r.sku]) && (items[r.sku] as BundleItem[]).map((it, k) => (
                                <span key={`${it.sku}-${k}`} className="flex items-start gap-2 py-1 border-b border-gray-50 last:border-0">
                                  <span className="text-[12.5px] text-gray-400 w-4 shrink-0">{k + 1}.</span>
                                  <span className="text-[12.5px] text-gray-800 min-w-0 flex-1">{it.name || it.sku}</span>
                                  <span className="text-[12.5px] text-gray-700 shrink-0">{fmtNum(it.qty)}</span>
                                </span>
                              ))}
                            </span>
                          )}
                        </span>
                      </span>
                    </td>
                    {/* ผลรวมราคาขายของส่วนประกอบ — ตรวจกับ ZORT แล้วตรงเป๊ะ (00073-30-KK = 7,632)
                        ⚠️ null = มีชิ้นส่วนที่ยังไม่มีราคา ⇒ แสดงขีด **ห้ามคิดเป็น 0**
                           เพราะจะได้ราคารวมต่ำกว่าจริงแบบดูสมเหตุสมผล ไม่มีใครจับได้ */}
                    <td className={`${TDR} ${เหมือนZORT ? "font-['Lato','Boon',sans-serif]" : ''}`}>
                      {typeof r.itemsValue === 'number'
                        ? fmtMoney(r.itemsValue)
                        : <span className="text-gray-300" title="มีชิ้นส่วนที่ยังไม่ได้ตั้งราคา จึงรวมไม่ได้">—</span>}
                    </td>
                    <td className={`${TDR} ${เหมือนZORT ? "font-['Lato','Boon',sans-serif]" : ''}`}>{typeof r.sellprice === 'number' ? fmtMoney(r.sellprice) : <span className="text-gray-300">—</span>}</td>
                    {/* 📐 โหมดเหมือน ZORT: คงเหลือ/พร้อมขายเป็นลิงก์ขีดเส้นใต้ (ZORT เปิดป็อปอัปสต็อกรายส่วนประกอบ · DOM 21 ต.ค. 2569)
                        ของเราพาไปจอรายละเอียดชุด ซึ่งมีตารางส่วนประกอบพร้อมสต็อกแบบเดียวกัน — ปลายทางมีจริง ไม่ใช่ลิงก์หลอก */}
                    {(['onhand', 'available'] as const).map((k) => (
                      <td key={k} className={TDR}>
                        {เหมือนZORT && typeof r[k] === 'number'
                          ? <Link href={`/core/bundles/${encodeURIComponent(r.sku)}`} className="underline underline-offset-2 decoration-1" style={{ textDecorationColor: สีจำนวนZORT(r[k] as number) }}
                              title="ดูสต็อกรายส่วนประกอบของชุดนี้"><Qty n={r[k]} unit={r.unit} maybeNegative={k === 'available'} /></Link>
                          : <Qty n={r[k]} unit={r.unit} maybeNegative={k === 'available'} />}
                      </td>
                    ))}
                    <td className={`${TD} ${เหมือนZORT ? 'text-center' : 'text-gray-400'}`}
                      /* 31 ธ.ค. c2 (ตรวจหน้าผ่าน แถว 32): ขีดนี้พิมพ์ตายตัว — ท่อยังไม่ส่งวันหมดอายุรายการมา ⇒ บอกใน title ว่าไม่ได้แปลว่าไม่มี */
                      title="ระบบเรายังไม่ได้ดึงวันหมดอายุรายการจาก ZORT — ขีดนี้ไม่ได้แปลว่าชุดนี้ไม่มีวันหมดอายุ">-</td>
                    <td className={`${TD} ${เหมือนZORT ? 'text-center' : ''}`}>
                      {/* ⚠️ คอมเมนต์เดิมเขียนว่า "ZORT เป็นตัวหนังสือเขียว ไม่ใช่ป้ายกลม" — ผิด
                          วัด DOM 18 ต.ค. 2569: span.z-badge--success ขอบมน 24px พื้น rgb(206,255,241) ⇒ ในโหมดเหมือน ZORT ทำเป็นป้าย
                          (ป้ายปิดใช้งานเป็นเทา = ของเราเอง — ZORT มี 0 แถวที่ปิดใช้งาน ยังไม่มีให้วัด) */}
                      {เหมือนZORT
                        /* 📐 ZORT ป้ายนี้กว้าง ~80 แล้วตัดเป็น 2 บรรทัด "เปิดการใช้ / งาน" (ภาพ 19 ต.ค. 2569)
                           เดิมใส่ whitespace-nowrap กันตัด 4 บรรทัด ⇒ คอลัมน์สถานะกว้างขึ้น บีบชื่อชุดเป็น 6 บรรทัด แถวสูงเกิน ZORT (20.9 → 29.4)
                           ⇒ กว้างคงที่ 80 ให้ตัด 2 บรรทัดเท่า ZORT */
                        /* 🔄 ภาพ ZORT 29 พ.ย. 2569: ป้ายบรรทัดเดียวแล้ว */
                        /* 🔄 30 ธ.ค. ภาพ ZORT v2110/z32: กลับเป็น 2 บรรทัด "เปิดการใช้ / งาน" ป้ายกว้าง 86 สูง 36 (x1143–1228) — ของเราบรรทัดเดียว 87×22 ⇒ เลิก nowrap ให้ตัดตามคอลัมน์ 100 แบบ ZORT · ช่องบนล่าง 3→2 · เลิกเลื่อนลง 1 (ป้ายเรา y330 ZORT y329) */
                        ? <span className="inline-block relative top-[1px] rounded-[24px] px-[12px] py-[3px] text-[14px] leading-[16px] font-['Lato','Kanit',sans-serif]"
                            style={r.active === false ? { color: '#6b7280', background: '#f3f4f6' } : { color: 'rgb(31,144,112)', background: 'rgb(206,255,241)' }}>
                            {r.active === false ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน'}
                          </span>
                        : <span className={r.active === false ? 'text-gray-500' : 'text-emerald-600'}>
                            {r.active === false ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน'}
                          </span>}
                    </td>
                    {/* ⚠️ ZORT โชว์ไอคอนร้านมาร์เก็ตเพลสตรงนี้ แต่ **API ไม่ส่งข้อมูลนี้มาเลย**
                        (Bundle/GetBundles ไม่มีช่อง marketplace) ⇒ มีหัวคอลัมน์ให้ผังตรง
                        แต่ใส่ขีด และเขียนเหตุผลไว้ใต้ตาราง — เหมือนที่ทำกับมูลค่ารายคลัง */}
                    <td className={`${TD} ${เหมือนZORT ? 'text-center' : ''}`}>{/* 31 ธ.ค. c3 (s2200/z32): ตารางตั้งบนล่างเซลล์ 15 ⇒ แถวมีโลโก้หักขอบ -7 บนล่าง ให้สูง 68 เท่า ZORT (15-7+2+16+1+28+5-7+15) · ปุ่มเลื่อนลง top 10 (ไม่กินที่) ตามภาพ: ปุ่ม ZORT ต่ำกว่าเรา 9 */}
                      {เหมือนZORT ? (
                        /* 19 ธ.ค. ภาพคู่: ZORT มีปุ่ม Connect ทุกแถว (ใต้โลโก้ถ้ามี) = ผูกสินค้ากับร้านบนแพลตฟอร์ม (เขียนเข้า ZORT) ⇒ วาดตามผังแต่กดไม่ได้
                           แถวที่รู้แน่ว่าไม่ได้ลงขาย (รายการว่าง) ไม่ใส่ขีด แบบ ZORT · แถวที่ไม่รู้ (ไม่มีข้อมูล) ยังขึ้นขีด */
                        <span className={`flex flex-col items-center relative ${Array.isArray(r.marketplaces) && r.marketplaces.length > 0 ? 'top-[3px] -my-[2px] gap-[2px] pt-[2px] pb-[4px]' : 'top-[1px] gap-1'}`}>{/* 📏 30 ธ.ค. v2110/z32: แถวที่มีโลโก้ ZORT สูง 68 (โลโก้เริ่ม +11 ปุ่ม +28 จากขอบแถว) เราสูง 66 (+9/+31) ⇒ แถวมีโลโก้: บน 2 ช่อง 1 ล่าง 5 = เนื้อ 52 · ปุ่ม Connect: ตั้งความกว้างคอลัมน์ตาม ZORT แล้วกลางคอลัมน์ตรงเอง ⇒ เลิกเลื่อน left 3 */}{/* 📏 แถว 32 ภาพ z32: ปุ่ม Connect ZORT x1271–1333 y348 · ของเรา x1266–1331 y347 ⇒ ขวา 3 ลง 1 · px 10→9 */}
                          {!(Array.isArray(r.marketplaces) && r.marketplaces.length === 0) && <span className="h-4 flex items-center [&_[alt]]:!w-[15px] [&_[alt]]:!h-[15px]">{/* 1 ม.ค. c7 (s0745/z32b · ส้ม วัด3 ①): โลโก้ ZORT 15×15 ห่าง 4 (x1270/1289/1308) เรา 16 ⇒ 15 · ใช้โลโก้ชุดทีมเดิม */}{/* กล่องโลโก้สูงคงที่ 16 เท่าโลโก้ (ZORT กล่องโลโก้กินที่แม้รูปถูกซ่อน) */}<MarketLogos list={r.marketplaces} by={r.marketplacesBy} from={r.marketplacesFrom} /></span>}
                          <button type="button" disabled title="เชื่อมสินค้ากับ Marketplace ต้องทำที่ ZORT — ระบบเรายังเขียนเข้า ZORT ไม่ได้"
                            className="shrink-0 h-[28px] px-[9px] font-['Kanit',sans-serif] text-[12px] font-medium text-[#3e3e3e] bg-white border border-[#adb5bd] rounded-full cursor-not-allowed">Connect</button>
                        </span>
                      ) : <MarketLogos list={r.marketplaces} by={r.marketplacesBy} from={r.marketplacesFrom} />}
                    </td>
                    <td className={`${TD} ${เหมือนZORT ? 'text-center !px-0 relative -left-[2px]' : 'text-right'}`}>{/* 📏 30 ธ.ค. z32: ปุ่ม ⋮ ZORT x1351 เราชิดขวา x1359 ⇒ ช่องขวา 8→16 */}
                      <RowMenu
                        items={[
                          /* ⋮ ลำดับและคำตาม ZORT (อ่าน `<ul>` แถวจริงบน /Bundle/list 15 ต.ค. 2569 23:3x · อ่านอย่างเดียว) 5 รายการ
                             · ขายสินค้า ⇒ เปิด POS ค้นรหัสชุดนี้ให้เลย (POS รับ ?sku= อยู่แล้ว) = กดได้จริง
                             · อัพเดทจำนวนสินค้าไปช่องทางการขายอื่น = **ดันสต็อกขึ้นมาร์เก็ตเพลสจริง** (doupdateMainBundleStock
                               อยู่ในรายการห้ามกดของ ZORT) ⇒ สีเทาพร้อมเหตุ · ของเรามีจอดันสต็อกแยกที่มีด่านของตัวเอง */
                          { label: 'ขายสินค้า', onClick: () => { window.location.href = `/core/pos?sku=${encodeURIComponent(r.sku)}` } },
                          { label: 'พิมพ์เอกสาร', disabled: 'ยังทำไม่ได้ — ยังไม่มีหน้าพิมพ์ของสินค้าเป็นชุด' },
                          /* c11 31 ธ.ค. (ตรวจ2 ข้อ 2): แก้ไข ⇒ หน้าแก้ชุดของเรา /core/bundles/<sku>/edit (มีอยู่แล้ว · หน้านั้นเทียบค่าสดกับ ZORT และยืนยันก่อนเขียนเอง) */
                          { label: 'แก้ไข', onClick: () => { window.location.href = `/core/bundles/${encodeURIComponent(r.sku)}/edit` } },
                          ...([
                            ['ลบ', 'ยังทำไม่ได้ — ลบชุดต้องทำใน ZORT (ย้อนไม่ได้)'],
                            ['อัพเดทจำนวนสินค้าไปช่องทางการขายอื่น', 'ไม่ทำจากจอนี้ — เป็นการดันสต็อกขึ้นมาร์เก็ตเพลสจริง · ใช้จอดันสต็อกของเราที่มีด่านกันพลาด'],
                          ] as const).map(([label, disabled]) => ({ label, disabled })),
                          { label: 'คัดลอกรหัสชุด', onClick: () => { navigator.clipboard?.writeText(r.sku).catch(() => {}) } },
                          /* c15 31 ธ.ค. (ตรวจ2 ข้อ D): เดิมไป /core/stock?q=<รหัสชุด> ได้ 0 รายการ ทางตัน ⇒ ปิดพร้อมเหตุ */
                          { label: 'ดูในจอสินค้า', disabled: 'ยังทำไม่ได้ — รหัสชุดไม่อยู่ในรายการคลังสินค้า (ค้นรหัสชุดในจอคลังแล้วไม่เจอ) · ดูคงเหลือรายคลังของชุดได้ในหน้ารายละเอียดชุดนี้' },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!เหมือนZORT && <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 border-t border-gray-200 bg-white">
              {/* 🔴 **ตอนอยู่แท็บ ต้องใช้จำนวนของแท็บนั้น ไม่ใช่ `total`**
                  `total` ข้ามตัวกรอง only โดยตั้งใจ (ไว้ทำตัวนับแท็บ) ⇒ เอามาทำ "จาก Y" จะเกินจริง
                  ⚠️ ท่อรุ่นเก่าไม่ส่ง rowsMatched ⇒ ไม่รู้ ห้ามเดา · ถอยไปใช้ total เฉพาะตอนอยู่แท็บทั้งหมด */}
              {/* 🔴 ตอนแท็บว่าง ข้อความเดิมอ่านว่า "แสดง 1–0 จาก 0 รายการ" ซึ่งไม่ใช่ภาษาคน
                  (เจอตอนกดแท็บ "ปิดใช้งาน" ที่มี 0 ชุดจริง ๆ — เลขถูกแต่ประโยคพัง) */}
              <span className="text-[12.5px] text-gray-500">
                {rows.length === 0
                  ? 'ไม่มีชุดสินค้าในแท็บนี้'
                  : <>แสดง {fmtNum(offset + 1)}–{fmtNum(shown)} จาก{' '}
                    {typeof จำนวนแท็บนี้ === 'number'
                      ? fmtNum(จำนวนแท็บนี้)
                      : <span className="text-amber-700">ไม่รู้ (ท่อไม่ได้ส่งจำนวนของแท็บนี้มา)</span>} รายการ</>}
              </span>
              <PageNav offset={offset} perPage={perPage} rowsOnPage={rows.length}
                total={typeof จำนวนแท็บนี้ === 'number' ? จำนวนแท็บนี้ : null}
                disabled={loading} onGo={(off) => load(off)}
                onPerPage={(n) => { setPerPage(n); load(0, n) }} />
            </div>}
          </TableWrap>
          {/* 📐 โหมด ZORT: แถบเลขหน้านอกตาราง (เลขหน้าซ้าย · 'จำนวน N รายการ | จำนวนต่อหน้า' ขวา) */}
          {เหมือนZORT && (
            <div className="mt-[22px]">{/* 1 ม.ค. c10 (dev z32b): ตารางจบ y1410 ตรง ZORT แล้ว ปุ่มเลขหน้า ZORT y1434 เรา y1441 ⇒ 29→22 */}{/* 31 ธ.ค. c3 (s2200/z32): แถบเลขหน้า ZORT y1587 เรา y1578 หลังแถวตรงกันแล้ว ⇒ 20→29 */}
              <PageNav ผังZORT offset={offset} perPage={perPage} rowsOnPage={rows.length}
                total={typeof จำนวนแท็บนี้ === 'number' ? จำนวนแท็บนี้ : null}
                disabled={loading} onGo={(off) => load(off)}
                onPerPage={(n) => { setPerPage(n); load(0, n) }} />
            </div>
          )}
          {เลือก.ที่เลือก.length > 0 && (
            <BulkBar>
              <b>เลือก {เลือก.ที่เลือก.length.toLocaleString('th-TH')} รายการ</b>
              <span className="text-gray-500">(เฉพาะหน้านี้)</span>
              <CopyBtn label="คัดลอกรหัส" values={เลือก.ที่เลือก.map((r) => String(r.sku)).filter(Boolean)} onCopy={(v) => { void คัดลอก(v, 'รหัส') }} emptyWhy="ไม่มีรหัส" />
              <button type="button" onClick={เลือก.ล้าง} className="text-blue-600 hover:underline">ล้างที่เลือก</button>
              {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
              <span className="text-gray-500 basis-full">⚠️ คำสั่งชุดของ ZORT (ปิดใช้งาน · Tag · ลบ) เขียนกลับไปที่ ZORT — ของเรายังทำไม่ได้</span>
            </BulkBar>
          )}

          {/* 📤 ผัง ZORT: "Export to Excel ▾" อยู่ใต้ตาราง ชิดซ้าย (อ่านจอ ZORT รายการนี้) */}
          <div className={`${เหมือนZORT ? 'mt-[25px] mb-[9px]' : 'mt-3'} flex items-center gap-2`}>{/* ZORT: ตัวแบ่งหน้า→Export 25 · ใต้ Export +9 (ภาพ REA 1 ธ.ค.) */}
            {/* 📤 ส่งออกสินค้าเป็นชุด ครบทุกหน้า
                ⚠️ **ไม่ส่ง marketplaces=1 ตอนส่งออก** — คอลัมน์ช่องทางต้องยิงถามรายตัวและช้ามาก
                   ⇒ ไฟล์ไม่มีคอลัมน์นั้น และ **เขียนบอกไว้ในหัวไฟล์** ไม่ใช่หายไปเงียบ ๆ
                ⚠️ ราคาสินค้ารวม (itemsValue) เป็น null ได้ = มีชิ้นส่วนที่ยังไม่ได้ตั้งราคา
                   ⇒ ปล่อยให้เว้นว่าง **ห้ามคิดเป็น 0** ไม่งั้นราคารวมต่ำกว่าจริงแบบดูสมเหตุสมผล */}
            <ExportButton
              label="📗 Export to Excel"
              disabled={loading}
              spec={{
                filename: 'สินค้าเป็นชุด',
                scope: q.trim() ? `ค้นหา "${q.trim()}"` : 'ทุกชุด',
                title: 'สินค้าเป็นชุด',
                note: 'ไฟล์นี้ไม่มีคอลัมน์ช่องทางขาย (Marketplace) เพราะต้องยิงถามรายตัว — ดูได้บนจอ'
                  + ` · คงเหลือ/พร้อมขาย ซิงก์จาก ZORT${รอบสต็อก ? ` ${รอบสต็อก}` : ''} · พร้อมขายที่เป็น 0 อาจหมายถึงติดลบ`
                  + ' (ZORT API ไม่ส่งค่าติดลบของช่องนี้)',
                filters: [['คำค้นหา', q.trim() || '(ไม่ได้ค้น)']],
                fetchPage: async (offsetAt, limit) => {
                  const qs = new URLSearchParams({ list: 'bundles', limit: String(limit), offset: String(offsetAt) })
                  if (q.trim()) qs.set('q', q.trim())
                  const r = await fetch(`/api/web/core?${qs}`)
                  const d = await r.json()
                  if (!r.ok || d?.error) throw new Error(d?.error ?? `HTTP ${r.status}`)
                  return { rows: (Array.isArray(d.rows) ? d.rows : []) as Row[], total: typeof d.total === 'number' ? d.total : null }
                },
                header: ['รหัสชุด', 'ชื่อชุด', 'ราคาสินค้ารวม (บาท)', 'ราคาขาย (บาท)', 'คงเหลือ', 'พร้อมขาย', 'หน่วย', 'จำนวนชิ้นส่วน', 'สถานะ'],
                toRow: (r: Row) => [
                  r.sku, r.name ?? null,
                  typeof r.itemsValue === 'number' ? r.itemsValue : null,
                  typeof r.sellprice === 'number' ? r.sellprice : null,
                  typeof r.onhand === 'number' ? r.onhand : null,
                  typeof r.available === 'number' ? r.available : null,
                  r.unit || null,
                  typeof r.itemCount === 'number' ? r.itemCount : null,
                  r.active === false ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน',
                ],
              }}
            />
          </div>

          {fresh.state === 'ok' && (!เหมือนZORT || ดูหมายเหตุ) && <div className="mt-4">{กล่องสูตร}</div>}

          {/* บรรทัด Marketplace: โหมด ZORT พับหลัง ⓘ ยกเว้นมีคำเตือน — เจ้าที่เช็คไม่ได้ · ยังไม่เชื่อม (ผู้ตรวจ 07:37 P2)
              data.note ของท่อเส้นนี้เป็นคำอธิบายสูตร/รอบซิงก์ ไม่ใช่คำเตือน (ยิงดู 1 ธ.ค.) ⇒ อยู่หลัง ⓘ */}
          {/* 📏 แถว 32 (ภาพ ZORT r2112/z32 VH3074): ใต้ Export ของ ZORT ว่างจน Copyright — ย่อหน้าเต็มทำหน้าสูงเกิน 81px
              ⇒ โหมด ZORT ที่ยังไม่กด ⓘ: คำเตือนเหลือบรรทัดสั้นบรรทัดเดียววางลอยในช่องว่างนั้น (ไม่เพิ่มความสูง · ยาวเต็มบรรทัดเคยวัดได้ก้อน 1.03 ⇒ สั้นสุดที่ยังบอกครบว่าเจ้าไหนเช็คไม่ได้ · เหตุอยู่ใน title และหลัง ⓘ) · ยังเห็นบนจอเสมอ ไม่ซ่อน
              · ข้อความเต็มชี้ดูได้ (title) และกด ⓘ ที่มาของตัวเลข ได้ย่อหน้าเต็มเหมือนเดิม */}
          {เหมือนZORT && !ดูหมายเหตุ && (คำเตือนตลาด.ล้ม.length > 0 || คำเตือนตลาด.ไม่เชื่อม.length > 0) && (
            <div className="relative h-0">
              <p className="absolute left-0 right-0 top-[2px] truncate text-[12.5px] leading-[18px] text-amber-700"
                title={['คอลัมน์ Marketplace: สินค้าที่ไม่มีโลโก้ของเจ้านั้นไม่ได้แปลว่าไม่ได้ลงขาย', ...Object.entries(data.marketplacesFailed ?? {}), ...Object.entries(data.marketplacesNotConnected ?? {})].map((x) => typeof x === 'string' ? x : `${x[0]}: ${x[1]}`).join(' · ')}>
                ⚠️{คำเตือนตลาด.ล้ม.length > 0 ? ` ยังเช็ค ${คำเตือนตลาด.ล้ม.join(', ')} ไม่ได้` : ''}{คำเตือนตลาด.ไม่เชื่อม.length > 0 ? ` ยังไม่เชื่อม ${คำเตือนตลาด.ไม่เชื่อม.join(', ')}` : ''} · ⓘ
              </p>
            </div>
          )}
          {(!เหมือนZORT || ดูหมายเหตุ) && <p className="text-[12.5px] text-gray-500 mt-2 leading-relaxed">
            <MarketCoverage checked={data.checkedMarketplaces}
              failed={data.marketplacesFailed} notConnected={data.marketplacesNotConnected}
              at={data.marketplacesAt} />
            {data.note ? ` · ${data.note}` : ''}
          </p>}
        </>
      )}
    </div>
  )
}
