'use client'
// รายการขาย — อ่านจากคลังเงาของเราเอง (D1) ไม่แตะ ZORT เลยสักคำสั่ง
//
// **หน้าตาลอกจากจอ "รายการขาย" ของ ZORT ของจริง** (~/claude-shared/zort-ui/01-รายการขาย.jpg)
// เจ้าของร้านสั่ง "UI ก็ต้องเหมือน ZORT 100%" — คนใช้ ZORT ทุกวันต้องย้ายมาแล้วใช้เป็นทันที
// ผังที่ลอกมา: ชื่อจอ → บรรทัด "จำนวน N รายการ, มูลค่าทั้งหมด X บาท" → ปุ่มขวาบน
//              → แถวค้นหา + ตัวเลือกช่วงเวลา → แท็บสถานะมีจำนวนในวงเล็บ
//              → ตาราง: # · วันที่ · รายการ · ลูกค้า · ช่องทาง · มูลค่า · สถานะ
import { HEAD_BTN } from '@/components/zort/headBtn'
import { วันแรกที่มีข้อมูล, เลื่อนวัน } from '@/lib/sale-link'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import SortHead, { SortNotApplied, type สถานะเรียง } from '@/components/zort/SortHead'
import { SALE_STATUS, PAY_STATUS, zortWord } from '@/lib/zort-words'
import { สร้างแถบแท็บขาย, คำนำหน้าแท็บชำระเงิน, แท็บชำระเงินของZORT, อ่านเงินตามการชำระ, รายชื่อสถานะของแท็บ } from '@/lib/sales-tabs'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fmtMoney, ช่วงปฏิทินไทย, ต้นเดือนย้อนหลังแบบZORT, type ชนิดช่วงปฏิทิน } from '@/lib/format'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { SKIP } from '@/components/ui/ErrorBox'
import {TD_DATE, TH_NO, TD_NO, 
  PageHead, SearchRow, Tabs, Pill, toneOfStatus, TableWrap, TH, THR, TD, TDR,
  LinkText, summaryLine, ChannelTag, relDay, RowMenu, EmptyState, DataUnreliableBanner,
  thaiDate, thaiShort, PaymentPill, StaleBar, PageNav, RowCheck, BulkBar, THC, TDC, คลังใต้ป้าย, COD_BADGE, TH_CHECK, TD_CHECK, กว้างช่องติ๊ก } from '@/components/zort'
import ImportButton from '@/components/zort/ImportButton'
import AdvancedSearch, { AdvancedSearchLink, type AdvField } from '@/components/zort/AdvancedSearch'
import { loadFilter, saveFilter, clearFilter, describeFilter } from '@/lib/remembered-filter'
import { storeLabel, type StoreId } from '@/components/zort/StorePicker'
import StoreEcho from '@/components/zort/StoreEcho'
import ExportButton from '@/components/zort/ExportButton'
import { peekApiCache, putApiCache, ageText } from '@/lib/api-cache'
import ShipStatusCard, { type ShipGroup } from '@/components/zort/ShipStatusCard'
import DataFreshness, { type Freshness } from '@/components/zort/DataFreshness'
import DormantInShipPile from '@/components/zort/DormantInShipPile'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ไอคอนZ from '@/components/zort/ZortIcon'
import { คลาสวันซ้าย, คลาสวันขวา, ลูกศรวัน, ป้ายแสดง } from '@/components/zort/dateSelect'

interface Row {
  /** จำนวนรายการชำระ / มีลิงก์แชร์ — null = ZORT ไม่ส่งช่องมา (ห้ามวาดไอคอน) */
  payCount?: number | null; hasLink?: number | null
  /** 'RC,TIV,DO' หรือ null (เฉพาะร้าน z1) */
  docKinds?: string | null
  /** Tag ของใบจาก ZORT (ท่อส่งสตริง · '' = ไม่มีแท็ก) — ZORT วางบรรทัดแท็กใต้ป้ายเอกสาร */
  tag?: string | null
  id: string; source: string; number: string; channel: string
  status: string; amount: number; customer: string; order_date: string
  // ── สามช่องที่ ZORT มีแต่จอเรายังไม่มี (ภาพ 01-รายการขาย.jpg) ──
  // ⚠️ ค่าพวกนี้ **มีอยู่ในคลังเงาแล้ว** (ตาราง orders มีคอลัมน์ ship_channel · ship_date ·
  //    tracking_no · is_cod และตัว sync เขียนลงจริง) แต่ `listOrders` ไม่ได้ SELECT ออกมา
  //    ⇒ ข้อมูลมีแต่มองไม่เห็น · จอจึงเตรียมช่องไว้ พอฝั่งเซิร์ฟเวอร์ส่งมาก็ขึ้นเอง
  ship_channel?: string
  ship_name?: string
  /** รหัสคลังที่ตัดสต็อก (เช่น `NEW`) — แปลงเป็นชื่อด้วย list=warehouses ก่อนแสดง */
  warehouse_code?: string | null
  ship_date?: string
  tracking_no?: string
  is_cod?: number | boolean
  /** ⚠️ ชื่อจริงจากท่อคือ `pay_status` (Paid · Pending) — คนละอย่างกับ status ของใบ
   *  เคยเดาชื่อไว้ว่า payment_status ถ้าไม่ได้ยิงของจริงเทียบ คอลัมน์จะเป็นขีดตลอดกาลแบบเงียบ ๆ */
  pay_status?: string
  // ── สถานะฝั่งมาร์เก็ตเพลส (คนละเรื่องกับ status ของใบ) ──
  /** ค่าดิบจากแพลตฟอร์ม — ส่งมาคู่กับคำแปลเสมอ ไว้ให้คนไล่ปัญหาเห็นของจริง */
  integrationStatus?: string | null
  /** คำแปลไทยจากท่อ · **จอห้ามแปลเอง** ค่าดิบของ 3 เจ้าสะกดชนกันได้ */
  shipStatus?: string | null
  shipStatusGroup?: string | null
  shipStatusKnown?: boolean
  shipStatusFrom?: string
  /** true = คำแปลนี้ยังไม่ได้ยืนยันกับเอกสารทางการ (รหัสตัวเลขของ TikTok) */
  shipStatusUnverified?: boolean
  /** เหตุผลที่ช่องสถานะว่าง — none_expected = ช่องทางนี้ไม่มีใครบอกสถานะ (ปกติ)
   *  source_empty = ช่องทางนี้ควรมีค่า แต่ใบนี้ต้นทางไม่ส่งมา */
  blankReason?: 'none_expected' | 'source_empty'
}
interface ChannelRow { channel: string; orders: number; amount: number }
interface StatusRow { status: string; orders: number; amount: number }
interface ListResp {
  /** 🏬 ร้านที่ท่อใช้จริง — เส้นนี้ `null` = **รวมทุกร้าน** (ไม่ใช่ z1) ยิงยืนยัน 17 ก.ย. 2569 */
  store?: string | null
  skip?: string
  from: string; to: string
  total: number; totalAmount: number
  /** ✅ สารบัญสถานะทั้งหมดของร้านนี้ (ท่อ b413a35 · 18 ก.ย. 2569)
   *  มาจาก `SELECT DISTINCT status` ที่กรอง **แค่ร้าน** — ไม่มีวัน ไม่มีคำค้น ไม่มีช่องทาง
   *  ⇒ ใช้ทำ "รายชื่อแท็บ" · ส่วน `byStatus` ใช้ทำ "จำนวนของแท็บนั้นในผลที่กรองแล้ว"
   *  ⚠️ **`null` = อ่านไม่ได้ ไม่ใช่ "ไม่มีสถานะ"** (ท่อเลือก null ไม่ใช่ [] ด้วยเหตุผลนี้) */
  statusesAll?: string[] | null
  /** เหตุที่ท่ออ่านสารบัญสถานะไม่ได้ — ท่อส่งมาตามสัญญา (b413a35)
   *  🔴 ทั้งรีโปนี้ **ไม่มีใครอ่านช่องนี้เลยจนถึง 14 ต.ค. 2569** (ฝั่งท่อ grep เจอ 0 ที่)
   *     ⇒ ทางสำรองของแท็บเดินเงียบมาตลอด · ตอนนี้ใช้ประกาศบนจอแล้ว */
  statusesAllError?: string | null
  /** 🔑 ท่อรุ่นที่รับ `status=` หลายค่า (gucut-web 361b9f5c) ส่งคีย์นี้มาพร้อมกัน ⇒ ใช้เป็น **ลายน้ำของรุ่น**
   *  (คีย์ใหม่มา = รุ่นใหม่ขึ้นแล้ว · ไม่มา = ยังไม่ขึ้น ไม่ใช่ "ไม่รองรับวันส่ง") */
  dateTypesSupported?: string[] | null
  /** ชนิดวันที่ท่อยังทำไม่ได้ พร้อมเหตุ (เช่น `payment`: ยังไม่มีคอลัมน์วันชำระเงิน) — จอโชว์เหตุตามคำของท่อ */
  dateTypesUnavailable?: Record<string, string> | null
  /* ── 💰 แท็บ "รอชำระ" ของ ZORT = คอลัมน์ **pay_status** ไม่ใช่ **status** ───────────
     🔑 วัดเองก่อนออกแบบ (14 ต.ค. 2569 · z1 · 1 ต.ค. 2568–14 ต.ค. 2569 · 7,748 ใบ = `total` ของท่อเอง):
        status=Pending 176 ใบ · pay_status=Pending 168 ใบ · **ซ้อนกันแค่ 153**
        ⇒ ต่างกัน 2 ทิศ: **23 ใบ** status=Pending แต่ **จ่ายแล้ว** · **15 ใบ** status=Success แต่ **ยังไม่จ่าย**
        ⇒ ทำแท็บ "รอชำระ" จากคอลัมน์ status จะ **โกหกสองทาง** และทิศที่แพงคือ 15 ใบที่ยังไม่ได้เงิน
     ⇒ จึงต้องมีมิติที่สองจริง ๆ ไม่ใช่ยืม byStatus มาใช้ (ขอฝั่งท่อไว้แล้ว 14 ต.ค. 2569)
     ⚠️ **ไม่มีคีย์ = ไม่รู้ ไม่ใช่ 0** ⇒ แท็บยังกดได้ (ท่อกรอง `paystatus=` ได้อยู่แล้ว) แต่ **ไม่มีวงเล็บ** */
  byPayStatus?: { payStatus: string; orders: number; amount?: number }[] | null
  /** สารบัญสถานะชำระเงินของร้านนี้ (กรองแค่ร้าน) — เหตุผลเดียวกับ `statusesAll`
   *  ⚠️ `null` = อ่านไม่ได้ · ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ ทั้งสองกรณี **ห้ามอ่านว่า "ไม่มี"** */
  payStatusesAll?: string[] | null
  /** 🔑 ฐานที่ท่อใช้คิด **ตัวนับของแท็บ** — บอกเป็นรายชื่อตัวกรองที่ *ไม่* ถูกนับรวม
   *  เหตุที่ต้องเป็นรายชื่อ ไม่ใช่ธง true/false: วันที่มิติที่สามมาเป็นแท็บ (เช่น จัดส่งด่วน)
   *  จอจะรู้เองว่าฐานครอบถึงหรือยัง **โดยไม่ต้องรอใครมาเปลี่ยนชื่อธง**
   *  ⚠️ ไม่มีคีย์นี้ = `byStatus` ยังถูกกรองด้วย `paystatus` ⇒ กดแท็บชำระเงินแล้วตัวนับแท็บอื่นเพี้ยน
   *     (วัดจริง: ส่ง `paystatus=Pending` ⇒ byStatus เหลือ Pending 153 · Success 15
   *      ⇒ แท็บ "ยกเลิก" จะอ่านว่า **0** ทั้งที่ระบบมี **499** ใบ) */
  tabBase?: { excludes?: string[] } | null
  /** ✅ ท่อเติมให้ 19 ก.ย. 2569 (gucut-web b393950) — ค่าที่ท่อ **ใช้จริง** ในคำขอนี้
   *  🔴 เหตุ: เส้นนี้กรองด้วย `q` จริง (868 → 0) **แต่ไม่เคยบอกว่ากรอง** ⇒ จอเขียนได้แค่ "ไม่พบ"
   *  ⚠️ **ไม่มีคีย์ = ยังไม่ deploy** ⇒ จอไม่เขียนคำกำกับ (ไม่ใช่เดาว่ากรองแล้ว) */
  applied?: { q?: string | null; status?: string | null; channel?: string | null; store?: string | null
              day?: string | null; limit?: number | null
              /** ท่อรุ่น e4595823 (CTO 20 ต.ค. 2569) เรียงได้ 8 ช่อง — มีคีย์ sortDefaulted = รองรับ · เชื่อว่าเรียงจริงเฉพาะ false */
              sort?: string | null; dir?: string | null; sortDefaulted?: boolean } | null
  appliedNote?: string
  /** ตัวกรองที่จอส่งไป **แต่ท่อไม่ได้ใช้** — ท่อคิดจากคำขอจริง ⇒ ปุ่มใหม่ที่เพิ่มวันหลัง ท่อฟ้องเอง
   *  ⚠️ ไม่มีคีย์นี้ = ท่อรุ่นเก่า **ยังไม่รู้** ไม่ใช่ "ไม่มีอะไรถูกเมิน" (สามสถานะ ห้ามยุบ) */
  ignored?: Record<string, unknown> | null
  /** ท่อบอกเองว่า `rows` กับตัวเลขสรุป **คนละขอบเขตกัน** (ฝั่งท่อ 19 ก.ย. 2569)
   *  `rows` ตามตัวกรอง · `total`/`totalAmount`/`byPay` คิดจากทั้งวัน (ตัวเลขปิดยอดสิ้นวัน
   *  ต้องไม่ขยับเวลาใครกดกรองดู) ⇒ **อ่านจากตรงนี้ อย่าเขียนตายบนจอ** */
  rowsScope?: string | null
  /* ── เงินสามตัวที่ต้องแยกให้ขาด (ฝั่งท่อเพิ่มให้ 6 ก.ย. 2569) ──────────────
     🔴 `totalAmount` **รวมใบที่ยังไม่จ่าย** — วัดจริง 1 ม.ค.–6 ก.ย.:
        บวมเกินจริง 11.2% (฿640,345 เป็นใบยังไม่จ่าย เกือบทั้งหมดคือซากช่องทางที่ปิดไปแล้ว)
        ⇒ ใครอ่านหัวจอแล้วคิดว่านั่นคือ "เงินที่ได้" จะเกินจริงเกือบเจ็ดแสน
     ⚠️ ที่มาของบั๊กน่าจำ: ในคำตอบเดียวกันมี storeScope · shipStatusScope · freshnessNote
        ประกาศขอบเขตครบทุกอย่าง **แต่ตัวเลขเงินซึ่งสำคัญที่สุดกลับไม่มีอะไรกำกับ**
     ⚠️ ไม่มีคีย์พวกนี้ = ท่อรุ่นเก่า ⇒ ต้องยังอ่านรู้เรื่อง ห้ามพังและห้ามเงียบ */
  totalPaidAmount?: number
  totalUnpaidAmount?: number
  /* ── 💵 สามช่องใหม่ (ฝั่งท่อ `6a22cd5e` · 14 ต.ค. 2569) — คิดจากคอลัมน์ `pay_status`
     และ **คิดจากตัวกรองชุดเดียวกับ `rows`** (`w`) ⇒ วางคู่กับยอดรวมบนหัวจอได้โดยไม่ผิดกฎข้อ 4
     🔑 ท่อส่ง **ก้อนแยก** มาด้วย ไม่ใช่ส่งแต่ยอดรวม — เหตุผลของฝั่งท่อเอง:
        ส่งแต่ตัวเลข = ท่อเป็นคนแปลชื่อค่า ⇒ วันที่ ZORT ส่ง `Partial Payment` มา
        มันจะไม่ถูกนับในทั้งสองช่องและ **ไม่มีอะไรฟ้อง** ⇒ จอต้องเห็นชื่อค่าดิบเอง
     ⚠️ `null` = อ่านไม่ได้ · ไม่มีคีย์ = ท่อรุ่นเก่า — **ห้ามยุบเป็น 0 ทั้งสองกรณี** */
  byPayStatusFiltered?: { payStatus: string; orders: number; amount?: number }[] | null
  totalPaidAmountByPay?: number | null
  totalUnpaidAmountByPay?: number | null
  /** 🔍 ตัวกรองขั้นสูงที่ **ท่อใช้กรองจริง** (null = ไม่ได้กรองช่องนั้น · ท่อรุ่นเก่าจะไม่มีคีย์นี้เลย)
   *  🔴 จอต้องอ่านตัวนี้ก่อนจะเขียนว่า "กรองแล้ว" — ไม่ใช่เชื่อว่าส่งไปแล้วต้องถูกใช้
   *     (ฝั่งท่อออกแบบช่องนี้มาเพื่อการนี้โดยตรง · สัญญา eb79ccc) */
  advancedFilters?: Record<string, string | null>
  totalScope?: string
  /** ข้อความบอกว่าตัวเลขสถานะเชื่อไม่ได้ตอนนี้ + เหตุผล — null/ว่าง = เชื่อได้
   *  ⚠️ จอไม่ตัดสินเอง อ่านจากท่อล้วน ๆ (กลไกเดียวกับ marketplacesUnreliable) */
  statusUnreliable?: string | null
  limit: number; offset: number
  rows: Row[]; byChannel: ChannelRow[]; byStatus: StatusRow[]; channels: string[]
  /** สรุปสถานะจัดส่งเป็นกอง — ท่อแปลรหัสของ 3 แพลตฟอร์มมาให้แล้ว จอไม่ต้องรู้จักรหัสดิบ */
  shipStatusGroups?: ShipGroup[]
  /** ข้อความบอกขอบเขตของตัวเลขในกอง — จอเอาไปแสดง **และตรวจซ้ำกับ total เสมอ** */
  shipStatusScope?: string | null
  /** อายุข้อมูล — ทุกตัวเลขบนจอนี้มาจากกระจก ไม่ได้ยิง ZORT สด ⇒ ต้องบอกว่าเก่าแค่ไหน */
  freshness?: Freshness | null
}
interface Detail {
  error?: string
  order?: Row
  items?: { line: number; sku: string; name: string; qty: number; amount: number }[]
}

const thaiDay = (back = 0) =>
  new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)

// ⚠️ ชื่อสถานะในคลังเงาเป็นภาษาอังกฤษดิบจาก ZORT — **แปลบนจอเท่านั้น**
//    ค่าที่ส่งกลับ API ต้องเป็นค่าดิบเสมอ ไม่งั้นกรองไม่ตรง (เซิร์ฟเวอร์เทียบตรงตัว ไม่ใช่ LIKE)
//    ชื่อที่ไม่รู้จักให้แสดงค่าดิบไปเลย ดีกว่าเดาคำแปลผิด
/* คำสถานะมาจาก `lib/zort-words.ts` ที่เดียว — เดิมไฟล์นี้มีแผนที่คำของตัวเอง
   ⇒ ค่าเดียวกันแปลไม่เหมือนกันข้ามจอ และค่าที่ไม่อยู่ในแผนที่หลุดเป็นอังกฤษออกจอ
   (ใบ t_mu23dljn · ทุกคำในไฟล์นั้นอ่านมาจากจอ ZORT จริง ไม่มีคำไหนแปลเอง) */
const statusTh = (s?: string) => {
  const w = zortWord(SALE_STATUS, s)
  return w.text || 'ไม่ระบุสถานะ'
}

/* ── ใบที่ปิดแล้วแต่ยังไม่มีเลขพัสดุ ──────────────────────────────────
   **ป้ายนี้ไม่แก้ตัวเลขไหนทั้งนั้น หน้าที่เดียวคือทำให้เห็น**

   🔴 **ประวัติของเกณฑ์นี้ เก็บไว้เพราะเปลี่ยนมาแล้ว 3 รอบในคืนเดียว (4 ก.ย. 2569)**
   รอบ 1 "ใบสำเร็จ + แพลตฟอร์มว่ารอจัดส่ง/กำลังจัดส่ง" → ติด 124/600 = 21% ของทุกหน้า
        81 ใบเป็นของอยู่บนรถตามปกติ (56 ใบถึงมือลูกค้าแล้วด้วยซ้ำ) = เสียงหอน
   รอบ 2 ตัดเหลือ "แพลตฟอร์มว่ายังไม่ออกจากร้าน" → 43 ใบ 7% · 42 ใบเป็น Lazada `confirmed`
   รอบ 3 **ฝั่งท่อยิง ZORT ดูใบพวกนั้นทีละใบ แล้วพบว่าทุกใบมีเลขพัสดุ + วันส่งครบ**
        ⇒ ของออกจากร้านไปนานแล้ว Lazada แค่ไม่ขยับ `confirmed` ให้ตลอดกาล
        ⇒ ป้ายรอบ 2 **โกหก 42 ใบจาก 43** ทั้งที่ดูสมเหตุสมผลมาก

   บทเรียน: `integration_status` ตอบคำถาม "แพลตฟอร์มว่าออเดอร์อยู่ขั้นไหน"
   ไม่ได้ตอบ "ของออกจากร้านหรือยัง" — คำตอบจริงอยู่ที่ `tracking_no` กับ `ship_date`
   (`marketplaceshippingstatus` ของ ZORT ก็ไม่ใช่คำตอบ — ยิงแล้ว null ทุกใบทุกช่องทาง)

   ⚠️ ต้องกรองเฉพาะใบที่ "มีการจัดส่ง" ด้วย ไม่งั้นขายหน้าร้านติดป้ายทั้งหมด
      วัดแล้ว: เกณฑ์เปล่า ๆ ติด 273/800 ใบ **เป็น POS ทั้ง 273 ใบ** (ขายหน้าร้านไม่มีพัสดุ)
      ⇒ ใช้ "แพลตฟอร์มรายงานสถานะใบนี้ไหม" เป็นตัวกรอง — ตัดสินจากข้อมูล ไม่ใช่จากชื่อช่องทาง
      (กติกาเดียวกับ no-substring-classification — ห้ามเช็คว่าชื่อช่องทางมีคำว่า POS)

   ⚠️ เทียบ `status` แบบตรงตัว — คลังมีสถานะแค่ 3 แบบ (Success · Voided · Pending)
      สถานะใหม่ที่ยังไม่รู้จักจะไม่ถูกติดป้าย เงียบไว้ดีกว่าเตือนผิด

   📌 **ตอนเขียนเกณฑ์นี้ ไม่มีใบไหนเข้าเงื่อนไขเลย** (สุ่ม 2,000 ใบทั้งปี = 0)
      ไม่ใช่ป้ายเสีย — แปลว่าร้านไม่เคยปิดใบก่อนได้เลขพัสดุ
      ใบที่ยังไม่มีเลขพัสดุจริง ๆ มีอยู่ 12 ใบ แต่ทุกใบสถานะยัง Pending (ยังไม่ปิด)
      ⇒ ป้ายจะโผล่วันที่มีคนปิดใบก่อนแปะพัสดุ ซึ่งคือสิ่งที่อยากจับพอดี */
const shipped = (r: Row) =>
  !!String(r.tracking_no ?? '').trim() || !!String(r.ship_date ?? '').trim()
/** ใบนี้ผ่านการจัดส่งไหม — ดูจาก "แพลตฟอร์มรายงานสถานะให้ไหม" ไม่ได้ดูชื่อช่องทาง */
const viaPlatform = (r: Row) =>
  !!r.shipStatusGroup
  && !r.shipStatusGroup.startsWith('blank')
  && r.shipStatusGroup !== 'unknown'
const isMismatch = (r: Row) => r.status === 'Success' && viaPlatform(r) && !shipped(r)

/** อายุใบเป็นวัน — ใส่ในคำอธิบายป้าย เพราะ "ยังไม่ออก 3 วัน" กับ "ยังไม่ออก 20 วัน" คนละเรื่อง */
function ageDays(day?: string): number | null {
  if (!day) return null
  const t = Date.parse(`${day}T00:00:00+07:00`)
  if (!Number.isFinite(t)) return null
  return Math.floor((Date.now() - t) / 864e5)
}

const PAGE = 50
/** 💾 กุญแจของที่จำไว้ในเครื่องผู้ใช้ · ขึ้นต้นด้วยชื่อจอเสมอ กันชนกับจออื่น */
/** ป้ายไทยของตัวกรองขั้นสูง (ใช้ตอนเขียนว่าท่อกรองอะไรให้จริง) */
const ADV_TH: Record<string, string> = {
  payStatus: 'สถานะชำระเงิน', cod: 'เก็บเงินปลายทาง', product: 'สินค้า', shipChannel: 'ช่องทางจัดส่ง',
  shipFrom: 'ส่งตั้งแต่', shipTo: 'ส่งถึง', amountMin: 'มูลค่าตั้งแต่', amountMax: 'มูลค่าถึง',
  number: 'หมายเลขรายการ', customer: 'ชื่อลูกค้า', tag: 'Tag', createUser: 'ผู้สร้าง', warehouse: 'คลัง',
  serial: 'Serial no', agent: 'ชื่อตัวแทน',
}
/** ชื่อพารามิเตอร์ที่จอส่ง → ชื่อคีย์ที่ท่อสะท้อนกลับ (คนละสะกด ⇒ ต้องมีตารางแปลง ไม่ใช่เดา) */
const ADV_KEY: Record<string, string> = {
  paystatus: 'payStatus', cod: 'cod', product: 'product', shipchannel: 'shipChannel',
  shipfrom: 'shipFrom', shipto: 'shipTo', amountmin: 'amountMin', amountmax: 'amountMax', number: 'number',
  tag: 'tag', createuser: 'createUser', warehouse: 'warehouse', customer: 'customer',
  /* 🔑 สองตัวนี้ **ท่อยังไม่ประกาศว่ารู้จัก** (ยิง /api/core 14 ต.ค. 2569: advancedFilters มี 13 ช่อง ไม่มีสองตัวนี้)
     ⇒ ใส่ไว้ที่นี่เพื่อให้แถบเตือน "ส่งไปแล้วท่อไม่ได้ใช้กรอง" ข้างล่าง **ทำงานทันทีที่มีคนพิมพ์**
     ⇒ ⇒ และวันที่ฝั่งท่อ deploy ช่องนี้ ป้ายเตือนจะ **หายไปเอง** ไม่มีคอมเมนต์ค้างให้ใครกลับมาลบ */
  serial: 'serial', agent: 'agent',
}

/** 🔴 **เหตุที่ช่องนั้นยังกรองไม่ได้ — แยกรายช่อง เพราะเหตุคนละชนิดกัน**
 *  (ฝั่งท่อกำชับ 14 ต.ค. 2569: ป้ายเดียวสำหรับสองเหตุ ⇒ คนจะรอของที่ไม่มีวันมา)
 *    🟡 `serial` = **ยังไม่** — มีทางทำได้ แต่ยังไม่รู้ว่า ZORT ส่งช่องนี้มาในใบหรือเปล่า
 *       (เราหยิบ 21 ช่องจากใบ ZORT ส่งมาราว 115 ⇒ อาจอยู่ในช่องที่เราทิ้ง · ฝั่งท่อจะไปวัด)
 *    🔴 `agent`  = **ไม่ได้** — ZORT ไม่เปิดเส้น API ตัวแทนเลย (ยิงตรวจ 6 ก.ย. 2569: 404 ทุกชื่อ)
 *  🔑 "ข้อมูลว่าง" กับ "ไม่มีเส้นให้ดึง" คนละเรื่อง — ป้ายเดียวกันทำให้คนรอผิดเรื่อง */
const เหตุที่ท่อยังไม่กรอง: Record<string, string> = {
  serial: '🟡 ยังไม่ได้ทำ — ฝั่งท่อกำลังตรวจว่า ZORT ส่งช่อง serial มาในใบหรือไม่ (ถ้ามี ต้องเพิ่มคอลัมน์ + กวาดย้อนหลังก่อน)',
  agent: '🔴 ทำไม่ได้ ไม่ใช่ยังไม่ได้ทำ — ZORT ไม่เปิด API ตัวแทน (ยิงตรวจ 6 ก.ย. 2569 ได้ 404 ทุกชื่อ)',
}
/** เหตุของช่อง ZORT ที่ท่อยังไม่รับ — ใช้ทั้งตอนปิดช่อง และใน notAvailable (ข้อความเดียว ที่เดียว) */
const ท่อไม่รับช่องนี้ = 'ท่อ list=orders ยังไม่รับช่องนี้ (ไม่อยู่ใน advancedFilters 13 ช่องที่ท่อประกาศ · ยิงดู 19 ต.ค. 2569) · ยังไม่ได้ตรวจว่ากระจกเก็บค่านี้ไว้หรือไม่ — จะรู้เมื่อฝั่งท่อตอบใบขอ 19 ต.ค. 2569 ว่าตาราง orders มีคอลัมน์นี้ไหม'
const เหตุประเภทค่าขนส่ง = 'ZORT มี select `logisticsiscash` แยกว่าใบนั้นจ่ายค่าส่งตรงหรือหักจากพอยท์ — ท่อของเราไม่ส่งช่องนี้มาเลย (ไม่อยู่ใน applied ของเส้น list=orders) ⇒ ทำช่องไปก็กรองไม่ได้'
const วันชนิดอื่นยังไม่มี = 'ท่อเลือกชนิดวันได้แค่ วันที่ของใบ กับ วันส่งสินค้า (dateTypes order/ship) — ชนิดอื่นของ ZORT ยังไม่มี'

const MEMO_KEY = 'gucut:core-sales:filter'
const DEFAULT_DAYS = 90

/* 🗓 `เดือนแบบZORT` = ช่วงนี้นับแบบ ZORT (วันที่ 1 ของเดือนที่ถอยไป N เดือน) ไม่ใช่ N วันนับถอย
   📏 ยืนยันแล้วเฉพาะ 3 เดือน (15 ต.ค. 2569: ZORT 1,995 ใบ 2,796,264.4 · กระจก z1 ช่วงเดียวกัน 1,994 ใบ 2,778,264.4
      ⇒ ต่าง 1 ใบ 18,000 = ใบบนสุดของ ZORT ที่เพิ่งเปิด "วันนี้" หลังกระจกซิงก์ 17:13)
   📏 1 เดือน วัด 15 ต.ค. 2569 (คลิกดูเมนูช่วงวันบน /Sell/list): `1/9/2569-15/10/2569` · ZORT 934 ใบ 1,446,422.6
      · กระจก z1 ช่วงเดียวกัน 933 ใบ 1,445,722.6 ⇒ ต่าง 1 ใบ 700 = ใบที่เปิดหลังซิงก์ (ยอด 3 เดือนของ ZORT ขยับ +1 ใบ +700 พร้อมกัน)
   ⚠️ 7 วัน กับ 1 ปี ZORT ไม่มี — เป็นของที่เรามีเกิน เก็บไว้ (ร้านใช้) */
const RANGES: { days: number; label: string; เดือนแบบZORT?: number }[] = [
  { days: 7, label: 'ย้อนหลัง 7 วัน' },
  { days: 30, label: 'ย้อนหลัง 1 เดือน', เดือนแบบZORT: 1 },
  { days: 90, label: 'ย้อนหลัง 3 เดือน', เดือนแบบZORT: 3 },
  { days: 365, label: 'ย้อนหลัง 1 ปี' },
]
/** วันเริ่มของค่าสำเร็จรูป — ช่วงที่วัดแล้วว่า ZORT นับตามเดือน ใช้แบบ ZORT · ที่เหลือนับถอย N วัน */
const วันเริ่มของช่วง = (d: number): string => {
  const เดือน = RANGES.find((r) => r.days === d)?.เดือนแบบZORT
  return (เดือน ? ต้นเดือนย้อนหลังแบบZORT(เดือน) : null) ?? thaiDay(d - 1)
}

/* 🗓 ช่วงที่ผูกกับ **ปฏิทิน** — ลอกจากเมนูช่วงวันของ ZORT (กดอ่านของจริง 14 ต.ค. 2569:
   `วันนี้ · สัปดาห์นี้ · เดือนนี้ · ย้อนหลัง 1 เดือน · ย้อนหลัง 3 เดือน · กำหนดเอง`)
   🔑 คนละชนิดกับ RANGES ข้างบน: ย้อนหลัง N วัน เลื่อนตามเวลา · ปฏิทินยึดกับวันที่
      ⇒ ถาม "เดือนนี้ขายได้เท่าไหร่" ด้วย "ย้อนหลัง 30 วัน" จะได้คนละคำตอบเสมอ และไม่มีอะไรฟ้อง
   ⚠️ คิดเป็น **วันไทย** ที่ `lib/format.ts` ที่เดียว (เครื่องเป็น UTC) */
const ช่วงปฏิทินทั้งหมด: { ค่า: ชนิดช่วงปฏิทิน; label: string }[] = [
  { ค่า: 'วันนี้', label: 'วันนี้' },
  { ค่า: 'สัปดาห์นี้', label: 'สัปดาห์นี้' },
  { ค่า: 'เดือนนี้', label: 'เดือนนี้' },
]


/** วันส่งสินค้าแบบ ZORT — เหมือน relDay แต่มี "พรุ่งนี้" ด้วย (ใบมาร์เก็ตเพลสนัดส่งล่วงหน้า) · คิดเป็นวันไทย */
function วันส่งแบบZORT(day: string): string {
  const พรุ่งนี้ = new Date(Date.now() + 7 * 3600e3 + 864e5).toISOString().slice(0, 10)
  return day === พรุ่งนี้ ? 'พรุ่งนี้' : relDay(day)
}

/** สีวันส่งแบบ ZORT — ยังไม่ถึง/ถึงวันนี้ (ยังต้องส่ง) แดง · เลยมาแล้วเขียว · คิดเป็นวันไทย */
function สีวันส่งZORT(day: string): string {
  const วันนี้ = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
  return day >= วันนี้ ? 'text-[#d33535]' : 'text-[#1f9070]'
}

/** 31 ธ.ค. c13: รถเส้น (รูปเดียวกับ ZortIcon 🚚) เป็นไอคอน CSS mask ใช้ในช่องสถานะโหมด ZORT */
const รถCSS: CSSProperties = (() => { const u = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/></svg>')}")`; return { WebkitMaskImage: u, maskImage: u, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' } })()

export default function CoreSalesPage() {
  const router = useRouter()
  const [days, setDays] = useState(DEFAULT_DAYS)
  /* 📅 **ชนิดวันที่ของช่วง** — ZORT มี dropdown `วันที่ · วันที่ชำระเงิน · วันส่งสินค้า` (dateSelect บน /Sell/list)
     ท่อรับ `datetype=order|ship` (gucut-web 0fb974c3) · `payment` ตอบ 400 พร้อมเหตุ ⇒ โชว์เป็นตัวเลือกปิดพร้อมเหตุ
     ⚠️ (จด 16 ต.ค. 2569) ส่ง `ship` เฉพาะเมื่อท่อประกาศ `dateTypesSupported` ว่ารับ ไม่งั้นท่อเก่าเมิน ⇒ จอบอกวันส่งแต่กรองวันใบ */
  const [ชนิดวัน, setชนิดวัน] = useState<'order' | 'ship'>('order')
  /** ช่วงปฏิทินที่เลือกอยู่ (`''` = ใช้แบบย้อนหลัง N วันตามปกติ) — สองโหมดนี้ **ห้ามติดพร้อมกัน** */
  const [ช่วงปฏิทิน, setช่วงปฏิทิน] = useState<ชนิดช่วงปฏิทิน | ''>('')
  /* 🔴 **ตัวกรองร้าน — ต้องมีคู่กับตัวกรองช่องทางเสมอ** (เพิ่ม 4 ก.ย. 2569)
     ชื่อช่องทางซ้ำกันข้ามร้านจริง: TIKTOK มีทั้งใน z1 (753 ใบ ยังขายอยู่)
     และ z2 (58 ใบ เลิกขาย 22 ก.พ. 69) ⇒ กรองแค่ช่องทางแล้วอ่านวันล่าสุด
     จะได้ "วันนี้" แล้วสรุปว่าร้านที่เลิกไปแล้วยังขายอยู่
     **ตัวกรองที่ไม่ครอบคลุมมิติที่ข้อมูลมีจริง จะให้คำตอบที่ดูสมเหตุสมผลเสมอ
     และไม่มีอะไรฟ้องว่าคำตอบมาจากของสองกองปนกัน** (ฝั่งท่อเกือบสรุปผิดมาแล้ว) */
  /* 🏬 ท่านประธานตัดสิน 30 พ.ย. 18:30: โหมด ZORT เปิดมาที่ร้าน z1 (บัญชีที่ท่านใช้หลัก) เหมือนหน้าซื้อ/โอน ⇒ ยอดหัวจอเทียบ ZORT ได้
     · z2 และ 'ทุกร้าน' ยังเลือกได้ในตัวเลือกร้าน (ห้ามเอาออก) · ⚠️ เส้นนี้ค่าว่าง = รวมทุกร้าน จึงต้องใส่ 'z1' ตรง ๆ */
  const [store, setStore] = useState(เหมือนZORT ? 'z1' : '')
  const [channel, setChannel] = useState('')
  // ⚠️ แท็บของ ZORT เป็น "สถานะ" ไม่ใช่ช่องทาง — คนที่ชิน ZORT จะมองหาแท็บ "รอโอน"
  //    ช่องทางของ ZORT อยู่เป็นคอลัมน์ + ตัวกรอง เราจึงย้ายมาเป็น dropdown ให้ตรงกัน
  const [status, setStatus] = useState('')
  /* 🔴 **รับ `?q=` จาก URL** (แก้ 16 ก.ย. 2569 · เจอตอนไล่ตามลิงก์ข้ามจอ)
     จอรายละเอียดลูกค้าลิงก์เลขที่ใบเข้ามาที่ `/core/sales?q=<เลขที่ใบ>` เพื่อให้กดดูใบนั้นได้
     แต่จอนี้ไม่เคยอ่านค่าจาก URL ⇒ กดแล้วได้รายการทั้งช่วงวัน ต้องพิมพ์เลขค้นเองอีกรอบ
     ⚠️ อ่านจาก `window.location.search` ตรง ๆ ไม่ใช้ useSearchParams
        เพราะจอนี้ไม่ได้ห่อ <Suspense> ไว้ — ใช้ hook นั้นแล้ว build ของ Next จะตก
        (จอสินค้าห่อไว้จึงใช้ hook ได้ · ที่นี่เลือกวิธีที่ไม่ต้องรื้อโครงจอ) */
  const [q, setQ] = useState(() => {
    if (typeof window === 'undefined') return ''
    return new URLSearchParams(window.location.search).get('q') ?? ''
  })
  /* 🔍 **ค้นหาขั้นสูง** — ZORT มี advanceSearch() ทุกจอรายการ ของเรามีแต่ลิงก์ที่ไม่ทำอะไร
     ⇒ ทำของจริงเท่าที่ **ท่อรองรับจริง**: ช่วงวันที่กำหนดเอง (เส้น list=orders รับ from/to)
     ⚠️ ตัวเลือก "แสดง N วัน" เดิมทำได้แค่ค่าสำเร็จรูป ⇒ ย้อนดูเดือนใดเดือนหนึ่งไม่ได้เลย
     ⚠️ **ห้ามใส่ช่องกรองที่ท่อไม่รองรับ** ลงในแผงนี้ — ช่องที่กรอกแล้วไม่มีผล
        แย่กว่าไม่มีช่อง เพราะคนกรอกแล้วเชื่อว่ากรองแล้ว */
  const [advOpen, setAdvOpen] = useState(false)
  /** โหมดแผงแบบ ZORT — จำต่อคนในเบราว์เซอร์นี้ (ZORT จำที่บัญชี · ของเราไม่มีที่เก็บค่าตั้งรายคน) · อ่าน/เขียนห่อ try เสมอ */
  const [โหมดแผง, setโหมดแผงดิบ] = useState<'กรอง' | 'ขั้นสูง'>('กรอง')
  useEffect(() => {
    try { if (localStorage.getItem('gucut:core-sales:panel-mode') === 'ขั้นสูง') setโหมดแผงดิบ('ขั้นสูง') } catch { /* เบราว์เซอร์ปิดที่เก็บ ⇒ ใช้ค่าตั้งต้น */ }
  }, [])
  const setโหมดแผง = (m: 'กรอง' | 'ขั้นสูง') => {
    setโหมดแผงดิบ(m)
    try { localStorage.setItem('gucut:core-sales:panel-mode', m) } catch { /* จำไม่ได้ก็ใช้ได้ในรอบนี้ */ }
  }
  /* ZORT /Sell/list (อ่านจอ 29 พ.ย. 2569) ไม่มีปุ่มสลับ โหมด แล้ว — ลิงก์ ค้นหาขั้นสูง ข้างช่องค้น กับปุ่ม ตัวกรอง ท้ายแถว
     เปิดคนละแผง · กดอันที่เปิดอยู่ซ้ำ = ปิด */
  const เปิดแผง = (m: 'กรอง' | 'ขั้นสูง') => {
    if (advOpen && โหมดแผง === m) { setAdvOpen(false); return }
    setโหมดแผง(m); setAdvOpen(true)
  }
  /* 🔴 **รับ `?from=` `?to=` จาก URL ด้วย** (แก้ 17 ก.ย. 2569 · ใบ t_mu2u9mym)
     ลิงก์ `?q=<เลขที่ใบ>` อย่างเดียวค้นได้แค่ในช่วง 90 วันของจอ
     วัดจริง: สุ่มใบที่มีสลิป 12 ใบ ⇒ ค้นในช่วง 90 วันเจอ **1 ใบ** · เปิดช่วงกว้างเจอ **12 ใบ**
     ⇒ คนกดลิงก์จากจอลูกค้า/จอไฟล์แล้วเห็น "ไม่พบ" ทั้งที่ใบมีอยู่จริง = ลิงก์ที่หลอกว่าไม่มีของ
     ⇒ จอที่ลิงก์เข้ามาต้องส่งช่วงวันของใบนั้นมาด้วย */
  const [advFrom, setAdvFrom] = useState(() =>
    typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('from') ?? '')
  const [advTo, setAdvTo] = useState(() =>
    typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('to') ?? '')
  /* 🔍 **ตัวกรองขั้นสูงชุดใหม่** (ท่อ gucut-web eb79ccc · 15 ก.ย. 2569)
     ยิงยืนยันเองแล้วทุกตัวก่อนต่อจอ (z1 1–14 ก.ย. ฐาน 319 ใบ):
       cod=1 ⇒ 240 · cod=0 ⇒ 79 (รวม 319 พอดี) · paystatus=Paid ⇒ 300 · Pending ⇒ 2
       product=00313 ⇒ 44 · ช่วงวันส่ง 5–8 ก.ย. ⇒ 75 · amountmin=1000 ⇒ 59 · number=SO ⇒ 22
       shipchannel=Flash ⇒ 315 · ค่าพัง (cod=2 · amountmin=abc · min>max · วันส่งกลับด้าน) ⇒ 400 ทุกตัว
     ✅ **ช่อง "ชื่อลูกค้า" ต่อแล้ว 17 ก.ย. 2569** — เดิม `?customer=` ชนกับเส้น "ลูกค้ารายคน" ของท่อ
        (router จับ `customer` ก่อนถึง `list=orders` ⇒ ได้ก้อนคนละรูป ไม่มี `total`) · ท่อแก้แล้ว 701aa59
        ⚠️ ด่านรูปคำตอบใน load() ยังอยู่ — ถ้าชนแบบนี้อีกจะขึ้น error ไม่ใช่ตารางว่าง */
  const [fPay, setFPay] = useState('')
  const [fCod, setFCod] = useState('')
  const [fProduct, setFProduct] = useState('')
  const [fShipCh, setFShipCh] = useState('')
  const [fShipFrom, setFShipFrom] = useState('')
  const [fShipTo, setFShipTo] = useState('')
  const [fMin, setFMin] = useState('')
  const [fMax, setFMax] = useState('')
  const [fNumber, setFNumber] = useState('')
  /* 🏷 Tag · ผู้สร้าง · คลัง — ท่อเปิดแล้ว (gucut-web orders-tag-creator-warehouse) · ยิงยืนยันของจริง 17 ก.ย. 2569
     z1+z2 1 ส.ค.–16 ก.ย. ฐาน 1,337 ใบ: warehouse=NEW ⇒ 900 · KLD ⇒ 98 · W0001 ⇒ 0 (รหัสคลังเป็นตัวย่อ ไม่ใช่ W000x)
     tag / createuser ⇒ ค้นแบบ "มีคำนี้อยู่" · warehouse ⇒ **ต้องตรงตัว** ⇒ ทำเป็นตัวเลือก ไม่ใช่ช่องพิมพ์
     ⚠️ ใบก่อน 1 ก.ย. 2569 ส่วนหนึ่งยังไม่รู้คลัง (ท่อยังไม่กวาดย้อนหลัง) ⇒ เลือกคลังแล้วใบพวกนั้นไม่ขึ้น */
  const [fTag, setFTag] = useState('')
  const [fCreator, setFCreator] = useState('')
  const [fWh, setFWh] = useState('')
  /* 🔵 **สองช่องที่ ZORT มี และเราเคยเลือก "ไม่ทำ" — คำตัดสินฝั่งท่อ 14 ต.ค. 2569 ให้ทำ**
     เหตุผลที่เคยไม่ทำ (วัดจริง: serial ว่าง 940/940 บรรทัด · ตัวแทน 0 ใบ) **ยังจริงอยู่**
     แต่มันตอบได้แค่ว่า "ช่องนี้จะว่าง" ไม่ได้ตอบว่า "ควรมีช่องนี้ไหม" — คนละคำถาม
     ⇒ คนที่ย้ายมาจาก ZORT แล้วหาช่องที่เคยใช้ไม่เจอ จะกลับไปใช้ ZORT
     📌 ค้นแล้วไม่เจอของ = **ไม่ใช่บั๊ก** (บันทึกไว้ที่ `เทียบ-zort.md` ด้วย) */
  const [fSerial, setFSerial] = useState('')
  const [fAgent, setFAgent] = useState('')
  /* 👤 ชื่อลูกค้า — ท่อแก้เส้นชนแล้ว (gucut-web 701aa59 · ขึ้น 17 ก.ย. 2569 23:0x)
     ยิงยืนยันของจริง: customer=a ⇒ 46 จาก 1,337 ใบ + สะท้อน advancedFilters.customer · ค้นแบบ "มีคำนี้อยู่" */
  const [fCustomer, setFCustomer] = useState(() =>
    typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('customer') ?? '')
  /* 💾 **จำตัวกรองไว้** — ลอกติ๊ก `remember_filter` ของ ZORT (แผง "ตัวกรอง" ใน /Sell/list)
     🔴 ของที่จำไว้ถูกใส่กลับให้เอง ⇒ **ต้องประกาศทุกครั้งที่ใช้** ไม่งั้นคนเห็นรายการน้อยกว่าจริง
        แล้วสรุปยอดผิดทั้งวันโดยไม่มีอะไรบอกว่ากำลังกรองอยู่
     🔑 **ไม่จำคำค้นหา** — คำที่ค้างจากเมื่อวานคือของที่หลอกที่สุด (ตรรกะ+เทสอยู่ที่ lib/remembered-filter.ts) */
  const [remember, setRemember] = useState(false)
  /** รายการที่ถูกใส่กลับให้รอบนี้ · ว่าง = ไม่ได้ใช้ของที่จำไว้ */
  const [restored, setRestored] = useState<string[]>([])
  const [offset, setOffset] = useState(0)
  /* ☑️ เลือกหลายใบแล้วสั่งงาน — ZORT ทำแบบนี้ (ติ๊กแล้วมี "คำสั่ง" กับ "พิมพ์เอกสาร" โผล่)
     วัดจอ ZORT จริง 16 ก.ย. 2569 `/Sell/list`:
       คำสั่ง (8): ปักหมุดบนสุด · ถอนหมุด · เพิ่ม Tag · แก้ไขข้อมูลขนส่ง · โอนสินค้าทั้งหมด ·
                   ชำระเต็มจำนวน · รวมรายการ · ซ่อน   (+ ปุ่ม "พร้อมส่ง (Marketplace)")
       พิมพ์เอกสาร (8): ใบวางบิล · ใบจ่าหน้าจดหมาย/กล่อง · ใบจัดเตรียมสินค้า · ฉลากจัดส่ง ·
                   ใบแจ้งยอดชำระ · ใบส่งสินค้า (PDF) · ใบส่งสินค้า+ใบสั่งซื้อ · ใบยืนยันการจัดส่ง
     ⚠️ เราทำได้จริงตอนนี้แค่ **ใบจัดเตรียมสินค้า** (อ่านอย่างเดียว) กับ **คัดลอกเลขที่ใบ**
        คำสั่งที่เหลือทุกอันต้องเขียนกลับไปที่ ZORT ⇒ ไม่ทำปุ่มหลอก เขียนบอกบนแถบแทน
     🔴 ล้างที่เลือกทุกครั้งที่โหลดใหม่ — ไม่งั้นใบที่มองไม่เห็นบนจอค้างอยู่ในคำสั่ง */
  const [picked, setPicked] = useState<string[]>([])
  const [copyMsg, setCopyMsg] = useState('')
  /* 🏬 ชื่อคลังใต้สถานะ — ZORT เขียนชื่อคลัง (เช่น `โกดัง`) ใต้ป้ายสถานะทุกแถว (อ่านแถวจริง 15 ต.ค. 2569)
     แถวจากท่อมี `warehouse_code` อยู่แล้ว (580/580 ใบ ส.ค. = NEW) แต่จอไม่เคยใช้
     ⇒ แปลงด้วย list=warehouses ครั้งเดียวตอนเปิดจอ · อ่านไม่ได้ ⇒ โชว์รหัสพร้อมบอก ไม่ปล่อยให้อ่านรหัสเป็นชื่อ */
  const [ชื่อคลัง, setชื่อคลัง] = useState<{ names: Record<string, string>; อ่านไม่ได้: boolean } | null>(null)
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลัง(ชื่อคลังจากคำตอบ(j)))
  }, [])
  const copyNumbers = async (list: string[]) => {
    const nums = list.map((id) => rows.find((r) => r.id === id)?.number ?? id)
    try {
      await navigator.clipboard.writeText(nums.join(','))
      setCopyMsg(`คัดลอกแล้ว ${nums.length.toLocaleString('th-TH')} เลขที่ใบ`)
    } catch {
      setCopyMsg('คัดลอกไม่สำเร็จ — เบราว์เซอร์ไม่อนุญาตให้เขียนคลิปบอร์ด')
    }
    setTimeout(() => setCopyMsg(''), 6000)
  }
  /* 30 ธ.ค.: โหมดเหมือน ZORT ยุบ "ข้อมูลเพิ่มเติม (ZORT ไม่มีส่วนนี้)" ใต้ตารางเป็นบรรทัดเดียว + ⓘ (แนวเดียวกับแถว 43/32) — กดเปิดเห็นครบเหมือนเดิม */
  const [เปิดเพิ่มเติม, setเปิดเพิ่มเติม] = useState(false)
  const [perPage, setPerPage] = useState(เหมือนZORT ? 20 : PAGE)  // ZORT /Sell/list PageSize ตั้งต้น 20 (อ่าน DOM 1 ธ.ค.)

  const [data, setData] = useState<ListResp | null>(null)
  /* ↕️ หัวคอลัมน์กดเรียงแบบ ZORT (8 หัว) — ref เพราะ load ถูกเรียกจากเลขหน้า/แท็บ/ตัวกรอง (setState ไม่ทันในรอบเดียว) */
  const [เรียง, setเรียง] = useState<สถานะเรียง>(null)
  const เรียงRef = useRef<สถานะเรียง>(null)
  /** รายชื่อช่องทางจากท่อรอบล่าสุด — ใช้แปลงคำค้นเป็นตัวกรองช่องทาง (อ่านใน load โดยไม่ต้องเพิ่ม deps) */
  const ช่องทางRef = useRef<string[]>([])
  const [loading, setLoading] = useState(true)
  /** อายุของข้อมูลที่กำลังโชว์ — ไม่ null = โชว์ของเก่าอยู่ และยังดึงของใหม่ไม่เสร็จ */
  const [staleAge, setStaleAge] = useState<number | null>(null)
  /** ⚠️ ยิงของใหม่พลาด **แต่ยังโชว์ของเก่าอยู่** — ต้องเปลี่ยนข้อความบนแถบ ไม่ใช่เอาแถบออก
   *  เอาแถบออก = จอโชว์ตัวเลขอายุ 60 วิ โดยไม่มีอะไรบอกว่ามันเก่า */
  const [staleFailed, setStaleFailed] = useState(false)
  const [error, setError] = useState('')

  /** คู่ค่าของตัวกรองขั้นสูงที่ "กรอกแล้วจริง ๆ" — ที่เดียว ใช้ทั้งตอนโหลดและตอนส่งออก
   *  🔴 **ถ้าลืมส่งชุดนี้ไปกับปุ่มส่งออก ไฟล์จะไม่ตรงกับตารางบนจอ** (ฝั่งท่อกำชับ) */
  const advParams = useCallback((): [string, string][] => {
    const out: [string, string][] = []
    if (fPay) out.push(['paystatus', fPay])
    if (fCod) out.push(['cod', fCod])
    if (fProduct.trim()) out.push(['product', fProduct.trim()])
    if (fShipCh.trim()) out.push(['shipchannel', fShipCh.trim()])
    if (fShipFrom) out.push(['shipfrom', fShipFrom])
    if (fShipTo) out.push(['shipto', fShipTo])
    if (fMin.trim()) out.push(['amountmin', fMin.trim()])
    if (fMax.trim()) out.push(['amountmax', fMax.trim()])
    if (fNumber.trim()) out.push(['number', fNumber.trim()])
    if (fTag.trim()) out.push(['tag', fTag.trim()])
    if (fCreator.trim()) out.push(['createuser', fCreator.trim()])
    if (fWh) out.push(['warehouse', fWh])
    if (fCustomer.trim()) out.push(['customer', fCustomer.trim()])
    if (fSerial.trim()) out.push(['serial', fSerial.trim()])
    if (fAgent.trim()) out.push(['agent', fAgent.trim()])
    return out
  }, [fPay, fCod, fProduct, fShipCh, fShipFrom, fShipTo, fMin, fMax, fNumber, fTag, fCreator, fWh, fCustomer, fSerial, fAgent])
  /** ช่องที่ท่อยังไม่ประกาศใน advancedFilters ⇒ คืนเหตุ (ใช้ปิดช่อง) · ท่อประกาศเมื่อไหร่ช่องเปิดเอง
   *  ⚠️ ยังไม่ได้คำตอบจากท่อ (data ว่าง) ⇒ ถือว่ายังไม่รู้จัก — เปิดไว้ก่อนรู้ = ปุ่มหลอกช่วงโหลด */
  const ท่อยังไม่รู้จัก = (k: 'serial' | 'agent'): string | undefined =>
    data?.advancedFilters && k in data.advancedFilters ? undefined : เหตุที่ท่อยังไม่กรอง[k]

  const load = useCallback(async (
    off = 0,
    opt?: { days?: number; channel?: string; status?: string; store?: string; from?: string; to?: string; size?: number; q?: string; customer?: string
            /** ค่าแทนที่ของ `paystatus` — ต้องมีเพราะกดแท็บแล้ว `setFPay` ยังไม่สะท้อนใน closure รอบนี้
             *  (`''` = ล้างตัวกรอง · ไม่ส่งคีย์ = ใช้ค่าจาก state ตามปกติ — สามสถานะ ห้ามยุบ) */
            payStatus?: string
            /** ค่าแทนที่ของชนิดวันที่ — setState ยังไม่มีผลในรอบเดียวกัน */
            dateType?: 'order' | 'ship'
            /** true = ไม่ส่งตัวกรองขั้นสูงจาก state (ใช้ตอน เคลียร์ — setState ยังไม่มีผลในรอบนี้ ค่าเก่าจะติดไปกับคำขอ) */
            ล้างขั้นสูง?: boolean },
  ) => {
    const d = opt?.days ?? days
    const ch = opt?.channel ?? channel
    const st = opt?.status ?? status
    const sr = opt?.store ?? store
    setLoading(true)
    setError('')
    try {
      /* ช่วงวันที่กำหนดเองชนะค่าสำเร็จรูปเสมอ — และ `url` ที่ใช้เป็นคีย์แคชรวม from/to อยู่แล้ว */
      const fromDay = (opt?.from ?? advFrom) || วันเริ่มของช่วง(d)
      const toDay = (opt?.to ?? advTo) || thaiDay(0)
      const qs = new URLSearchParams({
        list: 'orders', from: fromDay, to: toDay,
        limit: String(opt?.size ?? perPage), offset: String(off),
      })
      if (ch) qs.set('channel', ch)
      if (st) qs.set('status', st)
      if (sr) qs.set('store', sr)
      const dtv = opt?.dateType ?? ชนิดวัน
      if (dtv === 'ship') qs.set('datetype', 'ship')
      const qq = opt?.q ?? q
      /* 🔍 ช่องค้นหาบอกว่าค้น "ช่องทางการขาย" ได้ (เหมือน ZORT) แต่ท่อ `q` ค้นแค่เลขใบ/ชื่อลูกค้า
         (ตรวจ1 21 ธ.ค. 2569: q=Lazada ⇒ 0 ใบ ทั้งที่ Lazada-gucut มี 931 ใบ)
         ⇒ คำค้นตรงชื่อช่องทาง (ไม่สนตัวพิมพ์) หรือเป็นส่วนของชื่อช่องทางเดียว ⇒ ส่งเป็นตัวกรอง `channel` แทน
         ไม่ทับช่องทางที่เลือกไว้แล้ว · ตรงหลายช่อง (เช่น Shopee) ⇒ คงส่ง q ตามเดิม ไม่เดา */
      const คำค้น = qq.trim(), คำเล็ก = คำค้น.toLowerCase()
      const ช่องทั้งหมด = ช่องทางRef.current
      const ตรงเป๊ะ = ช่องทั้งหมด.filter((c) => c.toLowerCase() === คำเล็ก)
      const ตรงบางส่วน = ช่องทั้งหมด.filter((c) => c.toLowerCase().includes(คำเล็ก))
      const ช่องจากคำค้น = !ch && คำค้น.length >= 2
        ? (ตรงเป๊ะ.length === 1 ? ตรงเป๊ะ[0] : ตรงบางส่วน.length === 1 ? ตรงบางส่วน[0] : '') : ''
      if (ช่องจากคำค้น) qs.set('channel', ช่องจากคำค้น)
      else if (คำค้น) qs.set('q', คำค้น)
      /* 🔍 ตัวกรองขั้นสูง — ส่งเฉพาะช่องที่กรอก · ว่าง = ไม่ส่ง (ท่อถือว่าไม่กรอง) */
      if (!opt?.ล้างขั้นสูง) for (const [k, v] of advParams()) qs.set(k, v)
      if (opt?.customer !== undefined) { if (opt.customer.trim()) qs.set('customer', opt.customer.trim()); else qs.delete('customer') }
      /* ⚠️ ต้องอยู่ **หลัง** ลูป advParams() เสมอ — ไม่งั้นค่าเก่าจาก state จะทับค่าที่แท็บเพิ่งสั่ง */
      if (opt?.payStatus !== undefined) { if (opt.payStatus) qs.set('paystatus', opt.payStatus); else qs.delete('paystatus') }
      if (เรียงRef.current) { qs.set('sort', เรียงRef.current.sort); qs.set('dir', เรียงRef.current.dir) }
      // ⚠️ **ส่ง cancelled=1 เสมอ** — ค่าเริ่มต้นของ API ตัดใบยกเลิกทิ้ง
      //    ถ้าไม่ส่ง byStatus จะไม่มี "Voided" เลย ⇒ ไม่มีแท็บยกเลิกให้กด
      //    และถ้าเผลอมีแท็บ กดแล้วจะได้ 0 ใบทั้งที่มี 44 ใบ (ฝั่งท่อหลังบ้านเตือนไว้)
      //    ZORT เองก็โชว์ใบยกเลิกในแท็บ "ทั้งหมด" เหมือนกัน — เราจึงตรงกับต้นแบบด้วย
      qs.set('cancelled', '1')
      /* ⚡ เห็นของเดิมทันทีตอนกดเมนูกลับมา แล้วอัปเดตเบื้องหลัง (ดูเหตุผลเต็มที่ lib/api-cache.ts)
         ⚠️ คีย์คือ url เต็ม ซึ่งรวม from/to/channel/status/store/q/limit/offset ครบแล้ว
            **ห้ามตัดตัวไหนออก** ไม่งั้นสลับร้าน/สลับสถานะแล้วเห็นตัวเลขของตัวกรองก่อนหน้า */
      const url = `/api/web/core?${qs}`
      setStaleFailed(false)
      const cached = peekApiCache<ListResp>(url)
      if (cached) {
        setData(cached.data)
        setOffset(off)
        setPicked([])
        setStaleAge(cached.ageMs)
        setLoading(false)
      }

      const res = await fetch(url)
      const j = await res.json()
      if (!res.ok || j?.error) throw new Error(j?.error ?? `HTTP ${res.status}`)
      /* 🔴 **ตอบ 200 แต่คนละรูป ต้องเป็น error ไม่ใช่ "ไม่มีรายการ"** (17 ก.ย. 2569)
         ยิงจริง `list=orders&customer=…` ⇒ ท่อส่งก้อน "ลูกค้ารายคน" กลับมา (ไม่มี total · ไม่มี rows)
         ⇒ จอเดิมขึ้นตารางว่างเงียบ ๆ · กันไว้ทุกพารามิเตอร์ ไม่ใช่เฉพาะ customer */
      if (!j?.skip && (!Array.isArray(j?.rows) || typeof j?.total !== 'number'))
        throw new Error('ท่อตอบกลับมาคนละรูป (ไม่มีรายการใบ/ยอดรวม) — ไม่ใช่ "ไม่มีใบ" · อาจมีตัวกรองที่ชนกับเส้นอื่นของท่อ')
      putApiCache(url, j)
      if (Array.isArray(j?.channels)) ช่องทางRef.current = j.channels.filter((c: unknown): c is string => typeof c === 'string')
      setData(j)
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
  }, [days, channel, status, q, store, advFrom, advTo, advParams, perPage, ชนิดวัน])

  /* 💾 เปิดจอมา: ถ้ามีของที่จำไว้ ให้ใส่กลับ **แล้วประกาศ** · ไม่มีก็โหลดตามปกติ
     ⚠️ อ่าน localStorage ใน effect เท่านั้น (อ่านตอนวาดครั้งแรก = จอฝั่งเซิร์ฟเวอร์กับฝั่งเบราว์เซอร์ไม่ตรงกัน) */
  useEffect(() => {
    const memo = loadFilter(MEMO_KEY)
    /* 🔴 **ลิงก์เจาะจงใบต้องชนะตัวกรองที่จำไว้** (แก้ 17 ก.ย. 2569)
       ถ้าคนเคยติ๊กจำตัวกรอง (ร้าน · สถานะ · ช่วงวัน) แล้วกดลิงก์ `?q=<เลขที่ใบ>` มา
       ตัวกรองที่จำไว้จะมาทับ ⇒ ใบที่ลิงก์ชี้อาจโดนกรองหายไปเงียบ ๆ
       ⇒ มีคำค้นจาก URL = ไม่เอาตัวกรองที่จำไว้มาใช้รอบนี้ (ค่าที่จำไว้ยังอยู่ ไม่ได้ลบ) */
    /* ลิงก์จากจอลูกค้ารายคน (`?customer=`) ก็เป็นลิงก์เจาะจง — ตัวกรองที่จำไว้ห้ามมาทับเหมือนกัน */
    const sp0 = new URLSearchParams(window.location.search)
    const deepLink = sp0.has('q') || sp0.has('customer')
    if (!memo || deepLink) {
      if (deepLink) {
        /* 🔴 **อ่าน URL ซ้ำตรงนี้ ห้ามเชื่อค่าตั้งต้นของ useState** (แก้ 17 ก.ย. 2569 23:3x · เจอจากการกดจริง)
           กดลิงก์ `<Link>` จากจออื่น (นำทางฝั่งเบราว์เซอร์) ⇒ ตอนจอนี้วาดครั้งแรก window.location ยังเป็น URL ของจอเดิม
           ⇒ q/from/to/customer ตั้งต้นเป็นค่าว่าง ⇒ ลิงก์เลขที่ใบจากจอลูกค้าเปิดมาได้รายการ 90 วันทั้งกอง ไม่มีคำค้น
           ทดสอบรุ่นแรกด้วยการเปิด URL ตรง ๆ จึงผ่าน — ต้องทดสอบด้วยการกดลิงก์ · ตอน effect วิ่ง URL ถูกแล้ว */
        const urlQ = sp0.get('q') ?? ''
        const urlFrom = sp0.get('from') ?? ''
        const urlTo = sp0.get('to') ?? ''
        const urlCustomer = sp0.get('customer') ?? ''
        setQ(urlQ); setAdvFrom(urlFrom); setAdvTo(urlTo); setFCustomer(urlCustomer)
        if (urlFrom || urlTo || urlCustomer) setAdvOpen(true)
        load(0, { q: urlQ, from: urlFrom, to: urlTo, customer: urlCustomer }); return
      }
      load(0); return
    }
    setRemember(true)
    setRestored(describeFilter(memo, { days: DEFAULT_DAYS }, {
      /* ใช้คำจากเจ้าของคำ ไม่เขียนใหม่ที่นี่ */
      store: (v) => storeLabel(v === 'z2' ? 'z2' : 'z1'),
      status: (v) => statusTh(v),
    }))
    if (typeof memo.days === 'number') setDays(memo.days)
    if (memo.store !== undefined) setStore(memo.store)
    if (memo.channel !== undefined) setChannel(memo.channel)
    if (memo.status !== undefined) setStatus(memo.status)
    if (memo.from !== undefined) setAdvFrom(memo.from)
    if (memo.to !== undefined) setAdvTo(memo.to)
    if (memo.from || memo.to) setAdvOpen(true)
    load(0, {
      days: memo.days, store: memo.store, channel: memo.channel,
      status: memo.status, from: memo.from, to: memo.to,
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* จำทุกครั้งที่ตัวกรองเปลี่ยน — เฉพาะตอนติ๊กไว้เท่านั้น */
  useEffect(() => {
    if (!remember) return
    saveFilter(MEMO_KEY, { days, store, channel, status, from: advFrom, to: advTo })
  }, [remember, days, store, channel, status, advFrom, advTo])

  // ZORT กดแถวแล้วไป "หน้ารายละเอียดรายการขาย" เต็มหน้า ไม่ใช่กางในตาราง
  // ส่งลำดับใบ (i) กับตัวกรองเดิมไปด้วย เพื่อให้หน้านั้นมีลูกศรเลื่อนใบก่อน/ถัดไปได้
  /** ที่อยู่ของหน้ารายละเอียดใบนั้น — **ตัวเดียวใช้ทั้งกดแถวและลิงก์**
   *  ⚠️ ห้ามมีสองที่สร้าง URL นี้ ไม่งั้นวันหนึ่งกดแถวกับกดเลขที่ใบจะพาไปคนละที่ */
  function detailHref(id: string, i: number) {
    const qs = new URLSearchParams({
      id, i: String(offset + i),
      from: วันเริ่มของช่วง(days), to: thaiDay(0),
    })
    if (channel) qs.set('channel', channel)
    if (status) qs.set('status', status)
    if (q.trim()) qs.set('q', q.trim())
    // ⚠️ ต้องส่งร้านไปด้วย ไม่งั้นลูกศรเลื่อนใบก่อน/ถัดไปจะข้ามไปคนละชุดที่รวมสองร้าน
    if (store) qs.set('store', store)
    // ต้องตรงกับตัวกรองที่ใช้ดึงรายการเป๊ะ ไม่งั้นลูกศรเลื่อนใบข้ามไปคนละชุด
    qs.set('cancelled', '1')
    return `/core/sales/detail?${qs}`
  }
  function openDetail(id: string, i: number) {
    router.push(detailHref(id, i))
  }

  const rows = data?.rows ?? []

  /* ↕️ เรียงตามหัวคอลัมน์ — กดได้เฉพาะเมื่อท่อประกาศ sortDefaulted (ท่อรุ่นเก่าเมิน sort= ⇒ ทำเป็นปุ่ม = ปุ่มหลอก) */
  const ap = data?.applied
  const รองรับเรียง = !!ap && 'sortDefaulted' in ap
  const เรียงไม่ติด = !!เรียง && รองรับเรียง && ap?.sortDefaulted !== false
  const เหตุเรียงไม่ได้ = 'จอ ZORT กดหัวคอลัมน์นี้เพื่อเรียงได้ — ของเรายังเรียงไม่ได้ เพราะท่อเส้นนี้ไม่รับ sort (ยิงทดสอบ 16 ก.ย. 2569: ส่งค่าอะไรไปก็ได้ลำดับเดิมทุกครั้ง) · ขอฝั่งท่อไว้แล้ว · ระหว่างนี้ใช้ตัวกรอง/ช่องค้นหาแทน'
  function เปลี่ยนเรียง(n: { sort: string; dir: 'asc' | 'desc' }) { เรียงRef.current = n; setเรียง(n); load(0) }

  /* 🔴 **สามปุ่มนี้ไม่ทำอะไรเลยในวันนี้** (19 ก.ย. 2569 — ฝั่งท่ออ่านซอร์สยืนยัน)
     `list=sales` พิจารณาแค่ `day` กับ `limit` ⇒ `channel`/`status`/`q` ที่จอส่งไป **ถูกเมินทั้งสามตัว**
     และจอ **ไม่ได้กรองในเบราว์เซอร์ด้วย** (`rows` เรนเดอร์ตรง ๆ)
     ⇒ คนเลือก "Shopee" แล้วเห็นทุกช่องทาง **โดยเชื่อว่ากรองแล้ว**
     ⚠️ เหตุที่มันดูเหมือนทำงาน: แถวมีคอลัมน์ `channel`/`status` ติดมาด้วย (มีไว้แสดงผล)

     🔑 **ข้อความนี้อ่านจากคำประกาศของท่อ ไม่ใช่เขียนตายว่า "ท่อไม่รับ"** (19 ก.ย. 2569)
        เพราะวันที่ฝั่งท่อเพิ่มตัวกรองจริง คำที่เขียนตายจะกลายเป็นเท็จเงียบ ๆ
        (คลาสที่เจ็บมาแล้วในจอนี้เอง — ดูคอมเมนต์เรื่องคำค้นข้างล่าง)
     ⇒ ไม่มี `ignored` = ท่อรุ่นเก่า **ยังไม่รู้** ⇒ พูดว่า "ยังไม่รู้" ห้ามพูดว่าปลอดภัย

     📌 กลไกที่ใช้คือ `ignored` **ไม่ใช่การเทียบ `applied`** — ดีกว่าเพราะท่อบอกเองว่ารอบนี้ทิ้งค่าไหน
        และมันคิดจากคำขอจริง ⇒ **ปุ่มใหม่ที่เพิ่มวันหลัง ท่อจะฟ้องเอง** ไม่ต้องมีใครมาเติมรายชื่อ
     เทียบ applied แล้ว: channel status q */
  const ส่งไป = [
    [channel, 'channel', 'ช่องทาง'], [status, 'status', 'สถานะ'], [q.trim(), 'q', 'คำค้น'],
  ] as const
  const ถูกเมิน = data?.ignored
    ? ส่งไป.filter(([v, k]) => v !== '' && k in (data.ignored as Record<string, unknown>)).map(([, , ชื่อ]) => ชื่อ)
    : []
  const ท่อยังไม่บอก = data != null && data.ignored == null && ส่งไป.some(([v]) => v !== '')

  /* 🔴 **กันโรคเดียวกับจอสต็อกไว้ก่อนที่มันจะขึ้น** (19 ก.ย. 2569)
     ฝั่งท่อกำลังจะปล่อยตัวกรองจริงของ `channel`/`status`/`q` (commit 1f19703)
     ⇒ **`rows` จะถูกกรอง แต่ `total`/`totalAmount`/`byPay` ยังคิดจากทั้งวัน** (ตั้งใจ)
     ⇒ หัวจอจะบอกยอดทั้งวัน ขณะที่ตารางข้างล่างเป็นของที่กรองแล้ว = ตัวนับกับตัวแถวคนละกติกา
        (กับดักข้อ 4 ใน CLAUDE.md — จอสต็อกเป็นโรคนี้จริงเมื่อบ่ายนี้เอง)
     🔑 อ่านจาก `rowsScope` ที่ท่อส่งมา **ไม่เขียนตาย** ⇒ วันที่ท่อเปลี่ยนกติกา จอตามเอง
     ⚠️ ไม่มี `rowsScope` = ท่อรุ่นที่วิ่งอยู่ตอนนี้ (ยังไม่กรอง) ⇒ ไม่ต้องเขียนอะไร
        เพราะตอนนั้นสองเลขมาจากชุดเดียวกันจริง ๆ */
  const กรองอยู่ = ส่งไป.some(([v]) => v !== '')
  const สรุปเป็นของทั้งวัน = กรองอยู่ && typeof data?.rowsScope === 'string' && data.rowsScope !== ''
  const shown = offset + rows.length

  // ยอดในบรรทัดสรุปรวมใบยกเลิกไว้ด้วย (เพราะเราส่ง cancelled=1 เสมอ)
  // ⚠️ ต้องบอกให้เห็นว่ารวมไว้เท่าไหร่ ไม่งั้นยอดขายดูพองโดยไม่มีใครรู้ว่าทำไม
  const voidedRows = (data?.byStatus ?? []).filter((r) => toneOfStatus(r.status) === 'red')
  const voided = voidedRows.length
    ? {
      orders: voidedRows.reduce((n, r) => n + Number(r.orders || 0), 0),
      amount: voidedRows.reduce((n, r) => n + Number(r.amount || 0), 0),
    }
    : null
  /* 🔴 **แท็บหายทั้งแท็บตอนกรอง — เจอด้วยการกดจริง 18 ก.ย. 2569 (งานยืน ZORT 100%)**
     เดิมสร้างแท็บจาก `byStatus` ตรง ๆ ⇒ สถานะที่ผลลัพธ์รอบนั้นไม่มี **หายไปทั้งปุ่ม**
     ของจริง: ก่อนค้น 5 แท็บ (ทั้งหมด · สำเร็จ · ยกเลิก 98 · รอโอน 14 · รอส่ง 2)
              ค้น "SO-2026" ⇒ เหลือ 3 แท็บ · **ยกเลิก กับ รอส่ง หายไปเลย**
     ⇒ คนที่ค้นแล้วอยากรู้ว่า "ในผลนี้มีใบยกเลิกไหม" อ่านได้ว่า **จอนี้ไม่มีตัวกรองนั้น**
        ทั้งที่ความจริงคือ **กรองแล้วไม่เจอสักใบ** — สองอย่างนี้ต่างกันมาก
     ⇒ ขัดกฎที่โปรเจกต์เขียนไว้เอง (จอโอนสินค้า: "แท็บที่เป็น 0 ก็ต้องโชว์")
     ⚠️ **สามสถานะ ห้ามยุบ**: มี byStatus แล้วไม่เจอสถานะนั้น = **0 ใบจริง** (นับจากชุดที่กรองแล้ว)
        · ไม่มี byStatus เลย (ท่อรุ่นเก่า/ล้ม) = **ไม่รู้** ⇒ ส่ง undefined ให้ Tabs ⇒ ไม่มีวงเล็บ
     ⚠️ จำลำดับจากรอบแรกที่เห็น เพื่อไม่ให้ปุ่มสลับที่ตอนกรอง (ปุ่มขยับ = คนกดผิด) */
  const [สถานะที่เคยเห็น, setสถานะที่เคยเห็น] = useState<string[]>([])
  useEffect(() => {
    const มา = (data?.byStatus ?? []).map((r) => r.status).filter(Boolean) as string[]
    if (!มา.length) return
    setสถานะที่เคยเห็น((เดิม) => {
      const เพิ่ม = มา.filter((x) => !เดิม.includes(x))
      return เพิ่ม.length ? [...เดิม, ...เพิ่ม] : เดิม
    })
  }, [data])

  /* ✅ **ท่อแก้ที่ต้นเหตุให้แล้ว (CEO · b413a35)** — `statusesAll` มาจาก `SELECT DISTINCT status`
     ที่กรอง **แค่ร้าน** ล้วน ๆ (ไม่มีวัน ไม่มีคำค้น ไม่มีช่องทาง) ⇒ เป็นสารบัญสถานะตัวจริง
     ⇒ **ดีกว่าการจำเอง** เพราะของที่จำได้มีแค่สถานะที่เคยโผล่ในช่วงวันที่เราเปิดดู
        (เปิดจอครั้งแรกด้วยตัวกรองแคบ ⇒ จำได้ไม่ครบตั้งแต่ต้น แล้วไม่มีอะไรบอก)
     ⇒ และวันที่ ZORT เพิ่มสถานะใหม่ **แท็บจะโผล่เอง** ไม่ต้องรอใครไปเติมชื่อ
     ⚠️ `null` = **อ่านไม่ได้ ไม่ใช่ "ไม่มีสถานะ"** (ฝั่งท่อเลือก null ไม่ใช่ [] ด้วยเหตุผลนี้)
        ⇒ ไม่มี/ว่าง ⇒ ถอยไปใช้รายชื่อที่จำไว้ ไม่ใช่ล้างแท็บทิ้ง */
  /* 🔑 ตัวเลือกรายชื่ออยู่ที่ `lib/sales-tabs.ts` ที่เดียว (เทสเดินผ่านตัวเดียวกับจอ)
     ⇒ ทางสำรองใช้ **ยูเนียนแบบต่อท้าย** (ที่จำได้ + byStatus ของรอบนี้) ⇒ ไม่หด ⇒ ปุ่มไม่ขยับ
     ⇒ และคืนเหตุมาให้ประกาศบนจอ ⇒ ทางสำรองไม่เดินเงียบอีก */
  const ผลรายชื่อ = รายชื่อสถานะของแท็บ({
    statusesAll: data?.statusesAll ?? null,
    statusesAllError: data?.statusesAllError ?? null,
    ที่จำได้: สถานะที่เคยเห็น,
    byStatus: data?.byStatus ?? null,
  })
  const รายชื่อสถานะ = ผลรายชื่อ.รายชื่อ

  /* 🔴 **สถานะที่ท่อมี แต่เรายังไม่รู้ว่า ZORT เรียกเป็นไทยว่าอะไร** (เจอของจริง 18 ก.ย. 2569)
     พอท่อเริ่มส่ง `statusesAll` (สารบัญทั้งระบบ ไม่กรองวัน) แท็บ **`Returned`** ก็โผล่ขึ้นจอ
     เป็นภาษาอังกฤษดิบ — ซึ่งเป็นอาการเดียวกับที่ท่านประธานทักไว้ ("Pending" ในคอลัมน์สถานะ)
     🔑 ของเก่าไม่ได้พัง: `zort-words` **ตั้งใจไม่เดาคำ** และคำนี้อยู่ใน `UNKNOWN_FROM_PIPE` มาตลอด
        มันแค่ไม่เคยถูกมองเห็น เพราะ `byStatus` กรองด้วยช่วงวัน และใบเดียวที่มีอยู่คือ ก.พ. 2568
     ⇒ **ความสามารถใหม่ทำให้ช่องโหว่เก่าที่ถูกต้องอยู่แล้ว กลายเป็นของที่คนเห็น**
     ⚠️ ห้ามเติมคำไทยเองเพื่อให้จอสวย (กฎ `/zort-words`: คำที่ระบบไม่รองรับ = จอโกหก)
        ⇒ โชว์คำดิบพร้อมเครื่องหมาย แล้วเขียนบอกข้างล่างว่ายังไม่ยืนยัน · รอ CEO อ่านจาก ZORT
     ✅ บรรทัดคำอธิบาย **ผูกกับเงื่อนไขนี้** ⇒ วันที่เติมคำลง SALE_STATUS มันหายเอง
        (ข้อความที่ต้องรอคนมาถอด คือข้อความที่จะค้าง) */
  const สถานะที่ยังไม่มีคำไทย = รายชื่อสถานะ.filter((st) => !zortWord(SALE_STATUS, st).known)
  /* ── 💰 แถบแท็บสองมิติ — ตัวตัดสินใจอยู่ที่ `lib/sales-tabs.ts` ที่เดียว ────────────
     🔑 **ย้ายออกจาก JSX เพราะจอนี้อยู่หลังกำแพงล็อกอิน ⇒ ด่านมองไม่เห็น**
        ของที่ตัดสินใจกลาง JSX ตรวจได้ทางเดียวคือเปิดดูด้วยตา ซึ่งเราทำเองไม่ได้
        ⇒ ยกเกณฑ์ออกมาเป็นฟังก์ชันล้วน แล้วให้เทสเดินผ่าน **โค้ดตัวเดียวกับที่จอใช้**
        (ห้ามให้เทสเลียนแบบเกณฑ์เอง — ด่านที่ไม่เดินผ่านโค้ดจริงคือด่านไม่มีคม)
     📏 เหตุผลเรื่องสองคอลัมน์ (status vs pay_status) + ตัวเลขที่วัดมา อยู่หัวไฟล์ lib นั้น */
  /* 💵 เงิน "ได้เข้าจริง / ยังไม่เข้า" — ตัวอ่านอยู่ที่ `lib/sales-tabs.ts` ที่เดียว
     มันคืน `ที่มา` มาด้วย ⇒ **ข้อความบนจอสร้างจากตัวแปรเดียวกับตรรกะ** ไม่ใช่เขียนเดา
     และคืน `ค่าที่ยังไม่จัดกอง` ⇒ วันที่ ZORT ส่งค่าใหม่ (เช่น Partial Payment) จอพูดเอง */
  const เงิน = อ่านเงินตามการชำระ({
    byPayStatusFiltered: data?.byPayStatusFiltered ?? null,
    payStatusesAll: data?.payStatusesAll ?? null,
    totalPaidAmountByPay: data?.totalPaidAmountByPay,
    totalUnpaidAmountByPay: data?.totalUnpaidAmountByPay,
    totalPaidAmount: data?.totalPaidAmount,
    totalUnpaidAmount: data?.totalUnpaidAmount,
  })
  const แถบแท็บ = สร้างแถบแท็บขาย({
    รายชื่อสถานะ,
    byStatus: data?.byStatus ?? null,
    byPayStatus: data?.byPayStatus ?? null,
    tabBase: data?.tabBase ?? null,
    total: data?.total ?? null,
    status,
    fPay,
    ป้ายสถานะ: (st) => (zortWord(SALE_STATUS, st).known ? statusTh(st) : `${st} ⚠️`),
    ป้ายชำระเงิน: (v) => (zortWord(PAY_STATUS, v).known ? zortWord(PAY_STATUS, v).text : `${v} ⚠️`),
    /* 🗂 รวม Waiting เข้าแท็บรอโอนแบบ ZORT ได้ก็ต่อเมื่อท่อรุ่นนี้รับหลายค่าจริง
       สัญญาณ: คีย์ใหม่ `dateTypesSupported` (มากับคอมมิตเดียวกัน) หรือ `applied.status` เป็นอาร์เรย์
       ⚠️ ห้ามเดาจากรุ่นของจอ — ท่อเก่าตอบ 0 ใบกับ `Pending,Waiting` ⇒ แท็บบอก 27 กดได้ 0 */
    ท่อรับหลายสถานะ: Array.isArray(data?.dateTypesSupported) || Array.isArray((data?.applied as { status?: unknown } | null | undefined)?.status),
  })
  const { tabs, ตัวนับสถานะเชื่อได้, ไม่มีแท็บตรง } = แถบแท็บ
  const แท็บที่เลือก = แถบแท็บ.active

  /* ตัวเลือกร้าน + ช่องทาง — วางในแถวกรอง (ปกติ) หรือในแผงตัวกรอง (โหมดเหมือน ZORT) */
  const ตัวเลือกร้านช่องทาง = (
    <>
            <select
              value={store}
              onChange={(e) => { setStore(e.target.value); load(0, { store: e.target.value }) }}
              className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-white max-w-[130px]"
            >
              <option value="">ทุกร้าน (2 ร้าน)</option>
              {/* 🔴 ห้ามพิมพ์ชื่อนิติบุคคลในไฟล์จอ — ถูกอบเข้า chunk สาธารณะ /_next/static
                  (เจ้าของร้านจับได้ 8 ก.ย. 2569 ที่หน้า /login · ไล่ทั้งคลาสแล้วเจอที่นี่ด้วย)
                  ใช้ชื่อหน้าที่ของร้านแทน — คนใช้แยกออกอยู่แล้วว่า z1=ออนไลน์ z2=หน้าร้าน */}
              <option value="z1">ร้านออนไลน์ (z1)</option>
              <option value="z2">หน้าร้าน (z2)</option>
            </select>
            <select
              value={channel}
              onChange={(e) => { setChannel(e.target.value); load(0, { channel: e.target.value }) }}
              className="font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-7 border border-[#ccc] rounded px-2.5 py-1 bg-white max-w-[150px]"
            >
              <option value="">ทุกช่องทาง</option>
              {/* ⚠️ กรองให้เหลือเฉพาะ "ข้อความ" ก่อนวาด — ถ้าท่อเปลี่ยนช่องนี้เป็นก้อน object
                  React จะโยน "Objects are not valid as a React child" แล้ว **ทิ้งทั้งหน้าเป็นจอขาว**
                  (เจอจริงตอนป้อนข้อมูลปลอมที่ชนิดไม่ตรง 6 ก.ย. 2569 — ชนิดผิดช่องเดียว ล้มทั้งจอ)
                  ⇒ ชนิดไม่ตรงก็แค่ตัวเลือกนั้นหาย ดีกว่าทั้งจอหาย */}
              {(data?.channels ?? []).filter((c) => typeof c === 'string')
                .map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
    </>
  )

  /** หมายเหตุใต้แถบแท็บ (โหมดเหมือน ZORT แสดงเป็น ⓘ ในแถบแท็บ) */
  const หมายเหตุแท็บ: string[] = ([
              เงิน.ค่าที่ยังไม่จัดกอง.length === 0 && (เงิน.ค่าที่ยังไม่จัดกองทั้งฐาน?.length ?? 0) > 0
                ? `ฐานข้อมูลมีสถานะชำระเงินที่จอยังจัดกองไม่ได้ (${เงิน.ค่าที่ยังไม่จัดกองทั้งฐาน!.join(' · ')}) แต่ไม่มีในช่วงวันที่เลือก ⇒ ขยายช่วงวันแล้วตัวเลขเงินจะมีกองที่ไม่ถูกนับ` : '',
              สถานะที่ยังไม่มีคำไทย.length > 0
                ? `แท็บ ${สถานะที่ยังไม่มีคำไทย.join(' · ')} ยังเป็นคำดิบจาก ZORT — ยังไม่ได้ยืนยันว่าจอ ZORT เรียกเป็นไทยว่าอะไร จึงไม่เดาคำแปล` : '',
            ].filter(Boolean)) as string[]

  /* 🔍 ช่องทั้งหมดของแผงค้นหาขั้นสูง (เรียงตามแผง .search-advance ของ ZORT) — คำอธิบายเดิมอยู่ที่ <AdvancedSearch> ข้างล่าง */
  const ช่องทั้งหมด: AdvField[] = [
          { label: 'หมายเลขรายการ', kind: 'text', value: fNumber, onChange: (v) => setFNumber(String(v)), placeholder: 'เช่น SO-2026', width: 150 },
          { label: 'มูลค่าตั้งแต่', kind: 'number', value: fMin, onChange: (v) => setFMin(String(v)), placeholder: '0', width: 110 },
          { label: 'จนถึงมูลค่า', kind: 'number', value: fMax, onChange: (v) => setFMax(String(v)), placeholder: '999999', width: 110 },
          { label: 'อ้างอิง', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: ท่อไม่รับช่องนี้ },
          {
            /* ตัวเดียวกับตัวเลือกช่องทางเหนือตาราง (state `channel` ตัวเดียว) — ไม่ใช่ตัวกรองที่สอง */
            label: 'ช่องทางการขาย',
            kind: 'select',
            value: channel,
            onChange: (v) => setChannel(String(v)),
            width: 150,
            options: [
              { value: '', label: 'ทั้งหมด' },
              ...(data?.channels ?? []).filter((c) => typeof c === 'string').map((c) => ({ value: c, label: c })),
            ],
          },
          /* 🔑 สองช่องนี้เปิดเองวันที่ท่อประกาศคีย์ใน advancedFilters — ไม่ต้องมีใครกลับมาแก้จอ */
          { label: 'ชื่อตัวแทน', kind: 'text', value: fAgent, onChange: (v) => setFAgent(String(v)), placeholder: 'ชื่อตัวแทนจำหน่าย', width: 150, ปิดไว้: ท่อยังไม่รู้จัก('agent') },
          { label: 'ผู้สร้าง', kind: 'text', value: fCreator, onChange: (v) => setFCreator(String(v)), placeholder: 'ชื่อผู้สร้างใบ', width: 130 },
          {
            label: 'คลัง',
            kind: 'select',
            value: fWh,
            onChange: (v) => setFWh(String(v)),
            width: 170,
            options: [
              { value: '', label: 'ทั้งหมด' },
              { value: 'NEW', label: 'NEW' },
              { value: 'KLD', label: 'KLD' },
              { value: 'ANJ', label: 'ANJ' },
            ],
          },
          { label: 'Tag', kind: 'text', value: fTag, onChange: (v) => setFTag(String(v)), placeholder: 'มีคำนี้ใน Tag', width: 130 },
          { label: 'สินค้า (รหัส/ชื่อ)', kind: 'text', value: fProduct, onChange: (v) => setFProduct(String(v)), placeholder: 'เช่น 00313', width: 170 },
          { label: 'Serial no', kind: 'text', value: fSerial, onChange: (v) => setFSerial(String(v)), placeholder: 'เลขซีเรียลในใบ', width: 150, ปิดไว้: ท่อยังไม่รู้จัก('serial') },
          {
            label: 'เก็บเงินปลายทาง',
            kind: 'select',
            value: fCod,
            onChange: (v) => setFCod(String(v)),
            width: 130,
            options: [
              { value: '', label: 'ทั้งหมด' },
              { value: '1', label: 'เฉพาะ COD' },
              { value: '0', label: 'ไม่ใช่ COD' },
            ],
          },
          { label: 'แสดงรายการที่ถูกซ่อน', kind: 'check', value: false, onChange: () => {}, ปิดไว้: 'กระจกไม่ได้เก็บธงถูกซ่อนของ ZORT' },
          { label: 'ชื่อลูกค้า', kind: 'text', value: fCustomer, onChange: (v) => setFCustomer(String(v)), placeholder: 'มีคำนี้ในชื่อ', width: 150 },
          { label: 'เบอร์โทรศัพท์', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: ท่อไม่รับช่องนี้ },
          { label: 'อีเมลลูกค้า', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: ท่อไม่รับช่องนี้ },
          { label: 'ช่องทางจัดส่ง', kind: 'text', value: fShipCh, onChange: (v) => setFShipCh(String(v)), placeholder: 'เช่น Flash', width: 150 },
          /* 10 สถานะของ ZORT — วาดครบตามผังแต่ปิด (เหตุ: สถานะรายการ 10 ค่าแบบ ZORT ข้างล่าง) */
          /* ✅ 4 ค่าที่จับคู่พิสูจน์แล้ว (lib/zort-words SALE_STATUS: Pending=รอโอน · Success=สำเร็จ · Voided=ยกเลิก · Waiting=รอส่ง)
             ติ๊กได้จริง หลายช่องพร้อมกัน ⇒ ส่ง status=ค่า,ค่า (ท่อรับคั่นจุลภาค · ตรวจ1 21 ธ.ค. 2569: Pending 22 + Success 3157 = 3179)
             อีก 6 ค่ายังไม่มีในกระจก ⇒ ปิดพร้อมเหตุเหมือนเดิม */
          ...['รอโอนสินค้า', 'สำเร็จ', 'โอนบางส่วน', 'ยกเลิก', 'ยกเลิก (หมดอายุ)', 'แพ็คแล้ว', 'รอส่งสินค้า', 'กำลังส่งสินค้า', 'จัดส่งไม่สำเร็จ', 'ยกเลิกการส่งสินค้า'].map((ชื่อ) => {
            const รหัส = ({ 'รอโอนสินค้า': 'Pending', 'สำเร็จ': 'Success', 'ยกเลิก': 'Voided', 'รอส่งสินค้า': 'Waiting' } as Record<string, string>)[ชื่อ]
            if (!รหัส) return { label: ชื่อ, kind: 'check' as const, value: false, onChange: () => {}, ปิดไว้: 'กระจกมีสถานะจริงแค่ 5 ค่า ยังไม่ได้พิสูจน์การจับคู่กับ 10 ค่าของ ZORT — จะรู้เมื่ออ่านสถานะใบเดียวกันจากสองฝั่งเทียบกัน' }
            const ที่ติ๊ก = status ? status.split(',') : []
            return {
              label: ชื่อ, kind: 'check' as const, value: ที่ติ๊ก.includes(รหัส),
              onChange: (v: unknown) => setStatus((v ? [...ที่ติ๊ก.filter((x) => x !== รหัส), รหัส] : ที่ติ๊ก.filter((x) => x !== รหัส)).join(',')),
            }
          }),
          {
            label: 'สถานะชำระเงิน',
            kind: 'select',
            value: fPay,
            onChange: (v) => setFPay(String(v)),
            width: 150,
            /* 🔑 ค่าที่ส่งเป็นค่าดิบของกระจก (Paid/Pending/Voided) แต่ **คำบนจอมาจาก lib/zort-words**
               ⇒ คนใช้เห็นคำเดียวกับ ZORT · ห้ามพิมพ์คำไทยตายตัวที่นี่ */
            options: [
              { value: '', label: 'ทั้งหมด' },
              { value: 'Paid', label: zortWord(PAY_STATUS, 'Paid').text },
              { value: 'Pending', label: zortWord(PAY_STATUS, 'Pending').text },
              { value: 'Voided', label: zortWord(PAY_STATUS, 'Voided').text },
            ],
          },
          { label: 'ตั้งแต่วันที่', kind: 'date', value: advFrom, onChange: (v) => setAdvFrom(String(v)) },
          { label: 'ถึงวันที่', kind: 'date', value: advTo, onChange: (v) => setAdvTo(String(v)) },
          { label: 'วันส่งสินค้า ตั้งแต่', kind: 'date', value: fShipFrom, onChange: (v) => setFShipFrom(String(v)) },
          { label: 'ถึง', kind: 'date', value: fShipTo, onChange: (v) => setFShipTo(String(v)) },
          ...(['วันที่ชำระเงิน', 'วันที่โอนสินค้า', 'วันที่สร้าง', 'วันที่อัพเดท'] as const).flatMap((ชื่อ) => (['ตั้งแต่', 'ถึง'] as const).map((ปลาย) => (
            { label: `${ชื่อ} ${ปลาย}`, kind: 'date' as const, value: '', onChange: () => {}, ปิดไว้: วันชนิดอื่นยังไม่มี }
          ))),
  ]
  /* 🧭 โหมดแผงแบบ ZORT (ปุ่ม โหมด [กรวย][แว่น] ท้ายแถวตัวกรอง · อ่าน DOM /Sell/list 20 ต.ค. 2569):
       กรวย = ปุ่ม ตัวกรอง เปิดแผง #searchFilter · แว่น = ลิงก์ ค้นหาขั้นสูง ข้างช่องค้น เปิดแผง #searchAdvance
     ของเราเป็น **state ตัวกรองชุดเดียว วาดได้สองผัง** — ทั้งสองผังกรองจริง (ไม่ใช่ปุ่มหลอก) · ช่องที่ท่อไม่รับยังปิดพร้อมเหตุเหมือนเดิม
     ผังตัวกรองเรียงตามแผง #searchFilter ของ ZORT: การโอนสินค้า+การจัดส่ง (10 ติ๊ก) · ชำระเงิน · บริการขนส่ง · ประเภท · คลัง · วันที่ · COD · ที่ถูกซ่อน · ผู้ใช้ */
  const เลือกช่อง = (ชื่อ: string) => ช่องทั้งหมด.find((f) => f.label === ชื่อ)
  /* แผง ค้นหาขั้นสูง (การ์ด) ใช้ช่องครบชุดเสมอ · โหมดตัวกรองของ เหมือนZORT วาดเป็นแผงข้างขวา (แผงตัวกรอง ข้างล่าง) */
  const ช่องในแผง = ช่องทั้งหมด
  const ล้างตัวกรอง = () => {
          setAdvFrom(''); setAdvTo('')
          setFPay(''); setFCod(''); setFProduct(''); setFShipCh('')
          setFShipFrom(''); setFShipTo(''); setFMin(''); setFMax(''); setFNumber('')
          setFTag(''); setFCreator(''); setFWh(''); setFCustomer(''); setFSerial(''); setFAgent('')
          setStatus('') /* ติ๊กสถานะในแผงคือ state เดียวกับแท็บ ⇒ ล้างเงื่อนไขต้องล้างด้วย */
          /* ⚠️ ล้างแล้วต้องยิงใหม่ทันที ไม่งั้นตารางยังเป็นผลของเงื่อนไขเดิมทั้งที่ช่องว่างหมดแล้ว
             (setState ยังไม่ทันมีผลในรอบนี้ ⇒ ส่ง from/to ว่างตรง ๆ และ advParams รอบถัดไปจะว่างเอง) */
          setTimeout(() => load(0, { from: '', to: '', status: '', ล้างขั้นสูง: true }), 0)
  }
  const สลับจำ = (on: boolean) => {
    setRemember(on)
    if (on) saveFilter(MEMO_KEY, { days, store, channel, status, from: advFrom, to: advTo })
    else { clearFilter(MEMO_KEY); setRestored([]) }
  }
  /* 🧭 **แผงตัวกรองข้างขวาแบบ ZORT** (ภาพ ZORT /Sell/list 21 ธ.ค. 2569 x_sell2/s04 ที่ 1440: แผงกว้าง 300 ชิดขวา หน้าเดิมไม่มืด)
       หัวขาว: ✕ ปิด · ตัวกรอง + ปุ่มเม็ดยา ค้นหา (#4165ed) · ตัวพื้น #f8f9fa: สวิตช์ จำตัวกรองนี้ + เคลียร์
       หมวด: การโอนสินค้า (6) · การจัดส่ง (4) · สถานะการชำระเงิน (4) · การจัดส่ง (บริการขนส่ง · ประเภท) · คลัง/สาขา · สินค้า
       state เดียวกับแผงค้นหาขั้นสูง ⇒ ติ๊กแล้วกด ค้นหา กรองจริงที่ท่อ · ช่องที่ท่อยังไม่รับ ปิดพร้อมเหตุเหมือนเดิม */
  useEffect(() => {
    if (!(advOpen && โหมดแผง === 'กรอง')) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setAdvOpen(false) }
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [advOpen, โหมดแผง])
  const ติ๊กแผง = (f?: AdvField) => f && (f.ปิดไว้ ? (
    <label key={f.label} title={`ยังกรองไม่ได้ — ${f.ปิดไว้}`} className="flex items-center gap-[10px] h-[28px] text-[#adb5bd] cursor-not-allowed">
      <input type="checkbox" disabled className="w-[15px] h-[15px]" />{f.label}
    </label>
  ) : (
    <label key={f.label} className="flex items-center gap-[10px] h-[28px] cursor-pointer">
      <input type="checkbox" checked={!!f.value} onChange={(e) => f.onChange(e.target.checked as string & boolean)} className="w-[15px] h-[15px]" />{f.label}
    </label>
  ))
  const จ่ายที่ติ๊ก = fPay ? fPay.split(',') : []
  /* ท่อรับ paystatus คั่นจุลภาค (ตรวจ1 21 ธ.ค. 2569 ช่วง 1 ปี: Paid 10,681 + Pending 107 = Paid,Pending 10,788) */
  const ติ๊กจ่าย: AdvField[] = ([['รอการชำระเงิน', 'Pending'], ['ชำระบางส่วน', ''], ['ชำระครบ', 'Paid'], ['ยกเลิก', 'Voided']] as const).map(([ชื่อ, รหัส]) => (
    !รหัส
      ? { label: ชื่อ, kind: 'check' as const, value: false, onChange: () => {}, ปิดไว้: 'กระจกเก็บสถานะชำระเงินแค่ Paid / Pending / Voided ⇒ แยกใบที่จ่ายบางส่วนไม่ได้' }
      : { label: ชื่อ, kind: 'check' as const, value: จ่ายที่ติ๊ก.includes(รหัส), onChange: (v: unknown) => setFPay((v ? [...จ่ายที่ติ๊ก.filter((x) => x !== รหัส), รหัส] : จ่ายที่ติ๊ก.filter((x) => x !== รหัส)).join(',')) }
  ))
  const หัวหมวด = 'font-semibold text-[15px] text-[#212529] mt-[14px] mb-[4px]'
  const กล่องแผง = "w-full h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-[12px] text-[13px] text-[#495057]"
  /* ช่องกรอกป้ายลอยบนขอบแบบ ZORT (ป้ายเล็กซ้ายบนทับเส้นขอบ) · ปิด = ท่อยังไม่รับ ชี้ค้างอ่านเหตุ */
  const ช่องลอย = (ป้าย: string, ค่า: string, ตั้ง: (v: string) => void, ปิด?: string, ชนิด: 'text' | 'number' = 'text', จาง?: string) => (
    <label key={ป้าย} className={`relative block flex-1 min-w-0 ${ปิด ? 'cursor-not-allowed' : ''}`} title={ปิด ? `ยังกรองไม่ได้ — ${ปิด}` : undefined}>
      <span className={`absolute -top-[9px] left-[8px] bg-white px-[4px] text-[12px] ${ปิด ? 'text-[#adb5bd]' : 'text-[#495057]'}`}>{ป้าย}</span>
      <input type={ชนิด} value={ค่า} disabled={!!ปิด} placeholder={จาง} onChange={(e) => ตั้ง(e.target.value)}
        className={`w-full h-[40px] border border-[#ced4da] rounded-[4px] px-[12px] pt-[6px] text-[13px] text-[#495057] ${ปิด ? 'bg-[#f8f9fa]' : 'bg-white'}`} />
    </label>
  )
  const แผงตัวกรอง = เหมือนZORT && advOpen && โหมดแผง === 'กรอง' ? (
    <aside role="dialog" aria-label="ตัวกรอง"
      className="fixed top-0 right-0 bottom-0 w-[300px] z-50 bg-[#f8f9fa] shadow-[-2px_0_8px_rgba(0,0,0,0.12)] overflow-y-auto font-['Kanit',sans-serif] text-[14px] text-[#212529]">
      <div className="bg-white px-[20px] pt-[14px] pb-[16px]">
        <div className="flex justify-end">
          <button type="button" onClick={() => setAdvOpen(false)} className="text-[13px] text-[#212529] hover:underline">✕ ปิด</button>
        </div>
        <div className="flex items-center justify-between mt-[10px]">
          <span className="text-[17px] font-semibold">ตัวกรอง</span>
          <button type="button" onClick={() => load(0)} className="bg-[#4165ed] hover:bg-[#3454d1] text-white rounded-full h-[27px] px-[20px] text-[13px]">ค้นหา</button>
        </div>
      </div>
      <div className="px-[20px] pt-[12px] pb-[12px]">
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-[10px] cursor-pointer select-none">
            <input type="checkbox" role="switch" checked={remember} onChange={(e) => สลับจำ(e.target.checked)} className="sr-only peer" />
            <span aria-hidden className={`relative w-[38px] h-[20px] rounded-full transition-colors ${remember ? 'bg-[#4165ed]' : 'bg-[#868e96]'}`}>
              <span className={`absolute top-[3px] w-[14px] h-[14px] rounded-full bg-white transition-all ${remember ? 'left-[21px]' : 'left-[3px]'}`} />
            </span>
            จำตัวกรองนี้
          </label>
          <button type="button" onClick={ล้างตัวกรอง} className="border border-[#adb5bd] rounded-[4px] bg-white h-[28px] px-[8px] text-[13px] hover:bg-[#f1f3f5]">เคลียร์</button>
        </div>
        <div className={หัวหมวด}>การโอนสินค้า</div>
        {['รอโอนสินค้า', 'สำเร็จ', 'โอนบางส่วน', 'ยกเลิก', 'ยกเลิก (หมดอายุ)', 'แพ็คแล้ว'].map((ชื่อ) => ติ๊กแผง(เลือกช่อง(ชื่อ)))}
        <div className={หัวหมวด}>การจัดส่ง</div>
        {['รอส่งสินค้า', 'กำลังส่งสินค้า', 'จัดส่งไม่สำเร็จ', 'ยกเลิกการส่งสินค้า'].map((ชื่อ) => ติ๊กแผง(เลือกช่อง(ชื่อ)))}
        <div className={หัวหมวด}>สถานะการชำระเงิน</div>
        {ติ๊กจ่าย.map((f) => ติ๊กแผง(f))}
        <div className={หัวหมวด}>การจัดส่ง</div>
        <div className="flex flex-col gap-[10px] mt-[6px]">
          {/* ท่อกรองช่องทางจัดส่งแบบมีคำนี้ (shipchannel) ⇒ ช่องพิมพ์ ไม่ใช่รายการเลือก (ท่อไม่ส่งรายชื่อขนส่งมา) */}
          <input value={fShipCh} onChange={(e) => setFShipCh(e.target.value)} placeholder="บริการขนส่ง - ทั้งหมด" aria-label="บริการขนส่ง" className={กล่องแผง} />
          <select disabled title={`ยังกรองไม่ได้ — ${เหตุประเภทค่าขนส่ง}`} className={`${กล่องแผง} text-[#adb5bd] cursor-not-allowed`}><option>ประเภท - ทั้งหมด</option></select>
        </div>
      </div>
      <div className="bg-white border-t border-[#dee2e6] px-[20px] pt-[18px] pb-[24px] flex flex-col gap-[14px]">
        <select value={fWh} onChange={(e) => setFWh(e.target.value)} aria-label="คลัง / สาขา" className={กล่องแผง}>
          <option value="">คลัง / สาขา - ทั้งหมด</option>
          {['NEW', 'KLD', 'ANJ'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        {/* ท้ายแผงตาม ZORT x_sell3/s04_button_b: สินค้า · Serial no · มูลค่าเริ่มต้น–จนถึงมูลค่า · ติ๊ก COD · ติ๊กที่ถูกซ่อน · เส้นคั่น · ชื่อตัวแทน · ผู้ใช้งาน
            (แผงตัวกรองของ ZORT ไม่มีช่องวันที่ — วันที่อยู่ที่ตัวเลือก แสดง และแผงค้นหาขั้นสูง) */}
        {ช่องลอย('สินค้า', fProduct, setFProduct)}
        {ช่องลอย('Serial no', fSerial, setFSerial, ท่อยังไม่รู้จัก('serial'))}
        <div className="flex items-center gap-[10px]">
          {ช่องลอย('มูลค่าเริ่มต้น', fMin, setFMin, undefined, 'number')}
          <span className="text-[#495057]">–</span>
          {ช่องลอย('จนถึงมูลค่า', fMax, setFMax, undefined, 'number')}
        </div>
        <div>
          {/* ZORT เป็นติ๊ก "แสดงเฉพาะ" ⇒ ติ๊ก = cod=1 · ไม่ติ๊ก = ไม่กรอง (ค่า ไม่ใช่ COD ยังเลือกได้ในแผงค้นหาขั้นสูง) */}
          <label className="flex items-center gap-[10px] h-[28px] cursor-pointer text-[13px]">
            <input type="checkbox" checked={fCod === '1'} onChange={(e) => setFCod(e.target.checked ? '1' : '')} className="w-[15px] h-[15px]" />แสดงเฉพาะรายการเก็บเงินปลายทาง
          </label>
          <div className="text-[13px]">{ติ๊กแผง(เลือกช่อง('แสดงรายการที่ถูกซ่อน'))}</div>
        </div>
        <div className="border-t border-[#dee2e6]" />
        {ช่องลอย('ชื่อตัวแทน', fAgent, setFAgent, ท่อยังไม่รู้จัก('agent'))}
        {ช่องลอย('ผู้ใช้งาน', fCreator, setFCreator, undefined, 'text', 'ทั้งหมด')}
        <div className="text-[13px] flex flex-wrap items-center gap-2">ร้าน / ช่องทาง: {ตัวเลือกร้านช่องทาง}</div>
        <p className="text-[11.5px] leading-[17px] text-[#868e96]">
          ช่องสีจางยังกรองไม่ได้ ชี้ค้างอ่านเหตุ · โอนบางส่วน · ยกเลิก (หมดอายุ) · แพ็คแล้ว · กำลังส่ง · จัดส่งไม่สำเร็จ · ยกเลิกการส่ง: กระจกยังไม่มีสถานะเหล่านี้ · ชำระบางส่วน: กระจกเก็บแค่ ชำระครบ / รอชำระ / ยกเลิก · ประเภท: ท่อไม่ส่งช่องนี้ · ที่ถูกซ่อน: กระจกไม่ได้เก็บธงซ่อน · Serial no / ชื่อตัวแทน: ท่อยังไม่รับ (เปิดเองเมื่อท่อประกาศ) · ผู้ใช้งาน: พิมพ์ชื่อผู้สร้างใบ
        </p>
      </div>
    </aside>
  ) : null

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'lg:!pr-[39px] lg:!pb-[29px]' : ''}`}>
      {/* ⚠️ ชิ้นแรกสุด เหนือหัวจอ — คำเตือนที่ต้องเลื่อนถึงเห็น คือคำเตือนที่วางผิดที่ */}
      <StaleBar ageMs={staleAge} ageText={ageText} failed={staleFailed} />
      {/* 🔃 **ปุ่มหัวจออยู่บรรทัดเดียวกับหัวจอ ชิดขวา** (ผังค่าตั้งต้นของ PageHead) — ใบสั่งท่านประธาน 17 ต.ค. 2569
             วัด /Sell/list ซ้ำ 17 ต.ค.: นำเข้าไฟล์ x=794 y=82 · สร้างอย่างง่าย x=1082 y=82 (เดิม 15 ต.ค. อยู่ใต้หัวจอ y=164 ⇒ ZORT ย้ายขึ้นแถวบนแล้ว)
             ⇒ เลิกส่ง prop ผังวางปุ่มแถวล่างแล้ว · ตารางจับคู่ scripts/lib/จับคู่จอ-zort.json แก้ตามแล้ว */}
      <PageHead
        title="รายการขาย"
        summary={
          <>
            {/* 🔴 หัวจอต้องบอกว่าเลขเงินคือ "เงินที่ได้" หรือ "ยอดรวมทุกใบ"
                ท่อรุ่นใหม่ส่งแยกให้แล้ว ⇒ โชว์ยอดที่จ่ายแล้วเป็นตัวหลัก
                และบอกส่วนที่ยังไม่จ่ายต่อท้าย **ไม่ใช่ซ่อน** (มันคืองานตามเก็บเงิน) */}
            {/* 🔴 ล้มเหลวแล้วห้ามค้างที่ "กำลังโหลด…" — กล่องแดงข้างล่างบอกว่าพัง
                แต่หัวจอยังบอกว่ากำลังโหลด ⇒ คนรอต่อไปเรื่อย ๆ โดยไม่รู้ว่าจบแล้ว
                (คลาสเดียวกับ "จำนวน 0 รายการ" ที่เจอในจอใบคืนของเมื่อเช้า) */}
            {error ? 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง'
              : !data ? 'กำลังโหลด…'
              /* 📐 โหมดเหมือน ZORT: หัวจอ ZORT = 'มูลค่าทั้งหมด' (ยอดทุกใบในชุด) · ท่อส่ง totalAmount มา ⇒ ใช้ตรง ๆ · ยอดจ่ายแล้วอยู่ใน title */
              : เหมือนZORT && typeof (data as { totalAmount?: number }).totalAmount === 'number'
                ? <span title={typeof เงิน.จ่ายแล้ว === 'number' ? `จ่ายแล้ว ${เงิน.จ่ายแล้ว.toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท` : undefined}>
                    {/* 📏 DOM ZORT /Sell/list 1 ธ.ค.: ตัวเลขเป็น Lato 16 ในประโยค Kanit · ไม่รู้จำนวน = ใช้ summaryLine เดิม (บอกว่าเซิร์ฟเวอร์ไม่ส่ง) */}
                    {typeof data.total === 'number'
                      ? <>จำนวน <span className="font-['Lato','Boon',sans-serif]">{data.total.toLocaleString('th-TH')}</span> รายการ, มูลค่าทั้งหมด <span className="font-['Lato','Boon',sans-serif]">{(data as { totalAmount: number }).totalAmount.toLocaleString('th-TH', { maximumFractionDigits: 2 })}</span> บาท</>
                      : summaryLine(data.total, (data as { totalAmount: number }).totalAmount)}</span>
              : typeof เงิน.จ่ายแล้ว === 'number'
                ? (
                  <>
                    {summaryLine(data.total, เงิน.จ่ายแล้ว).replace('มูลค่าทั้งหมด', 'จ่ายแล้ว')}
                    {!เหมือนZORT && typeof เงิน.ยังไม่จ่าย === 'number' && เงิน.ยังไม่จ่าย > 0 && (
                      <span className="text-amber-700">
                        {' '}· ยังไม่จ่ายอีก {เงิน.ยังไม่จ่าย.toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท
                      </span>
                    )}
                    {/* 🔴 ป้ายที่มาต้องติดกับเลข ไม่ใช่อยู่ท้ายจอ — เลขสองกติกาหน้าตาเหมือนกันเป๊ะ */}
                    {!เหมือนZORT && เงิน.ที่มา === 'status' && (
                      <span className="text-gray-500">
                        {' '}(นับจากคอลัมน์ <b>สถานะใบ</b> ไม่ใช่สถานะชำระเงิน — ท่อรุ่นนี้ยังไม่ส่งของที่ถูก)
                      </span>
                    )}
                  </>
                )
                : summaryLine(data.total, data.totalAmount)}
            {สรุปเป็นของทั้งวัน && (
              <span className="text-gray-500">
                {' '}— <b>ยอดนี้เป็นของทั้งช่วงวันที่เลือก</b> ไม่ได้ตามตัวกรอง
                {' '}(ตารางข้างล่างกรองแล้ว){data.rowsScope ? <span className="text-gray-400"> · {data.rowsScope}</span> : null}
              </span>
            )}
            {/* ⚠️ ซ่อนวงเล็บตอนอยู่แท็บ "ยกเลิก" — แท็บนั้นเป็นใบยกเลิกทั้งหมดอยู่แล้ว
                วงเล็บจะซ้ำกับตัวเลขหลักเป๊ะ ๆ แล้วคนอ่านสะดุดว่าทำไมบอกสองรอบ */}
            {!เหมือนZORT && voided && toneOfStatus(status) !== 'red' && (
              <span className="text-gray-400">
                {' '}(รวมใบยกเลิก {voided.orders.toLocaleString('th-TH')} ใบ {fmtMoney(voided.amount)})
              </span>
            )}
            {เหมือนZORT ? <span className="font-light">{' | '}</span> : ' | '}
            {/* ZORT มีลิงก์ "แพ็คสินค้า" ตรงนี้ (ภาพ 01-รายการขาย.jpg) */}
            {/* ✅ ชี้ไปจอจริงแล้ว 6 ก.ย. 2569 — เดิมชี้ไปหน้า "ยังไม่ได้ทำ" ทั้งที่จอมีแล้ว
                ⚠️ เจอตอนเปิดจอด้วยเบราว์เซอร์ ไม่ใช่จากการอ่านโค้ด
                   ลิงก์ที่ชี้ไปหน้า "ยังไม่ได้ทำ" ทั้งที่ของมีแล้ว = คนเชื่อว่าเรายังทำไม่เสร็จ */}
            <Link href="/core/packing" className="text-[#337ab7] hover:underline">แพ็คสินค้า</Link>
            {!เหมือนZORT && <>{' | '}<span className="text-gray-400">อ่านจากคลังของเราเอง ไม่ได้ยิง ZORT</span></>}
            {/* 🎯 โหมดเหมือน ZORT: ZORT เขียนแค่ "จำนวน N รายการ, มูลค่า… | แพ็คสินค้า" ⇒ ของที่เราเติมยุบเป็น ⓘ
                ซ่อน ไม่ใช่ลบ — ข้อความเต็มอยู่ใน title · ⚠️ "ยอดเป็นของทั้งช่วงวัน" ไม่ยุบ (เตือนตัวเลขคนละขอบเขต กฎข้อ 4) */}
            {เหมือนZORT && data && (
              <span className="text-gray-400 cursor-help" data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37" title={[
                typeof เงิน.ยังไม่จ่าย === 'number' && เงิน.ยังไม่จ่าย > 0 ? `ยังไม่จ่ายอีก ${เงิน.ยังไม่จ่าย.toLocaleString('th-TH', { maximumFractionDigits: 2 })} บาท` : '',
                เงิน.ที่มา === 'status' ? 'นับจากคอลัมน์สถานะใบ ไม่ใช่สถานะชำระเงิน — ท่อรุ่นนี้ยังไม่ส่งของที่ถูก' : '',
                voided && toneOfStatus(status) !== 'red' ? `รวมใบยกเลิก ${voided.orders.toLocaleString('th-TH')} ใบ ${fmtMoney(voided.amount)}` : '',
                'อ่านจากคลังของเราเอง ไม่ได้ยิง ZORT',
              ].filter(Boolean).join('\n')}>{' '}ⓘ</span>
            )}
          </>
        }
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" ตรงนี้เอาออก 16 ต.ค. 2569 — ZORT ไม่มี (มีแค่ปุ่มวงกลมมุมขวาแถบแท็บ ซึ่งเรามีแล้ว) */}
            {/* ⚠️ สามปุ่มนี้ลอกจาก ZORT — "สร้างอย่างง่าย" ของเขาคือเปิดบิลเร็ว
                ซึ่งตรงกับจอขายหน้าร้านของเราพอดี จึงพาไปที่นั่นจริง ๆ
                ส่วนอีกสองปุ่มพาไปหน้าที่บอกว่ายังไม่ได้ทำ — เหมือนในผัง แต่กดแล้วไม่โกหก */}
            <ImportButton kind="sale" />
            {/* ชี้หน้าจริงตั้งแต่ 14 ก.ย. 2569 — ปุ่มส่งจริงในหน้านั้นยังปิดอยู่ แต่ซ้อมได้เต็มที่
                ซึ่งต่างจาก "ยังไม่ได้ทำ" คนละเรื่อง */}
            <Link href="/core/sales/new"
              className={HEAD_BTN}
              style={{ background: '#4165ed' }}>
              สร้าง
            </Link>
            <Link href="/core/pos"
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
        placeholder="เลขรายการขาย ชื่อลูกค้า ช่องทางการขาย และอื่นๆ"
        /* 🧭 โหมด ค้นหาขั้นสูง (แว่น) ของ ZORT: ลิงก์อยู่ข้างช่องค้น แทนปุ่มตัวกรองท้ายแถว */
        /* 🧭 อ่าน DOM /Sell/list 1 ธ.ค. 2569 (REA ev_8c9d5ad5): ZORT กลับมามีปุ่ม โหมด [กรวย][แว่น] ท้ายแถว — ไม่มีลิงก์ค้นหาขั้นสูงข้างช่องค้นแล้ว */
        /* 🧭 ภาพ ZORT /Sell/list 21 ธ.ค. 2569 (ส้มถ่าย x_sell2/s00): ลิงก์ "ค้นหาขั้นสูง" กลับมาอยู่ข้างช่องค้น · ปุ่ม โหมด [กรวย][แว่น] ไม่มีแล้ว */
        advanced={เหมือนZORT ? (
          <button type="button" onClick={() => เปิดแผง('ขั้นสูง')} aria-expanded={advOpen && โหมดแผง === 'ขั้นสูง'}
            className="font-['Kanit',sans-serif] text-[12px] text-[#4165ed] hover:underline ml-[18px] whitespace-nowrap">ค้นหาขั้นสูง</button>
        ) : undefined}
        /* 🔴 เดิมลิงก์ตรงนี้เขียนว่า "ค้นหา" และกดแล้วแค่โหลดซ้ำ — ผัง ZORT ตรงนี้คือ "ค้นหาขั้นสูง"
           ⇒ ตอนนี้กดแล้วกางแผงช่วงวันที่จริง (ท่อรับ from/to) ไม่ใช่ลิงก์ประดับ */
        /* 🔴 ผัง ZORT จอนี้ไม่มีลิงก์ "ค้นหาขั้นสูง" ข้างช่องค้น — มีปุ่ม "ตัวกรอง" ต่อท้ายตัวเลือกช่วงวัน
           (แถว: แสดง [วันที่] [ย้อนหลัง 3 เดือน] [ตัวกรอง] · อ่านปุ่ม+พิกัด 16 ต.ค. 2569) ⇒ ย้ายไปท้ายแถวขวา */
        right={
          <>
            <span className={ป้ายแสดง}>แสดง</span>
            {/* 🔗 สองตัวเลือกห่อเป็นก้อนเดียว — ZORT วางติดกันใช้ขอบร่วม (ช่องว่างของแถวจะแยกมันออกจากกัน) */}
            <span className="inline-flex items-center">
            {/* 📅 ชนิดวันที่ — โชว์เมื่อท่อประกาศ dateTypesSupported เท่านั้น (ท่อเก่า ⇒ ไม่มี dropdown · คิดจากวันที่ของใบ)
                ยิงดู 16 ต.ค. 2569: order/ship ตอบ 200 · payment ตอบ 400 พร้อมเหตุ ⇒ ตัวเลือกปิด เหตุจาก dateTypesUnavailable */}
            {Array.isArray(data?.dateTypesSupported) && (
              <select
                value={ชนิดวัน}
                onChange={(e) => {
                  const v = e.target.value === 'ship' ? 'ship' : 'order'
                  setชนิดวัน(v); load(0, { dateType: v })
                }}
                className={คลาสวันซ้าย('max-w-[110px]')} style={ลูกศรวัน}
              >
                <option value="order">วันที่</option>
                <option value="payment" disabled title={data?.dateTypesUnavailable?.payment ?? 'ท่อยังไม่รองรับ (ยิงดู 16 ต.ค. 2569: ตอบ 400)'}>
                  วันที่ชำระเงิน (ยังทำไม่ได้)
                </option>
                {data?.dateTypesSupported?.includes('ship') && <option value="ship">วันส่งสินค้า</option>}
              </select>
            )}
            <select
              value={ช่วงปฏิทิน || String(days)}
              onChange={(e) => {
                const v = e.target.value
                const ช่วง = ช่วงปฏิทินไทย(v)
                if (ช่วง) {
                  /* 🔑 ช่วงปฏิทิน = ส่ง from/to ตรง ๆ · และต้อง **ล้างโหมดย้อนหลัง** ออกจากจอด้วย
                     ไม่งั้นกล่องวันที่ข้างล่างจะยังโชว์ค่าของโหมดก่อนหน้า = จอบอกสองเรื่องพร้อมกัน */
                  setช่วงปฏิทิน(v as ชนิดช่วงปฏิทิน)
                  setAdvFrom(ช่วง.ตั้งแต่); setAdvTo(ช่วง.ถึง)
                  load(0, { from: ช่วง.ตั้งแต่, to: ช่วง.ถึง })
                  return
                }
                const d = Number(v)
                setช่วงปฏิทิน(''); setAdvFrom(''); setAdvTo('')
                setDays(d); load(0, { days: d, from: '', to: '' })
              }}
              className={คลาสวันขวา('max-w-[150px]', Array.isArray(data?.dateTypesSupported))} style={ลูกศรวัน}
            >
              {ช่วงปฏิทินทั้งหมด.map((r) => <option key={r.ค่า} value={r.ค่า}>{r.label}</option>)}
              {RANGES.map((r) => <option key={r.days} value={r.days}>{r.label}</option>)}
            </select>
            </span>
            <AdvancedSearchLink open={advOpen && (!เหมือนZORT || โหมดแผง === 'กรอง')} onToggle={() => (เหมือนZORT ? เปิดแผง('กรอง') : setAdvOpen((v) => !v))} แบบ="ปุ่มตัวกรอง" />
            {/* ร้าน/ช่องทาง ZORT ไม่มีในแถวนี้ (บัญชีเดียว · ช่องทางอยู่ในตัวกรอง) — ของเรารวมสองบัญชี จึงต้องมี
                วางต่อท้ายหลังปุ่มตัวกรอง ให้ลำดับต้นแถวตรงกับ ZORT */}
            {/* ⚠️ ชื่อร้านมาจากบัญชี ZORT สองบัญชีของร้าน — z1 คือบริษัทที่ขายบนเว็บ
                z2 คือบัญชีที่สอง ซึ่งตอนนี้เป็นเครื่องคิดเงินหน้าร้านล้วน
                (เลิกขายออนไลน์ 22 ก.พ. 2569 — ฝั่งท่อไล่วันจริงยืนยันแล้ว) */}
            {!เหมือนZORT && ตัวเลือกร้านช่องทาง}
          </>
        }
      />

      {/* 🔍 แผงค้นหาขั้นสูง — ใช้ตัวประกอบร่วม
          ⚠️ ท่อ list=orders รับ from/to จริง ⇒ ช่วงวันที่กำหนดเองกรองที่เซิร์ฟเวอร์ */}
      {แผงตัวกรอง}
      <AdvancedSearch
        open={advOpen && !(เหมือนZORT && โหมดแผง === 'กรอง')}
        /* 🔍 ช่องทั้งหมดนี้ **ท่อกรองที่เซิร์ฟเวอร์จริง** — ยิงยืนยันเองแล้วทุกช่องก่อนใส่
           (กฎข้อ ① ของแผงนี้: ห้ามใส่ช่องที่กรอกแล้วไม่มีผล) */
        /* 🧭 **เรียงตามแผง `.search-advance` ของ ZORT `/Sell/list`** (อ่าน DOM สด 19 ต.ค. 2569 21:20 ไม่คลิก:
             ช่องข้อความ → ติ๊ก COD/ซ่อน → ลูกค้า/เบอร์/อีเมล/จัดส่ง → 10 สถานะ → ชำระเงิน → 6 คู่วันท้ายสุด)
           ช่องที่ท่อยังกรองไม่ได้ **วาดไว้ตำแหน่งเดียวกับ ZORT แต่ปิด** (`ปิดไว้`) พร้อมเหตุใน notAvailable ข้างล่าง
           — CEO สั่ง "อย่าทำปุ่มหลอก ใส่แล้วปิดไว้พร้อมเหตุผลบนจอ" · ช่องปิดไม่ส่งค่าอะไรไปท่อ */
        fields={ช่องในแผง}
        notAvailable={[
          /* 🔴 เหตุของช่องที่ปิดไว้ข้างบน — ต้องเห็นบนจอ ไม่ใช่แค่ใน title (คนบนมือถือชี้ค้างไม่ได้) */
          {
            what: 'อ้างอิง · เบอร์โทรศัพท์ · อีเมลลูกค้า',
            why: ท่อไม่รับช่องนี้,
          },
          {
            what: 'วันที่ชำระเงิน · วันที่โอนสินค้า · วันที่สร้าง · วันที่อัพเดท',
            why: วันชนิดอื่นยังไม่มี,
          },
          {
            what: 'ชำระบางส่วน',
            why: 'ZORT มีติ๊ก ชำระบางส่วน แยกจาก ชำระครบ — กระจกเก็บสถานะชำระเงินแค่ Paid / Pending / Voided ⇒ แยกใบที่จ่ายบางส่วนไม่ได้',
          },
          ...(['serial', 'agent'] as const).filter((k) => ท่อยังไม่รู้จัก(k)).map((k) => ({ what: ADV_TH[k], why: เหตุที่ท่อยังไม่กรอง[k] })),
          {
            what: 'ใบที่ยังไม่รู้คลัง',
            why: 'ใบก่อน 1 ก.ย. 2569 ส่วนหนึ่งท่อยังไม่ได้เก็บรหัสคลัง ⇒ เลือกคลังไหนก็ไม่ขึ้น (วัด 17 ก.ย. 2569: ช่วง 1 ส.ค.–16 ก.ย. มี 40 ใบ) · ยังเลือก "ไม่รู้คลัง" ไม่ได้',
          },
          {
            what: 'สถานะรายการ 10 ค่าแบบ ZORT',
            why: 'กระจกมีสถานะจริงแค่ 5 ค่า และยังไม่มีใครพิสูจน์การจับคู่กับ 10 ค่าของ ZORT ⇒ ทำเป็น 10 ตัวเลือกจะได้ตัวเลือกที่กดแล้วไม่มีวันเจอของ',
          },
          /* 🔄 **เพิ่มสองช่องนี้ 4 ต.ค. 2569** — อ่านแผง `#searchFilter` ของ `/Sell/list` จาก DOM สด
             (ไม่คลิก · แผงอยู่ใน DOM อยู่แล้ว) ได้ช่องจริง 31 ช่อง · รายการเดิมของเราครอบไว้เกือบครบ
             แต่ **ตกสองช่องนี้ไป** ⇒ ช่องที่ไม่ถูกเอ่ยถึงจะถูกอ่านว่า "เทียบแล้วไม่มีอะไรขาด" */
          {
            what: 'ประเภทค่าขนส่ง (Direct Payment / Logistic Point)',
            why: เหตุประเภทค่าขนส่ง,
          },
          {
            what: 'แสดงรายการที่ถูกซ่อน',
            why: 'ZORT มีติ๊ก `checkshowarchive` (ตัวเดียวกับจอใบเสนอราคา) — กระจกของเราไม่ได้เก็บธง "ถูกซ่อน" ของ ZORT ⇒ แยกใบที่ถูกซ่อนออกจากใบปกติไม่ได้ · ⚠️ แปลว่าตัวนับของเรา**อาจรวมใบที่ ZORT ซ่อนไว้** โดยที่จอเราไม่มีทางบอกได้',
          },
        ]}
        onApply={() => load(0)}
        onClear={ล้างตัวกรอง}
        canClear={!!advFrom || !!advTo || !!status || advParams().length > 0}
        applyLabel="ค้นหาตามช่วงนี้"
        serverFiltered="ช่วงวันที่ · ร้าน · ช่องทาง · สถานะ · คำค้นหา · สถานะชำระเงิน · COD · สินค้า · ช่องทางจัดส่ง · วันส่งสินค้า · ช่วงมูลค่า · หมายเลขรายการ · ชื่อลูกค้า · Tag · ผู้สร้าง · คลัง"
        extraNote={<>
          {/* 🎯 โหมดเหมือน ZORT: แถวกรองของ ZORT มีแค่ แสดง [วันที่][ช่วง][ตัวกรอง] — ร้าน/ช่องทางของเราย้ายมาอยู่ในแผงตัวกรอง
              (เปลี่ยนแล้วมีผลทันทีเหมือนเดิม · ร้านที่เลือกอยู่บอกในบรรทัด "ค้นหา:" เสมอ) */}
          {เหมือนZORT && <div className="flex flex-wrap items-center gap-2 mb-2">ร้าน / ช่องทาง: {ตัวเลือกร้านช่องทาง}</div>}
          ใส่ช่องเดียวก็ได้ — อีกข้างจะใช้ค่าจากตัวเลือก &ldquo;แสดง N วัน&rdquo;
          {/* 💾 ติ๊กจำตัวกรอง — ลอกจาก ZORT (remember_filter) · ไฟเขียวจาก CEO 15 ก.ย. 2569 */}
          <br />
          <label className="inline-flex items-center gap-1.5 mt-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => สลับจำ(e.target.checked)}
            />
            <span>จำตัวกรองไว้ในเครื่องนี้</span>
          </label>
          {' '}<span className="text-gray-400">
            — จำเฉพาะ<b>ตัวเลือก</b> (ช่วงวัน · ร้าน · ช่องทาง · สถานะ)
            {' '}<b>ไม่จำคำค้นหา</b> เพราะคำที่ค้างจากคราวก่อนจะทำให้เห็นรายการน้อยกว่าจริง
            {' '}· เก็บไว้ในเครื่องนี้เท่านั้น ไม่ได้ส่งขึ้นเซิร์ฟเวอร์
          </span>
        </>}
      />

      {/* 🔴 **ใช้ของที่จำไว้ต้องประกาศ** — ไม่งั้นคนเปิดจอมาเห็นรายการน้อยกว่าจริงแล้วไม่รู้ว่าทำไม */}
      {restored.length > 0 && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2 mb-3 leading-relaxed">
          💾 <b>กำลังใช้ตัวกรองที่จำไว้จากครั้งก่อน</b> — {restored.join(' · ')}
          {' · '}
          <button
            type="button"
            onClick={() => {
              clearFilter(MEMO_KEY); setRemember(false); setRestored([])
              setDays(DEFAULT_DAYS); setStore(''); setChannel(''); setStatus('')
              setAdvFrom(''); setAdvTo('')
              load(0, { days: DEFAULT_DAYS, store: '', channel: '', status: '', from: '', to: '' })
            }}
            className="ml-2 underline text-amber-900 hover:text-amber-700"
          >
            ล้างตัวกรองที่จำไว้
          </button>
        </div>
      )}

      {data && (
        <div className={เหมือนZORT ? 'text-[12.5px] text-gray-500 mb-0 leading-[22px] xl:h-[32px]' : 'text-[12.5px] text-gray-500 mb-3'}>
          {/* ZORT เขียนวันแบบ 1/6/2569–2/9/2569 ไม่ใช่ ISO — ตรงนี้คือบรรทัดเดียวกันของเขา
              📐 โหมดเหมือน ZORT (ภาพ /Sell/list 19 ต.ค. 2569): Kanit 18 สีเข้ม "ค้นหา: วันที่:…" · นิยามวันย้ายเข้า ⓘ */}
          {/* 📏 วัด DOM ZORT 20 ต.ค. 2569: span.font-kanit 16px #3e3e3e · แว่นเส้นสีเทา · ข้อความ "ค้นหา:  วันที่:1/7/2569-20/10/2569" (ไม่มีช่องรอบขีด) */}
          {เหมือนZORT
            ? <span className="inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[16px] text-[#3e3e3e]">
                <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="#adb5bd" strokeWidth="1.4"><circle cx="7" cy="7" r="5.5" /><path d="M11 11l4 4" strokeLinecap="round" /></svg>
                ค้นหา:&nbsp; วันที่:{thaiShort(data.from)}-{thaiShort(data.to)}
              </span>
            : <span>🔍 ค้นหา: วันที่ {thaiShort(data.from)} – {thaiShort(data.to)}</span>}
          {/* 🔑 **เลขที่ขึ้นกับนิยาม ต้องพิมพ์นิยามไว้ข้างเลข** (กติกาฝั่งท่อ 14 ต.ค. 2569)
                 ZORT ให้เลือกได้ว่าช่วงวันใช้กับวันไหน (วันที่ · วันที่ชำระเงิน · วันส่งสินค้า · วันที่โอนสินค้า)
                 ของเรามีแบบเดียว ⇒ ถ้าไม่เขียนไว้ คนจะอ่านเลข "เดือนนี้" เป็น "เงินเข้าเดือนนี้" ซึ่งคนละเลข
                 ⇒ วันที่ท่อรองรับหลายแบบ ป้ายนี้จะกลายเป็นตัวบอกค่าที่เลือกอยู่ โดยไม่ต้องรื้อ */}
          {/* 📅 อ่านจากสิ่งที่ท่อบอกว่าใช้จริง (`applied.dateType`) ไม่ใช่จากค่าที่จอส่งไป */}
          {เหมือนZORT
            ? <span className="text-[14px] text-gray-400 cursor-help" title={`คิดจาก${(data.applied as { dateType?: string } | null | undefined)?.dateType === 'ship' ? 'วันส่งสินค้า' : 'วันที่ของใบ'} (ไม่ใช่วันที่ชำระเงิน)`}> ⓘ</span>
            : <>{' · '}<span className="text-gray-400">คิดจาก <b className="text-gray-500">{
            (data.applied as { dateType?: string } | null | undefined)?.dateType === 'ship' ? 'วันส่งสินค้า' : 'วันที่ของใบ'
          }</b> (ไม่ใช่วันที่ชำระเงิน)</span></>}
          {/* 🔴 **เขียนจากสิ่งที่ท่อบอกว่าใช้จริง ไม่ใช่จากสิ่งที่จอส่งไป**
                 ถ้าวันหนึ่งท่อเลิกรองรับช่องไหน จอจะเงียบทันทีแทนที่จะโกหกว่ากรองให้แล้ว */}
          {data.advancedFilters && Object.entries(data.advancedFilters).some(([, v]) => v) && (
            <span className="text-violet-700">
              {' · '}🔍 ขั้นสูงที่ใช้จริง:{' '}
              {Object.entries(data.advancedFilters)
                .filter(([, v]) => v)
                .map(([k, v]) => `${ADV_TH[k] ?? k} ${v}`)
                .join(' · ')}
            </span>
          )}
          {/* ส่งไปแล้วแต่ท่อไม่ได้ใช้ = ต้องฟ้อง ไม่ใช่ปล่อยให้คนเชื่อว่ากรองแล้ว */}
          {data.advancedFilters && (() => {
            const ที่ท่อไม่ได้ใช้ = advParams()
              .filter(([k]) => !data.advancedFilters?.[ADV_KEY[k] ?? k])
              .map(([k]) => k)
            if (!ที่ท่อไม่ได้ใช้.length) return null
            return (
              <span className="block text-amber-800 mt-0.5">
                ⚠️ มีเงื่อนไขขั้นสูงที่ส่งไปแล้ว <b>ท่อไม่ได้ใช้กรอง</b> — ตัวเลขที่เห็นจึงกว้างกว่าที่ตั้งไว้
                {/* 🔴 **เหตุต้องมาเป็นรายช่อง** — ป้ายรวมทำให้คนรอ `agent` ไปตลอดกาล
                       ทั้งที่ของนั้นไม่มีเส้นให้ดึงตั้งแต่ต้น (ไม่ใช่คิวงานที่ยังไม่ถึง) */}
                {ที่ท่อไม่ได้ใช้.map((k) => (
                  <span key={k} className="block pl-5">
                    · <b>{ADV_TH[ADV_KEY[k] ?? k] ?? k}</b>:{' '}
                    {เหตุที่ท่อยังไม่กรอง[k] ?? 'ท่อรุ่นนี้ยังไม่ประกาศช่องนี้ — ยังไม่รู้เหตุ (ไม่เดาแทน)'}
                  </span>
                ))}
              </span>
            )
          })()}
          {/* ⚠️ เลขทุกตัวบนจอนี้ต้องบอกว่ามาจากกี่ร้าน — ชื่อช่องทางซ้ำกันข้ามร้านได้ */}
          {/* โหมดเหมือน ZORT: บอกร้านบนจอเฉพาะเมื่อกรองร้านเดียว · รวมทุกร้านเป็นค่าตั้งต้น */}
          {(!เหมือนZORT || store === 'z1' || store === 'z2') && <span data-zone-ink="1" data-zone="ฟีเจอร์เสริมของเรา: ร้าน/เวลาข้อมูลท้ายบรรทัดค้นหา (กติกา CEO 02:37)">{' '}· ร้าน {store === 'z1' ? 'ร้านออนไลน์ (z1)' : store === 'z2' ? 'หน้าร้าน (z2)' : <b>รวมทั้ง 2 ร้าน</b>}</span>}
          {/* 🔴 ประโยคข้างบนพูดจาก **ตัวแปรของจอ** ไม่ใช่จากคำตอบของท่อ
              ⇒ วันที่ท่อเมิน `store` ประโยคนี้จะยังเขียนว่า "หน้าร้าน" อย่างมั่นใจ
              ยิงยืนยัน 17 ก.ย. 2569: เส้นนี้ echo `store` กลับมา และ **ไม่ส่ง/ส่ง all ⇒ `null` = ทุกร้าน**
              (ต่างจากเส้นเอกสารอื่นที่ค่าว่างแปลว่า z1) ⇒ ต้องบอก `ว่างคือ` ให้ถูก ไม่งั้นเตือนหลอก */}
          <StoreEcho ขอ={store as StoreId} ได้={data.store} ว่างคือ="ทุกร้าน" />
          {channel && ` · ช่องทาง ${channel}`}
          {/* 🔴 **เลขบนแท็บนับเฉพาะช่วงนี้ ไม่ใช่ทั้งคลัง — ต้องเขียนบอก**
              ของจริง 4 ก.ย. 2569: แท็บ "รอดำเนินการ" ขึ้น 17 (ในกรอบ 3 เดือน)
              ส่วนแถบเตือนข้างล่างพูดถึง 187 (ทั้งกระจก) ⇒ **สองเลขอยู่บนจอเดียวกัน
              คนละขอบเขต และไม่มีอะไรบอก** คนอ่านจะนึกว่าตัวเลขขัดกันเอง
              (กับดักเดียวกับ 1,926 vs 319 ของ Shopee เมื่อบ่าย — เลขคนละคำถามเอามาเทียบกัน) */}
          {!เหมือนZORT && <>{' '}· <b>เลขบนแท็บนับเฉพาะช่วงวันที่นี้</b> ไม่ใช่ทั้งคลัง</>}
          {/* 🎯 โหมดเหมือน ZORT: ZORT มีบรรทัด "ค้นหา:" บรรทัดเดียว ⇒ เวลาข้อมูลมาต่อท้ายบรรทัดนี้แทนกินอีกแถว (ตอนข้อมูลเก่าเกิน DataFreshness ยังโชว์เต็มเอง) */}
          {เหมือนZORT && <span data-zone-ink="1" data-zone="ฟีเจอร์เสริมของเรา: ร้าน/เวลาข้อมูลท้ายบรรทัดค้นหา (กติกา CEO 02:37)">{' · '}<DataFreshness freshness={data?.freshness} everyMinutes={60} scheduleNote="นาทีที่ 13" /></span>}
        </div>
      )}

      {/* 🔴 เลขบนแท็บมาจากกระจก ซึ่งอาจค้างสถานะเก่า — ฝั่งท่อกำลังตรวจ (4 ก.ย. 2569)
          จอไม่รู้จักเนื้อหาปัญหา อ่านข้อความจากท่อล้วน ๆ ⇒ ยืนยันเสร็จเมื่อไหร่ จอหยุดเตือนเอง */}
      {/* วางไว้เหนือแถบเตือน เพราะ "ข้อมูลเก่า" ต้องรู้ก่อนอ่านเลขทุกตัวบนจอ */}
      {/* 🔴 **ตารางนี้ผูกกับ cron ของท่อโดยตรง** — ท่อลด core-sync จาก `13,43` เหลือ `13` (ทุกชั่วโมง)
          เมื่อ 18 ก.ย. 2569 ⇒ ถ้าไม่ส่งค่าใหม่ จอจะใช้ค่าตั้งต้น 30 นาที แล้ว
          ① เขียนตารางที่ไม่มีอยู่จริง ("นาทีที่ 13 และ 43")
          ② เตือนเร็วเกินจริง (เกณฑ์ = รอบ × 3 + 10 ⇒ 100 นาที ทั้งที่รอบจริงห่างกัน 60 นาที)
          ⇒ ส่งค่าจริงเข้าไป · ด่าน check-cron-table จับเฉพาะตารางบนจองานตามเวลา **ไม่ครอบจุดนี้** */}
      {!เหมือนZORT && <DataFreshness freshness={data?.freshness} everyMinutes={60} scheduleNote="นาทีที่ 13" />}

      <DataUnreliableBanner reason={data?.statusUnreliable} what="ตัวเลขบนแท็บสถานะ" />

      {error && <ErrorBox title="ดึงรายการขายไม่ได้">{error}</ErrorBox>}
      {loading && !data && <LoadingState />}
      {/* ⚠️ สถานะที่สาม (ท่อตอบ 200 + ช่อง `skip`) ต้องเป็น **เหลือง** และคุมสไตล์จาก ErrorBox ที่เดียว
          เดิมเป็นกล่องขาว/เทา ⇒ อ่านเหมือนข้อความประกอบ ไม่ใช่สถานะของจอ (แก้ยกชุด 16 ก.ย. 2569) */}
      {data?.skip && <ErrorBox>{SKIP + data.skip}</ErrorBox>}

      {data && !data.skip && (
        <>
          {/* ผัง ZORT (ภาพ 01): ปุ่มรีเฟรชวงกลมมุมขวาแถบแท็บ — ชั้นแถบแท็บ จุดบอดประจำ (จอที่ 5) */}
          {/* 📐 โหมดเหมือน ZORT (ภาพ /Quotation/list · /Sell/list 19 ต.ค. 2569): แถบแท็บอยู่บนการ์ดขาวเดียวกับตาราง ไม่มีช่องซ้าย (วัด DOM: ระยะเยื้องมาจากช่องในของปุ่มแท็บเอง) (ใบเสนอราคา 29.0 → 15.2) */}
          <div className={เหมือนZORT ? 'flex items-center justify-between gap-3 bg-white pr-5 -mb-[2px] relative' : 'flex items-end justify-between gap-3'}>
            {/* 31 ธ.ค. c16 แถว 21 (ส้ม s0100): ZORT = "จัดส่งด่วน (0) ⓘ" · ท่อไม่มีมิติจัดส่งด่วน (lib/sales-tabs.ts) ⇒ ห้ามแต่งเลข
                ตัวนับเป็น "(–)" = ไม่รู้ · ⓘ วงกลมเทาต่อท้ายแท็บ กดแล้วบอกเหตุ (ไม่แตะ Tabs กลาง) */}
            <div className={เหมือนZORT ? 'flex items-center min-w-0' : 'contents'}>
            <Tabs
              /* 📐 โหมดเหมือน ZORT: ZORT ไม่มีแท็บ Returned/ยกเลิก (ใบเหล่านั้นอยู่ใน ทั้งหมด) แต่มี 'จัดส่งด่วน' ⓘ
                 ⇒ ซ่อนสองแท็บของเรา (ยกเว้นกำลังเลือกอยู่) · จัดส่งด่วน วาดไว้แต่กดไม่ได้ เพราะ API ไม่มีข้อมูลจัดส่งด่วน */
              tabs={เหมือนZORT
                ? [...tabs.filter((t) => !['Returned', 'Voided'].includes(t.id) || t.id === แท็บที่เลือก),
                   { id: '__urgent', label: 'จัดส่งด่วน (–)', ปิดไว้: 'API ของ ZORT ไม่ส่งข้อมูลจัดส่งด่วน — ดูที่ ZORT' }]
                : tabs}
              active={แท็บที่เลือก}
              /* 🔑 เลือกได้ทีละมิติ — กดแท็บไหนก็ล้างอีกมิติทิ้ง (ผังเดียวกับ ZORT)
                 ⚠️ ส่งค่าแทนที่ไปกับ `load` ทั้งสองช่อง ไม่พึ่ง state ที่เพิ่ง set
                    (`setFPay` มีผลรอบเรนเดอร์ถัดไป ⇒ ถ้าพึ่ง state จะยิงด้วยตัวกรองของรอบก่อน) */
              onChange={(id) => {
                if (id.startsWith('pay:')) {
                  const v = id.slice(4)
                  setStatus(''); setFPay(v); load(0, { status: '', payStatus: v })
                } else {
                  setFPay(''); setStatus(id); load(0, { status: id, payStatus: '' })
                }
              }}
            />
            {เหมือนZORT && (
              <span role="button" tabIndex={0} aria-label="จัดส่งด่วน: ทำไมไม่มีตัวเลข"
                title="จัดส่งด่วน: API ของ ZORT ไม่ส่งข้อมูลจัดส่งด่วน — ตัวนับจึงเป็น (–) ดูยอดจริงที่ ZORT"
                onClick={() => alert('จัดส่งด่วน: API ของ ZORT ไม่ส่งข้อมูลจัดส่งด่วน — ตัวนับจึงเป็น (–) ดูยอดจริงที่ ZORT')}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alert('จัดส่งด่วน: API ของ ZORT ไม่ส่งข้อมูลจัดส่งด่วน — ตัวนับจึงเป็น (–) ดูยอดจริงที่ ZORT') } }}
                className="ml-[10px] relative -top-px shrink-0 grid place-items-center w-[16px] h-[16px] rounded-full bg-[#adb5bd] text-white text-[11px] font-bold leading-none font-['Lato',sans-serif] cursor-help select-none">i</span>
            )}
            </div>
            {เหมือนZORT && หมายเหตุแท็บ.length > 0 && (
              /* 📱 กดเปิดอ่านได้ (เดิมอ่านได้แค่ hover — มือถือเปิดไม่ได้ · ผิดกฎคำเตือนห้ามซ่อนใน hover) */
              <details className="relative text-[11.5px] text-gray-400 shrink-0">
                <summary className="cursor-pointer select-none list-none" data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37">ⓘ หมายเหตุ {หมายเหตุแท็บ.length} ข้อ</summary>
                <div className="absolute right-0 z-20 mt-1 w-[320px] max-w-[80vw] bg-white border border-gray-200 rounded shadow p-2.5 text-[12px] text-gray-700 space-y-1.5">
                  {หมายเหตุแท็บ.map((t) => <p key={t}>{t}</p>)}
                </div>
              </details>
            )}
            <button onClick={() => load(0)} disabled={loading} aria-label="โหลดใหม่" title="โหลดใหม่"
              /* 31 ธ.ค. c13 ภาพ v0020/z21: ปุ่ม ZORT 26×22 ขอบ #adb5bd ไอคอนลูกศรวน (ไอคอน ไม่ใช่ตัวอักษร) ขวาสุด x1375 = ห่างขอบการ์ด 20 (pr-5) · ของเรา ⟳ ตัวอักษร ขอบจาง สูง 24 ห่าง 17 */
              className={`${เหมือนZORT ? 'w-[26px] h-[22px] text-[13px] border-[#adb5bd] text-[#555] ' : 'mb-2 w-7 h-7 border-gray-300 text-gray-500 '}shrink-0 grid place-items-center rounded border
                bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed`}>
              {loading ? '⏳' : เหมือนZORT
                ? <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M10 6a4 4 0 1 1-1.2-2.85" /><path d="M9.6 1.2v2.4H7.2" strokeLinejoin="round" /></svg>
                : '⟳'}
            </button>
          </div>

          {/* 🔴 **สามเรื่องที่ต้องพูดออกมาที่แถบแท็บ ไม่ใช่ปล่อยให้คนอ่านเอาเอง**
              ทุกบรรทัดผูกกับเงื่อนไขของตัวเอง ⇒ วันที่ท่อส่งของมาครบ บรรทัดนั้นหายไปเอง
              (ข้อความที่ต้องรอคนมาถอด คือข้อความที่จะค้าง) */}
          {!ตัวนับสถานะเชื่อได้ && (
            <p className="mt-1 text-[11.5px] text-amber-800">
              ⚠️ <b>ซ่อนตัวเลขในวงเล็บของแท็บสถานะไว้</b> เพราะกำลังกรองด้วย<b>สถานะชำระเงิน</b> อยู่
              และท่อรุ่นที่วิ่งตอนนี้คิดตัวนับแท็บ<b>จากกองที่กรองแล้ว</b>
              <span className="block text-amber-700/80">
                ⇒ ถ้าโชว์ไว้ แท็บอย่าง “ยกเลิก” จะอ่านว่า <b>(0)</b> ทั้งที่มีของอยู่จริง ·
                เลขในวงเล็บคือคำสัญญา จึงเลือก<b>ไม่รู้</b> แทนเลขที่ชวนให้เชื่อผิด ·
                ขอ <code>byPayStatus</code> + <code>tabBase</code> จากฝั่งท่อไว้แล้ว (14 ต.ค. 2569)
              </span>
            </p>
          )}
          {typeof tabs.find((t) => t.id === `${คำนำหน้าแท็บชำระเงิน}${แท็บชำระเงินของZORT}`)?.count !== 'number' && (
            <p className="mt-1 text-[11.5px] text-gray-600">
              📌 แท็บ <b>{zortWord(PAY_STATUS, แท็บชำระเงินของZORT).text}</b> ยัง<b>ไม่มีตัวเลขในวงเล็บ</b> —
              ท่อยังไม่ส่ง <code>byPayStatus</code> ⇒ <b>กดได้ปกติ</b> (กรองด้วย <code>paystatus</code> ซึ่งท่อรับอยู่แล้ว)
              แต่เรายัง<b>บอกจำนวนไม่ได้</b> · <b>ไม่รู้ ≠ 0</b>
            </p>
          )}
          {ไม่มีแท็บตรง && (
            <p className="mt-1 text-[11.5px] text-gray-600">
              📌 <b>ไม่มีแท็บไหนไฮไลต์</b> เพราะตอนนี้กรองด้วย
              {status && fPay ? <> <b>สถานะ</b> และ <b>สถานะชำระเงิน</b> พร้อมกัน</>
                             : <> <b>สถานะชำระเงิน</b> ค่าที่ไม่มีแท็บของตัวเอง</>}
              {' '}— แถบแท็บเลือกได้ทีละมิติ · ดูตัวกรองที่ใช้อยู่จริงได้จากชิปด้านบน
            </p>
          )}

          {/* 🔴 ของที่ตัวอ่านเงินคิดได้ **ต้องมีคนได้ยิน** — คิดแล้วไม่โชว์ = ข้อมูลตาย
              (ใบ: ไม่มีใครพังไม่ได้แปลว่าปลอดภัย แปลว่าช่องนั้นตาย) */}
          {เงิน.ค่าที่ยังไม่จัดกอง.length > 0 && (
            <p className="mt-1 text-[11.5px] text-amber-800">
              ⚠️ ท่อส่งสถานะชำระเงินที่จอ<b>ยังไม่รู้ว่าควรนับเป็นได้เงินหรือยังไม่ได้เงิน</b>:{' '}
              <b>{เงิน.ค่าที่ยังไม่จัดกอง.join(' · ')}</b>
              <span className="block text-amber-700/80">
                ⇒ เงินของกองนี้<b>ไม่ได้อยู่ในทั้งสองตัวเลขข้างบน</b> · ต้องถาม ZORT ว่าหมายถึงอะไรก่อน
                แล้วค่อยเติมกติกา (เดาแล้วใส่ = ตัวเลขเงินผิดโดยไม่มีอะไรฟ้อง)
              </span>
            </p>
          )}
          {/* ℹ️ ค่าที่จัดกองไม่ได้ซึ่ง **อยู่นอกช่วงที่เลือก** — เทา ไม่ใช่คำเตือน
              ⇒ ตอบคำถาม "ขยายช่วงวันแล้วจะเจอไหม" · โชว์เฉพาะตอนในช่วงนี้ไม่มี
                 (ถ้าในช่วงมีอยู่แล้ว กล่องเหลืองข้างบนพูดไปแล้ว ⇒ พูดซ้ำ = เสียงหอน) */}
          {!เหมือนZORT && เงิน.ค่าที่ยังไม่จัดกอง.length === 0
            && (เงิน.ค่าที่ยังไม่จัดกองทั้งฐาน?.length ?? 0) > 0 && (
            <p className="mt-1 text-[11.5px] text-gray-500">
              ℹ️ ฐานข้อมูลมีสถานะชำระเงินที่จอยังจัดกองไม่ได้อยู่{' '}
              <b>{เงิน.ค่าที่ยังไม่จัดกองทั้งฐาน!.join(' · ')}</b>{' '}
              แต่<b>ไม่มีในช่วงวันที่เลือก</b> ⇒ ขยายช่วงวันแล้วตัวเลขเงินจะมีกองที่ไม่ถูกนับ
            </p>
          )}
          {เงิน.สองแหล่งไม่ตรง && (
            <p className="mt-1 text-[11.5px] text-red-700">
              🔴 <b>ยอดเงินจากสองแหล่งของท่อไม่ตรงกัน</b> — {เงิน.สองแหล่งไม่ตรง}
              <span className="block text-red-600/80">
                ⇒ อย่าเชื่อตัวเลขเงินบนหัวจอรอบนี้ · แจ้งฝั่งท่อ (ก้อนแยกกับยอดรวมต้องคิดจากฐานเดียวกัน)
              </span>
            </p>
          )}

          {/* 🔴 **ทางสำรองของรายชื่อแท็บต้องประกาศตัว** (เพิ่ม 14 ต.ค. 2569 · ฝั่งท่อชี้)
              เดิมเดินเงียบ ⇒ วันที่ท่ออ่านสารบัญไม่ได้ **แท็บเปลี่ยนที่มาโดยไม่มีใครรู้**
              และแท็บคือสารบัญที่คนใช้ตัดสินว่า "ระบบมีของอะไรอยู่" ⇒ เงียบแล้วอ่านผิดทั้งจอ */}
          {ผลรายชื่อ.ทางสำรองเพราะ && (
            <p className="mt-1 text-[11.5px] text-amber-800">
              ⚠️ <b>รายชื่อแท็บรอบนี้ไม่ใช่สารบัญทั้งระบบ</b> — {ผลรายชื่อ.ทางสำรองเพราะ}
              <span className="block text-amber-700/80">
                ⇒ ตอนนี้ใช้<b>สถานะที่เจอในผลลัพธ์ของรอบนี้ + ที่เคยเห็นในเซสชันนี้</b>
                {' '}⇒ <b>อาจมีสถานะที่ระบบมีอยู่แต่ยังไม่โชว์เป็นแท็บ</b> · กดโหลดใหม่แล้วอาจได้ครบ
              </span>
            </p>
          )}

          {/* คำดิบที่ยังไม่มีคำไทยยืนยัน — บรรทัดนี้หายเองวันที่เติมคำลง `lib/zort-words.ts` */}
          {/* 🎯 โหมดเหมือน ZORT: สองบรรทัดหมายเหตุ (ค่าชำระเงินนอกช่วง · แท็บคำดิบ) ยุบเป็นบรรทัดเทาเดียว ข้อความเต็มใน title
              คำเตือนจริง (เงินสองแหล่งไม่ตรง · รายชื่อแท็บใช้ทางสำรอง) ไม่ยุบ */}
          {/* 🎯 โหมดเหมือน ZORT: หมายเหตุ (ค่าชำระเงินนอกช่วง · แท็บคำดิบ) ย้ายเป็น ⓘ ในแถบแท็บ (ไม่ดันตารางลง) — ข้อความเต็มใน title
              คำเตือนจริง (เงินสองแหล่งไม่ตรง · รายชื่อแท็บใช้ทางสำรอง) ไม่ยุบ */}
          {!เหมือนZORT && สถานะที่ยังไม่มีคำไทย.length > 0 && (
            <p className="mt-1 text-[11.5px] text-amber-800">
              ⚠️ แท็บ <b>{สถานะที่ยังไม่มีคำไทย.join(' · ')}</b> ยังเป็น<b>คำดิบจาก ZORT</b> —
              เรายังไม่ได้ยืนยันว่าจอ ZORT เรียกสถานะนี้เป็นไทยว่าอะไร จึง<b>ไม่เดาคำแปล</b>
              <span className="text-amber-700/80"> (คำแปลผิดบนคอลัมน์สถานะ ทำให้คนแพ็กของอ่านใบผิด)</span>
            </p>
          )}

          {/* ☑️ แถบคำสั่งของใบที่เลือก — โผล่เมื่อเลือกแล้วเท่านั้น (เหมือน ZORT)
              🔴 มีเฉพาะคำสั่งที่ **ทำได้จริง** · ที่เหลือเขียนบอกตรง ๆ ว่ายังทำไม่ได้และเพราะอะไร */}
          

          {/* 🔴 **ตัวกรองที่ท่อเมิน — ต้องบอกก่อนตาราง ไม่ใช่ต่อท้าย** (เพิ่ม 19 ก.ย. 2569)
              ของที่แรงที่สุดต้องอยู่บนสุด: คนกำลังจะอ่านตารางที่เชื่อว่ากรองแล้ว */}
          {/* ที่มาของข้อความ: ฝั่งท่ออ่านซอร์ส `listSales` ยืนยัน 19 ก.ย. 2569 ว่าเส้นนี้ใช้แค่ day/limit */}
          {ถูกเมิน.length > 0 && (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3 py-2 mb-2 leading-relaxed">
              ⚠️ <b>ตัวกรองที่เลือกไว้ ท่อไม่ได้ใช้</b> — {ถูกเมิน.join(' · ')}
              <span className="block mt-0.5">
                <b>ตารางข้างล่างคือของทั้งชุดในช่วงวันที่เลือก</b> ไม่ได้กรองตามที่เลือกไว้
              </span>
            </p>
          )}
          {ท่อยังไม่บอก && (
            <p className="text-[12.5px] text-gray-700 bg-gray-50 border border-gray-300 rounded-md px-3 py-2 mb-2 leading-relaxed">
              📌 <b>ท่อรุ่นที่วิ่งอยู่ไม่ได้บอกว่าใช้ตัวกรองไหน</b> — อย่าเพิ่งเชื่อว่าตารางถูกกรองตามที่เลือก
              <span className="block mt-0.5 text-gray-500">
                (ยังไม่รู้ ไม่ใช่ปลอดภัย · เส้นนี้จะบอกเองเมื่อฝั่งท่อปล่อยรุ่นใหม่)
              </span>
            </p>
          )}

          <SortNotApplied show={เรียงไม่ติด} />
          {/* คำอธิบายสัญลักษณ์ในช่องสถานะ — เดิมอยู่แค่ใน title ซึ่งมือถือไม่มี hover (ใบ 12:59 กวาดทั้งคลาส)
              โชว์เฉพาะสัญลักษณ์ที่มีจริงในหน้าที่เห็น — คำอธิบายของที่ไม่ได้โผล่คือเสียงรบกวน */}
          {(() => {
            const มีขนส่ง = เหมือนZORT && rows.some((r) => r.shipStatus && r.shipStatus !== '—')
            const มีไม่ยืนยัน = rows.some((r) => r.shipStatus && r.shipStatus !== '—' && r.shipStatusUnverified)
            if (!มีขนส่ง && !มีไม่ยืนยัน) return null
            return (
              <p className={`text-[11.5px] text-gray-500 mb-1.5 leading-snug ${เหมือนZORT ? 'zort-note' : ''}`}>
                {มีขนส่ง && <>🚚 = สถานะขนส่งฝั่งแพลตฟอร์ม (ชี้ที่ไอคอนเห็นคำเต็ม)</>}
                {มีขนส่ง && มีไม่ยืนยัน && <> · </>}
                {มีไม่ยืนยัน && <><span className="text-amber-600">•</span> = คำแปลสถานะยังไม่ได้ยืนยันกับเอกสารทางการ</>}
              </p>
            )
          })()}
          <TableWrap>
            {/* 📐 เพดานล่าง 1080 ⇒ **880** ตามตารางของ ZORT (เขาใส่ครบ 11 คอลัมน์ใน 880 โดยไม่ต้องเลื่อนขวา)
                   ⚠️ **แต่วัดแล้วตำแหน่งหัวคอลัมน์ไม่ขยับเลย** — `มูลค่า` ยังอยู่ที่ x=1197 ทั้งก่อนและหลัง
                   ⇒ **ตัวที่บังคับความกว้างจริงคือเนื้อในเซลล์ ไม่ใช่ `min-w`**
                      (`whitespace-nowrap` ที่หัวคอลัมน์ + ช่องว่าง `px-3` × 11 คอลัมน์ + เนื้อที่ไม่ตัดบรรทัด)
                   ⇒ ⇒ เก็บ 880 ไว้เพราะเป็นเพดานล่างที่ตรงกับต้นแบบ **แต่ห้ามอ่านว่าแก้ปัญหาแล้ว**
                   📌 งานต่อ: ทำให้เซลล์ตัดบรรทัดได้แบบ ZORT แล้ววัดซ้ำ — เป้าคือ `ชำระเงิน` ต้องอยู่ในจอ */}
            <table className="w-full min-w-[880px]">{/* ตรวจ 12:01 P2: ไม่ตรึง table-fixed (ยอดยาว/จอ 1280 ล้น) · ช่องทางกว้างตามสัดส่วน 228 (ไม่ใช่ปล่อยว่าง) — วัดจอจริงแล้ว วันที่ 66 ไม่ขยาย */}
              {/* 🔃 หัวคอลัมน์ที่ **จอ ZORT กดเรียงได้** มี tooltip บอกว่าของเรายังเรียงไม่ได้
                  (ยิงทดสอบ 16 ก.ย. 2569: ท่อเส้นนี้เมิน `sort=` ทุกค่า รวมค่ามั่ว ⇒ ทำปุ่มไว้ = ปุ่มหลอก)
                  ⚠️ ลอกไปใช้จออื่นได้เฉพาะคอลัมน์ที่ **ไปวัดจอ ZORT มาแล้วจริง ๆ** ห้ามเดา */}
              <thead className="bg-white border-b border-gray-200">
                <tr>
                  {/* 🔢 **ลำดับคอลัมน์ `#` มาก่อนช่องติ๊ก — ตามผัง ZORT** (บันทึก `เทียบ-zort.md` 5 ต.ค. 2569
                      ข้อที่เขียนว่า "ลำดับช่องติ๊ก/# สลับกัน" คือข้อนี้ · สลับให้ตรงต้นแบบ 14 ต.ค. 2569)
                      ✅ ยืนยันด้วย DOM /Sell/list 21 ต.ค. 2569: # ที่ x230 · ช่องติ๊ก x261
                      📏 โหมดเหมือน ZORT: ความกว้างคอลัมน์ตาม DOM ZORT ที่ 1280 (# 31 · ติ๊ก 22 · วันที่ 74 · รายการ 138 · ลูกค้า 162 · ช่องทาง 149
                         · บริการขนส่ง 68 · วันส่ง 83 · มูลค่า 50 · สถานะ 67 · ชำระ 75) — ค่าแนะนำ เนื้อที่ยาวกว่ายังขยายได้ */}
                  {/* 📏 โหมด ZORT: ไม่ล็อกกว้างหัวคอลัมน์ ให้ตารางจัดเองตามเนื้อแบบ ZORT (จำลองบนเว็บจริงเทียบภาพ ZORT 30 ธ.ค. VH2019: 23.5→11.6) · เดิมล็อกตาม DOM 1 ธ.ค. 25·22·66·164·152·225·92·84·63·79·93·61·40 */}
                  <th className={TH_NO} style={เหมือนZORT ? undefined : { width: 44 }}>#</th>
                  <th className={TH_CHECK} style={กว้างช่องติ๊ก(22)}>
                    <RowCheck label="เลือกทั้งหน้า"
                      checked={rows.length > 0 && picked.length === rows.length}
                      indeterminate={picked.length > 0 && picked.length < rows.length}
                      onChange={(v) => setPicked(v ? rows.map((r) => r.id) : [])} />
                  </th>
                  <th className={TH}><SortHead label="วันที่" field="date" firstDir="desc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={TH}><SortHead label="รายการ" field="number" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={TH}><SortHead label="ลูกค้า" field="customer" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={TH}><SortHead label="ช่องทาง" field="channel" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  {/* ZORT หัวนี้ตัดสองบรรทัด บริการ/ขนส่ง ในคอลัมน์ 68 ⇒ หัวตารางสูง ~63 (ของเราบรรทัดเดียว ดันคอลัมน์กว้าง 71) */}
                  <th className={เหมือนZORT ? `${TH} !whitespace-nowrap` : TH}>บริการขนส่ง</th>
                  <th className={TH}><SortHead label="วันส่งสินค้า" field="shipDate" firstDir="desc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={THR}><SortHead label="มูลค่า" field="amount" firstDir="desc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={THC}><SortHead label="สถานะ" field="status" firstDir="asc" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  <th className={THC}><SortHead label="ชำระเงิน" field="payStatus" current={เรียง} supported={รองรับเรียง} onSort={เปลี่ยนเรียง} fallbackTitle={เหตุเรียงไม่ได้} /></th>
                  {/* 31 ธ.ค. c16 (แถว 21 ภาพ s2200/z21 ตัวปิด c2c): กล่องเทาช่องนี้ ZORT x1266 กว้าง 66 (เรา 58) · ช่อง ⋮ ZORT x1350 กว้าง 38 (เรา 42)
                      ⇒ ช่องลิงก์กว้าง 82 ช่อง ⋮ 54 (กว้างรวมเท่าเดิม ตารางจัดที่เหลือเอง) */}
                  {เหมือนZORT && <th className={TH} style={{ width: 82 }} aria-label="การชำระเงินและลิงก์"></th>}
                  <th className={TH} style={{ width: เหมือนZORT ? 54 : 40 }}></th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <EmptyState cols={เหมือนZORT ? 13 : 12} icon="🧾"
                    /* 🔴 **เลขศูนย์ต้องมีขอบเขตกำกับ** — "ไม่พบใบขาย" เฉย ๆ อ่านได้ว่า "ไม่มีออเดอร์เลย"
                       ฝั่งท่อวัดเอง 19 ก.ย. 2569: `q=zzzz` ⇒ total **868 → 0** และคำตอบ**ไม่มีคีย์ `q` เลย**
                       ⇒ คนอ่านสรุปว่าไม่มีออเดอร์ ทั้งที่มี 868 ใบ · ท่อเติม `applied` ให้แล้ว (b393950)
                       🔑 **อ่านจากที่ท่อสะท้อนกลับ ไม่ใช่จากคำที่จอส่งไป** — จอรู้ว่าตัวเองพิมพ์อะไร
                          แต่ไม่รู้ว่าท่า**ใช้**คำนั้นจริงไหม (ส่งได้ ≠ มีผล) ⇒ ไม่มี `applied.q` ⇒ ไม่เขียนกำกับ */
                    title={data?.applied?.q
                      ? `ไม่พบใบขายที่ตรงกับคำค้น “${data.applied.q}”`
                      : 'ไม่พบใบขายในเงื่อนไขนี้'}
                    detail="ลองเปลี่ยนแท็บ ช่วงเวลา หรือช่องทาง · ออเดอร์ใหม่จากมาร์เก็ตเพลสจะเข้ามาในรอบซิงก์ถัดไป"
                    /* 🔎 ลิงก์จากจออื่นส่งช่วงแคบ (เดือนของเลขใบ / 90 วัน) — ไม่ส่ง from=2020 อีกแล้ว
                       (ตรวจ4 31 ธ.ค. 2569 เว็บจริง: from=2020-01-01 ⇒ D1 429 ทุกครั้ง · ช่วง 1 เดือนเจอทันที)
                       ⇒ ไม่เจอในช่วงแคบ ให้**คนกดขยายเอง**ทีละ 1 ปี ไม่ใช่ยิงทั้งฐานอัตโนมัติ */
                    action={(() => {
                      const จากตอนนี้ = advFrom || วันเริ่มของช่วง(days)
                      if (!data?.applied?.q || จากตอนนี้ <= วันแรกที่มีข้อมูล) return undefined
                      const จากใหม่ = [เลื่อนวัน(จากตอนนี้, -365), วันแรกที่มีข้อมูล].sort()[1]
                      return (
                        <button type="button" disabled={loading}
                          className="text-[12.5px] text-[#337ab7] hover:underline disabled:opacity-50"
                          onClick={() => { setAdvFrom(จากใหม่); setAdvOpen(true); load(0, { from: จากใหม่ }) }}>
                          ค้นช่วงกว้างขึ้น (ย้อนไปถึง {จากใหม่})
                        </button>
                      )
                    })()} />
                )}
                {rows.map((r, i) => (
                  <tr
                    key={r.id}
                    onClick={() => openDetail(r.id, i)}
                    /* 🦓 โหมด ZORT: ภาพ /Sell/list 30 ธ.ค. (v1700) แถวแรกเป็น #f8f9fa แถวสองขาว — กลับด้านกับกติกากลางใน globals.css (แถวคู่เทา)
                       ⇒ ทาสีเฉพาะหน้านี้ ไม่แตะไฟล์กลาง · จำลองบนเว็บจริง VH2019: 11.123→11.021 */
                    className={`border-b border-gray-100 last:border-0 cursor-pointer hover:bg-gray-50${เหมือนZORT ? (i % 2 === 0 ? ' bg-[#f8f9fa]' : ' bg-white') : ''}`}
                  >
                    {/* 🔢 ลำดับต้องตรงกับหัวตารางข้างบน (`#` ก่อน ช่องติ๊ก) — ผัง ZORT */}
                    {/* เลขแถวแบบ ZORT (Lato 12 #868e96 = TD_NO) — วิจารณ์ impeccable 21 ต.ค. 2569 */}
                    <td className={เหมือนZORT ? TD_NO : `${TD} text-gray-400`}>{offset + i + 1}</td>
                    {/* ⚠️ ทั้งแถวกดแล้วเปิดรายละเอียด ⇒ ช่องติ๊กต้อง stopPropagation
                        ไม่งั้นติ๊กทีเดียวได้ทั้งติ๊กและเด้งเข้าใบ (ผู้ใช้จะงงว่าทำไมจอเปลี่ยน) */}
                    {/* 31 ธ.ค. c13 ภาพ v0020/z21: ช่องติ๊กแถว ZORT บนสุด y354 ของเรา y360 (ตัวหนังสือแถวตรงกัน) ⇒ ลดช่องบน 6 เฉพาะจอนี้ */}
                    <td className={เหมือนZORT ? `${TD_CHECK} !pt-[2px]` : TD_CHECK} onClick={(e) => e.stopPropagation()}>
                      <RowCheck label={`เลือก ${r.number}`}
                        checked={picked.includes(r.id)}
                        onChange={(v) => setPicked((old) => (v ? [...old, r.id] : old.filter((x) => x !== r.id)))} />
                    </td>
                    {/* ZORT เขียน "วันนี้/เมื่อวานนี้" ไม่ใช่วันที่ดิบ — อ่านเร็วกว่าตอนกวาดตา */}
                    {/* ZORT เซลล์วันที่ white-space: normal (DOM 1 ธ.ค.) ⇒ วันที่ยาวตัดบรรทัด คอลัมน์คงกว้าง 66 */}
                    <td className={`${TD} ${เหมือนZORT ? '' : 'whitespace-nowrap'}`} title={r.order_date}>
                      {relDay(r.order_date)}
                    </td>
                    <td className={TD}>
                      {/* เลขที่ใบต้องกดได้ — ZORT กดเลขเข้ารายละเอียดตรง ๆ (เดิมเป็น span สีฟ้า
                          ที่กดไม่ได้ = ผิดสัญญาสีฟ้าที่จอหมวดหมู่จดไว้เอง · กวาดคลาส 8 ก.ย. 2569) */}
                      {/* 🔗 **ทำเป็นลิงก์จริง ไม่ใช่ปุ่ม** (18 ก.ย. 2569 · งานยืน "กดเข้าไปลึก ๆ")
                          ของเดิมเป็น `<button>` ⇒ กดได้แต่ **เปิดแท็บใหม่ไม่ได้**
                          ส่วน ZORT เป็นลิงก์ ⇒ คนแพ็กของเปิดหลายใบพร้อมกันได้
                          ⚠️ ต้อง `stopPropagation` ไม่งั้นลิงก์กับ onClick ของแถวจะทำงานซ้อนกัน */}
                      {/* 📐 **ตัดบรรทัดกลางเลขได้ แบบ ZORT** — เลขใบของมาร์เก็ตเพลสยาวและไม่มีช่องว่าง
                             ⇒ ถ้าไม่ยอมตัด คอลัมน์นี้จะดันตารางให้กว้าง (วัดแล้ว: คอลัมน์ `รายการ`
                               กว้าง 194px เป็นคอลัมน์ที่กว้างที่สุดและ **ไม่มีเพดาน** ต่างจากคอลัมน์อื่น)
                             ZORT ตัดเลขใบลงสองบรรทัดจริง (เห็นในภาพ `261014KU6JWHD`/`0`) */}
                      <Link href={detailHref(r.id, i)} onClick={(e) => e.stopPropagation()}
                        className={`${เหมือนZORT ? '' : "font-['Kanit','Boon',sans-serif] "}text-[#337ab7] font-normal hover:underline break-all`}>{r.number}</Link>
                      {/* ป้ายเอกสารใต้เลขรายการแบบ ZORT — วาดเฉพาะเมื่อท่อส่ง docKinds มา (API ของ ZORT ให้แค่ใบเก่า · null = ไม่รู้ ไม่ใช่ "ไม่มีเอกสาร") */}
                      {/* 📐 ZORT วางป้าย RC · TIV · D/O · Label ใต้เลขรายการทุกแถว (สีจาง = ยังไม่ออก) — ภาพ /Sell/list 30 พ.ย. 2569
                          ⚠️ ของเรารู้แค่ใบเก่าที่ท่อส่ง docKinds · ไม่รู้ = จางทั้งหมด และ title บอกว่าไม่รู้ (ไม่ใช่ยังไม่ออก) */}
                      {เหมือนZORT && (
                        <span className="flex gap-1 mt-1">
                          {(['RC', 'TIV', 'DO', 'Label'] as const).map((k) => {
                            const มี = !!r.docKinds && r.docKinds.split(',').includes(k)
                            return (
                              <span key={k} title={k === 'Label' ? 'สถานะพิมพ์ Label — API ของ ZORT ไม่ส่งมา'
                                : r.docKinds ? (มี ? `ออก ${k} แล้ว` : `ยังไม่ออก ${k}`) : 'ไม่รู้สถานะเอกสารของใบนี้ — API ของ ZORT ส่งเฉพาะใบเก่า'}
                                /* 📏 DOM ZORT /Sell/list 1 ธ.ค.: Boon 8 #ced4da พื้นขาว มุม 10 ช่องใน 3/7 ไม่มีขอบ (ยังไม่ออก) */
                                className={`text-[8px] leading-[8px] px-[7px] py-[3px] rounded-[10px] bg-white ${มี ? 'text-[#868e96]' : 'text-[#ced4da]'}`}>{k === 'DO' ? 'D/O' : k}</span>
                            )
                          })}
                        </span>
                      )}
                      {/* 🏷 แท็กของใบใต้ป้ายเอกสาร แบบ ZORT (ภาพ /Sell/list 8 ธ.ค. 16:19 แถว Taxinvoice / Social Commerce) · ไม่มีแท็ก = ไม่วาด */}
                      {เหมือนZORT && typeof r.tag === 'string' && r.tag.trim() && (
                        <span className="flex items-center gap-1 mt-[18px] text-[12px] leading-[16px] text-[#868e96]">
                          <svg aria-hidden width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 2h6l6 6-6 6-6-6z" /><circle cx="5.5" cy="5.5" r="1.2" /></svg>
                          {r.tag.trim()}
                        </span>
                      )}
                      {/* 🔴 **เลขที่ใบซ้ำกันข้ามร้านจริง** (ฝั่งท่อจับได้ 15 ก.ย. 2569)
                          z1 และ z2 เดินเลขคนละชุด ⇒ `SO-202503029` มีทั้งสองร้าน **คนละใบ คนละยอด**
                          (z1 ฿7,757 ค้างชำระ · z2 ฿450 จ่ายแล้ว) · ตัวกรองร้านตั้งต้นคือ "ทุกร้าน"
                          ⇒ ตารางนี้วางใบจากสองร้านปนกันโดยโชว์แต่เลข = คนอ่านเชื่อว่าเป็นชุดเดียวกัน
                             (โรคเดียวกับกฎข้อ 4 ใน CLAUDE.md: ของจากสองแหล่งห้ามวางคู่กันเฉย ๆ)
                          ⇒ ติดป้ายสาขาเมื่อ **ยังไม่ได้เลือกร้าน** เท่านั้น — เลือกแล้วป้ายจะซ้ำกับตัวกรอง
                          ⚠️ สามสถานะ: ไม่ใช่ z1/z2 ⇒ **ไม่ติดป้าย** ห้ามเดาว่าเป็นสาขา 1 */}
                      {!store && (r.source === 'z1' || r.source === 'z2') && (
                        <span className="ml-1.5 align-middle text-[10px] text-gray-500
                          border border-gray-200 bg-gray-50 rounded px-1 py-[1px]">
                          {r.source === 'z1' ? 'สาขา 1' : 'สาขา 2'}
                        </span>
                      )}
                    </td>
                    {/* 📐 **ตัดบรรทัด ไม่ตัดตัวอักษร** — วัด ZORT แล้ว: เซลล์เขา `white-space: normal`
                           `overflow: visible` **ไม่มีจุดไข่ปลา** ⇒ ชื่อยาวเขาขึ้นบรรทัดใหม่ ไม่ได้ถูกตัดทิ้ง
                           ของเดิมเราใช้ `truncate` ⇒ ชื่อลูกค้าที่ยาวกว่าช่อง **หายไปจากสายตาโดยไม่มีอะไรบอก** */}
                    <td className={`${TD} break-words`}>{r.customer
                      ? (เหมือนZORT && !r.customer.includes('*') ? <Link href={`/core/customers/detail?name=${encodeURIComponent(r.customer)}`} onClick={(e) => e.stopPropagation()} className="text-[#337ab7] hover:underline">{r.customer}</Link> : r.customer)
                      : '—'}</td>{/* ZORT: ชื่อลูกค้าเป็นลิงก์สีน้ำเงิน (computed style /Sell/list 1 ธ.ค.)
                        🔒 แถวขายไม่มีรหัสลูกค้า ⇒ ลิงก์ด้วยชื่อ (หน้า detail เตือน 'ชื่อซ้ำกันหลายราย' เองเมื่อเปิดด้วยชื่อ · แบบเดียวกับหน้ารับคืน/รายงานลูกค้า)
                        ชื่อที่มาร์เก็ตเพลสปิดบางส่วน (มี *) ไม่ทำลิงก์ — จับคู่ไปผิดคนได้ (ผู้ตรวจ 03:57 P2) */}
                    <td className={`${TD} max-w-[120px]`}><ChannelTag name={r.channel} /></td>
                    {/* ⚠️ ไม่มีข้อมูลให้ขีด ห้ามเว้นว่าง — ช่องว่างอ่านได้ว่า "ไม่มีขนส่ง" */}
                    <td className={`${TD} break-words`} title={เหมือนZORT ? [r.ship_channel, r.tracking_no].filter(Boolean).join(' · ') : (r.tracking_no || '')}>
                      {/* 🔴 ไม่ fallback ไป ship_name (ชื่อผู้รับ) — ดูเหตุผลในไฟล์ส่งออกข้างบน */}
                      {/* 📐 โหมด ZORT (เทียบ 20 แถว /Sell/list 1 ธ.ค.): ZORT โชว์โลโก้ขนส่ง **เฉพาะใบที่ไม่ใช่มาร์เก็ตเพลส และมีเลขพัสดุแล้ว**
                          (SO-202611043 มี · ใบ Shopee/Lazada/TikTok ที่มีเลขพัสดุ 13 ใบไม่มี · SO ที่ยังไม่มีเลขพัสดุไม่มี) อื่น ๆ เว้นว่างแบบ ZORT — ชื่อขนส่ง/เลขพัสดุยังอยู่ใน title */}
                      {เหมือนZORT && (!('ship_channel' in r) || !('tracking_no' in r)) /* ตรวจ 13:02: ขาดคีย์ใดคีย์หนึ่ง = ตัดสินไม่ได้ ⇒ ยังไม่รู้ */
                        ? <span className="text-gray-300" title="ท่อไม่ได้ส่งข้อมูลขนส่งมา — ยังไม่รู้">—</span>
                        : เหมือนZORT && !(r.ship_channel && r.tracking_no && !/shopee|lazada|tiktok|ช[้็]?อปปี้|ลาซาด้า|ติ๊?ก\s?ต[็๊]?อก/i.test(String(r.channel ?? '')))
                        ? null
                        : r.ship_channel
                        ? (เหมือนZORT
                          /* 📐 ZORT วางไอคอนขนส่งดวงเดียว ชื่อเต็มอยู่ใน title (ภาพ /Sell/list 30 พ.ย. 2569) */
                          ? <span title={r.ship_channel} className="inline-grid place-items-center w-[18px] h-[18px] rounded-full bg-[#ffd200] text-[9px] font-bold text-[#333]">{r.ship_channel.replace(/^(Drop-off:\s*)/i, '').trim().charAt(0).toUpperCase()}</span>
                          : r.ship_channel)
                        : <span className="text-gray-300">—</span>}
                    </td>
                    {/* 📐 โหมดเหมือน ZORT (ภาพ /Sell/list 20 ต.ค. 2569): วันส่งสินค้าเขียน วันนี้ / พรุ่งนี้ / เมื่อวานนี้ · วันที่เต็มอยู่ใน title
                        🎨 สีอ่านจาก DOM ZORT 20 ต.ค. 2569 (60 แถว): วันนี้ขึ้นไป = แดง #d33535 · ก่อนวันนี้ = เขียว #1f9070
                        ไม่ขึ้นกับสถานะใบ (ยกเลิกพรุ่งนี้ก็แดง · สำเร็จวันนี้ก็แดง) */}
                    <td className={`${TD_DATE} ${เหมือนZORT ? '!whitespace-normal' : ''}`} title={เหมือนZORT && r.ship_date ? thaiDate(r.ship_date) : undefined}>
                      {r.ship_date ? (เหมือนZORT
                        ? <span className={สีวันส่งZORT(String(r.ship_date).slice(0, 10))}>{วันส่งแบบZORT(String(r.ship_date).slice(0, 10))}</span>
                        : thaiDate(r.ship_date)) : เหมือนZORT && 'ship_date' in r /* ตรวจ 12:01 P3: ท่อไม่ส่งฟิลด์ = ยังไม่รู้ ⇒ '—' ไม่ใช่ 'ไม่มีวันส่ง' */
                          /* ZORT (ภาพ 1 ธ.ค. REA ev_0e8b4856): ไม่มีวันส่ง = ลิงก์จาง '✎ แก้ไข' · ของเราอ่านอย่างเดียว ⇒ ปิดไว้พร้อมเหตุ */
                          ? <span aria-disabled="true" className="text-[11px] text-[#adb5bd] cursor-not-allowed" title="ยังไม่มีวันส่งสินค้า — แก้ได้ที่ ZORT (จอนี้อ่านอย่างเดียว)">{/* 31 ธ.ค. c13 ภาพ k0955/z21: ZORT เป็นไอคอนดินสอในกรอบ + คำ แก้ไข (ไม่ใช่ตัวอักษร ✎) */}<span className="inline-block align-[-1px] mr-[3px]"><ไอคอนZ k="✎" size={11} color="#adb5bd" /></span>แก้ไข</span>
                          : <span className="text-gray-300">—</span>}
                      {(r.is_cod === 1 || r.is_cod === true) && (
                        <div className="mt-0.5"><span className={COD_BADGE}>COD</span></div>
                      )}
                    </td>
                    <td className={`${TDR} ${เหมือนZORT ? "font-['Lato','Boon',sans-serif]" : ''}`}>{fmtMoney(r.amount)}</td>
                    <td className={TDC}>
                      {/* ZORT: ป้ายสถานะสีส้ม (รอโอน ฯลฯ) ตัวหนังสือขีดเส้นใต้ (DOM 1 ธ.ค. <u>) */}
                      <Pill tone={toneOfStatus(r.status)}>{เหมือนZORT && toneOfStatus(r.status) === 'orange' ? <u>{statusTh(r.status)}</u> : statusTh(r.status)}</Pill>
                      {/* โหมดเหมือน ZORT: คลังกับไอคอน 🚚 อยู่บรรทัดเดียวกันใต้ป้าย ⇒ ขึ้นบรรทัดใหม่ตรงนี้ครั้งเดียว */}
                      {เหมือนZORT && <br />}
                      {r.warehouse_code && (
                        ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[r.warehouse_code]
                          ? <span className={เหมือนZORT ? 'inline-block text-[12px] leading-[12px] pt-2 pb-[10px] text-[#4165ed]' : 'block text-[11.5px] text-gray-500 mt-1'}>{ชื่อคลัง.names[r.warehouse_code]}</span>
                          : <span className={`${เหมือนZORT ? 'inline-block' : 'block'} text-[11.5px] text-gray-400 mt-1`}
                              title={ชื่อคลัง === null ? 'กำลังอ่านชื่อคลัง' : 'ดึงชื่อคลังไม่ได้รอบนี้ — นี่คือรหัสคลัง ไม่ใช่ชื่อ'}>
                              รหัสคลัง {r.warehouse_code}
                            </span>
                      )}
                      {/* ⚠️ **สองสถานะนี้คนละเรื่องกัน ห้ามเอามาแทนกัน**
                          ป้ายบน = สถานะใบในระบบเรา/ZORT (สำเร็จ · รอ · ยกเลิก)
                          บรรทัดล่าง = สถานะฝั่งแพลตฟอร์ม (รอจัดส่ง · กำลังส่ง · ส่งถึงแล้ว)
                          ใบเดียวเป็น "สำเร็จ" ในระบบเรา แต่ยัง "กำลังส่ง" ที่ Shopee ได้พร้อมกัน
                          ⇒ วางซ้อนกันโดยไม่บอกที่มา = คนอ่านนึกว่าจอขัดกันเอง
                          คำแปลมาจากท่อล้วน ๆ จอไม่รู้จักรหัสดิบเลย */}
                      {r.shipStatus && r.shipStatus !== '—' && (
                        <span
                          /* 🎯 โหมดเหมือน ZORT: ช่องนี้ของ ZORT มีแค่ป้ายสถานะ + คลัง ⇒ ยุบสถานะแพลตฟอร์มเป็นไอคอน 🚚 ท้ายบรรทัดคลัง
                             คำเต็มอยู่ใน title (แถวสูงเกิน ZORT ~20px เพราะบรรทัดนี้ · วัด preview 18 ต.ค. 2569) */
                          className={เหมือนZORT ? 'inline-block ml-1 text-[11.5px] text-gray-500 cursor-help align-middle' : 'block text-[11.5px] text-gray-500 mt-1'}
                          title={[
                            `สถานะฝั่งแพลตฟอร์ม: ${r.shipStatus}`,
                            `สถานะฝั่งแพลตฟอร์ม${r.shipStatusFrom ? ` (${r.shipStatusFrom})` : ''}`,
                            r.integrationStatus ? `ค่าดิบ: ${r.integrationStatus}` : '',
                            r.shipStatusUnverified ? 'คำแปลนี้ยังไม่ได้ยืนยันกับเอกสารทางการ' : '',
                          ].filter(Boolean).join('\n')}
                        >
                          {/* โหมดเหมือน ZORT: รถเส้นวาดเอง (ZortIcon) แทนอีโมจิ · โหมดปกติคงอีโมจิ + คำ */}
                          {/* 31 ธ.ค. c13 (ส้ม ชี้ ภาพ k0955/z21): ช่องสถานะ ZORT เป็นก้อนเดียว ป้าย+คลัง ไม่มีไอคอนกราฟิกในช่อง ⇒ รถวาดเป็นไอคอน CSS (mask-image รูปเส้นเดิมของ ZortIcon) แทน svg ในช่อง · ไอคอนยังเห็นเท่าเดิม คำเต็มอยู่ใน title */}
                          {เหมือนZORT ? <span aria-hidden className="inline-block align-[-2px] w-[15px] h-[15px] bg-[#868e96]" style={รถCSS} data-zone-ink="1" data-zone="ฟีเจอร์เสริมของเรา: สถานะขนส่งฝั่งแพลตฟอร์ม (กติกา CEO 02:37)" /> : <>🚚 {r.shipStatus}</>}
                          {/* จุดส้ม = คำแปลยังไม่ยืนยัน (รหัสตัวเลขของ TikTok)
                              ต้องมีอะไรบอกสายตา ไม่งั้นคนเชื่อคำแปล TikTok เท่ากับ Shopee */}
                          {r.shipStatusUnverified && <span className="text-amber-600"> •</span>}
                        </span>
                      )}
                      {/* ⚠️ ป้ายอ่อนกว่าเมื่อคำแปลยังไม่ยืนยัน — เตือนแรงบนของที่เราเองยังไม่มั่นใจ
                          จะกลายเป็นเสียงหอนที่คนเลิกฟัง แล้ววันที่มันจริงก็ไม่มีใครดู */}
                      {isMismatch(r) && (
                        <span
                          className="block w-fit text-[10px] rounded px-1.5 py-0.5 mt-1 bg-amber-100 text-amber-800 font-medium"
                          title={[
                            `ใบนี้ปิดแล้ว (${statusTh(r.status)}) แต่ยังไม่มีทั้งเลขพัสดุและวันส่งสินค้า`,
                            `สถานะฝั่งแพลตฟอร์ม${r.shipStatusFrom ? ` (${r.shipStatusFrom})` : ''}: ${r.shipStatus ?? '—'}`,
                            (() => {
                              const d = ageDays(r.order_date)
                              return d === null ? '' : `ใบนี้อายุ ${d.toLocaleString('th-TH')} วันแล้ว`
                            })(),
                            'เกณฑ์นี้ดูจากเลขพัสดุ/วันส่งเท่านั้น ไม่ได้ดูสถานะของแพลตฟอร์ม',
                          ].filter(Boolean).join('\n')}
                        >
                          ⚠ ปิดใบแล้วแต่ยังไม่มีเลขพัสดุ
                        </span>
                      )}
                    </td>
                    <td className={`${TDC} ${เหมือนZORT && /pending|partial/i.test(String(r.pay_status ?? '')) ? '[&>span]:underline' : ''}`}>
                      {r.pay_status
                        ? <PaymentPill value={r.pay_status} />
                        : <span className="text-gray-300">—</span>}
                    </td>
                    {/* ไอคอนสองตัวท้ายแถวแบบ ZORT — ท่อส่ง payCount/hasLink (29 พ.ย. 2569) · ไม่ส่ง = ไม่วาด */}
                    {เหมือนZORT && (
                      <td className={`${TD} whitespace-nowrap text-right`}>
                        <span className="inline-flex items-center gap-1.5 text-[#495057]">
                          {typeof r.payCount === 'number' && (
                            <span title={`การชำระเงิน ${r.payCount.toLocaleString('th-TH')} รายการ`} className={r.payCount > 0 || เหมือนZORT ? '' : 'opacity-30'}>{/* ZORT ไอคอนเข้มเสมอ (ภาพ 1 ธ.ค.) — จำนวนอยู่ใน title */}
                              {/* 31 ธ.ค. c13 ภาพ v0020/z21: ไอคอนบัตร ZORT 14×11 แถบดำหนา + ขีดสั้นมุมล่างซ้าย (ของเรา 13×9 เส้นบาง) */}<svg aria-hidden width="14" height="11" viewBox="0 0 14 11" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="0.65" y="0.65" width="12.7" height="9.7" rx="1.3" /><path d="M0.65 3.4h12.7" strokeWidth="2.2" /><path d="M2.6 7.6h3" /></svg>
                            </span>
                          )}
                          {typeof r.hasLink === 'number' && (
                            <span title={r.hasLink ? 'มีลิงก์ของใบ (เปิดดูที่ ZORT)' : 'ใบนี้ไม่มีลิงก์'} className={r.hasLink || เหมือนZORT ? '' : 'opacity-30'}>
                              <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></svg>
                            </span>
                          )}
                        </span>
                      </td>
                    )}
                    <td className={`${TD} text-right`} onClick={(e) => e.stopPropagation()}>
                      <RowMenu
                        items={[
                          /* 🧭 ลำดับ + เส้นคั่นตามภาพ ZORT ⋮ /Sell/list 21 ธ.ค. 2569 (ส้ม x_sell2/s16):
                               ปักหมุด | คัดลอก แก้ไข | แก้ไขข้อมูลขนส่ง | พิมพ์เอกสาร จ่าหน้า ฉลาก | แพ็คสินค้า | เพิ่ม Tag | SMS 2 | ซ่อน ยกเลิกรายการ | ลบรายการ
                             ของที่ ZORT ไม่มีแต่ร้านใช้ (เปิดรายละเอียด · คัดลอกเลขที่ใบ · ดูเฉพาะช่องทาง · พิมพ์ใบส่ง/ใบยืนยัน) ย้ายไปกลุ่มท้ายสุดหลังเส้น
                             ⛔ รายการเทา = ZORT มีแต่จอนี้อ่านอย่างเดียว ชี้ค้างอ่านเหตุ */
                          { label: 'ปักหมุดไว้บนสุด', disabled: 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)' },
                          { label: 'คัดลอก', disabled: 'ยังทำไม่ได้ — สร้างใบขายใหม่ใน ZORT = เขียนกลับ (จอนี้อ่านอย่างเดียว)', คั่น: true },
                          { label: 'แก้ไข', disabled: 'ยังทำไม่ได้ — แก้ใบต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)' },
                          { label: 'แก้ไขข้อมูลขนส่ง', disabled: 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)', คั่น: true },
                          /* 🖨 พิมพ์เอกสาร = หน้าพิมพ์ตัวเดียวกับแถบเลือกหลายใบ (ใบจัดเตรียมสินค้า) */
                          { label: 'พิมพ์เอกสาร', คั่น: true, onClick: () => { window.open(`/core/sales/print?ids=${encodeURIComponent(r.id)}`, '_blank', 'noopener') } },
                          { label: 'พิมพ์ใบจ่าหน้าจดหมาย/กล่อง', disabled: 'ยังทำไม่ได้ — ต้องใช้ที่อยู่เต็มของลูกค้า ซึ่งเราไม่ได้เก็บ (รอตัดสินเรื่องข้อมูลส่วนบุคคล)' },
                          { label: 'พิมพ์ฉลากจัดส่ง', disabled: 'ยังทำไม่ได้ — ต้องใช้ที่อยู่เต็มของลูกค้า ซึ่งเราไม่ได้เก็บ (รอตัดสินเรื่องข้อมูลส่วนบุคคล)' },
                          /* 📦 ของเรามีจอแพ็คแล้ว ⇒ ลิงก์ไปได้จริง · ส่งเลขใบไปจอใบแพ็ค (ZORT ⋮ แพ็คสินค้า → /Pickandpack/Details?tid=<ใบ> · ของเรา /core/packing/details?id=) */
                          { label: 'แพ็คสินค้า', คั่น: true, onClick: () => router.push(`/core/packing/details?id=${encodeURIComponent(r.id)}`) },
                          { label: 'เพิ่ม Tag', disabled: 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT (จอนี้อ่านอย่างเดียว)', คั่น: true },
                          { label: 'ส่ง SMS ยืนยันการสั่งซื้อ', disabled: 'ยังทำไม่ได้ — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ) · จอนี้อ่านอย่างเดียว', คั่น: true },
                          { label: 'ส่ง SMS ยืนยันการส่งสินค้า', disabled: 'ยังทำไม่ได้ — SMS ส่งจากระบบของ ZORT (คิดเงินตามข้อความ) · จอนี้อ่านอย่างเดียว' },
                          { label: 'ซ่อน', disabled: 'ยังทำไม่ได้ — ซ่อนใบต้องเขียนกลับ ZORT · และกระจกไม่ได้เก็บธงซ่อนของ ZORT', คั่น: true },
                          { label: 'ยกเลิกรายการ', disabled: 'ยังทำไม่ได้ — ยกเลิกใบต้องทำใน ZORT (เลขที่ใบหายจากระบบบัญชี ย้อนไม่ได้)' },
                          { label: 'ลบรายการ', disabled: 'ยังทำไม่ได้ — ลบใบต้องทำใน ZORT (ย้อนไม่ได้)', คั่น: true },
                          { label: 'เปิดรายละเอียด', คั่น: true, onClick: () => openDetail(r.id, i) },
                          {
                            /* คัดลอกพร้อมร้าน (z1/z2 เดินเลขซ้ำกันได้) · ไม่รู้ร้าน ⇒ คัดลอกเลขเปล่า ไม่เติมคำเดา */
                            label: 'คัดลอกเลขที่ใบ',
                            onClick: () => {
                              const withStore = r.source === 'z1' || r.source === 'z2'
                                ? `${r.source}/${r.number}` : r.number
                              navigator.clipboard?.writeText(withStore).catch(() => {})
                            },
                          },
                          { label: `ดูเฉพาะ ${r.channel || 'ช่องทางนี้'}`, onClick: () => { setChannel(r.channel); load(0, { channel: r.channel }) } },
                          ...([['delivery', 'พิมพ์ใบส่งสินค้า'], ['shipconfirm', 'พิมพ์ใบยืนยันการจัดส่ง']] as const).map(([doc, label]) => ({
                            label, onClick: () => { window.open(`/core/sales/print?doc=${doc}&ids=${encodeURIComponent(r.id)}`, '_blank', 'noopener') },
                          })),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {data.total > 0 && !เหมือนZORT && ( /* เดิมเทียบ PAGE 50 ⇒ ตั้งต้น 20 ต่อหน้า (โหมด ZORT) ใบ 21–50 จะไม่มีเลขหน้าให้ไปหน้าถัดไป */
              <div className="flex items-center justify-between gap-3 px-3 py-2.5 border-t border-gray-200 bg-white">
                <span className="text-[12.5px] text-gray-500">
                  แสดง {(offset + 1).toLocaleString('th-TH')}–{shown.toLocaleString('th-TH')} จาก {data.total.toLocaleString('th-TH')} รายการ
                </span>
                <PageNav offset={offset} perPage={perPage} rowsOnPage={rows.length}
                  total={typeof data.total === 'number' ? data.total : null}
                  disabled={loading} onGo={(off) => load(off)}
                  onPerPage={(n) => { setPerPage(n); load(0, { size: n }) }} />
              </div>
            )}
          </TableWrap>
          {/* 📐 ภาพ ZORT /Sell/list 21 ธ.ค. 2569 (ส้ม x_sell3/s06): แถบเลขหน้าอยู่นอกตาราง · 1–10 … 59 60 … 115 116 117 ชิดซ้าย ไม่มีลูกศร
                ขวา 'จำนวน 2,328 รายการ | จำนวนต่อหน้า [20]' · ใช้ผังเดียวกับ /Buy/list (PageNav ผังZORT) */}
          {เหมือนZORT && data.total > 0 && (
            /* 31 ธ.ค. c16 แถว 21 (ส้ม s0340): ZORT ป้าย 'จำนวน N รายการ | จำนวนต่อหน้า' ชิดขวา (x1111-1390) ของเราติดหลังปุ่ม (x≈800)
               ⇒ ดันกล่องขวาของ PageNav ไปชิดขวาจากฝั่งจอนี้ (ไม่แตะ PageNav กลาง) */
            <div className="mt-[20px] [&>div>div:last-child]:ml-auto [&>div>div:last-child]:text-right">
              <PageNav ผังZORT โครงZORT offset={offset} perPage={perPage} rowsOnPage={rows.length}
                total={typeof data.total === 'number' ? data.total : null}
                disabled={loading} onGo={(off) => load(off)}
                onPerPage={(n) => { setPerPage(n); load(0, { size: n }) }} />
            </div>
          )}

          {/* 📤 ผัง ZORT: ปุ่ม "Export to Excel ▾" อยู่ **ใต้ตาราง ชิดซ้าย** (ส่องปุ่ม #Exportload 16 ต.ค. 2569 — y≈6,663 หลังแถวสุดท้าย)
              เดิมเราวางไว้บนหัวจอคู่กับปุ่มสร้าง ⇒ ย้ายลงมาให้ตำแหน่งตรงกัน · ข้อความคงตามที่ ZORT เขียน */}
          <div className={`${เหมือนZORT ? 'mt-[18px]' : 'mt-3'} flex items-center gap-2`}>
            {/* 📤 ส่งออกตามตัวกรองที่เลือกอยู่ ครบทุกหน้า (ใบ t_mu1i74cu)
                🔴 **ต้องส่ง cancelled=1 เหมือนที่จอส่ง** ไม่งั้นไฟล์จะไม่มีใบยกเลิก
                   แล้วยอดรวมในไฟล์กับยอดบนจอจะต่างกัน โดยคนอ่านไฟล์ไม่มีทางรู้ว่าทำไม
                   (CLAUDE.md กฎแท็บข้อ 4 — ตัวเลขคนละกติกาห้ามวางคู่กันเฉย ๆ)
                ⚠️ ไฟล์มีคอลัมน์ "ยกเลิกหรือไม่" เพื่อให้คนกรองออกเองได้ในภายหลัง */}
            <ExportButton
              /* 31 ธ.ค. c16 แถว 21: ZORT = "Export to Excel ▾" เมนู แบบสรุป/แบบละเอียด (ภาพส้ม s0100 ▾ ≈340,1791) */
              เมนูZORT={เหมือนZORT}
              ลูกศรเส้น /* 1 ม.ค. 2570 c22 แถว 21: ภาพ ZORT s0745/z21 ลูกศรเป็นเส้น ⌄ ไม่ใช่ ▾ ทึบ (~170,1790 วัด3 · ส้มอนุญาตส่ง prop แบบแถว 28) */
              disabled={loading}
              label="📗 Export to Excel"
              spec={{
                filename: 'รายการขาย',
                scope: `${advFrom || วันเริ่มของช่วง(days)} ถึง ${advTo || thaiDay(0)}`,
                title: 'รายการขาย',
                note: 'ไฟล์นี้รวมใบยกเลิกไว้ด้วย (เหมือนที่จอแสดง) — ดูคอลัมน์ "สถานะ" เพื่อคัดออกเอง',
                filters: [
                  /* 🔴 ต้องเป็นช่วงเดียวกับที่จอกำลังกรองอยู่ — รวมช่วงที่ตั้งเองในค้นหาขั้นสูง
                     ไม่งั้นไฟล์กับจอคนละช่วง แล้วคนเทียบยอดไม่ตรงโดยไม่รู้ว่าทำไม */
                  [ชนิดวัน === 'ship' ? 'ช่วงวันส่งสินค้า' : 'ช่วงวันที่', `${advFrom || วันเริ่มของช่วง(days)} ถึง ${advTo || thaiDay(0)}`
                    + (advFrom || advTo ? ' (ตั้งเองในตัวกรอง)' : ` (${days} วัน)`)],
                  ['ร้าน', store || '(ทุกร้าน)'],
                  ['ช่องทาง', channel || '(ทุกช่องทาง)'],
                  ['สถานะ', status || '(ทุกสถานะ)'],
                  ['คำค้นหา', q.trim() || '(ไม่ได้ค้น)'],
                  /* 🔴 หัวไฟล์ต้องบอกด้วยว่ากรองขั้นสูงอะไรไว้ ไม่งั้นคนเปิดไฟล์ทีหลังไม่รู้ว่าทำไมแถวน้อย */
                  ...(advParams().length
                    ? [['ตัวกรอง', advParams().map(([k, v]) => `${k}=${v}`).join(' · ')] as [string, string]]
                    : [['ตัวกรอง', '(ไม่ได้ใช้)'] as [string, string]]),
                ],
                fetchPage: async (offsetAt, limit) => {
                  const qs = new URLSearchParams({
                    list: 'orders', from: advFrom || วันเริ่มของช่วง(days), to: advTo || thaiDay(0),
                    limit: String(limit), offset: String(offsetAt), cancelled: '1',
                  })
                  if (channel) qs.set('channel', channel)
                  if (status) qs.set('status', status)
                  if (store) qs.set('store', store)
                  if (q.trim()) qs.set('q', q.trim())
                  if (ชนิดวัน === 'ship') qs.set('datetype', 'ship')   // ไฟล์ต้องเป็นช่วงเดียวกับจอ
                  /* 🔴 **ตัวกรองขั้นสูงต้องไปกับไฟล์ด้วย** — ลืมส่งแล้วไฟล์จะเป็นของทั้งช่วง
                     ทั้งที่ตารางบนจอกรองอยู่ ⇒ ผิดแบบไม่มีอะไรฟ้อง (ฝั่งท่อกำชับข้อนี้) */
                  for (const [k, v] of advParams()) qs.set(k, v)
                  const r = await fetch(`/api/web/core?${qs}`)
                  const d = await r.json()
                  if (!r.ok || d?.error) throw new Error(d?.error ?? `HTTP ${r.status}`)
                  return { rows: (Array.isArray(d.rows) ? d.rows : []) as Row[], total: typeof d.total === 'number' ? d.total : null }
                },
                header: ['เลขที่', 'วันที่', 'ลูกค้า', 'ช่องทาง', 'ที่มา', 'ยอด (บาท)', 'สถานะ', 'การชำระเงิน', 'ขนส่ง', 'เลขพัสดุ', 'วันที่ส่ง', 'เก็บปลายทาง'],
                toRow: (r: Row) => [
                  r.number, r.order_date ?? null, r.customer ?? null, r.channel ?? null, r.source ?? null,
                  typeof r.amount === 'number' ? r.amount : null,
                  r.status ?? null, r.pay_status ?? null,
                  /* 🔴 **ห้ามใส่ `ship_name` ลงคอลัมน์ "ขนส่ง"** — ช่องนั้นคือชื่อผู้รับ (พิสูจน์ 16 ก.ย. 2569)
                     ไฟล์ที่ส่งออกไปจะมีชื่อลูกค้าอยู่ในคอลัมน์ขนส่ง ⇒ ทั้งผิดความหมายและเป็นข้อมูลส่วนตัวผิดที่ */
                  r.ship_channel ?? null, r.tracking_no ?? null, r.ship_date ?? null,
                  /* 🔴 is_cod เป็น 0/1 หรือ boolean · **ไม่ส่งมา = ไม่รู้ ⇒ เว้นว่าง ห้ามเขียน "ไม่ใช่"** */
                  r.is_cod === undefined || r.is_cod === null ? null : (r.is_cod ? 'ใช่' : 'ไม่ใช่'),
                ],
              }}
            />
            {/* 📎 โหมดเหมือน ZORT: ยุบเป็นบรรทัดเดียว วางต่อขวาปุ่ม Export ในแถวเดียวกัน (ZORT ไม่มีบรรทัดนี้ ⇒ ไม่ดันท้ายหน้าลง · ยังเห็นครบเหมือนเดิม) — คำเตือนที่ขึ้นจริงในการ์ด/ตัวตรวจ ต้องโผล่บนบรรทัดนี้ด้วย ห้ามซ่อน
                (คิดจากข้อมูลชุดเดียวกับ ShipStatusCard: ผลรวมกอง = total ไหม · ป้ายขอบเขต · ธง unverified) */}
            {เหมือนZORT && !เปิดเพิ่มเติม && (() => {
              const กอง = Array.isArray(data.shipStatusGroups) ? data.shipStatusGroups.filter((g) => g && g.group) : []
              const รวมกอง = กอง.reduce((n, g) => n + Number(g.count || 0), 0)
              /* ไม่รู้ ≠ 0: ท่อไม่ส่ง total ⇒ null แล้วเตือนว่าเทียบไม่ได้ (เดิมกลายเป็น 0 แล้วขึ้น "ไม่ครอบคลุม"/"ป้ายไม่ตรง" ทั้งที่ไม่รู้) */
              const ทั้งช่วง = typeof data.total === 'number' && Number.isFinite(data.total) ? data.total : null
              const ครบช่วง = ทั้งช่วง !== null && ทั้งช่วง > 0 && รวมกอง === ทั้งช่วง
              const ป้ายไม่ตรง = ทั้งช่วง !== null && !!String(data.shipStatusScope ?? '').trim() && !ครบช่วง
              const ปิดไม่มีเลข = rows.filter(isMismatch).length
              const เตือน: string[] = []
              if (กอง.length > 0 && ป้ายไม่ตรง) เตือน.push('🔴 ป้ายขอบเขตกับตัวเลขในการ์ดสถานะไม่ตรงกัน')
              if (กอง.length > 0 && ทั้งช่วง === null) เตือน.push('⚠️ ไม่รู้ยอดใบทั้งช่วง (ท่อไม่ส่ง total) — เทียบการ์ดสถานะกับทั้งช่วงไม่ได้')
              if (กอง.length > 0 && ทั้งช่วง !== null && !ครบช่วง && !ป้ายไม่ตรง) เตือน.push('⚠️ การ์ดสถานะยังไม่ครอบคลุมทั้งช่วง')
              if (กอง.some((g) => g.unverified)) เตือน.push('⚠️ มีกองที่รหัสยังไม่ได้เทียบคู่มือทางการ')
              if (ปิดไม่มีเลข > 0) เตือน.push(`⚠️ พบ ${ปิดไม่มีเลข.toLocaleString('th-TH')} ใบปิดแล้วแต่ยังไม่มีเลขพัสดุในหน้านี้`)
              /* 30 ธ.ค. (c13 · เว็บจริงหลังด่าน 1905 ก้อน 1.09@280,1792 = บรรทัดนี้): บรรทัดที่เห็นเหลือ หัวข้อ + คำเตือนทุกข้อ + ⓘ
                 รายชื่อหัวข้อในส่วนนี้ (สถานะออเดอร์ฝั่งแพลตฟอร์ม · ตรวจช่องทาง · ตรวจใบไม่มีเลขพัสดุ) ไปอยู่ใน title และเห็นครบเมื่อกด ⓘ — คำเตือนห้ามย้ายเข้า title
                 จำลองบนเว็บจริง VH2019 กับ Z v1900: 15.70 → 15.47 ก้อนนี้หาย */
              const ข้อความ = `ข้อมูลเพิ่มเติม (ZORT ไม่มีส่วนนี้)${เตือน.length ? ` · ${เตือน.join(' · ')}` : ''}`
              const ข้อความเต็ม = `ข้อมูลเพิ่มเติม (ZORT ไม่มีส่วนนี้): สถานะออเดอร์ฝั่งแพลตฟอร์ม · ตรวจช่องทางที่ปิดแล้ว · ตรวจใบปิดแล้วไม่มีเลขพัสดุ${เตือน.length ? ` · ${เตือน.join(' · ')}` : ''}`
              return (
                /* 31 ธ.ค. c13 (คุณ1/ส้ม รอบ gate-0812 ข้อ ค): ZORT ข้างปุ่ม Export ไม่มีอะไร ⇒ ข้อความ+คำเตือนย้ายเข้า title ของปุ่ม ⓘ (ไม่ลบ)
                   กด ⓘ = กางส่วนข้อมูลเพิ่มเติมเต็มที่เดิม · มีคำเตือน ⇒ ⓘ เป็นสีส้มเข้ม (บอกด้วยสีว่ามีเรื่องต้องดู) */
                <button type="button" onClick={() => setเปิดเพิ่มเติม(true)} aria-expanded={false}
                  title={`${ข้อความเต็ม}\n(กดเพื่อเปิดดู)`} aria-label={`เปิดดู ${ข้อความ}`}
                  className={`ml-2 text-[13px] leading-[16px] hover:underline ${เตือน.length ? 'text-amber-700' : 'text-gray-400'}`}>ⓘ</button>
              )
            })()}
          </div>

          {(!เหมือนZORT || เปิดเพิ่มเติม) && (
          <div className="mt-6">
            <p className="text-[12.5px] font-semibold text-gray-500 mb-2">ข้อมูลเพิ่มเติม (ZORT ไม่มีส่วนนี้)
              {เหมือนZORT && <>{' '}<button type="button" onClick={() => setเปิดเพิ่มเติม(false)} aria-expanded={true}
                className="font-normal text-blue-600 hover:underline">ย่อ</button></>}
            </p>
          {/* การ์ดสถานะจัดส่ง — ภาพรวมของชุดที่กรองอยู่
              📐 ย้ายจากเหนือแท็บลงมาใต้ตาราง 16 ต.ค. 2569 — ผัง ZORT จากบรรทัด "ค้นหา:" ไปแท็บทันที ไม่มีแผงคั่น
                 (ท่านประธาน: เหมือน ZORT 100% ทั้งหน้าตา) · ของยังอยู่ครบในหน้าเดียวกัน ไม่ได้ซ่อน
              ⚠️ คนละเรื่องกับแท็บด้านล่าง: แท็บคือ "สถานะใบ" ที่ ZORT ใช้ (สำเร็จ · รอ · ยกเลิก)
                 การ์ดนี้คือ "สถานะจัดส่ง" ที่มาจากแพลตฟอร์ม ⇒ ใบเดียวมีได้ทั้งสองอย่างพร้อมกัน */}
          <ShipStatusCard
            groups={data.shipStatusGroups}
            total={data.total}
            scope={data.shipStatusScope}
          />

          {/* ใบของร้านที่ปิดแล้วยังพองอยู่ในกอง "รอจัดส่ง" — แยกให้เห็น ห้ามกรองทิ้งเงียบ
              (ท่านประธานสั่ง 13 ก.ย. 2569 · งานกระดาน t_mtxss3pf)
              ⚠️ ส่งช่วงวันชุดเดียวกับที่จอกำลังกรองอยู่ ไม่งั้นเลขในกล่องนี้จะพูดคนละช่วง
                 กับการ์ดสถานะจัดส่งที่อยู่ข้างบน แล้วคนอ่านจะเทียบกันเองโดยไม่รู้ว่าคนละขอบเขต */}
          <DormantInShipPile from={วันเริ่มของช่วง(days)} to={thaiDay(0)} />

          {/* ⚠️ ตัวตรวจที่ไม่เจออะไรเลย ต้องบอกว่า "ตรวจแล้วไม่เจอ" ไม่ใช่เงียบหาย
              ไม่งั้นไม่มีใครรู้ว่ามีตัวตรวจนี้อยู่ แล้ววันที่มันเงียบเพราะพัง ก็ดูเหมือนเดิมเป๊ะ
              (กติกาเดียวกับถัง "ไม่รู้จัก" ในการ์ด — ต้องเห็นแม้เป็น 0) */}
          {rows.length > 0 && (
            <p className="text-[12.5px] text-gray-500 mb-3">
              ตรวจใบที่ <b>ปิดแล้วแต่ยังไม่มีเลขพัสดุ</b>:{' '}
              {rows.filter(isMismatch).length === 0
                ? <span>ไม่พบในหน้านี้ ({rows.length.toLocaleString('th-TH')} ใบ)</span>
                : <span className="text-amber-800 font-medium">
                    พบ {rows.filter(isMismatch).length.toLocaleString('th-TH')} ใบในหน้านี้ — ดูป้ายสีส้มในคอลัมน์สถานะ
                  </span>}
              <span className="text-gray-400"> · นับเฉพาะหน้าที่เปิดอยู่ ไม่ใช่ทั้งช่วง</span>
            </p>
          )}

          </div>
          )}

          {picked.length > 0 && (
            <BulkBar>
              <b>เลือก {picked.length.toLocaleString('th-TH')} ใบ</b>
              <span className="text-gray-500">(เฉพาะหน้านี้)</span>
              <Link href={`/core/sales/print?ids=${encodeURIComponent(picked.join(','))}`}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                🖨 พิมพ์ใบจัดเตรียมสินค้า
              </Link>
              <Link href={`/core/sales/print?doc=delivery&ids=${encodeURIComponent(picked.join(','))}`}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                🖨 พิมพ์ใบส่งสินค้า
              </Link>
              <Link href={`/core/sales/print?doc=shipconfirm&ids=${encodeURIComponent(picked.join(','))}`}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                🖨 พิมพ์ใบยืนยันการจัดส่ง
              </Link>
              <button type="button" onClick={() => { void copyNumbers(picked) }}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">
                คัดลอกเลขที่ใบที่เลือก
              </button>
              <button type="button" onClick={() => setPicked([])} className="text-blue-600 hover:underline">ล้างที่เลือก</button>
              {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
              <span className="text-gray-500 basis-full">
                ⚠️ ZORT พิมพ์จากจอนี้ได้ <b>8 แบบ</b> (ใบวางบิล · ใบจ่าหน้ากล่อง · ใบจัดเตรียมสินค้า · ฉลากจัดส่ง ·
                ใบแจ้งยอดชำระ · ใบส่งสินค้า · ใบส่งสินค้า+ใบสั่งซื้อ · ใบยืนยันการจัดส่ง) —
                <b>ของเรามี 3 แบบ</b> (ใบจัดเตรียมสินค้า · ใบส่งสินค้า · ใบยืนยันการจัดส่ง) —
                ที่เหลือรอ<b>ที่อยู่ผู้รับ</b>จากท่อ ·
                และคำสั่งอีก 8 อย่าง (ปักหมุด · Tag · แก้ข้อมูลขนส่ง ·
                โอนสินค้าทั้งหมด · ชำระเต็มจำนวน · รวมรายการ · ซ่อน) ยังทำไม่ได้เพราะต้อง<b>เขียนกลับไปที่ ZORT</b>
              </span>
            </BulkBar>
          )}


          {/* ⚠️ สามคอลัมน์ที่เพิ่งเพิ่มยังไม่มีค่ามา — ต้องบอกว่า "ยังไม่ส่งมา" ไม่ใช่ปล่อยให้
              เห็นขีดยาวทั้งคอลัมน์แล้วเข้าใจว่าออเดอร์พวกนี้ไม่มีขนส่ง/ยังไม่จ่ายเงิน */}
          {rows.length > 0 && rows.every((r) => !r.ship_channel && !r.ship_date && !r.pay_status) && (
            <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 mt-2 leading-relaxed">
              คอลัมน์ <b>บริการขนส่ง · วันส่งสินค้า · ชำระเงิน</b> ยังขึ้นเป็นขีดทุกแถว —
              <b> ไม่ได้แปลว่าออเดอร์ไม่มีขนส่งหรือยังไม่จ่ายเงิน</b> · ค่าพวกนี้<b>มีอยู่ในคลังเงาแล้ว</b>
              {' '}(ตาราง orders เก็บ ship_channel · ship_date · tracking_no · is_cod ครบ)
              {' '}แต่ท่อ <code>list=orders</code> ยังไม่ได้ส่งออกมา ⇒ ขอไว้แล้ว พอส่งมาคอลัมน์จะขึ้นเอง
            </p>
          )}

        </>
      )}
    </div>
  )
}
