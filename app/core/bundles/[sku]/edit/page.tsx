'use client'
// แก้ชุดสินค้าใน ZORT — งาน t_mu1w2rth
// GET  /api/core?zortbundle=<sku> → หา id และค่าปัจจุบันจาก ZORT
// POST /api/core?updatebundle=1   → Bundle/UpdateBundle?id=
//
// 🔴 ท่อเทียบ id+sku และค่าก่อนแก้กับ GetBundleDetail สดก่อน POST
//    ถ้ามีคนแก้ระหว่างเปิดจอกับกดยืนยันจะหยุด ไม่เขียนทับเงียบ ๆ
// 🔴🔴 **แต่ไม่ครอบทุกช่อง** — ด่าน before เทียบแค่ `name` กับ `price` **ไม่เทียบ vat**
//      (ฝั่งท่อวัดแล้วบอกมาเอง 12 ต.ค. 2569 · คำเดิมที่เขียนว่า "ทุกช่อง" เป็นเท็จ)
//      ⇒ จอ **ห้ามเขียนให้คนเข้าใจว่า vat ถูกป้องกัน**
//      🔑 และห้ามจำเอง — ท่อส่ง `vatมีด่านกันเขียนทับ` มาให้อ่านจากค่า
//         ถ้าท่อไม่ส่งช่องนี้ ⇒ ขึ้นว่า **"ท่อไม่ได้บอก"** ไม่ใช่เดาว่าป้องกันอยู่
// ⚠️ เอกสาร V4 ของ UpdateBundle มีแค่ name · sellprice · sell_vat_status ไม่มี list
//    จอนี้จึงไม่สร้างช่องแก้ส่วนประกอบที่ API ไม่รองรับ
import { เลขหรือไม่รู้ } from '@/lib/format'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { PageHead, WriteResult } from '@/components/zort'
import type { WriteResp } from '@/components/zort'
import PillSend from '@/components/ui/PillSend'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface ZortBundle {
  id: number
  sku: string
  name: string
  sellprice: string | number | null
  sell_vat_status: string | number | null
  active: boolean | null
  /** ท่อขึ้น 18 ธ.ค. (b28ac8c7) ส่งที่ระดับบน · `null` = ZORT ว่างจริง · `undefined` = ท่อเก่า (ไม่รู้) — ดูอย่างเดียว */
  unittext?: string | null
  barcode?: string | null
}
/** คำตอบของ `?zortbundle=` — **วัดจากของจริงแล้ว ไม่ใช่เดาจากจดหมาย** (12 ต.ค. 2569)
 *  วัดซ้ำ: `python3 -c` ยิง `gucut.com/api/core?zortbundle=00023-24NW` พร้อมหัว `x-admin-key`
 *  🔴 ของจริงตอบ **แบน** และ **ไม่มีช่อง `bundle`**:
 *     ok · found · sku · id · warehousecode · summaryKeys · summaryStock · detailStock · detail
 *     ⇒ `summaryKeys` คือ **ชื่อช่อง** ที่ ZORT มี ไม่ใช่ค่า ⇒ กรอกฟอร์มยังไม่ได้
 *  🔴 ช่อง `bundle` มีอยู่ที่เดียวในโลก: `scripts/fake-pipe.mjs` ⇒ จอรุ่นแรกเชื่อท่อปลอม
 *     แล้วขึ้นว่า "ZORT ไม่พบชุดรหัสนี้" ทั้งที่ของจริงตอบ `found:true id:804372`
 *     (ใบ: จอที่เขียนจากสัญญาในจดหมายต้องยิงก่อนเชื่อ)
 *  ⇒ อ่านค่าจาก `d.bundle ?? d` เพื่อให้ **ทำงานทันทีที่ท่อเริ่มส่งค่ามา** ไม่ต้องแก้จออีก */
interface ProbeResp extends Partial<ZortBundle> {
  ok?: boolean
  found?: boolean
  /** ท่อบอกว่าด่านกันเขียนทับคาบเกี่ยวครอบช่อง vat หรือไม่ — `undefined` = ท่อไม่ได้บอก */
  'vatมีด่านกันเขียนทับ'?: boolean
  bundle?: ZortBundle
  summaryKeys?: string[]
  error?: string
  unknown?: boolean
  fallthrough?: boolean
}
/** ท่อยืนยันว่ามีชุดนี้ แต่ไม่ได้ส่งค่าที่ฟอร์มต้องใช้ — **คนละเรื่องกับ "ไม่พบ"** */
type ขาดค่า = { ขาด: string[]; ส่งมา: string[]; id: unknown }
/** คำตอบของเส้นเขียนชุดสินค้า — **ช่องพวกนี้มาจากสัญญาที่ฝั่งท่อประกาศไว้ 12 ต.ค. 2569**
 *  ⚠️ ไม่ใช่ช่องที่เราคิดเอง ⇒ ถ้าท่อเปลี่ยนชื่อช่อง จอจะอ่านไม่เจอและ **เงียบ**
 *     จึงต้องมีกิ่งที่เขียนว่า "ท่อไม่ได้บอก" ทุกช่องที่ใช้ตัดสินใจ */
interface UpdateResp extends WriteResp {
  updated?: boolean
  /** อ่านกลับจาก ZORT หลังเขียน — `null` = เขียนแล้วแต่อ่านกลับไม่ได้ (คนละเรื่องกับไม่สำเร็จ) */
  after?: Record<string, unknown> | null
  afterUnknown?: string
  /** ท่อส่งสูตรเดิมกลับไปให้ ZORT แทนเรา — ดูเหตุที่กิ่งตรวจด้านล่าง */
  keptRecipe?: boolean
  /** ค่าที่จอเห็นตอนกดไม่ตรงกับของจริงใน ZORT ⇒ มีคนแก้คาบเกี่ยว */
  stale?: boolean
  /** `sku` ที่ส่งไปไม่ตรงกับ `id` นั้นใน ZORT ⇒ ท่อไม่เขียนอะไรเลย */
  mismatch?: boolean
}
type Fields = { name: string; price: string; vat: string }

const EMPTY: Fields = { name: '', price: '', vat: '' }
const newRef = () => `BU-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 8)}`

const VAT = [
  ['0', 'ไม่ระบุ'],
  ['1', 'ไม่มี VAT'],
  ['2', 'มี VAT'],
  ['3', 'VAT 0%'],
  ['4', 'ใช้ VAT ตามสินค้า (ต้องมี Advance Vat)'],
] as const

export default function EditBundlePage() {
  const params = useParams<{ sku: string }>()
  const sku = (() => {
    const raw = String(params?.sku ?? '')
    try { return decodeURIComponent(raw) } catch { return raw }
  })()

  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [ไม่มีค่า, setไม่มีค่า] = useState<ขาดค่า | null>(null)
  /** `null` = ท่อไม่ได้บอก (คนละเรื่องกับ "ไม่มีด่าน") */
  const [vatกัน, setVatกัน] = useState<boolean | null>(null)
  const [bundle, setBundle] = useState<ZortBundle | null>(null)
  const [orig, setOrig] = useState<Fields>(EMPTY)
  const [fields, setFields] = useState<Fields>(EMPTY)
  const [ref, setRef] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<UpdateResp | null>(null)
  const [drySig, setDrySig] = useState('')

  useEffect(() => { setRef(newRef()) }, [])

  const load = useCallback(async () => {
    setLoading(true); setLoadErr(''); setNotFound(false); setไม่มีค่า(null); setVatกัน(null); setBundle(null); setDrySig('')
    try {
      const response = await fetch(`/api/web/core?zortbundle=${encodeURIComponent(sku)}`)
      const d = await response.json().catch(() => null) as ProbeResp | null
      if (!d) { setLoadErr(`ท่อตอบไม่ใช่ JSON (HTTP ${response.status})`); return }
      if (d.fallthrough) { setLoadErr('ท่อยังไม่มีข้อมูล bundle สำหรับหน้าแก้ — รอขึ้นระบบ'); return }
      if (!response.ok || d.ok === false || d.unknown) { setLoadErr(d.error || `ถาม ZORT ไม่สำเร็จ (HTTP ${response.status})`); return }
      if (d.found !== true) { setNotFound(true); return }
      /* 🔑 `found:true` ⇒ **ZORT มีชุดนี้** · การไม่มีค่ามากรอก เป็นเรื่องของ *ท่อ* ไม่ใช่ของ ZORT
         ⇒ ห้ามยุบสองอย่างนี้เป็นข้อความเดียว (ครั้งก่อนยุบแล้วจอโกหกว่า ZORT ไม่มีของ) */
      const ธง = d['vatมีด่านกันเขียนทับ']
      setVatกัน(typeof ธง === 'boolean' ? ธง : null)
      const b = (d.bundle ?? d) as Partial<ZortBundle>
      const ต้องมี = ['name', 'sellprice', 'sell_vat_status'] as const
      const ขาด = ต้องมี.filter((k) => b[k] === undefined)
      if (ขาด.length > 0) {
        setไม่มีค่า({ ขาด: [...ขาด], ส่งมา: d.summaryKeys ?? Object.keys(d), id: d.id })
        return
      }
      if (!Number.isInteger(Number(b.id)) || Number(b.id) <= 0 || String(b.sku).trim() !== sku) {
        setLoadErr('ZORT คืน id หรือ sku ไม่ตรงกับหน้าที่เปิด — ยังแก้ไม่ได้')
        return
      }
      const f = {
        name: String(b.name ?? ''),
        price: b.sellprice === null || b.sellprice === undefined ? '' : String(b.sellprice),
        vat: b.sell_vat_status === null || b.sell_vat_status === undefined ? '' : String(b.sell_vat_status),
      }
      /* 🔑 ประกอบทีละช่องจากค่าที่ **ผ่านด่าน `ขาด` มาแล้ว** — ห้าม `...b` แล้ว cast ทับ
         เพราะ cast จะกลืนวันที่ท่อหยุดส่งช่องใดช่องหนึ่ง (tsc จับให้เมื่อ 12 ต.ค. 2569) */
      setBundle({
        id: Number(b.id),
        sku: String(b.sku).trim(),
        name: String(b.name ?? ''),
        sellprice: b.sellprice ?? null,
        sell_vat_status: b.sell_vat_status ?? null,
        active: b.active ?? null,
        unittext: b.unittext === undefined ? undefined : (b.unittext ?? null),
        barcode: b.barcode === undefined ? undefined : (b.barcode ?? null),
      })
      setOrig(f); setFields(f)
    } catch (e) {
      setLoadErr(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [sku])
  useEffect(() => { if (sku) void load() }, [sku, load])
  /* 20 ธ.ค. 2569 (CEO อนุญาตเฉพาะหน้านี้): ท่อ ?zortbundle ส่ง active เป็น null ⇒ อ่านสถานะจริงของชุดนี้
     จากระบบหลังร้านเรา `list=bundles` (เส้นเดียวกับหน้ารายละเอียด/รายการชุด · GET อ่านอย่างเดียว)
     🔑 ใช้เมื่อ ZORT สดไม่บอกเท่านั้น · หาแถวรหัสตรงเป๊ะ · active ต้องเป็น boolean หรือ 1/0 ไม่งั้นคงเป็น "—" (ไม่เดา) */
  const [activeหลังร้าน, setActiveหลังร้าน] = useState<boolean | null>(null)
  useEffect(() => {
    if (!sku) return
    let alive = true
    setActiveหลังร้าน(null)
    fetch(`/api/web/core?list=bundles&q=${encodeURIComponent(sku)}&limit=5`)
      .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null))
      .then((d) => {
        if (!alive || !d || d.error || !Array.isArray(d.rows)) return
        const row = d.rows.find((x: { sku?: unknown }) => x?.sku === sku) as { active?: unknown } | undefined
        /* ระบบหลังร้านส่ง active เป็นเลข 1/0 (วัด2 อ่าน dev จริง: {"sku":"00073-20-KK","active":1}) ⇒ รับ boolean หรือ 1/0 เท่านั้น ค่าอื่นคง "—" */
        const a = row?.active
        if (typeof a === 'boolean') setActiveหลังร้าน(a)
        else if (a === 1 || a === 0) setActiveหลังร้าน(a === 1)
      })
      .catch(() => { /* อ่านไม่ได้ = คง "—" ไว้ ไม่ใช่ข้อผิดพลาดของจอแก้ */ })
    return () => { alive = false }
  }, [sku])
  const สถานะ = bundle?.active ?? activeหลังร้าน

  const changed = useMemo(() => {
    const out: { name?: string; price?: number; vat?: number } = {}
    const name = fields.name.trim()
    if (name !== orig.name.trim()) out.name = name
    const price = fields.price.trim()
    if (price !== orig.price.trim()) out.price = Number(price)
    if (fields.vat !== orig.vat) out.vat = Number(fields.vat)
    return out
  }, [fields, orig])

  const before = useMemo(() => {
    const out: Record<string, string | number | null> = {}
    if (changed.name !== undefined) out.name = orig.name
    if (changed.price !== undefined) out.sellprice = orig.price === '' ? null : orig.price
    if (changed.vat !== undefined) out.sell_vat_status = orig.vat === '' ? null : Number(orig.vat)
    return out
  }, [changed, orig])

  const sig = useMemo(() => JSON.stringify({ ref, id: bundle?.id, changed, before }), [ref, bundle?.id, changed, before])
  const dryOk = drySig !== '' && drySig === sig

  const send = useCallback(async (confirm: boolean) => {
    setError(''); setResult(null)
    if (!bundle) return
    if (!fields.name.trim()) { setError('ชื่อชุดห้ามว่าง'); return }
    if (changed.price !== undefined && !fields.price.trim()) {
      setError('ราคาขายห้ามว่าง'); return
    }
    if (changed.price !== undefined && (!Number.isFinite(changed.price) || changed.price < 0)) {
      setError('ราคาขายต้องเป็นตัวเลขไม่ติดลบ'); return
    }
    if (changed.vat !== undefined && ![0, 1, 2, 3, 4].includes(changed.vat)) {
      setError('สถานะ VAT ต้องเป็นค่าที่ ZORT รองรับ'); return
    }
    if (!Object.keys(changed).length) { setError('ยังไม่มีช่องไหนเปลี่ยน'); return }
    setBusy(true)
    try {
      const response = await fetch('/api/web/core?updatebundle=1', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ref, id: bundle.id, sku: bundle.sku, ...changed, before, ...(confirm ? { confirm: true } : {}) }),
      })
      const d = await response.json().catch(() => null) as UpdateResp | null
      if (!d) {
        setResult(confirm
          ? { ok: false, unknown: true, ref, error: `ท่อตอบไม่ใช่ JSON (HTTP ${response.status})` }
          : { ok: false, error: `ท่อตอบไม่ใช่ JSON (HTTP ${response.status})` })
        return
      }
      setResult(d)
      if (!confirm && d.dryRun && d.ok !== false) setDrySig(sig)
      if (confirm && d.updated) {
        setDrySig('')
        await load()
        setRef(newRef())
      }
    } catch (e) {
      const msg = String(e instanceof Error ? e.message : e)
      setResult(confirm ? { ok: false, unknown: true, ref, error: msg } : { ok: false, error: msg })
    } finally {
      setBusy(false)
    }
  }, [bundle, fields.name, changed, before, ref, sig, load])

  /* 📐 โหมดเหมือน ZORT (/Bundle/Edit วัดจอจริง 30 พ.ย. 2569): หัว "แก้ไข <ชื่อ>" · แท็บ ข้อมูลทั่วไป|สินค้า|รูปภาพ ·
     การ์ดแถวป้ายซ้าย-ช่องขวา · ปุ่ม "บันทึก" ปุ่มเดียว
     🔒 การเขียนเหมือนเดิมทุกอย่าง: กดครั้งแรก = ทดลอง (ยังไม่เข้า ZORT) · ผ่านแล้วปุ่มเปลี่ยนเป็น "ยืนยันบันทึกเข้า ZORT" = ส่งจริง
        ไม่ส่งช่องเพิ่มจากเดิม (ชื่อ · ราคา · VAT ที่ไม่ได้แตะ = ไม่ส่ง) · ช่องที่ ZORT มีแต่ API ไม่ให้แก้ = ล็อกไว้ */
  if (เหมือนZORT) {
    const แก้ได้ = !!bundle
    const ช่อง = 'w-full max-w-[333px] h-[40px] border border-[#adb5bd] rounded-[4px] px-3 font-[Boon,sans-serif] text-[14px] font-normal text-[#3e3e3e] bg-white disabled:bg-[#e9ecef] disabled:cursor-not-allowed'
    const แถว = (ป้าย: React.ReactNode, ช่องนี้: React.ReactNode, ระยะ = 'py-[10px]') => (
      <div className={`flex items-start ${ระยะ}`}><span className="w-[210px] shrink-0 pl-[28px] pr-[40px] -mt-px font-['Boon',sans-serif] text-[16px] font-medium text-[#3e3e3e]">{ป้าย}</span><div className="flex-1">{ช่องนี้}</div></div>
    )
    /* 18 ธ.ค. 2569: ZORT เปลี่ยนผัง /Bundle/Edit (ภาพ bed2 18 ธ.ค.) — ลิงก์กลับ · หัว "แก้ไข - <ชื่อ>" · แท็บ ข้อมูล ZORT | ข้อมูล Marketplace ·
       การ์ด: เมนูซ้าย 200 (ข้อมูลทั่วไป/สินค้า/รูปภาพ) + แผงขวาหัว "ข้อมูลทั่วไป" · ป้าย x460 ช่อง x645 กว้าง 339 แถวห่าง 60 (zrows 18 ธ.ค.)
       20 ธ.ค. (c1 วัดพิกเซลภาพ 18 ธ.ค.): เมนูซ้าย 202 · การ์ดขึ้น 1px · ป้ายบาร์โค้ดตัดสองบรรทัด · วันหมดอายุขึ้น 5px · ป้ายเปิดการใช้งานบาง
       20 ธ.ค. เย็น (c2 เทียบภาพ ZORT สด z20_bed2): ขอบขวาเนื้อหา x1395 (ของเรา 1410) ⇒ ขวา 24→39
       · ช่อง x645→642 กว้าง 339→333 (ป้าย 213→210) · ราคา 154→152 · วันหมดอายุ 260→254
       · กลุ่มวันหมดอายุ ขอบ #ccc พื้น #eee (ZORT สีจางกว่าช่องอื่น)
       · ตัวหนังสือในช่อง Boon 400 (ZORT เลข 0 แคบ ไม่ใช่ Kanit Light · ทดลองวาด ตัวอักษรบนลงจากขอบ 13px เท่า ZORT)
       · ล่าง 50→48: ท้ายหน้า (Privacy y948) ต่ำกว่า ZORT (y946) 2px ขณะที่ขอบล่างการ์ด y822 ตรงกัน ⇒ หน้ายาวเกินจอ 1px (สูงต่าง 1)
       · ลิงก์กลับ ตัวหนังสือเริ่ม x244 เท่า ZORT (เดิม 239) ⇒ ห่างลูกศร 6→11
       · แท็บ ข้อมูล Marketplace x359→362 y179→180 เท่า ZORT
       · ป้าย เปิดการใช้งาน Boon 400 ลง 1px (ZORT y710–721 · เดิม Light y708–720)
       · ปุ่มบันทึก กว้าง 99→101 (ZORT x642–742) ⇒ px 30→31 */
    return (
      <div className="pl-[24px] pr-[39px] pt-[22px] pb-[48px] font-['Kanit','Boon',sans-serif]">
        <Link href={`/core/bundles/${encodeURIComponent(sku)}`} className="inline-flex items-center gap-[11px] text-[14px] leading-[21px] text-[#337ab7] hover:underline">‹ กลับไปยังหน้าสินค้าเป็นชุด</Link>
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไข - {bundle?.name || sku}</h1>
        <div className="mt-[28px] flex border-b border-[#dee2e6] text-[16px]">
          <span className="-mb-px h-[47px] leading-[47px] px-[16px] text-[#4165ed] border-b-[3px] border-[#4165ed]">ข้อมูล ZORT</span>
          <span aria-disabled="true" className="-mb-px h-[47px] leading-[47px] px-[16px] ml-[3px] pt-[1px] font-light text-[#adb5bd] cursor-not-allowed" title="ข้อมูล Marketplace ของชุดยังแก้ผ่าน API ไม่ได้">ข้อมูล Marketplace</span>
        </div>
        {loading && <p className="text-[12.5px] text-gray-500 mt-2">กำลังถาม ZORT…</p>}
        {loadErr && <p className="text-[12.5px] text-red-800 mt-2">ถาม ZORT ไม่สำเร็จ — ยังไม่ได้แก้อะไร · {loadErr} <button type="button" onClick={() => void load()} className="underline">ลองใหม่</button></p>}
        {notFound && <p className="text-[12.5px] text-amber-800 mt-2">ZORT ตอบว่าไม่พบชุดรหัส {sku} ตรงตัว — แก้จากจอนี้ไม่ได้</p>}
        <div className="mt-[30px] flex flex-col md:flex-row bg-white shadow-[0_3px_6px_#4165ed1a] md:min-h-[582px]">
          <nav className="md:w-[202px] shrink-0 text-[16px] border-r-[2px] border-[#f7f8fe]">
            <span className="block h-[47px] leading-[47px] pl-[16px] bg-[#eff2f9] border-l-[4px] border-[#4165ed] text-[#4165ed]">ข้อมูลทั่วไป</span>
            <span aria-disabled="true" className="block h-[43px] leading-[41px] pl-[20px] font-light text-[#868e96] cursor-not-allowed" title="API แก้รายการส่วนประกอบของชุดไม่ได้ — ดูรายการได้ที่หน้ารายละเอียด">สินค้า</span>
            <span aria-disabled="true" className="block h-[43px] leading-[41px] pl-[20px] font-light text-[#868e96] cursor-not-allowed" title="ยังแก้รูปของชุดผ่าน API ไม่ได้">รูปภาพ</span>
          </nav>
          <div className="flex-1 min-w-0">
            <h2 className="h-[40px] leading-[40px] pl-[28px] border-b border-[#f1f3f5] text-[14px] font-normal text-[#3e3e3e]">ข้อมูลทั่วไป</h2>
            {ไม่มีค่า && <p className="mx-[15px] mt-2 text-[12.5px] text-amber-800">⚠️ ZORT มีชุดนี้ แต่ท่อยังไม่ส่งค่าปัจจุบันมา (ขาด {ไม่มีค่า.ขาด.join(' · ')}) — ช่องจึงว่างและแก้ไม่ได้ ไม่ใช่ค่าว่างจริง</p>}
            <div className="pt-[35px] pb-[30px]">
            {แถว('รหัสสินค้า', <input value={sku} disabled title="รหัสสินค้าแก้จากจอนี้ไม่ได้" className={`${ช่อง} disabled:!bg-white`} />)}
            {แถว(<>ชื่อสินค้า <span className="text-red-500">*</span></>, <input value={fields.name} disabled={!แก้ได้} maxLength={200} onChange={(e) => setFields((v) => ({ ...v, name: e.target.value }))} className={ช่อง} />)}
            {แถว('ราคาขาย', <input value={เหมือนZORT && fields.price === orig.price && /^\d+(\.\d+)?$/.test(fields.price) ? (เลขหรือไม่รู้(fields.price) ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : fields.price} disabled={!แก้ได้} inputMode="decimal" onChange={(e) => setFields((v) => ({ ...v, price: e.target.value.replace(/,/g, '') }))} className={`${ช่อง} !max-w-[152px]`} />)}
            {แถว('หน่วย', <input disabled readOnly value={bundle?.unittext ?? ''} title={bundle?.unittext === undefined ? 'ท่อไม่ส่งหน่วยของชุด — แก้จากจอนี้ไม่ได้' : 'หน่วยจาก ZORT (ดูอย่างเดียว · API ไม่ให้แก้)'} className={`${ช่อง} disabled:!bg-white`} />)}
            {แถว('รหัสคิวอาร์โค้ดและบาร์โค้ด', <><input disabled readOnly value={bundle?.barcode ?? ''} title={bundle?.barcode === undefined ? 'ท่อไม่ส่งรหัสบาร์โค้ดของชุด — แก้จากจอนี้ไม่ได้' : 'บาร์โค้ดจาก ZORT (ดูอย่างเดียว · ว่าง = ZORT ไม่มี)'} className={`${ช่อง} disabled:!bg-white`} /><span aria-disabled="true" className="block text-[14px] font-normal leading-[23px] mt-[4px] text-[#337ab7] cursor-not-allowed" title="API ไม่ให้แก้รหัสบาร์โค้ดของชุด">คัดลอกจากรหัสสินค้า</span></>)}
            {แถว('กำหนดวันหมดอายุ', <span className="flex" title="API ไม่ให้แก้วันหมดอายุของชุด">{/* ZORT: ช่องวันที่ + ปุ่ม ✖ + ปฏิทิน */}<input disabled className={`${ช่อง} !max-w-[254px] !h-[34px] !rounded-r-none !border-[#ccc] disabled:!bg-[#eee]`} /><button type="button" disabled aria-label="ล้างวันหมดอายุ" className="w-[40px] h-[34px] border border-[#ccc] bg-[#eee] text-[#3e3e3e] text-[15px] cursor-not-allowed">✖</button><button type="button" disabled aria-label="เลือกวัน" className="w-[39px] h-[34px] border border-l-0 border-[#ccc] rounded-r-[4px] bg-[#eee] grid place-items-center text-[16px] text-[#3e3e3e] cursor-not-allowed">▦</button></span>, 'pt-[10px] pb-[10px]')}
            {แถว(<span className="relative top-[1px] font-normal">เปิดการใช้งาน</span>, <span title={bundle?.active == null && activeหลังร้าน !== null ? 'สถานะจากระบบหลังร้าน (ท่อ ZORT สดไม่ส่ง active)' : undefined} className={`inline-block h-[24px] leading-[24px] text-[16px] rounded-full px-[10px] ${สถานะ === false ? 'bg-gray-100 text-gray-500' : สถานะ ? 'bg-[#cefff1] text-[#1f9070]' : 'bg-gray-50 text-gray-400'}`}>{สถานะ === false ? 'ปิดการใช้งาน' : สถานะ ? 'เปิดการใช้งาน' : '—'}</span>, 'pt-[9px] pb-[10px]')}
            {error && <p className="text-[12.5px] text-red-800 mt-2">⚠️ {error}</p>}
            <WriteResult r={result} />
            {result?.mismatch && <p className="text-[12.5px] text-red-800 mt-2">🔴 รหัสชุดไม่ตรงกับ id ที่ส่งไป — ท่อไม่ได้เขียนอะไรเลย · โหลดหน้านี้ใหม่</p>}
            {result?.stale && <p className="text-[12.5px] text-amber-800 mt-2">⚠️ ค่าใน ZORT ไม่ตรงกับที่จอเห็นตอนกด — มีคนแก้คาบเกี่ยว ท่อจึงไม่เขียน · โหลดค่าใหม่ก่อน</p>}
            {result?.updated && result?.keptRecipe !== true && <p className="text-[12.5px] text-amber-800 mt-2">⚠️ ท่อไม่ได้ยืนยันว่าสูตรส่วนประกอบถูกส่งกลับไปครบ — เปิดหน้ารายละเอียดดูสูตร</p>}
            {result?.updated && result?.after === null && <p className="text-[12.5px] text-gray-600 mt-2">ℹ️ บันทึกแล้ว แต่ยังอ่านค่ากลับจาก ZORT ไม่ได้ (ไม่ได้แปลว่าไม่สำเร็จ)</p>}
            <div className={`flex items-center gap-3 pl-[210px] ${error || result ? 'mt-3' : 'mt-[1px]'}`}>
              <button type="button" disabled={!แก้ได้ || busy || !ref} onClick={() => void send(dryOk)}
                title={dryOk ? 'ส่งค่าที่ทดลองผ่านแล้วเข้า ZORT จริง' : 'ครั้งแรกเป็นการทดลอง — ยังไม่เข้า ZORT'}
                className="rounded-full px-[31px] h-[42px] text-[16px] text-white bg-[#4165ed] disabled:opacity-50">
                {busy ? 'กำลังส่ง…' : dryOk ? 'ยืนยันบันทึกเข้า ZORT' : 'บันทึก'}
              </button>
              {/* ZORT ไม่มีข้อความข้างปุ่ม (ภาพ bed2 · diff bed_c_x แดงตรงข้อความนี้) ⇒ คำบอก "ครั้งแรก = ทดลอง" อยู่ใน title ของปุ่มแล้ว (ซ่อน ไม่ใช่ลบ) */}
            </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 max-w-[820px]">
      <PageHead
        title={`แก้ไขสินค้าเป็นชุด ${sku}`}
        summary={bundle
          ? <>เขียนเข้า ZORT โดยตรง (Bundle/UpdateBundle) · id <b>{bundle.id}</b>{' | '}<span className="text-gray-400">เลขอ้างอิง <b>{ref || 'กำลังสร้าง…'}</b></span></>
          : loading ? 'กำลังถาม ZORT…' : ''}
        actions={<Link href={`/core/bundles/${encodeURIComponent(sku)}`} className="text-[12.5px] text-[#337ab7] hover:underline">← กลับหน้ารายละเอียดชุด</Link>}
      />

      {loading && <p className="text-[12.5px] text-gray-500">กำลังถาม ZORT หา id และค่าปัจจุบัน…</p>}
      {loadErr && (
        <div className="text-[12.5px] text-red-900 bg-red-50 border border-red-300 rounded px-3.5 py-2.5">
          ถาม ZORT ไม่สำเร็จ — <b>ยังไม่ได้แก้อะไร</b> · {loadErr}{' '}
          <button type="button" onClick={() => void load()} className="underline">ลองใหม่</button>
        </div>
      )}
      {/* 🔑 ข้อความนี้ต้องบอกสามอย่าง: ของมีจริงไหม · ติดที่ไหน · ต้องได้อะไรมา
          (ใบ: ระบบทำงานถูก แต่สื่อสารผิด — จอที่บอกว่า "ไม่พบ" ทำให้คนไปหาของที่ไม่ได้หาย) */}
      {ไม่มีค่า && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-[12.5px] leading-relaxed text-amber-900">
          <b>ZORT มีชุดนี้อยู่จริง</b> (id {String(ไม่มีค่า.id ?? '—')}) — แต่ <b>ท่อยังไม่ส่งค่าปัจจุบันมา</b> ⇒ กรอกฟอร์มยังไม่ได้
          <div className="mt-2">
            ขาด: <code className="rounded bg-amber-100 px-1">{ไม่มีค่า.ขาด.join(' · ')}</code>
          </div>
          <div className="mt-1 text-amber-800">
            ท่อส่งมาแต่ <b>ชื่อช่อง</b>: <code className="rounded bg-amber-100 px-1">{ไม่มีค่า.ส่งมา.join(' · ')}</code>
          </div>
          <div className="mt-2 text-amber-800">
            <code>summaryKeys</code> คือ <b>ชื่อช่อง</b> ที่ ZORT มี ไม่ใช่ค่า — จอต้องได้ <b>ค่า</b> ของสามช่องนั้น
            มาด้วย ถึงจะเทียบ &quot;ค่าก่อนแก้&quot; ก่อนเขียนทับได้ · แจ้งฝั่งท่อแล้ว
          </div>
        </div>
      )}
      {notFound && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3.5 py-2.5">
          ZORT ตอบว่าไม่พบชุดรหัส <b>{sku}</b> ตรงตัว — แก้จากจอนี้ไม่ได้
        </div>
      )}

      {bundle && (
        <div className="bg-white border border-gray-200 rounded-md p-5 space-y-4">
          <label className="block">
            <span className="text-[12.5px] text-gray-600">ชื่อชุดสินค้า</span>
            <input value={fields.name} maxLength={200} onChange={(e) => setFields((v) => ({ ...v, name: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-[14px] mt-1" />
          </label>
          <label className="block max-w-[360px]">
            <span className="text-[12.5px] text-gray-600">ราคาขาย</span>
            <input value={fields.price} inputMode="decimal" onChange={(e) => setFields((v) => ({ ...v, price: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-[14px] mt-1" />
          </label>
          <label className="block max-w-[520px]">
            <span className="text-[12.5px] text-gray-600">สถานะ VAT</span>
            <select value={fields.vat} onChange={(e) => setFields((v) => ({ ...v, vat: e.target.value }))}
              className="w-full border border-gray-300 rounded px-3 py-2 text-[14px] mt-1 bg-white">
              {orig.vat === '' && <option value="">ZORT ไม่ส่งค่านี้ — เลือกเมื่อต้องการเปลี่ยน</option>}
              {VAT.map(([value, label]) => <option key={value} value={value}>{value} — {label}</option>)}
            </select>
            <span className="block text-[11.5px] text-gray-500 mt-1">ค่า 4 ใช้ได้เฉพาะร้านที่มีส่วนเสริม Advance Vat ตามเอกสาร ZORT</span>
            {/* 🔴 ช่องนี้ไม่เหมือนอีกสองช่อง — เขียนออกมาตรง ๆ แทนที่จะให้คนเดาจากความเงียบ
                (ใบ: ช่องที่เว้นว่างคือคำกล่าวอ้าง · ไม่รู้ห้ามกลายเป็นศูนย์ที่ชั้นจอ) */}
            {vatกัน === false && (
              <span className="mt-1 block rounded border border-amber-300 bg-amber-50 px-2 py-1.5 text-[11.5px] text-amber-900">
                ⚠️ <b>ช่อง VAT ไม่มีตัวกันเขียนทับคาบเกี่ยว</b> — ต่างจากชื่อและราคา
                ถ้ามีคนแก้ VAT อยู่พร้อมกัน ของคุณจะทับเขา <b>และท่อจะไม่ตีกลับ</b>
              </span>
            )}
            {vatกัน === null && (
              <span className="mt-1 block text-[11.5px] text-gray-500">
                ท่อไม่ได้บอกว่าช่อง VAT มีตัวกันเขียนทับหรือไม่ — <b>ยังไม่รู้</b> (ไม่ใช่ว่ามี)
              </span>
            )}
          </label>

          <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3.5 py-2.5">
            API เส้นนี้แก้ได้เฉพาะชื่อ ราคา และ VAT · <b>ไม่มีช่องแก้รายการส่วนประกอบ</b>ใน UpdateBundle ตามเอกสาร V4 ที่ตรวจ 15 ก.ย. 2569
          </div>
          {error && <div className="text-[12.5px] text-red-800">⚠️ {error}</div>}
          <WriteResult r={result} />

          {/* ── สัญญา 6 ข้อที่ฝั่งท่อประกาศ — ไม่อ่านช่องพวกนี้ = ทิ้งของที่เขาส่งมา ───────
              🔑 แต่ละข้อต้องอ่านต่างกัน เพราะมันคือ **เหตุคนละเหตุ** ที่เคยหน้าตาเหมือนกันหมด */}
          {result?.mismatch && (
            <div className="text-[12.5px] text-red-900 bg-red-50 border border-red-300 rounded px-3.5 py-2.5">
              🔴 <b>รหัสชุดไม่ตรงกับ id ที่ส่งไป — ท่อไม่ได้เขียนอะไรเลย</b>
              <span className="block mt-1">กันแก้ผิดตัว · โหลดหน้านี้ใหม่แล้วลองอีกครั้ง</span>
            </div>
          )}
          {result?.stale && (
            <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3.5 py-2.5">
              ⚠️ <b>ค่าใน ZORT ไม่ตรงกับที่จอนี้เห็นตอนกด</b> — มีคนแก้คาบเกี่ยว ท่อจึงไม่เขียนทับให้
              <span className="block mt-1">กด{' '}
                <button type="button" onClick={() => { setResult(null); void load() }} disabled={loading || busy} className="underline font-semibold disabled:opacity-50">ดึงค่าปัจจุบันใหม่</button>
                {' '}ก่อน แล้วค่อยแก้ซ้ำ</span>
            </div>
          )}
          {/* 🔴 เกณฑ์นี้ต้องอ่าน **สองค่า** ไม่ใช่ค่าเดียว (ฝั่งท่อแก้คำผมเอง 12 ต.ค. 2569)
              `keptRecipe:false` ตอนเราส่ง `items` มาเอง = ถูกต้อง เพราะเราตั้งใจแก้สูตร
              ร้องเฉพาะตอน **ไม่ได้ส่ง `items`** แล้ว `keptRecipe` ไม่เป็น true
              ⇒ แปลว่าท่อไม่ได้ทำอย่างที่สัญญาไว้ และเราไม่รู้ว่าสูตรรอดไหม
              ⚠️ จอนี้ไม่ส่ง `items` เลยสักครั้ง (เส้นนี้แก้ได้แค่ชื่อ/ราคา/VAT) ⇒ เงื่อนไขซ้ายเป็นจริงเสมอ
                 เขียนไว้เต็มรูปเพื่อให้ยังถูกวันที่มีคนเพิ่มช่องแก้สูตร */}
          {result?.updated && result?.keptRecipe !== true && (
            <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3.5 py-2.5">
              ⚠️ <b>ท่อไม่ได้ยืนยันว่าสูตรส่วนประกอบถูกส่งกลับไปครบ</b>
              <span className="block mt-1">
                บันทึกชื่อ/ราคา/VAT แล้ว แต่ <b>ยังไม่รู้ว่าสูตรรอดไหม</b> — ไปเปิดหน้ารายละเอียดชุดตรวจสูตรก่อนขายต่อ
              </span>
            </div>
          )}
          {/* อ่านกลับไม่ได้ ≠ ไม่สำเร็จ — ท่อตอบ ok มาแล้ว ห้ามจอแปลว่าล้มเหลว */}
          {result?.updated && result?.after === null && (
            <div className="text-[12.5px] text-gray-700 bg-gray-50 border border-gray-300 rounded px-3.5 py-2.5">
              ℹ️ <b>บันทึกแล้ว แต่ยังอ่านค่ากลับจาก ZORT ไม่ได้</b>
              {result.afterUnknown ? <span className="block mt-1">เหตุ: {result.afterUnknown}</span> : null}
              <span className="block mt-1">ไม่ได้แปลว่าไม่สำเร็จ · เปิดหน้ารายละเอียดชุดเพื่อดูค่าจริงอีกครั้ง</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => void send(false)} disabled={busy || !ref}
              className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50">
              {busy ? 'กำลังส่ง…' : '🧪 ทดลองแก้ (ยังไม่เข้า ZORT)'}
            </button>
            {/* ใช้ปุ่มกลาง ⇒ สภาพ "กดไม่ได้" อ่านออก (เดิมขาวบนน้ำเงิน + opacity-40 = 1.75:1) */}
            <PillSend พร้อมส่งจริง={!!ref && dryOk} กำลังส่ง={busy}
              onClick={() => void send(true)}>บันทึกจริงใน ZORT</PillSend>
            {!dryOk && <span className="text-[12.5px] text-gray-500">ต้องทดลองด้วยค่าชุดปัจจุบันให้ผ่านก่อน</span>}
          </div>
        </div>
      )}
    </div>
  )
}
