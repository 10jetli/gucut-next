'use client'
// รายการขาย → รับคืนสินค้า — **ลอกผังจาก `zort-ui/77-zort-รับคืนสินค้า-Buy-list-sttype1.jpg`**
//
// ⚠️ **URL ของ ZORT หลอก แต่เมนูไม่หลอก** — ภาพนั้น URL เป็น `/Buy/list?&sttype=1`
//    แต่แถบข้างไฮไลต์ "รับคืนสินค้า" ใต้กลุ่ม **รายการขาย** ⇒ จอนี้คือของกลุ่มขาย
//    (บทเรียน 6 ก.ย. 2569: ห้ามจับคู่จอจาก URL ต้องดูจากเมนูที่ไฮไลต์)
//
// ผัง ZORT: หัวจอ "รับคืนสินค้า" + "จำนวน N รายการ, มูลค่าทั้งหมด X บาท | ตรวจสอบการนับสินค้าเข้า"
//   · ปุ่ม นำเข้าไฟล์ (Excel) · สร้าง · ค้นหา + ค้นหาขั้นสูง
//   · คอลัมน์ # · วันที่ · รายการ (CN-…) · อ้างอิง · ลูกค้า · มูลค่า · สถานะ · ชำระเงิน · ⋮
//   · วันที่แสดงแบบ "เมื่อวานนี้"
//
// 🔴 **ชื่อลูกค้าโชว์เต็ม — เจ้าของร้านตัดสินเอง 6 ก.ย. 2569 ห้ามกลับไปปิดเองโดยไม่ถาม**
//    เดิมท่อปิดเป็นดาวให้ แต่ตรวจแล้วพบว่า **ที่เห็นเป็นดาวในจอรายการขายคือมาร์เก็ตเพลสปิดมาเอง**
//    ไม่ใช่กติกาของเรา ⇒ ที่ท่อปิดในใบคืนของคือ "ลอกหน้าตาที่บังเอิญเห็น มาเป็นกติกา"
//    ⚠️ และสองจอโชว์ลูกค้าคนเดียวกันคนละแบบ = คนใช้นึกว่าระบบพัง (แย่กว่าเลือกทางใดทางหนึ่ง)
//    ⇒ ตัดสินให้ตรงกับ ZORT · จอนี้อยู่หลังรหัสหลังร้าน และกดเข้าใบก็เห็นชื่อเต็มอยู่แล้ว
//    (คนละเรื่องกับ **เลขประจำตัวผู้เสียภาษี** ในจอผู้ติดต่อ ซึ่งยังปิดอยู่ตามเดิม —
//     เลขนั้นไม่ได้ใช้ทำงานประจำวัน แต่ชื่อผู้รับคือสิ่งที่คนแพ็กของต้องอ่านจากจอรายการ)
//
// 🔴 **คนละฐานกับจอ `/returns` เดิม — ห้ามเอาเลขสองจอมาเทียบหรือลบกัน**
//    จอนี้อ่าน **ใบคืนของ (CN-)** สดจาก ZORT · จอ `/returns` **คำนวณของคืนจากออเดอร์**
//    สองอย่างนี้คนละของ เลขไม่มีวันตรงกัน และไม่ได้แปลว่าฝั่งไหนผิด
//
// 🔴 **ห้ามรวมยอดจากแถวที่ดึงมาแล้วเรียกว่า "มูลค่าทั้งหมด"**
//    ท่อส่ง `total` (จำนวนใบทั้งหมดจาก ZORT) มาให้ แต่ **ไม่ได้ส่งยอดรวมทั้งหมด**
//    บวกเองจาก N แถวแรกแล้วเขียนว่า "ทั้งหมด" = เลขที่ต่ำกว่าความจริงเสมอ โดยไม่มีอะไรฟ้อง
//    (คลาสเดียวกับ "หน้าแรกไม่ใช่ตัวแทน" ที่เจอมาแล้วสามครั้ง) ⇒ เขียนกำกับว่าเป็นยอดของกี่ใบ
import { useCallback, useEffect, useRef, useState } from 'react'
import { ชื่อคลังจากคำตอบ } from '@/lib/warehouse-names'
import AdvancedSearch from '@/components/zort/AdvancedSearch'
import PageNav from '@/components/zort/PageNav'
import StoreScopeLine, { StoreScopeInline } from '@/components/zort/StoreScopeLine'
import StorePicker, { storeLabel, type StoreId } from '@/components/zort/StorePicker'
import StoreEcho from '@/components/zort/StoreEcho'
import Link from 'next/link'
import { ลิงก์ใบขาย } from '@/lib/sale-link'
import NoImportButton from '@/components/zort/NoImportButton'
import { HEAD_BTN } from '@/components/zort/headBtn'
import SortHead, { SortNotApplied, type สถานะเรียง } from '@/components/zort/SortHead'
import { fmtMoney, fmtNum } from '@/lib/format'
import { RETURN_ORDER_STATUS, zortWord } from '@/lib/zort-words'
import { toThai, thaiMoment } from '@/lib/recipe-fresh'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { isSkip } from '@/components/ui/ErrorBox'
import { TD_DATE, TH_NO, TD_NO, ROW_LINK,
  PageHead, SearchRow, LinkText, TableWrap, TH, THR, TD, TDR,
  EmptyState, Pill, relDay, thaiDate, EndpointMissing, RowMenu, THC, TDC, คลังใต้ป้าย, PaymentPill,
  RowCheck, BulkBar, TH_CHECK, TD_CHECK, กว้างช่องติ๊ก } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import ExportButton from '@/components/zort/ExportButton'
import { coreJson } from '@/lib/api-shape'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface Row {
  /** id ของ ZORT — ท่อเริ่มส่งมา 9 ก.ย. 2569 (8d22291) · ไม่มี = เปิดใบรายใบไม่ได้
   *  ⚠️ เลขที่ใบ (`number`) ใช้แทนไม่ได้ เส้น ?returnorder= ค้นด้วย id เท่านั้น */
  id?: string | number
  number?: string; reference?: string; customer?: string
  amount?: number; status?: string; warehouse?: string
  date?: string; paid?: string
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

  ok?: boolean; rows?: Row[]; total?: number | null; live?: boolean
  /** ยอดรวมจากกระจก (ท่อ b2890b4) — ใช้เป็น "มูลค่าทั้งหมด" ได้เฉพาะเมื่อ count = total ของ ZORT */
  mirrorTotals?: { count?: number; amount?: number; countExcludingVoided?: number; amountExcludingVoided?: number; syncedAtUtc?: string | null; syncComplete?: boolean | null } | null
  /** 🆕 **เหตุที่อ่านยอดกระจกไม่ได้** (ท่อเติม 28 ก.ย. 2569 · ใบ t_mul8dqjv)
   *  🔴 เดิม `mirrorTotals: null` ยุบสองเรื่องเป็นคำเดียว: **ไม่มีกระจก** กับ **อ่านกระจกไม่ได้รอบนี้**
   *     ⇒ จอเงียบเหมือนกันทั้งสองแบบ แล้วยอดข้างบนเงียบ ๆ กลายเป็น "เฉพาะที่ดึงมา" โดยไม่บอกว่าทำไม
   *  ⚠️ ข้อความเป็นของท่อ จอไม่แต่งเอง */
  mirrorTotalsError?: string | null
  error?: string
  /** ค่าที่ท่อใช้จริง — ใช้เป็นด่านเทียบกับคำค้นที่จอส่ง (ท่อส่งมาให้เพื่อการนี้) */
  applied?: { q?: string | null; source?: 'mirror' | 'zort'; from?: string | null; to?: string | null; days?: number | null; status?: string | null; sort?: string | null; dir?: 'asc' | 'desc' | null }
  /** ท่อรุ่นที่เรียงได้ (CEO 9f5f57fa 30 พ.ย.): ช่องที่เรียงได้ */
  sortsSupported?: string[]
  /** เลขหน้าที่ท่อใช้จริง + จำนวนหน้าทั้งหมด (ท่อส่งมาตลอด แต่จอไม่เคยใช้จนถึง 18 ก.ย. 2569) */
  page?: number; pages?: number
  /** มี q ⇒ อ่านจากกระจก ⇒ ต้องบอกว่าซิงก์เมื่อไหร่ · null = ไม่รู้ **ห้ามแปลว่าสด** */
  syncedAtUtc?: string | null
  /** false = กระจกยังไม่ครบ ⇒ ผลค้นอาจขาดใบ · null = ไม่รู้ */
  syncComplete?: boolean | null
}

const LIMIT = 100
const DASH = <span className="text-gray-300">-</span>

/** ⚠️ ระบายสีจาก **ข้อความที่ตรงเป๊ะเท่านั้น** ห้ามใช้ตัวแปลสถานะของออเดอร์
 *  สถานะของคนละชนิดเอกสาร/คนละแพลตฟอร์ม ใช้คำซ้ำกันได้โดยมีความหมายคนละอย่าง
 *  (บทเรียน TikTok 6 ก.ย. — คำว่า COMPLETED ชนกับของ Shopee)
 *  ไม่รู้จัก = เทา แล้วโชว์ข้อความดิบ **ดีกว่าเดาสีผิด** */
function tone(s?: string): 'green' | 'orange' | 'red' | 'gray' {
  const t = (s ?? '').trim()
  if (t === 'สำเร็จ' || t === 'ชำระครบ') return 'green'
  if (t === 'ยกเลิก') return 'red'
  if (t === 'รอดำเนินการ' || t === 'ค้างชำระ') return 'orange'
  return 'gray'
}

/** เหตุที่ช่องในแผงค้นหาขั้นสูงของจอรับคืนปิดไว้ — ที่เดียว ใช้ทั้งช่องที่ปิดและรายการ ไม่มีให้กรอง
 *  อ้างอิง: GET list=returnorders 20 ต.ค. 2569 · supportedFilters = q store from to days status limit page
 *  · แถวมีช่อง id number reference customer amount status warehouse date paid */
const เหตุปิดใบคืน = {
  คำค้นเดียว: 'ท่อมีคำค้นช่องเดียว (q ค้นเลขที่ใบคืน · ใบขายอ้างอิง · ชื่อลูกค้า รวมกัน) — พิมพ์ในช่องค้นหาด้านบนได้เลย ยังแยกเป็นรายช่องไม่ได้',
  มูลค่า: 'ท่อยังไม่รับช่วงมูลค่าเป็นตัวกรอง (ไม่อยู่ใน supportedFilters) · กรองในเบราว์เซอร์จะได้แค่หน้าที่เห็น จึงไม่ทำ',
  คลัง: 'แถวมีชื่อคลังมาด้วย แต่ท่อยังไม่รับคลังเป็นตัวกรอง (ไม่อยู่ใน supportedFilters) · กรองในเบราว์เซอร์จะได้แค่หน้าที่เห็น จึงไม่ทำ',
  ชำระ: 'ท่อยังไม่รับสถานะการชำระเงินเป็นตัวกรอง — ยิงยืนยัน 18 ก.ย. 2569: ส่ง paystatus= ไป total ไม่ขยับ · ยังไม่อยู่ใน supportedFilters 20 ต.ค. 2569',
  ไม่มีช่อง: 'ท่อยังไม่ส่งช่องนี้ของใบรับคืนมาเลย (แถวมีแค่ เลขที่ อ้างอิง ลูกค้า มูลค่า สถานะ คลัง วันที่ ชำระแล้ว)',
  วันอื่น: 'ท่อกรองได้แค่วันที่ของใบ (from/to) — วันชนิดอื่นยังไม่มี',
}

const zw = (n: number) => (เหมือนZORT ? { width: n } : undefined)

export default function ReturnOrdersPage() {
  const [d, setD] = useState<Resp | null>(null)
  const [q, setQ] = useState('')
  /* 🏬 ชื่อคลังแทนรหัสดิบ (`NEW` ⇒ `โกดัง`) — ตัวแปลงเดียวกับจอขาย/จอซื้อ (15 ต.ค. 2569: 50/50 แถวเป็น NEW) */
  const [ชื่อคลัง, setชื่อคลัง] = useState<{ names: Record<string, string>; อ่านไม่ได้: boolean } | null>(null)
  useEffect(() => {
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).catch(() => null)
      .then((j) => setชื่อคลัง(ชื่อคลังจากคำตอบ(j)))
  }, [])
  /* 🏬 **ร้านที่กำลังดู** (ท่อ gucut-web e546240 · 15 ก.ย. 2569)
     ยิงจริง 15 ก.ย.: ไม่ระบุ ⇒ z1 689 ใบ · z2 239 ใบ · `store=all` ⇒ **400**
     ⇒ เส้นนี้ตอบทีละร้าน ⇒ **ไม่มีตัวเลือก "ทุกร้าน"** */
  const [store, setStore] = useState<StoreId>('')
  /* 🔴 **ท่อรับ from/to/days และ page มาตลอด แต่จอไม่เคยส่งเลย** (เจอ 18 ก.ย. 2569
     ตอนกวาดว่า "ท่อโฆษณาตัวกรองอะไรไว้บ้างที่จอไม่เคยใช้" — supportedFilters บอกเอง)
     ผลที่ตามมาก่อนหน้านี้: ใบคืนมี 693 ใบ จอเห็นแค่ 100 ใบแรก **และไม่มีทางไปดูที่เหลือ**
     ⚠️ กรองวันที่ทำให้ท่อสลับไปอ่าน **กระจก** แทน ZORT สด (applied.source เปลี่ยนเป็น mirror)
        ⇒ กล่องแจ้ง "ผลค้นมาจากกระจก" ข้างล่างจะขึ้นเอง เพราะมันผูกกับ applied.source อยู่แล้ว
        วัดแล้ว 18 ก.ย. 2569: กระจกให้ 2567=110 · 2568=401 · 2569=182 รวม 693 **ตรงกับ ZORT สดทุกปี** */
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  /* เทียบ applied แล้ว: q from to — ด้วยตารางข้างล่าง (ตัวจับข้อความของด่านมองท่านี้ไม่เห็น) */
  /* 🔍 สถานะใบ (ZORT เรียกกลุ่มนี้ว่า การโอนสินค้า) — ท่อกรองที่เซิร์ฟเวอร์ได้จริงแล้ว
     (สัญญาของเส้น: กรองจริง(วัดแล้ว) มี status วัดเมื่อ 17 ต.ค. 2569 · ยิงเองซ้ำ 20 ต.ค. 2569: Success 571 + Voided 152 = 723 ทั้งชุด)
     🔴 ข้อความเดิมในแผงที่บอกว่า "ท่อยังไม่รับ status (ยิง 18 ก.ย.)" เป็นของจริงตอนนั้น แต่หมดอายุแล้ว
     อ่านผ่าน ref ⇒ ทุกที่ที่เรียก load (เปลี่ยนหน้า · เปลี่ยนร้าน · ค้น) ส่งสถานะเดิมต่อไปเอง ไม่ต้องไล่แก้ทุกจุด */
  const [สถานะ, setสถานะ] = useState('')
  const สถานะRef = useRef('')
  /** จำนวนต่อหน้า — โหมด ZORT หน้าละ 20 แบบจอ ZORT /Buy/list?sttype=1 (ภาพ 6 ธ.ค.) · โหมดอื่น 100 เหมือนเดิม */
  const ต่อหน้าRef = useRef(เหมือนZORT ? 20 : LIMIT)
  const [ต่อหน้า, setต่อหน้า] = useState(ต่อหน้าRef.current)
  /** ตัวกรองที่ท่อใช้กับจอรอบนี้ — ไฟล์ส่งออกต้องใช้ชุดเดียวกัน (ชื่อแยกจาก d เพราะใน fetchPage มี d ของตัวเองบังอยู่) */
  const ใช้กับจอ = d?.applied
  const ตัวกรองที่ท่อไม่ได้ใช้ = d?.applied
    ? ([
        [สถานะRef.current, d.applied.status ?? '', 'สถานะ'],
        [q.trim(), d.applied.q ?? '', 'คำค้น'],
        [from, d.applied.from ?? '', 'วันที่เริ่ม'],
        [to, d.applied.to ?? '', 'วันที่สิ้นสุด'],
      ] as const).filter(([ส่ง, ใช้]) => ส่ง !== '' && ส่ง !== ใช้).map(([, , ชื่อ]) => ชื่อ)
    : []
  const [advOpen, setAdvOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /** ⚠️ เส้นยังไม่ขึ้นเว็บ ≠ ดึงไม่สำเร็จ ≠ ไม่มีใบสักใบ — สามอย่างนี้ต้องเขียนคนละคำ
   *     เส้นที่ยังไม่มีจะ **ตอบ 200 พร้อมเนื้อหาอื่น** ⇒ ตรวจรูปร่าง ไม่ใช่ดูแค่รหัส 200 */
  const [notDeployed, setNotDeployed] = useState(false)
  /** ท่อรุ่นใหม่พอจะตัดสินได้ไหม (มีหัว x-core-build) — แยก 'ยังไม่ deploy' ออกจาก 'เส้นหาย' */
  const [known, setKnown] = useState(false)

  /* 🔍 **ค้นที่เซิร์ฟเวอร์แล้ว** (ท่อเปิดให้ 15 ก.ย. 2569 · gucut-web 8d4b031)
     เดิมจอกรองคำค้นในเบราว์เซอร์จาก 100 แถวแรก ⇒ **ค้นใบที่ 101 ขึ้นไปไม่เจอเลย**
     ทั้งที่ร้านมี 689 ใบ · และไฟล์ส่งออกก็กรองไม่ได้ตามไปด้วย
     ⚠️ มี q ⇒ ท่ออ่านจาก **กระจก** (source: mirror · live:false) ไม่ใช่ ZORT สด
        ⇒ ต้องเขียนบนจอว่าผลมาจากกระจกและซิงก์เมื่อไหร่ ไม่ใช่ปล่อยให้เข้าใจว่าสดเสมอ */
  /* ↕️ เรียงตามหัวคอลัมน์แบบ ZORT — ท่อรับ sort/dir แล้ว (CEO 9f5f57fa 30 พ.ย.: date number customer amount status paid) · ส่ง sort ⇒ ท่ออ่านกระจก
     🔴 ทาสีหัวว่า "เรียงอยู่" เฉพาะเมื่อ applied.sort/dir สะท้อนตรงกับที่ขอ (CEO สั่ง) · ไม่ตรง = SortNotApplied */
  const [เรียง, setเรียง] = useState<สถานะเรียง>(null)
  const เรียงRef = useRef<สถานะเรียง>(null)
  const load = useCallback(async (term = q, storeId = store, f = from, t = to, pg = 1) => {
    setLoading(true); setError(''); setNotDeployed(false)
    setPage(pg)
    try {
      const qs = new URLSearchParams({ list: 'returnorders', limit: String(ต่อหน้าRef.current) })
      if (storeId) qs.set('store', storeId)
      if (term.trim()) qs.set('q', term.trim())
      /* ส่งเฉพาะช่องที่มีค่า — ส่งค่าว่างไปคือบังคับให้ท่อสลับไปอ่านกระจกโดยไม่มีใครขอ */
      if (f) qs.set('from', f)
      if (t) qs.set('to', t)
      if (สถานะRef.current) qs.set('status', สถานะRef.current)
      if (pg > 1) qs.set('page', String(pg))
      if (เรียงRef.current) { qs.set('sort', เรียงRef.current.sort); qs.set('dir', เรียงRef.current.dir) }
      const got = await coreJson<Resp>(`/api/web/core?${qs}`, ['rows', 'live'])
      setKnown(got.known)
      /* 🔴 อ่าน error จาก **คำตอบดิบ** ไม่ใช่จากตัวที่กรองรูปแล้ว
         คำตอบที่ล้มเหลวไม่มีคีย์ประจำตัวของเส้นนี้ (มีแต่ error) ⇒ ถ้าดูแต่ตัวกรอง
         จอจะขึ้นว่า "ยังไม่ขึ้นเว็บ" ทั้งที่ความจริงคือ "ขึ้นแล้วแต่ล้มเหลว"
         ⚠️ ฝั่งท่อเปลี่ยนสัญญา 6 ก.ย. 2569: เส้นที่ล้มเหลวคืน ok:false + error
            (เดิมคืน ok:true เสมอแม้ล้มเหลว) ⇒ ข้อความจริงมาถึงจอได้แล้ว ห้ามกลืนทิ้ง */
      const rawErr = (got.raw as { error?: string } | null)?.error
      if (rawErr) throw new Error(rawErr)
      const r = got.data
      /* 🔴 พิสูจน์ต้นทางก่อนตีความ — ใช้หัว x-core-build เป็นหลัก (ดู lib/api-shape.ts)
         แยก "ท่อยังไม่ deploy" ออกจาก "ท่อใหม่แล้วแต่เส้นหาย" ให้ขาด */
      if (!got.ok || !r) { setNotDeployed(true); setD(null); return }
      setD(r)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e)); setD(null)
    } finally { setLoading(false) }
  }, [q, store, from, to])
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const rows = Array.isArray(d?.rows) ? d!.rows! : []
  const [picked, setPicked] = useState<string[]>([])
  const [copyMsg, setCopyMsg] = useState('')
  const copyNumbers = async (list: string[]) => {
    try { await navigator.clipboard.writeText(list.join(',')); setCopyMsg(`คัดลอกแล้ว ${list.length.toLocaleString('th-TH')} เลขที่ใบ`) }
    catch { setCopyMsg('คัดลอกไม่สำเร็จ — เบราว์เซอร์ไม่อนุญาตให้เขียนคลิปบอร์ด') }
    setTimeout(() => setCopyMsg(''), 6000)
  }
  /* 🔴 **ไม่กรองซ้ำในเบราว์เซอร์แล้ว** — เซิร์ฟเวอร์กรองมาให้ทั้งชุดแล้ว
     กรองซ้ำที่นี่จะตัดแถวที่เซิร์ฟเวอร์จับคู่ได้แต่ตัวเราจับไม่ได้ (เช่นค้นจากช่องที่จอไม่ได้แสดง)
     ⇒ ตัวเลขบนจอกับตัวเลขที่เซิร์ฟเวอร์นับจะไม่ตรงกันโดยไม่มีใครรู้ว่าทำไม */
  const shown = rows
  const sumShown = rows.reduce((s, r) => s + (Number(r.amount) || 0), 0)
  const total = typeof d?.total === 'number' ? d.total : null
  /** ดึงมาไม่ครบทั้งหมดหรือเปล่า — ใช้ตัดสินว่าจะเขียนยอดรวมแบบไหน */
  const partial = total !== null && rows.length < total
  /* 🔴 **ถ้อยคำที่กลายเป็นเท็จทันทีที่จอมีเลขหน้า** (เจอตอนเพิ่มเลขหน้าเอง 18 ก.ย. 2569)
     เดิมเขียนว่า "ใบล่าสุด" ได้เพราะจอดึงได้แค่ 100 ใบแรกเสมอ
     พอกดไปหน้า 2 แถวที่เห็นไม่ใช่ใบล่าสุดอีกต่อไป แต่ข้อความยังพูดเหมือนเดิม
     ⇒ เพิ่มความสามารถแล้วต้องไล่ดูว่าประโยคไหน**เคยจริงเพราะข้อจำกัดเดิม** */
  const ใบชุดนี้ = page > 1 ? `ใบในหน้า ${page}` : 'ใบล่าสุด'
  /* 💰 ยอดทั้งหมดจากกระจก — **ใช้ได้เมื่อจำนวนใบของกระจกเท่ากับของ ZORT สดพอดีเท่านั้น** (B3 ในใบสำรวจ t_mu5bhh84)
     คนละแหล่งกัน ⇒ ถ้าจำนวนไม่เท่า ห้ามเอามาวางเป็น "ทั้งหมด" (กฎข้อ 4 ของ CLAUDE.md) · วัดจริง 17 ก.ย.: z1 692=692 · z2 239=239
     ⚠️ ยังไม่รู้ว่า "มูลค่าทั้งหมด" ของ ZORT รวมใบยกเลิกไหม (จอ ZORT ตอบ 500 ตอนวัด) ⇒ บอกทั้งสองแบบ */
  const mt = d?.mirrorTotals
  const ใช้ยอดกระจก = !q.trim() && total !== null && typeof mt?.count === 'number' && mt.count === total && typeof mt.amount === 'number'

  /* ปุ่ม Export — แยกเป็นตัวแปรเพื่อวางได้สองที่ (ตามเดิม / ใต้แถบเลขหน้าในโหมดเหมือน ZORT) */
  const ปุ่มส่งออก = (
          <div className="mt-3 flex items-center gap-2">
      {/* 📤 ส่งออกใบคืนจากลูกค้า ครบทุกหน้า
          🔴 **เส้นนี้แบ่งหน้าด้วย `page=` ไม่ใช่ `offset=`** — กับดักเดิมที่ CLAUDE.md
             จดไว้เรื่อง GetOrders และผมเองก็เคยเกือบสรุปผิดว่าดึงได้แค่ 200 ใบจาก 689
             ⇒ แปลง offset ที่ตัวช่วยส่งมา เป็นเลขหน้าตรงนี้ */}
      <ExportButton
        label="📗 Export to Excel"
        disabled={loading}
        spec={{
          filename: 'ใบคืนจากลูกค้า',
          scope: `${storeLabel(store)}${q.trim() ? ` · ค้นหา "${q.trim()}"` : ''}`,
          title: 'ใบคืนสินค้าจากลูกค้า',
          note: 'ใบคืนที่ลูกค้าคืนเรา (CN-) — คนละชุดกับใบคืนที่เราส่งคืนผู้ขาย'
            + ' · เลขที่ใบคืนซ้ำกันได้จริง (ยิงตรวจ 15 ก.ย. 2569: 689 ใบ เลขที่ไม่ซ้ำ 537) — ใช้คอลัมน์ id แยกใบ ห้ามลบแถวที่ดูซ้ำ',
          /* ✅ **ถอดคำเตือน "ไฟล์นี้ไม่ได้กรองด้วยคำค้นนี้" ออกแล้ว** (15 ก.ย. 2569)
             ท่อรับ `q` จริงแล้ว (gucut-web 8d4b031) และผม **ยิงดู `applied.q` จากคำตอบจริง
             ก่อนถอด** ไม่ได้ถอดตามคำบอกเล่าว่า deploy แล้ว (ฝั่งท่อกำชับข้อนี้เอง)
             📏 ยิงจริง: เลขที่ใบเป๊ะ ⇒ applied.q ตรง · source mirror · total 1
             ⚠️ มี q ⇒ ผลมาจากกระจก ไม่ใช่ ZORT สด ⇒ เขียนไว้ในหัวไฟล์ด้วย */
          /* 🔴 **ไฟล์ต้องเป็นของร้านเดียวกับที่จอโชว์** — ลืมส่ง `store` แล้วไฟล์จะกลายเป็นของ z1
             ทั้งที่จอโชว์ z2 อยู่ · ผิดแบบไม่มีอะไรฟ้อง เพราะไฟล์หน้าตาปกติ */
          filters: [
            ['ร้าน', storeLabel(store)],
            q.trim()
              ? ['คำค้นหา', `${q.trim()} — ค้นที่เซิร์ฟเวอร์ ครอบทุกใบ (ผลมาจากกระจกของเรา ไม่ใช่ ZORT สด)`]
              : ['คำค้นหา', '(ไม่ได้ค้น)'],
            /* 🔴 ไฟล์ต้องกรองชุดเดียวกับจอ — เดิมส่งแค่ร้าน+คำค้น ⇒ จอกรองช่วงวันอยู่แต่ไฟล์ได้ทุกวัน (เจอ 20 ต.ค. 2569 ตอนเพิ่มตัวกรองสถานะ)
               ใช้ค่าที่ท่อบอกว่าใช้จริงกับจอรอบนี้ (applied) ไม่ใช่ค่าที่พิมพ์ค้างในแผง */
            ['ช่วงวันที่', d?.applied?.from || d?.applied?.to ? `${d?.applied?.from ?? '…'} ถึง ${d?.applied?.to ?? '…'}` : '(ไม่ได้กรองวันที่)'],
            ['การโอนสินค้า', d?.applied?.status ? zortWord(RETURN_ORDER_STATUS, d.applied.status).text : '(ทั้งหมด)'],
          ],
          fetchPage: async (offsetAt, limit) => {
            const page = Math.floor(offsetAt / limit) + 1
            const qs = new URLSearchParams({ list: 'returnorders', limit: String(limit), page: String(page) })
            if (store) qs.set('store', store)
            if (q.trim()) qs.set('q', q.trim())
            if (ใช้กับจอ?.from) qs.set('from', ใช้กับจอ.from)
            if (ใช้กับจอ?.to) qs.set('to', ใช้กับจอ.to)
            if (ใช้กับจอ?.status) qs.set('status', ใช้กับจอ.status)
            const r = await fetch(`/api/web/core?${qs}`)
            const d = await r.json()
            if (!r.ok || d?.error) throw new Error(d?.error ?? `HTTP ${r.status}`)
            return { rows: (Array.isArray(d.rows) ? d.rows : []) as Row[], total: typeof d.total === 'number' ? d.total : null }
          },
          /* 🔴 **ต้องมีคอลัมน์ id** — ยิงจริง 15 ก.ย. 2569: 689 ใบมี **เลขที่ซ้ำกัน 152 แถว**
             แต่ `id` ไม่ซ้ำเลยสักใบ (กวาดทั้ง 4 หน้า คีย์ข้ามหน้าซ้ำ 0)
             ⇒ ถ้าไฟล์ไม่มี id จะมีแถวหน้าตาเหมือนกันเป๊ะ 133 แถว แล้วคนเปิดไฟล์
                จะนึกว่าส่งออกซ้ำ แล้วลบทิ้งเอง ⇒ ยอดหายโดยที่ข้อมูลไม่เคยผิด
             (บทเรียนเดียวกับบัตรสต็อกที่มีแถวซ้ำจริง 106 แถว — ของซ้ำที่เป็นของจริง
              ต้องมีอะไรให้แยกแยะ ไม่งั้นคนจะแก้ "ปัญหา" ที่ไม่มีอยู่) */
          header: ['id', 'เลขที่ใบคืน', 'วันที่', 'ลูกค้า', 'ใบขายอ้างอิง', 'คลัง', 'ยอด (บาท)', 'สถานะ', 'การชำระเงิน'],
          toRow: (r: Row) => [
            r.id === undefined || r.id === null ? null : String(r.id),
            r.number ?? null, r.date ?? null, r.customer ?? null, r.reference || null,
            r.warehouse || null, typeof r.amount === 'number' ? r.amount : null,
            r.status ?? null, r.paid ?? null,
          ],
        }}
      />
    </div>
  )

  /** กล่องขอบเขต "แสดง N จาก M ใบ · ยอดยังไม่พิสูจน์" — ตัวเดียว วางได้สองที่ตามโหมด (ไม่เขียนซ้ำ) */
  const กล่องขอบเขต = partial ? (
    <ZortLookFold tone="amber" สรุป={เหมือนZORT
      /* โหมดเหมือน ZORT: อยู่บรรทัดเดียวกับช่องค้นหา ⇒ สรุปสั้น แต่ยังบอกครบสองเรื่อง (ขอบเขต + ยอดยังไม่พิสูจน์) · ฉบับเต็มอยู่ในกล่องพับ */
      ? <>⚠️ แสดง {fmtNum(rows.length)} จาก {fmtNum(total!)} ใบ · ยอดเงินยังไม่พิสูจน์</>
      : <>⚠️ แสดง {fmtNum(rows.length)} {ใบชุดนี้} จากทั้งหมด {fmtNum(total!)} ใบ · ยอดเงินมาจากช่อง amount ที่ยังไม่พิสูจน์ว่าเป็นยอดคืน</>}
      เปิดไว้={!ใช้ยอดกระจก && !!d?.mirrorTotalsError}>
    <div className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2 mb-3 leading-relaxed">
      {/* 🔴 **สองบรรทัดในจอเดียวเคยพูดสวนกัน** (เจอด้วยการเปิดจอจริง 18 ก.ย. 2569 ค่ำ)
          หัวจอโชว์ "มูลค่าทั้งหมด 723,346.14 (ไม่นับใบยกเลิก 152 ใบ)" ซึ่งเป็น**ยอดของทั้ง 693 ใบ**
          จากกระจก · แต่บรรทัดนี้เขียนว่า "ยอดเงินข้างบนเป็นของเฉพาะที่ดึงมา"
          ⇒ ทั้งสองบรรทัดเคยถูก ตอนที่จอยังไม่มียอดกระจก · พอเพิ่มยอดกระจก บรรทัดนี้กลายเป็นเท็จ
             **ในจอเดียวกัน** โดยไม่มีอะไรฟ้อง (คลาส new-capability-falsifies-old-copy)
          ⚠️ อันตรายกว่าเขียนผิดเฉย ๆ เพราะคนอ่านเจอสองคำตอบแล้ว**ไม่รู้ว่าจะเชื่ออันไหน**
          ⇒ ผูกประโยคกับเงื่อนไขเดียวกับที่หัวจอใช้ตัดสิน (`ใช้ยอดกระจก`) ⇒ สวนกันอีกไม่ได้ */}
      แสดง <b>{fmtNum(rows.length)}</b> {ใบชุดนี้} จากทั้งหมด <b>{fmtNum(total!)}</b> ใบ —
      {ใช้ยอดกระจก
        ? <> ส่วนยอดเงินข้างบนเป็น<b>ยอดของทั้ง {fmtNum(total!)} ใบ</b> (มาจากกระจก ไม่ใช่จากแถวที่เห็น)</>
        : <> ยอดเงินข้างบนเป็นของ<b>เฉพาะที่ดึงมา</b> ไม่ใช่ยอดสะสมทั้งหมด</>}
      {/* 🔑 ท่อบอกเหตุมาว่าทำไมยอดกระจกใช้ไม่ได้รอบนี้ ⇒ เขียนออกจอ **ด้วยคำของท่อ**
          ไม่งั้น "ยอดเฉพาะที่ดึงมา" จะอ่านเหมือนเป็นเรื่องปกติ ทั้งที่รอบนี้มีของพัง */}
      {!ใช้ยอดกระจก && d?.mirrorTotalsError && (
        <span className="block text-amber-900">
          ⚠️ อ่านยอดจากกระจกไม่ได้รอบนี้ — ท่อบอกเหตุว่า: <b>{d.mirrorTotalsError}</b>
          {' '}(ไม่ใช่ว่าไม่มีกระจก · รอบหน้าที่อ่านได้ ยอดทั้งหมดจะกลับมาเอง)
        </span>
      )}
      <br />
      ⚠️ และยอดนั้นบวกจากช่อง <b>amount</b> ของ ZORT ซึ่ง<b>ยังไม่ได้พิสูจน์ว่าคือยอดคืนของใบ</b>
      {' '}— กดเข้าใบแล้วดูช่องเงินทั้งหมดก่อนเอาไปคิดเงินจริง
    </div>
    </ZortLookFold>
  ) : null

  /** ท่อสะท้อนการเรียงตรงกับที่ขอ ⇒ ทาสีหัวว่าเรียงอยู่ได้ · ไม่ตรง ⇒ ประกาศว่าไม่ได้เรียง (ห้ามขึ้นเหมือนเรียงแล้ว) */
  const เรียงติด = !!เรียง && d?.applied?.sort === เรียง.sort && d?.applied?.dir === เรียง.dir
  const เรียงไม่ติด = !!เรียง && !!d && !loading && !เรียงติด
  const เปลี่ยนเรียง = (n: { sort: string; dir: 'asc' | 'desc' }) => { เรียงRef.current = n; setเรียง(n); load(q, store, from, to, 1) }
  const หัวเรียง = (label: string, field: string, firstDir: 'asc' | 'desc' = 'asc') =>
    <SortHead label={label} field={field} firstDir={firstDir} current={เรียงติด ? เรียง : null} supported onSort={เปลี่ยนเรียง} fallbackTitle="เรียงตามหัวคอลัมน์นี้ได้" />
  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "lg:!pr-[39px]" : ""}`}>{/* 29 ธ.ค. ภาพ ZORT: การ์ด/ปุ่มจบขวา x1395 (ของเรา 1410) ⇒ เว้นขวา 39 แบบ /Buy/Add */}
      <PageHead
        title="รับคืนสินค้า"
        summary={
          /* 🔴 **ล้มเหลวแล้วห้ามโชว์ "จำนวน 0 รายการ"** (เจอตอนเปิดจอจริงด้วยเบราว์เซอร์ 6 ก.ย. 2569)
             กล่องแดงบอกว่าดึงไม่ได้ แต่หัวจอยังเขียน "จำนวน 0 รายการ" อยู่ข้าง ๆ
             ⇒ คนกวาดตาผ่านหัวจอจะอ่านว่า **"ไม่มีใบคืนของ"** ซึ่งกลับหัวความจริง
             ⚠️ กล่อง error ที่ถูกต้อง ไม่ได้ช่วยอะไร ถ้าหัวจอยังพูดตัวเลขที่แต่งขึ้นเอง */
          error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง')
            /* 🔴 **notDeployed ก็ต้องห้ามโชว์จำนวนเหมือนกัน** (เจอด้วยโหมด partialgood 9 ก.ย. 2569)
               ด่านเดิมกันแค่ `error` ⇒ กรณี "เส้นยังไม่ขึ้นเว็บ" ตกช่องว่างระหว่าง error กับ ok
               แล้วหัวจอเขียน "จำนวน 0 รายการ" ข้าง ๆ กล่องเตือนที่บอกว่ายังอ่านไม่ได้
               ⇒ กล่องเตือนที่ถูกต้องไม่ช่วยอะไร ถ้าหัวจอยังพูดตัวเลขที่แต่งขึ้นเอง (บทเรียนเดิมของจอนี้เอง) */
            : notDeployed ? 'ยังอ่านใบคืนของไม่ได้ — ดูเหตุผลข้างล่าง'
            : loading ? 'กำลังโหลด…'
            : (
              <>
                {/* โหมดเหมือน ZORT: เลขในบรรทัดสรุปไม่หนา (ภาพ ZORT /Buy/list?&sttype=1 21 ต.ค. 2569) */}
                จำนวน <b className={เหมือนZORT ? 'font-normal' : undefined}>{total !== null ? fmtNum(total) : fmtNum(rows.length)}</b> รายการ
                {/* 🔴 ยอดรวมต้องประกาศขอบเขตตัวเองเสมอ ห้ามเขียนคำว่า "ทั้งหมด" ถ้าดึงมาไม่ครบ */}
                {ใช้ยอดกระจก ? (
                  <>
                    {', '}มูลค่าทั้งหมด <b className={เหมือนZORT ? 'font-normal' : undefined}>{fmtMoney(mt!.amount!)}</b>{เหมือนZORT && " บาท"}{/* ภาพ ZORT 29 ธ.ค.: "มูลค่าทั้งหมด X บาท |" */}
                    {!เหมือนZORT && typeof mt!.amountExcludingVoided === 'number' && mt!.countExcludingVoided !== mt!.count && (
                      <span className="text-gray-500"> (ไม่นับใบยกเลิก {fmtNum(mt!.count! - (mt!.countExcludingVoided ?? 0))} ใบ = {fmtMoney(mt!.amountExcludingVoided)})</span>
                    )}
                  </>
                ) : rows.length > 0 && (
                  <>
                    {', '}
                    มูลค่า{partial ? `เฉพาะ ${fmtNum(rows.length)} ${ใบชุดนี้}` : 'ทั้งหมด'}{' '}
                    <b>{fmtMoney(sumShown)}</b>
                    {partial && typeof mt?.count === 'number' && mt.count !== total && (
                      /* 📐 โหมดเหมือน ZORT: เหตุยาวย้ายเข้า ⓘ (ป้าย "มูลค่าเฉพาะ N ใบล่าสุด" ข้างหน้ายังอยู่บนจอ) — ไม่งั้นบรรทัดยาวจนกล่องเตือนตกบรรทัด ดันตารางลง */
                      เหมือนZORT
                        ? <span className="text-gray-400 cursor-help text-[14px]" title={`ยอดทั้งหมดจากกระจกใช้ไม่ได้ตอนนี้: กระจกมี ${fmtNum(mt.count)} ใบ แต่ ZORT มี ${fmtNum(total!)} ใบ`}> ⓘ</span>
                        : <span className="text-gray-500"> (ยอดทั้งหมดจากกระจกใช้ไม่ได้ตอนนี้: กระจกมี {fmtNum(mt.count)} ใบ แต่ ZORT มี {fmtNum(total!)} ใบ)</span>
                    )}
                  </>
                )}
                {/* 📐 โหมดเหมือน ZORT (18 ต.ค. 2569): หัวจอ ZORT มีแค่ "จำนวน N รายการ, มูลค่าทั้งหมด X"
                    ⇒ วงเล็บไม่นับใบยกเลิก + ที่มาของข้อมูล ย้ายเข้า ⓘ (คำเต็มใน title) · ขอบเขต "เฉพาะ N ใบ" ยังขึ้นบนจอเสมอ */}
                {เหมือนZORT && (
                  <span className="zort-note-inline text-gray-400 cursor-help ml-1" title={[
                    ใช้ยอดกระจก && typeof mt!.amountExcludingVoided === 'number' && mt!.countExcludingVoided !== mt!.count
                      ? `ไม่นับใบยกเลิก ${fmtNum(mt!.count! - (mt!.countExcludingVoided ?? 0))} ใบ = ${fmtMoney(mt!.amountExcludingVoided)}` : '',
                    d?.applied?.source === 'mirror' ? 'ใบคืนของ (CN-) ตอนค้นหาอ่านจากกระจกของเรา (ไม่ได้ค้น = อ่านสดจาก ZORT)' : 'ใบคืนของ (CN-) อ่านสดจาก ZORT',
                    'คนละฐานกับหน้า “สินค้าที่ถูกคืนบ่อย”',
                  ].filter(Boolean).join('\n')}>ⓘ</span>
                )}
                {/* 📐 โหมดเหมือน ZORT: กล่องขอบเขตต่อท้ายยอดเงินที่มันเตือน (ป้ายขอบเขตต้องอยู่ติดตัวเลข) · inline-block ⇒ ตอนพับไม่เพิ่มความสูง ตารางเริ่มตำแหน่งเดียวกับ ZORT */}
                {เหมือนZORT && <>{' | '}<Link href="/core/receive" className="text-[#337ab7] hover:underline" title="ตรวจนับ/รับของเข้า: ใส่เลขที่ใบที่จอรับสินค้า">ตรวจสอบการนับสินค้าเข้า</Link></>}
                {เหมือนZORT && กล่องขอบเขต && <span className="zort-note-inline align-middle ml-3 font-['Boon',sans-serif]">{กล่องขอบเขต}</span>}
                {!เหมือนZORT && <>
                {' | '}
                <span className="text-gray-400">
                  {/* 🔴 **"อ่านสดจาก ZORT" เป็นจริงเฉพาะตอนไม่ได้ค้น** (15 ก.ย. 2569)
                      พอค้น ท่ออ่านจากกระจกแทน (source: mirror · live:false)
                      ⇒ ปล่อยประโยคนี้ไว้ = จอยืนยันว่าสดทั้งที่ไม่ใช่ ⇒ ใบที่เพิ่งออกเมื่อครู่
                         จะหายไปจากผลค้นโดยไม่มีคำอธิบาย */}
                  ใบคืนของ (CN-) {d?.applied?.source === 'mirror'
                    ? <>ตอนค้นหาอ่านจาก<b>กระจกของเรา</b> (ไม่ได้ค้น = อ่านสดจาก ZORT)</>
                    : 'อ่านสดจาก ZORT'} — <b>คนละฐานกับหน้า &ldquo;สินค้าที่ถูกคืนบ่อย&rdquo;</b>
                </span>
                </>}
              </>
            )
        }
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" เอาออก 16 ต.ค. 2569 — ZORT รับคืนสินค้า /Buy/list?sttype=1 (หัวจอ "รายการรับคืนสินค้าเข้า") ไม่มี (อ่านปุ่ม+ฟังก์ชันทั้งหน้า · แก้ที่อ้างผิดจอ 16 ต.ค. 2569) */}
            <NoImportButton ของ="ใบรับคืน" />
            {เหมือนZORT && (
              <button type="button" disabled aria-disabled="true" className={`${HEAD_BTN} cursor-not-allowed`} style={{ background: '#4165ed' }}  /* สีเต็มแบบ ZORT + aria-disabled (แนวเดียวกับปุ่มบันทึกหน้า 41 ที่ CEO รับ 20:26) — เหตุอยู่ใน title */
                title="ยังสร้างใบรับคืนจากที่นี่ไม่ได้ — ระบบเรายังเขียนใบรับคืนเข้า ZORT ไม่ได้ · สร้างที่ ZORT">สร้าง</button>
            )}
          </>
        }
      />

      {error && <ErrorBox title="ดึงใบคืนของไม่ได้">{error}</ErrorBox>}
      {loading && !d && <LoadingState />}

      {!loading && notDeployed && (
        <EndpointMissing known={known} what="อ่านใบคืนของ"
          effect="ไม่ได้แปลว่าไม่มีใบคืนของ — แปลว่ายังอ่านไม่ได้เท่านั้น" />
      )}

      {!loading && !error && d && (
        <>
          {/* 📐 โหมดเหมือน ZORT: กล่องขอบเขตย้ายไปต่อท้ายบรรทัดยอดเงินบนหัวจอ — บรรทัดสรุปยังเห็นบนจอเหมือนเดิม
               แต่ไม่ดันตารางลง 30px (ภาพ /Buy/list?sttype=1 19 ต.ค. 2569: ZORT ตารางเริ่มใต้ช่องค้นหาทันที) */}
          {!เหมือนZORT && กล่องขอบเขต}

          <SearchRow
            value={q}
            onChange={setQ}
            onSubmit={() => load()}
            placeholder="ค้นเลขที่ใบคืน · เลขใบขายอ้างอิง · ชื่อลูกค้า"
            zortPlaceholder="พิมพ์คำค้นหา" /* คำในช่องของ ZORT (REA 20 ต.ค. 2569) */
            advanced={<LinkText onClick={() => setAdvOpen((v) => !v)}>ค้นหาขั้นสูง</LinkText>}
            /* 📐 โหมดเหมือน ZORT: ตัวเลือกร้านมาอยู่ขวาของช่องค้นหา (ZORT ไม่มีแถวเลือกร้าน · วัดจอใบซื้อ 51.0 → 27.1) */
            right={เหมือนZORT && store === 'z2' ? (
              <StorePicker value={store} disabled={loading}
                onChange={(v) => { setStore(v); load(q, v) }}
                ต่อท้าย={d?.storeScope ? <span className="text-[11.5px] text-gray-400 cursor-help" title={`🏬 ${d.storeScope}`}>ⓘ</span> : undefined} />
            ) : undefined}
          />

          {/* 🔎 ค้นหาขั้นสูง — ZORT มีช่วงวันที่บนจอนี้ และท่อเรารับ from/to มาตลอด
              ⚠️ ใส่ได้เฉพาะช่องที่ท่อกรองจริง (กฎข้อ ① ของแผงนี้) */}
          <AdvancedSearch
            open={advOpen}
            /* 📐 ลำดับช่องตาม DOM แผง searchAdvance ของ ZORT /Buy/list?&sttype=1 (อ่านของที่ซ่อนอยู่ 20 ต.ค. 2569)
               ช่องที่ท่อยังกรองไม่ได้ วาดไว้ตำแหน่งเดียวกับ ZORT แต่ปิด — เหตุมาจาก เหตุปิดใบคืน ที่เดียวกับรายการข้างล่าง */
            fields={[
              { label: 'หมายเลขรายการ', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: เหตุปิดใบคืน.คำค้นเดียว },
              { label: 'มูลค่าเริ่มต้น', kind: 'number', value: '', onChange: () => {}, width: 110, ปิดไว้: เหตุปิดใบคืน.มูลค่า },
              { label: 'จนถึงมูลค่า', kind: 'number', value: '', onChange: () => {}, width: 110, ปิดไว้: เหตุปิดใบคืน.มูลค่า },
              { label: 'อ้างอิง', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบคืน.คำค้นเดียว },
              { label: 'ผู้ใช้งาน', kind: 'select', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              { label: 'Tag', kind: 'text', value: '', onChange: () => {}, width: 120, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              { label: 'คลัง / สาขา', kind: 'select', value: '', onChange: () => {}, width: 140, ปิดไว้: เหตุปิดใบคืน.คลัง },
              { label: 'สินค้า', kind: 'text', value: '', onChange: () => {}, width: 160, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              { label: 'Serial no', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              { label: 'แสดงรายการที่ถูกซ่อน', kind: 'check', value: false, onChange: () => {}, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              { label: 'ชื่อลูกค้า', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: เหตุปิดใบคืน.คำค้นเดียว },
              { label: 'เบอร์โทรศัพท์', kind: 'text', value: '', onChange: () => {}, width: 130, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              { label: 'อีเมลลูกค้า', kind: 'text', value: '', onChange: () => {}, width: 150, ปิดไว้: เหตุปิดใบคืน.ไม่มีช่อง },
              {
                label: 'การโอนสินค้า', kind: 'select', value: สถานะ, width: 140,
                onChange: (v) => setสถานะ(String(v)),
                /* ค่าที่ท่อมีจริงในชุดนี้ (Success/Voided) · ป้ายจากทะเบียนคำของ ZORT — ห้ามพิมพ์ค่าดิบขึ้นจอ */
                options: [{ value: '', label: 'ทั้งหมด' }, ...Object.keys(RETURN_ORDER_STATUS).map((k) => ({ value: k, label: zortWord(RETURN_ORDER_STATUS, k).text }))],
              },
              { label: 'สถานะการชำระเงิน', kind: 'select', value: '', onChange: () => {}, width: 140, ปิดไว้: เหตุปิดใบคืน.ชำระ },
              { label: 'วันที่ ตั้งแต่', kind: 'date', value: from, onChange: (v) => setFrom(v) },
              { label: 'ถึง', kind: 'date', value: to, onChange: (v) => setTo(v) },
              { label: 'วันที่ชำระเงิน', kind: 'date', value: '', onChange: () => {}, ปิดไว้: เหตุปิดใบคืน.วันอื่น },
              { label: 'วันที่โอนสินค้า', kind: 'date', value: '', onChange: () => {}, ปิดไว้: เหตุปิดใบคืน.วันอื่น },
            ]}
            onApply={() => { สถานะRef.current = สถานะ; load(q, store, from, to, 1) }}
            onClear={() => { setFrom(''); setTo(''); setQ(''); setสถานะ(''); สถานะRef.current = ''; load('', store, '', '', 1) }}
            canClear={!!(from || to || q.trim() || สถานะ)}
            serverFiltered="ช่วงวันที่ · ร้าน · คำค้น (เลขที่ใบคืน · ใบขายอ้างอิง · ชื่อลูกค้า) · การโอนสินค้า (สถานะใบ)"
            notAvailable={[
              { what: 'หมายเลขรายการ · อ้างอิง · ชื่อลูกค้า แยกช่อง', why: เหตุปิดใบคืน.คำค้นเดียว },
              { what: 'มูลค่าเริ่มต้น/จนถึงมูลค่า', why: เหตุปิดใบคืน.มูลค่า },
              { what: 'คลัง / สาขา', why: เหตุปิดใบคืน.คลัง },
              { what: 'สถานะการชำระเงิน', why: เหตุปิดใบคืน.ชำระ },
              { what: 'ผู้ใช้งาน · Tag · สินค้า · Serial no · ที่ถูกซ่อน · เบอร์ · อีเมล', why: เหตุปิดใบคืน.ไม่มีช่อง },
              { what: 'วันที่ชำระเงิน · วันที่โอนสินค้า', why: เหตุปิดใบคืน.วันอื่น },
            ]}
            extraNote={
              <>⚠️ <b>ใส่ช่วงวันที่แล้วข้อมูลจะมาจากกระจกของเรา ไม่ใช่ ZORT สด</b> —
                {' '}กล่องข้างล่างจะบอกเองว่ารอบนี้อ่านจากไหนและซิงก์เมื่อไหร่</>
            }
          />

          {/* 🔴 **ผลค้นมาจากกระจก ไม่ใช่ ZORT สด — ต้องบอก** (ท่อกำชับ 15 ก.ย. 2569)
              ไม่บอก = คนอ่านว่าเป็นของสดเสมอ แล้วใบที่เพิ่งออกเมื่อครู่จะหายไปโดยไม่มีคำอธิบาย */}
          {d?.applied?.source === 'mirror' && (
            <p className="text-[12.5px] text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3 py-2 mb-3 leading-relaxed">
              🔍 ผลค้นนี้มาจาก<b>กระจกของเรา</b> ไม่ใช่การถาม ZORT สด
              {d.syncedAtUtc
                ? <> — ซิงก์ล่าสุด <b>{thaiMoment(toThai(d.syncedAtUtc))}</b></>
                : <> — <b>ยังไม่รู้ว่าซิงก์ล่าสุดเมื่อไหร่</b> (ท่อไม่ได้บอกมา)</>}
              {d.syncComplete === false && (
                <><br /><span className="text-amber-800">🔴 <b>กระจกยังซิงก์ไม่ครบ</b> — ผลค้นอาจขาดบางใบ</span></>
              )}
              {/* 🔴 **ตัวเทียบคำค้นเคยอยู่ตรงนี้ — ซึ่งซ้อนอยู่ใน `source === 'mirror'`** (ย้ายออก 19 ก.ย. 2569)
                  ⇒ รอบที่ท่อตอบจาก ZORT สด **ตาข่ายไม่ทำงานเลย** ทั้งที่ควรทำงานทุกรอบ
                  🔑 ตาข่ายที่ซ่อนอยู่ในเงื่อนไขอื่น = ตาข่ายที่หายไปในครึ่งหนึ่งของกรณี
                     และไม่มีอะไรบอกว่ามันหายไป ⇒ ย้ายไปเป็นก้อนของตัวเองข้างล่าง */}
            </p>
          )}

          {/* 🔴 **ตาข่ายตัวกรอง — ต้องอยู่นอกเงื่อนไขอื่นทั้งหมด** (เพิ่ม 19 ก.ย. 2569)
              เทียบ applied แล้ว: q from to
              ⚠️ วัดแล้ววันเดียวกัน: ท่อกรองทั้งสามจริง ⇒ ก้อนนี้เป็นตาข่ายเผื่ออนาคต ปกติไม่ขึ้น
              ⚠️ เทียบเฉพาะตอนผู้ใช้ใส่ค่านั้นจริง — ไม่ใส่แล้วท่อคืน null เป็นเรื่องปกติ */}
          {ตัวกรองที่ท่อไม่ได้ใช้.length > 0 && (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3 py-2 mb-3 leading-relaxed">
              ⚠️ <b>ตัวกรองที่จอส่งกับที่ท่อใช้จริงไม่ตรงกัน</b> — {ตัวกรองที่ท่อไม่ได้ใช้.join(' · ')}
              <span className="block mt-0.5">
                แถวที่เห็น<b>ไม่ได้ถูกกรองด้วยค่านั้น</b> ⇒ อาจมีของที่ไม่ตรงเงื่อนไขปนอยู่
              </span>
            </p>
          )}

          {/* 🏬 ขอบเขตร้าน — อ่านจากคำตอบท่อ ไม่พิมพ์ z1 ตายตัว (ใบ t_mu2kxy6u) */}
          {!เหมือนZORT && <StorePicker value={store} disabled={loading}
            onChange={(v) => { setStore(v); load(q, v) }} />}

          {!เหมือนZORT && <StoreScopeLine scope={d?.storeScope} />}
          {/* 🔴 ตรวจว่าท่อใช้ร้านเดียวกับที่จอขอจริง — เดิมส่ง store= ไปแล้วไม่เคยอ่านคำตอบ */}
          <StoreEcho ขอ={store} ได้={d?.store} ท่อเลือกให้={d?.storeDefaulted} />

          <SortNotApplied show={เรียงไม่ติด} />
            {/* DOM ZORT /Buy/list?sttype=1 6 ธ.ค.: หัวสูง 47 · ความกว้างคอลัมน์ตาม DOM */}
            <TableWrap>
            <table className={`w-full min-w-[860px] ${เหมือนZORT ? '[&_tbody_tr]:!h-[41px]' : ''}`}>{/* 31 ธ.ค. c3 (ภาพ s2200/z24 ตัวปิด c2c): แถว ZORT สูง 41 (ตรวจ5 วัดแถบสลับสี 1 ม.ค.: 41 · หัวไม่มีเส้นใต้ แถวแรกเริ่ม y271) · ไม่มีบรรทัดคลังใต้ป้ายสถานะ */}
              <thead className={`bg-white ${เหมือนZORT ? "" : "border-b border-gray-200"}`}>
                <tr className={เหมือนZORT ? '[&>th]:h-[47px]' : ''}>
                  <th className={`${TH_NO} ${เหมือนZORT ? "!text-center" : ""}`} style={{ width: เหมือนZORT ? 97 : 44 }}>#</th>{/* 31 ธ.ค. c3 (ส้ม · ตัวปิด c2c ภาพ s2200/z24 หัวตารางอ่านได้): # จัดกลาง 97 · ติ๊ก 30 · 120 · 130 · 120 · 156 · 84 · 173 · 172 · 83 (รวม 1165 เท่าเดิม) */}
                  {/* ☑️ ZORT มีช่องติ๊กหลังเลขลำดับ (คำสั่งชุดของ ZORT เขียนกลับ ⇒ ของเราคัดลอกเลขที่ใบได้อย่างเดียว) */}
                  {เหมือนZORT && <th className={TH_CHECK} style={กว้างช่องติ๊ก(30)}>
                    <RowCheck label="เลือกทั้งหน้า" checked={rows.length > 0 && picked.length === rows.length}
                      indeterminate={picked.length > 0 && picked.length < rows.length}
                      onChange={(v) => setPicked(v ? rows.map((r) => String(r.number)) : [])} />
                  </th>}
                  <th className={TH} style={zw(120)}>{หัวเรียง('วันที่', 'date', 'desc')}</th>
                  <th className={TH} style={zw(130)}>{หัวเรียง('รายการ', 'number')}</th>
                  <th className={TH} style={zw(120)}>อ้างอิง</th>
                  <th className={TH} style={zw(156)}>{หัวเรียง('ลูกค้า', 'customer')}</th>
                  <th className={THR} style={zw(84)}>{หัวเรียง('มูลค่า', 'amount', 'desc')}</th>
                  <th className={THC} style={zw(173)}>{หัวเรียง('สถานะ', 'status')}</th>
                  <th className={THC} style={zw(172)}>{หัวเรียง('ชำระเงิน', 'paid')}</th>
                  <th className={TH} style={{ width: เหมือนZORT ? 83 : 40 }}></th>{/* ความกว้างคอลัมน์: 29 ธ.ค. วัดจากตำแหน่งหัวคอลัมน์ในภาพ ZORT ล่าสุด (ชื่อลูกค้าถูกปิดเป็น ••••• ⇒ ตารางกระจายใหม่) # 35 · ติ๊ก 29 · 139 · 268 · 233 · 75 · 84 · 114 · 130 · 58 · เดิมตาม DOM 30 พ.ย. */}
                </tr>
              </thead>
              <tbody>{เหมือนZORT && shown.length > 0 && <tr hidden aria-hidden />}{/* แถวซ่อน: ให้แถวแรกเป็นแถวสีเทาเหมือน ZORT */}
                {shown.length === 0 && (
                  <EmptyState cols={เหมือนZORT ? 10 : 9} icon="↩️"
                    title={rows.length === 0 ? 'ยังไม่มีใบคืนของ' : 'ไม่พบใบในคำค้นนี้'}
                    detail={rows.length === 0
                      ? 'ZORT ตอบกลับมาว่าไม่มีใบคืนของสักใบ (ดึงสำเร็จ แต่ว่างจริง)'
                      : 'ค้นได้จาก เลขที่ใบ · เลขอ้างอิง · ชื่อลูกค้า'} />
                )}
                {shown.map((r, i) => (
                  <tr key={`${r.number}-${i}`} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                    <td className={TD_NO}>{(page - 1) * ต่อหน้า + i + 1}</td>{/* ตรวจ 06:38: เลขต่อเนื่องข้ามหน้า — ยิงจริงหน้า 2 ด้วย limit เท่าต่อหน้า ได้แถวครบหน้า (ท่อรับ limit จริง) */}
                    {เหมือนZORT && <td className={TD_CHECK} onClick={(e) => e.stopPropagation()}>
                      <RowCheck label={`เลือก ${r.number}`} checked={picked.includes(String(r.number))}
                        onChange={(v) => setPicked((old) => (v ? [...old, String(r.number)] : old.filter((x) => x !== String(r.number))))} />
                    </td>}
                    <td className={TD_DATE} title={thaiDate(r.date)}>
                      {r.date ? relDay(r.date) : DASH}
                    </td>
                    {/* เลขที่ใบกดเข้ารายละเอียดได้ตั้งแต่ 9 ก.ย. 2569 — ต้องมี id เท่านั้น
                        ไม่มี id (ท่อรุ่นก่อน) = แสดงเป็นข้อความ **ห้ามส่ง number ไปแทน**
                        เพราะจะได้หน้าที่เปิดไม่ได้ซึ่งดูเหมือนระบบพัง (บทเรียนจอแพ็คสินค้า) */}
                    <td className={เหมือนZORT ? TD : `${TD} font-medium text-gray-800`}>{/* ZORT: 400 #3e3e3e (computed style 30 พ.ย.) */}
                      {r.id
                        ? <Link href={`/core/return-orders/detail?id=${encodeURIComponent(String(r.id))}`}
                            className={ROW_LINK}>{r.number || DASH}</Link>
                        : (r.number || DASH)}
                    </td>
                    <td className={เหมือนZORT ? TD : `${TD} text-gray-600`}>{r.reference
                      /* ZORT: เลขอ้างอิงเป็นลิงก์ไปใบขาย · ของเราพาไปค้นเลขนั้นในรายการขาย */
                      ? <Link href={ลิงก์ใบขาย(r.reference, r.date)} onClick={(e) => e.stopPropagation()} className="text-[#337ab7] hover:underline">{r.reference}</Link>
                      : DASH}</td>
                    <td className={TD}>
                      {/* ⚠️ แสดงตามที่ท่อส่งมาตรง ๆ — ชื่อที่ยังเป็นดาวคือ **มาร์เก็ตเพลสปิดมาเอง**
                          ไม่ใช่เราปิด และเราแกะคืนไม่ได้ ⇒ ห้ามเขียนบนจอว่า "ระบบปิดชื่อไว้" */}
                      {r.customer && !/\*{3,}/.test(r.customer)
                        /* ชื่อที่มาร์เก็ตเพลสปิดเป็นดาว จับคู่ผู้ติดต่อไม่ได้ ⇒ ไม่ทำลิงก์ */
                        ? <Link href={`/core/customers/detail?name=${encodeURIComponent(r.customer)}`} onClick={(e) => e.stopPropagation()} className="text-[#337ab7] hover:underline">{r.customer}</Link>
                        : (r.customer || DASH)}
                    </td>
                    {/* ⚠️ ไม่มีมูลค่า ≠ มูลค่า 0 — ท่ออาจไม่ส่งช่องนี้มา ต้องขึ้นขีด ไม่ใช่ ฿0 */}
                    {/* ⚠️ คอลัมน์นี้ใช้ช่อง `amount` ของ ZORT — **ไม่ได้พิสูจน์ว่านั่นคือยอดคืนของใบ**
                        จอรายละเอียดของใบเดียวกันเขียนไว้ว่า "ท่อยังไม่ได้ตั้งชื่อช่องยอดคืน จอจะไม่เดา"
                        ⇒ สองจอต้องพูดให้เข้ากัน ไม่งั้นคนอ่านไม่รู้ว่าตกลงระบบรู้หรือไม่รู้ (14 ก.ย. 2569) */}
                    <td className={เหมือนZORT ? `${TD} text-right whitespace-nowrap` : TDR}>{typeof r.amount === 'number' ? fmtMoney(r.amount) : DASH}</td>{/* 1 ม.ค. ตรวจ5 (ภาพ s2200/z24): ช่องมูลค่าจอนี้ของ ZORT เป็น Boon จุดเล็กเท่าช่องอื่น (ไม่ใช่ Lato แบบจออื่น) */}
                    <td className={เหมือนZORT ? TDC : TD} title={เหมือนZORT && r.warehouse ? (ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[r.warehouse] ? `คลัง ${ชื่อคลัง.names[r.warehouse]}` : `รหัสคลัง ${r.warehouse}`) : undefined}>{/* ZORT: สถานะจัดกลาง · โหมด ZORT: ชื่อคลังย้ายไปเป็นข้อความเมื่อชี้ (ภาพ ZORT 31 ธ.ค. ไม่มีบรรทัดคลัง) */}
                      {/* 🔴 เดิมโชว์ค่าดิบ ("Success") — คำอังกฤษบนจอคือเรื่องที่ท่านประธานทักไว้
                          ⚠️ คำนี้ **ยืมจากใบ PO บนจอ `/Buy/list` ของ ZORT** เพราะยังไม่เคยเห็นแถว CN- บนจอเขา
                             (ดูที่มาใน lib/zort-words.ts — เจอแถว CN เมื่อไหร่ต้องกลับมาแก้) */}
                      {/* 🔴 tone() เทียบคำไทยตรงเป๊ะ ⇒ ต้องส่งคำที่แปลแล้ว ไม่ใช่ค่าดิบ (เดิมส่ง Success ⇒ เทาทุกแถว · เจอ 18 ต.ค. 2569) */}
                      {r.status ? <Pill tone={tone(zortWord(RETURN_ORDER_STATUS, r.status).text)}>{zortWord(RETURN_ORDER_STATUS, r.status).text}</Pill> : DASH}
                      {/* ZORT โชว์ชื่อโกดังเป็นบรรทัดย่อยใต้สถานะ */}
                      {r.warehouse && !เหมือนZORT && (ชื่อคลัง && !ชื่อคลัง.อ่านไม่ได้ && ชื่อคลัง.names[r.warehouse]
                        ? <div className={คลังใต้ป้าย}>{ชื่อคลัง.names[r.warehouse]}</div>
                        : <div className="text-[11.5px] text-gray-400 mt-0.5"
                            title={ชื่อคลัง === null ? 'กำลังอ่านชื่อคลัง' : 'ดึงชื่อคลังไม่ได้รอบนี้ — นี่คือรหัสคลัง ไม่ใช่ชื่อ'}>
                            รหัสคลัง {r.warehouse}
                          </div>)}
                    </td>
                    {/* 🔴 เดิมโชว์ค่าดิบ "Paid" ภาษาอังกฤษ (เห็นบนภาพเทียบ 18 ต.ค. 2569 · ZORT จอเดียวกันเขียน ชำระครบ)
                        ⇒ ใช้ PaymentPill ที่แปลด้วย PAY_STATUS (พิสูจน์จากตารางแล้ว) · ไม่รู้จัก = โชว์ค่าดิบสีเทาเหมือนเดิม */}
                    <td className={TDC}>{r.paid ? <PaymentPill value={r.paid} /> : DASH}</td>
                    {/* ⋮ เมนูแถวแบบ ZORT รับคืนสินค้า /Buy/list?sttype=1 (อ่าน `.dropdown-menu` ของแถวจริง 16 ต.ค. 2569 · ไม่ได้กด)
                        ZORT: ปักหมุดไว้บนสุด · คัดลอก · แก้ไข · พิมพ์เอกสาร · พิมพ์ใบแปะจดหมาย/กล่อง · เพิ่ม Tag · ซ่อน · ยกเลิกรายการ
                        ของเรากดได้แค่ เปิดรายละเอียด (ต้องมี id) · ที่เหลือเป็นการเขียนกลับ ZORT/ยังไม่มีหน้าพิมพ์ ⇒ สีเทาพร้อมเหตุ */}
                    <td className={`${TD} ${เหมือนZORT ? 'text-left' : 'text-right'}`}>
                      <RowMenu items={[
                        ...(r.id ? [{ label: 'เปิดรายละเอียด', onClick: () => { window.location.href = `/core/return-orders/detail?id=${encodeURIComponent(String(r.id))}` } }] : []),
                        ...([
                          ['ปักหมุดไว้บนสุด', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT'],
                          ['คัดลอก', 'ยังทำไม่ได้ — สร้างใบคืนใหม่ใน ZORT = เขียนกลับ'],
                          ['แก้ไข', 'ยังทำไม่ได้ — แก้ใบต้องเขียนกลับ ZORT'],
                          ['พิมพ์เอกสาร', 'ยังทำไม่ได้ — ของเรายังไม่มีหน้าพิมพ์ใบรับคืน'],
                          ['พิมพ์ใบแปะจดหมาย/กล่อง', 'ยังทำไม่ได้ — ต้องใช้ที่อยู่เต็มของลูกค้า ซึ่งเราไม่ได้เก็บ'],
                          ['เพิ่ม Tag', 'ยังทำไม่ได้ — ต้องเขียนกลับ ZORT'],
                          ['ซ่อน', 'ยังทำไม่ได้ — ซ่อนใบต้องเขียนกลับ ZORT'],
                          ['ยกเลิกรายการ', 'ยังทำไม่ได้ — ยกเลิกใบต้องทำใน ZORT (ย้อนไม่ได้)'],
                        ] as const).map(([label, disabled]) => ({ label, disabled })),
                      ]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>

          {/* 📤 ผัง ZORT: "Export to Excel ▾" อยู่ใต้ตาราง ชิดซ้าย (ZORT /Buy/list?sttype=1 อ่านปุ่มแล้ว 16 ต.ค. 2569) */}
          {/* 📐 โหมดเหมือน ZORT: Export อยู่ใต้แถบเลขหน้า (ผังเดียวกับจอใบเสนอราคา) */}
          {!เหมือนZORT && ปุ่มส่งออก}

          {/* 📄 เลขหน้า — ท่อรับ `page` มาตลอด แต่จอไม่เคยส่ง ⇒ เห็นแค่ 100 ใบแรกจาก 693
              และ **ไม่มีทางไปดูที่เหลือเลย** · PageNav อ่าน total จากท่อ ไม่รู้ total ก็บอกว่าไม่รู้เอง
              ⚠️ ไม่มีตัวเลือกจำนวนต่อหน้า เพราะเส้นนี้ยังไม่ได้พิสูจน์ว่ารับ limit อื่นครบ
                 ⇒ ให้ปุ่มที่กดแล้วได้ผลจริงเท่านั้น (กติกา "ห้ามมีปุ่มหลอก") */}
          {เหมือนZORT ? (
            /* 📐 โหมด ZORT: แถบเลขหน้าแบบ ZORT (เลขหน้าซ้าย · จำนวน N รายการ | จำนวนต่อหน้า) ห่างตาราง 20 — ผังเดียวกับจอดูรายการซื้อ */
            <div className="mt-[20px]">
              <PageNav ผังZORT offset={(page - 1) * ต่อหน้า} perPage={ต่อหน้า}
                total={typeof d?.total === 'number' ? d.total : null}
                rowsOnPage={rows.length} disabled={loading}
                onGo={(off) => load(q, store, from, to, Math.floor(off / ต่อหน้า) + 1)}
                onPerPage={(n) => { ต่อหน้าRef.current = n; setต่อหน้า(n); load(q, store, from, to, 1) }} />
            </div>
          ) : (
          <div className="flex justify-end mt-3">
            <PageNav
              offset={(page - 1) * LIMIT} perPage={LIMIT}
              total={typeof d?.total === 'number' ? d.total : undefined}
              rowsOnPage={rows.length} disabled={loading}
              onGo={(off) => load(q, store, from, to, Math.floor(off / LIMIT) + 1)}
            />
          </div>
          )}
          {picked.length > 0 && (
            <BulkBar>
              <b>เลือก {picked.length.toLocaleString('th-TH')} ใบ</b>
              <span className="text-gray-500">(เฉพาะหน้านี้)</span>
              <button type="button" onClick={() => { void copyNumbers(picked) }}
                className="font-medium text-gray-700 bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50">คัดลอกเลขที่ใบที่เลือก</button>
              <button type="button" onClick={() => setPicked([])} className="text-blue-600 hover:underline">ล้างที่เลือก</button>
              {copyMsg && <span className="text-gray-600">{copyMsg}</span>}
              <span className="text-gray-500 basis-full">⚠️ คำสั่งชุดของ ZORT (Tag · ยกเลิก · พิมพ์) เขียนกลับไปที่ ZORT — ของเรายังทำไม่ได้ ทำได้แค่คัดลอกเลขที่ใบ</span>
            </BulkBar>
          )}
          {/* ร้านที่สอง (z2) เป็นเมนูที่ท่านเพิ่มเอง — โหมดเหมือน ZORT พับไว้ใต้ตารางแบบจอรายการซื้อ · เลือก z2 แล้วขึ้นบนหัวตาราง */}
          {เหมือนZORT && store !== 'z2' && (
            <div className="mt-3">
              <ZortLookFold tone="gray" สรุป="ⓘ เลือกดูร้านอื่น (หน้าร้าน z2)">
                <StorePicker value={store} disabled={loading} onChange={(v) => { setStore(v); load(q, v) }} />
              </ZortLookFold>
            </div>
          )}
          {/* DOM ZORT /Buy/list?sttype=1 6 ธ.ค.: เลขหน้า y1651 → Export y1703 → ท้ายหน้า y1794 */}
          {เหมือนZORT && <div className="pt-[2px] pb-[6px]">{ปุ่มส่งออก}</div>}

          {/* ✅ ด่านเทียบหน้าที่จอขอ กับหน้าที่ท่อใช้จริง — เส้นนี้ส่ง `page` กลับมาให้
              (เคยเจอมาแล้วว่าส่งพารามิเตอร์ไปแล้วท่อเมินเงียบ ๆ ⇒ แถวที่เห็นคือชุดเดิม) */}
          {typeof d?.page === 'number' && d.page !== page && (
            <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-2">
              ⚠️ จอขอหน้า <b>{page}</b> แต่ท่อใช้หน้า <b>{d.page}</b> — แถวที่เห็นไม่ใช่หน้าที่กด
            </p>
          )}

          {/* 📐 โหมด ZORT: คำอธิบายแหล่งข้อมูลเป็นของเราเสริม (ไม่ใช่คำเตือน) ⇒ หลัง ⓘ · ZORT ไม่มีบรรทัดนี้ */}
          <p className={`text-[11.5px] text-gray-400 mt-3 leading-relaxed ${เหมือนZORT ? 'zort-note' : ''}`}>
            {/* 🔴 เช่นเดียวกับบรรทัดหัวจอ — "สดทุกครั้ง" จริงเฉพาะตอนไม่ได้ค้น */}
            {d?.applied?.source === 'mirror'
              ? <>เปิดจอเฉย ๆ อ่านสดจาก ZORT · <b>ตอนค้นหาอ่านจากกระจกของเรา</b> (ท่อค้นในกระจก ไม่ได้ค้นที่ ZORT) ·{' '}</>
              : <>อ่านสดจาก ZORT ทุกครั้งที่เปิดจอ (ไม่ได้ผ่านคลังเงา) ·{' '}</>}
            ชื่อลูกค้าแสดงเต็มตามที่ ZORT ส่งมา (เจ้าของร้านตัดสิน 6 ก.ย. 2569) —
            ชื่อที่ขึ้นเป็นดาวคือ<b>มาร์เก็ตเพลสปิดมาเอง</b> ไม่ใช่ระบบเราปิด และแกะคืนไม่ได้ ·
            สถานะแสดง<b>ข้อความดิบจาก ZORT</b> ระบายสีเฉพาะคำที่ตรงเป๊ะ
            คำที่ไม่รู้จักขึ้นเทา (เดาสีผิดแย่กว่าไม่ระบายสี)
            <br />
            🔴 <b>คนละฐานกับหน้า</b>{' '}
            <Link href="/returns" className="text-[#337ab7] hover:underline">สินค้าที่ถูกคืนบ่อย</Link>{' '}
            ซึ่งคำนวณของคืนจากออเดอร์ — <b>เลขสองหน้าไม่มีวันตรงกัน และไม่ได้แปลว่าฝั่งไหนผิด</b>
            {' '}(หน้านั้นตอบคำถามที่จอนี้ตอบไม่ได้: ตัวไหนถูกคืนซ้ำ ๆ จนต้องไปแก้ที่ต้นทาง) ·
            ยังไม่มีปุ่ม &ldquo;สร้าง&rdquo; กับ &ldquo;นำเข้าไฟล์&rdquo; แบบ ZORT — เส้นสร้างใบคืนของมีอยู่จริง
            แต่<b>ยังไม่เคยยิงของจริง</b> (ดู{' '}
            <Link href="/core/zort-noapi" className="text-[#337ab7] hover:underline">ZORT เปิดให้ทำอะไรผ่าน API</Link>)
          </p>
        </>
      )}
    </div>
  )
}
