'use client'
// สินค้า → แก้ไขสินค้า / ลบสินค้า (เขียนทะลุไป ZORT) — งานกระดาน t_mu0tx2wj · soon: product-edit · product-delete
//
// ท่อที่ใช้ (gucut-web netlify/functions/core.mjs · ขึ้นระบบแล้ว 14 ก.ย. 2569):
//   GET    /api/core?zortproduct=<sku>                       → {found, product:{id, sku, name, barcode, sellprice, purchaseprice, stock, unittext}}
//   POST   /api/core?updateproduct=1  ขาเข้าจากจอ: {ref, id, sku, name?, description?, price?, cost?, unit?, barcode?, category?, weight?, …}
//   DELETE /api/core?deleteproduct=<id>&sku=<sku>&ref=<ref>[&confirm=1]
//
// 🔴 **แก้/ลบระบุด้วย id ของ ZORT ไม่ใช่ sku** — กระจก D1 ไม่มี id ⇒ ต้องถาม ?zortproduct ก่อนเสมอ
//    ท่อจะถาม ZORT อีกรอบตอนยืนยันว่า id นี้คือ sku นี้จริง (ไม่ตรง = ไม่ยิง) — จอส่ง sku คู่ไปทุกครั้ง
// 🔴 **ลบแล้วเอาคืนไม่ได้** · ท่อยอมลบเฉพาะสต็อกใน ZORT = 0 เป๊ะ · จอบังคับพิมพ์รหัสสินค้าซ้ำก่อนกดลบจริง
// 🔴 ปุ่มส่งจริงทั้งสองปิดอยู่ (REAL_SEND_ENABLED) — แบบเดียวกับจอเขียนอื่น · เปิดได้เมื่อท่านประธานอนุมัติจอนี้โดยเฉพาะ
// ⚠️ ส่งเฉพาะช่องที่เปลี่ยนจริง — ยังไม่รู้ว่า ZORT ตีความช่องว่างเป็น "ล้างค่า" หรือ "เมิน" (ท่อไม่ส่งช่องว่างอยู่แล้ว)
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { PageHead, WriteResult } from '@/components/zort'
import type { WriteResp } from '@/components/zort'
import ProductImageBox from './ProductImageBox'
import { ส่งจริงได้, เหตุที่ยังไม่เปิด } from '@/lib/real-send'
import { เลขอ้างอิงเอกสาร } from '@/lib/format'
import PillSend from '@/components/ui/PillSend'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** 🔴 ห้ามเปิดจนกว่าท่านประธานอนุมัติจอนี้โดยเฉพาะ (แก้/ลบของจริงใน ZORT) */
/* ⚠️ ค่าอยู่ที่ `lib/real-send.ts` ที่เดียว — **ห้ามเขียนค่าตายตรงนี้**
   เพราะค่านี้คือ *สถานะการอนุมัติของท่านประธาน* ไม่ใช่ค่าคงที่ของโค้ด
   (เขียนซ้ำหลายที่มาแล้ว 12 ไฟล์ ⇒ จอรายการซื้อพูดเท็จอยู่ 5 วัน · ใบ S4 19 ก.ย. 2569) */
const REAL_SEND_ENABLED = ส่งจริงได้('stock/[sku]/edit')
interface ZortProduct {
  id: number; sku: string; name: string; barcode: string | null
  sellprice: number | null; purchaseprice: number | null; stock: number | null; availablestock: number | null
  unittext: string | null; imagepath: string | null
  /** ช่องที่ท่อยังไม่ส่ง (ขอแล้ว คุณ1 19 ธ.ค.) — undefined/null = ไม่รู้ ⇒ ช่องว่าง ไม่ใช่ 0 · ดูอย่างเดียว */
  weight?: string | number | null; width?: string | number | null; length?: string | number | null; height?: string | number | null
  description?: string | null; category?: string | null; tag?: string | string[] | null
}
interface FindResp { ok?: boolean; found?: boolean; product?: ZortProduct; error?: string; unknown?: boolean; fallthrough?: boolean }

type Fields = { name: string; price: string; cost: string; unit: string; barcode: string }
const EMPTY: Fields = { name: '', price: '', cost: '', unit: '', barcode: '' }

const newRef = (kind: string) =>
  เลขอ้างอิงเอกสาร(kind)

/** ช่องกรอกหนึ่งช่อง — **ต้องอยู่ระดับโมดูล** (ดูเหตุผลในคอมเมนต์ที่จุดเรียก) */
function Field({ label, value, onChange, ph, hint }:
  { label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; ph?: string; hint?: string }) {
  return (
    <label className="block">
      <span className="text-[12.5px] text-gray-600">{label}</span>
      <input value={value} onChange={onChange} placeholder={ph}
        className="w-full border border-gray-300 rounded px-3 py-2 text-[14px] mt-1" />
      {hint && <span className="block text-[11.5px] text-gray-400 mt-0.5">{hint}</span>}
    </label>
  )
}

export default function EditProductPage() {
  const params = useParams<{ sku: string }>()
  const sku = (() => {
    const raw = String(params?.sku ?? '')
    try { return decodeURIComponent(raw) } catch { return raw }
  })()

  /* สามสถานะแยกกันเสมอ: กำลังโหลด · ดึงไม่สำเร็จ · ไม่มีสินค้านี้ใน ZORT จริง */
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [product, setProduct] = useState<ZortProduct | null>(null)
  const [notFound, setNotFound] = useState(false)

  const [orig, setOrig] = useState<Fields>(EMPTY)
  const [f, setF] = useState<Fields>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<WriteResp | null>(null)
  const [okDry, setOkDry] = useState('')

  const [delConfirmSku, setDelConfirmSku] = useState('')
  const [delBusy, setDelBusy] = useState(false)
  const [delRes, setDelRes] = useState<WriteResp | null>(null)
  const [delDryOk, setDelDryOk] = useState(false)
  /* โหมด ZORT: แผงในการ์ด · กล่องยืนยันแก้ · กล่องลบ (ขึ้นเมื่อกดเท่านั้น) */
  const [แผง, setแผง] = useState<'ทั่วไป' | 'รูป' | 'บาร์โค้ด' | 'โปรแกรม' | 'ประกอบ'>('ทั่วไป')
  const [ยืนยันแก้, setยืนยันแก้] = useState(false)
  const [เปิดลบ, setเปิดลบ] = useState(false)

  /* เลขอ้างอิงสร้างฝั่งเบราว์เซอร์ครั้งเดียวต่อการเปิดหน้า (กันส่งซ้ำ · กัน hydration ไม่ตรง — ดูเหตุผลใน stock/new) */
  const [editRef, setEditRef] = useState('')
  const [delRef, setDelRef] = useState('')
  useEffect(() => { setEditRef(newRef('PE')); setDelRef(newRef('PDEL')) }, [])
  /* ตรวจ2 ข้อ C (31 ธ.ค.): ⋮ ลบ ของแถว 30/93 และปุ่มลบหน้ารายละเอียดพามาที่ edit#delete ⇒ เปิดกล่องยืนยันลบตัวจริง (ทดลองก่อน · ส่งจริงยังติดเงื่อนไขเดิมครบ) */
  useEffect(() => {
    const เปิดจากลิงก์ = () => { if (window.location.hash === '#delete') setเปิดลบ(true) }
    เปิดจากลิงก์()
    window.addEventListener('hashchange', เปิดจากลิงก์)
    return () => window.removeEventListener('hashchange', เปิดจากลิงก์)
  }, [])

  const load = useCallback(async () => {
    setLoading(true); setLoadErr(''); setNotFound(false); setProduct(null)
    try {
      const r = await fetch(`/api/web/core?zortproduct=${encodeURIComponent(sku)}`)
      const j: FindResp = await r.json().catch(() => ({}))
      if (j.fallthrough) { setLoadErr('ท่อยังไม่มีเส้น zortproduct (ท่อรุ่นเก่า) — รอขึ้นระบบ'); return }
      if (!r.ok || j.ok === false) { setLoadErr(j.error || `ถาม ZORT ไม่สำเร็จ (HTTP ${r.status})`); return }
      if (!j.found || !j.product) { setNotFound(true); return }
      const p = j.product
      const fields: Fields = {
        name: p.name ?? '',
        price: p.sellprice === null ? '' : String(p.sellprice),
        cost: p.purchaseprice === null ? '' : String(p.purchaseprice),
        unit: p.unittext ?? '',
        barcode: p.barcode ?? '',
      }
      setProduct(p); setOrig(fields); setF(fields)
    } catch (e) {
      setLoadErr(String(e instanceof Error ? e.message : e))
    } finally {
      setLoading(false)
    }
  }, [sku])
  useEffect(() => { if (sku) load() }, [sku, load])

  /* ช่องที่เปลี่ยนจริงเท่านั้น — ช่องที่ลบให้ว่างไม่ส่ง (ยังไม่รู้ว่า ZORT ล้างค่าหรือเมิน) */
  const changed = useMemo(() => {
    const out: Record<string, string | number> = {}
    const trim = (s: string) => s.trim()
    if (trim(f.name) && trim(f.name) !== trim(orig.name)) out.name = trim(f.name)
    if (trim(f.unit) && trim(f.unit) !== trim(orig.unit)) out.unit = trim(f.unit)
    if (trim(f.barcode) && trim(f.barcode) !== trim(orig.barcode)) out.barcode = trim(f.barcode)
    for (const k of ['price', 'cost'] as const) {
      const v = trim(f[k])
      if (v !== '' && v !== trim(orig[k])) out[k] = Number(v)
    }
    return out
  }, [f, orig])
  const cleared = useMemo(
    () => (Object.keys(EMPTY) as (keyof Fields)[]).filter((k) => orig[k].trim() !== '' && f[k].trim() === ''),
    [f, orig],
  )
  const sig = useMemo(() => JSON.stringify(changed), [changed])
  const dryOk = okDry !== '' && okDry === sig

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [k]: e.target.value }))

  const sendEdit = useCallback(async (confirm: boolean): Promise<boolean> => {
    setErr(''); setRes(null)
    if (!product) return false
    for (const [k, label] of [['price', 'ราคาขาย'], ['cost', 'ต้นทุน']] as const) {
      const raw = f[k].trim()
      if (raw !== '' && (!Number.isFinite(Number(raw)) || Number(raw) < 0)) { setErr(`${label}ต้องเป็นตัวเลขไม่ติดลบ`); return false }
    }
    if (!Object.keys(changed).length) { setErr('ยังไม่มีช่องไหนเปลี่ยน'); return false }
    setBusy(true)
    try {
      const r: WriteResp = await fetch('/api/web/core?updateproduct=1', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ref: editRef, id: product.id, sku: product.sku, ...changed, ...(confirm ? { confirm: true } : {}) }),
      }).then((x) => x.json())
      setRes(r)
      const dryPass = !confirm && !!r?.dryRun && r?.ok !== false
      if (dryPass) setOkDry(sig)
      if (confirm && r?.ok) { setOkDry(''); await load() }
      return confirm ? !!r?.ok : dryPass
    } catch (e) { setErr(String(e instanceof Error ? e.message : e)); return false } finally { setBusy(false) }
  }, [product, f, changed, editRef, sig, load])

  const stockZero = product?.stock === 0
  const sendDelete = useCallback(async (confirm: boolean) => {
    setDelRes(null)
    if (!product) return
    setDelBusy(true)
    try {
      const q = new URLSearchParams({ deleteproduct: String(product.id), sku: product.sku, ref: delRef })
      if (confirm) q.set('confirm', '1')
      const r: WriteResp = await fetch(`/api/web/core?${q}`, { method: 'DELETE' }).then((x) => x.json())
      setDelRes(r)
      if (!confirm) setDelDryOk(!!r?.dryRun && r?.ok !== false)
    } catch (e) {
      setDelRes({ ok: false, error: String(e instanceof Error ? e.message : e) } as WriteResp)
    } finally { setDelBusy(false) }
  }, [product, delRef])

  /* 🔴 **ย้าย `F` ออกไประดับโมดูลแล้ว 18 ก.ย. 2569 — ห้ามย้ายกลับ**
     ประกาศ component ไว้ในตัว component ⇒ React สร้าง `<input>` ใหม่ทุกครั้งที่ state เปลี่ยน
     ⇒ **พิมพ์ได้ตัวเดียวแล้วโฟกัสหลุด** (วัดจริงที่จอเพิ่มสินค้า: พิมพ์ ABCDE ได้ 'A')
     จอนี้เป็นฝาแฝดของจอเพิ่มสินค้า และ **ตัวกวาดจอเปิดมันไม่ได้ด้วย** (มีช่องแปรใน URL)
     ⇒ มองไม่เห็นสองชั้น: ตัวกวาดไม่เปิด และต่อให้เปิดก็ไม่มีใครพิมพ์ */

  /* 📐 โหมดเหมือน ZORT (/Product/Edit ภาพ ZORT 19 ธ.ค. 2569 · คุณ1 ใบ 81c5f87a "จัดผังตาม ZORT ได้เต็มที่ แต่ด่านความปลอดภัยต้องอยู่ครบ"):
     ลิงก์กลับ · หัว "แก้ไข - <ชื่อ>" · แท็บ ข้อมูล ZORT | ข้อมูล Marketplace · การ์ด: เมนูซ้าย 200 + แผงขวา ป้าย x460 ช่อง x599 กว้าง 385 แถวห่าง 60
     🔒 ด่านครบทุกอัน (ห้ามลบ ห้ามซ่อน ห้ามข้าม):
       ① แถบเตือนว่าเขียนเข้า ZORT = บรรทัดบางในแถวแท็บ (ใต้หัว · เห็นเสมอ) — id · ส่งเฉพาะช่องที่เปลี่ยน · ท่อเช็ค id↔รหัสซ้ำ · เลขอ้างอิง
       ② กดบันทึก = ทดลองก่อนทุกครั้ง sendEdit(false) แล้วเปิดกล่องยืนยัน (ในกล่องเห็นคำ "ทดลองก่อนทุกครั้ง ยังไม่เข้า ZORT" + ผลทดลอง · ปุ่มส่งจริงเปิดเมื่อทดลองผ่าน+REAL_SEND_ENABLED เท่านั้น)
          ปุ่ม "🧪 ทดลองก่อน" แยก: โหมด ZORT เอาออกตามคำตัดสินคุณ1 วันที่ 1 ม.ค. (แทนใบ 81c5f87a ข้อนี้) · โหมดอื่นคงไว้
       ③ ลบสินค้า = กล่อง modal ขึ้นเมื่อเปิดด้วย edit#delete (ปุ่มลบหน้ารายละเอียด / ⋮ ลบ ในตาราง) เท่านั้น · ข้างในเหมือนเดิมทุกข้อ (พิมพ์รหัสซ้ำ · ทดลองลบ · สต็อก 0 เป๊ะ · ปิดจนท่านอนุมัติ)
     ช่องที่ ZORT มีแต่จอนี้ยังไม่ส่ง (ประเภท หมวด น้ำหนัก ขนาด คำอธิบาย Tag หลากคุณสมบัติ) = ล็อกไว้ ไม่ใช่ค่าว่างจริง */
  if (เหมือนZORT) {
    const ช่อง = 'w-full max-w-[385px] h-[40px] border border-[#adb5bd] rounded-[4px] px-3 text-[14px] font-light text-[#3e3e3e] bg-white disabled:!bg-white disabled:cursor-not-allowed placeholder:text-[#adb5bd]'
    const ล็อก = 'ระบบยังส่งช่องนี้เข้า ZORT ไม่ได้ — แก้ที่ ZORT'
    const แถว = (ป้าย: React.ReactNode, ช่องนี้: React.ReactNode, ระยะ = 'py-[10px]') => (
      <div className={`flex items-start ${ระยะ}`}><span className="w-[167px] shrink-0 pl-[28px] pr-[15px] font-['Boon',sans-serif] text-[16px] leading-[24px] font-medium text-[#3e3e3e]">{ป้าย}</span><div className="flex-1 min-w-0">{ช่องนี้}</div></div>
    )
    const หัวข้อ = (t: string, cls: string) => (
      <h3 className={`flex items-center gap-[13px] pl-[33px] h-[34px] ${cls}`}>
        <span aria-hidden className="w-[26px] h-[26px] rounded-full grid place-items-center" style={{ background: '#d0daff' }}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#4165ed" strokeWidth="1.4"><circle cx="8" cy="8" r="6.5" /><path d="M8 7v4.2M8 4.6v.2" strokeLinecap="round" /></svg>
        </span>
        <span className="text-[20px] leading-[28px] font-medium text-[#3e3e3e]"><span className="relative -top-[2px]">{t}</span></span>
      </h3>
    )
    const ค่าZ = (v: string | number | string[] | null | undefined, เลข = false) => { if (v === null || v === undefined || v === '') return ''; if (Array.isArray(v)) return v.join(', '); const t = String(v); return เลข && /^-?\d+(\.\d+)?$/.test(t) ? Number(t).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : t }
    const เลข2 = (v: string, o: string) => (v === o && /^\d+(\.\d+)?$/.test(v) ? Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : v)
    const setเลข = (k: 'price' | 'cost') => (e: React.ChangeEvent<HTMLInputElement>) => { const t = e.target.value.replace(/,/g, ''); setF((v) => ({ ...v, [k]: t })) }
    const เมนู: { k: typeof แผง; t: string; ได้: boolean; title?: string }[] = [
      { k: 'ทั่วไป', t: 'ข้อมูลทั่วไป', ได้: true },
      { k: 'รูป', t: 'รูปภาพ', ได้: !!product },
      { k: 'บาร์โค้ด', t: 'บาร์โค้ด/คิวอาร์โค้ด', ได้: !!product },
      { k: 'โปรแกรม', t: 'ตั้งค่าโปรแกรม', ได้: false, title: 'ตั้งค่าโปรแกรมของสินค้ายังแก้ผ่าน API ไม่ได้ — แก้ที่ ZORT' },
      { k: 'ประกอบ', t: 'ตั้งค่าสินค้าประกอบ', ได้: false, title: 'สินค้าประกอบยังแก้ผ่าน API ไม่ได้ — แก้ที่ ZORT' },
    ]
    const แถวบันทึก = product && (
      <>
        {err && <p className="mx-[28px] text-[12.5px] text-red-800 mt-2">⚠️ {err}</p>}
        {!ยืนยันแก้ && <div className="mx-[28px]"><WriteResult r={res} /></div>}
        <div className="flex flex-wrap items-center gap-3 pl-[30px] pr-[28px] mt-[42px]">
          <button type="button" onClick={async () => { if (await sendEdit(false)) setยืนยันแก้(true) }} disabled={busy || !editRef}
            title="กดแล้วทดลองก่อนเสมอ (ยังไม่เข้า ZORT) — ผ่านแล้วจึงเปิดกล่องยืนยัน"
            className="rounded-full w-[101px] h-[42px] text-[16px] text-white bg-[#4165ed] disabled:opacity-50">{busy && !ยืนยันแก้ ? 'กำลังทดลอง…' : 'บันทึก'}</button>
          {/* 1 ม.ค. คำตัดสินคุณ1 (แทนใบ 81c5f87a ข้อนี้ · ผ่านส้ม): ZORT /Product/Edit มีปุ่มบันทึกปุ่มเดียว ⇒ โหมด ZORT ไม่วาดปุ่ม "🧪 ทดลองก่อน" แยก
              ด่านยังครบ: ปุ่มบันทึกเรียก sendEdit(false) = ทดลองก่อนทุกครั้ง · กล่องยืนยันบอก "ทดลองก่อนทุกครั้ง ยังไม่เข้า ZORT" + ผลทดลอง ก่อนกดส่งจริง · REAL_SEND_ENABLED ไม่แตะ · โหมดอื่นคงปุ่มเดิม */}
          {/* 1 ม.ค. c11 (แถว 94 วัด3 s0700 · ส้มอนุมัติ): ZORT /Product/Edit ไม่มีลิงก์ลบในหน้าแก้ ⇒ โหมด ZORT ไม่วาดลิงก์ "ลบสินค้านี้…" ตรงนี้
              การลบยังเข้าได้ครบแบบ ZORT: ปุ่ม "ลบ" หน้ารายละเอียดสินค้า + ⋮ ลบ ในตาราง → edit#delete เปิดกล่องลบตัวเดิม (ด่านพิมพ์รหัสซ้ำ/ทดลองลบ/สต็อก 0 ไม่แตะ) */}
        </div>
      </>
    )
    return (
      <div className="px-[24px] pt-[22px] pb-[49px] font-['Kanit','Boon',sans-serif]">
        <Link href={`/core/stock/${encodeURIComponent(sku)}`} className="inline-flex items-center gap-[6px] text-[14px] leading-[21px] text-[#337ab7] hover:underline">‹ กลับไปยังหน้าสินค้า</Link>
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไข - {product?.name || sku}</h1>
        <div className="mt-[28px] flex items-end border-b border-[#dee2e6] text-[16px]">
          <span className="h-[47px] leading-[47px] px-[16px] text-[#4165ed] border-b-[3px] border-[#4165ed]">ข้อมูล ZORT</span>
          <span aria-disabled="true" className="h-[47px] leading-[47px] px-[16px] font-light text-[#adb5bd] cursor-not-allowed" title="ข้อมูล Marketplace ของสินค้ายังแก้ผ่าน API ไม่ได้">ข้อมูล Marketplace</span>
          {product && (
            <span data-zone="แถบเตือนเขียนเข้า ZORT (ด่านความปลอดภัย · ตามคำสั่งคุณหนึ่ง 81c5f87a)" className="ml-auto self-center max-w-[640px] text-right text-[12px] leading-[16px] text-amber-800">
              ⚠️ แก้ใน ZORT โดยตรง · id {product.id} · <b>ส่งเฉพาะช่องที่เปลี่ยน</b> ช่องที่ลบให้ว่างจะไม่ถูกส่ง · ตอนส่งจริงท่อเช็คอีกรอบว่า id นี้ยังเป็นรหัส {product.sku} (ไม่ตรง = ไม่แก้) · เลขอ้างอิง {editRef} (กันส่งซ้ำ)
            </span>
          )}
        </div>
        {loading && <p className="text-[12.5px] text-gray-500 mt-2">กำลังถาม ZORT ว่าสินค้านี้คือ id ไหน…</p>}
        {loadErr && <p className="text-[12.5px] text-red-800 mt-2">ถาม ZORT ไม่สำเร็จ — <b>ยังไม่รู้ว่ามีสินค้านี้ไหม</b> (ไม่ได้แปลว่าไม่มี) · {loadErr} <button type="button" onClick={load} className="underline">ลองใหม่</button></p>}
        {notFound && <p className="text-[12.5px] text-amber-800 mt-2">ZORT ตอบว่า<b>ไม่มีสินค้ารหัส {sku} ตรงตัว</b> — แก้หรือลบจากจอนี้ไม่ได้ · <Link href="/core/stock/new" className="underline">เพิ่มเป็นสินค้าใหม่</Link></p>}
        <div className="mt-[30px] flex flex-col md:flex-row bg-white shadow-[0_3px_6px_#4165ed1a]">
          <nav className="md:w-[200px] shrink-0 text-[16px] border-r-[2px] border-[#f7f8fe]">
            {เมนู.map((m) => m.k === แผง
              ? <span key={m.k} className="block h-[46px] mb-[-3px] leading-[47px] pl-[16px] bg-[#eff2f9] border-l-[4px] border-[#4165ed] text-[#4165ed]">{m.t}</span>
              : <button key={m.k} type="button" disabled={!m.ได้} title={m.title} onClick={() => setแผง(m.k)}
                  className="block w-full text-left h-[44px] leading-[47px] pl-[20px] font-light text-[#868e96] disabled:cursor-not-allowed hover:text-[#4165ed] disabled:hover:text-[#868e96]">{m.t}</button>)}
          </nav>
          <div className="flex-1 min-w-0 pb-[39px]">
            <h2 className="h-[40px] leading-[40px] pl-[28px] border-b border-[#eff2f9] text-[14px] font-normal text-[#3e3e3e]">{เมนู.find((m) => m.k === แผง)?.t}</h2>
            {แผง === 'ทั่วไป' && (<>
              {หัวข้อ('ข้อมูล', 'mt-[18px] mb-[7px]')}
              {แถว('ประเภท', <span className="relative -top-[2px] block h-[57px] text-[15px] text-[#3e3e3e]" title={ล็อก}>
                <span className="flex items-center gap-3 h-[24px]"><input type="radio" checked readOnly tabIndex={-1} aria-disabled="true" className="w-[13px] h-[13px] accent-[#4165ed] pointer-events-none" />สินค้า</span>
                <span className="flex items-center gap-3 h-[24px] mt-[4px]"><input type="radio" checked={false} readOnly tabIndex={-1} aria-disabled="true" className="w-[13px] h-[13px] pointer-events-none" />บริการ</span></span>)}
              {แถว('รหัสสินค้า', <input value={product?.sku ?? sku} disabled readOnly title="เปลี่ยนรหัสผ่าน API ไม่ได้ — รหัสคือกุญแจของทั้งระบบ" className={ช่อง} />)}
              {แถว(<>ชื่อสินค้า <span className="text-red-500">*</span></>, <input value={f.name} disabled={!product} onChange={set('name')} className={ช่อง} />)}
              {แถว('หมวดหมู่', <><input disabled readOnly value={ค่าZ(product?.category)} placeholder="ไม่มีหมวดหมู่" title={ล็อก} className={ช่อง} />
                <span aria-disabled="true" className="block text-[14px] leading-[23px] mt-[4px] font-normal text-[#337ab7] cursor-not-allowed" title="สร้างหมวดหมู่ = เขียนเข้า ZORT — จอนี้ยังทำไม่ได้">+เพิ่มหมวดหมู่</span></>)}
              {แถว('ราคาขาย', <input value={เลข2(f.price, orig.price)} disabled={!product} inputMode="decimal" onChange={setเลข('price')} className={`${ช่อง} !max-w-[177px]`} />)}
              {แถว('ราคาซื้อ', <input value={เลข2(f.cost, orig.cost)} disabled={!product} inputMode="decimal" onChange={setเลข('cost')} title="ZORT มีแค่ราคาซื้อที่ตั้งไว้ ไม่ใช่ต้นทุนเฉลี่ย" className={`${ช่อง} !max-w-[177px]`} />)}
              {แถว('น้ำหนัก (กรัม)', <input disabled readOnly value={ค่าZ(product?.weight, true)} title={ล็อก} className={`${ช่อง} !max-w-[150px]`} />)}
              {แถว('ขนาด (ซม.)', <span className="flex gap-[30px] max-w-[385px]">{([['กว้าง', product?.width], ['ยาว', product?.length], ['สูง', product?.height]] as const).map(([t, v]) => <input key={t} disabled readOnly value={ค่าZ(v, true)} aria-label={`${t} (ซม.)`} title={ล็อก} className={`${ช่อง} !w-[108px]`} />)}</span>, 'pt-[10px] pb-[18px]')}
              {แถว('หน่วย', <input value={f.unit} disabled={!product} onChange={set('unit')} className={ช่อง} />)}
              {แถว('คำอธิบาย', <textarea disabled readOnly value={ค่าZ(product?.description)} title={ล็อก} className={`${ช่อง} block !h-[90px] resize-none`} />)}
              {แถว('Tag สินค้า', <><input disabled readOnly value={ค่าZ(product?.tag)} title={ล็อก} className={`${ช่อง} !max-w-[314px]`} />
                <span className="block text-[12px] leading-[18px] mt-[8px] text-[#868e96]">ใช้แบ่งประเภทของสินค้า เพื่อเพิ่มประสิทธิภาพในการค้นหาอย่างรวดเร็ว</span></>)}
              {หัวข้อ('สินค้าหลากคุณสมบัติ', 'mt-[19px] mb-[9px]')}
              {แถว(<>สินค้าหลาก<br />คุณสมบัติ</>, <input disabled title={ล็อก} className={ช่อง} />)}
              {แถวบันทึก}
            </>)}
            {แผง === 'บาร์โค้ด' && product && (<div className="pt-[35px]">
              {แถว('รหัสคิวอาร์โค้ดและบาร์โค้ด', <input value={f.barcode} onChange={set('barcode')} className={ช่อง} />)}
              {แถวบันทึก}
            </div>)}
            {แผง === 'รูป' && product && <div className="px-[28px]"><ProductImageBox id={product.id} sku={product.sku} imagepath={product.imagepath} realSendEnabled={REAL_SEND_ENABLED} /></div>}
          </div>
        </div>

        {/* 🔒 กล่องยืนยันแก้ — ขึ้นหลังกดบันทึกและทดลองผ่านเท่านั้น · โฟกัสเริ่มที่ยกเลิก */}
        {ยืนยันแก้ && product && (
          <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="pe-ok">
            <div className="bg-white rounded-[8px] shadow-xl w-full max-w-[560px] max-h-[85vh] overflow-y-auto p-5 font-['Boon',sans-serif]">
              <p id="pe-ok" className="text-[18px] font-medium text-[#3e3e3e] mb-1">{REAL_SEND_ENABLED ? 'ทดลองแก้ผ่านแล้ว — ยืนยันบันทึกเข้า ZORT จริง?' : 'ทดลองแก้ผ่านแล้ว — แต่จอนี้ยังแก้จริงไม่ได้'}</p>
              <p className="text-[12.5px] text-gray-500 mb-3">ทดลองก่อนทุกครั้ง ยังไม่เข้า ZORT · ยังไม่มีอะไรเข้า ZORT จนกว่าจะกดส่งจริง · แก้ช่องหลังทดลอง ต้องปิดกล่องแล้วกดบันทึกใหม่</p>
              <p className="text-[13px]">รหัส <b>{product.sku}</b> · id {product.id} · ช่องที่จะส่ง: <b>{Object.keys(changed).join(' · ') || '—'}</b>{cleared.length > 0 && <span className="text-amber-700"> · ช่องที่ลบให้ว่าง (ไม่ถูกส่ง): {cleared.join(' · ')}</span>}</p>
              <p className="text-[12.5px] text-gray-500 mt-1">เลขอ้างอิง (กันส่งซ้ำ): {editRef}</p>
              <div className="mt-2"><WriteResult r={res} /></div>
              {err && <p className="text-[12.5px] text-red-800 mt-2">⚠️ {err}</p>}
              {!REAL_SEND_ENABLED
                ? <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3">⚠️ <b>ยังไม่เปิดให้แก้จริง</b> — {เหตุที่ยังไม่เปิด('stock/[sku]/edit')}</p>
                : !dryOk && <p className="text-[12.5px] text-amber-800 mt-3">⚠️ เนื้อหาเปลี่ยนหลังทดลอง — ปิดกล่องแล้วกดบันทึกใหม่</p>}
              <div className="flex justify-end items-center gap-2 mt-4">
                <button autoFocus type="button" onClick={() => setยืนยันแก้(false)} disabled={busy}
                  className="text-[14px] px-5 h-[38px] rounded-full border border-[#adb5bd] text-[#3e3e3e] bg-white">ปิด</button>
                <PillSend พร้อมส่งจริง={!!editRef && dryOk && REAL_SEND_ENABLED} กำลังส่ง={busy}
                  onClick={() => sendEdit(true)}>บันทึกการแก้เข้า ZORT</PillSend>
              </div>
            </div>
          </div>
        )}

        {/* 🔒 กล่องลบ — ขึ้นเมื่อกด "ลบสินค้านี้…" เท่านั้น · ด่านเดิมครบ: พิมพ์รหัสซ้ำ · ทดลองลบก่อน · สต็อก 0 เป๊ะ · ปิดจนท่านอนุมัติ */}
        {เปิดลบ && product && (
          <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="pe-del">
            <div className="bg-white rounded-[8px] shadow-xl w-full max-w-[560px] max-h-[85vh] overflow-y-auto p-5 font-['Boon',sans-serif]">
              <p id="pe-del" className="text-[18px] font-medium text-red-900">🗑️ ลบสินค้านี้ออกจาก ZORT</p>
              <p className="text-[12.5px] text-red-900 mt-1 leading-relaxed">
                🔴 <b>ลบแล้วเอาคืนไม่ได้</b> · ท่อยอมลบเฉพาะเมื่อ<b>สต็อกใน ZORT เป็น 0 เป๊ะ</b> และ id ยังตรงกับรหัสนี้
                <br />สต็อกตอนนี้ใน ZORT: <b>{product.stock === null ? 'อ่านไม่ได้ (ท่อจะไม่ยอมลบ)' : product.stock.toLocaleString('th-TH')}</b>
                {!stockZero && product.stock !== null && ' — ต้องทำให้เป็น 0 ก่อน (ปรับยอดหรือขายออก)'}
              </p>
              <label className="block mt-3 max-w-[360px]">
                <span className="text-[12.5px] text-gray-700">พิมพ์รหัสสินค้า <b>{product.sku}</b> ซ้ำเพื่อยืนยัน</span>
                <input value={delConfirmSku} onChange={(e) => setDelConfirmSku(e.target.value)} className="w-full border border-red-300 rounded px-3 py-2 text-[14px] mt-1" />
              </label>
              <WriteResult r={delRes} />
              <div className="flex flex-wrap items-center gap-3 mt-3">
                <button type="button" onClick={() => sendDelete(false)} disabled={delBusy || !delRef}
                  className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50">
                  {delBusy ? 'กำลังส่ง…' : '🧪 ทดลองลบ (ยังไม่เข้า ZORT)'}
                </button>
                <button type="button" onClick={() => sendDelete(true)}
                  disabled={delBusy || !delRef || !delDryOk || delConfirmSku.trim() !== product.sku || !stockZero || !REAL_SEND_ENABLED}
                  className="text-[14px] font-semibold text-white rounded-full px-6 py-2 disabled-readable" style={{ background: '#c0392b' }}>ลบจริงใน ZORT</button>
                <button autoFocus type="button" onClick={() => setเปิดลบ(false)} disabled={delBusy} className="ml-auto text-[14px] px-5 h-[38px] rounded-full border border-[#adb5bd] text-[#3e3e3e] bg-white">ปิด</button>
              </div>
              {!REAL_SEND_ENABLED && <p className="text-[12.5px] text-amber-800 mt-2"><b>ยังไม่เปิดให้ลบจริง</b> — {เหตุที่ยังไม่เปิด('stock/[sku]/edit')}</p>}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 max-w-[820px]">
      <PageHead
        title={`แก้ไขสินค้า ${sku}`}
        summary={product
          ? <>แก้ใน ZORT โดยตรง · id ใน ZORT <b>{product.id}</b>{' | '}<span className="text-gray-400">เลขอ้างอิง: <b>{editRef}</b> (กันการส่งซ้ำ)</span></>
          : loading ? 'กำลังถาม ZORT…' : ''}
        actions={<Link href={`/core/stock/${encodeURIComponent(sku)}`} className="text-[12.5px] text-[#337ab7] hover:underline">← กลับหน้าสินค้า</Link>}
      />

      {loading && <div className="text-[12.5px] text-gray-500">กำลังถาม ZORT ว่าสินค้านี้คือ id ไหน…</div>}
      {loadErr && (
        <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5">
          ถาม ZORT ไม่สำเร็จ — <b>ยังไม่รู้ว่ามีสินค้านี้ไหม</b> (ไม่ได้แปลว่าไม่มี) · {loadErr}{' '}
          <button onClick={load} className="underline">ลองใหม่</button>
        </div>
      )}
      {notFound && (
        <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5">
          ZORT ตอบว่า<b>ไม่มีสินค้ารหัส {sku} ตรงตัว</b> — แก้หรือลบจากจอนี้ไม่ได้ ·
          {' '}<Link href="/core/stock/new" className="underline">เพิ่มเป็นสินค้าใหม่</Link>
        </div>
      )}

      {product && (
        <>
          <div className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded-md px-3.5 py-2.5 mb-4 leading-relaxed">
            ⚠️ <b>ส่งเฉพาะช่องที่เปลี่ยน</b> · ช่องที่ลบให้ว่างจะ<b>ไม่ถูกส่ง</b> (ยังไม่รู้ว่า ZORT จะล้างค่าหรือเมิน)
            · ตอนกดส่งจริง ท่อจะถาม ZORT อีกรอบว่า id {product.id} ยังเป็นรหัส {product.sku} — ไม่ตรงจะไม่แก้
          </div>

          <div className="bg-white border border-gray-200 rounded-md p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12.5px] text-gray-600">รหัสสินค้า (SKU)</span>
              <input value={product.sku} disabled className="w-full border border-gray-200 bg-gray-50 rounded px-3 py-2 text-[14px] mt-1" />
              <span className="block text-[11.5px] text-gray-400 mt-0.5">เปลี่ยนรหัสผ่าน API ไม่ได้ — รหัสคือกุญแจของทั้งระบบ</span>
            </label>
            <Field label="ชื่อสินค้า" value={f.name} onChange={set('name')} />
            <Field label="ราคาขาย" value={f.price} onChange={set('price')} />
            <Field label="ต้นทุน (ราคาซื้อที่ตั้งไว้)" value={f.cost} onChange={set('cost')} hint="ZORT มีแค่ราคาซื้อที่ตั้งไว้ ไม่ใช่ต้นทุนเฉลี่ย" />
            <Field label="หน่วยนับ" value={f.unit} onChange={set('unit')} />
            <Field label="บาร์โค้ด" value={f.barcode} onChange={set('barcode')} />
          </div>

          <div className="text-[12.5px] text-gray-500 mt-2">
            ช่องที่จะส่ง: {Object.keys(changed).length ? <b>{Object.keys(changed).join(' · ')}</b> : 'ยังไม่มี'}
            {cleared.length > 0 && <span className="text-amber-700"> · ช่องที่ลบให้ว่าง (ไม่ถูกส่ง): {cleared.join(' · ')}</span>}
          </div>

          {err && <div className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded-md px-3.5 py-2.5 mt-3">{err}</div>}
          <WriteResult r={res} />

          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button onClick={() => sendEdit(false)} disabled={busy || !editRef}
              className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50 hover:bg-gray-50">
              {busy ? 'กำลังส่ง…' : '🧪 ทดลองแก้ (ยังไม่เข้า ZORT)'}
            </button>
            <PillSend พร้อมส่งจริง={!!editRef && dryOk && REAL_SEND_ENABLED} กำลังส่ง={busy}
              onClick={() => sendEdit(true)}>บันทึกการแก้เข้า ZORT</PillSend>
            {!REAL_SEND_ENABLED
              ? <span className="text-[12.5px] text-amber-800"><b>ยังไม่เปิดให้แก้จริง</b> — {เหตุที่ยังไม่เปิด('stock/[sku]/edit')}</span>
              : !dryOk && <span className="text-[12.5px] text-gray-500">{okDry === '' ? 'ต้องกดทดลองแก้ให้ผ่านก่อน' : 'เนื้อหาเปลี่ยนหลังทดลอง — ต้องทดลองใหม่'}</span>}
          </div>

          {/* ── รูปสินค้า (t_mu108yr3) ── */}
          <ProductImageBox id={product.id} sku={product.sku} imagepath={product.imagepath} realSendEnabled={REAL_SEND_ENABLED} />

          {/* ── ลบสินค้า ── */}
          <div className="mt-8 border-2 border-red-200 rounded-md p-4 bg-red-50/40">
            <div className="text-[14px] font-semibold text-red-900">🗑️ ลบสินค้านี้ออกจาก ZORT</div>
            <p className="text-[12.5px] text-red-900 mt-1 leading-relaxed">
              🔴 <b>ลบแล้วเอาคืนไม่ได้</b> · ท่อยอมลบเฉพาะเมื่อ<b>สต็อกใน ZORT เป็น 0 เป๊ะ</b> และ id ยังตรงกับรหัสนี้
              <br />
              สต็อกตอนนี้ใน ZORT: <b>{product.stock === null ? 'อ่านไม่ได้ (ท่อจะไม่ยอมลบ)' : product.stock.toLocaleString('th-TH')}</b>
              {!stockZero && product.stock !== null && ' — ต้องทำให้เป็น 0 ก่อน (ปรับยอดหรือขายออก)'}
            </p>
            <label className="block mt-3 max-w-[360px]">
              <span className="text-[12.5px] text-gray-700">พิมพ์รหัสสินค้า <b>{product.sku}</b> ซ้ำเพื่อยืนยัน</span>
              <input value={delConfirmSku} onChange={(e) => setDelConfirmSku(e.target.value)}
                className="w-full border border-red-300 rounded px-3 py-2 text-[14px] mt-1" />
            </label>
            <WriteResult r={delRes} />
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <button onClick={() => sendDelete(false)} disabled={delBusy || !delRef}
                className="text-[14px] font-semibold text-gray-800 bg-white border-2 border-gray-300 rounded-full px-6 py-2 disabled:opacity-50">
                {delBusy ? 'กำลังส่ง…' : '🧪 ทดลองลบ (ยังไม่เข้า ZORT)'}
              </button>
              <button onClick={() => sendDelete(true)}
                disabled={delBusy || !delRef || !delDryOk || delConfirmSku.trim() !== product.sku || !stockZero || !REAL_SEND_ENABLED}
                className="text-[14px] font-semibold text-white rounded-full px-6 py-2 disabled-readable"
                style={{ background: '#c0392b' }}>
                ลบจริงใน ZORT
              </button>
              {!REAL_SEND_ENABLED && <span className="text-[12.5px] text-amber-800"><b>ยังไม่เปิดให้ลบจริง</b> — {เหตุที่ยังไม่เปิด('stock/[sku]/edit')}</span>}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
