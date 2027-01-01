'use client'
// สินค้า — อ่านจากคลังเงาของเราเอง (D1) ไม่แตะ ZORT
//
// **หน้าตาลอกจากจอ "สินค้า" ของ ZORT ของจริง** (~/claude-shared/zort-ui/02-สินค้า.jpg)
// ผังที่ลอกมา: ชื่อจอ → "จำนวน N รายการ" → ปุ่มขวาบน → แถวค้นหา
//              → แท็บ ทั้งหมด/เปิดใช้งาน/ปิดใช้งาน → ตาราง # · รหัส · ชื่อสินค้า ·
//                ราคาซื้อ · ราคาขาย · คงเหลือ · พร้อมขาย
// ⚠️ **คงเหลือติดลบต้องเป็นสีแดง** — ZORT ทำแบบนี้ (เห็นในภาพ -2 -3) เป็นสัญญาณว่าขายเกิน
// ⚠️ ตัวเลขที่นี่คือ "ภาพถ่ายสต็อกตอนตี 1" ไม่ใช่ยอดสด — ต้องเขียนบอกบนจอเสมอ
//    ปล่อยให้เข้าใจว่าสดจะกลายเป็นจอที่โกหกเงียบ ๆ ตอนของขยับระหว่างวัน
import { HEAD_BTN } from '@/components/zort/headBtn'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import NegVsPush from '@/components/zort/NegVsPush'
import DupSkuNote from '@/components/zort/DupSkuNote'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { QtyZ } from '@/components/zort/qtyColor'
import { fmtMoney, fmtNum } from '@/lib/format'
import { coverageText } from '@/lib/csv-export'
import { skuScopeNote } from '@/lib/sku-scope'
import ExportButton from '@/components/zort/ExportButton'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip, SKIP } from '@/components/ui/ErrorBox'
import { MarketStaleBar } from '@/components/zort/DataFreshness'
import { useSkuImages, pickImage, noImageReason } from '@/lib/sku-images'
import { peekApiCache, putApiCache, ageText } from '@/lib/api-cache'
import { productMenuItems } from '@/lib/product-menu'
import { TH_NO, ROW_LINK, TD_NO,
  PageHead, SearchRow, Tabs, TableWrap, TH, THR, TD, TDR, Num, LinkText, RowMenu, EmptyState, thaiDate, MarketLogos, MarketCoverage, MarketUnreliableBanner, MarketGuessNote, StaleBar, PageNav, RowCheck, BulkBar, TH_CHECK, TD_CHECK, กว้างช่องติ๊ก } from '@/components/zort'
import ImportButton from '@/components/zort/ImportButton'
import AdvancedSearch, { type AdvField } from '@/components/zort/AdvancedSearch'
import BlockedStock from '@/components/zort/BlockedStock'
import { เหมือนZORT, กว้างZ } from '@/lib/โหมดเหมือนzort'
import ไอคอนZ from '@/components/zort/ZortIcon'
import ZortNoImage from '@/components/zort/ZortNoImage'

interface Row {
  /** โหมด ZORT (list=zortproducts · CEO 6 ธ.ค.): categoryid/productid ของ ZORT · noSku = สินค้าไม่มีรหัสใน ZORT (sku ว่างบนจอ · ไม่มีหน้ารายละเอียด) */
  zortId?: string | null; noSku?: boolean
  /** 31 ธ.ค. c2 (คุณ1 อนุมัติ แถว 30): qty/price = null เมื่อท่อไม่ส่งค่า (ไม่รู้ ≠ 0) แบบเดียวกับ buy/available */
  sku: string; name: string; qty: number | null; price: number | null; sold: number
  /** 🖼️ รูปจาก ZORT (ท่อ fc52832 + e2e9634) — `imageFile` คือรูป**ย่อในถังเรา** ใช้กับตารางยาวได้
   *  `imagePath` เป็นไฟล์ดิบ **ห้ามใช้ในตารางนี้** · `''` = ZORT ไม่มีรูป · `null` = ยังไม่รู้
   *  ลำดับทั้งหมดอยู่ที่ `lib/sku-images.ts` ที่เดียว (มีเทสคุม) */
  imageFile?: string | null
  imagePath?: string | null
  /** ราคาซื้อ — **null = ยังไม่ได้กรอก ไม่ใช่ 0** ต้องแสดง "—" ห้ามแสดง ฿0 (281 ตัวเป็นแบบนี้) */
  buy?: number | null
  /** พร้อมขาย — **null = ยังไม่มีในทะเบียน ห้ามเดาว่าเท่ากับคงเหลือ** (ต่างจากคงเหลือจริง 155 ตัว) */
  available?: number | null
  unit?: string | null
  /** หมวดหมู่ของรหัสนี้ตามทะเบียน ZORT (ท่อ gucut-web 361b9f5c · `products.category`)
   *  `null` = ไม่มีหมวด · ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ ทั้งสองกรณี **ไม่เขียนบรรทัดหมวด** (ห้ามเดาจากชื่อ) */
  category?: string | null
  service?: boolean
  active?: boolean | null
  /** ช่องทางที่สินค้าตัวนี้ลงขายอยู่จริง เช่น ["shopee","tiktok"]
   *  ⚠️ มาจาก**รายการสินค้าจริงบนแพลตฟอร์ม** ไม่ใช่จากประวัติการขาย
   *     เคยขายได้ กับ กำลังลงขายอยู่ เป็นคนละเรื่อง */
  marketplaces?: string[]
  /** จับคู่รหัสได้ยังไง (`exact` | `base`) + รหัสเต็มบนแพลตฟอร์มถ้าเป็นการเดา
   *  ⚠️ ต้องโชว์ให้เห็นว่าแถวไหนมาจากการเดา — 98% ตรงตัว แต่ ~1% เดา */
  marketplacesBy?: Record<string, string>
  marketplacesFrom?: Record<string, string[]>
}
interface Resp {
  skip?: string
  day: string; soldDays: number
  total: number; outOfStock: number; low: number; value: number
  /** จำนวนรายการ "บริการ" ทั้งคลัง (ค่าส่ง ค่าซ่อม ฯลฯ) — ของพวกนี้ไม่มีสต็อกจริง */
  services?: number
  /** จำนวนที่ปิดใช้งาน */
  inactive?: number
  /** รอบนี้เช็คแพลตฟอร์มไหนได้บ้าง — ⚠️ จำเป็นมาก
   *  ไม่มีโลโก้ Lazada อ่านได้สองแบบ: "ไม่ได้ลงขายที่ Lazada" กับ "เรายังเช็คไม่ได้"
   *  หน้าตาเหมือนกันเป๊ะแต่คนละความหมาย ⇒ ต้องบอกว่าเช็คอะไรไปบ้าง */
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
  /** จำนวนแถวของแท็บที่เลือกอยู่ — ใช้ทำเลขหน้า ห้ามใช้ total ตอนอยู่แท็บ out/low */
  shown?: number
  /** 🔴 สินค้าใน ZORT ที่ **ไม่มีรหัสสินค้า** จึงเก็บเข้าคลังเงาไม่ได้เลยโดยโครงสร้าง
   *  (คลังเงาใช้ SKU เป็นกุญแจหลัก) — 226 ตัวจาก 2,898 · **สต็อกเป็นศูนย์ทั้งหมด มูลค่า ฿0**
   *  ⚠️ ต้องเขียนบนจอเสมอ ไม่งั้นคนเปิดเทียบกับ ZORT จะเห็นเลขต่างกัน 226 โดยไม่มีคำอธิบาย
   *     กฎเดียวกับของทดสอบที่ซ่อน: **ซ่อนได้ แต่ต้องบอกว่าซ่อน** */
  noSkuInZort?: number
  /** ในบรรดาสินค้าที่ไม่มีรหัส **มีกี่ตัวที่ยังมีของเหลืออยู่**
   *  🔴 ท่อส่งมาให้ตั้งนานแล้ว แต่จอไม่เคยอ่าน (เจอ 6 ก.ย. 2569 ตอนไล่เทียบคีย์ที่ท่อส่ง vs ที่จออ่าน)
   *     ⇒ จอเขียนตายตัวว่า "สต็อกเป็นศูนย์ทั้งหมด" ซึ่ง **เป็นคำกล่าวอ้างที่ไม่มีใครตรวจ**
   *     วันที่มีสินค้าไม่มีรหัสแต่มีของ ประโยคนั้นกลายเป็นเท็จเงียบ ๆ
   *     และของพวกนั้นคือ **สต็อกที่ระบบเราตามไม่ได้เลย** (คลังเงาใช้ SKU เป็นกุญแจ) */
  noSkuWithStock?: number
  /** จำนวนสินค้าทั้งหมดที่ ZORT มี (รวมตัวที่ไม่มีรหัส) */
  zortTotal?: number
  /** 🆕 ฝั่งจอใส่เอง (ไม่ใช่คีย์ของท่อ): true = แถวในตารางมาจาก list=zortproducts ซึ่ง **รวม** สินค้าไม่มีรหัสแล้ว
   *  ไม่มี/false = แถวมาจาก list=stock (มีแต่สินค้ามีรหัส) ⇒ โหมด ZORT ต้องขึ้น ⚠️ ว่าไม่รวมกี่ตัว (แถว 30 ตรวจ2 ข้อ A) */
  fromZortList?: boolean
  /** 🔑 **เส้นนี้ไม่มีช่อง `applied`** (ยิงตรวจ 17 ก.ย. 2569 — 6 จาก 8 เส้นที่จอเราใช้มี แต่เส้นนี้ไม่มี)
   *  มีแต่ **echo กระจายที่ชั้นบน**: `only` · `kind` · `limit` · `offset`
   *  ⇒ เอามาเทียบได้เหมือน `applied` ของจออื่น (ค่าที่ไม่ได้ส่ง ท่อคืน `null` เป๊ะ ⇒ เทียบตรง ๆ ไม่เตือนหลอก)
   *  ⚠️ **ไม่ echo `q` · `category` · `sort`** ⇒ สามตัวนี้จอยืนยันจากคำตอบไม่ได้ ต้องพึ่งค่าควบคุมที่ยิงมือ
   *  ✅ **แก้แล้วฝั่งท่อ 19 ก.ย. 2569** (gucut-web b393950) — เส้นนี้เติม `applied` + `appliedNote`
   *     เหตุ: ฝั่งท่อวางเส้นทั้ง 24 เส้นเรียงกันแล้วเห็นว่า 11 เส้นส่ง `applied` อีก 13 ไม่ส่ง
   *     และสองเส้นที่ใหญ่ที่สุด (`list=orders` · `list=stock`) **กรองด้วย `q` จริง (2,674 → 0)
   *     แต่ไม่บอกว่ากรอง** ⇒ จอเขียนได้แค่ "ไม่พบ" โดยไม่บอกว่าไม่พบอะไร
   *  ⚠️ ยังไม่ deploy ตอนที่เขียนจอนี้ ⇒ **ไม่มีคีย์ = ไม่เขียนคำกำกับ** (ไม่ใช่เดาว่ากรองแล้ว) */
  applied?: { q?: string | null; category?: string | null; sort?: string | null; only?: string | null; kind?: string | null } | null
  appliedNote?: string
  /** 🔍 ช่องค้นหาขั้นสูงที่ท่อกรองได้จริง (gucut-web 5aca9686) — **จอเปิดช่องเฉพาะที่อยู่ในนี้**
   *  ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ ไม่มีช่องเลย (ช่องที่กรอกแล้วไม่กรอง แย่กว่าไม่มีช่อง) */
  advancedFiltersSupported?: string[] | null
  /** ช่องที่ ZORT มีแต่ท่อบอกเองว่าไม่มีข้อมูล ⇒ จอโชว์เหตุตามคำของท่อ ไม่แต่งเอง */
  advancedFiltersUnavailable?: Record<string, string> | null
  only?: string | null
  kind?: string | null
  limit: number; offset: number; rows: Row[]
  /** คีย์ใหม่ความหมายเดียว — แถวที่เข้าเงื่อนไขทั้งหมด (แทน shown ที่กำกวม) */
  rowsMatched?: number
  rowsReturned?: number
  /** 🔃 **ท่อประกาศคีย์ที่เรียงได้เอง** — จอจึงไม่ต้องพิมพ์รายชื่อค้างไว้ (ค้างแล้วเน่า) */
  sortsSupported?: string[]
  /** คีย์ที่ส่งไปแล้วท่อ **ไม่ได้ใช้** (คืนค่าที่ใช้จริงใน `sortApplied` แทน) — `null` = ใช้ตามที่ขอ */
  sortIgnored?: string | null
  sortApplied?: string | null
}

const PAGE = 50
/* 📏 จำนวนต่อหน้า: ชุดตัวเลือก (10/20/50/100 แบบ ZORT) อยู่ใน `components/zort/PageNav.tsx`
   ZORT ตั้งต้นที่ 20 · จอนี้ตั้งต้นที่ 50 มาแต่เดิม **คงไว้** เพราะเปลี่ยนแล้วคนที่ใช้อยู่ต้องกดไล่หน้าถี่ขึ้น */

/** URL รูปดิบจาก ZORT/มาร์เก็ตเพลส — ใช้เฉพาะตอนไม่มีรูปย่อในถังเรา
 *  ⚠️ คืนค่าเฉพาะ https เท่านั้น (ตัวย่อรูปของ Next รับ http ไม่ได้ตามที่ตั้งไว้ใน next.config)
 *     และต้องเป็นโฮสต์ที่อนุญาตไว้แล้ว ไม่งั้น Next จะโยน error ทั้งจอ ไม่ใช่แค่รูปนั้นพัง */
const โฮสต์รูปที่อนุญาต = ['image.zort.co.th', 'cf.shopee.co.th', '.slatic.net', 'i.ibb.co']
function รูปดิบของZORT(row: { imagePath?: string | null }): string | null {
  const u = typeof row?.imagePath === 'string' ? row.imagePath.trim() : ''
  if (!u.startsWith('https://')) return null
  try {
    const host = new URL(u).hostname
    return โฮสต์รูปที่อนุญาต.some((h) => host === h || host.endsWith(h)) ? u : null
  } catch { return null }
}

/* ตัวเลือกเรียง — **ลอกความสามารถจาก ZORT** (อ่านของจริง 18 ก.ย. 2569)
   จอ ZORT เรียงด้วยลิงก์ `mysort=` บนหัวคอลัมน์ 6 ช่อง:
     code · name · purchaseprice · sellprice · stock · availablestock
   ⚠️ `sold` (ขายดีก่อน) เป็นของเราเอง ZORT ไม่มี — **เก็บไว้** เพราะมีมาก่อนและร้านใช้จริง
   ⚠️ ป้ายต้องเป็นคำที่คนอ่านเข้าใจ ไม่ใช่ชื่อค่าดิบของ API
   🔑 **รายชื่อนี้ไม่ใช่คำกล่าวอ้างว่าท่อทำได้** — ท่อประกาศ `sortsSupported` มาเองทุกคำตอบ
      จอจึงเปิด/ปิดหัวคอลัมน์ **จากคำประกาศของรอบนั้น** ไม่ใช่จากรายชื่อที่พิมพ์ค้างไว้ที่นี่
      (วัดจริง 14 ต.ค. 2569: ท่อรองรับ 10 คีย์ · ยิงทีละคีย์แล้วลำดับต่างกันจริงทั้งหมด ·
       คีย์ที่ไม่รู้จักถูกตีกลับทาง `sortIgnored` ไม่ใช่เมินเงียบ) */
const SORTS = [
  { id: 'qty', label: 'ของใกล้หมดก่อน' },
  { id: 'qtydesc', label: 'ของเยอะก่อน' },
  { id: 'availablelow', label: 'พร้อมขายน้อยก่อน' },
  { id: 'sold', label: 'ขายดีก่อน' },
  { id: 'sku', label: 'เรียงตามรหัส' },
  { id: 'name', label: 'เรียงตามชื่อ' },
  { id: 'price', label: 'ราคาขายมากก่อน' },
  { id: 'pricelow', label: 'ราคาขายน้อยก่อน' },
  { id: 'buy', label: 'ราคาซื้อมากก่อน' },
  { id: 'available', label: 'พร้อมขายมากก่อน' },
  { id: 'created', label: 'ใหม่สุดก่อน' },
]

/** หัวคอลัมน์ที่กดเรียงได้ — คู่ (มากก่อน · น้อยก่อน) · `null` = ท่อมีทางเดียว
 *  🔑 ลำดับคอลัมน์และสิทธิ์การกด **ตรงกับ ZORT 6 ช่อง** (จด 14 ต.ค. 2569 · code · name · purchaseprice ·
 *     sellprice · stock · availablestock) — ของที่ ZORT กดไม่ได้ เราก็ไม่ทำให้กดได้ */
const หัวที่เรียงได้: Record<string, { มากก่อน: string; น้อยก่อน: string | null }> = {
  รหัส: { มากก่อน: 'sku', น้อยก่อน: null },
  ชื่อสินค้า: { มากก่อน: 'name', น้อยก่อน: null },
  ราคาซื้อ: { มากก่อน: 'buy', น้อยก่อน: null },
  ราคาขาย: { มากก่อน: 'price', น้อยก่อน: 'pricelow' },
  คงเหลือ: { มากก่อน: 'qtydesc', น้อยก่อน: 'qty' },
  พร้อมขาย: { มากก่อน: 'available', น้อยก่อน: 'availablelow' },
}

function CoreStockInner() {
  /* กรองตามหมวด — มาจากลิงก์ชื่อหมวดในจอหมวดหมู่ (เจ้าของร้านจับได้ 8 ก.ย. ว่า ZORT กดได้แต่เราไม่)
     ค่าพิเศษ '(ยังไม่ได้จัดหมวดใน ZORT)' = แถว category ว่าง (สัญญากับท่อ 66d2c0f · จับคู่ตรงตัวไม่ใช่ LIKE) */
  const sp = useSearchParams()
  const [category, setCategory] = useState(() => sp.get('category') ?? '')
  /* 🗂️ รายชื่อหมวดสำหรับตัวเลือก — **โหลดตอนกดเท่านั้น** ไม่โหลดพร้อมจอ
     เพราะจอนี้มีกติกาของตัวเองว่าต้องไม่กลายเป็นตัวกินเครดิตเสียเอง (ดูหัวไฟล์)
     🔑 **ตัวเลขข้างชื่อหมวดใช้ได้จริง** — ยิงเทียบแล้ว 18 ก.ย. 2569:
        `list=categories` ให้ skus 218/182/172 · `list=stock&category=` ให้ total 218/182/172 **ตรงกันเป๊ะ**
        ⇒ มาจากกติกาเดียวกัน วางคู่กันได้โดยไม่ต้องเขียนกำกับส่วนต่าง
        (ต่างจากเคส 2 ก.ย. 2569 ที่ตัวนับมาจากทั้งคลัง แต่แถวกรองจาก 400 แถวแรก) */
  const [cats, setCats] = useState<{ name: string; skus: number }[] | null>(null)
  const [catsErr, setCatsErr] = useState('')
  const [catsLoading, setCatsLoading] = useState(false)
  const โหลดหมวด = useCallback(async () => {
    if (cats || catsLoading) return
    setCatsLoading(true); setCatsErr('')
    try {
      const j = await fetch('/api/web/core?list=categories').then((r) => r.json())
      const rows = Array.isArray(j?.rows) ? j.rows : []
      if (!rows.length) throw new Error('ท่อไม่ได้ส่งรายชื่อหมวดมา')
      setCats(rows
        .map((r: { cat_name?: string; name?: string; skus?: number }) => ({
          name: String(r.cat_name ?? r.name ?? ''), skus: Number(r.skus) || 0,
        }))
        .filter((r: { name: string }) => r.name))
    } catch (e) {
      /* ⚠️ โหลดไม่ได้ต้องบอก ไม่ใช่เงียบแล้วโชว์รายการว่าง — รายการว่างอ่านได้ว่า "ไม่มีหมวด" */
      setCatsErr(String(e instanceof Error ? e.message : e))
    } finally { setCatsLoading(false) }
  }, [cats, catsLoading])

  /* 🔴 **รับ `?q=` จาก URL ด้วย** (แก้ 16 ก.ย. 2569 · เจอตอนไล่ตามลิงก์ข้ามจอ)
     จออื่นลิงก์เข้ามาด้วย `?q=<รหัสสินค้า>` อยู่ **4 จุด**: จอสินค้าเป็นชุด (2 จุด) ·
     จอรายละเอียดใบซื้อ · จอรายละเอียดหมวดหมู่ ("ดูในจอคลังสินค้า")
     เดิมจอนี้อ่านแต่ `category` ⇒ กดลิงก์แล้วได้ **รายการทั้งคลัง 2,666 ตัว** ช่องค้นหาว่างเปล่า
     ⇒ คนกดต้องพิมพ์รหัสค้นเองอีกรอบ = ลิงก์ที่สัญญาว่าจะพาไปหาของ แต่ไม่พาไปถึง */
  const [q, setQ] = useState(() => sp.get('q') ?? '')
  /* 🗂 **ลำดับตั้งต้นตาม ZORT = พร้อมขาย น้อยก่อน** (อ่าน 10 แถวแรกของ /Product/list 16 ต.ค. 2569:
     พร้อมขาย −468.5 · −249 · −176 · −75 · −20 · −8 · −4 เรียงขึ้น · แถว N/A คือสินค้าบริการ)
     เดิมเราใช้ `qty` (คงเหลือน้อยก่อน) ⇒ ลำดับไม่ตรง ZORT · คีย์ `availablelow` ท่อรองรับอยู่แล้ว (sortsSupported) */
  /* 🔄 1 ธ.ค. 2569: ZORT /Product/list ตอนนี้เรียงใหม่สุดก่อน (อ่านสด: TEST-20260918 · 00657-11.8-NW · 00657-11.5-KK) — ไม่ใช่พร้อมขายน้อยก่อนแล้ว
     ⇒ โหมด ZORT ตั้งต้น 'created' (ท่อเพิ่ม 2165e67a · CEO ยิงยืนยันตรง ZORT) · ไม่ใช่คำสั่งท่านประธาน · ปุ่ม 'พร้อมขายน้อยก่อน' คงอยู่ในตัวเลือก */
  const [sort, setSort] = useState(เหมือนZORT ? 'created' : 'availablelow')
  /** ⓘ บนแถวหัวจอ (CEO 02:37 · 07:27): ส่วน 'ข้อมูลเพิ่มเติม (ZORT ไม่มี)' ใต้ตาราง — นับคำเตือนบนปุ่ม (เห็นโดยไม่กด สีเตือน) */
  const [ดูเพิ่ม, setดูเพิ่ม] = useState(false)
  const [เตือน, setเตือน] = useState<Record<string, boolean>>({})
  /* callback คงที่ต่อชื่อ (ตรวจ 10:39 P3): ของเดิม useCallback ชั้นนอก ⇒ รายงานเตือน('x') ได้ฟังก์ชันใหม่ทุก render ⇒ effect ลูกยิงซ้ำทุกรอบ */
  const รายงานเตือน = useMemo(() => {
    const ทำ = (ชื่อ: string) => (มี: boolean) => setเตือน((o) => (o[ชื่อ] === มี ? o : { ...o, [ชื่อ]: มี }))
    const คลัง: Record<string, (มี: boolean) => void> = { blocked: ทำ('blocked'), negpush: ทำ('negpush'), dup: ทำ('dup') }
    return (ชื่อ: 'blocked' | 'negpush' | 'dup') => คลัง[ชื่อ]
  }, [])
  const จำนวนเตือน = Object.values(เตือน).filter(Boolean).length
  /** ตรวจ 10:39: แถบท้ายตาราง (ซ่อนในโหมด ZORT) มีสถานะดึงมาร์เก็ตเพลส — ดึงไม่สำเร็จ/ไม่ได้เชื่อม ต้องนับบนปุ่ม ⓘ ด้วย (นับหลังโหลด ดูด้านล่าง) */
  const เลื่อนไปส่วนเพิ่ม = useRef<HTMLDivElement>(null)
  /* 🔍 ค้นหาขั้นสูงแบบ ZORT (`#searchAdvance` ของ /Product/list อ่าน DOM 15 ต.ค. 2569: ช่วงราคาขาย · ช่วงราคาซื้อ …)
     ⚠️ ส่งเฉพาะช่องที่กรอก และเฉพาะที่ท่อประกาศว่ารับ — ดู `advancedFiltersSupported` */
  const [advOpen, setAdvOpen] = useState(false)
  /* ➕ code · name แยกจากช่องค้นหารวม แบบ ZORT (searchcode · searchname) — ท่อ 5aca9686 ประกาศรับแล้ว */
  const [ช่วงราคา, setช่วงราคา] = useState({ code: '', name: '', sellmin: '', sellmax: '', buymin: '', buymax: '' })
  const [tab, setTab] = useState<'all' | 'out' | 'low' | 'active' | 'inactive'>('all')
  // ⚠️ ค่าตั้งต้นซ่อน "บริการ" (ค่าส่ง · ค่าซ่อม · ค่าน้ำมัน ฯลฯ) ออกจากจอสินค้า
  //    เพราะของพวกนี้ไม่มีสต็อกจริง แต่ติดลบหนัก (-712 · -200) เลยยึดสองแถวบนสุด
  //    ของแท็บ "ของหมด" ⇒ จอที่คนเปิดดูว่า "ต้องสั่งอะไร" ขึ้นของที่สั่งไม่ได้ก่อน
  // ⚠️ **แต่ต้องไม่ซ่อนเงียบ** — เขียนบนจอว่าซ่อนอะไรไว้กี่รายการ + กดกลับได้
  //    ไม่งั้นวันหนึ่งจะมีคนหา "ค่าบริการซ่อม" แล้วไม่เจอ นึกว่าข้อมูลหาย
  /* 📐 โหมดเหมือน ZORT (ภาพ /Product/list 20 ต.ค. 2569): ZORT แสดงบริการด้วย (00747 · 04414 อยู่บนสุด สต็อก N/A) ⇒ ตั้งต้นแสดงทั้งหมด · ปุ่มซ่อนบริการยังกดได้ */
  const [kind, setKind] = useState<'goods' | 'all'>(เหมือนZORT ? 'all' : 'goods')
  const [offset, setOffset] = useState(0)
  const [perPage, setPerPage] = useState(เหมือนZORT ? 20 : PAGE)  // ZORT /Product/list ตั้งต้น 20 ต่อหน้า (ภาพ REA 1 ธ.ค.: 145 หน้า)
  /* ☑️ **เลือกหลายแถวแล้วสั่งงานเป็นชุด** — ZORT ทำแบบนี้ (ติ๊กแล้วมีปุ่ม "คำสั่ง" กับ "พิมพ์เอกสาร" โผล่)
     วัดจอจริง 16 ก.ย. 2569: เมนู "คำสั่ง" ของ ZORT มี 7 อย่าง —
     ซื้อสินค้า · ขายสินค้า · โอนสินค้า · ปักหมุดไว้บนสุด · ถอนหมุดจากบนสุด · จัดหมวดหมู่ · เพิ่ม Tag
     ⚠️ ของเราทำได้จริงแค่ **พิมพ์ฉลาก** กับ **คัดลอกรหัส** ⇒ ใส่แค่สองอย่างนี้
        ที่เหลือเขียนบอกว่ายังทำไม่ได้ **ห้ามทำปุ่มที่กดแล้วไม่เกิดอะไร**
     🔴 ล้างที่เลือกทุกครั้งที่โหลดใหม่ — ไม่งั้นติ๊กไว้หน้า 1 แล้วเปลี่ยนตัวกรอง
        จะเหลือรหัสที่ **มองไม่เห็นบนจอ** ค้างอยู่ในคำสั่ง (คนกดพิมพ์แล้วได้ของที่ไม่ได้ตั้งใจ) */
  const [picked, setPicked] = useState<string[]>([])
  /* ☑️ ZORT มีช่องติ๊กทุกแถว รวมแถวสินค้าไม่มีรหัส (ภาพ ZORT x_prod/s00 แถว 7–8 · 21 ธ.ค. ตรวจ2)
     ⇒ แถวไม่มีรหัสใช้คีย์ ~z:<zortId> แทน · พิมพ์ฉลาก/คัดลอกรหัสใช้เฉพาะคีย์ที่เป็นรหัสจริง */
  const คีย์แถว = (r: Row) => (r.noSku ? `~z:${r.zortId}` : r.sku)
  const pickedSkus = picked.filter((k) => !k.startsWith('~z:'))
  const [copyMsg, setCopyMsg] = useState('')
  /** คัดลอกรหัสที่เลือกลงคลิปบอร์ด — **ต้องบอกผลทุกครั้ง**
   *  คลิปบอร์ดล้มได้จริง (เบราว์เซอร์ไม่อนุญาต/ไม่ใช่ https) ⇒ เงียบไว้ = คนไปวางแล้วได้ของเก่า */
  const copySkus = async (list: string[]) => {
    try {
      await navigator.clipboard.writeText(list.join(','))
      setCopyMsg(`คัดลอกแล้ว ${list.length.toLocaleString('th-TH')} รหัส`)
    } catch {
      setCopyMsg('คัดลอกไม่สำเร็จ — เบราว์เซอร์ไม่อนุญาตให้เขียนคลิปบอร์ด (ลองเลือกข้อความแล้วคัดลอกเอง)')
    }
    setTimeout(() => setCopyMsg(''), 6000)
  }
  const [data, setData] = useState<Resp | null>(null)
  /** แถบท้ายตาราง (ซ่อนในโหมด ZORT) บอกมาร์เก็ตเพลสที่ดึงไม่สำเร็จ/ไม่ได้เชื่อม ⇒ นับเป็นคำเตือนบนปุ่ม ⓘ (ตรวจ 10:39) */
  const ตลาดเตือน = Object.keys(data?.marketplacesFailed ?? {}).length + Object.keys(data?.marketplacesNotConnected ?? {}).length > 0
  /** 31 ธ.ค. แถว 30: โหมด ZORT แถบ "คอลัมน์ Marketplace เป็นภาพเก่า" ZORT ไม่มี ⇒ ย้ายเข้าส่วน ⓘ ใต้ตาราง และนับบนปุ่ม (คำเตือนจริง ไม่ลบ) */
  const ตลาดเก่า = data?.marketplacesStale === true
  const คำเตือนรวม = จำนวนเตือน + (ตลาดเตือน ? 1 : 0) + (เหมือนZORT && ตลาดเก่า ? 1 : 0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // ⚠️ ค่าเริ่มต้นคือซ่อน — แต่ต้องกดดูได้เสมอ ของที่ซ่อนแล้วเปิดดูไม่ได้คือของที่หายไป
  const [showTest, setShowTest] = useState(false)
  // รูปสินค้า — โหลดแผนที่ SKU→ไฟล์ครั้งเดียวต่อการเปิดเว็บ
  const imgOf = useSkuImages()

  /** อายุของข้อมูลที่กำลังโชว์ — ไม่ null = กำลังโชว์ของเก่าและยังดึงของใหม่ไม่เสร็จ */
  const [staleAge, setStaleAge] = useState<number | null>(null)
  /** ⚠️ ยิงของใหม่พลาด **แต่ยังโชว์ของเก่าอยู่** — ต้องเปลี่ยนข้อความบนแถบ ไม่ใช่เอาแถบออก
   *  เอาแถบออก = จอโชว์ตัวเลขอายุ 60 วิ โดยไม่มีอะไรบอกว่ามันเก่า */
  const [staleFailed, setStaleFailed] = useState(false)
  /** ตัวกรองที่ท่อ echo กลับมาไม่ตรงกับที่จอส่งไป — ว่าง = ตรงกันดี */
  const [echoWarn, setEchoWarn] = useState('')

  /* ⚠️ `qText` ต้องรับเป็นพารามิเตอร์ได้ — `setQ()` ยังไม่มีผลในรอบเดียวกัน
     ⇒ ปุ่ม "ค้นทีละคำ" ที่ setQ แล้วเรียก load() เฉย ๆ จะยิงด้วยคำเดิม (เจอคลาสนี้มาแล้วที่จอเอกสารบัญชี) */
  const load = useCallback(async (off = 0, sortId = sort, tabId = tab, kindId = kind, qText = q, size = perPage) => {
    setLoading(true)
    setError('')
    try {
      // ⚠️ `marketplaces=1` ต้องส่งเสมอ ไม่งั้นคอลัมน์ Marketplace ว่างทุกแถวแบบเงียบ ๆ
      //    (ยิงของจริงเทียบแล้ว: ไม่ส่ง → marketplaces:null · ส่ง → ['shopee'] · 3 ก.ย. 2569)
      const qs = new URLSearchParams({
        list: 'stock', sort: sortId, limit: String(size), offset: String(off), marketplaces: '1',
      })
      // กรองฝั่งเซิร์ฟเวอร์แล้ว — แท็บจึงกรองทั้งคลังจริง ไม่ใช่แค่หน้าที่กำลังดู
      if (tabId !== 'all') qs.set('only', tabId)
      if (kindId === 'goods') qs.set('kind', 'goods')
      if (qText.trim()) qs.set('q', qText.trim())
      if (category) qs.set('category', category)
      for (const [k, v] of Object.entries(ช่วงราคา)) if (v.trim()) qs.set(k, v.trim())
      /* ⚡ **กดเมนูกลับมาแล้วเห็นของเดิมทันที แล้วค่อยอัปเดตเบื้องหลัง**
         ฝั่งท่อวัดแล้ว: เวลา = 1.1 วิคงที่ + 0.27 วิต่อการยิงฐาน 1 รอบ
         1.1 วินาทีนั้นลบไม่ได้ถ้ายังยิงอยู่ ⇒ ทางเดียวที่เร็วกว่านั้นคือ **ไม่ยิง**
         ⚠️ `url` เป็นคีย์แคช และมันรวมพารามิเตอร์ทุกตัวแล้ว (sort/only/kind/q/limit/offset)
            **ห้ามตัดตัวไหนออกจากคีย์** ไม่งั้นสลับแท็บ/ค้นหาแล้วเห็นข้อมูลของตัวกรองก่อนหน้า */
      const url = `/api/web/core?${qs}`
      setStaleFailed(false)
      const cached = peekApiCache<Resp>(url)
      if (cached) {
        setData(cached.data)
        setPicked([])
        setOffset(off)
        setStaleAge(cached.ageMs)
        setLoading(false) // ← มีของให้ดูแล้ว ไม่ต้องขึ้นจอโหลด
      }

      const res = await fetch(url)
      const d = await res.json()
      if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
      /* 📐 โหมด ZORT มุมมองตั้งต้น (ไม่กรอง · ไม่เลือกแท็บ/หมวด/ช่วงราคา · เรียงตั้งต้น): แถว+จำนวนจาก list=zortproducts
         (รวมสินค้ามีรหัส 2,674 + ไม่มีรหัส 226 = 2,900 · เรียง zortId มาก→น้อย ตามลำดับจอ ZORT — วัดจากภาพ ไม่ใช่ค่าที่ ZORT ประกาศ)
         ตัวเลขสรุปอื่นยังมาจาก list=stock · ⚠️ onhand/available ของเส้นนี้ = รอบซิงก์สินค้าล่าสุด (ไม่ใช่ภาพถ่ายสต็อกรายวัน) */
      /* 🆕 31 ธ.ค. 2569 แถว 30 (ตรวจ2 ข้อ A): ท่อ zortproducts เรียงได้ทุกช่องแล้ว (gucut-web 3ba84ab3 · ขึ้นเว็บแล้ว)
         ⇒ ทุก sort ใช้เส้นนี้ (รวมไม่มีรหัส ตารางเท่าหัว 2,900) ยกเว้น sold — ยอดขายอยู่ที่ list=stock เท่านั้น
         (ท่อตอบ 400 ถ้าส่ง sold) ⇒ sold ยังใช้ list=stock + ⚠️ "ไม่รวมสินค้าไม่มีรหัส N ตัว" (fromZortList ไม่ถูกตั้ง) */
      const มุมมองZORT = เหมือนZORT && tabId === 'all' && kindId === 'all' && !category && sortId !== 'sold'
        && Object.values(ช่วงราคา).every((v) => !v.trim())
      if (มุมมองZORT) {
        const zq = new URLSearchParams({ list: 'zortproducts', marketplaces: '1', limit: String(size), offset: String(off), sort: sortId })
        if (qText.trim()) zq.set('q', qText.trim())
        const zr = await fetch(`/api/web/core?${zq}`)
        const z = await zr.json().catch(() => null)
        if (zr.ok && z && !z.error && Array.isArray(z.rows)) {
          d.rows = z.rows.map((r: Record<string, unknown>) => ({
            zortId: r.zortId == null ? null : String(r.zortId), noSku: r.sku == null,
            sku: r.sku == null ? '' : String(r.sku), name: String(r.name ?? ''),
            qty: typeof r.onhand === 'number' ? r.onhand : null, price: typeof r.sellprice === 'number' ? r.sellprice : null, sold: 0, /* 31 ธ.ค. c2: ขาดช่อง = null ไม่ใช่ 0 */
            buy: typeof r.purchasePrice === 'number' ? r.purchasePrice : null,
            available: typeof r.available === 'number' ? r.available : null,
            unit: (r.unit as string) ?? null, category: (r.category as string) ?? null, active: (r.active as boolean) ?? null,
            imagePath: (r.imagePath as string) ?? null, imageFile: (r.imageFile as string) ?? null,
            ...('marketplaces' in r ? { marketplaces: r.marketplaces as string[] | undefined, marketplacesBy: r.marketplacesBy as Record<string, string>, marketplacesFrom: r.marketplacesFrom as Record<string, string[]> } : {}),
          }))
          d.total = typeof z.total === 'number' ? z.total : d.total
          /* ตัวนับหัวจอ/แถบเลขหน้าอ่าน rowsMatched/shown ก่อน total ⇒ ตั้งให้เป็นยอดรวมของเส้นนี้ (2,900 ตรงจอ ZORT) */
          if (typeof z.total === 'number') { d.rowsMatched = z.total; d.shown = z.total }
          d.fromZortList = true
          for (const k of ['checkedMarketplaces', 'marketplacesAt', 'marketplacesNotConnected', 'marketplacesFailed']) if (k in z) d[k] = z[k]
        }
        /* อ่าน zortproducts ไม่ได้ ⇒ ใช้ list=stock เดิม (ไม่ทิ้งจอว่าง) */
      }
      /* 🔴 **ตอบ 200 ไม่ได้แปลว่าทำให้** — เทียบตัวกรองที่ท่อ echo กลับมากับที่เราส่งไป
         เส้นนี้ไม่มี `applied` แบบจออื่น แต่ echo `only`/`kind` ที่ชั้นบน (ยิงยืนยันรูปแบบแล้ว
         17 ก.ย. 2569: ไม่ส่ง ⇒ `null` · ส่ง ⇒ ค่าเดิมเป๊ะ ⇒ เทียบได้โดยไม่เตือนหลอก)
         ถ้าวันใดท่อเมินแท็บเงียบ ๆ ตัวนับกับแถวจะมาคนละกติกา = โรคประจำโปรเจกต์ข้อ 2 ก.ย. 2569 */
      const ส่งไป = { only: tabId !== 'all' ? tabId : null, kind: kindId === 'goods' ? 'goods' : null }
      const ไม่ตรง = (['only', 'kind'] as const)
        .filter((k) => (ส่งไป[k] ?? null) !== (d?.[k] ?? null))
        .map((k) => `${k === 'only' ? 'แท็บ' : 'ชนิด'}: ขอ ${ส่งไป[k] ?? 'ทั้งหมด'} แต่ท่อใช้ ${d?.[k] ?? 'ทั้งหมด'}`)
      setEchoWarn(ไม่ตรง.join(' · '))
      putApiCache(url, d)
      setData(d)
      setOffset(off)
      setPicked([])
      setStaleAge(null)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
      // ⚠️ **ห้ามล้าง staleAge ตรงนี้** ของเก่ายังอยู่บนจอ ⇒ แถบต้องอยู่ต่อ แค่เปลี่ยนข้อความ
      setStaleFailed(true)
    } finally {
      setLoading(false)
    }
  /* 🔴 **ต้องมี `category` ใน deps** (แก้ 18 ก.ย. 2569)
     เดิมไม่มี และไม่มีใครเห็นบั๊ก เพราะหมวดตั้งค่าได้จาก URL ตอนเปิดจอเท่านั้น
     ⇒ ตอนเปิดจอ closure ได้ค่าถูกอยู่แล้ว · พอเพิ่มตัวเลือกหมวดบนจอ **บั๊กโผล่ทันที**:
       กดเลือกหมวด → จอยิงใหม่จริง แต่ closure เก่าไม่มีค่าหมวด ⇒ คำขอไม่มี `category=`
       ⇒ จอโชว์ป้าย "กรองหมวด: X" แต่แถวเป็นชุดเดิมทั้งชุด = **คนอ่านเชื่อว่ากรองแล้ว**
     (โรคเดียวกับตัวกรองเงียบที่ไล่กวาดอยู่ ต่างกันแค่ว่ารอบนี้เงียบที่ฝั่งจอ ไม่ใช่ฝั่งท่อ) */
  }, [q, sort, tab, kind, perPage, category, ช่วงราคา])

  /* โหลดครั้งแรก + เมื่อหมวดเปลี่ยน — `q` ตั้งต้นจาก URL ถูกส่งไปด้วยเพราะ `load` อ่านค่าจาก state ปัจจุบัน
     ⚠️ ห้ามใส่ `q` ใน deps — ไม่งั้นจอจะยิงท่อทุกตัวอักษรที่พิมพ์ (ช่องค้นหาต้องกด Enter เท่านั้น) */
  useEffect(() => { load(0) }, [category]) // eslint-disable-line react-hooks/exhaustive-deps
  /* ⚠️ กดล้างช่วงราคาแล้วต้องยิงใหม่ด้วยค่าว่าง — `load` ในรอบที่กดยังถือค่าเก่า ⇒ รอให้ state เปลี่ยนจริงก่อน
     (ไม่ยิงตอนพิมพ์ทีละตัว: ยิงเฉพาะเมื่อปุ่มล้างตั้งธงไว้) */
  const รอโหลดหลังล้าง = useRef(false)
  useEffect(() => {
    if (!รอโหลดหลังล้าง.current) return
    รอโหลดหลังล้าง.current = false
    load(0)
  }, [ช่วงราคา]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ── 📤 ส่งออก Excel ตามตัวกรองที่เลือกอยู่ ───────────────────────────────
     🔴 **ย้ายมาใช้ปุ่มร่วม `<ExportButton>` แล้ว** (15 ก.ย. 2569)
        เดิมจอนี้เขียนตัวส่งออกของตัวเองไว้ในไฟล์ ⇒ เป็นสำเนาที่สองของกฎชุดเดียวกัน
        (ครบทุกหน้า · ช่องว่างห้ามเป็น 0 · เวลาไทย · บอกความครบถ้วนในไฟล์)
        ⇒ สำเนาที่สองคือที่ที่กฎจะเพี้ยนก่อนเพื่อน และเป็นจอเดียวที่หลุดจากสายตา
           ของ `scripts/check-inherited.mjs` ด้วย
     ⚠️ ตัวกรองต้องเป็นชุดเดียวกับที่จอใช้เป๊ะ — ไฟล์กรองไม่เหมือนจอ คนเทียบเลขแล้วไม่ตรง
        โดยไม่มีใครรู้ว่าทำไม (CLAUDE.md กฎข้อ 4) */

  // เซิร์ฟเวอร์กรองให้แล้ว (only=out/low) — แถวที่ได้คือของทั้งคลังในแท็บนั้น
  // ⚠️ เลขหน้าต้องใช้ shown (จำนวนแถวของแท็บที่เลือก) ไม่ใช่ total
  //    ใช้ total ตอนอยู่แท็บ out/low = โชว์ 54 หน้าทั้งที่มีของจริง 12 หน้า
  /** 🧪 ของทดสอบที่ค้างอยู่ในทะเบียนสินค้าจริงของ ZORT
   *  เจ้าของร้านสั่ง 3 ก.ย. 2569: **"ปล่อยไว้ก่อน แค่ซ่อนออกจากจอ"** — ไม่ลบที่ ZORT
   *  ⚠️ ซ่อนแบบเงียบ ๆ ไม่ได้ เพราะหัวจอนับจากเซิร์ฟเวอร์ (รวมของทดสอบ)
   *     ซ่อนแล้วไม่บอก = เลขบนหัวไม่ตรงกับจำนวนแถว แล้วคนนับจะงง (โรคเดิม)
   *     ⇒ ซ่อนแล้ว **เขียนบอกว่าซ่อนกี่รายการ พร้อมปุ่มกดดูได้** */
  const TEST_SKUS = ['ZZFAKE999']
  const allRows = data?.rows ?? []
  const hiddenRows = allRows.filter((r) => TEST_SKUS.includes(r.sku))
  /* โหมด ZORT ไม่ซ่อนของทดสอบ — แสดงเหมือน ZORT (CEO 1 ธ.ค. 10:14) · โหมดปกติซ่อนตามคำสั่งเจ้าของร้าน 3 ก.ย. */
  const rows = showTest || เหมือนZORT ? allRows : allRows.filter((r) => !TEST_SKUS.includes(r.sku))
  /* จำนวนของแท็บที่เลือก — อ่านคีย์ใหม่ก่อนเสมอ
     ท่อเพิ่ม rowsMatched (= แถวที่เข้าเงื่อนไขทั้งหมด) แทน shown ที่ความหมายกำกวม
     (shown ของ list=stock = แถวของแท็บ · ของ list=stockcard = แถวที่ส่งกลับ ⇒ ชื่อเดียวสองความหมาย)
     ⚠️ ทางถอย shown ยังต้องมี เพราะจอกับท่อ deploy คนละรอบเสมอ — หายได้เมื่อเลิกส่ง shown แล้ว */
  const inTab = data?.rowsMatched ?? data?.shown ?? data?.total ?? 0

  /* 🔴 **ตาข่ายตัวกรอง** (เพิ่ม 19 ก.ย. 2569) — จอนี้ส่ง 4 ตัวกรองแต่ไม่เคยเทียบสักตัว
     ⇒ ท่อเมินตัวไหนเมื่อไหร่ คนกดกรองแล้วเห็นของทั้งคลัง **โดยไม่มีอะไรฟ้อง**
     ⚠️ **ยิงวัดแล้ว 19 ก.ย. 2569**: ท่อกรองครบทั้ง 4 ตัว
        (`category=<ชื่อหมวดจริง>` ⇒ total 218 ตรงกับ `list=categories` เป๊ะ ·
         `kind=goods` ⇒ 2,674 → 2,668 · `only=low` ⇒ แถวเป็น qty=1 จริง)
        ⇒ ก้อนนี้เป็น **ตาข่ายเผื่ออนาคต** ปกติจะไม่ขึ้นเลย
     ⚠️ `only` ของจอใช้ค่า `all` แทน "ไม่กรอง" ⇒ ต้องแปลงก่อนเทียบ ไม่งั้นเตือนหลอกทุกครั้ง
     ⚠️ `kind` ส่งเฉพาะตอนเป็น `goods` ⇒ ตอนเลือก `all` จอไม่ส่ง ⇒ ท่อคืน null ถูกแล้ว
     เทียบ applied แล้ว: q category kind only */
  const ตัวกรองที่ท่อไม่ได้ใช้ = data?.applied
    ? ([
        [q.trim(), data.applied.q ?? '', 'คำค้น'],
        /* 🔴 **หมวด: เทียบเฉพาะตอนท่อประกาศคีย์นี้** (แก้ 15 ต.ค. 2569)
           วัดสดบน production (ฝั่งท่อ + จอ dev): `category=โซ่ NEWWAVE` ⇒ ท่อ **กรองจริง** เหลือ 12 แถว
           แต่ `applied` **ไม่มีคีย์ category เลย** ⇒ บรรทัดเดิม `?? ''` ทำให้จอเตือนว่า
           "แถวที่เห็นไม่ได้ถูกกรองด้วยค่านั้น" ทั้งที่กรองแล้ว = **ข่าวร้ายปลอมบนของที่ถูก**
           ⇒ คีย์ไม่มา = ท่อไม่ได้ประกาศ ≠ ท่อเมิน · ถือค่าที่จอส่งเป็นหลักจนท่อเติมคีย์ (อยู่ในกองงานท่อแล้ว · จด 15 ต.ค. 2569)
           ⇒ วันที่ท่อเติม `category` ใน applied ตาข่ายนี้จะกลับมาทำงานเองโดยไม่ต้องแก้ */
        [category, 'category' in data.applied ? (data.applied.category ?? '') : category, 'หมวด'],
        [kind === 'goods' ? 'goods' : '', data.applied.kind ?? '', 'ชนิดสินค้า'],
        [tab === 'all' ? '' : tab, data.applied.only ?? '', 'แท็บ'],
      ] as const).filter(([ส่ง, ใช้]) => ส่ง !== '' && ส่ง !== ใช้).map(([, , ชื่อ]) => ชื่อ)
    : []
  /* ⚪ **สถานะที่สาม: ท่อไม่ประกาศคีย์ ⇒ ตรวจไม่ได้รอบนี้** (CEO ขอ 15 ต.ค. 2569)
     ทางแก้ข้างบน (คีย์ไม่มา ⇒ ถือค่าที่จอส่ง) แลกแดงลวงกับ **จุดบอด**: วันที่ท่อเลิกกรองหมวดเงียบ ๆ
     จอจะเชื่อค่าตัวเองแล้วโชว์แถวผิดโดยไม่มีคำเตือน ⇒ ต้องพูดบนจอว่า "ตรวจไม่ได้" — ห้ามเขียว ห้ามแดง
     ⇒ บรรทัดนี้หายเองวันที่ท่อเติมคีย์ `category` ใน applied ไม่ต้องมีใครมาถอด */
  const ตัวกรองที่ตรวจไม่ได้ = data?.applied && category && !('category' in data.applied) ? ['หมวด'] : []

  /* 🔎 **แถวที่คนดูมองไม่เห็นว่าทำไมถึงติดคำค้น** (วัดของจริง 16 ก.ย. 2569 · ใบ t_mu2u9mym)
     ยิงคำเดียวกันสองฝั่งวันเดียวกัน: `โซ่` ⇒ ZORT 90 รายการ · ของเรา 156
     ในของเรา **89 แถวมีคำค้นอยู่ในรหัส/ชื่อ** (≈ เท่ากับที่ ZORT เจอ) อีก **67 แถวไม่มีเลย**
     (`NEWWAVE` ⇒ ZORT 245 · เรา 291 · `KINGKONG` ⇒ 148 ตรงทุกแถว ⇒ ไม่ได้เกิดทุกคำ)
     ✅ **รู้แล้วว่าช่องไหน (17 ก.ย. 2569) — คือ "ชื่อสินค้าที่พิมพ์ไว้ในใบขายเก่า"**
        อ่านจากซอร์สของท่อ (`gucut-web/netlify/lib/core-stock.mjs`): `q` ค้น 3 ที่ —
        `cur.sku LIKE` · `products.name LIKE` · **`order_items.name LIKE`** (ชื่อบนบรรทัดของใบขาย)
        🔬 ยืนยันด้วยของจริง: รหัส `03409-3` ชื่อปัจจุบันคือ "ตะไบ NEWWAVE"
           แต่บรรทัดในใบขายเก่าเขียนว่า "ตะไบ NEWWAVE ตะไบหางหนู **ลับฟันโซ่เลื่อย**" ⇒ จึงติดคำค้น "โซ่"
        ⇒ **ไม่ใช่ความผิดพลาด** — เป็นการค้นที่ครอบชื่อเดิมของสินค้าด้วย (มีประโยชน์ตอนลูกค้าเรียกชื่อเก่า)
           แค่ต้องบอกคนดูว่าทำไมแถวนี้ถึงโผล่
        📌 ตัดออกไปแล้วระหว่างทาง (อย่าลองซ้ำ): ชื่อหมวดหมู่ · ช่องในรายละเอียดสินค้าของท่อ · การอยู่ในชุดสินค้า
     🔴 เงียบไว้ = คนแพ็กของเห็น "ตะไบ" โผล่ตอนค้น "โซ่" แล้วสรุปว่าช่องค้นหาพัง
        ⇒ ติดป้ายรายแถว + เขียนสรุปใต้ช่องค้น **ห้ามแอบกรองทิ้ง** (ของอาจตรงจริงในช่องที่เราไม่เห็น) */
  const คำค้น = q.trim().toLowerCase()
  const ตรงที่เห็นบนจอ = (r: { sku?: string; name?: string | null }) =>
    !คำค้น || `${r.sku ?? ''} ${r.name ?? ''}`.toLowerCase().includes(คำค้น)
  const แถวไม่เห็นเหตุ = คำค้น ? rows.filter((r) => !ตรงที่เห็นบนจอ(r)).length : 0

  /* 🔴 **พิมพ์หลายคำ = คนละกติกากับ ZORT** (วัดสองฝั่งวันเดียวกัน 16 ก.ย. 2569)
     `โซ่ NEWWAVE` ⇒ ZORT 28 · เรา 31 · แต่ **สลับคำเป็น `NEWWAVE โซ่` ⇒ ZORT 28 · เรา 0**
     เพราะท่อเราค้นแบบ **ข้อความติดกันตามลำดับที่พิมพ์** ส่วน ZORT **แยกคำแล้วหาให้ครบทุกคำ**
     🔴 ผลกับคนหน้างาน: พิมพ์สลับคำแล้วจอขึ้น "ไม่พบสินค้า" ⇒ เชื่อว่าร้านไม่มีของ ทั้งที่มี 28 ตัว
        (ตรงกับคำสั่งท่านประธานว่าลูกน้องต้องไม่ต้องปรับตัว — ตอนนี้ต้องปรับ จึงต้องบอกบนจอไปก่อน)
     ⇒ แก้ถาวรต้องทำที่ท่อ (แยกคำแล้ว AND) — ขอไปแล้ว · ระหว่างนี้จอบอกตรง ๆ + กดค้นทีละคำได้เลย */
  const หลายคำ = คำค้น ? q.trim().split(/\s+/).filter(Boolean) : []
  const shown = offset + rows.length

  /* 🔃 หัวคอลัมน์ที่กดเรียงได้ — **ตัดสินจากคำประกาศของท่อในรอบนี้ ไม่ใช่จากรายชื่อที่พิมพ์ค้างไว้**
     สามสถานะ ไม่ใช่สอง:
       ① ท่อประกาศคีย์นี้ ⇒ กดได้ · กดซ้ำสลับทิศ (ถ้าท่อมีคีย์ทิศกลับ)
       ② ท่อประกาศ แต่มีทางเดียว ⇒ กดได้ทิศเดียว และ **เขียนบอกใน tooltip ว่าทางเดียว**
       ③ ท่อ **ไม่ประกาศ** คีย์นี้ ⇒ ไม่ทำปุ่มหลอก · เป็นข้อความธรรมดา + บอกเหตุ
     ⚠️ ท่อรุ่นเก่าไม่ส่ง `sortsSupported` ⇒ **ไม่รู้ ≠ ไม่รองรับ** ⇒ ถอยไปใช้คีย์ที่วัดไว้แน่ ๆ สองตัว (จด 14 ต.ค. 2569)
        (เดิมจอเปิดแค่สองตัวนี้อยู่แล้ว ⇒ พฤติกรรมของท่อรุ่นเก่า **ไม่เปลี่ยนจากเดิมเลย**) */
  const คีย์ที่ท่อเรียงได้ = data?.sortsSupported ?? null
  const เรียงได้ = (คีย์: string | null) =>
    !!คีย์ && (คีย์ที่ท่อเรียงได้ ? คีย์ที่ท่อเรียงได้.includes(คีย์) : ['qty', 'sku'].includes(คีย์))

  function หัวเรียง({ ชื่อ }: { ชื่อ: keyof typeof หัวที่เรียงได้ }) {
    const คู่ = หัวที่เรียงได้[ชื่อ]
    const มาก = เรียงได้(คู่.มากก่อน) ? คู่.มากก่อน : null
    const น้อย = เรียงได้(คู่.น้อยก่อน) ? คู่.น้อยก่อน : null
    if (!มาก && !น้อย) {
      return (
        <span title={`ท่อรุ่นที่ตอบอยู่ตอนนี้ไม่ได้ประกาศว่าเรียงช่องนี้ได้ (${คู่.มากก่อน}) — จอจึงไม่ทำปุ่มที่กดแล้วลำดับไม่เปลี่ยน`}>
          {ชื่อ}
        </span>
      )
    }
    const กำลังใช้ = sort === มาก ? 'มาก' : sort === น้อย ? 'น้อย' : null
    /* กดครั้งแรก = มากก่อน · กดซ้ำ = สลับไปทิศที่เหลือ (ถ้ามี) */
    const ถัดไป = กำลังใช้ === 'มาก' ? (น้อย ?? มาก) : (มาก ?? น้อย)
    const ทางเดียว = !(มาก && น้อย)
    return (
      <button type="button"
        onClick={() => { if (ถัดไป) { setSort(ถัดไป); load(0, ถัดไป) } }}
        /* 📐 โหมดเหมือน ZORT (DOM /Product/List 21 ต.ค. 2569): หัวที่เรียงได้เป็นลิงก์ #337ab7 Kanit 14 — แบบเดียวกับ SortHead */
        className={เหมือนZORT ? 'text-[#337ab7] hover:underline' : 'hover:underline'}
        title={ทางเดียว
          ? `เรียงตาม${ชื่อ} — ท่อเรียงให้ทางเดียว (${มาก ?? น้อย}) · กดแล้วเรียงทั้งชุด ไม่ใช่แค่หน้านี้`
          : `เรียงตาม${ชื่อ} — กดซ้ำเพื่อสลับมาก/น้อย · เรียงทั้งชุด ไม่ใช่แค่หน้านี้`}>
        {ชื่อ}{กำลังใช้ === 'มาก' ? ' ↓' : กำลังใช้ === 'น้อย' ? ' ↑' : ''}
      </button>
    )
  }

  /* ตัวเลือกหมวด + ป้ายสถานะ — ใช้สองที่ (แถวของตัวเองปกติ · ยุบเข้าแถว Marketplace ในโหมดเหมือน ZORT) */
  const ตัวกรองหมวด = (
    <>
            <select
              value={category}
              onFocus={โหลดหมวด}
              onMouseDown={โหลดหมวด}
              onChange={(e) => { setCategory(e.target.value); setOffset(0) }}
              className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2 py-1 bg-white max-w-[280px]"
              title="กรองตามหมวดหมู่ — ตัวเลขคือจำนวนรหัสในหมวดนั้นทั้งคลัง"
            >
              <option value="">🗂️ ทุกหมวดหมู่</option>
              {/* ระหว่างยังไม่โหลด ให้เห็นค่าที่เลือกอยู่เสมอ (ค่ามาจาก URL ได้) */}
              {category && !cats?.some((c) => c.name === category) && <option value={category}>{category}</option>}
              {cats?.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({fmtNum(c.skus)})</option>
              ))}
            </select>
            {catsLoading && <span className="text-[11.5px] text-gray-400">กำลังโหลดรายชื่อหมวด…</span>}
            {/* ⚠️ โหลดรายชื่อหมวดไม่ได้ ต้องบอก — รายการว่างอ่านได้ว่า "ไม่มีหมวด" ซึ่งคนละเรื่อง */}
            {catsErr && (
              <span className="text-[11.5px] text-amber-800" title={catsErr}>
                ⚠️ โหลดรายชื่อหมวดไม่ได้ — ยังกรองด้วยลิงก์ <code>?category=</code> ได้อยู่
              </span>
            )}
            {category && (
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-full px-3 py-1 text-[12.5px]">
                🗂️ กรองหมวด: <b>{category}</b>
                <button onClick={() => { setCategory(""); setOffset(0) }} title="ถอดตัวกรองหมวด"
                  className="text-blue-500 hover:text-blue-800 font-bold ml-0.5">✕</button>
              </span>
            )}
    </>
  )

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "md:pr-[39px]" : ""}`}>{/* 29 ธ.ค. ภาพคู่แถว 30: ขอบขวาการ์ด ZORT x1395 ของเรา x1410 ⇒ ขอบขวา 24+15 แบบหน้าอื่นของ ZORT */}
      {/* ⚠️ ต้องเป็นชิ้นแรกสุด เหนือหัวจอ — คำเตือนที่ต้องเลื่อนถึงเห็น คือคำเตือนที่วางผิดที่ */}
      <StaleBar ageMs={staleAge} ageText={ageText} failed={staleFailed} />
      <PageHead
        title="สินค้า"
        summary={
          /* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" (แก้ 6 ก.ย. 2569 — เจอตอนเปิดจอจริงตอนของพัง) */
          error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง')
          /* 🔴 **สถานะที่สามมาได้สองทาง** (แก้ 16 ก.ย. 2569 · เจอด้วยท่อปลอมโหมด skip)
             ทาง ① error ที่ขึ้นต้นด้วย SKIP · ทาง ② ท่อตอบ 200 พร้อมช่อง `skip` ⇒ `data.skip`
             เดิมจอเช็คแค่ทาง ① ⇒ ทาง ② ทำให้หัวจอไปเข้าสาขาปกติแล้วเขียนว่า
             "จำนวน — รายการ (เซิร์ฟเวอร์ไม่ได้ส่งจำนวนมา)" ซึ่งอ่านเหมือนข้อมูลมีปัญหา
             ขณะที่กล่องข้างล่างบอกว่า "ยังทำส่วนนี้ต่อไม่ได้" ⇒ **หัวจอกับกล่องพูดคนละเรื่อง**
             (กฎเดิมของโปรเจกต์: หัวจอกับกล่องต้องพูดเรื่องเดียวกัน) */
          : data?.skip ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง'
          : data ? (
            <>
              {/* ⚠️ **รูปประโยคนี้ลอกจาก ZORT เป๊ะ** — "จำนวน N รายการ | ลิงก์ | ลิงก์"
                  เจ้าของร้านสั่ง 3 ก.ย. 2569 ให้ถอดของที่เราเพิ่มเองออกทั้งหมด
                  (ของหมด · เหลือน้อย · มูลค่าสต็อก) ⇒ ย้ายคำอธิบายส่วนต่างไปใต้ตาราง */}
              {/* 🔴 ท่อไม่ส่ง total มา = undefined ⇒ .toLocaleString โยน error ⇒ **จอขาวทั้งหน้า**
                  (เจอจริงด้วยท่อปลอมโหมดตอบ {} เปล่า ๆ 6 ก.ย. 2569 — 200 ทุกคำขอ ไม่มีกล่องแดงให้เห็นด้วย) */}
              {ตัวกรองที่ท่อไม่ได้ใช้.length > 0 && (
                <span className="block text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-2 py-1 mb-1">
                  ⚠️ <b>ตัวกรองที่จอส่งกับที่ท่อใช้จริงไม่ตรงกัน</b> — {ตัวกรองที่ท่อไม่ได้ใช้.join(' · ')}
                  {' '}⇒ แถวที่เห็น<b>ไม่ได้ถูกกรองด้วยค่านั้น</b>
                </span>
              )}
              {ตัวกรองที่ตรวจไม่ได้.length > 0 && (
                <span className="block text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded px-2 py-1 mb-1">
                  ⚪ <b>ตรวจไม่ได้รอบนี้ว่าท่อกรอง{ตัวกรองที่ตรวจไม่ได้.join(' · ')}จริงไหม</b> — ท่อยังไม่ประกาศคีย์นี้กลับมา
                  {' '}(วัดล่าสุด 15 ต.ค. 2569: กรองจริง) ⇒ จอถือค่าที่ส่งไปเป็นหลัก
                </span>
              )}
              {/* 🔴 **เลขนี้เคยเป็นของทั้งคลัง ทั้งที่ตารางข้างล่างถูกกรองแล้ว** (แก้ 19 ก.ย. 2569)
                  วัดจริง: `list=stock&only=out` ⇒ `total` = 2,674 (ทั้งคลัง) แต่ `rowsMatched` = 570
                  ⇒ หัวตารางบอก 2,674 · แท็บบอก 570 · ตารางมี 570 ⇒ **ตัวนับกับตัวแถวคนละกติกา**
                  ตรงกับกับดักข้อ 4 ใน CLAUDE.md ที่เราจดไว้เอง (และเคสตัวอย่างในนั้นคือจอนี้พอดี)
                  ⇒ ใช้เลขของแท็บที่กำลังดู **และเขียนของทั้งคลังกำกับเมื่อสองเลขต่างกัน**
                  🔑 ไม่ใช่แค่สลับตัวเลข — ถ้าสลับเงียบ ๆ คนที่เคยเห็น 2,674 จะคิดว่าของหายไป 2,104 ชิ้น
                  📌 รูปประโยค "จำนวน N รายการ" ยังคงเดิมตามที่เจ้าของร้านสั่ง (ลอก ZORT เป๊ะ) */}
              {typeof data.total !== 'number'
                ? <>จำนวน — รายการ (เซิร์ฟเวอร์ไม่ได้ส่งจำนวนมา)</>
                : inTab === data.total
                  /* โหมดเหมือน ZORT: ตอนไม่กรองอะไร หัวจอใช้ยอดของ ZORT เอง (ฝั่งท่อยืนยัน 29 พ.ย. 2569: zortTotal รวมสินค้าไม่มีรหัส
                     ซึ่งตารางเรายังไม่มีแถว ⇒ บอกไว้ใน title และหลังปุ่ม ⓘ) */
                  ? เหมือนZORT && typeof data.zortTotal === 'number' && !category && !q.trim() && tab === 'all' && kind === 'all'
                    ? <span title={`ยอดของ ZORT · ตารางแสดง ${data.total.toLocaleString('th-TH')} รายการที่มีรหัส`}>{/* ข้อความนับอยู่ในกล่องของตัวเอง (ไม่ปนกับหมายเหตุซ่อน) — แบบ ZORT ที่ "จำนวน N รายการ" เป็นข้อความเดี่ยว (วัดแถว 30 v0145) */}<span>จำนวน {data.zortTotal.toLocaleString('th-TH')} รายการ</span>
                        <span className="zort-note-inline text-gray-400 text-[13px]"> (ตารางมี {data.total.toLocaleString('th-TH')} ที่มีรหัส)</span></span>
                    : <>จำนวน {data.total.toLocaleString('th-TH')} รายการ</>
                  : <>จำนวน {inTab.toLocaleString('th-TH')} รายการ{' '}
                      <span className="text-gray-400">(จากทั้งคลัง {data.total.toLocaleString('th-TH')})</span></>}
              {/* ⚠️ แถว 30 (ตรวจ2 ข้อ A · 31 ธ.ค. 2569): โหมด ZORT เรียงแบบอื่นที่ไม่ใช่ "ใหม่สุดก่อน" ⇒ แถวมาจาก list=stock
                  ซึ่งมีแต่สินค้ามีรหัส ⇒ หัวบอกยอด ZORT (รวมไม่มีรหัส) แต่ตารางขาดไป N ตัว — เดิมคำอธิบายอยู่ใน zort-note-inline ที่ถูกซ่อน
                  ⇒ ต้อง **มองเห็นได้** ห้ามย้ายเข้า zort-note · ไม่รู้ N ⇒ "—" (ไม่รู้ ≠ ศูนย์) · รู้ว่า 0 ⇒ ไม่ได้ตัดอะไร ไม่ต้องขึ้น */}
              {เหมือนZORT && !data.fromZortList && data.noSkuInZort !== 0 && !category && !q.trim() && tab === 'all' && kind === 'all' && (
                <span data-nosku-excluded className="ml-2 text-[13px] text-amber-700" title="ตารางนี้มาจากคลังเงาซึ่งเก็บได้เฉพาะสินค้าที่มีรหัส · เรียงแบบ ใหม่สุดก่อน จะเห็นครบทุกตัวแบบ ZORT">
                  ⚠️ ไม่รวมสินค้าไม่มีรหัส {typeof data.noSkuInZort === 'number' ? data.noSkuInZort.toLocaleString('th-TH') : '—'} ตัว
                </span>
              )}
              {!เหมือนZORT && hiddenRows.length > 0 && !showTest && (
                <span className="text-gray-400">
                  {' '}(ซ่อนของทดสอบ {hiddenRows.length} รายการ{' '}
                  <button onClick={() => setShowTest(true)} className="text-blue-600 hover:underline">กดดู</button>)
                </span>
              )}
              {!เหมือนZORT && showTest && hiddenRows.length > 0 && (
                <span className="text-gray-400">
                  {' '}(กำลังแสดงของทดสอบด้วย{' '}
                  <button onClick={() => setShowTest(false)} className="text-blue-600 hover:underline">ซ่อน</button>)
                </span>
              )}
              {/* ⚠️ ZORT แสดง 2,898 · เราแสดง 2,672 — ต่างกัน 226 ต้องมีคำอธิบายติดอยู่ตรงนี้
                  ไม่ใช่ให้คนไปสงสัยเอาเองว่าข้อมูลหาย
                  🔴 **แต่ต้องโชว์เฉพาะตอนไม่ได้กรองอะไร** (แก้ 16 ก.ย. 2569 · เจอตอนกดจากจอหมวดหมู่)
                     เพราะพอกรองหมวดแล้วเลขหน้าประโยคกลายเป็น 218 ⇒ อ่านได้ว่า "218 จาก 2,898"
                     ซึ่งเป็นการ **วางเลขสองประชากรคู่กัน** (กฎข้อ 4 ใน CLAUDE.md ห้ามไว้ตรง ๆ)
                     ⇒ ตอนกรองอยู่ให้เงียบเรื่อง ZORT แล้วให้ป้าย "กรองอยู่: หมวด …" พูดแทน */}
              {!เหมือนZORT && Number(data.noSkuInZort) > 0 && !category && !q.trim() && tab === 'all' && (
                /* 🔴 **ต้องหักให้ลงตัวกับเลขที่โชว์อยู่ ไม่ใช่หักกับเลขอื่น** (แก้ 18 ก.ย. 2569)
                   ยิงพิสูจน์เอง: `list=stock` ได้ 2,674 · `list=stock&kind=goods` ได้ 2,668 (บริการ 6)
                   แต่แท็บเริ่มต้นของจอนี้คือ **เฉพาะสินค้า** ⇒ หัวจอโชว์ 2,668
                   ⇒ ป้ายเดิมเขียนว่า "ZORT มี 2,900 · ไม่มีรหัส 226" ซึ่งหักแล้วได้ 2,674
                     **ไม่ใช่ 2,668 ที่อยู่หน้าประโยคเดียวกัน** ⇒ เหลือ 6 ตัวที่ไม่มีคำอธิบาย
                   ⇒ คนที่เอาไปเทียบจะหาของหาย 6 ตัวที่ไม่เคยหาย (กฎข้อ 4 ใน CLAUDE.md)
                   ⇒ เขียนการหักให้ครบทุกก้อนจนเหลือเศษศูนย์ */
                เหมือนZORT ? (
                  /* 🎯 โหมดเหมือน ZORT: ZORT ไม่มีวงเล็บนี้ ⇒ ยุบเป็น ⓘ — ข้อความหักครบทุกก้อนยังอยู่ใน title (กฎข้อ 4 ยังถูกบอก) */
                  <span className="text-gray-400 cursor-help text-[14px]" title={`ZORT มี ${(data.zortTotal ?? 0).toLocaleString('th-TH')} — หักไม่มีรหัส ${Number(data.noSkuInZort).toLocaleString('th-TH')} ตัว${typeof data.noSkuWithStock === 'number' && data.noSkuWithStock === 0 ? ' (สต็อกเป็นศูนย์ทั้งหมด)' : ''}${kind === 'goods' && typeof data.services === 'number' && data.services > 0 ? ` · หักบริการ ${data.services.toLocaleString('th-TH')} รายการที่แท็บนี้ไม่รวม` : ''}`}>
                    {' '}ⓘ
                  </span>
                ) :
                <span className="text-gray-400">
                  {' '}(ZORT มี {(data.zortTotal ?? 0).toLocaleString('th-TH')} — หัก
                  {' '}<b>ไม่มีรหัส {Number(data.noSkuInZort).toLocaleString('th-TH')} ตัว</b>
                  {typeof data.noSkuWithStock === 'number' && data.noSkuWithStock === 0 && <> (สต็อกเป็นศูนย์ทั้งหมด)</>}
                  {/* แท็บเริ่มต้นไม่รวม "บริการ" ⇒ ต้องหักออกด้วย ไม่งั้นเลขไม่ลงตัวกับที่โชว์ */}
                  {kind === 'goods' && typeof data.services === 'number' && data.services > 0 && (
                    <> · หัก<b>บริการ {data.services.toLocaleString('th-TH')} รายการ</b> ที่แท็บนี้ไม่รวม</>
                  )}
                  )
                </span>
              )}
              {/* 🔴 **ท่อไม่ได้ส่ง `noSkuInZort` มา ⇒ ยังต้องบอกขอบเขต แต่ห้ามใส่จำนวน**
                  (ท่านประธานสั่ง 18 ก.ย. 2569 · CTO กำชับข้อ 3: ไม่รู้จำนวน ≠ รู้ว่าเป็นศูนย์)
                  ⇒ เงียบไปเลยไม่ได้ เพราะคนจะเอาเลขนี้ไปเทียบกับจอ ZORT แล้วสรุปว่ากระจกขาดของ */}
              {typeof data.noSkuInZort !== 'number' && !category && !q.trim() && tab === 'all' && (
                <span className="text-gray-400"> ({skuScopeNote(data.noSkuInZort)})</span>
              )}
              {/* 🔗 สองลิงก์บนบรรทัดสรุปแบบ ZORT — "จำนวน N รายการ | จัดการรูปภาพสินค้า | ปรับต้นทุนสินค้า"
                  (อ่านข้อความหัวจอ /Product/list จริง 17 ต.ค. 2569 · 16 ต.ค. เราย้ายลงใต้ตารางเพราะอ่านแค่ #tabledesc ⇒ พลาดสองลิงก์ที่อยู่ข้างกัน)
                  จัดการรูปภาพ: เรายังไม่มีหน้าอัปหลายรหัส ⇒ พาไปคำอธิบายใต้ตาราง ไม่พาไปหน้าหลอก */}
              {' '}<span className="font-light">|</span>{' '}
              {เหมือนZORT
                ? <Link href="/core/stock/images" className="text-[#337ab7] hover:underline">จัดการรูปภาพสินค้า</Link>
                : <a href="#product-image-note" className="text-[#337ab7] hover:underline">จัดการรูปภาพสินค้า</a>}
              {' '}<span className="font-light">|</span>{' '}
              <Link href="/core/stock/cost" className="text-[#337ab7] hover:underline">ปรับต้นทุนสินค้า</Link>
              {/* 🔴 มีของแต่ไม่มีรหัส = **สต็อกที่ระบบเราตามไม่ได้เลย** ต้องเห็นชัด ไม่ใช่ในวงเล็บสีเทา */}
              {Number(data.noSkuWithStock) > 0 && (
                <span className="block mt-1 text-[12.5px] text-red-700 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
                  🔴 <b>มีสินค้าไม่มีรหัสที่ยังมีของเหลืออยู่ {Number(data.noSkuWithStock).toLocaleString('th-TH')} ตัว</b> —
                  คลังเงาใช้รหัสสินค้าเป็นกุญแจ ⇒ <b>ของพวกนี้ระบบเราตามไม่ได้เลย</b>
                  {' '}ต้องไปใส่รหัสให้มันที่ ZORT ก่อน
                </span>
              )}
            </>
          ) : 'กำลังโหลด…'
        }
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT จอสินค้าไม่มี (อ่านปุ่มทั้งหน้า: นำเข้าไฟล์ · เพิ่มสินค้าใหม่ · Export to Excel) */}
            {/* ⚠️ ปุ่มสองอันนี้มีใน ZORT — ทำให้ผังเหมือน แต่ **กดแล้วต้องไม่โกหก**
                จึงพาไปหน้าที่บอกตรง ๆ ว่ายังไม่ได้ทำ และตอนนี้ให้ไปทำที่ไหน
                ✅ แก้ 14 ก.ย. 2569 (t_mu0tx2wj): "เพิ่มสินค้าใหม่" เดิมพาไปหน้า "ยังไม่ได้ทำ" ทั้งที่จอจริง /core/stock/new มีแล้ว
                   (บั๊กคลาสเดียวกับปุ่มสร้างรายการซื้อที่ลิงก์ผิดมา 8 วัน) · นำเข้า Excel ยังพาไปหน้า soon เพราะจอยังไม่มี */}
            {เหมือนZORT && (
              <button type="button" onClick={() => { const เปิด = !ดูเพิ่ม; setดูเพิ่ม(เปิด); if (เปิด) requestAnimationFrame(() => เลื่อนไปส่วนเพิ่ม.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })) }} aria-expanded={ดูเพิ่ม} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37"
                title={คำเตือนรวม > 0 ? `คำเตือน ${คำเตือนรวม} ข้อ — กดดูใต้ตาราง` : 'ข้อมูลเพิ่มเติม (ZORT ไม่มี) — กดดูใต้ตาราง'} aria-label={คำเตือนรวม > 0 ? `คำเตือน ${คำเตือนรวม} ข้อ` : 'ข้อมูลเพิ่มเติม'}
                className={`mr-2 text-[12.5px] hover:underline ${คำเตือนรวม > 0 ? 'text-amber-800 font-semibold' : 'text-gray-500'}`}>
                {/* 31 ธ.ค. แถว 30 (ส้ม · ตัวปิด c2b m2140): ZORT ไม่มีปุ่มนี้ ⇒ พับเหลือ ⚠️ⓘ + จำนวน (ไม่ซ่อน · สีเตือนเดิม) ข้อความเต็มอยู่ใน title/aria-label */}
                {คำเตือนรวม > 0 ? `⚠️ⓘ ${คำเตือนรวม}` : 'ⓘ'}
              </button>
            )}
            <ImportButton kind="product" />
            <Link href="/core/stock/new"
              className={HEAD_BTN}
              style={{ background: '#4165ed' }}>
              เพิ่มสินค้าใหม่
            </Link>
          </>
        }
      />

      {/* 🔴 **ส่งคีย์เรียงไปแล้วท่อไม่ได้ใช้ ⇒ ต้องพูด** — ไม่ใช่ปล่อยให้คนเชื่อว่าเรียงให้แล้ว
             ท่อส่ง `sortIgnored` กลับมาเองเมื่อคีย์ไม่รู้จัก (วัด 14 ต.ค. 2569: ตกกลับเป็น `qty`)
             ⇒ อาการที่กันได้คือ "กดหัวคอลัมน์แล้วลำดับเหมือนเดิม" ซึ่งคนจะอ่านว่าจอค้าง */}
      {data?.sortIgnored && (
        <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 mb-3">
          ⚠️ ส่งคีย์เรียง <b>{data.sortIgnored}</b> ไปแล้ว <b>ท่อไม่ได้ใช้</b> —
          {' '}ลำดับที่เห็นคือ <b>{data.sortApplied ?? 'ค่าตั้งต้นของท่อ'}</b>
          {คีย์ที่ท่อเรียงได้ && <> · ท่อรุ่นนี้เรียงได้: {คีย์ที่ท่อเรียงได้.join(' · ')}</>}
        </p>
      )}

      <SearchRow
        value={q}
        onChange={setQ}
        onSubmit={() => load(0)}
        placeholder="ค้นหา รหัสสินค้า หรือชื่อสินค้า"
        zortPlaceholder="ค้นหา" /* คำในช่องของ ZORT (REA 20 ต.ค. 2569) */
        /* ผัง ZORT ข้างช่องค้นมีแค่ลิงก์ "ค้นหาขั้นสูง" (ลิงก์ "ค้นหา ·" ของเราเอาออก 16 ต.ค. 2569 — กด Enter ในช่องค้นแทน) */
        advanced={Array.isArray(data?.advancedFiltersSupported)
          ? (เหมือนZORT
            /* โหมด ZORT: ลิงก์ ค้นหาขั้นสูง ของ ZORT เป็น Kanit สี #337ab7 (ภาพ r2112 x447–503) — ทำในหน้านี้ ไม่แตะ LinkText กลาง */
            ? <button type="button" onClick={() => setAdvOpen((v) => !v)} className="ml-1 font-['Kanit',sans-serif] text-[12px] text-[#337ab7] hover:underline">{advOpen ? 'ปิดค้นหาขั้นสูง' : 'ค้นหาขั้นสูง'}</button>
            : <LinkText onClick={() => setAdvOpen((v) => !v)}>{advOpen ? 'ปิดค้นหาขั้นสูง' : 'ค้นหาขั้นสูง'}</LinkText>)
          : undefined}
        /* โหมดเหมือน ZORT: ZORT ไม่มีดรอปดาวน์เรียงตรงนี้ ⇒ อยู่ใน ค้นหาขั้นสูง */
        right={เหมือนZORT && !advOpen ? undefined :
          <>
            <span className="text-[12.5px] text-gray-500">เรียง</span>
            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); load(0, e.target.value) }}
              className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-white"
            >
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </>
        }
      />

      {/* 🔍 ช่องที่ขึ้น = ช่องที่ท่อประกาศว่ากรองได้จริง · ช่องที่ ZORT มีแต่ท่อไม่มีข้อมูล เขียนเหตุตามคำของท่อ */}
      {Array.isArray(data?.advancedFiltersSupported) && (() => {
        const รับ = data!.advancedFiltersSupported!
        const ช่อง = (k: keyof typeof ช่วงราคา, label: string): AdvField => ({
          label, kind: 'number', value: ช่วงราคา[k], width: 110,
          onChange: (v: string) => setช่วงราคา((o) => ({ ...o, [k]: String(v) })),
        } as AdvField)
        const ช่องคำ = (k: 'code' | 'name', label: string, placeholder: string): AdvField => ({
          label, kind: 'text', value: ช่วงราคา[k], width: 150, placeholder,
          onChange: (v: string) => setช่วงราคา((o) => ({ ...o, [k]: String(v) })),
        } as AdvField)
        const fields: AdvField[] = [
          ...(รับ.includes('code') ? [ช่องคำ('code', 'รหัสสินค้า', 'รหัสสินค้า')] : []),
          ...(รับ.includes('name') ? [ช่องคำ('name', 'ชื่อสินค้า', 'ชื่อสินค้า')] : []),
          ...(รับ.includes('sellmin') ? [ช่อง('sellmin', 'ราคาขาย ตั้งแต่')] : []),
          ...(รับ.includes('sellmax') ? [ช่อง('sellmax', 'ราคาขาย ถึง')] : []),
          ...(รับ.includes('buymin') ? [ช่อง('buymin', 'ราคาซื้อ ตั้งแต่')] : []),
          ...(รับ.includes('buymax') ? [ช่อง('buymax', 'ราคาซื้อ ถึง')] : []),
          /* 📐 ช่องที่ ZORT มีต่อจากราคาซื้อ (DOM แผง searchAdvance /Product/list 20 ต.ค. 2569: คลังสินค้า · หมวดหมู่ · Tag · แสดงสินค้าที่ถูกลบ)
             ท่อประกาศว่าไม่มีข้อมูล ⇒ วาดไว้ตำแหน่งเดียวกับ ZORT แต่ปิด · เหตุคือคำของท่อเอง (advancedFiltersUnavailable) ไม่ได้แต่งเอง
             หมวดหมู่ไม่อยู่ตรงนี้ เพราะกรองได้จริงที่เซิร์ฟเวอร์ผ่านลิงก์จากจอหมวดหมู่ (?category=) */
          ...(['warehouse', 'tag', 'archived'] as const)
            .filter((k) => typeof data?.advancedFiltersUnavailable?.[k] === 'string')
            .map((k): AdvField => ({
              label: k === 'warehouse' ? 'คลังสินค้า' : k === 'tag' ? 'Tag' : 'แสดงสินค้าที่ถูกลบ',
              kind: k === 'archived' ? 'check' : 'text', value: k === 'archived' ? false : '', width: 140,
              onChange: () => {}, ปิดไว้: String(data!.advancedFiltersUnavailable![k]),
            } as AdvField)),
        ]
        const ไม่มี = Object.entries(data?.advancedFiltersUnavailable ?? {})
          .filter(([, why]) => typeof why === 'string')
          .map(([k, why]) => ({ what: k === 'warehouse' ? 'คลัง/สาขา' : k === 'tag' ? 'Tag' : k === 'archived' ? 'แสดงสินค้าที่ถูกลบ' : k, why: String(why) }))
        return (
          <AdvancedSearch
            open={advOpen}
            fields={fields}
            onApply={() => load(0)}
            onClear={() => { รอโหลดหลังล้าง.current = true; setช่วงราคา({ code: '', name: '', sellmin: '', sellmax: '', buymin: '', buymax: '' }) }}
            canClear={Object.values(ช่วงราคา).some((v) => v.trim() !== '')}
            serverFiltered="กรองที่เซิร์ฟเวอร์ทั้งคลัง ก่อนนับและแบ่งหน้า"
            notAvailable={ไม่มี}
          />
        )
      })()}

      {/* 🔎 พิมพ์หลายคำแล้วผลไม่เหมือน ZORT — เขียนบอกพร้อมทางออกที่กดได้ทันที
          (เหตุผลและตัวเลขที่วัดได้ อยู่ในคอมเมนต์ตรงที่คำนวณ `หลายคำ`) */}
      {หลายคำ.length > 1 && (
        <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
          🔎 พิมพ์หลายคำ — ช่องค้นหานี้หาแบบ <b>ข้อความติดกันตามลำดับที่พิมพ์</b> ส่วนจอ ZORT <b>แยกคำแล้วหาให้ครบทุกคำ</b>
          {' '}(สลับลำดับคำก็เจอ) ⇒ <b>จำนวนที่เจอจะไม่เท่ากัน และสลับคำแล้วอาจได้ 0</b>
          <span className="block mt-1">
            ลองค้นทีละคำ:{' '}
            {หลายคำ.map((w) => (
              <button key={w} onClick={() => { setQ(w); load(0, sort, tab, kind, w) }}
                className="text-blue-600 hover:underline mr-2">“{w}”</button>
            ))}
          </span>
        </p>
      )}

      {/* 🔎 คำค้นเจอแถวที่ "มองไม่เห็นเหตุผล" — บอกตรงนี้ ไม่ใช่ปล่อยให้คนนั่งเดา
          (เหตุผลและตัวเลขที่วัดได้ อยู่ในคอมเมนต์ตรงที่คำนวณ `แถวไม่เห็นเหตุ`) */}
      {แถวไม่เห็นเหตุ > 0 && (
        <p className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2 mb-3">
          🔎 ในหน้านี้มี <b>{แถวไม่เห็นเหตุ.toLocaleString('th-TH')} รายการ</b> ที่ <b>รหัสและชื่อปัจจุบันไม่มีคำค้น</b> —
          แต่ตรงกับ <b>ชื่อสินค้าที่พิมพ์ไว้ในใบขายเก่า</b> (ติดป้าย “ตรงที่ช่องอื่น” ไว้ให้ทีละแถว)
          <span className="block mt-0.5 text-gray-500">
            ⇒ จำนวนที่เจอจะ<b>มากกว่าจอ ZORT</b> ซึ่งค้นเฉพาะรหัส/ชื่อ (วัดคำว่า “โซ่” 16 ก.ย. 2569: ZORT 90 · ของเรา 156)
            {' '}· ตัวอย่างจริง: รหัสหนึ่งชื่อปัจจุบันว่า “ตะไบ NEWWAVE” แต่ในใบขายเก่าเขียนว่า “…ลับฟันโซ่เลื่อย”
          </span>
        </p>
      )}

      {/* 🔴 คำเตือนว่าข้อมูลเชื่อไม่ได้ — **ต้องอยู่หัวจอ เหนือตาราง**
          เคยวางท้ายตารางแล้วไม่มีใครเห็น แม้แต่คนที่ตั้งใจหา (4 ก.ย. 2569) */}
      <MarketUnreliableBanner unreliable={data?.marketplacesUnreliable} />
      {/* คำอธิบายจุดส้มมุมโลโก้ — เดิมอยู่แค่ใน title ซึ่งมือถือไม่มี hover · โชว์เฉพาะตอนมีแถวที่เดาจริง */}
      {(!เหมือนZORT || advOpen) && <MarketGuessNote rows={rows} />}

      {error && <ErrorBox title="ดึงสินค้าไม่ได้">{error}</ErrorBox>}
      {loading && !data && <LoadingState />}
      {/* ⚠️ เดิมเป็นกล่องขาว/เทา ⇒ ดูเหมือนข้อความประกอบ ไม่ใช่สถานะของจอ
          สถานะที่สามต้องเป็น **เหลือง** และคุมสไตล์จาก ErrorBox ที่เดียว (ส่ง SKIP นำหน้า) */}
      {data?.skip && <ErrorBox>{SKIP + data.skip}</ErrorBox>}

      {data && !data.skip && (
        <>
          {!เหมือนZORT && <div className="text-[12.5px] text-amber-700 bg-amber-50 border border-amber-100 rounded px-3 py-2 mb-3">
            ⚠️ ตัวเลขนี้คือ <b>ภาพถ่ายสต็อกของวันที่ {thaiDate(data.day)}</b> (ถ่ายตอนตี 1) ไม่ใช่ยอดสดวินาทีนี้
          </div>}

          {/* ⚠️ ซ่อนได้ แต่ต้องบอกว่าซ่อนอะไรไว้กี่รายการและกดกลับได้ตรงนี้เลย
              การซ่อนเงียบ ๆ ทำให้คนหาของไม่เจอแล้วสรุปว่าข้อมูลหาย */}
          {!เหมือนZORT && <p className="text-[12.5px] text-gray-500 mb-2">
            {kind === 'goods' ? (
              <>
                ซ่อนรายการ<b>บริการ</b>
                {typeof data.services === 'number' ? ` ${data.services.toLocaleString('th-TH')} รายการ` : ''}
                {' '}(ค่าส่ง · ค่าซ่อม · ค่าน้ำมัน — ไม่มีสต็อกจริง จึงติดลบตลอด) ·{' '}
                <button
                  onClick={() => { setKind('all'); load(0, sort, tab, 'all') }}
                  className="text-blue-600 hover:underline"
                >
                  แสดงทั้งหมด
                </button>
              </>
            ) : (
              <>
                กำลังแสดง<b>รายการบริการด้วย</b> — แถวที่มีป้าย &quot;บริการ&quot; ไม่ใช่ของที่สั่งซื้อได้ ·{' '}
                <button
                  onClick={() => { setKind('goods'); load(0, sort, tab, 'goods') }}
                  className="text-blue-600 hover:underline"
                >
                  ซ่อนบริการ
                </button>
              </>
            )}
          </p>}

          {/* แถบเหนือแท็บตามผัง ZORT (`zort-ui/35-zort-สินค้า-รายการ.jpg`)
              ขวามือมี ปุ่ม "Marketplace Dashboard" + ไอคอนสลับมุมมอง (รายการ / ตาราง) */}
          <div className="flex flex-wrap items-center justify-end gap-2 mb-1">
            {/* 🎯 โหมดเหมือน ZORT (lib/โหมดเหมือนzort.ts): ZORT มีแถวนี้แถวเดียวเหนือแท็บ ⇒ ยุบของเราที่เคยกิน 3 แถว
                (กล่องภาพถ่ายสต็อก · บรรทัดซ่อนบริการ · แถวตัวเลือกหมวด) มาไว้ซ้ายแถวนี้ — **ซ่อน ไม่ใช่ลบ**:
                ข้อความเต็มอยู่ใน title และปุ่มแสดง/ซ่อนบริการยังกดได้ (วัด REA 18 ต.ค. 2569: ตารางของเราต่ำกว่า ZORT ~170px) */}
            {/* ZORT ไม่มีแถวนี้ ⇒ โชว์ตอนเปิด ค้นหาขั้นสูง หรือเมื่อภาพสต็อกไม่ใช่ของวันนี้ (ต้องเห็นว่าเลขเก่า) */}
            {เหมือนZORT && (advOpen || !!category || kind !== 'all' || (!!data?.day && String(data.day).slice(0, 10) !== new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10))) && (
              <div className="flex flex-wrap items-center gap-2 mr-auto text-[12px] text-gray-400">
                {ตัวกรองหมวด}
                <span className="cursor-help" title={`ตัวเลขนี้คือภาพถ่ายสต็อกของวันที่ ${thaiDate(data.day)} (ถ่ายตอนตี 1) ไม่ใช่ยอดสดวินาทีนี้`}>
                  ⏱ ภาพถ่ายสต็อก {thaiDate(data.day)}
                </span>
                {kind === 'goods'
                  ? <span title="ค่าส่ง · ค่าซ่อม · ค่าน้ำมัน — ไม่มีสต็อกจริง จึงติดลบตลอด">· ซ่อนบริการ{typeof data.services === 'number' ? ` ${data.services.toLocaleString('th-TH')}` : ''}{' '}
                      <button onClick={() => { setKind('all'); load(0, sort, tab, 'all') }} className="text-[#337ab7] hover:underline">แสดงทั้งหมด</button></span>
                  : <span>· แสดงบริการด้วย{' '}
                      <button onClick={() => { setKind('goods'); load(0, sort, tab, 'goods') }} className="text-[#337ab7] hover:underline">ซ่อนบริการ</button></span>}
              </div>
            )}
            {/* ✅ ปลายทางเดียวกับ ZORT (`href="/Marketplace"` อ่านจริง 15 ต.ค. 2569) = เมนู Marketplace Dashboard ของเรา
                🔴 เดิมชี้ /core/channels (เขียนไว้ก่อนมีจอ /core/marketplace) ⇒ ชื่อเดียวกับเมนูซ้ายแต่พาไปคนละหน้า
                ⇒ ปลายทางต้องตรงกับเมนูที่ใช้ชื่อเดียวกัน (lib/nav-config.ts) */}
            <Link href="/core/marketplace"
              /* โหมด ZORT: ปุ่มกว้างคงที่ 144 เท่า ZORT (ภาพ r2112 กับ v0145: ZORT กว้าง 144 ทั้งตอนมีและไม่มีข้อความ)
                 31 ธ.ค. ตัวปิด c2b เปิดข้อความ (m2140/z30): ZORT บรรทัดเดียว ตัวหนังสือ x1200–1324 (กว้าง 125) · ของเรา 13px กว้าง 137 ตัดสองบรรทัด ⇒ 12px (126) ไม่ตัดบรรทัด */
              className={เหมือนZORT ? "inline-flex items-center justify-center w-[144px] h-[26px] px-[8px] font-['Kanit',sans-serif] text-[12px] whitespace-nowrap font-normal text-[#3e3e3e] bg-white border border-[#ced4da] rounded-[4px] hover:bg-gray-50" : 'text-[12.5px] text-gray-700 bg-white border border-gray-300 rounded px-2.5 py-1 hover:bg-gray-50'}>
              Marketplace Dashboard
            </Link>
            {/* ⚠️ ZORT มีไอคอนสลับ "มุมมองรายการ / มุมมองตาราง" — เรามีแต่มุมมองรายการ
                ⇒ โชว์ตามผังแต่ล็อกไว้พร้อมเหตุผล · ทำปุ่มที่กดแล้วไม่เปลี่ยนอะไรคือปุ่มหลอก
                   และซ่อนทิ้งก็ไม่ได้ เพราะคนที่ชิน ZORT จะหาแล้วไม่เจอ แล้วนึกว่าระบบเราทำไม่ได้ */}
            <span title="มุมมองรายการ — จอนี้มีมุมมองเดียว"
              className={เหมือนZORT ? 'text-[12.5px] leading-none pl-2 pr-1 py-1 text-[#4165ed]' : 'text-[12.5px] leading-none px-2 py-1 rounded border border-gray-300 bg-gray-100 text-gray-600'}>{เหมือนZORT ? <svg aria-hidden width="18" height="16" viewBox="0 0 18 16" className="inline-block align-[-3px]" fill="currentColor">{/* ภาพ REA 1 ธ.ค.: ไอคอนรายการ = จุด+เส้น 3 แถว */}{[2, 8, 14].map((y) => <g key={y}><circle cx="2" cy={y} r="1.6" /><rect x="6" y={y - 1} width="12" height="2" rx="1" /></g>)}</svg> : '☰'}</span>
            <span aria-disabled="true" title="มุมมองตารางรูป — ยังไม่ได้ทำ (ไม่ใช่ทำไม่ได้) · ตอนนี้ดูรูปได้ในหน้ารายละเอียดสินค้า"
              className={เหมือนZORT ? /* ระยะไอคอนตาม ZORT (ภาพ v0145: รายการ x1351–1367 · ตาราง x1379–1397) */ 'text-[12.5px] leading-none pl-[1px] pr-1 -mr-[6px] py-1 text-[#9aa5b1] cursor-not-allowed' : 'text-[12.5px] leading-none px-2 py-1 rounded border border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed'}>{เหมือนZORT ? <svg aria-hidden width="17" height="16" viewBox="0 0 17 16" className="inline-block align-[-3px]" fill="currentColor">{/* ภาพ REA 1 ธ.ค.: ไอคอนตาราง = จุดสี่เหลี่ยม 3×3 */}{[0, 6, 12].flatMap((y) => [0, 6, 12].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="4.5" height="4" rx="0.8" />))}</svg> : '▦'}</span>
          </div>

          <Tabs
            // ⚠️ **ลอกจาก ZORT ทั้งชุด** (ภาพ 02-สินค้า.jpg) — สามแท็บ **ไม่มีเลขในวงเล็บ**
            //    เจ้าของร้านสั่ง 3 ก.ย. 2569: "ถอดของที่เราเพิ่มเองออกให้เหมือน ZORT เป๊ะ"
            //    ⇒ ถอดแท็บ "ของหมด" กับ "เหลือน้อย" ที่ ZORT ไม่มี และถอดเลขในวงเล็บ
            //    ⚠️ **ถอดแค่การแสดงผล ไม่ได้ถอดความสามารถ** — ตัวกรอง only=out|low
            //       ยังอยู่ฝั่งเซิร์ฟเวอร์ · ตัวเลือกเรียง "ของใกล้หมดก่อน" ยังใช้ดูของที่จะหมดได้
            tabs={[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'active', label: 'เปิดใช้งาน' },
              { id: 'inactive', label: 'ปิดใช้งาน' },
            ]}
            active={tab}
            onChange={(id) => {
              const t = id as 'all' | 'out' | 'low' | 'active' | 'inactive'
              setTab(t)
              load(0, sort, t)
            }}
          />

          {/* 🕰 คอลัมน์ Marketplace มาจากแคชเซิร์ฟเวอร์ที่ "คืนของเก่าก่อน" ได้ — แถบนี้ห้ามถอด */}
          {/* 🗂️ ตัวเลือกหมวดหมู่ — ZORT มีช่องนี้บนจอสินค้า ของเราเดิมรับค่าจาก URL ได้อย่างเดียว
              (เทียบทีละชิ้น 18 ก.ย. 2569 · ท่อรับ `category` อยู่แล้ว ⇒ เป็นช่องเดียวที่ทำได้ในเลนจอ)
              ⚠️ ใช้ <select> ธรรมดาเพื่อให้ใช้ได้บนมือถือด้วย และเลือกแล้วยิงทันทีเหมือนตัวกรองอื่นของจอนี้ */}
          {!เหมือนZORT && <div className="flex items-center gap-2 flex-wrap mb-3">{ตัวกรองหมวด}</div>}
          {/* 🔴 ท่อใช้ตัวกรองไม่ตรงกับที่จอขอ — ถ้าเงียบไว้ ตัวนับกับแถวจะมาคนละกติกา
              และจอจะ "ดูปกติทุกประการ" (เคสวันที่ 2 ก.ย. 2569 ทั้งสามเคสเป็นแบบนี้) */}
          {echoWarn && (
            <p className="text-[12.5px] mb-3 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3 py-2">
              ⚠️ <b>ท่อใช้ตัวกรองไม่ตรงกับที่จอขอ</b> — {echoWarn}
              <br />⇒ ตัวเลขสรุปกับแถวที่เห็นอาจมาคนละกติกา <b>อย่าเพิ่งเชื่อเลขบนจอนี้</b> จนกว่าจะแจ้งฝั่งท่อ
            </p>
          )}
          {!เหมือนZORT && <MarketStaleBar stale={data.marketplacesStale} staleMs={data.marketplacesStaleMs} at={data.marketplacesAt} />}

          {/* ☑️ แถบคำสั่งของแถวที่เลือก — โผล่เมื่อเลือกแล้วเท่านั้น (เหมือน ZORT)
              🔴 มีเฉพาะคำสั่งที่ **ทำได้จริง** · คำสั่งของ ZORT ที่เรายังทำไม่ได้เขียนบอกไว้ตรง ๆ */}
          

          <TableWrap>
            <table className="w-full min-w-[920px]">
              <thead className={เหมือนZORT ? 'bg-white' /* 31 ธ.ค. แถว 30 (m2140/z30): ZORT หัวตารางไม่มีเส้นใต้ แถวแรกต่อพื้นหัวทันที */ : 'bg-white border-b border-gray-200'}>
                {/* 🔃 **กดหัวคอลัมน์เพื่อเรียง — เปิด/ปิดจาก `sortsSupported` ที่ท่อประกาศในรอบนั้น**
                    🔴 ของเดิมเปิดให้กดแค่ 2 ช่อง (รหัส · คงเหลือ) เพราะวัดไว้เมื่อ **16 ก.ย. 2569** ว่า
                       ท่อรับแค่ `qty · sold · sku` ส่วนที่เหลือ **ตกกลับเป็น qty เงียบ ๆ**
                    ✅ วัดใหม่ 14 ต.ค. 2569: ท่อประกาศ `sortsSupported` **10 คีย์** และยิงทีละคีย์แล้ว
                       ลำดับต่างกันจริงทุกคีย์ (name · price · buy · available ใช้ได้หมด)
                       และคีย์ที่ไม่รู้จักถูกตีกลับทาง `sortIgnored` **ไม่ใช่เมินเงียบแล้ว**
                    🔑 ⇒ บทเรียนของจุดนี้: **ข้อจำกัดของอีกฝั่งมีวันหมดอายุ แต่ tooltip ที่เราเขียนไม่มี**
                       ⇒ เลิกพิมพ์ "ท่อยังทำไม่ได้" ค้างไว้ · ให้จออ่าน **คำประกาศของรอบนั้น** แทน
                       ⇒ ⇒ วันที่ท่อถอดคีย์ไหนออก ปุ่มนั้นจะกลายเป็นข้อความอธิบายเองโดยไม่มีใครต้องกลับมาแก้ */}
                <tr>
                  {/* 📐 ลำดับ `#` ก่อนช่องติ๊ก — ตาม ZORT (`th.index` แล้ว `th.chk` · อ่าน thead จริง 15 ต.ค. 2569) */}
                  {/* 📏 โหมดเหมือน ZORT: ความกว้างตาม DOM /Product/list ที่ 1280 (21 ต.ค. 2569) # 27 · รหัส 100 · ชื่อ 353 · ซื้อ 67 · ขาย 74 · คงเหลือ 88 · พร้อมขาย 99 · Marketplace 131
                      ช่องติ๊กคงเป้ากด 32 (ZORT 22) — เป้านิ้วสำคัญกว่าพิกเซล */}
                  <th className={เหมือนZORT ? `${TH_NO} !text-center` : TH_NO} style={{ width: เหมือนZORT ? 34 : 44 }}>#</th>{/* 1 ม.ค. c10 s0100: ZORT # กลางช่อง x247 */}
                  <th className={TH_CHECK} style={กว้างช่องติ๊ก(23)}>{/* 1 ม.ค. c10 s0100: ติ๊ก x270 รหัส x296 ⇒ 25→23 */}
                    {/* ติ๊กทั้งหน้า — **ทั้งหน้าเท่านั้น ไม่ใช่ทั้งคลัง** (ZORT ก็เลือกได้แค่หน้าที่เห็น) */}
                    <RowCheck label="เลือกทั้งหน้า"
                      checked={rows.length > 0 && picked.length === rows.length}
                      indeterminate={picked.length > 0 && picked.length < rows.length}
                      onChange={(v) => setPicked(v ? rows.map(คีย์แถว) : [])} />
                  </th>
                  {(['รหัส', 'ชื่อสินค้า'] as const).map((ชื่อ) => (
                    <th key={ชื่อ} className={TH} style={กว้างZ(กว้างหัวZ[ชื่อ])}><หัวเรียง ชื่อ={ชื่อ} /></th>
                  ))}
                  {(['ราคาซื้อ', 'ราคาขาย', 'คงเหลือ', 'พร้อมขาย'] as const).map((ชื่อ) => (
                    <th key={ชื่อ} className={THR} style={กว้างZ(กว้างหัวZ[ชื่อ])}>{เหมือนZORT && ชื่อ === 'ราคาขาย'
                      /* หัวกว้างกว่าช่อง 53 ⇒ ไม่ให้ดันช่อง (w-0 min-w-full) · ล้นไปทางซ้ายแบบชิดขวา */
                      ? <div className="w-0 min-w-full flex justify-end whitespace-nowrap text-[13px]"><หัวเรียง ชื่อ={ชื่อ} /></div>
                      : <หัวเรียง ชื่อ={ชื่อ} />}</th>
                  ))}
                  <th className={เหมือนZORT ? THR : TH} style={กว้างZ(152)}>Marketplace</th>{/* ภาพ REA 1 ธ.ค.: หัว Marketplace ชิดขวา */}
                  <th className={`${TH} ${เหมือนZORT ? '!text-right' : ''}`} style={{ width: เหมือนZORT ? 64 : 40 }}>{/* 1 ม.ค. c10 s0100: ช่องท้าย 60→64 (Marketplace จบ 1322) */}{/* 29 ธ.ค. แถว 30: ปุ่มรีเซ็ต ZORT ชิดขวา x1360–1388 */}{/* 19 ธ.ค. 05:00 ภาพคู่ที่ 1440: ช่องท้าย ZORT กว้างกว่า ⇒ Marketplace ของเราล้นขวา 15–23px */}
                    {/* ผัง ZORT: ปุ่ม "รีเซ็ตการเรียงลำดับข้อมูล" ที่หัวคอลัมน์สุดท้าย (อ่าน th.action 16 ต.ค. 2569)
                        กลับไปลำดับตั้งต้นของ ZORT = พร้อมขายน้อยก่อน · ช่อง "เรียง" ข้างช่องค้นยังเก็บไว้เพราะมี "ขายดีก่อน" ที่ร้านใช้ (ZORT ไม่มี) */}
                    <button type="button" title="รีเซ็ตการเรียงลำดับข้อมูล" aria-label="รีเซ็ตการเรียงลำดับข้อมูล"
                      disabled={sort === (เหมือนZORT ? 'created' : 'availablelow')}
                      onClick={() => { const ต้น = เหมือนZORT ? 'created' : 'availablelow'; setSort(ต้น); load(0, ต้น) }}
                      /* 📏 โหมดเหมือน ZORT: ปุ่มสูง 21 (4+11+4+2) ดันหัวแถวเป็น 46 · ZORT 45 ⇒ ช่องในบนล่าง 3 ⇒ 19 (วัด DOM 21 ต.ค. 2569) */
                      className={เหมือนZORT
                        /* ภาพ REA 1 ธ.ค.: ปุ่มขอบเข้ม ไอคอนเรียง+กากบาท ไม่จางแม้อยู่ลำดับตั้งต้น (กดแล้วไม่มีอะไรเปลี่ยน = ปิดไว้ แต่หน้าตาตาม ZORT) */
                        ? /* 31 ธ.ค. แถว 30 (m2140/z30): ปุ่ม ZORT x1359–1386 y314–338 = 28×25 ขอบเทาอ่อน ⇒ หัวแถวสูง 49 */ 'inline-grid place-items-center w-[28px] h-[25px] rounded-[4px] border border-[#adb5bd] bg-white text-[#3e3e3e] hover:bg-gray-50'
                        : 'text-[11px] leading-none px-1.5 py-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-40'}>
                      {เหมือนZORT ? <svg aria-hidden width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1 2h6M1 6h4M1 10h2" /><path d="M3 1v10" /><circle cx="10.5" cy="8" r="2.8" /><path d="M9.3 6.8l2.4 2.4M11.7 6.8l-2.4 2.4" /></svg> : '⇅✕'}
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {/* ⚠️ จอว่างใช้ผังแบบ ZORT — รูป + ลิงก์ชวนทำ + คำอธิบาย ไม่ใช่ตารางเปล่า
                    ตารางเปล่าอ่านได้ทั้ง "ไม่มีข้อมูล" และ "โหลดไม่สำเร็จ" คนใช้แยกไม่ออก */}
                {rows.length === 0 && (
                  tab === 'inactive'
                    ? <EmptyState cols={10} icon="📦" title="ยังไม่มีสินค้าที่ปิดใช้งาน"
                        detail="สินค้าทุกตัวในคลังเปิดขายอยู่ — ถ้าปิดใช้งานสินค้าที่ ZORT รายการจะมาโผล่ที่นี่" />
                    : <EmptyState cols={10} icon="🔍"
                        /* 🔴 **เลขศูนย์ต้องมีขอบเขตกำกับ** — "ไม่พบสินค้า" เฉย ๆ อ่านได้ว่า "คลังว่าง"
                           ฝั่งท่อเจอ 19 ก.ย. 2569 ว่า `list=stock` **กรองด้วย `q` จริง (2,674 → 0)
                           แต่ไม่ได้บอกเลยว่ากรอง** ⇒ จอจึงพูดได้แค่ "ไม่พบ" โดยไม่บอกว่าไม่พบ**อะไร**
                           ⇒ ท่อเติม `applied.q` ให้แล้ว ⇒ จอเขียนกำกับได้
                           🔑 **อ่านจากที่ท่อสะท้อนกลับ ไม่ใช่จากคำที่จอส่งไป** (ส่งได้ ≠ มีผล)
                              ท่อรุ่นเก่าไม่มี `applied` ⇒ ไม่เขียนคำกำกับ (ดีกว่าอ้างว่ากรองแล้วทั้งที่ยังไม่รู้) */
                        title={data?.applied?.q
                          ? `ไม่พบสินค้าที่ตรงกับคำค้น “${data.applied.q}”`
                          : 'ไม่พบสินค้าในเงื่อนไขนี้'}
                        detail="ลองล้างคำค้น หรือเปลี่ยนแท็บ · ถ้าเพิ่งเพิ่มสินค้าที่ ZORT ต้องรอรอบซิงก์ถัดไป" />
                )}
                {rows.map((r, i) => (
                  <tr key={r.sku || `z${r.zortId}`} style={เหมือนZORT ? { height: 48 } /* 31 ธ.ค. แถว 30 ตัวปิด c2c (m2150/z30 ซ่อนช่องรูปทั้งสองฝั่ง): แถว ZORT สูง 48 ข้อความบน +12 · ของเรา 44 ⇒ สูงขั้นต่ำ 48 (แถวที่มีรูป 50×50 สูงเกินอยู่แล้ว ไม่เปลี่ยน) */ : undefined} className={`border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa] ${picked.includes(คีย์แถว(r)) ? 'bg-[#eef1fa]' : ''}`}>
                    <td className={TD_NO}>{offset + i + 1}</td>
                    <td className={TD_CHECK}>
                      {r.noSku && !เหมือนZORT ? null : <RowCheck label={`เลือก ${r.noSku ? 'สินค้าไม่มีรหัส' : r.sku}`}
                        checked={picked.includes(คีย์แถว(r))}
                        onChange={(v) => setPicked((old) => (v ? [...old, คีย์แถว(r)] : old.filter((x) => x !== คีย์แถว(r))))} />}
                    </td>
                    {/* 📐 **ย้ายความกว้างจากช่องที่ใช้ไม่หมด ไปช่องที่ไม่พอ** (15 ต.ค. 2569)
                           วัดแล้ว: คอลัมน์ `รหัส` ของเรากว้าง 141px แต่รหัสยาวสุดในร้าน ~17 ตัว (~133px)
                           ⇒ ช่องนี้ **ใช้ไม่หมด** ขณะที่ `ชื่อสินค้า` ต้องตัดบรรทัดเกินครึ่งของแถว
                           ⇒ ⇒ ปลดล็อก `whitespace-nowrap` + ตั้งเพดาน 100 ⇒ **รหัสที่ยาวผิดปกติเท่านั้นที่ตัดบรรทัด**
                           ⚠️ นี่ไม่ใช่การลอกสัดส่วนของ ZORT — ผลที่ได้บังเอิญใกล้ของเขา
                              ซึ่งเป็น **หลักฐานว่าเขาก็วัดเหมือนกัน** ไม่ใช่เหตุผลที่เราทำ */}
                    <td className={`${TD} max-w-[100px] ${เหมือนZORT ? 'break-all' /* 19 ธ.ค. ภาพคู่: ZORT ตัดรหัสกลางคำ 'TEST-202609|18' · '00657-OnlyM|achine' */ : 'break-words text-gray-700 font-medium'}`}>{เหมือนZORT ? <div className="max-w-[84px]">{r.sku}</div> /* 19 ธ.ค. 04:40 ภาพคู่: max-w ที่ td ไม่บีบคอลัมน์ (ตารางอัตโนมัติขยายตามเนื้อ) ⇒ คอลัมน์เรา 117 ZORT 100 · บีบที่เนื้อ 84 + ช่องใน 16 = 100 ตัด TEST-202609|18 แบบ ZORT */ : r.sku}</td>
                    {/* ⚠️ ZORT วางรูปไว้**ในคอลัมน์ชื่อสินค้า** ไม่ใช่คอลัมน์แยก (ภาพ 02-สินค้า.jpg)
                        ไม่มีรูป = กล่องเทา ห้ามปล่อยช่องว่าง แถวจะเบี้ยวและดูเหมือนโหลดไม่เสร็จ */}
                    <td className={`${TD} min-w-[300px]`}>
                      <span className="flex items-start gap-2.5">
                        {/* 🖼️ ลำดับ: แผนที่เรา → รูปย่อของ ZORT ในถังเรา → (ไฟล์ดิบ **ห้าม** ในตารางนี้)
                               ⇒ ส่ง allowRaw = false ตรง ๆ กันไฟล์ 2 MB หลุดเข้ามาหลายสิบแถว */}
                        {pickImage(imgOf(r.sku), r, 128, false)
                          ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={pickImage(imgOf(r.sku), r, 128, false) as string}
                              alt=""
                              loading="lazy"
                              className={`${รูปย่อZ} border border-gray-200 object-cover bg-white shrink-0`}
                            />
                          )
                          : รูปดิบของZORT(r)
                            ? (
                              /* 🖼️ **ทางที่สอง: ให้ตัวย่อรูปของ Next ย่อรูปจาก ZORT ให้เอง**
                                 🔴 ที่มา: ท่านประธานสั่ง "รูปต้องขึ้นทุกรหัส" (ใบ t_mu2u6eg6)
                                 📏 วัดจริงทั้งคลัง 16 ก.ย. 2569 **หลังนับแผนที่ sku-images.json ด้วย**:
                                    จอขึ้นรูปได้แล้ว **2,204** · ไม่มีรูปเลย **468** · ZORT มีรูปแต่จอขึ้นไม่ได้ **0**
                                    ⇒ ทางนี้ยังไม่ได้ใช้กับของวันนี้สักรหัส แต่เก็บไว้เป็น **ตาข่ายของรหัสใหม่**
                                       (ZORT มีรูปทันที · แผนที่รูปย่อตามมาทีหลัง)
                                 ⚠️ ห้ามวาง URL ดิบตรง ๆ (ไฟล์ละ ~2 MB × 50 แถว) — ตัวนี้ขอขนาด 40 px
                                    ผ่านตัวย่อของ Next ⇒ เบราว์เซอร์ได้รูปเล็ก และแคชที่ CDN หลังคำขอแรก
                                 ⚠️ ย่อไม่สำเร็จ (โฮสต์ล่ม/รูปหาย) ⇒ **ต้องกลับไปเป็นกล่องเทา ไม่ใช่รูปแตก**
                                    ⇒ ใช้ onError ซ่อนตัวเอง (กล่องเทาอยู่ข้างหลังแล้ว) */
                              <span className={`relative block ${รูปย่อZ} shrink-0`}>
                                <span className={`absolute inset-0 ${รูปย่อZ} border border-gray-200 bg-gray-100`} />
                                <Image
                                  src={รูปดิบของZORT(r) as string}
                                  alt=""
                                  width={เหมือนZORT ? 50 : 40}
                                  height={เหมือนZORT ? 50 : 40}
                                  unoptimized={false}
                                  className={`relative ${รูปย่อZ} border border-gray-200 object-cover bg-white`}
                                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = 'hidden' }}
                                />
                              </span>
                            )
                            : (
                            /* ไม่มีรูป — กล่องเทาเหมือนเดิม แต่ **บอกเหตุผลผ่าน title** ให้ต่างกันสองแบบ
                               (ใส่ข้อความในตารางทุกแถวจะรก ⇒ ใช้ tooltip · หน้ารายละเอียดเขียนเต็ม) */
                            <ZortNoImage
                              title={noImageReason(r) === 'zort-none'
                                ? 'ZORT ไม่มีรูปของรหัสนี้ — ต้องถ่ายรูปเพิ่ม'
                                : noImageReason(r) === 'not-thumbed'
                                  ? 'ZORT มีรูปของรหัสนี้แล้ว แต่ยังไม่ได้ย่อลงถังเรา — กดที่รหัสเพื่อดูรูป'
                                  : 'ยังไม่รู้ว่ามีรูปไหม (ยังไม่ซิงก์ หรือไม่อยู่ในทะเบียนสินค้า)'}
                            />
                          )}
                        <span className="min-w-0">
                      {/* 🔴 เคยเป็น span สีฟ้าที่กดไม่ได้ — เจ้าของร้านกดจากมือถือ 5 จุดแล้วแจ้งว่า
                          "กดเข้าสินค้าไม่ได้เลย" · **สีฟ้าในตาราง = สัญญาว่ากดได้**
                          แก้โดยทำหน้าจริงขึ้นมา ไม่ใช่ถอดสีฟ้าออก (3 ก.ย. 2569) */}
                      <Link href={r.noSku ? '#' : `/core/stock/${encodeURIComponent(r.sku)}`} onClick={r.noSku ? (e) => e.preventDefault() : undefined} title={r.noSku ? 'สินค้านี้ไม่มีรหัสใน ZORT — ยังไม่มีหน้ารายละเอียด' : undefined} className={ROW_LINK}>
                        {r.name || <span className="text-gray-400">— ท่อไม่ส่งชื่อมา</span>}
                      </Link>
                      {/* 📐 ZORT เขียนบรรทัดเล็กใต้ชื่อ `หมวดหมู่: …` (อ่านแถวจริง 15 ต.ค. 2569)
                          ⇒ ขึ้นเฉพาะเมื่อท่อส่ง `category` มาเป็นข้อความ · ห้ามเดาจากชื่อสินค้า
                          (ส่วน `บริการ` ZORT ก็เขียนใต้ชื่อ — ของเรามีอยู่แล้วเป็นชิปข้างชื่อด้านล่าง) */}
                      {typeof r.category === 'string' && r.category.trim() !== '' && (
                        <span className="block text-[11.5px] text-gray-500">หมวดหมู่: {r.category}</span>
                      )}
                      {รหัสผิดรูป(r.sku) && (
                        <span
                          className="ml-1.5 text-[10px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 rounded px-1 py-0.5"
                          title="รหัสนี้ไม่ใช่รหัสสินค้า — หน้าตาเป็นสตริงตัวเลือกของมาร์เก็ตเพลสต่อกัน (วัดเจอ 1 แถวจาก 2,672 เมื่อ 16 ก.ย. 2569) · จำนวนของแถวนี้ยังไม่ควรนับรวมคลัง และกดเข้าไปจะไม่มีข้อมูลสินค้า · แจ้งฝั่งท่อแล้ว"
                        >
                          รหัสผิดรูป
                        </span>
                      )}
                      {!ตรงที่เห็นบนจอ(r) && (
                        <span
                          className="ml-1.5 text-[10px] font-semibold text-gray-600 bg-gray-100 border border-gray-200 rounded px-1 py-0.5"
                          title="แถวนี้ไม่มีคำค้นอยู่ในรหัสหรือชื่อปัจจุบัน — แต่ตรงกับ ชื่อสินค้าที่พิมพ์ไว้ในใบขายเก่า (ท่อค้นชื่อในบรรทัดใบขายด้วย) · จอ ZORT ค้นคำเดียวกันจะไม่เจอแถวนี้ · ไม่ใช่ความผิดพลาด — มีประโยชน์ตอนลูกค้าเรียกชื่อเก่าของสินค้า"
                        >
                          ตรงที่ช่องอื่น
                        </span>
                      )}
                      {r.service && (เหมือนZORT
                        /* 📐 โหมดเหมือน ZORT (ภาพ /Product/list 20 ต.ค. 2569): บรรทัดใต้ชื่อ ไอคอนป้ายเส้น + "บริการ" สีลิงก์ #337ab7 (ไอคอนวาดเอง) */
                        ? <span className="flex items-center gap-1 mt-1 text-[13px] text-[#337ab7]">
                            <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M2 2h6l6 6-6 6-6-6z" /><circle cx="5.5" cy="5.5" r="1" /></svg>บริการ
                          </span>
                        // ติดป้ายเฉพาะตอนแสดงบริการด้วย จะได้รู้ทันทีว่าทำไมแถวนี้ติดลบ
                        : <span className="ml-1.5 text-[10px] font-semibold text-gray-600 bg-gray-100 rounded px-1 py-0.5">
                          บริการ
                        </span>
                      )}
                      {r.active === false && (
                        <span className="ml-1.5 text-[10px] font-semibold text-gray-500 bg-gray-100 rounded px-1 py-0.5">
                          ปิดใช้งาน
                        </span>
                      )}
                        </span>
                      </span>
                    </td>
                    {/* ⚠️ ราคาซื้อ null = ยังไม่ได้กรอก ≠ ฿0 · เขียน ฿0 = บอกว่าของฟรี */}
                    <td className={TDR}>
                      {typeof r.buy === 'number' && (r.buy > 0 || (เหมือนZORT && r.buy === 0)) /* ZORT เขียน 0 เมื่อค่าที่ส่งมาเป็น 0 จริง · null ยังเป็นขีด */
                        ? fmtMoney(r.buy)
                        : <span className="text-gray-300">—</span>}
                    </td>
                    <td className={เหมือนZORT ? `${TDR} !whitespace-normal break-all` : TDR}>{typeof r.price === 'number' ? (r.price ? fmtMoney(r.price) : '0') : <span className="text-gray-300" title="ZORT ไม่ส่งค่า">—</span>}</td>
                    {/* 📐 โหมดเหมือน ZORT: บริการไม่มีสต็อกจริง ⇒ ZORT เขียน N/A ทั้งคงเหลือและพร้อมขาย · เลขจริงอยู่ใน title (ไม่หาย) */}
                    {เหมือนZORT && r.service ? (<>
                      <td className={TDR} title={typeof r.qty === 'number' ? `บริการ — ไม่มีสต็อกจริง (เลขในระบบ ${r.qty})` : undefined}>N/A</td>
                      <td className={TDR} title={typeof r.available === 'number' ? `บริการ — ไม่มีสต็อกจริง (เลขในระบบ ${r.available})` : undefined}>N/A</td>
                    </>) : (<>
                    {/* 📐 โหมดเหมือน ZORT: ตัวเลข+หน่วยสีตามเกณฑ์ ZORT (≤0 แดง · 1–4 เหลือง · ≥5 เขียว · ตัวกลาง qtyColor) · ป้าย "ติดลบ" ไม่มีในจอ ZORT (สีแดง+เครื่องหมายลบบอกแล้ว) */}
                    {เหมือนZORT ? (
                    <td className={TDR}>
                      {/* ตรวจ2 31 ธ.ค. (เว็บจริง): แถวไม่มีรหัส (noSku) เดิมเลขเป็นลิงก์ไป /core/stock/ = วนกลับหน้าเดิม ⇒ ไม่มีรหัสไม่ทำลิงก์ (ชื่อสินค้าก็กดไม่ได้เหมือนกัน) */}
                      <QtyZ ขีดใต้แบบProductList n={r.qty} unit={r.unit} href={r.noSku ? undefined : `/core/stock/${encodeURIComponent(r.sku)}`} title={r.noSku ? undefined : "ดูสต็อกรายคลังของสินค้านี้"} />
                    </td>
                    ) : (
                    <td className={TDR}>
                      <Num v={r.qty} zeroRed />
                      {r.unit && <span className="ml-1 text-[11.5px] text-gray-400">{r.unit}</span>}
                      {typeof r.qty === 'number' && r.qty < 0 && (
                        <span className="ml-1.5 text-[10px] font-semibold text-red-600 bg-red-50 rounded px-1 py-0.5">
                          ติดลบ
                        </span>
                      )}
                    </td>
                    )}
                    {/* ⚠️ พร้อมขาย null = ไม่มีในทะเบียน **ห้ามเอาคงเหลือมาแทน** */}
                    <td className={TDR}>
                      {typeof r.available === 'number'
                        ? (เหมือนZORT
                          ? <QtyZ ขีดใต้แบบProductList n={r.available} unit={r.unit} href={r.noSku ? undefined : `/core/stock/${encodeURIComponent(r.sku)}`} title={r.noSku ? undefined : "ดูสต็อกรายคลังของสินค้านี้"} />
                          : <Num v={r.available} />)
                        : <span className="text-gray-300">—</span>}
                    </td>
                    </>)}
                    <td className={TD}>
                      <span className={เหมือนZORT ? 'flex items-center justify-end gap-2 w-full [&_img]:!w-[14px] [&_img]:!h-[14px]' : 'inline-flex items-center gap-2'}>{/* 31 ธ.ค. แถว 30 (m2140/z30): โลโก้ช่องทาง ZORT 14×14 ห่าง Connect 8 · ของเรา 16 */}
                      {/* ภาพ ZORT x_prod/s00 แถว 7–8: แถวไม่มีรหัสไม่มีขีด มีแต่ปุ่ม Connect (21 ธ.ค. ตรวจ2) */}
                      {r.noSku && เหมือนZORT ? null : r.noSku ? <span className="text-gray-400" title="ไม่มีรหัสให้จับคู่ — ไม่รู้ว่าลงขายที่ไหน (ไม่ใช่ไม่ได้ลงขาย)">—</span>
                        : (เหมือนZORT && Array.isArray(r.marketplaces) && r.marketplaces.length === 0) ? null /* 19 ธ.ค. ภาพคู่: แถวที่รู้แน่ว่าไม่ได้ลงขาย ZORT มีแต่ปุ่ม Connect ไม่มีขีด */
                        : <MarketLogos list={r.marketplaces} by={r.marketplacesBy} from={r.marketplacesFrom} />}
                      {/* 29 ธ.ค. ภาพคู่แถว 30: ตัวอักษร ZORT ใหญ่หนากว่า (กว้างคำ 44 ของเรา 40) ปุ่มกว้างเท่าเดิม 62 */}
                      {/* ZORT มีปุ่ม Connect ทุกแถว (เชื่อมสินค้ากับร้านบนแพลตฟอร์ม = เขียนเข้า ZORT) ⇒ วาดตามผังแต่กดไม่ได้ */}
                      {เหมือนZORT && (
                        <button type="button" disabled title="เชื่อมสินค้ากับ Marketplace ต้องทำที่ ZORT — ระบบเรายังเขียนเข้า ZORT ไม่ได้"
                          className="shrink-0 text-[12px] font-medium text-[#3e3e3e] bg-white border border-[#ced4da] rounded-full px-[9px] py-[3px] cursor-not-allowed">Connect</button>
                      )}
                      </span>
                    </td>
                    <td className={`${TD} text-right`}>
                      {/* เมนูชุดเดียวกับปุ่ม "คำสั่ง ▾" ในหน้ารายละเอียด — อยู่ที่ lib/product-menu.ts */}
                      <RowMenu items={productMenuItems(r.sku, (href) => { window.location.href = href })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* โหมด ZORT: แถบสรุปท้ายตาราง (คำอธิบายของเรา) อยู่หลังปุ่ม ⓘ เดียวกับส่วนข้อมูลเพิ่มเติม · ตัวแบ่งหน้าใช้ผัง ZORT ใต้ตารางแทน */}
            <div ref={เลื่อนไปส่วนเพิ่ม} className={`flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 border-t border-gray-200 bg-white ${เหมือนZORT && !ดูเพิ่ม ? 'hidden' : ''}`}>
              {เหมือนZORT && ตลาดเก่า && (
                /* 31 ธ.ค. แถว 30: แถบภาพเก่าย้ายมาอยู่ในส่วน ⓘ (ปุ่มด้านบนนับเป็นคำเตือน 1 ข้อ) — ข้อความเดียวกับแถบเดิม */
                <p className="basis-full text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">
                  🕰 <b>คอลัมน์ Marketplace เป็นภาพเก่า{typeof data.marketplacesStaleMs === 'number' && Number.isFinite(data.marketplacesStaleMs) && data.marketplacesStaleMs >= 0 ? ` ${Math.round(data.marketplacesStaleMs / 60000).toLocaleString('th-TH')} นาที` : ' (ไม่รู้ว่าเก่าแค่ไหน)'}</b>
                  {' '}— ระบบกำลังกวาดรอบใหม่ รีเฟรชอีกครั้งในสักครู่จะได้ของสด · สินค้าที่เพิ่งลง/เพิ่งถอดจากมาร์เก็ตเพลสในช่วงนี้ อาจยังไม่สะท้อนในโลโก้ที่เห็น
                </p>
              )}
              <span className="text-[12.5px] text-gray-500">
                {/* 🔴 แท็บว่าง ⇒ เดิมขึ้น "แสดง 1–0 จาก 0 รายการ" (กดทดลองแท็บ ปิดใช้งาน 16 ต.ค. 2569) — เลขถูกแต่ประโยคพัง
                    คลาสเดียวกับที่จอชุดสินค้าแก้ไปแล้ว */}
                {inTab === 0 || rows.length === 0
                  ? 'ไม่มีสินค้าในแท็บนี้'
                  : <>แสดง {(offset + 1).toLocaleString('th-TH')}–{shown.toLocaleString('th-TH')} จาก {inTab.toLocaleString('th-TH')} รายการ</>}
                {' '}· <MarketCoverage checked={data.checkedMarketplaces}
              failed={data.marketplacesFailed} notConnected={data.marketplacesNotConnected}
              at={data.marketplacesAt} />
                {/* 🔴 เดิมเขียนเลข 2,898 กับ 226 **ตายตัวในข้อความ** ทั้งที่ท่อส่ง
                    `zortTotal` / `noSkuInZort` มาให้อยู่แล้ว ⇒ ร้านเพิ่มสินค้าเมื่อไหร่
                    บรรทัดนี้กลายเป็นคำโกหกทันที โดยไม่มีอะไรฟ้อง (โรคเดียวกับคอลัมน์ Marketplace)
                    ⚠️ ไม่มีค่ามาก็ไม่ต้องเขียนบรรทัดนี้ — ดีกว่าเขียนเลขที่เดาเอง */}
                {typeof data.zortTotal === 'number' && typeof data.noSkuInZort === 'number' && (
                  <>
                    {' '}· ZORT แสดง <b>{data.zortTotal.toLocaleString('th-TH')}</b> รายการ
                    ต่างจากที่นี่ <b>{data.noSkuInZort.toLocaleString('th-TH')}</b> รายการ —
                    เป็นรายการที่<b>ไม่มีรหัสสินค้า ไม่มีของในสต็อก และมูลค่ารวม 0 บาท</b>
                    (ตรวจแล้ว) จึงไม่ถูกดึงเข้ามา ไม่ใช่ข้อมูลตกหล่น
                  </>
                )}
                {/* ⚠️ ZORT มีปุ่ม "Connect" ในทุกแถวของคอลัมน์ Marketplace (ผูกสินค้ากับร้านบนแพลตฟอร์ม)
                    เราไม่ทำ เพราะเป็นการ **เขียนกลับ**ไปที่แพลตฟอร์ม ซึ่งยังไม่มีสิทธิ์
                    ⇒ ปุ่มสีเทาทุกแถว 2,672 แถวไม่ได้ช่วยใคร แต่ **ห้ามเงียบ** จึงเขียนบอกตรงนี้แทน */}
                {' '}· ZORT มีปุ่ม <b>Connect</b> ในคอลัมน์ Marketplace ทุกแถว (ผูกสินค้ากับร้าน
                บนแพลตฟอร์ม) — <b>เรายังทำไม่ได้</b> เพราะต้องเขียนกลับไปที่แพลตฟอร์ม
                ซึ่งยังไม่มีสิทธิ์ · ตอนนี้ต้องไปผูกที่หน้าร้านของแต่ละเจ้าเอง
                {tab === 'out' && (
                  <span className="text-gray-400">
                    {' '}· &quot;ของหมด&quot; รวมของที่<b>ติดลบ</b>ด้วย
                    {kind === 'goods'
                      ? ' — ติดลบตรงนี้คือขายออกไปมากกว่าที่ระบบรู้ว่ามี ไม่ใช่รายการบริการ (ซ่อนไว้แล้ว)'
                      : ' ซึ่งส่วนใหญ่คือรายการบริการที่ไม่มีสต็อกจริง'}
                  </span>
                )}
              </span>
              <div className="flex gap-2">
                {/* เลขหน้า + จำนวนต่อหน้า แบบ ZORT — คุมจากชิ้นเดียว (components/zort/PageNav.tsx) */}
                {!เหมือนZORT && <PageNav offset={offset} perPage={perPage} total={inTab} rowsOnPage={rows.length}
                  disabled={loading} onGo={(off) => load(off)}
                  onPerPage={(n) => { setPerPage(n); load(0, sort, tab, kind, q, n) }} />}
              </div>
            </div>
          </TableWrap>
          {เหมือนZORT && (
            <div className="mt-[19px]">{/* 19 ธ.ค. ภาพคู่: ตาราง→เลขหน้า ZORT 20 (เดิม 17) */}
              <PageNav ผังZORT offset={offset} perPage={perPage} total={inTab} rowsOnPage={rows.length}
                disabled={loading} onGo={(off) => load(off)}
                onPerPage={(n) => { setPerPage(n); load(0, sort, tab, kind, q, n) }} />
            </div>
          )}

          {/* 📤 ผัง ZORT: "Export to Excel ▾" อยู่ใต้ตาราง ชิดซ้าย (พิกัด y≈1,888 หลังแถวที่ 20 · อ่าน 16 ต.ค. 2569)
              ปุ่มพิมพ์ฉลาก/รหัสที่ยังไม่มีรูป ZORT ไม่มี ⇒ วางต่อท้ายแถวเดียวกัน ไม่ขึ้นไปแย่งที่หัวจอ */}
          <div className={`${เหมือนZORT ? 'mt-[24px] mb-[5px]' : 'mt-3'} flex flex-wrap items-center gap-2`}>{/* 19 ธ.ค. ภาพคู่: เลขหน้า→Export ZORT 26 (เดิม 13) · Export→ท้ายหน้า 74 (เดิม 69) */}
            {/* 📤 Export to Excel — ZORT มีทุกหน้ารายการ ของเราเพิ่งมี (ใบ t_mu1i74cu · 15 ก.ย. 2569)
                🔴 **ส่งออกตามตัวกรองที่เลือกอยู่ ครบทุกหน้า ไม่ใช่แค่ 200 แถวที่เห็น**
                   ท่อให้ครั้งละ 200 ⇒ ตัวช่วยวนหน้าให้เอง แล้วเขียนลงไฟล์ว่าได้กี่แถวจากกี่แถว */}
            <ExportButton
              disabled={loading}
              label="📗 Export to Excel"
              onDone={(c) => { if (c.stoppedBecause) setError(`ส่งออกแล้วแต่ได้ไม่ครบ — ${coverageText(c)} (เขียนไว้ในไฟล์แล้ว)`) }}
              spec={{
                filename: 'คลังสินค้า',
                scope: `ภาพถ่ายสต็อกวันที่ ${data?.day ?? '(ไม่รู้)'}`,
                title: 'คลังสินค้า',
                /* 🔴 **ขอบเขตต้องอยู่ในหัวไฟล์ด้วย** — ไฟล์ที่ออกไปแล้วไม่มีใครตามไปอธิบายให้
                   (CTO กำชับข้อ 5 · 18 ก.ย. 2569) และ **อ่านจำนวนจากท่อทุกครั้ง ห้ามเขียนเลขตายตัว** */
                note: `${skuScopeNote(data?.noSkuInZort)}`
                  + ' · ไฟล์นี้ไม่มีคอลัมน์ช่องทางขาย (Marketplace) เพราะต้องยิงถามรายตัว — ดูได้บนจอ',
                filters: [
                  ['วันที่ของภาพถ่ายสต็อก', data?.day ?? '(ไม่รู้)'],
                  ['แท็บ', tab === 'all' ? 'ทั้งหมด' : tab],
                  ['ชนิด', kind === 'goods' ? 'เฉพาะสินค้า (ไม่รวมบริการ)' : 'ทั้งหมด'],
                  ['คำค้นหา', q.trim() || '(ไม่ได้ค้น)'],
                  ['หมวดหมู่', category || '(ทุกหมวด)'],
                ],
                fetchPage: async (offsetAt, limit) => {
                  const qs = new URLSearchParams({ list: 'stock', sort, limit: String(limit), offset: String(offsetAt) })
                  if (tab !== 'all') qs.set('only', tab)
                  if (kind === 'goods') qs.set('kind', 'goods')
                  if (q.trim()) qs.set('q', q.trim())
                  if (category) qs.set('category', category)
                  const r = await fetch(`/api/web/core?${qs}`)
                  const d = await r.json()
                  if (!r.ok || d?.error) throw new Error(d?.error ?? `HTTP ${r.status}`)
                  return {
                    rows: (Array.isArray(d.rows) ? d.rows : []) as Row[],
                    /* `rowsMatched` = จำนวนที่ตรงตัวกรองทั้งชุด (ไม่ใช่ total ทั้งคลัง) */
                    total: typeof d.rowsMatched === 'number' ? d.rowsMatched
                      : typeof d.total === 'number' ? d.total : null,
                  }
                },
                header: ['รหัสสินค้า', 'ชื่อสินค้า', 'คงเหลือ', 'พร้อมขาย', 'หน่วย', 'ราคาขาย', 'ราคาทุน', `ขายได้ ${data?.soldDays ?? ''} วัน`, 'สถานะ'],
                /* 🔴 ราคาทุน/พร้อมขาย เป็น null ได้ ⇒ เว้นว่าง **ห้ามใส่ 0**
                   (281 ตัวยังไม่กรอกราคาทุน · 155 ตัวไม่มีพร้อมขายในทะเบียน) */
                toRow: (r: Row) => [
                  r.sku, r.name, r.qty ?? null, r.available ?? null, r.unit ?? null,
                  r.price ?? null, r.buy ?? null, r.sold, /* 31 ธ.ค. c2: ไม่รู้ = เว้นว่าง ไม่ใช่ 0 */
                  r.service ? 'บริการ' : r.active === false ? 'ปิดใช้งาน' : 'ใช้งาน',
                ],
              }}
            />
            {/* 🖨 พิมพ์ฉลากของ **รหัสที่แสดงอยู่บนหน้านี้** — ZORT มีปุ่มพิมพ์เอกสารในจอรายการ
                🔴 **ต้องติดรหัสไปด้วย** (ฝั่งท่อกำชับ) ไม่งั้นไปถึงจอพิมพ์แล้วต้องพิมพ์รหัสใหม่เอง
                   = ปุ่มที่กดแล้วเหมือนไม่เกิดอะไร
                ⚠️ ส่งเฉพาะ **หน้านี้** ไม่ใช่ทั้งคลัง — ป้ายบนปุ่มจึงบอกจำนวนตรง ๆ
                   ถ้าเขียนแค่ "พิมพ์ฉลาก" คนจะนึกว่าได้ทั้งคลัง 2,672 รหัส */}
            {/* ปุ่มเสริมสองปุ่มนี้ ZORT ไม่มี ⇒ โหมด ZORT อยู่หลังปุ่ม ⓘ (CEO 10:14 · ใช้งานได้เหมือนเดิมเมื่อกาง) */}
            {rows.length > 0 && (!เหมือนZORT || ดูเพิ่ม) && (
              <Link href={`/core/stock/print?sku=${encodeURIComponent(rows.map((r) => r.sku).join(','))}`}
                className="text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded-full px-4 py-1.5 hover:bg-gray-50">
                {เหมือนZORT ? <span className="inline-block align-[-3px] mr-1"><ไอคอนZ k="🖨" size={15} /></span> : '🖨 '}พิมพ์ฉลาก {rows.length} รหัสในหน้านี้
              </Link>
            )}
            {/* 🖼️ ทางเข้าจอ "รหัสที่ยังไม่มีรูป" (ใบ t_mu2u6eg6) — ทำจอไว้แล้วไม่มีทางเข้า = ไม่มีใครใช้ */}
            {(!เหมือนZORT || ดูเพิ่ม) && <Link href="/core/stock/no-image"
              className="text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded-full px-4 py-1.5 hover:bg-gray-50">
              {เหมือนZORT ? <span className="inline-block align-[-3px] mr-1"><ไอคอนZ k="🖼️" size={15} /></span> : '🖼️ '}รหัสที่ยังไม่มีรูป
            </Link>}
          </div>

          {/* 📎 ของที่ ZORT ไม่มี — รวมไว้ใต้ตารางพร้อมหัวบอกว่าเป็นของเพิ่ม */}
          {/* โหมด ZORT: ยังวาดอยู่ (ตัวตรวจทำงาน นับคำเตือนให้ปุ่ม ⓘ) แต่ซ่อนจนกดปุ่ม — ไม่ลบเนื้อหา */}
          <div className={`mt-6 ${เหมือนZORT && !ดูเพิ่ม ? 'hidden' : ''}`}>
            <p className="text-[12.5px] font-semibold text-gray-500 mb-2">ข้อมูลเพิ่มเติม (ZORT ไม่มีส่วนนี้)</p>
            {/* 📐 16 ต.ค. 2569 ย้ายลิงก์สองตัวลงมาที่นี่ เพราะอ่านแค่ #tabledesc ⇒ **ผิด** · 17 ต.ค. อ่านหัวจอทั้งแถวแล้ว ZORT มีสองลิงก์บนบรรทัดสรุป
                ⇒ ลิงก์ย้ายกลับขึ้นบรรทัดสรุปแล้ว · เหลือไว้ที่นี่เฉพาะคำอธิบายเรื่องรูป (ปลายทางของลิงก์ จัดการรูปภาพสินค้า) */}
            <p id="product-image-note" className="text-[12.5px] mb-3 scroll-mt-4">
              {/* ✅ แก้ 14 ก.ย. 2569 (t_mu10s2ns): เดิมชี้ /core/soon/product-image ทั้งที่อัปรูปทำได้แล้ว (t_mu108yr3)
                  — อัปรูปทีละตัวในจอแก้สินค้า (ต้องรู้ id ของ ZORT ก่อน จึงไม่มีหน้ารวม) ⇒ บอกทางตรง ๆ ไม่ลิงก์ไปหน้า "ยังไม่ได้ทำ" */}
              {/* 🖼️ เพิ่ม 16 ก.ย. 2569: ZORT มีจอ **จัดการรูปภาพสินค้า** (`/Product/AddPicturelist`)
                  อัปโหลดรูปหลายรหัสรวดเดียว กรองด้วยรหัส/ชื่อ/ช่วงราคา/หมวดหมู่/คลัง/Tag ได้ (อ่านจอจริงแล้ว)
                  ของเรายังอัปได้ทีละรหัส ⇒ บอกทางที่เร็วกว่าไว้ตรงนี้ เพราะตอนนี้ยังขาดรูป 2,499 รหัส
                  (ZORT มีรูปแต่ยังไม่ได้ย่อลงถังเรา 1,930 · ZORT เองก็ไม่มีรูป 569 — วัด 16 ก.ย. 2569) */}
              {/* 🔴 **คำสั่งนี้เคยพาไปที่ที่ทำไม่จบ** (แก้ 18 ก.ย. 2569 · ใบ S4)
                  เดิมเขียนว่า "กดรหัสสินค้า แล้วกดแก้ไข" เพื่อใส่รูป
                  แต่จอแก้ไขสินค้า **ปิดปุ่มส่งจริงอยู่** (รอท่านประธานอนุมัติจอนั้นโดยเฉพาะ)
                  ⇒ คนทำตามแล้วซ้อมได้ แต่รูปไม่เข้า ZORT ⇒ คู่มือที่ทำตามแล้วไม่จบ แย่กว่าไม่มีคู่มือ
                  ⚠️ วันที่ท่านประธานเปิดจอนั้น **ต้องกลับมาแก้ประโยคนี้ด้วย** */}
              <span className="text-gray-600">จัดการรูปภาพสินค้า: ตอนนี้ใส่รูปเข้า ZORT จากจอเรา<b>ยังไม่ได้</b>
                {' '}(จอแก้ไขสินค้าซ้อมได้ แต่ปุ่มส่งจริงยังปิด รอท่านประธานอนุมัติ)
                {' '}· ใส่รูปได้ที่จอ <b>&ldquo;จัดการรูปภาพสินค้า&rdquo; ของ ZORT</b> (เมนูสินค้า) ซึ่งใส่หลายรหัสทีเดียวได้</span>
            </p>
          {/* 🔴 ของที่ลูกค้าซื้อไม่ได้ — เดิมวางเหนือแท็บ · ย้ายลงใต้ตาราง 16 ต.ค. 2569 ตามผัง ZORT (Marketplace Dashboard → แท็บทันที)
              ⚠️ ยังอยู่ในหน้าเดียวกัน ไม่ได้ซ่อน · ถ้าต้องการให้เห็นก่อน ให้ย้ายกลับพร้อมเหตุ */}
          <BlockedStock รายงาน={รายงานเตือน('blocked')} />

          {/* 🔗 จอนี้กับจอดันสต็อกนับคนละอย่าง — ขึ้นเฉพาะตอนที่มีตัวขวางที่จอนี้ไม่มีวันแสดง
              (เลขสองแหล่งวางคู่กันเฉย ๆ = กฎข้อ 4 ของ CLAUDE.md · ที่นี่เป็นข้ามจอ) */}
          <NegVsPush รายงาน={รายงานเตือน('negpush')} />

          {/* ⚠️ ข้อความชั่วคราวเรื่องแถวซ้ำจากรอบซิงก์ — ผูกกับเงื่อนไขของท่อ ⇒ หายเองเมื่อฝั่งท่อลบแถวเก่า */}
          <DupSkuNote รายงาน={รายงานเตือน('dup')} />

          </div>

          {picked.length > 0 && (
            <BulkBar>
              <b>เลือก {picked.length.toLocaleString('th-TH')} รายการ</b>
              <span className="text-gray-500">(เฉพาะหน้านี้)</span>
              <Link href={`/core/stock/print?sku=${encodeURIComponent(pickedSkus.join(','))}`}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                {เหมือนZORT ? <span className="inline-block align-[-3px] mr-1"><ไอคอนZ k="🖨" size={15} /></span> : '🖨 '}พิมพ์ฉลากที่เลือก
              </Link>
              <button type="button" onClick={() => { void copySkus(pickedSkus) }}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                คัดลอกรหัสที่เลือก
              </button>
              <button type="button" onClick={() => setPicked([])} className="text-blue-600 hover:underline">ล้างที่เลือก</button>
              {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
              {/* 🔴 เดิมเขียนเหตุเดียวเหมารวมทั้ง 5 อย่างว่า "ท่อยังไม่เปิดให้เขียนเป็นชุด"
                  ยิงตรวจจริง 17 ก.ย. 2569 แล้วพบว่า **ติดคนละเหตุ** และสองอันติดที่ฝั่ง *อ่าน* ไม่ใช่ฝั่งเขียน
                  ⇒ เหตุผลรวม ๆ ทำให้คนรอฝั่งที่ไม่ใช่ต้นตอ (โรคประจำโปรเจกต์: ระบบถูก แต่สื่อสารผิด) */}
              <span className="text-gray-500 basis-full">
                ⚠️ เมนู “คำสั่ง” ของ ZORT ยังมีอีก 5 อย่างที่<b>เรายังทำไม่ได้</b> — แต่<b>ติดคนละเหตุ</b>:
                <br />• <b>โอนสินค้า</b> — <b>ท่อไม่มีเส้นเขียนใบโอนเลย</b>
                (ตรวจสารบัญท่อ 20 ก.ย. 2569: ในเส้นเขียน 21 ตัวไม่มีตัวไหนสร้างใบโอน · `transfers` มีแต่ฝั่งอ่าน)
                <br />• <b>ซื้อสินค้า · ขายสินค้า</b> — <b>ท่อมีเส้นเขียนใบเดี่ยวแล้ว</b>
                (`zortAddPurchaseOrder` · `zortAddSale` — และจอ <i>ซื้อ/ใหม่</i> กับ <i>ขาย/ใหม่</i> เปิดส่งจริงอยู่)
                ⇒ ที่จอนี้ยังทำไม่ได้คือ <b>การแก้เป็นชุดหลายแถวพร้อมกัน</b> ซึ่ง<b>ยังไม่ได้ยิงตรวจว่า `zortBatch` รองรับไหม</b>
                (ตรวจสารบัญ 20 ก.ย. 2569 เห็นแค่ชื่อช่อง `confirm` · `rows` — ชื่อช่องไม่ได้บอกว่ารองรับอะไร)
                <br />• <b>จัดหมวดหมู่</b> — ท่อเก็บหมวดของสินค้าไว้ครบแล้ว (จอนี้<b>กรองตามหมวดได้จริง</b>)
                แต่ยัง<b>ไม่ส่งหมวดมาพร้อมแต่ละแถว</b> ⇒ จัดหมวดแล้วดูผลบนจอนี้ไม่ได้ · ขอฝั่งท่อไว้แล้ว
                <br />• <b>เพิ่ม Tag</b> — หนักกว่าเพื่อน: <b>ท่อยังไม่มีที่เก็บแท็กเลย</b>
                (ยิงตรวจ 17 ก.ย. 2569 — แถวสินค้าที่ท่อส่งมาไม่มีช่องแท็ก)
                ⇒ ต่อให้ติดแท็กได้ ก็จะเห็นได้เฉพาะในจอ ZORT ไม่ใช่จอนี้
              </span>
            </BulkBar>
          )}

        </>
      )}
    </div>
  )
}

/* 🔴 **แถวที่รหัสไม่ใช่รหัสสินค้า** — ยิงนับทั้งทะเบียน 16 ก.ย. 2569 เจอ 1 แถวจาก 2,672:
      รหัสเป็นสตริงตัวเลือกของมาร์เก็ตเพลสต่อกัน (`400014402:-1#General;191288010:-1#White…`)
      ไม่มีชื่อสินค้า · ไม่มี available/buy/active · แต่มี **qty 100** และราคาติดมา
   ⇒ ถ้าปล่อยให้ดูเหมือนสินค้าปกติ คนจะนับของ 100 ชิ้นนี้รวมเข้าคลัง และกดเข้าไปเจอจอเปล่า
   ⇒ ติดป้ายบอกตรง ๆ ว่าแถวนี้เชื่อไม่ได้ (แจ้งฝั่งท่อแล้ว — ต้นทางอยู่ที่การซิงก์มาร์เก็ตเพลส) */
function รหัสผิดรูป(sku?: string | null): boolean {
  const s = String(sku ?? '')
  return s.includes(';') || s.includes('#') || s.length > 40
}

/** 📏 รูปย่อในตาราง — โหมดเหมือน ZORT 50×50 มุมเหลี่ยม (วัด DOM /Product/list 20 ต.ค. 2569 · รูปเป็น background ของกล่อง 50×50) · โหมดเดิม 40 มุมมน */
const รูปย่อZ = เหมือนZORT ? 'w-[50px] h-[50px] rounded-none' : 'w-10 h-10 rounded'

/** ความกว้างหัวคอลัมน์โหมดเหมือน ZORT (DOM /Product/list ที่ 1280 · 21 ต.ค. 2569) */
/* 19 ธ.ค. 04:50 ภาพคู่ที่ 1440: ตารางกระจายที่เหลือตามสัดส่วน ⇒ รหัส 100 บวมเป็น 117 (ZORT ที่ 1440 ยัง 100) · ย้าย 15 จากรหัสไปชื่อ ⇒ ผลที่ 1440 ตรง ZORT */
/* 29 ธ.ค. แถว 30 ภาพคู่ที่ 1440 (การ์ดแคบลง 15 ตาม ZORT): ใส่ความกว้างจริงที่ ZORT วาด (ขอบขวาหัว ZORT ราคาซื้อ 885 · ราคาขาย 984 · คงเหลือ 1074 · พร้อมขาย 1179 · Marketplace 1331 · ท้าย 1395) # 31 ติ๊ก 25 (ที่เคยได้หลังกระจาย) ผลรวม = ตาราง 1165 ⇒ ไม่ถูกกระจายตามสัดส่วนอีก */
/* 30 ธ.ค. c15 แถว 30 (ภาพ v0145/z30 VH1995): ZORT วาดตารางกว้างตามเนื้อหา ⇒ หัวจบ x883/935/1025/1131/1283 · ปุ่มรีเซ็ต x1364
   ⇒ ราคาขาย 99→53 (999,999 ตัด 2 บรรทัดแบบ ZORT) · Marketplace 152→157 · ช่องท้าย 64→105 (ผลรวมเท่าเดิม ชื่อสินค้าไม่ขยับ) */
/* 31 ธ.ค. แถว 30 ตัวปิด c2b (m2140/z30 VH1995 · ข้อความหัว/เลขเปิดอ่านได้): ZORT ตอนนี้ # กว้างขึ้น (เลข x245 ติ๊ก x295 รหัส x324 ชื่อ x423)
   และเลขชิดขวาจบ ราคาซื้อ 895 · ราคาขาย 987 · คงเหลือ 1074 · พร้อมขาย 1174 · Connect 1316 ⇒ # 31→59 (เลขจัดกลาง ศูนย์กลาง x260) · รหัส 98→100 · ชื่อ 424→399
   · ซื้อ 77→92 · ขาย 53→92 · คงเหลือ 90→85 · พร้อมขาย 105→101 · Marketplace 157→152 · ท้าย 105→60 (ผลรวม 1165 เท่าเดิม · วัดสองรอบบน dev 3126) */
/* 1 ม.ค. c10 แถว 30 ภาพ s0100/z30 (ตัวปิด c2d⑥ ล็อกกว้างเซลล์ ••••• ไม่ดันคอลัมน์แล้ว ⇒ ZORT กลับกว้างตามจริง): # x230–264 (# x247 ติ๊ก x270 รหัส x296 ชื่อ x396)
   หัวชิดขวาจบ ราคาซื้อ 874 · ราคาขาย 973 · คงเหลือ 1064 · พร้อมขาย 1170 · Marketplace 1322 (เราเดิม 896/988/1073/1174/1326)
   ⇒ # 59→34 · ติ๊ก 25→23 · ชื่อ 399→436 · ซื้อ 92→60 · ขาย 92→99 · คงเหลือ 85→91 · พร้อมขาย 101→106 · ท้าย 60→64 (ผลรวม 1165 เท่าเดิม) */
const กว้างหัวZ = { 'รหัส': 100, 'ชื่อสินค้า': 436, 'ราคาซื้อ': 60, 'ราคาขาย': 99, 'คงเหลือ': 91, 'พร้อมขาย': 106 } as const

export default function CoreStockPage() {
  // useSearchParams ต้องอยู่ใน Suspense ไม่งั้น build ของ Next ตก (แพตเทิร์นเดียวกับ sales/detail)
  return (
    <Suspense fallback={<div className="p-6"><LoadingState /></div>}>
      <CoreStockInner />
    </Suspense>
  )
}
