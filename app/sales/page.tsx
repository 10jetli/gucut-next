'use client'
// ยอดขายทุกช่องทาง — Shopee / Lazada / TikTok / GUCUT.com / POS ทั้ง 2 สาขา
//
// ⚠️ ย้ายมาอ่าน **คลังเงา (D1)** แล้ว 2 ก.ย. 2569 — เดิมยิง /api/sales-report ซึ่งดึงสดจาก ZORT
//    ตามกฎ "จอที่ยัง fetch /api/zort อยู่ = ยังไม่เสร็จ" จอนี้จึงต้องยืนได้เองวันที่เลิกใช้ ZORT
//    ตัวเลขชุดเดียวกับที่ /core/sales ใช้ จึงเทียบกันได้ตรง ๆ ไม่ใช่คนละแหล่ง
// รีเฟรชด้วยปุ่มเท่านั้น ไม่มี auto-refresh (กติกาเจ้าของร้าน)
import { คลาสตัวเลือก } from '@/components/zort/formCtl'
import { useEffect, useState, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fmtMoney, fmtNum, มิลลิวินาทีจากท่อ, ต้นเดือนย้อนหลังแบบZORT, TH_MONTH_SHORT, วันตัวเลข } from '@/lib/format'
import Card from '@/components/ui/Card'
import ZortLookFold from '@/components/zort/ZortLookFold'
import ZortCardTitle from '@/components/zort/ZortCardTitle'
import ExportButton, { ZORT_EXPORT_BTN, ไอคอนไฟล์ } from '@/components/zort/ExportButton'
import ChannelSalesZ, { ลำดับช่องทางZORT } from '@/components/zort/ChannelSalesZ'
import MkpReconZ from '@/components/zort/MkpReconZ'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortLineChart from '@/components/zort/ZortLineChart'
import ไอคอนZ from '@/components/zort/ZortIcon'
import { ยอดขายแบบZORT, type ผลยอดแบบZORT, type แถวใบคืน } from '@/lib/zort-sales-total'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { SKIP } from '@/components/ui/ErrorBox'
import CategorySeriesChart, { useCategorySeries } from '@/components/zort/CategorySeriesChart'
import CostStateNote, { useประตูกำไร, เปิดยอดรวมได้, ป้ายสั้น, type ประตูกำไร } from '@/components/zort/CostGate'
import {
  PageHead, Tabs, TableWrap, TH, TD, TDR, EmptyState, ChannelTag, thaiDate, TH_KANIT, THR_KANIT, PageNav,
} from '@/components/zort'

interface Report {
  range: { from: string; to: string; days: number }
  totals: { sales: number | null; orders: number | null; avg: number | null; prevSales: number | null; prevOrders: number | null }
  /** 🔴 **ใบคืนของใบขายในตัวกรองนี้** — ท่อคิดมาให้แล้ว (gucut-web bea658d · 15 ก.ย. 2569)
   *  `null` = อ่านตารางใบคืนไม่ได้ ⇒ "ยังไม่รู้" **ห้ามแสดง 0**
   *  ⚠️ เดิมจอนับเอง จาก "ใบคืนที่ออกในช่วงนี้" ซึ่ง **คนละคำถาม** กับ
   *     "ยอดขายในช่วงนี้ที่ถูกคืน" (ใบคืนที่ออกเดือนนี้อาจเป็นของที่ขายเดือนก่อน)
   *     ⇒ ตอนนี้ท่อจับคู่ reference = orders.number และผูกขอบเขตกับ **วันที่ขาย** แล้ว
   *        ⇒ หักตรง ๆ ได้ ไม่ต้องเขียนว่า "ราว" อีก */
  returns: { count: number; amount: number } | null
  /** ดึงใบคืนไม่สำเร็จเพราะอะไร — ต้องบอก ไม่ใช่เงียบแล้วปล่อยให้ยอดดูเหมือนสุทธิ */
  returnsError?: string
  /** ใบคืนที่ออกในช่วงแต่ **หาใบขายต้นทางไม่เจอ** ⇒ ไม่ได้ถูกหักออกจากยอด
   *  ⚠️ ไม่ผูกกับตัวกรองร้าน/ช่องทาง ⇒ ถ้ามี ต้องเขียนกำกับ ห้ามเงียบ */
  unmatchedReturns?: { count: number; amount: number } | null
  /** เวลาซิงก์ตารางใบคืนล่าสุด (UTC) · ซิงก์ทุกชั่วโมงนาทีที่ :07 ⇒ เก่าเกิน ~2 ชม. = หยุด */
  returnsSyncedAtUtc?: string | null
  /** false = ใบคืนยังไม่ครบ ⇒ **ห้ามเขียนว่าหักครบแล้ว** */
  returnsSyncComplete?: boolean | null
  /** คำอธิบายขอบเขตจากท่อ — เอาขึ้นจอตรง ๆ ไม่เขียนเอง */
  returnsScope?: string | null
  daily: { date: string; sales: number; orders: number }[]
  channels: { label: string; name: string; store: string; sales: number; orders: number; prevSales: number; salesZortStyle?: number | null; returns?: number | null; ordersZortStyle?: number | null }[]
  // ยอดเงินรายสินค้ามาจาก /api/core?list=topproducts (รวมจาก order_items จริง)
  // ยังเป็น optional ไว้ เผื่อท่อนั้นล่ม — โชว์ขีดดีกว่าโชว์เลขที่เดาเอง
  /** ⑦ `category` มากับทุกแถวแล้ว (ท่อ gucut-web b0a4aa3 · 15 ก.ย. 2569)
   *  🔴 สามสถานะ: มีชื่อหมวด · `''` = ZORT ยังไม่จัดหมวด (หรือคลังไม่รู้จัก sku) · ไม่มีคีย์เลย = ท่อรุ่นเก่า
   *     ⇒ สองอันหลังเขียนไม่เหมือนกัน ห้ามรวบเป็น "ไม่มีหมวด" อันเดียว */
  topProducts: { name: string; sku: string; qty: number; amount?: number; category?: string }[] | null
  /** ⚠️ ท่อสินค้าขายดีล้มเหลว — ต้องแยกจาก "ไม่มียอดขาย" ให้ขาด
   *  ตารางว่างเพราะยิงไม่ผ่าน แล้วเขียนว่า "ยังไม่มียอดขายในช่วงนี้"
   *  = พูดแทนธุรกิจว่าขายไม่ได้ ทั้งที่เราแค่ถามไม่สำเร็จ */
  topError?: string
  /* 🔴 **ท่อส่งขอบเขตของยอดเงินมา แต่จอไม่เคยประกาศช่องนี้ไว้ ⇒ ไม่มีทางแสดง** (ยิงตรวจ 19 ก.ย. 2569)
     ⚠️ "มาตลอด" คือคำที่ผมเขียนไว้ตอนแรกจากการยิงครั้งเดียว ⇒ แก้เป็นสิ่งที่วัดได้จริง
     `list=topproducts` ส่ง `amountScope` = "amount = ตัดใบยกเลิกออกแล้ว **แต่ยังรวมใบที่ยังไม่จ่าย**"
     ⇒ ตาราง "ยอดขาย(บาท)" ในจอนี้จึง **ไม่ใช่เงินที่เก็บได้แล้ว** แต่ไม่มีอะไรบอกคนอ่าน
     ⇒ คนเอาไปเทียบกับเงินในบัญชีแล้วจะงง หรือแย่กว่านั้นคือเชื่อว่าขายดีกว่าความจริง
     ⚠️ คลาสเดียวกับกฎแท็บข้อ 4 ใน CLAUDE.md แต่หนักกว่า **เพราะเป็นตัวเลขเงิน** */
  amountScope?: string
  /** จำนวนรหัสทั้งชุดที่ท่อนับ (totalSkus) — ใช้ทำเลขหน้าแบบ ZORT · null = ท่อไม่บอก ⇒ ไม่คิดหน้าสุดท้ายเอง */
  topTotal?: number | null
  /** การเรียงที่ท่อตอบว่าใช้จริง (sortApplied) */
  topSort?: string | null
}

interface CoreRow { number: string; channel: string; amount: number; order_date: string }
interface CoreChan {
  channel: string; orders: number; amount: number
  /** ยอดแบบ ZORT ต่อช่องทาง (ท่อเพิ่ม 16 ต.ค. 2569): amount − ใบค้างจ่าย − ใบคืนที่ออกในช่วง · ไม่มีคีย์ = ท่อรุ่นเก่า */
  salesZortStyle?: number | null; unpaidAmount?: number | null; returnedAmount?: number | null
  /** จำนวนใบคืนต่อช่องทาง (zortstyle=1) */
  returnedOrders?: number | null
  /** จำนวนใบค้างจ่ายต่อช่องทาง (ท่อ fe1aee1a ใบ 1208-094710) — orders − unpaidOrders = จำนวนรายการขายแบบ ZORT */
  unpaidOrders?: number | null
}

const thaiDay = (back = 0, ฐานMs = Date.now()) =>
  new Date(ฐานMs + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)

/* 🔎 ตรวจ3 31 ธ.ค. 2569 (แถว 72/74): คำค้นในการ์ด "รายงาน" ต้องไปค้นที่ท่อ topproducts&q= ไม่ใช่กรอง 10 แถวของหน้าที่เปิด
   ช่องค้นอยู่ใน ChannelSalesZ แล้วส่งคำค้นมาตอนเรนเดอร์ตาราง ⇒ ตัวนี้ส่งคำค้นขึ้นมาเป็น state ของหน้า (หน่วง 300ms ไม่ยิงทุกตัวอักษร) */
function ส่งคำค้นขึ้น({ q, onQ }: { q: string; onQ: (q: string) => void }) {
  useEffect(() => { const t = setTimeout(() => onQ(q), 300); return () => clearTimeout(t) }, [q, onQ])
  return null
}

/** 🗓 ?asof=YYYY-MM-DD — ดูรายงาน 'ณ วันนั้น' (ใช้เทียบกับภาพ ZORT ที่ถ่ายวันนั้น · CEO 02:56 เทียบช่วงวันเดียวกัน)
 *  ช่วง 'ย้อนหลัง N เดือน' คิดจากวันอ้างอิงนี้แทนวันนี้ · ไม่ถูกต้อง/อนาคต = ไม่ใช้ (กลับไปวันนี้) · จอขึ้นป้ายบอกเสมอ */
function วันอ้างอิงจากลิงก์(): { iso: string; ms: number } | null {
  if (typeof window === 'undefined') return null
  const v = new URLSearchParams(window.location.search).get('asof') ?? ''
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null
  const ms = Date.parse(`${v}T12:00:00+07:00`)
  if (!Number.isFinite(ms) || ms > Date.now()) return null
  /* วันที่ไม่มีจริง (2026-02-30) Date.parse เลื่อนเป็น 2 มี.ค. ⇒ แปลงกลับต้องได้ค่าเดิม (ผู้ตรวจ 03:26 P3) */
  if (thaiDay(0, ms) !== v) return null
  return { iso: v, ms }
}

/** ดึงยอดรวมของช่วง — **ไม่ดึงแถวออเดอร์แล้ว** (แก้ 5 ก.ย. 2569)
 *  🔴 เดิมวนดึงทีละ 200 ใบ สูงสุด 12 หน้า = 2,400 ใบ มาบวกเป็นกราฟรายวันเองในเบราว์เซอร์
 *     ⇒ ช้าโดยไม่จำเป็น และ **ถ้าช่วงไหนเกิน 2,400 ใบ กราฟจะขาดหายเงียบ ๆ**
 *     (โรคเดียวกับจอการเงินที่เพิ่งแก้ — ค่าที่ต้องเห็นข้อมูลทั้งชุด ต้องให้ฐานคิดให้) */
/** ร้านของจอรายงานในโหมด ZORT — z1 (ZORT SalesReport เป็นของบัญชีเดียว) */
const ร้านรายงาน = 'z1'

async function fetchRange(from: string, to: string, ยอดแบบZORT = false) {
  /* `zortstyle=1` ขอ salesZortStyle/returnedAmount ต่อช่องทาง — ท่อให้ต่อเมื่อขอ เพราะต้องกวาดใบคืนอีกรอบ
     ⇒ ขอเฉพาะช่วงปัจจุบัน (ช่วงก่อนใช้แค่ยอดเทียบ) · สามสถานะ: ไม่มีคีย์ = ไม่ได้ขอ · null = ท่ออ่านใบคืนไม่ได้ · ตัวเลข */
  /* 🏬 โหมด ZORT ส่ง store=z1 (ร้านตั้งต้นที่ท่านเลือก · เดิมรวมสองร้าน = ไม่ตรงจอ ZORT — CEO 03:00 ยิงแยกร้านยืนยัน) */
  const qs = new URLSearchParams({ list: 'orders', from, to, limit: '1', ...(เหมือนZORT ? { store: ร้านรายงาน } : {}), ...(ยอดแบบZORT ? { zortstyle: '1' } : {}) })
  const res = await fetch(`/api/web/core?${qs}`)
  const d = await res.json()
  if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
  if (d?.skip) throw new Error(SKIP + d.skip)
  /* ขอ store=z1 แล้วท่อต้องสะท้อนกลับ — ไม่สะท้อน = ท่อรุ่นที่เมิน store (จะได้ยอดรวมสองร้านแบบเงียบ ๆ) ⇒ error ไม่เชื่อ */
  /* 🔴 ไม่มี applied/ไม่มีคีย์ store ก็ต้องกันด้วย (ผู้ตรวจ 03:26 P2) — ท่อรุ่นปัจจุบันสะท้อน applied.store ยืนยันแล้ว 1 ธ.ค. */
  if (เหมือนZORT && d?.applied?.store !== ร้านรายงาน) throw new Error(`ท่อไม่ได้ใช้ร้าน ${ร้านรายงาน} ที่ขอ (ได้ ${String(d?.applied?.store)})`)
  /* 🔴 ช่องใบคืนเป็น null ได้ = **อ่านตารางใบคืนไม่ได้** ⇒ ส่ง null ต่อไปให้จอเขียนว่า "ยังไม่รู้"
     ห้ามแปลงเป็น 0 ตรงนี้ — 0 แปลว่าไม่มีใครคืนของ ซึ่งคนละเรื่องกัน */
  const num = (v: unknown) => (typeof v === 'number' ? v : null)
  return {
    /* 🔴 **กฎเดียวกับ returnedCount ข้างบน แต่เดิมไม่ได้ใช้กับสองช่องนี้** (แก้ 16 ก.ย. 2569)
       `Number(d.total ?? 0)` ทำให้ "ท่อไม่ได้บอกจำนวน" กลายเป็น **0 ใบ** บนจอ
       และ "ท่อไม่ได้บอกยอด" กลายเป็น **0 บาท** ⇒ เลข 0 บนจอเงินคือเลขที่แพงที่สุด
       (เจอด้วยท่อปลอมโหมด partialgood: จอสรุปยอดขายเขียน "0 ใบ · เฉลี่ยใบละ 0 บาท") */
    total: num(d.total),
    amount: num(d.totalAmount),
    channels: (Array.isArray(d.byChannel) ? d.byChannel : []) as CoreChan[],
    returnedCount: num(d.returnedCount),
    returnedAmount: num(d.returnedAmount),
    unmatchedReturns: d.unmatchedReturns && typeof d.unmatchedReturns === 'object'
      ? { count: Number(d.unmatchedReturns.count ?? 0), amount: Number(d.unmatchedReturns.amount ?? 0) }
      : null,
    returnsSyncedAtUtc: typeof d.returnsSyncedAtUtc === 'string' ? d.returnsSyncedAtUtc : null,
    returnsSyncComplete: typeof d.returnsSyncComplete === 'boolean' ? d.returnsSyncComplete : null,
    returnsScope: typeof d.returnsScope === 'string' ? d.returnsScope : null,
  }
}

/* ── ใบคืนสินค้า: ตอนนี้ท่อคิดมาให้แล้ว (15 ก.ย. 2569 · gucut-web bea658d) ──────
   🔴 **ยอดขายนับใบที่ลูกค้าคืนของแล้วด้วย** — ZORT ไม่พลิกสถานะใบเดิมเป็นยกเลิกเมื่อมีใบคืน
      ⇒ ใบยังเป็น Success ⇒ ถูกนับเป็นยอดขายต่อไป (งานกระดาน t_mu1bkqes)

   ⚠️ **ถอด `fetchReturns()` ที่เคยอยู่ตรงนี้ทิ้งแล้ว** — มันวนดึง `list=returnorders`
      ทุกหน้าแล้วจับคู่เองในเบราว์เซอร์ ซึ่งผิดสองชั้น:
        ① นับ "ใบคืนที่ออกในช่วงนี้" ซึ่งเป็น**คนละคำถาม**กับ "ยอดขายในช่วงนี้ที่ถูกคืน"
           ⇒ จอจึงต้องเขียนว่า "หักแล้วเหลือราว" มาตลอด
        ② 🔴 **ใส่ Map โดยใช้ `number` เป็นกุญแจ** ทั้งที่เลขที่ใบคืนของ ZORT **ซ้ำกันได้จริง**
           (689 ใบ มีเลขไม่ซ้ำแค่ 537 — ฝั่งท่อวัด 15 ก.ย. 2569 หลังผมเจอแถวซ้ำในไฟล์ส่งออก)
           ⇒ ใบที่เลขซ้ำถูกทับหาย ⇒ **เลขใบคืนบนจอนี้ต่ำกว่าจริงมาตลอดโดยไม่มีอะไรฟ้อง**
           ฝั่งท่อเจอบั๊กเดียวกันในกระจกของเขา แล้วย้ายไป `return_orders_v2` กุญแจ `id`

   ✅ ตอนนี้ `?list=orders` ส่ง returnedCount · returnedAmount · unmatchedReturns ·
      returnsSyncedAtUtc · returnsSyncComplete · returnsScope มาในคำขอเดียวกับยอดขาย
      โดยจับคู่ `reference = orders.number` และผูกขอบเขตกับ **วันที่ขาย** ตัวเดียวกับตัวกรอง
      ⇒ `totalAmount − returnedAmount` เป็นยอดสุทธิจริง ไม่ใช่ค่าประมาณ
   🔴 ทั้งสามช่องเป็น null = อ่านตารางใบคืนไม่ได้ ⇒ "ยังไม่รู้" **ห้ามเป็น 0** */

/** ยอดรายวันจากฐานข้อมูล — GROUP BY วัน ยิงครั้งเดียวได้ทั้งช่วง
 *  ⚠️ **วันที่ไม่มีออเดอร์จะไม่มีแถวคืนมา** (ท่อเขียนเตือนไว้ในคำตอบเอง)
 *     ฝั่งกราฟต้องเติมวันว่างเป็น 0 เสมอ ไม่งั้นเส้นลากข้ามวันที่ขายไม่ได้
 *     แล้วกราฟจะดูเหมือนร้านขายได้ทุกวัน */
async function fetchDaily(days: number, ช่วง?: { from: string; to: string }) {
  const ร้าน = เหมือนZORT ? `&store=${ร้านรายงาน}` : ''
  const res = await fetch(ช่วง ? `/api/web/core?daily=1&from=${ช่วง.from}&to=${ช่วง.to}${ร้าน}` : `/api/web/core?daily=1&days=${days}${ร้าน}`)
  const d = await res.json()
  if (!res.ok || d?.error) throw new Error(d?.error ?? `HTTP ${res.status}`)
  /* ขอช่วงวันเอง ⇒ ต้องเห็น from/to สะท้อนกลับก่อนเชื่อ (ท่อรุ่นเก่าเมิน from/to แล้วตอบช่วงนับจากวันนี้ · CEO 02:57) */
  if (ช่วง && (d?.from !== ช่วง.from || d?.to !== ช่วง.to)) throw new Error(`ท่อยอดรายวันไม่ได้ใช้ช่วง ${ช่วง.from}–${ช่วง.to} ที่ขอ`)
  /* ขอ store แล้วต้องเห็นสะท้อน (ท่อ daily ตอบคีย์ store ระดับบน — ยืนยัน 1 ธ.ค.) ไม่งั้นกราฟรวมสองร้านเงียบ ๆ */
  if (เหมือนZORT && d?.store !== ร้านรายงาน) throw new Error(`ท่อยอดรายวันไม่ได้ใช้ร้าน ${ร้านรายงาน} ที่ขอ (ได้ ${String(d?.store)})`)
  return (Array.isArray(d.days) ? d.days : []) as { day: string; orders: number; sales: number }[]
}

// ⚠️ ZORT ตั้งต้นที่ "ย้อนหลัง 3 เดือน" — เราจึงต้องมีช่วงนั้นให้เลือกด้วย
/* ช่วงเวลา — ไล่ให้ครบตามที่ ZORT มี (กดดูเอง 15 ก.ย. 2569: 1/3/6 เดือน · 1 ปี · วันนี้ · เมื่อวาน · เดือนนี้ · เดือนที่แล้ว)
   ⚠️ **ของเรายังไม่มี "เมื่อวาน · เดือนนี้ · เดือนที่แล้ว"** เพราะจอนี้คิดช่วงจาก "ย้อนหลัง N วัน" อย่างเดียว
      ⇒ สามอันนั้นต้องเลือกช่วงวันเองได้ก่อน (งานคนละชิ้น) · เขียนไว้ในรายงานแล้ว ไม่แกล้งใส่ตัวเลือกที่ให้ช่วงผิด */
/* 🗓 `เดือนแบบZORT` = นับแบบ ZORT: วันที่ 1 ของเดือนที่ถอยไป N เดือน (ไม่ใช่ N วันนับถอย) — 16 ต.ค. 2569
   หลักฐาน: จอรายการขาย ZORT "ย้อนหลัง 3 เดือน" = 1/7/2569–15/10/2569 · รายงานลูกค้า 1/7–16/10 (สองจอ เครื่องมือช่วงวันตัวเดียวกัน)
   ⚠️ 6 เดือน / 1 ปี ยังไม่ได้วัดกับจอ ZORT ⇒ คงแบบนับถอยเป็นวันไว้ ไม่เดาให้ */
const PERIODS: { days: number; label: string; เดือนแบบZORT?: number }[] = [
  { days: 1, label: 'วันนี้' },
  { days: 7, label: 'ย้อนหลัง 7 วัน' },
  { days: 30, label: 'ย้อนหลัง 1 เดือน', เดือนแบบZORT: 1 },
  { days: 90, label: 'ย้อนหลัง 3 เดือน', เดือนแบบZORT: 3 },
  { days: 180, label: 'ย้อนหลัง 6 เดือน' },
  { days: 365, label: 'ย้อนหลัง 1 ปี' },
]

/** รวมยอดรายวันเป็นถัง วัน/เดือน/ไตรมาส/ปี — ZORT มีปุ่มสี่อันนี้ที่มุมขวาล่างของกราฟ */
type Bucket = 'day' | 'month' | 'quarter' | 'year'
const BUCKETS: { id: Bucket; label: string }[] = [
  { id: 'day', label: 'วัน' },
  { id: 'month', label: 'เดือน' },
  { id: 'quarter', label: 'ไตรมาส' },
  { id: 'year', label: 'ปี' },
]
function bucketKey(date: string, b: Bucket): string {
  const [y, m] = date.split('-')
  if (b === 'year') return y
  if (b === 'quarter') return `${y}-Q${Math.floor((Number(m) - 1) / 3) + 1}`
  if (b === 'month') return `${y}-${m}`
  return date
}
/** ป้ายแกนนอนแบบ ZORT ตามขนาดช่วง: วัน "01 ส.ค." · เดือน "ส.ค./2569" (แบบกราฟรายงานลูกค้าของ ZORT) · ไตรมาส "Q3/2569" · ปี "2569" (พ.ศ.) */
function ป้ายช่วงZORT(k: string): string {
  const พศ = (y: string) => String(Number(y) + 543)
  let m: RegExpMatchArray | null
  if ((m = k.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[3]} ${TH_MONTH_SHORT[Number(m[2]) - 1] ?? ''}`
  if ((m = k.match(/^(\d{4})-(\d{2})$/))) return `${TH_MONTH_SHORT[Number(m[2]) - 1] ?? ''}/${พศ(m[1])}`
  if ((m = k.match(/^(\d{4})-Q(\d)$/))) return `Q${m[2]}/${พศ(m[1])}`
  if ((m = k.match(/^(\d{4})$/))) return พศ(m[1])
  return k
}
function groupDaily(daily: Report['daily'], b: Bucket): Report['daily'] {
  if (b === 'day') return daily
  const map = new Map<string, { sales: number; orders: number }>()
  for (const d of daily) {
    const k = bucketKey(d.date, b)
    const cur = map.get(k) ?? { sales: 0, orders: 0 }
    cur.sales += d.sales
    cur.orders += d.orders
    map.set(k, cur)
  }
  return Array.from(map.entries()).map(([date, v]) => ({ date, ...v }))
}

/** ดาวน์โหลดสรุปยอดขายเป็นไฟล์ Excel เปิดได้ (CSV + BOM ให้ Excel อ่านภาษาไทยออก)
 *  ⚠️ ZORT มีปุ่มนี้จริง ⇒ ของเราต้องทำงานจริงด้วย ไม่ใช่ปุ่มประดับ */
function downloadSummary(report: Report) {
  const lines = [
    ['ช่วงวันที่', `${report.range.from} ถึง ${report.range.to}`],
    /* ⚠️ null = ท่อไม่ได้บอก ⇒ ไฟล์ต้องเขียน "ยังไม่รู้" ไม่ใช่ 0 และไม่ใช่คำว่า null
       (ไฟล์นี้ถูกเอาไปทำบัญชีต่อ — 0 ในไฟล์คือตัวเลขที่คนเชื่อ) */
    ['ยอดขายรวม (บาท)', report.totals.sales === null ? 'ยังไม่รู้ — ท่อไม่ได้ส่งยอดมา' : String(report.totals.sales)],
    ['จำนวนใบขาย', report.totals.orders === null ? 'ยังไม่รู้ — ท่อไม่ได้ส่งจำนวนมา' : String(report.totals.orders)],
    ['เฉลี่ยต่อใบ (บาท)', report.totals.avg === null ? 'ยังไม่รู้' : String(Math.round(report.totals.avg))],
    /* 🔴 **ไฟล์ที่โหลดออกไปต้องมีคำกำกับเหมือนบนจอ** — ไม่งั้นยอดที่ยังไม่หักใบคืน
       หลุดออกไปอยู่ในไฟล์ที่คนเอาไปทำบัญชีต่อ โดยไม่มีอะไรบอกว่ามันเกินจริง
       ⚠️ ดึงไม่สำเร็จก็ต้องเขียนว่า "ยังไม่รู้" ห้ามเว้นว่างหรือใส่ 0 */
    report.returns === null
      ? ['ใบขายในช่วงนี้ที่ถูกคืน', 'ยังไม่รู้ — ท่ออ่านตารางใบคืนไม่ได้ (ยอดขายข้างบนยังไม่ได้หักใบคืน)']
      : ['ใบขายในช่วงนี้ที่ถูกคืน (ใบ)', String(report.returns.count)],
    ...(report.returns === null ? [] : [
      ['มูลค่าที่ถูกคืน (บาท)', String(report.returns.amount)],
      /* ✅ ไม่ใช่ "โดยประมาณ" อีกแล้ว — ท่อจับคู่ใบคืนกับใบขายในขอบเขตเดียวกับตัวกรองนี้ */
      ['ยอดขายสุทธิหลังหักใบคืน (บาท)', report.totals.sales === null
        ? 'ยังไม่รู้ — ท่อไม่ได้ส่งยอดขายมา จึงหักใบคืนไม่ได้'
        : String(Math.round((report.totals.sales - report.returns.amount) * 100) / 100)],
      /* 🔴 ขอบเขตต้องมาจากท่อ ไม่ใช่เขียนเอง — ท่อรู้ว่าตัวเองจับคู่ด้วยอะไร */
      ...(report.returnsScope ? [['ขอบเขตการหักใบคืน', report.returnsScope]] : []),
      /* 🔴 ใบคืนที่หาใบขายต้นทางไม่เจอ = ไม่ได้ถูกหัก ⇒ ต้องอยู่ในไฟล์ด้วย
         ไฟล์ออกนอกระบบไปแล้ว คนที่เอาไปทำบัญชีไม่มีทางย้อนมาอ่านคำเตือนบนจอ */
      ...(report.unmatchedReturns && report.unmatchedReturns.count > 0
        ? [['⚠️ ใบคืนที่หาใบขายต้นทางไม่เจอ (ยังไม่ได้หัก)',
            `${report.unmatchedReturns.count} ใบ · ${report.unmatchedReturns.amount} บาท · นับรวมทุกร้าน/ทุกช่องทาง ไม่ผูกกับตัวกรองนี้`]]
        : []),
      ...(report.returnsSyncComplete === false
        ? [['🔴 คำเตือน', 'ตารางใบคืนยังซิงก์ไม่ครบ — ยอดสุทธิข้างบนหักไม่ครบ']]
        : []),
      ['หมายเหตุ', 'ยอดขายรวมด้านบนยังไม่ได้หักใบคืน — ใช้บรรทัด "ยอดขายสุทธิหลังหักใบคืน" แทน'],
    ]),
    [],
    ['วันที่', 'ยอดขาย (บาท)', 'จำนวนใบ'],
    ...report.daily.map((d) => [d.date, String(d.sales), String(d.orders)]),
    [],
    ['ช่องทาง', 'ยอดขาย (บาท)', 'จำนวนใบ'],
    ...report.channels.map((c) => [c.name, String(c.sales), String(c.orders)]),
  ]
  const csv = lines.map((r) => (r ?? []).map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `สรุปยอดขาย-${report.range.from}-ถึง-${report.range.to}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/* 📤 ปุ่ม Excel เพิ่มตามที่ ZORT มี (ZORT มี 7 ปุ่มในหน้านี้ · ของเราเดิมมี 1)
   🔴 **ทำเฉพาะที่ข้อมูลอยู่บนจอแล้ว** — ตามสินค้า กับ รายวัน
      ที่ยังไม่ทำ: กำไรจากการขาย/กำไรรวม (ยังไม่มีนิยามต้นทุน · CEO รับไล่) · รายเดือน (จอนี้ไม่ได้ดึงรายเดือน)
   ⚠️ ทุกไฟล์ต้องมีบรรทัดช่วงวันที่กำกับ ไม่งั้นเปิดทีหลังไม่รู้ว่าเป็นของช่วงไหน */
/* 🔴 **กันช่องที่ขึ้นต้นด้วย `=` `+` `-` `@` ถูก Excel อ่านเป็นสูตร** (ฝั่งท่อเตือน 16 ก.ย. 2569)
   ชื่อสินค้าของร้านขึ้นต้นด้วย `-` ได้จริง ⇒ เปิดไฟล์แล้ว Excel จะพยายามคำนวณ
   ⇒ เติม `'` ข้างหน้า (Excel แสดงเป็นข้อความ ไม่ติดเครื่องหมายในเซลล์) */
function csvCell(v: unknown): string {
  const t = String(v ?? '')
  const safe = /^[=+\-@]/.test(t) ? `'${t}` : t
  return `"${safe.replace(/"/g, '""')}"`
}

function saveCsv(name: string, lines: (string[] | null)[]) {
  const csv = lines.map((r) => (r ?? []).map(csvCell).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/* 📤 ไฟล์ "ยอดขายตามสินค้า"
   🔴 **ยิงคำขอของตัวเองตอนกด ห้ามใช้รายการที่แสดงบนจอ** (ฝั่งท่อจับได้ 16 ก.ย. 2569)
      บนจอขอมาแค่ `limit=10` เพื่อแสดง 10 อันดับ ⇒ ถ้าเอาไปทำไฟล์ คนเปิดไฟล์จะนึกว่า
      ร้านขายแค่ 10 อย่าง **โดยไม่มีอะไรบอกว่าไม่ครบ** (คลาสเดียวกับ "เลขเพื่อแสดงผล ห้ามใช้ตัดสินใจ")
   🔴 **ไม่ครบต้องเขียนบนหัวไฟล์** — ท่อรุ่นเก่ายังตัดที่ 100 รหัส (ยิงดูแล้ว 16 ก.ย.: limitApplied 100 · clamped)
      ⇒ เช็ค `complete === true` + `totalSkus` ก่อน ถ้าไม่ครบให้ขึ้นบรรทัดเตือนเป็นบรรทัดแรกของไฟล์ */
async function downloadByProduct(report: Report): Promise<string> {
  const { from, to } = report.range
  const r = await fetch(`/api/web/core?list=topproducts&from=${from}&to=${to}&limit=5000`)
  const d = await r.json().catch(() => null)
  if (!r.ok || !d || d.error || !Array.isArray(d.items)) {
    return `ดึงยอดขายรายสินค้าไม่สำเร็จ — ไม่ได้สร้างไฟล์ (${d?.error ?? `HTTP ${r.status}`})`
  }
  const items = d.items as { sku: string; name: string; qty: number; amount?: number | null }[]
  const complete = d.complete === true
  const totalSkus = typeof d.totalSkus === 'number' ? d.totalSkus : null
  const warn = complete
    ? null
    : ['⚠️ ไฟล์นี้ไม่ครบ',
      totalSkus !== null
        ? `ได้ ${items.length} จาก ${totalSkus} รหัส — เซิร์ฟเวอร์ตัดจำนวนรายการที่ส่งได้`
        : `ได้ ${items.length} รหัส · เซิร์ฟเวอร์ยังไม่บอกจำนวนรหัสทั้งหมด ⇒ **ยังไม่รู้ว่าครบหรือไม่**`]
  saveCsv(`ยอดขายตามสินค้า-${from}-ถึง-${to}`, [
    ...(warn ? [warn, null] : []),
    ['ช่วงวันที่', `${from} ถึง ${to}`],
    /* 🔴 ต้องบอกว่ายอดนี้คิดจากบรรทัดสินค้า ไม่ใช่หัวใบ — คนเอาไปเทียบกับยอดรวมแล้วจะงง */
    ['ที่มา', 'คิดจากบรรทัดสินค้าในใบขาย (ไม่รวมส่วนลดท้ายบิล/ค่าส่ง) ⇒ ผลรวมไม่เท่ากับยอดขายรวมของช่วง'],
    ['จำนวนรหัสในไฟล์', String(items.length)],
    ['จำนวนรหัสทั้งหมดในเงื่อนไขนี้', totalSkus !== null ? String(totalSkus) : 'ยังไม่รู้ (เซิร์ฟเวอร์ไม่ได้บอก)'],
    null,
    ['รหัสสินค้า', 'สินค้า', 'จำนวน', 'ยอดขาย (บาท)'],
    ...items.map((p) => [p.sku, p.name, String(p.qty), p.amount == null ? '' : String(p.amount)]),
  ])
  return complete
    ? ''
    : (totalSkus !== null
      ? `ไฟล์ไม่ครบ — ได้ ${items.length} จาก ${totalSkus} รหัส (เขียนเตือนไว้บรรทัดแรกของไฟล์แล้ว)`
      : `ยังไม่รู้ว่าไฟล์ครบหรือไม่ — ได้ ${items.length} รหัส (เขียนเตือนไว้ในไฟล์แล้ว)`)
}

function downloadDaily(report: Report) {
  saveCsv(`ยอดขายรายวัน-${report.range.from}-ถึง-${report.range.to}`, [
    ['ช่วงวันที่', `${report.range.from} ถึง ${report.range.to}`],
    ['หมายเหตุ', 'ยอดรายวันยังไม่ได้หักใบคืน — ดูยอดสุทธิที่ไฟล์สรุปยอดขาย'],
    null,
    ['วันที่', 'ยอดขาย (บาท)', 'จำนวนใบ'],
    ...report.daily.map((d) => [d.date, String(d.sales), String(d.orders)]),
  ])
}

/* 📤 ไฟล์ "ยอดขายรายเดือน" — ZORT มีปุ่ม Export สรุปยอดขายรายเดือน (อ่านจอจริง 20 ต.ค. 2569 ด้วย REA)
   รวมจากยอดรายวันบนจอ (`daily` เติมครบทุกวันในช่วงแล้ว) ด้วยตัวจัดกองเดียวกับกราฟ ⇒ ผลรวมเท่ายอดรายวันเสมอ
   ⚠️ เดือนแรก/เดือนท้ายอาจไม่เต็มเดือน — เขียนช่วงวันที่กำกับไว้บรรทัดแรก */
function downloadMonthly(report: Report) {
  saveCsv(`ยอดขายรายเดือน-${report.range.from}-ถึง-${report.range.to}`, [
    ['ช่วงวันที่', `${report.range.from} ถึง ${report.range.to}`],
    ['หมายเหตุ', 'รวมจากยอดรายวัน · ยังไม่ได้หักใบคืน · เดือนแรกและเดือนท้ายนับเฉพาะวันที่อยู่ในช่วง'],
    null,
    ['เดือน', 'ยอดขาย (บาท)', 'จำนวนใบ'],
    ...groupDaily(report.daily, 'month').map((d) => [d.date, String(d.sales), String(d.orders)]),
  ])
}

// สีประจำช่องทาง — เทียบจากชื่อจริงใน ZORT ไม่ตรงกับใครใช้สีเทา
function chanColor(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('shopee')) return 'bg-orange-500'
  if (n.includes('lazada')) return 'bg-indigo-500'
  if (n.includes('tiktok')) return 'bg-gray-900'
  if (n.includes('gucut')) return 'bg-red-500'
  if (n.includes('pos') || n.includes('หน้าร้าน')) return 'bg-emerald-500'
  return 'bg-gray-400'
}

function pct(cur: number, prev: number): { text: string; tone: 'up' | 'down' | 'flat' } {
  if (!prev) return cur ? { text: 'ใหม่', tone: 'up' } : { text: '—', tone: 'flat' }
  const p = ((cur - prev) / prev) * 100
  if (Math.abs(p) < 0.05) return { text: '0%', tone: 'flat' }
  return { text: `${p > 0 ? '+' : ''}${p.toFixed(1)}%`, tone: p > 0 ? 'up' : 'down' }
}

function PctBadge({ cur, prev }: { cur: number; prev: number }) {
  const { text, tone } = pct(cur, prev)
  const cls =
    tone === 'up' ? 'text-emerald-600 bg-emerald-50' : tone === 'down' ? 'text-red-500 bg-red-50' : 'text-gray-400 bg-gray-50'
  return <span className={`text-[11.5px] font-semibold px-1.5 py-0.5 rounded-md ${cls}`}>{text}</span>
}

/* กราฟยอดขาย — SVG ล้วน ไม่พึ่งไลบรารี
   🔴 **ค่าเริ่มต้นเป็น "เส้นล้วน" ให้เหมือน ZORT** (สเปกเมนู 2 ข้อ 9 · ท่านประธานสั่ง 15 ก.ย. 2569)
      ของเดิม (แท่งยอดขาย + เส้นจำนวนใบทับ) **ไม่ได้ทิ้ง** — ย้ายไปอยู่ในปุ่มสลับชนิดกราฟ (ข้อ 5)
   ⚠️ สองชนิดนี้ตอบคนละคำถาม: เส้น = ยอดขายอย่างเดียว · แท่ง = ยอดขาย + จำนวนใบ
      ⇒ ปุ่มสลับต้องบอกด้วยว่าอันไหนกำลังดูอยู่ ไม่ใช่สลับแล้วเงียบ */
function TrendChart({ daily, kind }: { daily: Report['daily']; kind: 'line' | 'bar' }) {
  const W = 720, H = 200, PAD = 8
  const maxSales = Math.max(...daily.map((d) => d.sales), 1)
  const maxOrders = Math.max(...daily.map((d) => d.orders), 1)
  const n = daily.length
  const bw = Math.min(40, ((W - PAD * 2) / n) * 0.55)
  const x = (i: number) => PAD + ((W - PAD * 2) * (i + 0.5)) / n
  /* 🔴 ป้ายวันใต้กราฟ: เดิมพิมพ์ทุกวัน (ตัวเลขวันเปล่า ๆ) ⇒ ช่วง 3 เดือน 110 ป้ายซ้อนกันอ่านไม่ออก (เห็นในภาพ 19 ต.ค. 2569)
     ⇒ พิมพ์ราว 12 ป้าย · รูปแบบ "01 ส.ค." แบบ ZORT (มีเดือน เพราะช่วงยาวข้ามเดือน เลขวันเปล่าแยกเดือนไม่ได้) */
  const ทุก = Math.max(1, Math.ceil(n / 12))
  const ป้ายวัน = (i: number) => {
    if (i % ทุก !== 0) return ''
    const t = String(daily[i]?.date ?? '')
    return /^\d{4}-\d{2}-\d{2}/.test(t) ? `${t.slice(8, 10)} ${TH_MONTH_SHORT[Number(t.slice(5, 7)) - 1] ?? ''}` : ''
  }
  const line = daily
    .map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${(H - 24 - (d.orders / maxOrders) * (H - 48)).toFixed(1)}`)
    .join(' ')
  /* 📐 โหมดเหมือน ZORT: เส้นล้วนวาดแบบ ZORT (แกนตั้ง · เส้นตาราง · คำอธิบายเส้น · ป้ายวันเอียง) — เลขชุดเดียวกัน · ชนิดแท่งยังเป็นของเดิม */
  if (เหมือนZORT && kind === 'line') {
    /* 📐 ภาพ ZORT 29 พ.ย. 2569 (02-รายงาน-ยอดขาย): กราฟยอดขายมีจุดกลมทุกค่า + จุดบนคำอธิบายเส้น ⇒ เปิด จุด (แกนเริ่ม 0 · ป้ายแนวนอนเมื่อ ≤6 จุด มาจากตัวร่วม) */
    return <div className="w-[528px] max-w-full"><ZortLineChart จุด กว้างวิว={528} legend="ยอดขายรวม" ป้ายกำกับ="กราฟเส้นยอดขายรายวัน"
      points={daily.map((d) => ({ label: ป้ายช่วงZORT(String(d.date ?? '')), value: d.sales }))} /></div>  /* ZORT /Dashboard/SalesReport ที่ 1440: svg 528×300 (DOM 1 ธ.ค.) */
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img"
      aria-label={kind === 'line' ? 'กราฟเส้นยอดขายรายวัน' : 'กราฟแท่งยอดขายรายวัน พร้อมเส้นจำนวนใบ'}>
      {/* ── ชนิด "เส้นล้วน" (ค่าเริ่มต้น · เหมือน ZORT) — เส้นเดียวคือ **ยอดขาย** ไม่ใช่จำนวนใบ ── */}
      {kind === 'line' && (
        <>
          <path
            d={daily
              .map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${(H - 24 - (d.sales / maxSales) * (H - 48)).toFixed(1)}`)
              .join(' ')}
            fill="none" strokeWidth={2} className="stroke-violet-500" strokeLinejoin="round" strokeLinecap="round"
          />
          {daily.map((d, i) => (
            <g key={d.date}>
              <circle cx={x(i)} cy={H - 24 - (d.sales / maxSales) * (H - 48)} r={2.5} className="fill-violet-500" />
              <text x={x(i)} y={H - 8} textAnchor="middle" className="fill-gray-400 text-[10px]">
                {ป้ายวัน(i)}
              </text>
            </g>
          ))}
        </>
      )}
      {kind === 'bar' && daily.map((d, i) => {
        const h = (d.sales / maxSales) * (H - 48)
        return (
          <g key={d.date}>
            <rect x={x(i) - bw / 2} y={H - 24 - h} width={bw} height={Math.max(h, 1)} rx={4} className="fill-blue-500/80" />
            <text x={x(i)} y={H - 8} textAnchor="middle" className="fill-gray-400 text-[10px]">
              {ป้ายวัน(i)}
            </text>
            {/* เลขบนแท่ง: เฉพาะช่วงไม่เกิน 31 วัน — ช่วงยาวกว่านั้นเลขซ้อนกันเหมือนป้ายวัน */}
            {d.sales > 0 && n <= 31 && (
              <text x={x(i)} y={H - 30 - h} textAnchor="middle" className="fill-gray-500 text-[10px] font-medium">
                {d.sales >= 1000 ? `${(d.sales / 1000).toFixed(d.sales >= 10000 ? 0 : 1)}K` : Math.round(d.sales)}
              </text>
            )}
          </g>
        )
      })}
      {kind === 'bar' && (
        <>
          <path d={line} fill="none" strokeWidth={2} className="stroke-emerald-500" strokeLinejoin="round" strokeLinecap="round" />
          {daily.map((d, i) => (
            <circle key={d.date} cx={x(i)} cy={H - 24 - (d.orders / maxOrders) * (H - 48)} r={3} className="fill-emerald-500" />
          ))}
        </>
      )}
      {/* ⑩ ป้ายแกน x — ZORT มี ของเราไม่มี (สเปกข้อ 10) */}
      <text x={W / 2} y={H - 1} textAnchor="middle" className="fill-gray-400 text-[10px]">ช่วงเวลา</text>
    </svg>
  )
}

/* ③④ dropdown "ยอดขายรวม ▾" มุมขวาบนของกล่อง — ZORT มีทั้งสองกล่อง (สเปกข้อ 3–4)
   🔴 **ของเรามีชนิดเดียวจริง ๆ** ⇒ ตัวเลือกอื่นต้องปิดไว้และบอกว่ายังไม่มี
      ห้ามใส่ตัวเลือกที่เลือกแล้วไม่มีอะไรเกิดขึ้น (กติกาในใบ: ห้ามปุ่มหลอก)
   📌 ตัวเลือกของ ZORT ที่เห็นในจอเดียวกัน: ยอดขายรวม · ยอดขายตามหมวดหมู่
      (ตามหมวดหมู่ยังทำไม่ได้ เพราะยอดขายรายสินค้าที่ท่อส่งมา **ไม่มีหมวดหมู่ติดมาด้วย**) */
function ReportKindSelect({ ประตู, value = 'total', onChange, withCategory = false }: {
  ประตู: ประตูกำไร
  value?: 'total' | 'cat'
  onChange?: (v: 'total' | 'cat') => void
  /** ZORT มี "ยอดขายตามหมวดหมู่" เฉพาะ dropdown ของกล่องกราฟ (typeoption) — กล่องสรุป (salessummary) ไม่มี (อ่านจอจริง 16 ต.ค. 2569) */
  withCategory?: boolean
}) {
  return (
    <select
      value={value}
      onChange={(e) => { const v = e.target.value; if (v === 'total' || v === 'cat') onChange?.(v) }}
      /* 📏 โหมดเหมือน ZORT (วัด DOM /Dashboard/SalesReport 20 ต.ค. 2569): Boon 14 สูง 40 ชิดขวา · กล่องสรุปกว้าง 130 · กล่องกราฟกว้าง 154
         (รอบแรกใส่ 163 ซึ่งกะจากภาพ 1600 โดยไม่หาร 1.25 — วัดซ้ำแล้วแก้) */
      className={คลาสตัวเลือก('text-[12.5px] border border-gray-300 rounded px-2 py-1 bg-white text-gray-700 max-w-full min-w-0', `${withCategory ? 'w-[154px]' : 'w-[130px]'} max-w-full ml-auto`)}
      /* 🔄 **แก้ป้าย 15 ก.ย. 2569** — เดิมเขียนว่า "ยังไม่มี" เพราะท่อไม่ส่งหมวดมา
         ตอนนี้ท่อส่งแล้ว (b0a4aa3 · `by=category` รวมให้ฝั่งเซิร์ฟเวอร์ 36 หมวด)
         ⇒ ที่ยังขาดคือ **จอยังไม่ได้ทำ** ไม่ใช่ข้อมูลไม่มี · เขียนให้ตรงกับความจริงปัจจุบัน
         (ข้อความที่เคยถูกแล้วไม่มีใครกลับมาแก้ = โกหกเงียบ ๆ — บทเรียนเดิมของโปรเจกต์นี้) */
    >
      <option value="total">ยอดขายรวม</option>
      {withCategory && <option value="cat">ยอดขายตามหมวดหมู่</option>}
      {/* 🔴 ZORT มีสองตัวนี้ในจอเดียวกัน — ของเรา **ยังคำนวณไม่ได้** ⇒ คงช่องไว้ให้ผังตรง **แต่ห้ามโชว์ 0**
             🔎 **แคบลงแล้ว 18 ก.ย. 2569** (อ่านโค้ดจอ "ปรับต้นทุนสินค้า" ของ ZORT · อ่านอย่างเดียว):
                ZORT เก็บต้นทุนไว้ที่ **บรรทัดการเคลื่อนไหวสต็อก** (แก้เป็น `totalprice` ต่อบรรทัด)
                และมีเส้นคิดต้นทุนให้ชื่อ `dogetCalculateProductCostByStockMovements`
                รับ `stockmovementids` + `calculatecosttype` ⇒ **ฐานต้นทุนของเขาคือระดับการเคลื่อนไหว
                ไม่ใช่ราคาซื้อของตัวสินค้า** และมี "ชนิดการคิดต้นทุน" มากกว่าหนึ่งแบบ
             ⇒ ที่ยังขาดจริง ๆ คือ **กระจกเราไม่ได้เก็บต้นทุนรายการเคลื่อนไหว** (เก็บแต่ราคาซื้อรายสินค้า)
                ถ้าจะทำกำไรให้ตรงกับ ZORT ต้องดึงชั้นนี้เข้ากระจกก่อน — ไม่ใช่แค่เลือกสูตร
             🧪 **ทางลัดที่ลองแล้วยังใช้ไม่ได้ (18 ก.ย. 2569) — จดไว้กันคนถัดไปลองซ้ำ**
                Shopee ส่งช่อง `cost_of_goods_sold` มาในข้อมูลการเงินรายใบจริง (เห็นใน `fieldsSeen` 86 ช่อง)
                🔴 **แต่ค่าที่ส่งมา = ราคาขาย** เพราะร้านไม่ได้กรอกต้นทุนไว้ในระบบ Shopee
                   ⇒ เอามาคิดกำไรจะได้ **กำไร 0 ทุกใบ** ซึ่งดูเหมือนคำนวณได้แต่ผิดสนิท
                ⚠️ เหตุผลสำคัญกว่าผล: ไม่ใช่ "Shopee ไม่ส่ง" (ถ้าเข้าใจแบบนั้นจะไปไล่ผิดที่)
                ⇒ **ทางนี้เปิดไว้ได้ ไม่ใช่ทางตาย** — วันที่ท่านประธานกรอกต้นทุนใน Shopee ช่องนี้ใช้ได้ทันที
                   (ฝั่งท่อเก็บ `cogs` ไว้แล้วแต่ยังไม่เอาไปคิด จนกว่าจะเจอใบที่ค่าต่างจากราคาขายจริง) */}
      {/* 🔑 **ธงมาจากท่อ จอไม่เทียบเกณฑ์เอง** (สัญญา `?costsince=1` · 5 ต.ค. 2569)
             ⚠️ ปิดอยู่มีได้ **หกเหตุ** ⇒ ป้ายสร้างจากสภาพ ไม่เขียนตาย
                (ท่อรุ่นเก่า · ยังไม่เริ่มตรึง · ช่วงไม่มีบรรทัดขาย · แปลไม่ได้ · ยังไม่ถึงเกณฑ์ · ถามไม่สำเร็จ)
             🔴 **ยอดรวม ≠ รายบรรทัด** — ธงนี้คุมแค่ยอดรวม เพราะการบวกข้ามบรรทัดที่ขาดต้นทุน
                ทำให้ต้นทุนรวมต่ำเกินจริง ⇒ กำไรรวมสูงเกินจริง · ความจริงรายบรรทัดไม่เกี่ยวกัน */}
      {/* 🔴 ตรวจ3 21 ธ.ค. 2569: ท่อตอบ "ถึงเกณฑ์" แล้วตัวเลือกเปิด แต่จอ **ยังไม่มีโค้ดคิดกำไร**
             (onChange รับแค่ total/cat ⇒ เลือกแล้วตัวเลขไม่เปลี่ยน ตัวเลือกเด้งกลับ = ปุ่มหลอก ผิดกติกาข้างบน)
             ⇒ ปิดไว้เสมอจนกว่าจะทำจอกำไร · ป้ายบอกเหตุจริง: ท่อพร้อม แต่จอยังไม่ได้ทำ */}
      <option value="profit-sale" disabled>
        กำไรจากการขาย{` (${เปิดยอดรวมได้(ประตู) ? 'จอยังไม่ได้ทำ' : ป้ายสั้น(ประตู)})`}
      </option>
      <option value="profit-all" disabled>
        กำไรรวม{` (${เปิดยอดรวมได้(ประตู) ? 'จอยังไม่ได้ทำ' : ป้ายสั้น(ประตู)})`}
      </option>
    </select>
  )
}

/** 🕰 บอกอายุของตารางใบคืน — ท่อซิงก์ทุกชั่วโมงนาทีที่ :07
 *  🔴 **null = ไม่รู้ ห้ามเขียนว่าซิงก์หยุด** (ท่อรุ่นเก่าอาจไม่ส่งช่องนี้)
 *  ⚠️ เวลาจากท่อเป็น UTC ⇒ +7 ก่อนแสดง (บทเรียนเดิมทั้งโปรเจกต์) */
/* 🧾 **ยอดขายรวมแบบ ZORT** (ร้าน z1) — ตัวเลขบนหัวรายงานยอดขายของ ZORT ที่จะส่ง PEAK
   สูตรอยู่ที่ `lib/zort-sales-total.ts` (พิสูจน์ ส.ค. 2569 ตรง 8/8 ช่องทาง)
   ⚠️ ไม่แทนยอดรวมเดิมของจอนี้ — ตอบคนละคำถาม (ของเดิม: ทุกร้าน · ทุกสถานะชำระ · หักคืนตามวันขาย)
   ⚠️ ดึงสองชิ้น: ใบชำระครบร้าน z1 (ยอดรวมจากท่อ) + ใบคืนร้าน z1 ตามวันที่ใบคืน (ไล่ทุกหน้า) · ชิ้นไหนพลาด = ไม่รู้ ไม่ใช่ 0 */
function ZortSalesTotal({ from, to }: { from: string; to: string }) {
  const [ผล, setผล] = useState<ผลยอดแบบZORT | null>(null)
  useEffect(() => {
    let ยกเลิก = false
    setผล(null)
    ;(async () => {
      const ขาย = await fetch(`/api/web/core?${new URLSearchParams({ list: 'orders', from, to, store: 'z1', paystatus: 'Paid', limit: '1' })}`)
        .then((r) => r.json()).then((j) => (j && !j.error ? j.totalAmount : null)).catch(() => null)
      let คืน: แถวใบคืน[] | null = []
      for (let page = 1; page <= 20 && คืน; page++) {
        const j = await fetch(`/api/web/core?${new URLSearchParams({ list: 'returnorders', from, to, store: 'z1', limit: '200', page: String(page) })}`)
          .then((r) => r.json()).catch(() => null)
        if (!j || j.error || !Array.isArray(j.rows)) { คืน = null; break }
        คืน.push(...j.rows)
        if (!(typeof j.pages === 'number' && page < j.pages)) break
      }
      if (!ยกเลิก) setผล(ยอดขายแบบZORT({ ขายชำระแล้ว: ขาย, ใบคืน: คืน, ตั้งแต่: from, ถึง: to }))
    })()
    return () => { ยกเลิก = true }
  }, [from, to])
  return (
    <div className="text-[12.5px] text-gray-700 bg-blue-50/60 border border-blue-100 rounded px-3 py-2 mt-3 max-w-[360px] leading-relaxed">
      <b>ยอดขายรวมแบบ ZORT</b> (ร้านออนไลน์ z1 · ตัวเลขบนรายงานยอดขายของ ZORT)
      <br />
      {ผล === null ? <span className="text-gray-400">กำลังคิด…</span>
        : ผล.ยอด === null ? <span className="text-amber-800">ยังไม่รู้ — {ผล.เหตุไม่รู้}</span>
        : <>
            <b className="text-[15px] text-blue-700">{fmtMoney(ผล.ยอด)}</b> บาท
            <span className="block text-[11.5px] text-gray-500">
              = ใบชำระครบ {fmtMoney(ผล.ขายชำระแล้ว ?? 0)} − ใบคืนที่ออกในช่วงนี้ {fmtNum(ผล.คืนในช่วง?.ใบ ?? 0)} ใบ {fmtMoney(ผล.คืนในช่วง?.บาท ?? 0)}
              {' '}· หักตาม<b>วันที่ใบคืน</b> แบบ ZORT (ไม่ใช่วันขาย) · ไม่รวมร้าน z2
            </span>
          </>}
    </div>
  )
}

function ReturnsFreshness({ utc }: { utc: string | null }) {
  if (!utc) return null
  /* 🔑 แปลงที่เดียวทั้งระบบ — ท่อส่งเวลามา 3 รูปแบบ (ดู `มิลลิวินาทีจากท่อ` ใน lib/format.ts) */
  const ms = มิลลิวินาทีจากท่อ(utc)
  if (ms === null) return null
  const ageMin = Math.round((Date.now() - ms) / 60000)
  const th = new Date(ms + 7 * 3600e3)
  const p = (n: number) => String(n).padStart(2, '0')
  const at = `${p(th.getUTCDate())}/${p(th.getUTCMonth() + 1)} ${p(th.getUTCHours())}:${p(th.getUTCMinutes())} น.`
  const stale = ageMin > 120
  return (
    <p className={`text-[11.5px] mt-2 text-center ${stale ? 'text-amber-800' : 'text-gray-400'}`}>
      {stale ? '🔴 ' : '🕰 '}ตารางใบคืนซิงก์ล่าสุด <b>{at}</b> ({ageMin < 60 ? `${ageMin} นาที` : `${Math.floor(ageMin / 60)} ชม.`}ที่แล้ว)
      {stale && <> — ควรซิงก์ทุกชั่วโมง <b>ตัวซิงก์น่าจะหยุด</b> ยอดที่หักอาจไม่ครบ</>}
    </p>
  )
}

/** วันที่แบบตัวเลขของ ZORT "1/8/2569" (วัน/เดือน/ปี พ.ศ. ไม่เติมศูนย์) — รับ YYYY-MM-DD */
export default function SalesReportPage() {
  /* ① ค่าเริ่มต้นเป็น "ย้อนหลัง 3 เดือน" ให้เหมือน ZORT (สเปกเมนู 2 ข้อ 1)
     ⚠️ เปลี่ยนค่านี้แล้วตัวเลขบนจอจะกระโดดขึ้นทันที **ไม่ใช่บั๊ก** — คนละช่วงเวลากับของเดิม */
  const [days, setDays] = useState(90)
  /* ⑤ ชนิดกราฟ — เริ่มที่เส้นล้วนเหมือน ZORT · ของเดิม (แท่ง+เส้นจำนวนใบ) ยังเลือกได้ */
  const [chartKind, setChartKind] = useState<'line' | 'bar'>('line')
  /* ②–④/⑥ ตัวเลือกที่ ZORT มีแต่ของเรายังทำไม่ได้จริง — **ต้องบอกตรง ๆ ห้ามเป็นปุ่มหลอก** */
  const [advOpen, setAdvOpen] = useState(false)
  /** ⑥ ช่องค้นหาเหนือตาราง — กรอง **เฉพาะแถวที่โหลดมาแล้ว** ⇒ ต้องเขียนขอบเขตไว้ข้าง ๆ */
  const [tableQ, setTableQ] = useState('')
  /** ผลการส่งออกไฟล์ล่าสุด — ไม่ครบ/ล้มเหลวต้อง **ขึ้นบนจอด้วย** ไม่ใช่ซ่อนไว้ในไฟล์อย่างเดียว */
  const [exportNote, setExportNote] = useState('')
  /* 🏬 **ยอดขายตามคลัง/สาขา** — แท็บนี้เดิมกรอง "ช่องทางที่ชื่อมีคำว่า POS/หน้าร้าน"
     ซึ่งเป็น **คนละแกนกับ ZORT** (ZORT แบ่งตาม *คลัง* โกดัง/KLD/ANJ ไม่ใช่ช่องทางขาย)
     ตอนนี้ท่อมี `warehouse_code` แล้ว (gucut-web 270f04e) ⇒ แบ่งตามคลังจริงได้
     🔴 **ข้อมูลคลังเต็มเฉพาะใบ 1–15 ก.ย. 2569** ใบก่อนหน้าเป็น null จนกว่าจะกวาดย้อนหลังเสร็จ
        ⇒ ใบที่ยังไม่รู้คลัง **ต้องเป็นกองของตัวเอง** ห้ามยัดเข้าคลังไหน ห้ามตัดทิ้ง (ฝั่งท่อกำชับ) */
  /** รายชื่อคลังทั้งหมด (list=warehouses) — กราฟโหมด ZORT วาดทุกคลังจากรายชื่อ ไม่ใช่จากยอด (CEO ใบ 1206-152701) */
  const [whList, setWhList] = useState<{ code: string; name: string }[]>([])
  const รหัสคลังทั้งหมด = useMemo(() => whList.map((w) => w.code), [whList])
  const [whSales, setWhSales] = useState<{
    code: string; name: string; orders: number; sales: number
    /** 🔴 ใบคืนรายคลัง (ท่อ gucut-web 26cbd2e) — `null` = **อ่านใบคืนไม่ได้ ⇒ ยังไม่รู้** · `0` = อ่านได้และไม่มีใบคืนจริง
     *  ไม่มีคีย์เลย = ท่อรุ่นเก่า ⇒ คงขีดไว้เหมือนเดิม (สามอย่างนี้คนละความหมาย) */
    returns?: number | null; returnsAmount?: number | null
    salesZortStyle?: number | null; returnedOrders?: number | null; unpaidOrders?: number | null
  }[] | null>(null)
  const [whSalesErr, setWhSalesErr] = useState('')
  const [whLoading, setWhLoading] = useState(false)
  /** ข้อความขอบเขตของยอดรายคลัง — **มาจากท่อ ไม่ใช่จอเขียนเอง** (วันที่เริ่มเก็บคลังจะได้ไม่ค้าง) */
  const [whScope, setWhScope] = useState('')
  /** 🏬 คลังที่เลือกในแท็บคลัง (ว่าง = ทั้งหมด) — ZORT มี dropdown ตัวนี้กรองตารางสินค้าข้างล่าง */
  const [whPick, setWhPick] = useState('')
  const [whItems, setWhItems] = useState<{ sku: string; name: string; zortName?: string | null; qty: number; amount: number }[] | null>(null)
  const [whItemsErr, setWhItemsErr] = useState('')
  /* โหมด ZORT แท็บคลัง: ตารางสินค้าแบ่งหน้าละสิบแถว (เหมือน /Dashboard/BranchReport) — total จาก totalSkus ของท่อ (null = ไม่รู้) */
  const [whOff, setWhOff] = useState(0)
  const [whTotal, setWhTotal] = useState<number | null>(null)
  /* 🔎 คำค้นสินค้าที่ส่งไปท่อ (q=) · whQบนท่อ = ท่อสะท้อน applied.q กลับมาตรง (false = ท่อเก่ายังไม่รับ q ⇒ กรองได้แค่หน้านี้ + บอกบนจอ) */
  const [whQ, setWhQ] = useState('')
  const [whQบนท่อ, setWhQบนท่อ] = useState(true)
  const ตั้งคำค้นสินค้า = useCallback((q: string) => setWhQ(q.slice(0, 60)), [])
  const [report, setReport] = useState<Report | null>(null)
  /** วันอ้างอิงจาก ?asof= (ว่าง = วันนี้) — ใช้ขึ้นป้ายบอกบนจอ */
  const [ณวัน, setณวัน] = useState('')
  /* 📄 เลขหน้าของตารางยอดขายรายสินค้า (โหมดเหมือน ZORT) — ZORT ไล่ได้ทุกรหัส หน้าละ 10 เรียงตามยอดขาย (REA+ภาพ /Dashboard/SalesReport 20 ต.ค. 2569)
     หน้าแรกใช้ 10 แถวที่โหลดมากับรายงาน · หน้าอื่นยิง topproducts เองด้วยช่วงเดียวกัน (ท่อรับ offset/limit · ทดสอบแล้ว 5+4=9 ไม่ซ้ำ) */
  const [สินค้าหน้า, setสินค้าหน้า] = useState<{ offset: number; rows: Report['topProducts']; err: string }>({ offset: 0, rows: null, err: '' })
  useEffect(() => { setสินค้าหน้า({ offset: 0, rows: null, err: '' }) }, [report?.range.from, report?.range.to])
  const ไปหน้าสินค้า = useCallback(async (off: number) => {
    if (!report) return
    if (off === 0) { setสินค้าหน้า({ offset: 0, rows: null, err: '' }); return }
    setสินค้าหน้า({ offset: off, rows: null, err: '' })
    try {
      const d = await fetch(`/api/web/core?list=topproducts&from=${report.range.from}&to=${report.range.to}&limit=10&offset=${off}&sort=amount${เหมือนZORT ? `&store=${ร้านรายงาน}` : ''}`).then((r) => r.json())
      if (!d || !Array.isArray(d.items)) throw new Error(String(d?.error ?? 'ท่อตอบผิดรูป'))
      if (เหมือนZORT && d?.applied?.store !== ร้านรายงาน) throw new Error(`ท่อสินค้าไม่ได้ใช้ร้าน ${ร้านรายงาน} ที่ขอ`)
      setสินค้าหน้า({ offset: off, err: '', rows: (d.items as { sku: string; name?: string; qty: number; amount?: number; category?: string }[])
        .map((r) => ({ name: r.name || r.sku, sku: r.sku, qty: r.qty, amount: r.amount, category: r.category })) })
    } catch (e) { setสินค้าหน้า({ offset: off, rows: [], err: e instanceof Error ? e.message : String(e) }) }
  }, [report])
  /** 📦 จัดกลุ่มตารางยอดขาย — `tableoption` ของ ZORT · ทำได้จริงตอนนี้: สินค้า · หมวดหมู่ (ท่อ `topproducts&by=category`) */
  const [tableBy, setTableBy] = useState<'sku' | 'cat' | 'channel' | 'wh' | 'customer'>('sku')
  type แถวหมวด = { category: string; qty?: number; amount?: number | null; skus?: number; orders?: number }
  const [catRows, setCatRows] = useState<แถวหมวด[] | null>(null)
  const [catErr, setCatErr] = useState('')
  const [catScope, setCatScope] = useState('')
  /** 👤 มุมมองลูกค้า — bycustomer ช่วงเดียวกับรายงาน · rows = รายที่มีชื่อ (ใบไม่ระบุชื่อแยกกอง ไม่ใช่คน) */
  const [custData, setCustData] = useState<{ rows: { name: string; sales: number | null }[]; namedTotal: number | null; truncated: boolean; unnamedSales: number | null } | null>(null)
  const [custErr, setCustErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshed, setRefreshed] = useState(new Date())
  const [tab, setTab] = useState<'all' | 'branch' | 'chan' | 'mkt'>('all')
  const router = useRouter()
  /* 18 ธ.ค. 2569: เปิดแท็บจากลิงก์ได้ (?tab=mkt ฯลฯ) — ZORT แยกหน้า /Dashboard/MKPReport เป็นลิงก์ของตัวเอง ⇒ ลิงก์ตรงมาแท็บ Marketplace ได้ */
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab')
    if (t === 'branch' || t === 'chan' || t === 'mkt') setTab(t)
  }, [])
  /* CEO ใบ 1206-154824 ข้อ 2: ZORT /Dashboard/MKPReport ไม่ไฮไลต์เมนูลูก 'ยอดขาย' ⇒ แท็บ Marketplace โหมด ZORT ปิดไฮไลต์ (ถอดเมื่อเปลี่ยนแท็บ/ออกจากหน้า) */
  useEffect(() => {
    if (!(เหมือนZORT && tab === 'mkt')) return
    document.documentElement.setAttribute('data-zort-no-active', '1')
    return () => document.documentElement.removeAttribute('data-zort-no-active')
  }, [tab])
  const [bucket, setBucket] = useState<Bucket>(เหมือนZORT ? 'month' : 'day')
  /** กล่องกราฟ: ยอดขายรวม | ยอดขายตามหมวดหมู่ (ตัววาดร่วมกับจอยอดซื้อ — CategorySeriesChart) */
  const [chartView, setChartView] = useState<'total' | 'cat'>('total')

  const load = useCallback(async (เลือก: number) => {
    setLoading(true)
    setError('')
    try {
      const อ้างอิง = วันอ้างอิงจากลิงก์()
      setณวัน(อ้างอิง?.iso ?? '')
      const ฐาน = อ้างอิง?.ms ?? Date.now()
      const to = thaiDay(0, ฐาน)
      /* ช่วงแบบ ZORT (ต้นเดือน) ⇒ แปลงเป็นจำนวนวันจริงของช่วง แล้วใช้ `d` ตัวเดียวทั้งฟังก์ชัน
         (ยอดเทียบช่วงก่อน · กราฟรายวัน · ยอดรายวันจากท่อ ต้องยาวเท่ากันหมด ไม่งั้นเทียบคนละขนาด) */
      const ต้นเดือน = ต้นเดือนย้อนหลังแบบZORT(PERIODS.find((p) => p.days === เลือก)?.เดือนแบบZORT, ฐาน)
      const d = ต้นเดือน ? Math.round((Date.parse(to) - Date.parse(ต้นเดือน)) / 86400000) + 1 : เลือก
      const from = thaiDay(d - 1, ฐาน)
      const prevTo = thaiDay(d, ฐาน)
      const prevFrom = thaiDay(d * 2 - 1, ฐาน)

      const [cur, prev, best, daily] = await Promise.all([
        fetchRange(from, to, true),
        fetchRange(prevFrom, prevTo),
        // ยอดขายรายสินค้าพร้อม "ยอดเงินจริง" จาก order_items (ไม่ใช่ qty คูณราคาขาย ซึ่งเป็นการเดา)
        fetch(`/api/web/core?list=topproducts&from=${from}&to=${to}&limit=10${เหมือนZORT ? `&sort=amount&store=${ร้านรายงาน}` : ''}`)
          .then((r) => r.json())
          /* ขอ store แล้วไม่เห็นสะท้อน = ตารางรวมสองร้าน ⇒ ทำเป็น error ให้จอบอก ไม่โชว์ตัวเลขผิด */
          .then((j) => (เหมือนZORT && j && !j.error && j?.applied?.store !== ร้านรายงาน ? { error: `ท่อสินค้าขายดีไม่ได้ใช้ร้าน ${ร้านรายงาน} ที่ขอ` } : j))
          .catch(() => null),
        fetchDaily(d, อ้างอิง ? { from, to } : undefined),
      ])
      /* 🔴 **เลิกนับใบคืนเองแล้ว** — ท่อคิดมาให้ในคำขอเดียวกับยอดขาย (15 ก.ย. 2569)
         ของเดิมวนดึง `list=returnorders` ทุกหน้าแล้วจับคู่เองในเบราว์เซอร์ ซึ่งมีปัญหาสองชั้น:
           ① นับ "ใบคืนที่ออกในช่วงนี้" ซึ่งเป็นคนละคำถามกับ "ยอดขายในช่วงนี้ที่ถูกคืน"
           ② 🔴 **เก็บใส่ Map โดยใช้ `number` เป็นกุญแจ** — แต่เลขที่ใบคืนของ ZORT **ซ้ำกันได้จริง**
              (ฝั่งท่อวัด 15 ก.ย. 2569: 689 ใบ มีเลขที่ไม่ซ้ำแค่ 537) ⇒ ใบที่เลขซ้ำถูกทับหาย
              ⇒ เลขใบคืนบนจอนี้ **ต่ำกว่าจริงมาตลอด** โดยไม่มีอะไรฟ้อง
              (ฝั่งท่อเจอบั๊กเดียวกันในกระจกของเขา แล้วย้ายไป return_orders_v2 กุญแจ id)
         ⇒ ตอนนี้ใช้เลขจากท่อ ซึ่งจับคู่ด้วย id และผูกขอบเขตกับวันที่ขาย */
      const ret = cur.returnedCount === null || cur.returnedAmount === null
        ? null
        : { count: cur.returnedCount, amount: cur.returnedAmount }
      const retErr = ret === null ? 'ท่ออ่านตารางใบคืนไม่ได้รอบนี้' : undefined

      // ยอดรายวัน — ฐานรวมมาให้แล้ว จอแค่**เติมวันที่ไม่มีออเดอร์ให้เป็นศูนย์**
      // ⚠️ ท่อไม่คืนแถวของวันที่ขายไม่ได้ ถ้าไม่เติมเอง เส้นกราฟจะลากข้ามวันนั้น
      //    แล้วดูเหมือนร้านขายได้ทุกวัน — ซึ่งเป็นการโกหกด้วยการละเว้น
      const byDay = new Map<string, { sales: number; orders: number }>()
      for (let i = d - 1; i >= 0; i--) byDay.set(thaiDay(i), { sales: 0, orders: 0 })
      for (const row of daily) {
        const slot = byDay.get(row.day)
        if (!slot) continue
        slot.sales = Number(row.sales) || 0
        slot.orders = Number(row.orders) || 0
      }

      const prevByChan = new Map(prev.channels.map((c) => [c.channel, c.amount]))
      /* `category` = ช่องใหม่จากท่อ (b0a4aa3) · ไม่มีคีย์ = ท่อรุ่นเก่า ⇒ จอต้องเงียบ ไม่ใช่เขียนว่าไม่มีหมวด */
      const bestRows: { sku: string; name: string; qty: number; amount: number; category?: string }[] =
        Array.isArray(best?.items) ? best.items.filter((r: { qty: number }) => r.qty > 0) : []
      const topError = !best ? 'ยิงไปที่ท่อสินค้าขายดีไม่สำเร็จ'
        : (typeof best.error === 'string' ? best.error
          : (Array.isArray(best.items) ? '' : 'ท่อสินค้าขายดีตอบมาในรูปแบบที่อ่านไม่ได้'))

      setReport({
        range: { from, to, days: d },
        totals: {
          /* null = ท่อไม่ได้บอก ⇒ จอเขียน "ยังไม่รู้" · 0 = บอกแล้วว่าไม่มี (คนละเรื่อง) */
          sales: cur.amount,
          orders: cur.total,
          avg: cur.total === null || cur.amount === null ? null : (cur.total ? cur.amount / cur.total : 0),
          prevSales: prev.amount,
          prevOrders: prev.total,
        },
        daily: Array.from(byDay.entries()).map(([date, v]) => ({ date, ...v })),
        channels: cur.channels.map((c) => ({
          label: c.channel,
          name: c.channel,
          store: '',
          sales: c.amount,
          orders: c.orders,
          prevSales: prevByChan.get(c.channel) ?? 0,
          /* คงสามสถานะไว้: undefined = ท่อไม่ส่งคีย์ · null = ท่ออ่านใบคืนไม่ได้ (ไม่รู้) · ตัวเลข */
          salesZortStyle: 'salesZortStyle' in c ? (typeof c.salesZortStyle === 'number' ? c.salesZortStyle : null) : undefined,
          /* ใบคืนต่อช่องทาง (zortstyle=1) · ไม่มีคีย์/ไม่ใช่เลข = ไม่รู้ (null) ห้ามเป็น 0 */
          returns: typeof c.returnedOrders === 'number' ? c.returnedOrders : null,
          /* จำนวนรายการขายแบบ ZORT = ใบทั้งหมด − ใบค้างจ่าย · ไม่รู้ใบค้างจ่าย = null (จอใช้จำนวนเดิม) */
          ordersZortStyle: 'unpaidOrders' in c ? (typeof c.unpaidOrders === 'number' ? c.orders - c.unpaidOrders : null) : undefined,
        })),
        topError,
        returns: ret,
        returnsError: retErr,
        unmatchedReturns: cur.unmatchedReturns,
        returnsSyncedAtUtc: cur.returnsSyncedAtUtc,
        returnsSyncComplete: cur.returnsSyncComplete,
        returnsScope: cur.returnsScope,
        topProducts: bestRows.map((r) => ({
          name: r.name || r.sku, sku: r.sku, qty: r.qty, amount: r.amount, category: r.category,
        })),
        amountScope: typeof best?.amountScope === 'string' ? best.amountScope : undefined,
        topTotal: typeof best?.totalSkus === 'number' ? best.totalSkus : null,
        topSort: typeof best?.sortApplied === 'string' ? best.sortApplied : null,
      })
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
      setRefreshed(new Date())
    }
  }, [])

  useEffect(() => { load(days) }, [load, days])

  /* 👤 ยอดขายตามลูกค้า แบบ ZORT (ลูกค้า · ยอดขาย(บาท) · ยอดขาย (%)) — ใช้ bycustomer ที่จอรายงานลูกค้าใช้อยู่แล้ว
     ⚠️ % ของ ZORT หารด้วยอะไรยังไม่ได้วัด (ลองหารย้อนจากแถวบนของจอ ZORT แล้วฐานไม่ใช่ยอดรวมของช่วง — ตัวเลขที่วัดจดไว้ใน claude-shared/เทียบ-zort.md หัวข้อ 16 ต.ค. มุมลูกค้า) ⇒ จอบอกฐานของเราเองบนจอ */
  useEffect(() => {
    if (tableBy !== 'customer' || !report) return
    let ยกเลิก = false
    setCustData(null); setCustErr('')
    fetch(`/api/web/core?bycustomer=1&from=${report.range.from}&to=${report.range.to}`)
      .then((x) => x.json())
      .then((d) => {
        if (ยกเลิก) return
        if (!d || !Array.isArray(d.customers)) throw new Error(d?.error || 'ท่อไม่ส่งรายชื่อลูกค้ามา')
        const gt = d.groupTotals
        const named = gt && typeof gt.new?.sales === 'number' && typeof gt.repeat?.sales === 'number'
          ? gt.new.sales + gt.repeat.sales + (typeof gt.unknownFirstDay?.sales === 'number' ? gt.unknownFirstDay.sales : 0) : null
        setCustData({
          rows: d.customers.map((c: { name: string; sales?: unknown }) => ({ name: c.name, sales: typeof c.sales === 'number' ? c.sales : null })),
          namedTotal: named,
          truncated: d.truncated === true,
          unnamedSales: typeof d.unnamed?.sales === 'number' ? d.unnamed.sales : null,
        })
      })
      .catch((e) => { if (!ยกเลิก) setCustErr(String(e instanceof Error ? e.message : e)) })
    return () => { ยกเลิก = true }
  }, [tableBy, report])

  /* 📦 ยอดขายตามหมวด — ดึงครบทุกหน้าด้วย nextOffset ของท่อ (ไม่ส่ง limit เอง)
     ⚠️ ร้อยละต้องหารด้วยผลรวม **ทุกหมวด** ⇒ ต้องได้ครบก่อนถึงจะแสดง · ไม่ครบ = ไม่เขียน % (ไม่เดา)
     ขอบเขตร้านเดียวกับตารางรายสินค้าข้างกัน (ไม่ส่ง store = ทุกร้าน) ⇒ สองมุมมองเทียบกันได้ */
  useEffect(() => {
    if (tableBy !== 'cat' || !report) return
    let ยกเลิก = false
    setCatRows(null); setCatErr('')
    ;(async () => {
      const rows: แถวหมวด[] = []
      let off = 0
      for (let i = 0; i < 40; i++) {
        const r = await fetch(`/api/web/core?list=topproducts&by=category&from=${report.range.from}&to=${report.range.to}&offset=${off}`)
          .then((x) => x.json()).catch(() => null)
        if (ยกเลิก) return
        if (!r || !Array.isArray(r.items)) { setCatErr(r?.error || 'ท่อไม่ส่งแถวหมวดมา'); return }
        if (r.applied && r.applied.by !== 'category') { setCatErr('ท่อไม่ได้จัดกลุ่มตามหมวด (applied.by ไม่ตรง)'); return }
        if (i === 0) setCatScope([r.storeScope, r.amountScope].filter(Boolean).join(' · ').replace(/\*\*/g, ''))
        rows.push(...r.items)
        if (typeof r.nextOffset !== 'number') { setCatRows(rows); return }
        off = r.nextOffset
      }
      setCatErr('ไล่หน้าเกิน 40 รอบแล้วยังไม่จบ — ไม่แสดงเพื่อไม่ให้ร้อยละผิด')
    })()
    return () => { ยกเลิก = true }
  }, [tableBy, report])
  /* 🔑 ส่ง **ช่วงวันที่จอกำลังโชว์** ให้ `?costsince=1` ไม่ใช่ทั้งประวัติร้าน
     (สัญญากำกับไว้: ไม่ส่ง from/to = ได้แต่เลขทั้งกระจกซึ่งตัดสินใจไม่ได้) */
  const ประตูกำไร = useประตูกำไร(report?.range.from ?? null, report?.range.to ?? null)
  /** โหมดเหมือน ZORT: บรรทัดสภาพกำไรใต้หัวการ์ดพับหลัง ⓘ ได้ — เว้นตอนเป็นคำเตือน (ถามไม่สำเร็จ) */
  const บรรทัดกำไรพับได้ = เหมือนZORT && ประตูกำไร.ชนิด !== 'ถามไม่สำเร็จ'

  /* 🏬 ยอดตามคลัง — **คำขอเดียว** `list=orderfacets&warehouses=1` (ท่อ gucut-web 01fbeb1)
     🔴 **เลิกยิงทีละคลังแล้ว และเลิกคิดกอง "ยังไม่รู้คลัง" ด้วยการลบ** (แก้ 15 ก.ย. 2569 · ฝั่งท่อจับได้)
        ของเดิม: ยิงทีละคลังแล้วเอา "ยอดรวม − ผลรวมคลัง" เป็นกองไม่รู้คลัง
        พัง 2 ทางโดยไม่มีอะไรฟ้อง:
          ① สองฝั่งนับคนละขอบเขต (รายคลังรวมใบยกเลิก · ยอดรวมของจออีกแบบ) ⇒ กองที่ลบได้เพี้ยน
             ของจริง: จอได้ NEW 339 ใบ แต่ท่อนับ 321 เมื่อตัดใบยกเลิก
          ② **ถ้ามีคลังที่ 4 เพิ่มมา มันจะถูกยัดเข้ากองไม่รู้คลังเงียบ ๆ** (เพราะไม่อยู่ในรายชื่อที่จอวน)
        ⇒ ตอนนี้ท่อส่ง `byWarehouse` มาให้ครบทุกแถวรวมแถว `code: ""` (ยังไม่รู้คลัง) และผลรวมเท่ากับ stores เป๊ะ
     ⚠️ ไม่มีคีย์ `byWarehouse` = ท่อรุ่นเก่า ⇒ **ยังไม่รู้** ห้ามโชว์ 0 */
  useEffect(() => {
    if ((tab !== 'branch' && tableBy !== 'wh') || !report) return
    let dead = false
    setWhLoading(true); setWhSalesErr('')
    const { from, to } = report.range
    Promise.all([
      /* ใบ 1208-090347 (ท่อ c17fabf3): โหมด ZORT ขอ zortstyle=1 + store=z1 ⇒ byWarehouse[].salesZortStyle/returnedOrders แบบเดียวกับแท็บช่องทาง */
      fetch(`/api/web/core?list=orderfacets&from=${from}&to=${to}&warehouses=1${เหมือนZORT ? '&zortstyle=1&store=z1' : ''}`).then((r) => r.json()),
      /* ชื่อคลังที่คนอ่านรู้เรื่อง ("โกดัง" ไม่ใช่ "NEW") — **ถามท่ออีกเส้น ไม่ใช่รายชื่อตายตัวในจอ**
         คลังที่ไม่อยู่ในรายชื่อ (เช่นคลังใหม่ที่เพิ่งเปิด) จะโชว์ด้วยรหัสไปก่อน ไม่หายไปไหน */
      fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null),
    ])
      .then(([d, w]) => {
        if (dead) return
        if (d?.error) throw new Error(String(d.error))
        if (!Array.isArray(d?.byWarehouse)) {
          throw new Error('ท่อรุ่นนี้ยังไม่ส่งยอดแยกตามคลังมา (ไม่มี byWarehouse)')
        }
        const nameOf = new Map<string, string>(
          (Array.isArray(w?.warehouses) ? w.warehouses : []) // coerce-ok: รายชื่อคลังใช้ตั้งชื่อเท่านั้น — ไม่มี = ใช้รหัสแทน
            .map((x: { code?: string; name?: string }) => [String(x.code ?? ''), String(x.name ?? '')]),
        )
        setWhList(Array.from(nameOf.entries()).filter(([c]) => c).map(([code, name]) => ({ code, name: name || code })))
        setWhSales((d.byWarehouse as {
          code: string; orders: number; amount: number; returns?: number | null; returnsAmount?: number | null
          salesZortStyle?: number | null; returnedOrders?: number | null; unpaidOrders?: number | null
        }[]).map((x) => ({
          code: x.code, name: x.code ? (nameOf.get(x.code) || x.code) : 'ยังไม่รู้คลัง',
          orders: Number(x.orders) || 0, sales: Number(x.amount) || 0,
          /* ⚠️ แปลงเลขแบบไม่กลืน null — `Number(null)` เป็น 0 ซึ่งจะกลายเป็นคำโกหกว่า "ไม่มีใบคืน" */
          returns: 'returns' in x ? (typeof x.returns === 'number' ? x.returns : null) : undefined,
          returnsAmount: 'returnsAmount' in x ? (typeof x.returnsAmount === 'number' ? x.returnsAmount : null) : undefined,
          /* ยอด/ใบคืนแบบ ZORT (zortstyle=1) — ไม่มีคีย์ = ท่อเก่า/โหมดปกติ (undefined) · null = อ่านไม่ได้ ห้ามเป็น 0 */
          salesZortStyle: 'salesZortStyle' in x ? (typeof x.salesZortStyle === 'number' ? x.salesZortStyle : null) : undefined,
          returnedOrders: 'returnedOrders' in x ? (typeof x.returnedOrders === 'number' ? x.returnedOrders : null) : undefined,
          unpaidOrders: 'unpaidOrders' in x ? (typeof x.unpaidOrders === 'number' ? x.unpaidOrders : null) : undefined,
        })))
        setWhScope(typeof d.warehouseScope === 'string' ? d.warehouseScope : '')
        setWhSalesErr('')
      })
      .catch((e) => { if (!dead) { setWhSales(null); setWhSalesErr(String(e instanceof Error ? e.message : e)) } })
      .finally(() => { if (!dead) setWhLoading(false) })
    return () => { dead = true }
  }, [tableBy, tab, report])

  /* 🏬 ตารางสินค้าในแท็บคลัง — ZORT มี และกรองตามคลังที่เลือก (ท่อเปิด `topproducts&warehouse=` ให้แล้ว 01fbeb1)
     ⚠️ **ยอดตรงนี้คิดจากบรรทัดสินค้า** ส่วนยอดในตารางคลังคิดจากหัวใบ (รวมส่วนลดท้ายบิล/ค่าส่ง)
        ⇒ สองตัวไม่เท่ากันเป็นเรื่องปกติ **ห้ามเอามาเทียบกันเป็นด่าน** (ฝั่งท่อกำชับ) */
  useEffect(() => {
    if (!(tab === 'branch' || (เหมือนZORT && tab === 'chan')) || !report) return
    let dead = false
    setWhItemsErr('')
    const คลัง = tab === 'branch' ? whPick : '' /* แท็บช่องทางไม่มีตัวกรองคลัง */
    const { from, to } = report.range
    const q = เหมือนZORT
      ? `/api/web/core?list=topproducts&from=${from}&to=${to}&limit=10&offset=${whOff}&sort=amount&store=z1${คลัง ? `&warehouse=${encodeURIComponent(คลัง)}` : ''}${whQ ? `&q=${encodeURIComponent(whQ)}` : ''}`
      : `/api/web/core?list=topproducts&from=${from}&to=${to}&limit=20${คลัง ? `&warehouse=${encodeURIComponent(คลัง)}` : ''}`
    if (เหมือนZORT) setWhItems(null)
    fetch(q).then((r) => r.json()).then((d) => {
      if (dead) return
      if (d?.error) throw new Error(String(d.error))
      /* ด่าน: ถ้าเลือกคลังแล้วท่อไม่ได้ใช้ ต้องไม่โชว์เป็นของคลังนั้น */
      if (คลัง && d?.applied?.warehouse !== คลัง) {
        throw new Error('ท่อไม่ได้กรองตามคลังที่เลือก (applied.warehouse ไม่ตรง)')
      }
      /* ด่านเดียวกับคลัง: ส่ง q แล้วท่อไม่สะท้อน applied.q = ท่อเก่า (ยังไม่ขึ้น shop) ⇒ ได้ทั้งชุด ห้ามโชว์เป็นผลค้น */
      const ค้นบนท่อ = !whQ || d?.applied?.q === whQ
      setWhQบนท่อ(ค้นบนท่อ)
      setWhItems(Array.isArray(d?.items) ? d.items : [])
      setWhTotal(ค้นบนท่อ && typeof d?.totalSkus === 'number' ? d.totalSkus : null)
    }).catch((e) => { if (!dead) { setWhItems(null); setWhItemsErr(String(e instanceof Error ? e.message : e)) } })
    return () => { dead = true }
  }, [tab, report, whPick, whOff, whQ])
  useEffect(() => { setWhOff(0) }, [report, whPick, tab, whQ]) /* ค้นใหม่ = กลับหน้า 1 (เลขหน้าตามผลค้น) */


  const grouped = report ? groupDaily(report.daily, bucket) : []
  /* 📈 ยอดขายตามหมวดหมู่ — ขอบเขตร้านเดียวกับกราฟยอดขายรวม (ทุกร้าน) · โหลดเมื่อเลือกมุมนี้เท่านั้น */
  const catSeries = useCategorySeries('sales', report?.range.from ?? '', report?.range.to ?? '', '', chartView === 'cat')
  // ⚠️ แยก "ช่องทางมาร์เก็ตเพลส" กับ "คลัง/สาขา" ด้วยชื่อช่องทางจริง ไม่ใช่เดาจากลำดับ
  const MKT = /shopee|lazada|tiktok/i
  /* ผู้ตรวจ 1803 ข้อ 2: ฟังก์ชันที่ส่งให้ ChannelSalesZ ต้องคงที่ข้ามรอบเรนเดอร์ — สร้างใหม่ทุกรอบ ⇒ หน้าป้ายเส้นถูกคำนวณใหม่ แล้ว reset กลับหน้า 1 ตลอด (กดเลื่อนหน้าไม่ได้) */
  const กรองMarketplace = useCallback((n: string) => MKT.test(n), [])
  const ชื่อคลังจากรหัส = useCallback((code: string) => (code ? whSales?.find((w) => w.code === code)?.name || code : 'ยังไม่รู้คลัง'), [whSales])
  const chans = report?.channels ?? []
  const shown =
    /* 🔄 **แท็บ branch ไม่ได้ใช้ตัวนี้แล้ว** (15 ก.ย. 2569) — เดิมกรองช่องทางที่ชื่อมีคำว่า POS/หน้าร้าน
       ซึ่งเป็นคนละแกนกับ ZORT (ZORT แบ่งตาม *คลัง*) ⇒ แท็บนั้นมีตารางของตัวเองแล้ว */
    tab === 'mkt' ? chans.filter((c) => MKT.test(c.name)) : chans
  const maxShown = Math.max(...shown.map((c) => c.sales), 1)

  /* ตารางช่องทาง — ใช้ทั้งโหมดปกติ (ในการ์ดเดิม) และโหมด ZORT (ในการ์ด 'รายงาน' · กรองด้วยคำค้น) */
  const ตารางช่องทาง = (shown: typeof chans) => (
            <>
              <TableWrap>
                <table className="w-full min-w-[620px]">
                  <thead className="bg-white border-b border-gray-200">
                    <tr>
                      <th className={TH_KANIT}>ช่องทาง</th>
                      <th className={THR_KANIT}>จำนวนใบ</th>
                      <th className={THR_KANIT}>ยอดขาย(บาท)</th>
                      <th className={THR_KANIT}>เทียบช่วงก่อน</th>
                      <th className={TH_KANIT} style={{ width: 160 }}>สัดส่วน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.length === 0 && (
                      <EmptyState cols={5} icon="🏪" title="ยังไม่มียอดขายในกลุ่มนี้"
                        detail={tab === 'mkt'
                          ? 'ออเดอร์จากมาร์เก็ตเพลสจะเข้ามาในรอบซิงก์ถัดไป'
                          : 'ยังไม่มีใบขายของช่องทางไหนในช่วงนี้'} />
                    )}
                    {shown.map((c) => (
                      <tr key={c.name} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                        <td className={TD}>{เหมือนZORT && tab === 'mkt' ? <span>{c.name}</span> /* 18 ธ.ค. ภาพคู่ MKPReport: ตาราง ZORT ไม่มีโลโก้หน้าชื่อ */ : <ChannelTag name={c.name} />}</td>
                        <td className={TDR}>{fmtNum(c.orders)}</td>
                        <td className={TDR}>{fmtMoney(c.sales)}</td>
                        <td className={TDR}><PctBadge cur={c.sales} prev={c.prevSales} /></td>
                        <td className={TD}>
                          <span className="block h-2 rounded-full bg-gray-100 overflow-hidden">
                            <span className={`block h-full rounded-full ${chanColor(c.name)}`}
                              style={{ width: `${Math.max(2, (c.sales / maxShown) * 100)}%` }} />
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            </>
  )

  /* 📐 การ์ด "รายงาน" แบบ ZORT = ตารางสินค้า (แท็บคลัง + แท็บช่องทาง ใช้ร่วม) */
            const ยอดฐาน = (() => {
              /* แท็บช่องทาง (ZORT /Dashboard/SaleschannelReport การ์ดรายงาน = ตารางสินค้าชุดเดียวกัน · 7 ธ.ค.): ฐาน % = ยอดรวมของรายงานร้านนี้ */
              if (tab === 'chan') return report && typeof report.totals.sales === 'number' && report.totals.sales > 0 ? report.totals.sales : null
              const แถว = (whSales ?? []).filter((w) => !whPick || w.code === whPick) // coerce-ok: whSales null ⇒ บรรทัดถัดไปคืน null (ยอดฐานไม่รู้ ⇒ % ขึ้น —)
              const รวม = แถว.reduce((a, w) => a + w.sales, 0)
              return whSales && รวม > 0 ? รวม : null
            })()
            const ตารางสินค้าZ = (คำค้น: string) => {
              /* ท่อค้นให้แล้ว ⇒ แสดงตามที่ได้ · ท่อเก่า (ไม่รับ q) ⇒ กรองได้แค่หน้านี้และบอกตรง ๆ */
              const แถว = (whItems ?? []).filter((it) => (whQบนท่อ && คำค้น === whQ) || !คำค้น || `${it.sku} ${it.zortName || ''} ${it.name}`.toLowerCase().includes(คำค้น)) // coerce-ok: whItems null = กำลังโหลด/พลาด ⇒ มีแถว กำลังโหลด…/ข้อความพลาดแยกอยู่แล้ว
              return (<>
              <ส่งคำค้นขึ้น q={คำค้น} onQ={ตั้งคำค้นสินค้า} />
              {คำค้น && !whQบนท่อ && <p role="note" className="text-[12px] text-amber-800 pb-2">⚠️ ท่อยังไม่รองรับค้นทั้งช่วง — ผลนี้กรองเฉพาะ 10 แถวของหน้าที่เปิด รหัสที่อยู่หน้าอื่นจะไม่ขึ้น</p>}
              {whItemsErr && <p className="text-[12.5px] text-red-700 py-2">⚠️ ดึงยอดรายสินค้าไม่สำเร็จ: {whItemsErr} — <b>ไม่ได้แปลว่าไม่มียอด</b></p>}
              <div className="-mx-5 overflow-x-auto">
                <table className="w-full min-w-[720px] text-[14px] text-[#3e3e3e] table-fixed">
                  {/* 1 ม.ค. c6 แถว 72/74 ภาพ s0000/z72 z74 (ตารางกว้าง 230–1394): หัว สินค้า x371 · จำนวนจบ 1153 · ยอดขาย(บาท)จบ 1276 · % เริ่ม 1294 แถบฟ้าเริ่ม 1293
                      ⇒ คอลัมน์ 133 · ที่เหลือ · 120 · 123 · 111 px — รอบ s2200 ใช้ % แล้วคอลัมน์ % เหลือ 50px หัวถูกตัด */}
                  <colgroup><col style={{ width: '133px' }} /><col /><col style={{ width: '120px' }} /><col style={{ width: '123px' }} /><col style={{ width: '111px' }} /></colgroup>
                  <thead className="bg-[#e8ecef]">
                    <tr className="h-[44px] text-[#337ab7] font-semibold [&>th]:pb-[6px]">{/* ภาพ s0000: ตัวหัว ZORT สูงกว่ากึ่งกลาง 3px */}
                      <th className="text-left pl-2 font-semibold">รหัสสินค้า</th>
                      <th className="text-left px-2 font-semibold">สินค้า</th>
                      <th className="text-right px-2 font-semibold">จำนวน</th>
                      <th className="text-right px-2 font-semibold whitespace-nowrap">ยอดขาย(บาท)</th>
                      <th className="text-left pl-[10px] pr-2 font-semibold whitespace-nowrap text-[#3e3e3e]">ยอดขาย (%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {whItems === null && !whItemsErr && <tr><td colSpan={5} className="py-6 text-center text-[12.5px] text-gray-400">กำลังโหลด…</td></tr>}
                    {whItems && แถว.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-[12.5px] text-gray-500">{คำค้น ? `ไม่พบสินค้าที่ตรงกับ “${คำค้น}”` : `ช่วงนี้ยังไม่มียอดขายรายสินค้า${tab === 'branch' && whPick ? 'ของคลังที่เลือก' : ''}`}</td></tr>}
                    {แถว.map((it) => {
                      const ส่วน = ยอดฐาน !== null && typeof it.amount === 'number' ? (it.amount / ยอดฐาน) * 100 : null
                      return (
                        <tr key={it.sku} className="h-[41px] even:bg-[#f7f8fa]">
                          <td className="pl-2 text-[#337ab7] whitespace-nowrap" data-zone="ค่าตารางรายงาน — ข้อมูล (CEO ใบ 1207-060047)">
                            <Link href={`/core/stock/${encodeURIComponent(it.sku)}`} className="hover:underline">{it.sku}</Link>
                          </td>
                          <td className="px-2 text-[#337ab7]" data-zone="ค่าตารางรายงาน — ข้อมูล (CEO ใบ 1207-060047)">{it.zortName || it.name}</td>
                          <td className="px-2 text-right" data-zone="ค่าตารางรายงาน — ข้อมูล (CEO ใบ 1207-060047)">{fmtNum(it.qty)}</td>
                          <td className="px-2 text-right text-[#337ab7]" data-zone="ค่าตารางรายงาน — ข้อมูล (CEO ใบ 1207-060047)">{typeof it.amount === 'number' ? it.amount.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'}</td>
                          <td className="pl-[9px] pr-2" data-zone="ค่าตารางรายงาน — ข้อมูล (CEO ใบ 1207-060047)">
                            {/* 1 ม.ค. ภาพ s0000/z72: แถบ ZORT #9bd1ff สูง 24 เริ่ม x1293 ตัวเลขเริ่ม 1299 ทับบนแถบ ⇒ ตัวเลขอยู่ในแถบ (ล้นขวาได้) */}
                            {ส่วน === null ? <span className="text-gray-300">—</span> : (
                              <span className="inline-flex items-center h-[24px] rounded-[3px] bg-[#9bd1ff] text-[11.5px] text-[#3e3e3e] whitespace-nowrap overflow-visible" style={{ width: `${Math.max(4, Math.min(100, ส่วน * 2))}px` }}>
                                <span className="pl-[6px]">{`${+ส่วน.toFixed(2)}%`}</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <div className="pt-[21px] flex items-center gap-3">{/* ภาพ 7 ธ.ค.: แถวเลขหน้าถึงขอบการ์ด 72 */}
                <div className="min-w-0">
                  <PageNav ผังZORT ผังรายงาน offset={whOff} perPage={10} total={whTotal} rowsOnPage={แถว.length}
                    disabled={whItems === null} onGo={(off) => setWhOff(off)} />
                </div>
                {/* คำเตือนที่ ZORT ไม่มี — คงไว้ให้เห็น (โซนเส้นเตือน ท่านอนุมัติล่วงหน้า · 7 ธ.ค.) */}
                <span data-zone="เส้นเตือนของเรา (ZORT ไม่มี) — สองยอดคนละชั้น · 7 ธ.ค." className="ml-auto text-[11.5px] text-amber-800 truncate"
                  title={`ยอดในตารางสินค้าคิดจากบรรทัดสินค้า ส่วนยอดการ์ดยอดขายคิดจากหัวใบ (รวมส่วนลดท้ายบิลกับค่าส่ง) ⇒ ไม่เท่ากันเป็นเรื่องปกติ · % หารยอดหัวใบของคลังที่เลือก${whScope ? ` · ขอบเขตคลัง: ${whScope} · ใบที่ยังไม่รู้คลังไม่เข้าคลังไหนเลย` : ''}`}>
                  ⚠️ {whScope ? 'ขอบเขตคลัง · ' : ''}ยอดรายสินค้า ≠ ยอดหัวใบ (ปกติ) ⓘ
                </span>
                <ExportButton label="Download Excel" spec={{
                  /* ตรวจ3 21 ธ.ค. 2569: ตารางนี้ใช้ร่วมแท็บคลังกับแท็บช่องทาง — เดิมชื่อไฟล์ "ตามคลัง" ทั้งสองแท็บ
                     (กดจากแท็บช่องทางได้ไฟล์ชื่อตามคลัง ทั้งที่ยอดฐานเป็นยอดทั้งร้าน) ⇒ ตั้งชื่อตามแท็บที่กด */
                  filename: tab === 'chan' ? 'ยอดขายรายสินค้าตามช่องทางการขาย' : 'ยอดขายรายสินค้าตามคลัง',
                  title: tab === 'chan' ? 'ยอดขายรายสินค้า (แท็บตามช่องทางการขาย)' : 'ยอดขายรายสินค้าตามคลัง/สาขา',
                  scope: `ช่วง ${report?.range.from} – ${report?.range.to} · ร้าน z1${tab === 'branch' && whPick ? ` · คลัง ${whPick}` : ''}${whQ && whQบนท่อ ? ` · คำค้น “${whQ}”` : ''}`,
                  limit: 100,
                  fetchPage: async (off: number, lim: number) => {
                    const r = await fetch(`/api/web/core?list=topproducts&from=${report?.range.from}&to=${report?.range.to}&limit=${lim}&offset=${off}&sort=amount&store=z1${tab === 'branch' && whPick ? `&warehouse=${encodeURIComponent(whPick)}` : ''}${whQ && whQบนท่อ ? `&q=${encodeURIComponent(whQ)}` : ''}`)
                    const d = await r.json()
                    if (d?.error) throw new Error(String(d.error))
                    const rows: { sku: string; name: string; qty: number; amount: number }[] = Array.isArray(d?.items) ? d.items : []
                    return { rows, total: typeof d?.totalSkus === 'number' ? d.totalSkus : null, done: rows.length < lim }
                  },
                  header: ['รหัสสินค้า', 'สินค้า', 'จำนวน', 'ยอดขาย(บาท)'],
                  toRow: (it) => [it.sku, it.name, it.qty, typeof it.amount === 'number' ? it.amount : null],
                }} />
              </div>
            </>)
            }

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? 'lg:!pr-[39px]' : ''}`}>{/* DOM ZORT 6 ธ.ค.: เนื้อหาจบขวา x1395 (ของเรา 1410) ⇒ เว้นขวาเพิ่ม 15 */}
      {/* หัวจอแบบ ZORT: ชื่อจอ → บรรทัดช่วงเวลา → แท็บ (ภาพ 03-รายงานยอดขาย.jpg) */}
      <PageHead
        title="ยอดขาย"
        /* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT /Dashboard/SalesReport ไม่มี (อ่านปุ่มทั้งหน้า: วัน เดือน ไตรมาส ปี) */
      />

      {/* 📐 โหมดเหมือน ZORT (ภาพ /Dashboard/SalesReport 19 ต.ค. 2569): ใต้หัวจอเป็นบรรทัดช่วงวันตัวใหญ่ Kanit 24 "(1/8/2569 – 31/8/2569)" + ค้นหาขั้นสูง
           ⇒ ช่วงวันจริงตัวใหญ่ · เวลาอัพเดตย้ายเข้า title · ตัวเลือกช่วงคงไว้หน้าบรรทัด */}
      <div className={เหมือนZORT ? 'flex flex-wrap items-center gap-x-6 gap-y-2 mt-[31px] mb-6' : 'flex flex-wrap items-center gap-3 mb-3'}>
        {/* 📐 โหมดเหมือน ZORT (ภาพ 02-รายงาน-ยอดขาย 29 พ.ย. 2569): ZORT เขียน "ย้อนหลัง 3 เดือน (1/8/2569 - 29/11/2569)" เป็นข้อความ ไม่ใช่กล่องเลือก
            ⇒ กล่องเลือกช่วงย้ายเข้าแผง ค้นหาขั้นสูง (แบบจอยอดซื้อ) — เลือกช่วงได้เหมือนเดิม · นอกโหมดคงกล่องเลือกที่นี่ */}
        {!เหมือนZORT && (
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="text-[14px] font-semibold text-gray-800 bg-transparent border-0 outline-none cursor-pointer"
        >
          {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
        </select>
        )}
        <span className={เหมือนZORT ? "font-['Kanit',sans-serif] text-[20px] leading-[30px] font-normal text-[#3e3e3e]" : 'text-[12.5px] text-gray-400'} suppressHydrationWarning
          title={เหมือนZORT ? `อัพเดต ${refreshed.toLocaleTimeString('th-TH')}` : undefined}>
          {/* 🔴 **วันที่บนจอต้องผ่าน `thaiDate` เสมอ** — ของเดิมโชว์ `2026-07-08 – 2026-10-05` ดิบ ๆ
                 (เจอ 5 ต.ค. 2569 ด้วยการ **อ่านข้อความบนจอจริง** ไม่ใช่จากด่าน)
              ⚠️ `check-thai-date` บอกว่าสะอาดทั้งที่บรรทัดนี้อยู่บนจอ ⇒ ด่านมองไม่เห็นรูปนี้:
                 วันที่อยู่ใน **template literal ที่ส่งลง JSX** ไม่ได้อยู่เป็นนิพจน์เดี่ยว
                 ⇒ จดไว้เป็นจุดบอดของด่าน ไม่ได้แก้ด่านในใบนี้ (ต้องมีตัวควบคุมของตัวเอง) */}
          {เหมือนZORT
            /* 📐 ZORT เขียนช่วงเป็นตัวเลข "(1/8/2569 - 31/8/2569)" (ภาพ 20 ต.ค. 2569) */
            ? (report ? `${PERIODS.find((p) => p.days === days)?.label ?? ''} (${วันตัวเลข(report.range.from)} - ${วันตัวเลข(report.range.to)})`.trim() : '')
            : <>{report ? `${thaiDate(report.range.from)} – ${thaiDate(report.range.to)}` : ''} · อัพเดต {refreshed.toLocaleTimeString('th-TH')}</>}
        </span>
        {/* 🗓 ดูย้อน ณ วันที่ (?asof=) — ต้องบอกบนจอเสมอ ห้ามให้ดูเหมือนตัวเลขวันนี้ */}
        {ณวัน && <span className="text-[12.5px] font-semibold text-amber-700" title="เปิดผ่านลิงก์ ?asof= — ตัวเลขทั้งหน้าเป็นของช่วงนั้น ไม่ใช่วันนี้">⚠️ ดูย้อน ณ {วันตัวเลข(ณวัน)}</span>}
        {/* ② ลิงก์ "ค้นหาขั้นสูง" — ZORT มีตรงนี้ (สเปกข้อ 2)
            🔴 **ห้ามเป็นลิงก์หลอก** ⇒ กดแล้วต้องได้คำตอบว่าตอนนี้กรองอะไรได้จริงบ้าง */}
        <button
          type="button"
          onClick={() => setAdvOpen((v) => !v)}
          /* โหมดเหมือน ZORT: ลิงก์สีเทาแบบ ZORT (เหมือนจอยอดซื้อ) */
          className={`hover:underline ${เหมือนZORT ? 'text-[14px] text-[#868e96]' : 'text-[12.5px] text-blue-600'}`}
        >
          ค้นหาขั้นสูง
        </button>
      </div>

      {/* โหมดเหมือน ZORT: กล่องเลือกช่วงเวลาอยู่ในแผงนี้ (หัวจอเป็นข้อความแบบ ZORT) */}
      {เหมือนZORT && advOpen && (
        <div className="bg-white border border-gray-200 rounded-md px-4 py-3 mb-3 flex flex-wrap items-center gap-2">
          <label className="text-[12.5px] text-gray-600" htmlFor="ช่วงเวลา-ยอดขาย">ช่วงเวลา</label>
          <select
            id="ช่วงเวลา-ยอดขาย"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="text-[12.5px] border border-gray-300 rounded px-2.5 py-1.5 bg-white text-gray-700"
          >
            {PERIODS.map((p) => <option key={p.days} value={p.days}>{p.label}</option>)}
          </select>
        </div>
      )}

      {advOpen && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mb-3 leading-relaxed">
          ⚠️ <b>ค้นหาขั้นสูงของจอนี้ยังทำไม่ได้</b> — จอนี้กรองได้แค่ <b>ช่วงเวลา</b> {เหมือนZORT ? 'ที่เลือกในช่องข้างบนนี้' : 'ที่เลือกข้างบน'}
          <br />เพราะเส้นที่จอนี้ใช้ (ยอดรายวัน · ยอดขายรายสินค้า) <b>รับแค่ช่วงวันที่</b> ยังไม่มีตัวกรองอื่น
          <br />⇒ ถ้าต้องกรองตามร้าน/ช่องทาง/สถานะ ให้ใช้จอ{' '}
          <Link href="/core/sales" className="text-blue-600 hover:underline">รายการขาย</Link>{' '}ซึ่งกรองได้จริงที่เซิร์ฟเวอร์
          <br /><span className="text-gray-500">(เขียนไว้ตรง ๆ ดีกว่าใส่ช่องที่กรอกแล้วไม่มีผล — ช่องหลอกทำให้คนเชื่อว่ากรองแล้ว)</span>
        </div>
      )}

      {เหมือนZORT && <div className="h-[6px]" aria-hidden />}{/* 5 ธ.ค. ภาพ ZORT ใหม่: แถบแท็บ+การ์ดต่ำกว่าเรา 6 (ทุกแท็บ) */}
      <div className={เหมือนZORT ? '[&_[role=tab]]:!px-4 [&_[role=tab]]:!pb-[9px] [&_[role=tab]]:!border-b-[3px] [&_[role=tablist]]:!overflow-visible [&_[role=tablist]]:!border-[#dee2e6]' : ''}>{/* 30 ธ.ค. c10 ภาพ z73-c1/z72/z74/z16: ZORT เส้นใต้แท็บที่เลือกหนา 3 (y247–249) ทับเส้นฐาน #dee2e6 y249 · ของเราเห็นแค่ 1 (ถูกตัดขอบ) เส้นฐาน y250 */}{/* DOM ZORT: แท็บกว้าง 80/128/164/150 (ของกลาง px-3.5 แคบกว่า) */}
      <Tabs
        tabs={[
          { id: 'all', label: 'ทั้งหมด' },
          { id: 'branch', label: 'ตามคลัง/สาขา' },
          { id: 'chan', label: 'ตามช่องทางการขาย' },
          { id: 'mkt', label: 'ตาม Marketplace' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id as typeof tab)
          /* ตรวจ3 31 ธ.ค. 2569: กดแท็บแล้วลิงก์ค้าง ?tab=branch ⇒ เขียน ?tab ตามแท็บ (ทั้งหมด = ถอดออก) คงพารามิเตอร์อื่น
             ไฮไลต์เมนูซ้ายดูแค่ pathname /sales ⇒ ไม่เปลี่ยน · แท็บ Marketplace ยังปิดไฮไลต์ด้วย data-zort-no-active ตามเดิม */
          const sp = new URLSearchParams(window.location.search)
          if (id === 'all') sp.delete('tab'); else sp.set('tab', id)
          const qs = sp.toString()
          router.replace(`${window.location.pathname}${qs ? `?${qs}` : ''}`, { scroll: false })
        }}
      />
      </div>

      {error && <ErrorBox title="ดึงข้อมูลจากคลังของเราไม่สำเร็จ">{error}</ErrorBox>}
      {loading && !report && <LoadingState />}

      {report && (
        <div className={`${เหมือนZORT ? 'space-y-[30px] mt-[31px]' : 'space-y-4 mt-4'}`}>{/* ZORT (ภาพ 29 พ.ย.): แท็บ→การ์ด ห่าง ~30 */}{/* 30 ธ.ค. c10: แถบแท็บเตี้ยลง 1 ⇒ mt 30→31 ให้เนื้อในการ์ดคงที่ (ลอง 30 แล้ว: ขอบการ์ดตรง y279 แต่เนื้อใน+ความสูงหน้า z74 เพี้ยน 1) */}
          {tab === 'all' && (
            <>
              {/* สองการ์ดคู่กันแบบ ZORT: สรุปยอดขายรวม | รายงาน (กราฟ) */}
              <div className={เหมือนZORT ? 'grid grid-cols-1 lg:grid-cols-2 gap-[30px] [&>*]:min-h-[436px]' : 'grid grid-cols-1 lg:grid-cols-2 gap-4'}>
                <Card>
                  {/* ⑧ ไอคอนวงกลมหน้าหัวข้อ + ③ dropdown มุมขวาบนของกล่อง (สเปกข้อ 3 กับ 8) */}
                  <div className={`flex justify-between gap-2 mb-2 ${เหมือนZORT ? 'items-start' : 'items-center'}`}>{/* 29 ธ.ค. c10 ภาพ z2812c/z16: ชื่อการ์ดชิดบน (วง 27 ที่ y300 = ขอบการ์ด+20) ไม่กลางกล่องเลือก */}
                    {/* shrink-0: หัวการ์ดไม่ถูก dropdown บีบจนตัดเป็น "สรุปยอดขายร…" (เห็นในภาพ 20 ต.ค. 2569) — ZORT แสดงเต็ม · ให้ dropdown หดแทน */}
                    {เหมือนZORT ? <div className="shrink-0 -mt-[2px] [&>span>span:first-child]:!w-[27px] [&>span>span:first-child]:!h-[27px] [&>span>span:first-child]:ml-[4px] [&>span>span:last-child]:relative [&>span>span:last-child]:-top-[1px]"><ZortCardTitle รูป="🛒">สรุปยอดขายรวม</ZortCardTitle></div> : <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-violet-50 flex items-center justify-center text-[14px]">💰</span>
                      สรุปยอดขายรวม
                    </p>}
                    <ReportKindSelect ประตู={ประตูกำไร} />
                  </div>
                  {/* บรรทัดเหตุที่ **มองเห็น** — ตัวเลือกที่ปิดไว้ hover ยาก บนมือถือ hover ไม่ได้เลย */}
                  {/* 📐 โหมดเหมือน ZORT: การ์ด ZORT ไม่มีบรรทัดใต้หัว ⇒ บรรทัด "ยังคิดกำไรรวมไม่ได้" ปกติพับหลังปุ่ม ⓘ (zort-note)
                      🔴 ยกเว้นตอนถามสภาพต้นทุนไม่สำเร็จ (คำเตือน) — ยังขึ้นบนจอเหมือนเดิม · นอกโหมดไม่เปลี่ยน */}
                  <div className={บรรทัดกำไรพับได้ ? 'zort-note' : undefined}>
                  <CostStateNote ประตู={ประตูกำไร}
                    ช่วง={report ? `${thaiDate(report.range.from)} – ${thaiDate(report.range.to)}` : undefined} />
                  </div>
                  {/* 📐 ZORT วางยอดกลางการ์ดสูง (ภาพ /Dashboard/SalesReport 30 พ.ย. 2569) */}
                  <div className={`flex flex-col items-center justify-center ${เหมือนZORT ? 'pt-[138px] pb-8' : 'py-8'}`}>
                    {/* 🔴 **ท่อไม่ส่งตัวเลขมา ≠ ยอดเป็นศูนย์** (เจอด้วยท่อปลอมโหมด partialgood 16 ก.ย. 2569)
                        เดิมจอเขียน "0 ใบ · เฉลี่ยใบละ 0 บาท" เมื่อ `totals` ขาดช่อง
                        ⇒ ยืนยันเลข 0 เป็นข้อเท็จจริงทั้งที่แค่ยังไม่รู้ · เลข 0 บนจอเงินคือเลขที่แพงที่สุด
                        ⇒ ไม่มีตัวเลขจริง ⇒ เขียน "ยังไม่รู้" ตรง ๆ (กฎสามสถานะของโปรเจกต์) */}
                    <p data-zone-ink="1" data-zone="ตัวเลขยอดขายรวม (ข้อมูลสด · CEO 02:52 · ตรวจสไตล์แทน)" className="font-['Lato','Boon',sans-serif] text-[36px] font-semibold text-[#337ab7] leading-none">
                      {typeof report.totals?.sales === 'number'
                        ? fmtMoney(report.totals.sales)
                        : <span className="text-[20px] text-amber-700">ยังไม่รู้ยอดขาย</span>}
                    </p>
                    {/* 📐 โหมดเหมือน ZORT (ภาพ /Dashboard/SalesReport 20 ต.ค. 2569): การ์ดมีแค่ยอดตัวใหญ่ + ปุ่ม Download
                        ⇒ บรรทัดจำนวนใบ · กล่องใบคืน · ความสดใบคืน · ยอดแบบ ZORT พับรวมไว้บรรทัดเดียว ไม่ลบ
                        🔴 บรรทัดสรุปต้องพูดเรื่องหลักเอง: ยอดนี้ยังไม่หักใบคืน (คนอ่านไม่กดก็ต้องรู้) */}
                    <ZortLookFold สรุป={<>⚠️ ยอดนี้ยังไม่หักของที่ลูกค้าคืน · จำนวนใบ · ยอดแบบ ZORT</>}>
                    <p className="text-[12.5px] text-gray-500 mt-2">
                      {typeof report.totals?.orders === 'number'
                        ? <>{fmtNum(report.totals.orders)} ใบ</>
                        : <span className="text-amber-700">ยังไม่รู้จำนวนใบ</span>}
                      {' · '}
                      {typeof report.totals?.avg === 'number'
                        ? <>เฉลี่ยใบละ {fmtMoney(report.totals.avg)} บาท</>
                        : <span className="text-amber-700">ยังไม่รู้ค่าเฉลี่ย</span>}
                    </p>

                    {/* 🔴 **ยอดข้างบนยังไม่ได้หักของที่ลูกค้าคืน** — ZORT ไม่พลิกสถานะใบเดิม
                        เมื่อมีใบคืน ⇒ ใบยังเป็น Success ⇒ ถูกนับเป็นยอดขายต่อไป
                        (งานกระดาน t_mu1bkqes · วัดกับ production 14 ก.ย. 2569: 2.2–3.2% แล้วแต่ช่วง)
                        ⚠️ ตัวเลขนี้คือ **ใบคืนที่ออกในช่วงนี้** ไม่ใช่ "ยอดขายในช่วงนี้ที่ถูกคืน"
                           ใบคืนที่ออกเดือนนี้อาจเป็นของที่ขายเดือนก่อน ⇒ เขียนให้ตรงตามนั้น
                        ⚠️ ดึงไม่สำเร็จ = "ยังไม่รู้" **ห้ามแสดง 0** เพราะ 0 แปลว่าไม่มีใครคืนของ */}
                    {report.returns === null ? (
                      <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-3 max-w-[320px] text-center leading-relaxed">
                        ⚠️ <b>ยังไม่รู้ว่ามีใบคืนเท่าไหร่</b> — ดึงรายการใบคืนไม่สำเร็จ
                        {report.returnsError ? ` (${report.returnsError})` : ''}
                        <br />ยอดข้างบน<b>ยังไม่ได้หักของที่ลูกค้าคืน</b> และตอนนี้บอกไม่ได้ว่าเท่าไหร่
                      </p>
                    ) : report.returns.count === 0 ? (
                      <p className="text-[12.5px] text-gray-400 mt-3 text-center">
                        ไม่มีใบขายในช่วงนี้ที่ถูกคืน · ยอดข้างบนจึงเท่ากับยอดสุทธิ
                      </p>
                    ) : (
                      /* ✅ **เลิกเขียนว่า "ราว" แล้ว** (15 ก.ย. 2569) — ท่อจับคู่ใบคืนกับใบขาย
                         ด้วย reference = orders.number และผูกขอบเขตกับ **วันที่ขาย** ตัวเดียวกับตัวกรองนี้
                         ⇒ totalAmount − returnedAmount เป็นยอดสุทธิจริง ไม่ใช่ค่าประมาณอีกต่อไป */
                      <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3 max-w-[360px] leading-relaxed">
                        🔴 <b>ยอดข้างบนยังไม่ได้หักของที่ลูกค้าคืน</b>
                        <br />
                        ใบขายในช่วงนี้ที่ถูกคืน <b>{fmtNum(report.returns.count)} ใบ</b>
                        {' '}รวม <b>{fmtMoney(report.returns.amount)}</b> บาท
                        <br />
                        ⇒ <b>{report.totals.sales === null
                          ? 'ยังไม่รู้ยอดสุทธิ (ท่อไม่ได้ส่งยอดขายมา)'
                          : `ยอดสุทธิ ${fmtMoney(report.totals.sales - report.returns.amount)} บาท`}</b>
                        {/* 🔴 ใบคืนที่หาใบขายต้นทางไม่เจอ = **ไม่ได้ถูกหักออก** ⇒ ต้องบอก ห้ามเงียบ
                            และมันไม่ผูกกับตัวกรองร้าน/ช่องทาง ⇒ เอาไปรวมเองไม่ได้ */}
                        {report.unmatchedReturns && report.unmatchedReturns.count > 0 && (
                          <span className="block text-[11.5px] text-amber-800 mt-1">
                            ⚠️ และมีใบคืนอีก <b>{fmtNum(report.unmatchedReturns.count)} ใบ</b>
                            {' '}({fmtMoney(report.unmatchedReturns.amount)} บาท) ที่<b>หาใบขายต้นทางไม่เจอ</b>
                            {' '}⇒ <b>ยังไม่ได้ถูกหักออก</b> และนับรวมทุกร้าน/ทุกช่องทาง ไม่ผูกกับตัวกรองนี้
                          </span>
                        )}
                        {/* 🔴 ใบคืนซิงก์ยังไม่ครบ ⇒ ห้ามเขียนว่าหักครบแล้ว */}
                        {report.returnsSyncComplete === false && (
                          <span className="block text-[11.5px] text-red-800 mt-1">
                            🔴 <b>ตารางใบคืนยังซิงก์ไม่ครบ</b> — ยอดสุทธิข้างบนจึงยัง<b>หักไม่ครบ</b>
                          </span>
                        )}
                        <span className="block text-[11.5px] text-amber-800 mt-1">
                          <Link href="/core/return-orders" className="underline">ดูใบคืนทั้งหมด</Link>
                        </span>
                      </div>
                    )}
                    {/* 🕰 ความสดของตารางใบคืน — ท่อซิงก์ทุกชั่วโมงนาทีที่ :07
                        ⇒ เก่าเกิน ~2 ชม. แปลว่าตัวซิงก์น่าจะหยุด · null = ไม่รู้ ห้ามเขียนว่าหยุด */}
                    {report.returns !== null && (
                      <ReturnsFreshness utc={report.returnsSyncedAtUtc ?? null} />
                    )}
                    <ZortSalesTotal from={report.range.from} to={report.range.to} />
                    </ZortLookFold>
                    {/* 📐 โหมดเหมือน ZORT (อ่าน DOM /Dashboard/SalesReport 20 ต.ค. 2569 ด้วย REA): ใต้ยอดรวมมีปุ่มเดียว
                        "Download Excel - สรุปยอดขาย" (Kanit 12 #3e3e3e ขอบ #adb5bd สูง 28) · ปุ่ม Export อีกสามปุ่มอยู่แถวล่างใต้ตาราง */}
                    {เหมือนZORT ? (
                      <div className="mt-5 flex justify-center">
                        <button onClick={() => downloadSummary(report)} className={ZORT_EXPORT_BTN}>
                          <ไอคอนไฟล์ />Download Excel - สรุปยอดขาย
                        </button>
                      </div>
                    ) : (
                    <div className="mt-5 flex flex-wrap gap-2 justify-center">
                      <button
                        onClick={() => downloadSummary(report)}
                        className="text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded px-3.5 py-1.5 hover:bg-gray-50"
                      >
                        Download Excel – สรุปยอดขาย
                      </button>
                      {/* 📤 สองปุ่มนี้ทำจากข้อมูลที่อยู่บนจอแล้ว ⇒ กดได้จริงทันที ไม่ใช่ปุ่มหลอก */}
                      <button
                        onClick={async () => {
                          setExportNote('กำลังขอข้อมูลครบทุกรหัส…')
                          setExportNote(await downloadByProduct(report))
                        }}
                        className="text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded px-3.5 py-1.5 hover:bg-gray-50 disabled:opacity-40"
                      >
                        Export ยอดขายตามสินค้า
                      </button>
                      <button
                        onClick={() => downloadDaily(report)}
                        disabled={report.daily.length === 0}
                        className="text-[12.5px] font-medium text-gray-600 bg-white border border-gray-300 rounded px-3.5 py-1.5 hover:bg-gray-50 disabled:opacity-40"
                      >
                        Export ยอดขายรายวัน
                      </button>
                    </div>
                    )}
                    {!เหมือนZORT && exportNote && (
                      <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-2 leading-relaxed max-w-[360px] text-center">
                        ⚠️ {exportNote}
                      </p>
                    )}
                  </div>
                </Card>

                <Card>
                  <div className={`flex justify-between gap-2 ${เหมือนZORT ? 'items-start mb-[15px]' : 'items-center mb-2'}`}>{/* 29 ธ.ค. c10 ภาพ z16: กราฟเริ่ม y356 (ใต้กล่องเลือก 15) */}
                    {เหมือนZORT ? <div className="shrink-0 -mt-[2px] [&>span>span:first-child]:!w-[27px] [&>span>span:first-child]:!h-[27px] [&>span>span:first-child]:ml-[4px] [&>span>span:last-child]:relative [&>span>span:last-child]:-top-[1px]"><ZortCardTitle รูป="↗">รายงาน</ZortCardTitle></div> : <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-violet-50 flex items-center justify-center text-[14px]">📈</span>
                      รายงาน
                    </p>}
                    <ReportKindSelect ประตู={ประตูกำไร} withCategory value={chartView} onChange={setChartView} />
                  </div>
                  {/* บรรทัดเหตุที่ **มองเห็น** — ตัวเลือกที่ปิดไว้ hover ยาก บนมือถือ hover ไม่ได้เลย */}
                  {/* 📐 โหมดเหมือน ZORT: การ์ด ZORT ไม่มีบรรทัดใต้หัว ⇒ บรรทัด "ยังคิดกำไรรวมไม่ได้" ปกติพับหลังปุ่ม ⓘ (zort-note)
                      🔴 ยกเว้นตอนถามสภาพต้นทุนไม่สำเร็จ (คำเตือน) — ยังขึ้นบนจอเหมือนเดิม · นอกโหมดไม่เปลี่ยน */}
                  <div className={บรรทัดกำไรพับได้ ? 'zort-note' : undefined}>
                  <CostStateNote ประตู={ประตูกำไร}
                    ช่วง={report ? `${thaiDate(report.range.from)} – ${thaiDate(report.range.to)}` : undefined} />
                  </div>
                  {chartView === 'cat'
                    ? <CategorySeriesChart data={catSeries.data} err={catSeries.err} />
                    : <TrendChart daily={grouped} kind={chartKind} />}
                  {/* ⑤ ปุ่มสลับชนิดกราฟ (ซ้ายล่าง) + ปุ่มช่วงเวลา (ขวาล่าง) — ตำแหน่งเดียวกับ ZORT */}
                  {/* มุมรายหมวดยังมีแค่รายเดือน ⇒ ซ่อนปุ่มชนิดกราฟ/ช่วงเวลา (กดแล้วไม่เกิดอะไร = ปุ่มหลอก) — คำอธิบายอยู่ใต้กราฟรายหมวด */}
                  {chartView === 'total' && (
                  <div className={`flex items-center justify-between gap-2 ${เหมือนZORT ? 'mt-3' : 'mt-2'}`}>{/* 29 ธ.ค. c10 ภาพ z16: ปุ่มช่วงเวลาใต้กราฟ 12 สูง 30 */}
                    <div className="flex items-center gap-1">
                      {([['line', '📈', 'กราฟเส้น (ยอดขายอย่างเดียว)'], ['bar', '📊', 'กราฟแท่ง (ยอดขาย + เส้นจำนวนใบ)']] as const)
                        .map(([k, icon, title]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setChartKind(k)}
                            title={title}
                            aria-pressed={chartKind === k}
                            /* 📐 โหมดเหมือน ZORT: ไอคอนเปล่าไม่มีกรอบ ตัวที่ไม่ได้เลือกสีจาง (ภาพ 29 พ.ย. 2569) */
                            className={เหมือนZORT
                              ? `w-7 h-7 ${chartKind === k ? '' : 'opacity-40 hover:opacity-70'}`
                              : `text-[12.5px] w-7 h-7 rounded border ${
                              chartKind === k ? 'bg-violet-50 border-violet-400' : 'bg-white border-gray-300 hover:bg-gray-50'}`}
                          >
                            {/* โหมดเหมือน ZORT: ไอคอนเส้นวาดเอง (ZortIcon ↗ เส้น · ▥ แท่ง) แทนอีโมจิ */}
                            {เหมือนZORT ? <span className="grid place-items-center"><ไอคอนZ k={k === 'line' ? '↗' : '▥'} size={16} color="#4165ed" /></span> : icon}
                          </button>
                        ))}
                      {/* 🔴 สลับแล้วต้องรู้ว่ากำลังดูอะไร — สองชนิดนี้ตอบคนละคำถาม */}
                      {/* โหมดเหมือน ZORT: ZORT ไม่มีป้ายนี้ ⇒ พับหลังปุ่ม ⓘ (ความหมายของแต่ละชนิดยังอยู่ใน title ของปุ่ม) */}
                      <span className={`text-[11.5px] text-gray-400 ml-1 ${เหมือนZORT ? 'zort-note-inline' : ''}`}>
                        {chartKind === 'line' ? 'เส้น = ยอดขาย' : 'แท่ง = ยอดขาย · เส้นเขียว = จำนวนใบ'}
                      </span>
                    </div>
                    {/* 📐 โหมดเหมือน ZORT: ปุ่ม วัน|เดือน|ไตรมาส|ปี เป็นกลุ่มปุ่มมีกรอบติดกัน ตัวที่เลือกขีดเส้นใต้ (ภาพ 29 พ.ย. 2569) */}
                    <div className={เหมือนZORT ? 'flex justify-end' : 'flex justify-end gap-1'}>
                    {BUCKETS.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => setBucket(b.id)}
                        className={เหมือนZORT
                          ? `text-[12px] px-[9px] h-[30px] bg-white border border-[#ced4da] -ml-px first:ml-0 first:rounded-l last:rounded-r text-[#3e3e3e] hover:bg-gray-50 ${bucket === b.id ? 'underline' : ''}`
                          : `text-[12.5px] px-2.5 py-1 rounded ${
                          bucket === b.id ? 'text-blue-600 font-semibold underline' : 'text-gray-500 hover:text-gray-700'
                        }`} aria-pressed={bucket === b.id}
                      >
                        {b.label}
                      </button>
                    ))}
                    </div>
                  </div>
                  )}
                </Card>
              </div>

              {/* การ์ดยอดขายรายสินค้า — คอลัมน์ตามภาพ ZORT */}
              <Card padded={false}>
                {/* ⑧ ไอคอนวงกลม + ⑥ แถบเครื่องมือเหนือตาราง ([สินค้า ▾] + ช่องค้นหา) — สเปกข้อ 6 กับ 8 */}
                <div className={`flex flex-wrap items-center gap-2 px-4 md:px-5 ${เหมือนZORT ? 'pt-5 pb-5' /* ZORT ภาพ z2812c/z16: ตัวเลือก y768–808 (การ์ด 748) · หัวตาราง y828 */ : 'pt-4'}`}>
                  {เหมือนZORT ? <span className="mr-auto [&>span>span:first-child]:!w-[27px] [&>span>span:first-child]:!h-[27px] [&>span>span:first-child]:ml-[4px] [&>span>span:last-child]:relative [&>span>span:last-child]:-top-[2px]"><ZortCardTitle รูป="▥">ยอดขาย</ZortCardTitle></span> : (
                  <p className="text-[15px] font-semibold text-gray-900 flex items-center gap-2 mr-auto">
                    <span className="w-7 h-7 rounded-full bg-violet-50 flex items-center justify-center text-[14px]">🧾</span>
                    ยอดขาย
                  </p>)}
                  {/* 🔴 **แก้จำนวนตัวเลือก 4 ต.ค. 2569 — เดิมเขียนว่า ZORT มี 5 แบบ ซึ่งน้อยไปครึ่ง**
                      อ่าน DOM สด `/Dashboard/SalesReport`: select `tableoption` มี **10 ค่า** เรียงนี้
                        สินค้า · หมวดหมู่ · สินค้าเป็นชุด · ช่องทางการขาย · ช่องทางการชำระเงิน ·
                        ลูกค้า · กลุ่มลูกค้า · ตัวแทนจำหน่าย · ผู้ใช้งาน · คลัง/สาขา
                      ⇒ ของเราเคยโชว์แค่ 5 ⇒ คนเทียบสองจอแล้ว **ไม่เห็นเลยว่าขาดอีก 5 แบบ**
                         (ช่องที่เว้นว่างถูกอ่านว่า "ไม่มีอะไรขาด")
                      🔄 ZORT เรียกตัวที่หกว่า **"ลูกค้า"** ไม่ใช่ "ผู้ติดต่อ" ⇒ แก้คำตามเขา (zort-words)
                      🔑 **บางแบบเราทำได้อยู่แล้ว แต่อยู่ที่อื่น** ⇒ ป้ายต้องชี้ทางไปที่นั้น
                         ไม่ใช่เขียน "ยังไม่มี" ทั้งที่มี (คนอ่านจะเลิกหา) */}
                  <select
                    value={tableBy}
                    onChange={(e) => setTableBy(e.target.value as 'sku' | 'cat' | 'channel' | 'wh' | 'customer')}
                    className={คลาสตัวเลือก('text-[12.5px] border border-gray-300 rounded px-2 py-1.5 bg-white text-gray-700 max-w-full min-w-0', 'w-[200px] max-w-full mr-4')}
                    title="ZORT จัดกลุ่มได้ 10 แบบ · ตารางนี้ทำได้ห้าแบบ (สินค้า · หมวดหมู่ · ช่องทางการขาย · ลูกค้า · คลัง/สาขา) — บางแบบของเราอยู่ที่แท็บข้างบนหรือจอรายงานลูกค้า ดูในวงเล็บ"
                  >
                    <option value="sku">สินค้า</option>
                    <option value="cat">หมวดหมู่</option>
                    <option value="bundle" disabled>สินค้าเป็นชุด (ยังไม่มี — ท่อไม่รวมยอดขายรายชุด)</option>
                    <option value="channel">ช่องทางการขาย</option>
                    <option value="paych" disabled>ช่องทางการชำระเงิน (ยังไม่มี — ท่อไม่ส่งช่องทางชำระเงินรายใบ)</option>
                    <option value="customer">ลูกค้า</option>
                    <option value="tier" disabled>กลุ่มลูกค้า (ยังไม่มี — ร้านยังไม่ได้ตั้งกลุ่มลูกค้าใน ZORT)</option>
                    <option value="agent" disabled>ตัวแทนจำหน่าย (ยังไม่มี — ร้านยังไม่มีตัวแทนจำหน่ายใน ZORT)</option>
                    <option value="user" disabled>ผู้ใช้งาน (ยังไม่มี — กระจกใบขายไม่เก็บผู้สร้างใบ)</option>
                    <option value="wh">คลัง/สาขา</option>
                  </select>
                  {/* 📐 โหมดเหมือน ZORT: ช่องค้นหาทรงแคปซูลมีแว่นขยาย (ภาพ 29 พ.ย. 2569 · แบบเดียวกับจอยอดซื้อ) */}
                  <span className="relative inline-block">
                    {เหมือนZORT && <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#adb5bd" strokeWidth="2" className="absolute left-3.5 top-1/2 -translate-y-1/2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>}
                    <input
                      value={tableQ}
                      onChange={(e) => setTableQ(e.target.value)}
                      placeholder="พิมพ์คำค้นหา"
                      className={`text-[12.5px] border border-gray-300 w-[200px] ${เหมือนZORT ? 'rounded-full pl-9 pr-3 py-2' : 'rounded px-2.5 py-1.5'}`}
                    />
                  </span>
                </div>
                {/* 🔴 **ขอบเขตของช่องค้นหานี้ต้องเขียนไว้** — มันกรองเฉพาะแถวที่โหลดมาแล้ว
                       ไม่ใช่ค้นทั้งช่วงเวลาที่เซิร์ฟเวอร์ ⇒ ไม่เขียน คนจะเชื่อว่าค้นครบทุกใบ
                       (คลาสเดียวกับ "ตัวนับกับตัวแถวมาคนละกติกา" ใน CLAUDE.md) */}
                <p className={`text-[11.5px] text-gray-400 px-4 md:px-5 pt-1 ${เหมือนZORT ? 'zort-note' : ''}`}>
                  ช่องค้นหานี้กรอง<b>เฉพาะรายการที่โหลดมาแล้ว</b> ({fmtNum(tableBy === 'cat' ? (catRows ?? []).length : tableBy === 'channel' ? new Set(report.channels.map((c) => c.name)).size : tableBy === 'wh' ? (whSales ?? []).length : tableBy === 'customer' ? (custData?.rows ?? []).length : (report.topProducts ?? []).length)} {tableBy === 'cat' ? 'หมวด' : tableBy === 'channel' ? 'ช่องทาง' : tableBy === 'wh' ? 'คลัง' : tableBy === 'customer' ? 'ราย' : 'รายการ'})
                  {' '}ไม่ใช่ค้นทั้งช่วงเวลาที่เซิร์ฟเวอร์
                  {/* ⑦ หมวดหมู่ใต้ชื่อสินค้า — ท่อส่งมาแล้ว (b0a4aa3) ⇒ ขึ้นจริงในตารางข้างล่าง */}
                </p>
                {/* ⚠️ ขอบเขตของ "ยอดขาย(บาท)" — มาจากท่อ ไม่ได้พิมพ์เอง
                    พิมพ์เองเมื่อไหร่ก็กลายเป็นคำค้างวันที่ท่อเปลี่ยนกติกา (บทเรียนใบ S4) */}
                {report.amountScope && tableBy === 'sku' && (
                  <p className={`text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200
                    rounded px-3 py-1.5 mx-4 md:mx-5 mt-1.5 ${เหมือนZORT ? 'zort-note' : ''}`}>
                    📌 ขอบเขตของคอลัมน์ <b>ยอดขาย(บาท)</b> — {report.amountScope.replace(/\*\*/g, '')}
                  </p>
                )}
                {tableBy === 'customer' ? (
                  <>
                    <p className={`text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mx-4 md:mx-5 mt-1.5 ${เหมือนZORT ? 'zort-note' : ''}`}>
                      📌 เฉพาะใบที่มีชื่อลูกค้า (ใบไม่ระบุชื่อ เช่นหน้าร้าน{custData?.unnamedSales != null ? ` ${fmtMoney(custData.unnamedSales)} บาท` : ''} แยกไว้ ไม่นับเป็นคน)
                      {' '}· ร้อยละเทียบกับ{custData?.namedTotal != null ? <>ยอดขายลูกค้าที่มีชื่อทั้งช่วง <b>{fmtMoney(custData.namedTotal)}</b> บาท</> : 'ยอดรวมของรายที่แสดง'}
                      {' '}· ยอดตัดใบยกเลิกแล้ว ยังรวมใบค้างจ่าย
                    </p>
                    <TableWrap>
                      <table className="w-full min-w-[520px]">
                        <thead className="bg-white border-b border-gray-200">
                          <tr><th className={TH_KANIT}>ลูกค้า</th><th className={THR_KANIT}>ยอดขาย(บาท)</th><th className={THR_KANIT}>ยอดขาย (%)</th></tr>
                        </thead>
                        <tbody>
                          {custErr && <EmptyState cols={3} icon="⚠️" title="ดึงยอดขายตามลูกค้าไม่ได้" detail={`ตารางนี้ว่างเพราะระบบถามข้อมูลไม่สำเร็จ ไม่ใช่เพราะไม่มีลูกค้า — ${custErr}`} />}
                          {!custErr && !custData && <tr><td colSpan={3} className="py-6 text-center text-[12.5px] text-gray-400">กำลังรวมยอดตามลูกค้า…</td></tr>}
                          {custData && (() => {
                            const ฐาน = custData.namedTotal ?? custData.rows.reduce((a, r) => a + (r.sales ?? 0), 0)
                            const t = tableQ.trim().toLowerCase()
                            const rows = custData.rows.filter((r) => !t || r.name.toLowerCase().includes(t)).sort((a, b) => (b.sales ?? -Infinity) - (a.sales ?? -Infinity))
                            if (rows.length === 0) return <EmptyState cols={3} icon="📊" title="ไม่มีลูกค้าที่ตรงเงื่อนไข" detail="ลองขยายช่วงเวลาด้านบน หรือล้างคำค้น" />
                            return rows.map((r) => (
                              <tr key={r.name} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                                <td className={TD}><Link href={`/core/customers/detail?name=${encodeURIComponent(r.name)}`} className="text-blue-600 hover:underline">{r.name}</Link></td>
                                <td className={TDR}>{fmtMoney(r.sales)}</td>
                                <td className={TDR}>{ฐาน > 0 && r.sales !== null
                                  ? <span className="text-[11.5px] font-semibold text-blue-700 bg-blue-50 rounded px-1.5 py-0.5">{((r.sales / ฐาน) * 100).toFixed(2)}%</span>
                                  : <span className="text-gray-300">—</span>}</td>
                              </tr>
                            ))
                          })()}
                        </tbody>
                      </table>
                    </TableWrap>
                    {custData?.truncated && (
                      <p className="px-4 md:px-5 py-2 text-[11.5px] text-amber-800">⚠️ แสดงเฉพาะลูกค้าที่ยอดสูงสุดกลุ่มแรกที่ท่อส่งมา ไม่ใช่ทุกราย — ร้อยละยังเทียบกับยอดทั้งช่วง</p>
                    )}
                  </>
                ) : (tableBy === 'channel' || tableBy === 'wh') ? (() => {
                  /* ช่องทาง/คลัง แบบ ZORT: ชื่อ · ยอดขาย(บาท) · ยอดขาย (%) — % หารผลรวมของแถวในตารางนี้เอง
                     ช่องทาง: report.channels (หัวใบ · ชื่อเดียวกันต่างร้านรวมเป็นแถวเดียว) · คลัง: orderfacets&warehouses=1
                     ⚠️ ยอดหัวใบ ≠ ยอดบรรทัดสินค้าในมุมมองสินค้า/หมวด (หัวใบรวมส่วนลดท้ายบิลกับค่าส่ง) */
                  const ชื่อหัว = tableBy === 'channel' ? 'ช่องทางการขาย' : 'คลัง/สาขา'
                  /* sales = null เมื่อท่อไม่ส่งตัวเลข (ไม่รู้) — ห้ามแปลงเป็น 0 ⇒ แถวนั้นขึ้นขีด และร้อยละบอกว่ามีส่วนที่ไม่รู้ */
                  let rows: { key: string; label: string; sales: number | null }[] | null
                  let err = ''
                  /* ยอดแบบ ZORT ใช้ได้เมื่อท่อส่งครบ **ทุกช่อง** — ขาดช่องเดียวก็ถอยไปยอดหัวใบทั้งตาราง (ห้ามปนสองนิยามในตารางเดียว) */
                  const แบบZORT = tableBy === 'channel' && report.channels.length > 0 && report.channels.every((c) => typeof c.salesZortStyle === 'number')
                  if (tableBy === 'channel') {
                    const m = new Map<string, number | null>()
                    for (const c of report.channels) {
                      const v = แบบZORT ? (c.salesZortStyle as number) : (typeof c.sales === 'number' ? c.sales : null)
                      const เดิม = m.has(c.name) ? m.get(c.name)! : 0
                      m.set(c.name, v === null || เดิม === null ? null : เดิม + v)
                    }
                    rows = Array.from(m, ([k, v]) => ({ key: k, label: k, sales: v }))
                  } else {
                    err = whSalesErr
                    rows = whSales ? whSales.map((w) => ({ key: w.code || '(ไม่รู้คลัง)', label: w.code ? `${w.name || w.code} (${w.code})` : 'ยังไม่รู้คลัง', sales: typeof w.sales === 'number' ? w.sales : null })) : null
                  }
                  const t = tableQ.trim().toLowerCase()
                  const มีไม่รู้ = (rows ?? []).some((r) => r.sales === null)
                  const รวม = (rows ?? []).reduce((a, r) => a + (r.sales ?? 0), 0)
                  const shownRows = (rows ?? []).filter((r) => !t || r.label.toLowerCase().includes(t)).sort((a, b) => (b.sales ?? -Infinity) - (a.sales ?? -Infinity))
                  return (
                    <>
                      <p className={`text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mx-4 md:mx-5 mt-1.5 ${เหมือนZORT ? 'zort-note' : ''}`}>
                        {แบบZORT
                          ? <>📌 ยอด<b>แบบ ZORT</b> — ยอดหัวใบ ตัดใบที่ยังไม่จ่าย และหักใบคืนที่ออกในช่วงนี้ (ท่อคิดให้) ทุกร้านรวมกัน</>
                          : <>📌 ยอดในมุมมองนี้คิดจาก<b>หัวใบ</b> (รวมส่วนลดท้ายบิลกับค่าส่ง) ทุกร้านรวมกัน{tableBy === 'channel' ? (report.channels.some((c) => c.salesZortStyle === null) ? ' · ยังไม่ตัดใบค้างจ่าย/ใบคืนแบบ ZORT เพราะรอบนี้ระบบอ่านใบคืนไม่ได้ (ไม่รู้ ไม่ใช่ศูนย์)' : ' · ยังไม่ตัดใบค้างจ่าย/ใบคืนแบบ ZORT') : ''}</>}
                        {' '}— ไม่เท่ากับมุมมองสินค้า/หมวดที่คิดจากบรรทัดสินค้า เป็นเรื่องปกติ
                        {' '}· ร้อยละเทียบกับผลรวมของแถวในตารางนี้{มีไม่รู้ ? ' — มีแถวที่ไม่รู้ยอด จึงยังคิดร้อยละไม่ได้' : ''}
                      </p>
                      <TableWrap>
                        <table className="w-full min-w-[520px]">
                          <thead className="bg-white border-b border-gray-200">
                            <tr>
                              <th className={TH_KANIT}>{ชื่อหัว}</th>
                              <th className={THR_KANIT}>ยอดขาย(บาท)</th>
                              <th className={THR_KANIT}>ยอดขาย (%)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {err && <EmptyState cols={3} icon="⚠️" title={`ดึงยอดตาม${ชื่อหัว}ไม่ได้`} detail={`ตารางนี้ว่างเพราะระบบถามข้อมูลไม่สำเร็จ ไม่ใช่เพราะขายไม่ได้ — ${err}`} />}
                            {!err && rows === null && <tr><td colSpan={3} className="py-6 text-center text-[12.5px] text-gray-400">กำลังรวมยอดตาม{ชื่อหัว}…</td></tr>}
                            {!err && rows !== null && rows.length === 0 && <EmptyState cols={3} icon="📊" title="ยังไม่มียอดขายในช่วงนี้" detail="ลองขยายช่วงเวลาด้านบน" />}
                            {shownRows.map((r) => (
                              <tr key={r.key} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                                <td className={TD}>{tableBy === 'channel' ? <ChannelTag name={r.label} /> : r.label}</td>
                                <td className={TDR}>{fmtMoney(r.sales)}</td>
                                <td className={TDR}>
                                  {รวม > 0 && !มีไม่รู้ && r.sales !== null
                                    ? <span className="text-[11.5px] font-semibold text-blue-700 bg-blue-50 rounded px-1.5 py-0.5">{((r.sales / รวม) * 100).toFixed(2)}%</span>
                                    : <span className="text-gray-300">—</span>}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </TableWrap>
                    </>
                  )
                })() : tableBy === 'cat' ? (
                  <>
                    {catScope && (
                      <p className={`text-[11.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-1.5 mx-4 md:mx-5 mt-1.5 ${เหมือนZORT ? 'zort-note' : ''}`}>
                        📌 ขอบเขตของตารางหมวด — {catScope} · ร้อยละเทียบกับผลรวมทุกหมวด (แบบ ZORT) ไม่ใช่ยอดขายรวมของช่วง
                      </p>
                    )}
                    <TableWrap>
                      <table className="w-full min-w-[560px]">
                        <thead className="bg-white border-b border-gray-200">
                          <tr>
                            <th className={TH_KANIT}>หมวดหมู่</th>
                            <th className={THR_KANIT}>จำนวน</th>
                            <th className={THR_KANIT}>ยอดขาย(บาท)</th>
                            <th className={THR_KANIT}>ยอดขาย (%)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(catErr || (catRows && catRows.length === 0)) && (
                            <EmptyState cols={4} icon={catErr ? '⚠️' : '📊'}
                              title={catErr ? 'ดึงยอดขายตามหมวดไม่ได้' : 'ยังไม่มียอดขายในช่วงนี้'}
                              detail={catErr ? `ตารางนี้ว่างเพราะระบบถามข้อมูลไม่สำเร็จ ไม่ใช่เพราะขายไม่ได้ — ${catErr}` : 'ลองขยายช่วงเวลาด้านบน'} />
                          )}
                          {!catErr && !catRows && (
                            <tr><td colSpan={4} className="py-6 text-center text-[12.5px] text-gray-400">กำลังรวมยอดตามหมวด…</td></tr>
                          )}
                          {(() => {
                            const rows = catRows ?? []
                            /* ผลรวมคิดจากแถวที่ได้ครบแล้วเท่านั้น (ด่านข้างบนไม่ setCatRows ถ้าไล่หน้าไม่จบ) */
                            const รวม = rows.reduce((a, r) => a + (typeof r.amount === 'number' ? r.amount : 0), 0)
                            const ไม่รู้ยอด = rows.some((r) => typeof r.amount !== 'number')
                            const t = tableQ.trim().toLowerCase()
                            return rows
                              .filter((r) => !t || String(r.category ?? '').toLowerCase().includes(t))
                              .map((r) => {
                                const amount = typeof r.amount === 'number' ? r.amount : null
                                const share = amount !== null && รวม > 0 && !ไม่รู้ยอด ? (amount / รวม) * 100 : null
                                return (
                                  <tr key={r.category} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                                    <td className={TD}>{r.category || '(ยังไม่ได้จัดหมวดใน ZORT)'}</td>
                                    <td className={TDR}>{fmtNum(r.qty)}</td>
                                    <td className={TDR}>{amount !== null ? fmtMoney(amount) : <span className="text-gray-300">—</span>}</td>
                                    <td className={TDR}>
                                      {share !== null
                                        ? <span className="text-[11.5px] font-semibold text-blue-700 bg-blue-50 rounded px-1.5 py-0.5">{share.toFixed(2)}%</span>
                                        : <span className="text-gray-300">—</span>}
                                    </td>
                                  </tr>
                                )
                              })
                          })()}
                        </tbody>
                      </table>
                    </TableWrap>
                  </>
                ) : (
                <TableWrap>
                  <table className={`w-full min-w-[720px] ${เหมือนZORT ? 'table-fixed' : ''}`}>
                    {/* 📐 ZORT SalesReport ภาพ z16 (ตาราง x230–1395 กว้าง 1165): คอลัมน์ 137 · 416 · 199 · 206 · ที่เหลือ
                           ชื่อสินค้าตัดบรรทัดในคอลัมน์แคบแบบ ZORT · หัว ยอดขาย (%) ชิดซ้าย */}
                    {เหมือนZORT && <colgroup><col style={{ width: '11.76%' }} /><col style={{ width: '35.71%' }} /><col style={{ width: '17.08%' }} /><col style={{ width: '17.68%' }} /><col /></colgroup>}
                    <thead className="bg-white border-b border-gray-200">
                      <tr className={เหมือนZORT ? '[&>th]:!pt-[11px] [&>th]:!pb-[12px]' : undefined}>{/* 29 ธ.ค. ภาพ z2812c/z16: หัวตาราง y828–872 สูง 44 (รวมเส้นล่าง) */}
                        {/* 31 ธ.ค. c6 แถว 16 ภาพ s2200/z16: ZORT หัว 4 ช่องแรกสี #337ab7 · ยอดขาย (%) สีเข้ม */}
                        <th className={`${TH_KANIT} ${เหมือนZORT ? '!text-[#337ab7]' : ''}`}>รหัสสินค้า</th>
                        <th className={`${TH_KANIT} ${เหมือนZORT ? '!text-[#337ab7]' : ''}`}>สินค้า</th>
                        <th className={`${THR_KANIT} ${เหมือนZORT ? '!text-[#337ab7]' : ''}`}>จำนวน</th>
                        <th className={`${THR_KANIT} ${เหมือนZORT ? '!text-[#337ab7]' : ''}`}>ยอดขาย(บาท)</th>
                        <th className={เหมือนZORT ? TH_KANIT : THR_KANIT}>ยอดขาย (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(!report.topProducts || report.topProducts.length === 0) && (
                        <EmptyState
                          cols={5}
                          icon={report.topError ? '⚠️' : '📊'}
                          title={report.topError ? 'ดึงยอดขายรายสินค้าไม่ได้' : 'ยังไม่มียอดขายรายสินค้าในช่วงนี้'}
                          detail={report.topError
                            ? `ตารางนี้ว่างเพราะระบบถามข้อมูลไม่สำเร็จ ไม่ใช่เพราะขายไม่ได้ — ${report.topError}`
                            : 'ลองขยายช่วงเวลาด้านบน · ตัวเลขนับจากรายการสินค้าในใบขายจริง'} />
                      )}
                      {เหมือนZORT && สินค้าหน้า.offset > 0 && สินค้าหน้า.rows === null && (
                        <tr><td colSpan={5} className="py-6 text-center text-[12.5px] text-gray-400">กำลังโหลดหน้านี้…</td></tr>
                      )}
                      {เหมือนZORT && สินค้าหน้า.err && (
                        <EmptyState cols={5} icon="⚠️" title="โหลดหน้านี้ไม่สำเร็จ — ไม่ได้แปลว่าไม่มีสินค้า" detail={สินค้าหน้า.err} />
                      )}
                      {((เหมือนZORT && สินค้าหน้า.offset > 0 ? สินค้าหน้า.rows : report.topProducts) ?? [])
                        .filter((p) => {
                          const t = tableQ.trim().toLowerCase()
                          return !t || String(p.sku ?? '').toLowerCase().includes(t)
                            || String(p.name ?? '').toLowerCase().includes(t)
                        })
                        .map((p) => {
                        const amount = typeof p.amount === 'number' ? p.amount : null
                        const share = amount !== null && report.totals.sales
                          ? (amount / report.totals.sales) * 100 : null
                        return (
                          <tr key={p.sku} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                            <td className={`${TD} text-blue-600 ${เหมือนZORT ? 'break-all' : 'whitespace-nowrap'}`}>{p.sku}</td>
                            <td className={เหมือนZORT ? `${TD} break-all` : TD}>
                              <Link href={`/core/stock/${encodeURIComponent(p.sku)}`} className="text-blue-600 hover:underline">
                                {p.name}
                              </Link>
                              {/* ⑦ บรรทัดหมวดหมู่ใต้ชื่อ — ตำแหน่งเดียวกับ ZORT
                                     🔴 สามสถานะ: มีหมวด · ZORT ยังไม่จัดหมวด · ท่อรุ่นเก่าไม่ส่งช่องมา (เงียบ) */}
                              {typeof p.category === 'string' && (
                                <span className="block text-[11.5px] text-gray-400">
                                  หมวดหมู่: {p.category || '(ยังไม่ได้จัดหมวดใน ZORT)'}
                                </span>
                              )}
                            </td>
                            <td className={TDR}>{fmtNum(p.qty)}</td>
                            {/* ⚠️ ไม่มียอดเงินจริงให้แสดงขีด ห้ามคูณ qty × ราคาขาย ซึ่งเป็นการเดา */}
                            <td className={เหมือนZORT ? TDR.replace('text-[#3e3e3e]', 'text-[#337ab7]') : TDR}>{/* 29 ธ.ค. c10: เดิมเติม text-[#337ab7] ต่อท้าย แต่ชนกับ text-[#3e3e3e] ใน TDR แล้วสีเทาชนะ (เว็บจริงออกดำ · ZORT z2812c/z16 เป็นสีลิงก์) */}{amount !== null ? fmtMoney(amount) : <span className="text-gray-300">—</span>}</td>
                            {เหมือนZORT ? (
                              /* ZORT: แถบฟ้า #9bd1ff สูง 24 มุมมน กว้าง 2px ต่อ 1% · ตัวเลขทับบนแถบ ห่างขอบแถบ 2 · ตัดศูนย์ท้าย (5.8%) */
                              <td className={`${TD} whitespace-nowrap`}>
                                {share !== null
                                  ? <span className="relative inline-flex items-center h-6 text-[12px] text-[#3e3e3e]">
                                      <span aria-hidden className="absolute left-0 top-0 h-6 rounded bg-[#9bd1ff]" style={{ width: `${Math.max(2, share * 2)}px` }} />
                                      <span className="relative pl-[6px]">{Number(share.toFixed(2))}%</span>{/* 29 ธ.ค. c10: วัด z2812c/z16 ทุกแถว ตัวเลขเริ่มห่างขอบซ้ายแถบ ~8px ของเราเดิม ~4 */}
                                    </span>
                                  : <span className="text-gray-300">—</span>}
                              </td>
                            ) : (
                            <td className={TDR}>
                              {share !== null
                                ? <span className="text-[11.5px] font-semibold text-blue-700 bg-blue-50 rounded px-1.5 py-0.5">{share.toFixed(2)}%</span>
                                : <span className="text-gray-300">—</span>}
                            </td>
                            )}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </TableWrap>
                )}
                {/* 📄 แถวใต้ตารางแบบ ZORT: เลขหน้า (ซ้าย) + Download Excel (ขวา) — เฉพาะมุมสินค้า */}
                {เหมือนZORT && tableBy === 'sku' && (report.topProducts?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 px-4 md:px-5 pt-[20px] pb-[24px]">{/* 29 ธ.ค. ภาพ z2812c/z16: เลขหน้าห่างท้ายตาราง 20 (y1592) · ใต้ปุ่มถึงท้ายการ์ด 24 */}
                    <div className="min-w-0 [&_button]:!py-[7px]">{/* 30 ธ.ค. ภาพ z2812c/z16: ZORT เลขหน้าแบบรายงาน 1 2 3 4 5 ... 26 27 ... 51 52 53 ไม่มีลูกศร
                      · 30 ธ.ค. c15: ปุ่มเลขหน้า ZORT สูง 28 (y1592–1619) ของเรา 30 ⇒ การ์ดล่างเกิน 2 (1646 vs 1644) ปุ่ม Export ต่ำ 2 · Download Excel ต่ำ 1 ⇒ py 7 เฉพาะจอนี้ (PageNav ใช้ร่วม ไม่แตะ) */}
                    <PageNav ผังZORT ผังรายงาน offset={สินค้าหน้า.offset} perPage={10}
                      rowsOnPage={(สินค้าหน้า.offset > 0 ? สินค้าหน้า.rows : report.topProducts)?.length ?? 0}
                      total={report.topTotal ?? null}
                      disabled={สินค้าหน้า.offset > 0 && สินค้าหน้า.rows === null}
                      onGo={(off) => { void ไปหน้าสินค้า(off) }} />
                    </div>
                    <button
                      onClick={async () => {
                        setExportNote('กำลังขอข้อมูลครบทุกรหัส…')
                        setExportNote(await downloadByProduct(report))
                      }}
                      className={ZORT_EXPORT_BTN}
                    >
                      <ไอคอนไฟล์ />Download Excel
                    </button>
                  </div>
                )}
                {เหมือนZORT && tableBy === 'sku' && report.topSort && report.topSort !== 'amount' && (
                  <p className="px-4 md:px-5 pb-3 text-[11.5px] text-amber-800">⚠️ ท่อรอบนี้เรียงตาม{report.topSort === 'qty' ? 'จำนวน' : report.topSort} ไม่ใช่ยอดขายแบบ ZORT — ลำดับแถวจึงต่างจาก ZORT</p>
                )}
              </Card>
              {/* 📤 แถว Export ใต้การ์ดตาราง — ตำแหน่ง/ลำดับ/ถ้อยคำตาม ZORT (รายวัน · รายเดือน · ตามสินค้า · ชิดซ้าย ห่างการ์ด 32 · ห่างกัน 9)
                  ทุกปุ่มสร้างไฟล์จริง (ตามสินค้ายิงคำขอเองครบทุกรหัส · รายวัน/รายเดือนจากยอดบนจอ) */}
              {เหมือนZORT && report && (
                <div className="pb-[8px]">{/* 30 ธ.ค. c15 ภาพ z2812c/z16: ใต้ปุ่ม Export (y1701) ถึงบรรทัดท้ายหน้า (y1770) 69 · ของเรา 61 ⇒ เติม 8 เฉพาะจอนี้ */}
                  <div className="mt-[30px] flex flex-wrap gap-[9px]">{/* 29 ธ.ค. c10 ภาพ z2812c/z16: ใต้การ์ดตาราง 30 (y1644→1674) */}
                    <button onClick={() => downloadDaily(report)} disabled={report.daily.length === 0} className={ZORT_EXPORT_BTN}>
                      <ไอคอนไฟล์ />Export สรุปยอดขายรายวัน ไฟล์ Excel
                    </button>
                    <button onClick={() => downloadMonthly(report)} disabled={report.daily.length === 0} className={ZORT_EXPORT_BTN}>
                      <ไอคอนไฟล์ />Export สรุปยอดขายรายเดือน ไฟล์ Excel
                    </button>
                    <button
                      onClick={async () => {
                        setExportNote('กำลังขอข้อมูลครบทุกรหัส…')
                        setExportNote(await downloadByProduct(report))
                      }}
                      className={ZORT_EXPORT_BTN}
                    >
                      <ไอคอนไฟล์ />Export สรุปยอดขายตามสินค้า ไฟล์ Excel
                    </button>
                  </div>
                  {exportNote && (
                    <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-2 leading-relaxed max-w-[480px]">
                      ⚠️ {exportNote}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {/* 🏬 **แท็บตามคลัง/สาขา — แบ่งตามคลังจริงแบบ ZORT**
                 ผัง ZORT ที่กดดูเอง 15 ก.ย. 2569 (`/Dashboard/SalesReport` → แท็บนี้):
                 คอลัมน์ คลัง/สาขา · จำนวนรายการ · จำนวนรายการขาย · จำนวนรายการรายรับคืน · ยอดขาย(บาท)
                 ⇒ ของเราทำได้ 3 คอลัมน์ (คลัง · จำนวนใบขาย · ยอดขาย) · ใบรับคืนรายคลัง **ท่อยังไม่มี** ⇒ ขีด ไม่เดา */}
          {tab === 'branch' && (() => { const เนื้อคลัง = (คำค้น: string) => (<>
              {!เหมือนZORT && <p className="text-[15px] font-semibold text-gray-900 px-4 md:px-5 pt-4">ยอดขายตามคลัง/สาขา</p>}
              {/* 🔴 **ข้อความขอบเขตมาจากท่อ (`warehouseScope`) ไม่ใช่จอเขียนวันที่เอง**
                     วันที่ "เริ่มเก็บคลัง" จะขยับเมื่อกวาดย้อนหลังเสร็จ ⇒ เขียนตายตัวในจอ = คำค้างรอบหน้า */}
              {whScope && (
                <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded mx-4 md:mx-5 mt-2 px-3 py-2 leading-relaxed">
                  ⚠️ {whScope}
                  <br />⇒ แถว &ldquo;ยังไม่รู้คลัง&rdquo; คือใบที่ยังไม่รู้ว่าอยู่คลังไหน —
                  {' '}<b>ไม่ได้แปลว่าไม่มีคลัง</b> และ<b>ไม่ได้ถูกยัดเข้าคลังไหน</b>
                </p>
              )}
              <TableWrap>
                <table className="w-full min-w-[620px]">
                  <thead className="bg-white border-b border-gray-200">
                    <tr>
                      <th className={TH_KANIT}>คลัง / สาขา</th>
                      <th className={THR_KANIT}>จำนวนใบขาย</th>
                      <th className={THR_KANIT}>ยอดขาย(บาท)</th>
                      <th className={THR_KANIT}>ใบรับคืน</th>
                      <th className={TH_KANIT} style={{ width: 160 }}>สัดส่วน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {whLoading && !whSales && (
                      <tr><td colSpan={5} className="px-3 py-4 text-[12.5px] text-gray-400">กำลังถามยอดทีละคลัง…</td></tr>
                    )}
                    {whSalesErr && (
                      <tr><td colSpan={5} className="px-3 py-4 text-[12.5px] text-red-700">
                        ⚠️ ดึงยอดตามคลังไม่สำเร็จ: {whSalesErr} — <b>ไม่ได้แปลว่าไม่มียอด</b>
                      </td></tr>
                    )}
                    {whSales?.filter((w) => !คำค้น || `${w.name} ${w.code} ${w.code ? '' : 'ยังไม่รู้คลัง'}`.toLowerCase().includes(คำค้น)).map((w) => {
                      const unknown = !w.code
                      const total = whSales.reduce((a, x) => a + x.sales, 0)
                      return (
                        <tr key={w.code || '(ไม่รู้คลัง)'}
                          className={`border-b border-gray-100 last:border-0 ${unknown ? 'bg-amber-50/40' : 'hover:bg-gray-50'}`}>
                          <td className={TD}>
                            {unknown
                              ? (<>
                                <b>ยังไม่รู้คลัง</b>
                                <span className="block text-[11.5px] text-gray-500">ใบที่ยังกวาดย้อนหลังไม่ถึง — ท่อส่งมาเป็นแถวของตัวเอง</span>
                              </>)
                              : <>{w.name} <span className="text-gray-400">({w.code})</span></>}
                          </td>
                          <td className={TDR}>{fmtNum(w.orders)}</td>
                          <td className={TDR}>{fmtMoney(w.sales)}</td>
                          {/* 🔴 สามสถานะของใบคืน: มีเลข · `null` = อ่านใบคืนไม่ได้ (ยังไม่รู้) · ไม่มีคีย์ = ท่อรุ่นเก่า
                                 **0 ใส่ได้เฉพาะตอนท่อบอกว่า 0 จริง** — เดาเองไม่ได้ เพราะ 0 แปลว่าไม่มีใครคืนของ */}
                          {w.returns === undefined ? (
                            <td className={`${TDR} text-gray-300`} title="ท่อรุ่นนี้ยังไม่ส่งใบคืนรายคลังมา">—</td>
                          ) : w.returns === null ? (
                            <td className={`${TDR} text-amber-700`} title="อ่านตารางใบคืนไม่สำเร็จรอบนี้">ยังไม่รู้</td>
                          ) : (
                            <td className={TDR}>
                              {fmtNum(w.returns)}
                              {typeof w.returnsAmount === 'number' && w.returns > 0 && (
                                <span className="block text-[11.5px] text-gray-400">{fmtMoney(w.returnsAmount)}</span>
                              )}
                            </td>
                          )}
                          <td className={TD}>
                            <span className="block h-2 rounded-full bg-gray-100 overflow-hidden">
                              <span className={`block h-full rounded-full ${unknown
                                ? 'bg-[repeating-linear-gradient(45deg,#d1d5db,#d1d5db_4px,#f3f4f6_4px,#f3f4f6_8px)]'
                                : 'bg-violet-400'}`}
                                style={{ width: `${Math.max(2, (w.sales / Math.max(1, total)) * 100)}%` }} />
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </TableWrap>
              {/* 🏬 dropdown เลือกคลัง + ตารางสินค้า — ผังเดียวกับ ZORT (tableoption: ทั้งหมด/โกดัง/KLD/ANJ) */}
              <div className="flex flex-wrap items-center gap-2 px-4 md:px-5 pt-4">
                <p className="text-[14px] font-semibold text-gray-900 mr-auto">ยอดขายรายสินค้าของคลังที่เลือก</p>
                <select
                  value={whPick}
                  onChange={(e) => setWhPick(e.target.value)}
                  className={คลาสตัวเลือก('text-[12.5px] border border-gray-300 rounded px-2 py-1.5 bg-white text-gray-700 max-w-full min-w-0', 'w-[200px] max-w-full')}
                >
                  <option value="">ทั้งหมด</option>
                  {/* รายชื่อคลังมาจากที่ท่อส่ง ไม่ใช่รายชื่อตายตัว · แถว "ยังไม่รู้คลัง" (code ว่าง) เลือกไม่ได้ */}
                  {whSales?.filter((w) => w.code).map((w) => (
                    <option key={w.code} value={w.code}>{w.name} ({w.code})</option>
                  ))}
                </select>
              </div>
              {whItemsErr && (
                <p className="text-[12.5px] text-red-700 px-4 md:px-5 pt-2">⚠️ ดึงยอดรายสินค้าไม่สำเร็จ: {whItemsErr}</p>
              )}
              {whItems && whItems.length === 0 && !whItemsErr && (
                <p className="text-[12.5px] text-gray-500 px-4 md:px-5 pt-2">
                  ช่วงนี้ยังไม่มียอดขายรายสินค้า{whPick ? ' ของคลังที่เลือก' : ''}
                </p>
              )}
              {/* 🔴 ตารางนี้ขอมา `limit=20` เพื่อแสดงอันดับ ⇒ **ต้องเขียนว่าไม่ใช่ทั้งหมด**
                     ไม่งั้นคนอ่านนึกว่าคลังนี้ขายแค่ 20 รหัส (เหตุผลเดียวกับที่ห้ามเอารายการบนจอไปทำไฟล์) */}
              {whItems && whItems.length > 0 && (
                <p className="text-[11.5px] text-gray-400 px-4 md:px-5 pt-2">
                  แสดง <b>{fmtNum(whItems.length)} อันดับแรก</b> เรียงตามยอดขาย — <b>ไม่ใช่ทุกรหัสของคลังนี้</b>
                  {whPick ? '' : ' (ยังไม่ได้เลือกคลัง = รวมทุกคลังและใบที่ยังไม่รู้คลัง)'}
                </p>
              )}
              {whItems && whItems.length > 0 && (
                <TableWrap>
                  <table className="w-full min-w-[620px]">
                    <thead className="bg-white border-b border-gray-200">
                      <tr>
                        <th className={TH_KANIT}>รหัสสินค้า</th>
                        <th className={TH_KANIT}>สินค้า</th>
                        <th className={THR_KANIT}>จำนวน</th>
                        <th className={THR_KANIT}>ยอดขาย(บาท)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {whItems.map((it) => (
                        <tr key={it.sku} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                          <td className={`${TD} text-blue-600 whitespace-nowrap`}>{it.sku}</td>
                          <td className={TD}>{it.name}</td>
                          <td className={TDR}>{fmtNum(it.qty)}</td>
                          <td className={TDR}>{fmtMoney(it.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
              {/* 🔴 สองยอดในแท็บนี้คิดจากคนละชั้น ⇒ ต้องเขียน ไม่ใช่วางคู่กันเฉย ๆ (กติกาข้อ 4 ใน CLAUDE.md) */}
              <p className="text-[11.5px] text-amber-800 px-4 md:px-5 pt-2 leading-relaxed">
                ⚠️ ยอดใน<b>ตารางสินค้า</b>คิดจาก<b>บรรทัดสินค้า</b> ส่วนยอดใน<b>ตารางคลัง</b>คิดจาก<b>หัวใบ</b>
                {' '}(หัวใบรวมส่วนลดท้ายบิลกับค่าส่ง) ⇒ <b>สองตัวไม่เท่ากันเป็นเรื่องปกติ</b> ไม่ใช่เลขผิด
                <br />⚠️ ใบที่ยังไม่รู้คลัง<b>ไม่เข้าคลังไหนเลย</b> ⇒ เลือกคลังแล้วยอดจะน้อยกว่ายอดรวมของช่วงนั้น
              </p>

              <p className="text-[11.5px] text-gray-400 px-4 md:px-5 py-3 leading-relaxed">
                ยอดรายคลังมาจาก<b>คำขอเดียว</b>ที่เซิร์ฟเวอร์รวมมาให้ (`orderfacets&warehouses=1`)
                {' '}— ผลรวมทุกแถวเท่ากับยอดของทั้งสองร้านในคำขอเดียวกัน ⇒ <b>ไม่มีใบไหนตกหล่นหรือถูกนับซ้ำ</b>
                <br />🧾 <b>ใบรับคืน</b> = ใบคืนของใบขายในช่วงนี้ จัดกองตาม<b>คลังของใบขาย</b> (ไม่นับใบคืนที่ถูกยกเลิก)
                {' '}· ใบคืนที่หาใบขายไม่เจอหรืออยู่นอกช่วง <b>ไม่ถูกนับในคอลัมน์นี้</b>
                <br />⚠️ ZORT ยังมีคอลัมน์ <b>จำนวนรายการ</b> (นับรวมทุกชนิดเอกสาร) ที่ของเรายังไม่มี
              </p>
            </>)
            /* 📐 โหมด ZORT (ภาพ REA ev_a3a033a8): ผัง 3 การ์ดแบบแท็บช่องทาง — กราฟเส้นรายเดือนแยกคลัง (byWarehouseMonthly · CEO 5 ธ.ค.)
                  + การ์ดยอดขาย + การ์ด "รายงาน" ที่ใส่ตารางคลังเดิมทั้งชุด (คำเตือนขอบเขต/ใบไม่รู้คลังยังเห็นครบ) */
            /* 📐 การ์ด "รายงาน" แบบ ZORT /Dashboard/BranchReport (ภาพปล่อย POST 7 ธ.ค. · CEO ใบ 1207-060047):
                  รหัสสินค้า · สินค้า · จำนวน · ยอดขาย(บาท) · ยอดขาย (%) แถบฟ้า · สิบแถวต่อหน้า · เลขหน้า + Download Excel
                  ตารางคลังเดิม (คำเตือนขอบเขต/ใบไม่รู้คลัง) ย้ายไปการ์ด "ยอดขาย" ด้านบนแล้ว · คำเตือนสองยอดคนละชั้นคงไว้ที่แถวเลขหน้า (โซน) */
            return เหมือนZORT && report ? (
              <ChannelSalesZ แกน="warehouse" from={report.range.from} to={report.range.to}
                ตัวเลือก={<select value={whPick} onChange={(e) => setWhPick(e.target.value)} aria-label="เลือกคลัง"
                  className="text-[12px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[200px]">
                  <option value="">ทั้งหมด</option>
                  {whSales?.filter((w) => w.code).map((w) => <option key={w.code} value={w.code}>{w.name}</option>)}
                </select>}
                /* CEO ใบ 1206-152701: ZORT /Dashboard/BranchReport = บัญชี z1 ร้านเดียว (KLD/ANJ อยู่ z2) ⇒ โหมด ZORT ส่ง store=z1 · โหมดปกติรวมทุกร้าน (ต่างโดยตั้งใจ) */
                store={เหมือนZORT ? 'z1' : ''} เส้นครบ={เหมือนZORT ? รหัสคลังทั้งหมด : undefined}
                chans={(whSales ?? []).map((w) => ({ name: w.code ? w.name : 'ยังไม่รู้คลัง', sales: typeof w.salesZortStyle === 'number' ? w.salesZortStyle : w.sales, orders: typeof w.unpaidOrders === 'number' ? w.orders - w.unpaidOrders : w.orders, ไม่รู้แบบZORT: w.salesZortStyle === null || w.unpaidOrders === null, returns: w.returnedOrders !== undefined ? (typeof w.returnedOrders === 'number' ? w.returnedOrders : null) : (typeof w.returns === 'number' ? w.returns : null) })) /* coerce-ok: whSales null = กำลังโหลด ⇒ การ์ดยังไม่มีแถว (ไม่ขึ้น 0 · ตารางว่างระหว่างโหลด) */}
                ชื่อ={ชื่อคลังจากรหัส}
                หัว="ยอดขายตามคลัง/สาขา"
                ชื่อช่องค้น="ค้นสินค้า"
                ตาราง={ตารางสินค้าZ}
                ส่งออก={<ExportButton เมนูZORT ไม่มีลูกศร label="Export สรุปยอดขายตามคลัง/สาขา ไฟล์ Excel" spec={{
                  filename: 'ยอดขายตามคลัง',
                  title: 'ยอดขายตามคลัง/สาขา',
                  scope: `ช่วง ${report.range.from} – ${report.range.to} · ทุกร้าน`,
                  fetchPage: async () => ({ rows: whSales ?? [], total: (whSales ?? []).length, done: true }),
                  header: ['คลัง', 'รหัสคลัง', 'จำนวนใบขาย', 'ยอดขาย(บาท)', 'ใบรับคืน'],
                  toRow: (w) => [w.code ? w.name : 'ยังไม่รู้คลัง', w.code, w.orders, w.sales, w.returns ?? ''],
                }} />} />
            ) : <Card padded={false}>{เนื้อคลัง('')}</Card>
          })()}

          {/* 📐 โหมด ZORT: ผัง 3 การ์ด + กราฟเส้นรายเดือนแยกช่องทาง (ท่อ orderfacets&bymonth=1 · 01e94373) — ตารางเดิมย้ายเข้าการ์ด 'รายงาน' */}
          {เหมือนZORT && tab !== 'all' && tab !== 'branch' && report && (
            <ChannelSalesZ from={report.range.from} to={report.range.to} store={ร้านรายงาน}
              chans={shown.map((c) => ({ ...c, sales: typeof c.salesZortStyle === 'number' ? c.salesZortStyle : c.sales, orders: typeof c.ordersZortStyle === 'number' ? c.ordersZortStyle : c.orders,
                /* ตรวจ 10:02 P2: ท่อส่งคีย์มาแต่เป็น null = อ่านไม่ได้ ⇒ ขีดทั้งแถว · ไม่มีคีย์ (ท่อเก่า) = ใช้ค่าเดิมได้ */
                ไม่รู้แบบZORT: c.salesZortStyle === null || c.ordersZortStyle === null }))} กรอง={tab === 'mkt' ? กรองMarketplace : undefined} /* ยอดแบบ ZORT (หักค้างจ่าย/คืน) เมื่อท่อส่ง · ใบคืนต่อช่องทางจาก zortstyle=1 */
              แทนรายงาน={tab === 'mkt' ? <MkpReconZ /> : undefined}
              /* CEO ใบ 1206-155551: แท็บช่องทางเรียงตามลำดับ 16 ช่องของ ZORT (รวมช่องยอด 0) · แท็บ Marketplace ZORT เรียงตามยอด */
              เส้นครบ={tab === 'chan' ? ลำดับช่องทางZORT : undefined} ลำดับตาย={tab === 'chan'}
              หัว={tab === 'mkt' ? 'ยอดขายตาม Marketplace' : 'ยอดขายตามช่องทางการขาย'}
              ชื่อช่องค้น={tab === 'chan' ? 'ค้นสินค้า' : undefined}
              ตาราง={tab === 'chan' ? ตารางสินค้าZ : (คำค้น) => ตารางช่องทาง(คำค้น ? shown.filter((c) => c.name.toLowerCase().includes(คำค้น)) : shown) /* ZORT SaleschannelReport การ์ดรายงาน = ตารางสินค้า (ภาพปล่อย POST 7 ธ.ค.) */}
              ส่งออก={<ExportButton เมนูZORT ไม่มีลูกศร={tab === 'chan' /* แถว 74 ภาพ s0000/z74: ไม่มี ▾ */} label={tab === 'mkt' ? 'Export สรุปยอดขายตาม Marketplace ไฟล์ Excel' : 'Export สรุปยอดขายตามช่องทางการขาย ไฟล์ Excel'} spec={{
                filename: tab === 'mkt' ? 'ยอดขายตามMarketplace' : 'ยอดขายตามช่องทาง',
                title: tab === 'mkt' ? 'ยอดขายตาม Marketplace' : 'ยอดขายตามช่องทางการขาย',
                scope: `ช่วง ${report.range.from} – ${report.range.to} · ร้าน ${ร้านรายงาน}`,
                fetchPage: async () => ({ rows: shown, total: shown.length, done: true }),
                header: ['ช่องทาง', 'จำนวนใบ', 'ยอดขาย(บาท)', 'ยอดช่วงก่อน(บาท)'],
                toRow: (c) => [c.name, c.orders, c.sales, c.prevSales],
              }} />} />
          )}
          {!เหมือนZORT && tab !== 'all' && tab !== 'branch' && (
            <Card padded={false}>
              <p className="text-[15px] font-semibold text-gray-900 px-4 md:px-5 pt-4">
                {tab === 'mkt' ? 'ยอดขายตาม Marketplace' : 'ยอดขายตามช่องทางการขาย'}
              </p>
              {/* 🔴 **แท็บ Marketplace ของ ZORT เป็นคนละเรื่องกับของเรา** (กดดูเอง 15 ก.ย. 2569)
                     ZORT ทำเป็นการ **กระทบยอดเงินที่มาร์เก็ตเพลสโอนเข้า**: รอบบัญชี · หมายเลขธุรกรรม ·
                     ค่าส่งเก็บจากลูกค้า vs ค่าส่งออกโดย Marketplace vs ค่าจัดส่งตามจริง · ส่วนต่าง ·
                     คอมมิชชั่น · ค่าธรรมเนียมการชำระเงิน
                     ⇒ **ต้องเขียนไว้** ไม่งั้นคนเห็นชื่อแท็บเหมือนกันแล้วคิดว่าทำเหมือนแล้ว */}
              {tab === 'mkt' && (
                <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded mx-4 md:mx-5 mt-2 px-3 py-2 leading-relaxed">
                  ⚠️ แท็บนี้คือ <b>ยอดขายแยกตามช่องทางมาร์เก็ตเพลส</b> —
                  {' '}<b>ยังไม่ใช่การกระทบยอดเงินโอนแบบ ZORT</b>
                  <br />ของ ZORT แท็บนี้เทียบ <b>เงินที่มาร์เก็ตเพลสโอนเข้าจริง</b> กับค่าส่ง/คอมมิชชั่น/ค่าธรรมเนียม
                  {' '}เป็นรอบบัญชี ⇒ ข้อมูลนั้นอยู่ที่ฝั่ง Shopee/Lazada/TikTok <b>ไม่ใช่ใน ZORT</b> (กำลังไล่แหล่งข้อมูลอยู่)
                </p>
              )}
              {ตารางช่องทาง(shown)}
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
