'use client'
// คลังสินค้า/สาขา — **หน้าตาลอกจาก `zort-ui/25-zort-คลังสินค้า-สาขา.jpg`**
// ผัง: ชื่อจอ → "จำนวน N รายการ" → ปุ่ม นำเข้าไฟล์ (Excel) · เพิ่มคลังสินค้า/สาขา
//      → ช่องค้นหา → แถบเทาบอกวันที่อัพเดทมูลค่า
//      → ตาราง # · รหัส · ชื่อคลัง/สาขา · ประเภท · มูลค่าสินค้าคงเหลือ · เคลื่อนไหวล่าสุด · ⋮
//
// ⚠️ **"คลัง" กับ "สาขาที่เปิดบิลได้" ไม่ใช่สิ่งเดียวกัน — ห้ามรวมกัน**
//    ZORT มี 3 คลัง แต่ **โกดังไม่ใช่จุดขาย** ⇒ POS เปิดบิลได้แค่ 2 แห่ง
//    รวมกันเมื่อไหร่ จะมีคนเปิดบิลขายจากโกดังได้ ซึ่งไม่ตรงกับที่ร้านทำจริง
//    ⇒ อ่านธง `isPos` จากเซิร์ฟเวอร์ **ห้ามเดาจากรหัส** วันหนึ่งร้านเพิ่มคลัง
//      รหัสจะไม่ใช่ KLD/ANJ อีก แล้วการเดาจะพังเงียบ ๆ
import ZortPopupLink from '@/components/zort/ZortPopupLink'
import { HEAD_BTN, HEAD_BTN_GHOST } from '@/components/zort/headBtn'
import { useCallback, useEffect, useState } from 'react'
import SortHead, { type สถานะเรียง } from '@/components/zort/SortHead'
import { parseUtc, thaiDayTime } from '@/components/zort/DataFreshness'
import Link from 'next/link'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { fmtMoney, fmtNum } from '@/lib/format'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox, { SKIP, isSkip } from '@/components/ui/ErrorBox'
import { thaiDateTime } from '@/components/zort/PushStatusBoard'
import ExportButton from '@/components/zort/ExportButton'
import ZortFoldIf from '@/components/zort/ZortFoldIf'
import ZortLookFold from '@/components/zort/ZortLookFold'
import AdvancedSearch, { AdvancedSearchLink } from '@/components/zort/AdvancedSearch'
import { SearchRow } from '@/components/zort'
import { TH_NO, ROW_LINK, TD_NO,
  PageHead, TableWrap, TH, THR, TD, TDR, RowMenu, EmptyState, thaiDate,
} from '@/components/zort'

interface Warehouse {
  code: string; name: string; province?: string; isPos?: boolean
  /** มูลค่าสินค้าคงเหลือของคลังนั้น — ✅ ท่อส่งมาแล้ว 15 ก.ย. 2569 (gucut-web · ตัวคัดบน g1 ทุกชั่วโมง)
   *  🔴 `null`/ไม่ส่งมา = **ยังไม่เคยคัด** ⇒ ห้ามแสดง 0 (0 เป็นค่าจริงของคลังที่ไม่มีของ — ANJ เป็น 0 จริง) */
  stockValue?: number | null
  /** วันที่คลังนั้นเคลื่อนไหวล่าสุด — ISO พร้อมเขต +07:00 (เช่น 2026-09-15T11:48:00+07:00)
   *  ⇒ `slice(0,10)` ได้วันไทยถูกต้อง ไม่เพี้ยนตอนเช้ามืด (ฝั่งท่อยืนยันสัญญานี้ไว้) */
  movedAt?: string
  /** เวลาที่ตัวคัดไปอ่านจอ ZORT มาล่าสุด — **UTC ดิบ** 'YYYY-MM-DD HH:MM:SS'
   *  ⇒ ต้อง +7 แล้วเขียนกำกับว่าเป็นเวลาไทย และ **แสดงคู่กับตัวเลขเสมอ**
   *     เพราะมูลค่าขยับได้ทั้งวัน — เลขที่ไม่มีเวลากำกับจะถูกอ่านว่าเป็นของสด */
  valueCollectedAt?: string
  /** 1 ใช้งาน · 0 ปิดใช้ใน ZORT · null = ไม่รู้ (ห้ามระบายแดง) — ท่อเพิ่ม 30 พ.ย. 2569 */
  active?: number | null
}
interface WarehouseSales { code: string; orders: number; amount: number }

const thaiDay = (back = 0) =>
  new Date(Date.now() + 7 * 3600e3 - back * 864e5).toISOString().slice(0, 10)

/** เหตุที่ช่อง ☐ แสดงคลังสินค้าที่ถูกลบ ปิดไว้ — GET list=warehouses 20 ต.ค. 2569 ได้ 3 คลัง ช่อง code/name/province/stockValue/movedAt/valueCollectedAt/collectedDayTH/isPos
 *  ⇒ ไม่มีช่องบอกว่าคลังไหนถูกลบ และไม่รู้ว่าท่อรวมคลังที่ลบแล้วมาด้วยไหม */
const คลังที่ถูกลบยังไม่รู้ = 'ท่อส่งรายชื่อคลังมาโดยไม่มีช่องบอกว่าคลังไหนถูกลบ — ยังแยกไม่ได้ (ไม่ใช่ว่าไม่มีคลังที่ถูกลบ)'

/** เกณฑ์ที่ถือว่ารอบคัดมูลค่าค้าง (ชม.) — ตัวคัดวิ่งทุกชั่วโมง ⇒ ข้ามไป 2 รอบติดยังไม่เตือน เกิน 3 ชม. เตือน · ที่เดียว ใช้ทั้งสองโหมด */
const เกณฑ์คัดค้างชม = 3

/** ZORT ระบายแดงที่รหัส/ชื่อ/วันเคลื่อนไหวของคลังที่ปิดใช้ · ไม่รู้สถานะ (null) = ไม่แดง */
const ปิดใช้ = (w: { active?: number | null }) => เหมือนZORT && w.active === 0

export default function CoreBranchesPage() {
  const [rows, setRows] = useState<Warehouse[]>([])
  const [note, setNote] = useState('')
  /** ยอดขาย 30 วันรายคลัง **จากคลังที่ผูกกับใบจริง** (`list=orderfacets&warehouses=1`)
   *  🔴 แทนการเดาจากชื่อช่องทางแล้ว (17 ก.ย. 2569 · A4 ในใบสำรวจ t_mu5bhh84) — ดูเหตุผลที่ statOf */
  const [byWarehouse, setByWarehouse] = useState<WarehouseSales[]>([])
  /** ยอดของใบที่ยังไม่รู้คลัง ("" จากท่อ) — ต้องบอกบนจอ ไม่งั้นผลรวมรายคลังดูน้อยกว่ายอดจริงโดยไม่มีเหตุผล */
  const [unknownWh, setUnknownWh] = useState<WarehouseSales | null>(null)
  /** ⚠️ **ต้องมีตัวนี้ ไม่ใช่ดูแค่ byChannel.length** — ระหว่างที่ยอดขายยังไม่มา
   *  `statOf` จะคืน 0 ทุกคลัง แล้วช่องขึ้น "0 ใบ · ฿0" ซึ่งอ่านว่า **"คลังนี้ 30 วันขายไม่ได้เลย"**
   *  นั่นคือการโกหกในช่วงโหลด — เป็นราคาที่ต้องจ่ายถ้าจะวาดจอก่อนข้อมูลครบ ⇒ ต้องเขียนว่า "กำลังโหลด" */
  const [salesLoading, setSalesLoading] = useState(true)
  /** ⚠️ **ยิงยอดขายพลาด ≠ ขายไม่ได้** — เจอตอนไล่อ่านโค้ดตัวเองซ้ำ 5 ก.ย. 2569
   *  เดิมพอยิงพลาด salesLoading เป็น false แล้ว byChannel ว่าง ⇒ ช่องขึ้น "0 ใบ · ฿0"
   *  ซึ่งอ่านว่า **คลังนี้ 30 วันขายไม่ได้เลย** = ตัวเลขผิดที่หน้าตาปกติทุกประการ
   *  (ผมกันเคส "กำลังโหลด" ไว้แล้ว แต่ลืมเคส "โหลดไม่สำเร็จ" ซึ่งจบลงที่หน้าตาเดียวกัน) */
  const [salesFailed, setSalesFailed] = useState(false)
  const [q, setQ] = useState('')
  const [เรียง, setเรียง] = useState<สถานะเรียง>(null)
  const [ต่อหน้า, setต่อหน้า] = useState(20)
  const [หน้า, setหน้า] = useState(0)
  /* 🔍 ค้นหาขั้นสูงแบบ ZORT (แผง searchAdvance ของ /Warehouse/list — อ่าน DOM ที่ซ่อนอยู่ 20 ต.ค. 2569):
     รหัสคลัง/สาขา · ชื่อคลัง/สาขา · ☐ แสดงคลังสินค้าที่ถูกลบ
     กรองในเบราว์เซอร์จาก **รายชื่อคลังทั้งหมด** (ท่อส่งครบทุกคลังในครั้งเดียว ไม่มีแบ่งหน้า) ⇒ ไม่ใช่กรองแค่หน้าที่เห็น */
  const [advOpen, setAdvOpen] = useState(false)
  const [advCode, setAdvCode] = useState('')
  const [advName, setAdvName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  /** ท่อบอกว่ารอบคัดมูลค่าล่าสุดพลาด — **ต้องขึ้นจอ ไม่ใช่เงียบ**
   *  (อ่านมูลค่าไม่ได้ ≠ คลังไม่มีของ — ถ้าเงียบ คนจะอ่านตัวเลขเก่าว่าเป็นของวันนี้) */
  const [valuesError, setValuesError] = useState('')

  /** เวลาที่คัดมูลค่าล่าสุด → ข้อความเวลาไทย · ท่อส่งมาเป็น **UTC ดิบ** จึงต้อง +7 เอง
   *  ⚠️ ทุกคลังคัดรอบเดียวกัน ⇒ เอาค่าแรกที่มีก็พอ · ไม่มีเลย = ไม่รู้ (คืน '' แล้วจอเขียนว่าไม่รู้)
   *  🔴 ใช้ `parseUtc`/`thaiDayTime` ตัวกลาง ไม่เขียนสูตร +7 ใหม่ (Intl บางรุ่น throw — เคยทำหน้าคนเข้าเว็บพังมาแล้ว) */
  const valueCollectedAt = (() => {
    const raw = rows.find((w) => w.valueCollectedAt)?.valueCollectedAt
    const d = parseUtc(raw)
    if (!d) return ''
    /* โหมดเหมือน ZORT: รูปเดียวกับจอ ZORT "29 พ.ย. 2026 14:12" (ปี ค.ศ. ตามที่ ZORT เขียน · เวลาไทย) */
    if (เหมือนZORT) {
      const t = new Date(d.getTime() + 7 * 3600e3)
      const iso = t.toISOString()
      return `${thaiDate(iso.slice(0, 10)).replace(/\d{4}$/, String(t.getUTCFullYear()))} ${iso.slice(11, 16)}`
    }
    return thaiDayTime(d)
  })()
  /** 🔴 อายุของรอบคัด (ชม.) — จอบอกว่า "ตัวคัดวิ่งทุกชั่วโมง เก่ากว่า ZORT เล็กน้อย" แต่ 21 ต.ค. 2569 13:30 เจอค่าคัด 19/10 17:51 (~44 ชม.)
   *  ⇒ ถ้อยคำ "เล็กน้อย" กลายเป็นคำยืนยันเท็จ ⇒ เกิน เกณฑ์คัดค้าง ต้องขึ้นคำเตือนบนจอ (ไม่ใช่ใน title) · null = ไม่รู้เวลาคัด (มีข้อความของมันเองแล้ว) */
  const อายุคัดชม = (() => {
    const d = parseUtc(rows.find((w) => w.valueCollectedAt)?.valueCollectedAt)
    return d ? Math.max(0, (Date.now() - d.getTime()) / 3600e3) : null
  })()
  const คัดค้าง = อายุคัดชม !== null && อายุคัดชม > เกณฑ์คัดค้างชม
  const คำเตือนคัดค้าง = คัดค้าง && (
    <span className="block text-[12.5px] text-amber-800 mt-0.5">
      ⚠️ ค่านี้คัดมาแล้ว {Math.floor(อายุคัดชม as number).toLocaleString('th-TH')} ชม. — นานกว่ารอบปกติ (ทุกชั่วโมง) ⇒ รอบคัดหลังจากนั้นไม่เข้ามา · มูลค่าอาจต่างจากจอ ZORT ตอนนี้มาก
    </span>
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      /* 🔴 **เดิมรอทั้งสองเส้นก่อนวาดอะไรเลย ⇒ จอช้าเท่าเส้นที่ช้าที่สุดเสมอ**
         วัดของจริง 5 ก.ย. 2569: `list=warehouses` 2.1 วิ · `list=orders` **4.2 วิ**
         ⇒ ตารางคลัง (เนื้อหาหลักของจอ) ถูกกักไว้อีก 2 วินาทีเพื่อรอ "คอลัมน์ยอดขาย" ซึ่งเป็นของประกอบ
         ตอนนี้แยกกัน: ตารางขึ้นทันทีที่คลังมา · คอลัมน์ยอดขายเติมทีหลังเอง
         ⚠️ ยังยิงพร้อมกันเหมือนเดิม (ไม่ได้เปลี่ยนเป็นเรียง) แค่ **ไม่รอกันก่อนวาด**
         ⚠️ `list=orders&limit=1` ช้าเท่า limit=200 เป๊ะ (วัดแล้ว 4.15 vs 4.21 วิ)
            ⇒ ขอแถวเดียวไม่ได้ช่วยอะไร ต้นทุนอยู่ที่รอบไปกลับ D1 ไม่ใช่ขนาดข้อมูล */
      setSalesLoading(true)
      setSalesFailed(false)
      const salesSoon = fetch(`/api/web/core?list=orderfacets&from=${thaiDay(30)}&to=${thaiDay(0)}&warehouses=1`)
        .then((r) => r.json())
        .then((cRes) => {
          /* ⚠️ ไม่มีช่อง byWarehouse = ท่อรุ่นเก่า/ตอบไม่ครบ ⇒ ถือว่าล้ม (ขึ้น ?) ห้ามตกเป็น 0 */
          if (!Array.isArray(cRes?.byWarehouse)) throw new Error('ไม่มี byWarehouse')
          const all = cRes.byWarehouse.map((w: { code?: string; orders?: number; amount?: number }) =>
            ({ code: String(w.code ?? ''), orders: Number(w.orders) || 0, amount: Number(w.amount) || 0 }))
          setByWarehouse(all.filter((w: WarehouseSales) => w.code))
          setUnknownWh(all.find((w: WarehouseSales) => !w.code && (w.orders > 0 || w.amount > 0)) ?? null)
        })
        .catch(() => { setSalesFailed(true) /* ล้มก็แค่คอลัมน์นี้ ไม่ล้มทั้งจอ — แต่ต้องบอกว่าล้ม */ })
        .finally(() => setSalesLoading(false))

      const wRes = await fetch('/api/web/core?list=warehouses').then((r) => r.json())
      if (wRes?.error) throw new Error(wRes.error)
      /* 🔴 ตอบ 200 แต่ไม่มีช่อง warehouses = ยังไม่รู้ ไม่ใช่ "ร้านไม่มีคลังสักแห่ง"
         ⚠️ `skip` มาก่อนเสมอ — เป็นสถานะ "ทำต่อไม่ได้" ไม่ใช่ error (สัญญาฝั่งท่อ 6 ก.ย. 2569) */
      if (typeof wRes?.skip === 'string' && wRes.skip) throw new Error(SKIP + wRes.skip)
      if (!wRes || !('warehouses' in wRes)) throw new Error('เซิร์ฟเวอร์ตอบมาไม่ครบ (ไม่มีรายชื่อคลัง)')
      setRows(Array.isArray(wRes?.warehouses) ? wRes.warehouses : [])
      setNote(typeof wRes?.note === 'string' ? wRes.note : '')
      /* ⚠️ เช็คด้วย "มีค่าไหม" ไม่ใช่ "มีคีย์ไหม" — ท่อส่ง `valuesError: null` มาตอนปกติ */
      setValuesError(wRes?.valuesError ? String(wRes.valuesError) : '')
      setLoading(false) // ← ตารางขึ้นได้แล้ว ไม่ต้องรอยอดขาย
      // ⚠️ ต้อง await ไว้ท้ายสุด ไม่งั้นเป็น promise ลอย (กติกาเหล็กของโปรเจกต์)
      await salesSoon
    } catch (e) {
      setRows([])
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  /** ยอดขาย 30 วันของคลังนั้น — **จากคลังที่ผูกกับใบจริง** (ท่อเก็บ warehouse_code ของใบ)
   *
   *  🔴 **เดิมเดาจากชื่อช่องทางที่มีรหัสคลัง (เช่น "POS KLD")** — วัดจริง 17 ก.ย. 2569:
   *     ชื่อช่องทาง 30 วันล่าสุด **ไม่มีสักชื่อที่มีรหัส NEW/KLD/ANJ** ⇒ จอขึ้น KLD "0 ใบ · ฿0" · ANJ "0 ใบ · ฿0"
   *     ทั้งที่ของจริง KLD 73 ใบ ฿51,738 · ANJ 218 ใบ ฿59,289 (NEW 595 ใบ ฿574,983 · รวม 886 = ยอดทั้งช่วงพอดี)
   *     = ตัวเลขผิดที่หน้าตาปกติทุกประการ ซึ่งคอมเมนต์เดิมเตือนไว้แล้วว่าวันที่ชื่อเปลี่ยนจะพังเงียบ
   *  คลังที่ไม่อยู่ในรายการ = ช่วงนี้ไม่มีใบจริง (ผลรวมทุกแถวของท่อ = ยอดทั้งช่วง) ⇒ 0 เป็นค่าจริง */
  const statOf = (code: string) => {
    const hit = byWarehouse.find((w) => w.code.toUpperCase() === String(code).toUpperCase())
    return { orders: hit?.orders ?? 0, amount: hit?.amount ?? 0 }
  }

  const มี = (ค่า: unknown, คำ: string) => String(ค่า ?? '').toLowerCase().includes(คำ.trim().toLowerCase())
  const กรองแล้ว = rows
    .filter((r) => !q.trim() || มี(`${r.code} ${r.name}`, q))
    .filter((r) => !advCode.trim() || มี(r.code, advCode))
    .filter((r) => !advName.trim() || มี(r.name, advName))
  /* ↕️ หัว รหัส · ชื่อคลัง/สาขา กดเรียงแบบ ZORT (DOM /Warehouse/list 21 ต.ค. 2569: สองหัวนี้เป็นลิงก์เรียง)
     ท่อส่งคลังมาครบในคำขอเดียว ⇒ เรียงในเครื่องคือเรียงทั้งชุดจริง · ยังไม่กด = ลำดับเดิมของท่อ */
  const list = !เรียง ? กรองแล้ว : [...กรองแล้ว].sort((a, b) => (เรียง.dir === 'asc' ? 1 : -1)
    * String(เรียง.sort === 'code' ? a.code : a.name ?? '').localeCompare(String(เรียง.sort === 'code' ? b.code : b.name ?? ''), 'th'))
  /* 📄 แถบหน้าแบบ ZORT (โหมดเหมือน ZORT) — จำนวนต่อหน้าตัดแถวจริง ไม่ใช่ตัวเลือกประดับ */
  const หน้าละ = เหมือนZORT ? ต่อหน้า : Math.max(1, list.length)
  const จำนวนหน้า = Math.max(1, Math.ceil(list.length / หน้าละ))
  const หน้าปัจจุบัน = Math.min(หน้า, จำนวนหน้า - 1)
  const แถวที่เห็น = list.slice(หน้าปัจจุบัน * หน้าละ, (หน้าปัจจุบัน + 1) * หน้าละ)

  return (
    <div className="p-4 md:p-6">
      <PageHead
        title="คลังสินค้า/สาขา"
        /* 🔴 ดึงไม่ได้ **ห้ามเขียน "จำนวน 0 รายการ"** — หัวจอจะขัดกับกล่องแดงข้างล่างทันที
           และคนอ่านหัวจอก่อนเสมอ (เจอด้วยท่อปลอม 6 ก.ย. 2569) */
        summary={error ? (isSkip(error) ? 'ยังทำงานส่วนนี้ต่อไม่ได้ — ดูเหตุผลข้างล่าง' : 'ดึงข้อมูลไม่สำเร็จ — ดูรายละเอียดข้างล่าง') : loading && rows.length === 0 ? 'กำลังโหลด…' : `จำนวน ${fmtNum(rows.length)} รายการ` /* ⏳ ตรวจ2 ข้อ F (31 ธ.ค. c16): ระหว่างโหลดครั้งแรกเดิมขึ้น "จำนวน 0 รายการ" ชั่วครู่ = 0 ปลอม ⇒ ขึ้น "กำลังโหลด…" · 0 ขึ้นได้เฉพาะโหลดเสร็จแล้วว่างจริง */}
        actions={
          <>
            {/* 🔁 ปุ่ม "รีเฟรช" บนหัวจอเอาออก 16 ต.ค. 2569 — ZORT /Warehouse/list ไม่มี (ปุ่ม: นำเข้าไฟล์ · เพิ่มคลังสินค้า/สาขา · Export to Excel) */}
            {/* 🔴 **ถอดปุ่ม "นำเข้าไฟล์ (Excel)" ออก** (15 ก.ย. 2569)
                เดิมชี้ไป `?kind=product` ทั้งที่จอนี้แสดงคลัง/สาขา ไม่ใช่สินค้า
                ⇒ คนกดเพราะอยากนำเข้าคลัง/สาขา แต่ไปโผล่หน้านำเข้า**สินค้า** ซึ่งคอลัมน์คนละชุด
                ⇒ ปุ่มที่กดแล้วเกิดอะไรขึ้นจริงแต่ไม่ใช่สิ่งที่คนตั้งใจ **หลอกกว่าปุ่มที่กดแล้วเงียบ**
                ⇒ หน้านำเข้ายังไม่รับชนิดนี้ ⇒ ไม่มีปุ่ม (ฝั่งท่อกำชับ: ชนิดที่ยังไม่รับ อย่าให้ปุ่มโผล่) */}
            {เหมือนZORT && (
              <button type="button" disabled title="ยังนำเข้าคลังจากไฟล์ไม่ได้ — หน้านำเข้าของเรายังไม่รับชนิดนี้" className={`${HEAD_BTN_GHOST} cursor-not-allowed`}>นำเข้าไฟล์ (Excel)</button>
            )}
            <ZortPopupLink คีย์="warehouse-add" href="/core/branches/new" หน้าเต็ม>เพิ่มคลังสินค้า/สาขา</ZortPopupLink>
          </>
        }
      />

      {/* 📐 โหมดเหมือน ZORT: ระยะช่องค้นหาเดียวกับ SearchRow ร่วม (pt-1 mb-5) — ตารางเริ่มตำแหน่งเดียวกับ ZORT */}
      {เหมือนZORT ? (
        <>
          {/* 📐 โหมดเหมือน ZORT: แถวค้นหาตัวกลาง (แว่นขยาย · เว้นซ้าย 42) + ลิงก์ ค้นหาขั้นสูง แบบ /Warehouse/list */}
          <SearchRow value={q} onChange={setQ} onSubmit={() => {}} placeholder="พิมพ์คำค้นหา"
            advanced={<AdvancedSearchLink open={advOpen} onToggle={() => setAdvOpen((v) => !v)} />} />
          <AdvancedSearch
            open={advOpen}
            fields={[
              { label: 'รหัสคลัง/สาขา', kind: 'text', value: advCode, onChange: setAdvCode, placeholder: 'รหัสคลัง/สาขา', width: 160 },
              { label: 'ชื่อคลัง/สาขา', kind: 'text', value: advName, onChange: setAdvName, placeholder: 'ชื่อคลัง/สาขา', width: 200 },
              { label: 'แสดงคลังสินค้าที่ถูกลบ', kind: 'check', value: false, onChange: () => {}, ปิดไว้: คลังที่ถูกลบยังไม่รู้ },
            ]}
            onApply={() => {}}
            onClear={() => { setAdvCode(''); setAdvName('') }}
            canClear={!!(advCode || advName)}
            applyLabel="ค้นหา"
            clientFiltered="กรองในเบราว์เซอร์จากรายชื่อคลังทั้งหมดที่ท่อส่งมา (ครบทุกคลัง ไม่ได้กรองแค่หน้าที่เห็น) · พิมพ์แล้วตารางเปลี่ยนทันที"
            notAvailable={[{ what: 'แสดงคลังสินค้าที่ถูกลบ', why: คลังที่ถูกลบยังไม่รู้ }]}
          />
        </>
      ) : (
      <div className="mb-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ค้นหา"
          className="w-full max-w-[400px] h-10 text-[14px] text-[#3e3e3e] border border-[#adb5bd] rounded-[24px] px-4 py-2 outline-none focus:border-[#868e96]"
        />
      </div>
      )}

      {error && <ErrorBox title="ดึงรายชื่อคลังไม่ได้">{error}</ErrorBox>}
      {loading && rows.length === 0 && <LoadingState />}

      {!loading && !error && (
        <>
          {/* 📐 โหมดเหมือน ZORT — กล่องเดียวกับจอหมวดหมู่ (วัด DOM /Product/Categorylist · /Warehouse/list ผังเดียวกัน):
              กล่องขาว p-3 ขอบมน 6 มีเงา · Boon 16 #3e3e3e · บรรทัดเดียว "มูลค่าสินค้าคงเหลือ + เวลาคัด" คำอธิบายเข้า ⓘ
              ⚠️ ถ้าไม่รู้เวลาคัด หรือรอบคัดอ่านไม่สำเร็จ ยังขึ้นบนจอเหมือนเดิม (ห้ามซ่อน) */}
          {เหมือนZORT && valueCollectedAt && !valuesError ? (
            <div className="bg-white shadow rounded-[6px] pl-[12px] pr-4 py-[14px] mb-5 text-[16px] text-[#3e3e3e] flex items-center justify-between gap-3">
              <span>
              มูลค่าสินค้าคงเหลือ วันที่อัพเดทล่าสุด: {valueCollectedAt}{' '}
              <span className="zort-note-inline text-gray-400 cursor-help text-[14px]"
                title="มูลค่าสินค้าคงเหลือรายคลังคัดมาจากจอ ZORT ไม่ใช่คิดจากคลังเงา (เวลาไทย) · ตัวคัดวิ่งทุกชั่วโมง ⇒ ซื้อของเข้าหรือโอนของระหว่างรอบ เลขจะเก่ากว่าจอ ZORT เล็กน้อยเสมอ">ⓘ</span>
              {/* โหมดเหมือน ZORT: คำเตือนอยู่บรรทัดเดียวกัน (ไม่ดันกล่องสูงขึ้น — แบบ block ทำให้ทั้งตารางเลื่อนลง พิกเซล 17.9 → 25.1 บน preview 7a9a0004)
                  · ข้อเท็จจริงหลัก (ค้างกี่ชม.) ยังเห็นบนจอ · รอบปกติและผลที่ตามมาอยู่ใน title (27 ธ.ค.) */}
              {คัดค้าง && (
                /* ส้มอนุมัติ 27 ธ.ค. (แนวป้าย PEAK 869efaf9): บนจอคงข้อเท็จจริงหลัก "ค้างกี่ชม." · คำอธิบายรอบปกติย้ายไป title · ห้ามซ่อนป้ายทั้งอัน */
                <span className="text-[13px] text-amber-800 ml-2 cursor-help" title="ปกติคัดทุกชั่วโมง · รอบคัดหลังจากนั้นไม่เข้ามา ⇒ มูลค่าอาจต่างจากจอ ZORT ตอนนี้มาก">
                  ⚠️ ค้าง {Math.floor(อายุคัดชม as number).toLocaleString('th-TH')} ชม.
                </span>
              )}
              </span>
              {/* ZORT มีปุ่ม "อัพเดท" (สั่งให้ ZORT คำนวณมูลค่าใหม่) — ของเราสั่ง ZORT ไม่ได้ ⇒ สีเทาพร้อมเหตุ ไม่ใช่ปุ่มหลอก */}
              {/* 📏 ZORT (ภาพ 21.png ตรวจ2 27 ธ.ค.): กรอบ 75×28 มุม 4 · ไอคอนลูกศรวนคู่ 13px · Kanit 14 สีเข้ม
                  ปุ่มนี้ยังกดไม่ได้ ⇒ หน้าตาเท่าของ ZORT แต่บอกเหตุด้วย title + เคอร์เซอร์ห้าม + aria-disabled (แนวเดียวกับแท็บปิดที่ CEO รับ 20:26) */}
              <span role="button" aria-disabled="true" title="ยังทำไม่ได้ — สั่งให้ ZORT คำนวณมูลค่าใหม่ต้องกดที่ ZORT · ของเรารอรอบคัดถัดไป (ทุกชั่วโมง)"
                className="relative -top-[2px] left-[4px] inline-flex items-center gap-[6px] bg-white border border-[#ced4da] rounded-[4px] pl-[12px] pr-[8px] h-[28px] text-[12px] font-normal font-['Kanit',sans-serif] text-[#3e3e3e] cursor-not-allowed shrink-0">
                <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M13.6 6.6A5.6 5.6 0 0 0 3.1 4.4" /><path d="M2.4 9.4a5.6 5.6 0 0 0 10.5 2.2" /><path d="M13.7 1.8v4.8H8.9" /><path d="M2.3 14.2V9.4h4.8" /></svg>
                อัพเดท
              </span>
            </div>
          ) : (
          <div className="bg-gray-50 border border-gray-200 rounded-md px-3.5 py-2.5 mb-3 text-[12.5px] text-gray-700">
            {/* 🕰 **คำเดิมตรงนี้กลายเป็นเท็จแล้ว — แก้ 15 ก.ย. 2569**
                เคยเขียนว่า "ยังไม่ได้ดึงมา · คลังเงายังไม่ได้แยกตามคลัง"
                ตอนนี้ท่อส่ง `stockValue` · `movedAt` · `valueCollectedAt` ครบทั้ง 3 คลังแล้ว
                (ตัวคัดบน g1 อ่านจากจอ ZORT ทุกชั่วโมง — ไม่ใช่คิดจากคลังเงา)
                ⚠️ คำเตือนที่หมดอายุอันตรายกว่าไม่มีคำเตือน: คนอ่านจะเลี่ยงตัวเลขที่ใช้ได้จริง
                ⚠️ และเลขนี้ **ห้ามแสดงลอย ๆ ไม่มีเวลา** — มูลค่าขยับทั้งวัน
                   (วัดเอง 15 ก.ย.: 11:0x อ่านได้ 16,306,984.11 · 12:4x ท่อคัดได้ 16,305,522.84) */}
            มูลค่าสินค้าคงเหลือรายคลัง <b>คัดมาจากจอ ZORT</b> ไม่ใช่คิดจากคลังเงา
            {valueCollectedAt
              ? <> · <b>คัดล่าสุด {valueCollectedAt} (เวลาไทย)</b></>
              : <> · <b className="text-amber-700">ยังไม่รู้ว่าคัดเมื่อไหร่</b> — ท่อไม่ได้บอกเวลา</>}
            {' '}· ตัวคัดวิ่งทุกชั่วโมง ⇒ ซื้อของเข้าหรือโอนของระหว่างรอบ เลขจะเก่ากว่าจอ ZORT เล็กน้อยเสมอ
            {คำเตือนคัดค้าง}
            {valuesError && (
              <span className="block mt-1 text-amber-900">
                ⚠️ <b>รอบคัดล่าสุดอ่านมูลค่าไม่สำเร็จ</b> ({String(valuesError)})
                {' '}⇒ ตัวเลขที่เห็นอาจเป็นของรอบก่อน หรือไม่มีเลย — <b>ไม่ใช่ว่าคลังไม่มีของ</b>
              </span>
            )}
          </div>
          )}

          {/* คำอธิบาย ? สีแดง — เดิมอยู่แค่ใน title ซึ่งมือถือไม่มี hover (ใบ 12:59 กวาดทั้งคลาส)
              โชว์เฉพาะตอนที่ ? โผล่จริง · เขียนบนจอตรง ๆ ว่าไม่ใช่ "ไม่มียอด" */}
          {salesFailed && (
            <p className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2 mb-2 leading-snug">
              🔴 ดึงยอดขาย 30 วันไม่สำเร็จ — ช่องที่ขึ้น <span className="font-semibold text-red-600">?</span> คือยังไม่รู้ยอด <b>ไม่ใช่ว่าไม่มียอด</b>
            </p>
          )}
          <TableWrap ล้นได้={เหมือนZORT} แถว38>
            {/* 📏 โหมด ZORT: th วัดจาก /Warehouse/list ที่ 1440 (30 พ.ย.) · แถวสูง 38 · หัวไม่มีเส้นใต้
                · ภาพ ZORT z35 (28 ธ.ค.): แถวห่าง 38 (344/382/420/458) แต่ TableWrap บังคับ 41.3 ชนะ h-[38px] ของตาราง ⇒ ส่ง แถว38 */}
            <table className={`w-full min-w-[820px] ${เหมือนZORT ? '[&_tbody_tr]:h-[38px]' : ''}`}>
              {/* c8 1 ม.ค. (ตัวปิด c2c): ZORT ตารางยืดตามข้อความ ⇒ ช่อง # ถูก ••••• ดันกว้าง ~72 · เคลื่อนไหวล่าสุดแคบลงเท่ากัน (วัดหมึกหัวตาราง+แถว s2200/z35) */}
              <thead className={เหมือนZORT ? 'bg-white' : 'bg-white border-b border-gray-200'}>
                <tr>
                  <th className={`${TH_NO} ${เหมือนZORT ? '!text-center !pl-[5px]' : ''}`} style={{ width: เหมือนZORT ? 72 : 44 }}>#</th>
                  <th className={TH} style={เหมือนZORT ? { width: 119 } : undefined}><SortHead label="รหัส" field="code" firstDir="asc" current={เรียง} supported={rows.length > 0} onSort={setเรียง} fallbackTitle="กำลังโหลดรายชื่อคลัง" /></th>
                  <th className={TH} style={เหมือนZORT ? { width: 382 } : undefined}><SortHead label="ชื่อคลัง/สาขา" field="name" firstDir="asc" current={เรียง} supported={rows.length > 0} onSort={setเรียง} fallbackTitle="กำลังโหลดรายชื่อคลัง" /></th>
                  <th className={TH} style={เหมือนZORT ? { width: 120 } : undefined}>ประเภท</th>
                  <th className={THR} style={เหมือนZORT ? { width: 238 } : undefined}>มูลค่าสินค้าคงเหลือ</th>
                  {/* ✅ ท่อส่งข้อมูลช่องนี้แล้ว 15 ก.ย. 2569 (`movedAt`)
                      🔴 **คำเดิมตรงนี้เดาสาเหตุของสี — แก้แล้ว**
                         เคยเขียนว่า "ZORT ขึ้นแดงเมื่อคลังนั้นไม่ขยับนาน"
                         อ่านสีจาก DOM จริงแล้วพบว่า **แยกสาเหตุไม่ออก**:
                         NEW (วันนี้) เทา rgb(62,62,62) · KLD (3 สัปดาห์) เทา · **ANJ แดง rgb(242,87,87)**
                         แต่ ANJ เป็นทั้งแถวที่เก่าสุด **และ** แถวที่มูลค่าเป็น 0 ⇒ มีแดงแถวเดียว
                         ⇒ เกณฑ์อาจเป็น "เก่าเกิน N วัน" หรือ "คลังไม่มีของ" ก็ได้
                      ⇒ **ยังไม่ทำสีคอลัมน์นี้** · ตั้งเกณฑ์วันเองแล้วจะเป็นการเดาที่ดูเหมือนลอกมา
                         ต้องรอเจอคลังที่สี่ (เก่านาน แต่มีของ) หรือถามฝั่ง ZORT ก่อน */}
                  <th className={`${TH} ${เหมือนZORT ? '!text-center' : ''}`} style={เหมือนZORT ? { width: 202 } : undefined}>เคลื่อนไหวล่าสุด</th>
                  <th className={TH} style={{ width: เหมือนZORT ? 47 : 40 }}></th>
                  {/* 🔵 **สองคอลัมน์นี้ ZORT ไม่มี — เราเพิ่มเอง** (ตกลงกับฝั่งท่อ 4 ก.ย. 2569)
                      เหตุผลที่เก็บไว้: กฎ "เหมือน ZORT 100%" มีไว้กันคนใช้ต้องเรียนใหม่
                      ⇒ อันตรายคือ**ย้ายของเดิม** ไม่ใช่**เพิ่มของใหม่ต่อท้ายแถว**
                      ⚠️ แต่ต้องติดป้ายว่าเป็นของที่เราเพิ่ม ไม่งั้นรอบหน้าคนไล่เทียบกับภาพ ZORT
                         จะนึกว่าตัวเองอ่านภาพผิด แล้วเสียเวลาไล่หาสิ่งที่ไม่มีอยู่ */}
                  {/* สองคอลัมน์นี้มาจากคลังที่ผูกกับใบจริงแล้ว (เดิมเดาจากชื่อช่องทาง ติดป้าย ≈ ไว้ — ถอดป้ายแล้ว) */}
                  {!เหมือนZORT && <th className={THR}>
                    บิล 30 วัน
                    <span className="ml-1 text-[10px] font-normal text-blue-500" title="คอลัมน์นี้ ZORT ไม่มี — เราเพิ่มเอง">+เรา</span>
                  </th>}
                  {!เหมือนZORT && <th className={THR}>
                    ยอดขาย 30 วัน
                    <span className="ml-1 text-[10px] font-normal text-blue-500" title="คอลัมน์นี้ ZORT ไม่มี — เราเพิ่มเอง">+เรา</span>
                  </th>}
                </tr>
              </thead>
              <tbody>
                {list.length === 0 && (
                  <EmptyState cols={9} icon="🏬" title={q ? 'ไม่พบคลังที่ค้นหา' : 'ยังไม่มีคลังสินค้า'}
                    detail="คลังสินค้าดึงมาจาก ZORT — เพิ่มคลังที่ ZORT แล้วรอบซิงก์ถัดไปจะเข้ามาเอง" />
                )}
                {แถวที่เห็น.map((w, i) => {
                  const s = statOf(w.code)
                  return (
                    <tr key={w.code} className="border-b border-[#e8ecf8] last:border-0 hover:bg-[#eef1fa]">
                      <td className={`${TD_NO} ${เหมือนZORT ? '!text-center !pl-[5px]' : ''}`}>{หน้าปัจจุบัน * หน้าละ + i + 1}</td>
                      <td className={`${TD} font-medium whitespace-nowrap ${ปิดใช้(w) ? '' : 'text-gray-700'}`} style={ปิดใช้(w) ? { color: '#f25757' } : undefined} title={ปิดใช้(w) ? 'คลังนี้ปิดใช้งานใน ZORT' : undefined}>{w.code}</td>
                      {/* 🔗 ทางเข้าจอรายละเอียด — ZORT มี `/Warehouse/Details?wid=` ของเราเพิ่งทำ 5 ต.ค. 2569
                             ก่อนหน้านี้แถวนี้เป็น **ทางตัน** กดแล้วไม่ไปไหน (ใบเทียบ ZORT ข้อ 13)
                          ⚠️ ของเราใช้ **รหัสคลัง** เป็นกุญแจ ไม่ใช่ `wid` ตัวเลขของ ZORT
                             เพราะท่อส่ง `code` มา ไม่ได้ส่ง id ของ ZORT (ช่อง `id` อยู่ใน zortFields แต่ท่อไม่ส่งต่อ) */}
                      <td className={TD}>
                        <Link href={`/core/branches/${encodeURIComponent(w.code)}`}
                          className={ROW_LINK} style={ปิดใช้(w) ? { color: '#f25757' } : undefined}>{w.name || w.code}</Link>
                      </td>
                      <td className={TD}>
                        {/* 31 ธ.ค. c10 (คุณ1 ตัดสิน): เดิมพิมพ์ "ทั่วไป" ตายตัวทุกแถว = ข้อมูลปลอม · ZORT GetWarehouses ไม่ส่งประเภทคลัง ⇒ "—" (ตรงหน้าแก้ไขแถว 112) */}<span className="text-gray-600" title="ZORT ไม่ส่งประเภทคลังมาให้">—</span>
                        {/* ⚠️ ธงนี้มาจากเซิร์ฟเวอร์ ไม่ได้เดาจากรหัส — โกดังเปิดบิลขายไม่ได้ */}
                        <span className={`${เหมือนZORT ? 'zort-note-inline ' : ''}ml-1.5 text-[10px] rounded px-1.5 py-0.5 ${
                          w.isPos ? 'text-emerald-800 bg-emerald-100' : 'text-gray-600 bg-gray-100'
                        }`}>
                          {w.isPos ? 'จุดขาย' : 'โกดัง — เปิดบิลไม่ได้'}
                        </span>
                      </td>
                      {/* 🔴 **แก้คำอธิบายที่เคยผิด (4 ก.ย. 2569)** — เคยเขียนว่า
                          "ZORT ไม่เปิดให้ดึงสต็อกแยกตามคลัง" ⇒ อ่านแล้วเข้าใจว่า **ทำไม่ได้**
                          แต่พอเปิดภาพจอจริง (`zort-ui/25-zort-คลังสินค้า-สาขา.jpg`)
                          **ZORT มีตัวเลขนี้อยู่ครบทั้ง 3 คลัง** (โกดัง 16,456,971.3 · KLD 1,562.32 · ANJ 0)
                          ⇒ ของจริงคือ **API ไม่ส่งมา** ไม่ใช่ **ZORT ไม่มี** — คนละเรื่องกัน
                             และแปลว่าคัดตัวเลขมาด้วยมือได้ (ท่าเดียวกับต้นทุนเฉลี่ย 42 หมวด)
                          ⇒ **นี่คือ ⏳ ยังไม่ได้ทำ ไม่ใช่ ❌ ทำไม่ได้** ห้ามเขียนสลับกันอีก */}
                      {/* 🎨 **สีอ่านมาจาก DOM ของ ZORT จริง 15 ก.ย. 2569 ไม่ได้เลือกเอง**
                          มูลค่า > 0 ⇒ เขียว rgb(19,175,130) · **มูลค่า = 0 ⇒ แดง rgb(242,87,87)**
                          (NEW 16.3 ล้าน เขียว · KLD 1,562.32 เขียว · ANJ 0 แดง)
                          ⇒ สีบอกว่า "คลังนี้ไม่มีของ" ไม่ใช่ของตกแต่ง
                          🔴 และ 0 ที่นี่ **เป็นค่าจริง** ไม่ใช่ "ไม่รู้" — ANJ ว่างจริง
                             ของที่ไม่รู้คือ `null` ซึ่งขึ้น "—" ต่างหาก (สามสถานะ) */}
                      <td className={TDR}>
                        {typeof w.stockValue === 'number'
                          /* 🔄 วัดซ้ำ 19 ต.ค. 2569: ZORT **เปลี่ยนแล้ว** — มูลค่า 0 ของ ANJ เป็น green-500 rgb(19,175,130) (เดิม 15 ก.ย. เป็นแดง)
                             ตอนนี้ ZORT ระบายแดง red-400 ที่ **รหัส/ชื่อ/วันเคลื่อนไหว** ของแถว ANJ แทน (ยังไม่รู้เกณฑ์ ⇒ ไม่เดา)
                             ⇒ โหมดเหมือน ZORT ใช้สีปัจจุบันของเขา · นอกโหมดคงแดงไว้ (บอกว่าคลังไม่มีของ) */
                          ? <span data-zone="ค่าข้อมูลสด" className={เหมือนZORT ? 'font-bold' : undefined} style={{ color: w.stockValue === 0 && !เหมือนZORT ? '#f25757' : '#13af82' }}>{fmtMoney(w.stockValue)}</span>
                          : <span className="text-gray-300" title="ท่อยังไม่เคยคัดมูลค่าของคลังนี้ — ไม่ใช่ว่าคลังไม่มีของ (คลังที่ไม่มีของจะขึ้นเลข 0 สีแดง)">—</span>}
                      </td>
                      <td className={`${TD} ${เหมือนZORT ? '!text-center' : ''}`} style={ปิดใช้(w) ? { color: '#f25757' } : undefined}>
                        {w.movedAt
                          /* ⚠️ **ห้ามตัด 10 ตัวแรกก่อนส่งเข้า thaiDate** — ค่านี้มีโซน `+07:00` ติดมา
                             thaiDate อ่านโซนเองได้ถูกอยู่แล้ว · การตัดทิ้งไปก่อนแปลว่าถ้าท่อเปลี่ยนไปส่งแบบ UTC
                             วันบนจอจะเพี้ยนหนึ่งวันโดยไม่มีอะไรฟ้อง (18 ก.ย. 2569 — เจอท่านี้พังจริงแล้ว 3 จอ) */
                          /* 🕐 ZORT เขียนวันพร้อมเวลา `15 ต.ค. 2569 22:48` (อ่าน /Warehouse/list 16 ต.ค. 2569) ⇒ ใส่เวลาให้ตรง
                             ใช้ตัวแปลงกลาง (อ่านโซน +07:00 / UTC ได้ถูก) — ไม่ตัดสตริงเอง */
                          ? <span data-zone="ค่าข้อมูลสด">{thaiDateTime(String(w.movedAt))}</span>
                          : <span className="text-gray-300" title="ท่อยังไม่ได้ส่งวันเคลื่อนไหวของคลังนี้มา">—</span>}
                      </td>
                      {/* ⚠️ ระหว่างรอ ห้ามโชว์ 0 — 0 แปลว่า "ขายไม่ได้เลย" ซึ่งคนละเรื่องกับ "ยังไม่รู้" */}
                      <td className={`${TD} ${เหมือนZORT ? 'text-left' : 'text-right'}`}>{/* ZORT ⋮ ชิดซ้ายช่อง x1380 (ภาพ 21.png ตรวจ2 27 ธ.ค.) เดิมชิดขวาได้ 1388 */}
                        <RowMenu กว้าง={160} จุดหนา
                          items={[
                            /* โหมด ZORT: เมนู ⋮ แถวคลังของ ZORT (ภาพส้ม x_t2b/whmenu_1 21 ธ.ค. 2569) 3 กลุ่ม
                               ดูภาพรวม | โอนสินค้าเข้า · โอนสินค้าออก · โอนสินค้าออกทั้งหมด | แก้ไข · ลบ
                               ตัวที่ทำไม่ได้เป็นสีเทาพร้อมเหตุ · โอนเข้า/ออก พาไปจอสร้างใบโอน (จอนั้นไม่เขียนเอง) */
                            ...(เหมือนZORT ? [
                              { label: 'ดูภาพรวม', disabled: 'ยังไม่มีภาพรวมรายคลัง — ZORT เมินตัวกรองคลัง (ตรวจ 10 ก.ย. 2569) เลขที่ได้จะเป็นของทั้งร้าน' },
                              /* 31 ธ.ค. c10 (คุณ1 อนุมัติ): ส่งคลังของแถวตามทิศ — โอนเข้า = ปลายทาง (to) · โอนออก = ต้นทาง (from) · หน้าใบโอนเลือกให้เฉพาะรหัสที่มีจริง */
                              { sep: true, label: 'โอนสินค้าเข้า', onClick: () => { window.location.href = `/core/transfers/new?to=${encodeURIComponent(w.code)}` } },
                              { label: 'โอนสินค้าออก', onClick: () => { window.location.href = `/core/transfers/new?from=${encodeURIComponent(w.code)}` } },
                              { label: 'โอนสินค้าออกทั้งหมด', disabled: 'ยังทำไม่ได้ — โอนทั้งคลังต้องเขียนกลับ ZORT ทีละหลายพันรายการ ทำที่ ZORT' },
                              /* 31 ธ.ค. c10 (ตรวจ2): แก้ไข เดิมกดไม่ได้ ⇒ พาไปจอแก้ไขคลังของแถวนี้ (แถว 112 · จอนั้นช่องปิดหมด + เตือนว่าแก้ที่ ZORT ไม่ส่งอะไรเข้า ZORT) */
                              { sep: true, label: 'แก้ไข', onClick: () => { window.location.href = `/core/branches/${encodeURIComponent(w.code)}/edit` } },
                              { label: 'ลบ', disabled: 'ยังทำไม่ได้ — ลบคลังต้องทำที่ ZORT (ย้อนไม่ได้)' },
                            ] : []),
                            { sep: เหมือนZORT, label: 'คัดลอกรหัสคลัง', onClick: () => { navigator.clipboard?.writeText(w.code).catch(() => {}) } },
                            ...(w.isPos ? [{ label: 'เปิดจอขายหน้าร้าน', onClick: () => { window.location.href = '/core/pos' } }] : []),
                          ]}
                        />
                      </td>
                      {!เหมือนZORT && <td className={TDR}>{salesLoading ? <span className="text-gray-300" title="กำลังโหลดยอดขาย 30 วัน">…</span>
                        : salesFailed ? <span className="text-red-500" title="ดึงยอดขาย 30 วันไม่สำเร็จ — ไม่ใช่ว่าไม่มียอด">?</span>
                        : fmtNum(s.orders)}</td>}
                      {!เหมือนZORT && <td className={TDR}>{salesLoading ? <span className="text-gray-300" title="กำลังโหลดยอดขาย 30 วัน">…</span>
                        : salesFailed ? <span className="text-red-500" title="ดึงยอดขาย 30 วันไม่สำเร็จ — ไม่ใช่ว่าไม่มียอด">?</span>
                        : fmtMoney(s.amount)}</td>}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableWrap>

          {/* 📤 ผัง ZORT /Warehouse/list: "Export to Excel" ใต้ตาราง (เดิมจอนี้ไม่มีปุ่มส่งออกเลย · เพิ่ม 16 ต.ค. 2569)
              ⚠️ ส่งออกจากแถวที่ดึงมาแล้วทั้งชุด (ท่อส่งคลังมาครบในคำขอเดียว) · มูลค่าที่ยังไม่เคยคัด = เว้นว่าง ห้ามเป็น 0 */}
          {/* 📐 โหมดเหมือน ZORT: แถบหน้า [1] ซ้าย · จำนวน N รายการ | จำนวนต่อหน้า ขวา — ก่อนปุ่ม Export (ภาพ /Warehouse/list 21 ต.ค. 2569) */}
          {เหมือนZORT && (
            <div className="mt-[20px] flex items-center justify-between gap-3">{/* ภาพ ZORT z35 (28 ธ.ค.): แถบหน้าห่างตาราง 20 · ปุ่มเลขหน้า/กล่องเลือกสูง 28 · ปุ่ม 25 · ตัวหนังสือ 15 */}
              <div className="flex items-center gap-1">
                {Array.from({ length: จำนวนหน้า }, (_, p) => (
                  <button key={p} type="button" onClick={() => setหน้า(p)} aria-current={p === หน้าปัจจุบัน ? 'page' : undefined}
                    className={`min-w-[25px] h-[28px] px-[7px] text-[14px] rounded border ${p === หน้าปัจจุบัน ? 'bg-[#e9ecef] border-[#adb5bd] text-[#3e3e3e]' : 'bg-white border-[#ccc] text-[#337ab7] hover:bg-gray-50'}`}>
                    {p + 1}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-[15px] text-[#868e96]">
                จำนวน {list.length.toLocaleString('th-TH')} รายการ | จำนวนต่อหน้า
                <select value={ต่อหน้า} onChange={(e) => { setต่อหน้า(Number(e.target.value)); setหน้า(0) }}
                  aria-label="จำนวนต่อหน้า" className="h-[28px] border border-[#ccc] rounded px-2 text-[14px] text-[#3e3e3e] bg-white">
                  {[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            </div>
          )}
          <div className={`${เหมือนZORT ? 'mt-[24px]' : 'mt-3'} flex items-center gap-2`}>{/* ZORT: Export ห่างแถบเลขหน้า (วัดภาพ 30 พ.ย. · z35 28 ธ.ค.: แถบหน้าเตี้ยลง 6 ⇒ 24 ให้ปุ่มอยู่ y530 เท่าเดิม) */}
            <ExportButton
              disabled={loading || rows.length === 0}
              label="📗 Export to Excel"
              spec={{
                filename: 'คลังสินค้า-สาขา',
                title: 'คลังสินค้า/สาขา',
                scope: 'ทุกคลัง',
                fetchPage: async (off) => ({ rows: off === 0 ? rows : [], total: rows.length }),
                header: ['รหัส', 'ชื่อคลัง/สาขา', 'จุดขาย', 'มูลค่าสินค้าคงเหลือ', 'เวลาที่คัดมูลค่า (เวลาไทย)', 'เคลื่อนไหวล่าสุด'],
                toRow: (w: Warehouse) => [
                  w.code, w.name || null,
                  w.isPos === undefined ? null : (w.isPos ? 'ใช่' : 'ไม่ใช่ (โกดัง)'),
                  typeof w.stockValue === 'number' ? w.stockValue : null,
                  (() => { const d = parseUtc(w.valueCollectedAt); return d ? thaiDayTime(d) : null })(),
                  w.movedAt ? thaiDateTime(w.movedAt) : null,
                ],
              }}
            />
          </div>

          {/* ➕ เสริมของ GUCUT (CEO ตัดสิน 30 พ.ย. 12:27 ข้อ ค): ยอด 30 วันรายคลังย้ายออกจากตาราง ⇒ ตารางเหมือน ZORT เป๊ะ
                แต่ตัวเลขยังเห็นทันทีโดยไม่ต้องกด · วางในช่องว่างระหว่าง Export กับท้ายหน้า (ZORT ว่าง 64px) ⇒ margin ลบเท่าความสูง ท้ายหน้าไม่เลื่อน
                data-zone = ต่างโดยตั้งใจ (ลงรายการแล้ว) */}
          {/* 1 ม.ค. 2570 คุณ1-ZORT ตัดสิน (วัด3 ตาตก: ZORT ไม่มีบล็อกนี้): โหมด ZORT พับไว้หลังปุ่ม ⓘ กดเปิดดูได้ครบ ตัวเลขเดิม · ดึงยอดไม่สำเร็จ = กางไว้ให้เห็นเลย (คำเตือนห้ามพับ) · โหมดอื่นไม่ขึ้นบล็อกนี้เหมือนเดิม */}
          {เหมือนZORT && (
            <div className={`mt-[8px] ${unknownWh ? "mb-2" : "-mb-[30px]"} min-h-[44px]`}>{/* คงช่องว่างเดิมของบล็อก (ZORT ว่างตรงนี้ 64px) ⇒ ท้ายจอไม่ขยับขึ้น 23px */}
            <ZortLookFold tone="gray" ซ่อนได้={!salesFailed} เปิดไว้={!!salesFailed} สรุป={salesFailed ? <span className="text-red-600">⚠️ เสริมของ GUCUT: ดึงยอดขาย 30 วันรายคลังไม่สำเร็จ</span> : 'ⓘ เสริมของ GUCUT: ยอด 30 วันรายคลัง (ZORT ไม่มี)'}>
            <div data-zone="เสริมของ GUCUT: ยอด 30 วันรายคลัง" className="text-[11.5px] text-gray-600">{/* margin ลบเฉพาะตอนไม่มีคำเตือนคลังที่ไม่รู้จัก — มีคำเตือนต้องเห็นครบ ไม่ทับ (ผู้ตรวจ GPT ชี้ 13:09) */}
              <table className="border-collapse">
                <thead><tr className="text-gray-500">
                  <th className="font-normal text-left pr-3">เสริมของ GUCUT: ยอด 30 วันรายคลัง <span className="text-[10px] text-blue-500" title="ZORT ไม่มี — เราเพิ่มเอง">+เรา</span></th>
                  {list.map((w) => <th key={w.code} className="font-normal text-right px-3">{w.code}</th>)}
                </tr></thead>
                <tbody><tr>
                  <td className="pr-3 text-gray-500">บิล · ยอดขาย</td>
                  {list.map((w) => { const st = statOf(w.code); return (
                    <td key={w.code} className="text-right px-3 whitespace-nowrap">{salesLoading ? '…' : salesFailed ? <span className="text-red-500" title="ดึงยอดขาย 30 วันไม่สำเร็จ — ไม่ใช่ว่าไม่มียอด">?</span> : <>{fmtNum(st.orders)} · {fmtMoney(st.amount)}</>}</td>
                  ) })}
                </tr></tbody>
              </table>
            </div>
            </ZortLookFold>
            </div>
          )}

          {/* 📐 โหมดเหมือน ZORT: หมายเหตุใต้ตารางพับไว้ · ถ้ามีใบที่ยังไม่รู้คลัง บรรทัดสรุปบอกเลย (คำเตือนจริงห้ามซ่อน) */}
          <ZortFoldIf tone="gray" ซ่อนได้={!unknownWh} พับ={เหมือนZORT} สรุป={<>หมายเหตุคลัง · บิล/ยอดขาย 30 วันนับอย่างไร{unknownWh ? <> · <b className="text-amber-800">⚠️ มีใบที่ยังไม่รู้คลัง {fmtNum(unknownWh.orders)} ใบ</b></> : null}</>}>
          <p className="text-[12.5px] text-gray-500 mt-2 leading-relaxed">
            {note || 'คลังสินค้าดึงมาจาก ZORT ทั้งหมด'} ·
            {/* ⚠️ ข้อความของท่อ (note) บอกว่าโกดัง "ไม่มียอดขาย" — หมายถึงขายหน้าร้าน (POS) ไม่ได้
                แต่คอลัมน์นี้นับใบที่ **ตัดของจากคลังนั้น** รวมออนไลน์ ⇒ โกดังจึงมียอด · ต้องเขียนบอก ไม่งั้นสองประโยคขัดกัน */}
            {' '}บิล/ยอดขาย 30 วัน นับจากใบขายที่ตัดของจากคลังนั้นจริง (รวมทุกช่องทาง ทั้งสองร้าน — โกดังจึงมียอดจากออเดอร์ออนไลน์ แม้ขายหน้าร้านไม่ได้) ·
            {unknownWh && <> <b className="text-amber-800">มีใบที่ยังไม่รู้คลัง {fmtNum(unknownWh.orders)} ใบ {fmtMoney(unknownWh.amount)}</b> (ไม่ได้นับในคลังใด) ·</>}
            <b> โกดังไม่ใช่จุดขาย</b> จึงไม่มีให้เลือกในจอขายหน้าร้านและไม่มียอดขาย —
            เป็นความตั้งใจ ไม่ใช่ข้อมูลตกหล่น
          </p>
          </ZortFoldIf>
        </>
      )}
    </div>
  )
}
