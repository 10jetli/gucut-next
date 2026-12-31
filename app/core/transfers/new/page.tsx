'use client'
// คลัง → รายการโอนสินค้า → สร้างรายการโอนสินค้า — ผังจาก ZORT `/Warehouse/AddTransfer` (ภาพอ่านอย่างเดียว z21_at · 21 ธ.ค. 2569 · VH1272)
// ผัง ZORT (พิกัดจากภาพ): ลิงก์กลับ "‹ รายการโอนสินค้า" y86 · หัว "สร้างรายการโอนสินค้า" y105 · การ์ดข้อมูล y163–526 x230–1394
//   ป้าย x280 · ช่อง x453 กว้าง 315 · ช่องบน y233/293/353/413/467 (สูง 40/34/34/34/40) · จาก/ไป เป็น select · วันที่ = ช่องเทา + ✖ + ปฏิทิน
//   การ์ดสินค้า y557–985: ปุ่ม เลือกสินค้า x1288–1374 · หัวตาราง y632 สูง 37 x250–1374 · แถว: # · [เลือก] · รหัส x371 · ชื่อ x684 · จำนวน x997–1322 · ✕
//   "+ เพิ่มสินค้า" y743 · เส้นคั่น y795 · หมายเหตุ กล่อง x394 404×130 · ใต้การ์ด: กลับ (ซ้าย) · บันทึก แคปซูล x1294–1394 y1016
// ข้อมูลจริงเท่านั้น (อ่านอย่างเดียว GET): คลังจาก list=warehouses · ชื่อสินค้าจาก list=zortproducts (ค้นตามรหัสที่พิมพ์) · วันที่ = วันนี้ตามเวลาไทย
// 🔴 จอนี้ไม่เขียนข้อมูล — ทุกช่องเป็นค่าในจอเท่านั้น · ปุ่มบันทึกพาไปเครื่องมือโอนเดิม (/catalog/index.html#trf) ซึ่งสร้างใบได้จริง
//    เลขใบ (ZORT ออกเลข TF- ให้ตอนสร้าง) = เราไม่รู้ล่วงหน้า ⇒ ช่องว่าง ไม่เดาเลข
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import ไอคอนZ from '@/components/zort/ZortIcon'
import { วันที่ZORT } from '@/lib/zort-date'

const เครื่องมือโอน = '/catalog/index.html#trf'
const เหตุบันทึก = 'จอนี้ยังไม่สร้างใบโอนเอง — กดบันทึกแล้วจะพาไปเครื่องมือโอนสินค้า (สร้างใบได้จริง) · ค่าที่กรอกในจอนี้ไม่ถูกส่งไป ต้องกรอกที่นั่น'
const ช่อง = 'h-[40px] border border-[#adb5bd] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] outline-none focus:border-[#80bdff]'
const เลือกช่อง = 'h-[34px] w-full appearance-none border border-[#cccccc] rounded-[4px] bg-white pl-3 pr-8 text-[13px] text-[#3e3e3e] outline-none focus:border-[#80bdff]'

interface คลัง { code: string; name: string }
interface บรรทัด { id: number; sku: string; name: string; qty: string; หา?: 'กำลังหา' | 'ไม่พบ' | '' }

function แถว({ ป้าย, children, สูง = 60, ป้ายลง = 0 }: { ป้าย: string; children: ReactNode; สูง?: number; ป้ายลง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span style={ป้ายลง ? { paddingTop: ป้ายลง } : undefined} className="w-[188px] shrink-0 pl-[15px] text-[16px] leading-[23px] font-medium text-[#3e3e3e]">{ป้าย}</span>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
/** 1 ม.ค. c21 (ส้ม feb0eb44 · ภาพ s0340/z110 x261–274 y593–606): ไอคอนหัวการ์ดสินค้าของ ZORT = กล่องมองหน้าตรง (ฝาคางหมู + เส้นกลางฝา + ตัวกล่อง)
 *  ไม่ใช่ลูกบาศก์ 3 มิติของ ไอคอนZ 📦 ⇒ วาดเองในจอนี้ (ไม่แตะ ZortIcon ที่หลายจอใช้) */
function กล่องหน้าตรง() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#4165ed" strokeWidth="1.1" strokeLinejoin="round">
      <path d="M2.5 1.5h10.5l1.5 5h-13zM1.5 6.5v8h13v-8M7.75 1.5v5" />
    </svg>
  )
}
function หัว({ children, ขวา, รูป, ระยะ, ช่องไฟ = 'gap-[10px]' }: { children: string; ขวา?: ReactNode; รูป: string | ReactNode; ระยะ: string; ช่องไฟ?: string }) {
  return (
    <div className={`flex items-center justify-between ${ระยะ}`}>
      <p className={`flex items-center ${ช่องไฟ} text-[20px] font-bold text-[#3e3e3e]`}>
        {/* 1 ม.ค. c21 ภาพ s0340/z110: วงของ ZORT ทั้งสองการ์ดสี #d0daff (เดิม #e0e7fd อ่อนกว่า) */}
        <span aria-hidden className="w-[30px] h-[30px] rounded-full bg-[#d0daff] flex items-center justify-center">{typeof รูป === 'string' ? <ไอคอนZ k={รูป} size={17} color="#4165ed" /> : รูป}</span>{children}
      </p>{ขวา}
    </div>
  )
}
function เลือกคลัง({ ค่า, ตั้ง, รายชื่อ, ผิด }: { ค่า: string; ตั้ง: (v: string) => void; รายชื่อ: คลัง[] | null; ผิด: string }) {
  return (
    <div className="relative w-full max-w-[315px]">
      <select value={ค่า} onChange={(e) => ตั้ง(e.target.value)} disabled={!รายชื่อ?.length}
        title={ผิด ? `ดึงรายชื่อคลังไม่ได้ — ${ผิด}` : รายชื่อ ? undefined : 'กำลังโหลดรายชื่อคลัง…'} className={เลือกช่อง}>
        {รายชื่อ?.length ? รายชื่อ.map((w) => <option key={w.code} value={w.code}>{w.name || w.code}</option>)
          : <option value="">{ผิด ? '— ดึงรายชื่อคลังไม่ได้' : ''}</option>}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-[13px] top-[14px] border-x-[4px] border-t-[4px] border-x-transparent border-t-[#3e3e3e]" />
    </div>
  )
}

/** 31 ธ.ค. c18 (ตรวจ2 รอบคิว 2 + คุณ1): ปุ่ม เลือกสินค้า/เลือก เดิมแค่ย้ายเคอร์เซอร์ (บอกเหตุใน title อย่างเดียว) ⇒ กล่องเลือกจริง
 *  ค้นจาก list=zortproducts (GET อ่านอย่างเดียว · ตัวเดียวกับที่หาชื่อตอนพิมพ์รหัส) · กดแถวแล้วเติมรหัส+ชื่อลงบรรทัดนั้น · ค่าในจอเท่านั้น ไม่ส่งอะไรเข้า ZORT
 *  สินค้าที่ไม่มีรหัสใน ZORT เลือกไม่ได้ (โอนต้องอ้างรหัส) ⇒ แถวปิดพร้อมเหตุที่เห็นบนจอ */
interface ผลค้น { sku: string; name: string; noSku: boolean }
/** จำนวนแถวต่อการค้นหนึ่งครั้ง — ส่งเป็น limit ให้ท่อ และใช้ค่าเดียวกันในข้อความบนจอ */
const ค้นทีละ = 20
function กล่องเลือกสินค้า({ ปิด, เลือก }: { ปิด: () => void; เลือก: (sku: string, name: string) => void }) {
  const [คำ, setคำ] = useState('')
  const [ผล, setผล] = useState<ผลค้น[] | null>(null)
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    let dead = false
    setผล(null); setผิด('')
    const t = setTimeout(() => {
      const qs = new URLSearchParams({ list: 'zortproducts', limit: String(ค้นทีละ), offset: '0' })
      if (คำ.trim()) qs.set('q', คำ.trim())
      fetch(`/api/web/core?${qs}`).then(async (r) => {
        const d = await r.json().catch(() => null)
        if (!r.ok || !Array.isArray(d?.rows)) throw new Error(String(d?.error ?? `เซิร์ฟเวอร์ตอบ ${r.status}`))
        return d.rows as { sku?: unknown; name?: unknown; noSku?: unknown }[]
      }).then((rows) => {
        if (!dead) setผล(rows.map((r) => ({ sku: String(r.sku ?? ''), name: r.name == null ? '' : String(r.name), noSku: !!r.noSku || !String(r.sku ?? '').trim() })))
      }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setผล([]) } })
    }, 300)
    return () => { dead = true; clearTimeout(t) }
  }, [คำ])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') ปิด() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [ปิด])
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 pt-[80px]" onClick={ปิด}>
      <div role="dialog" aria-modal="true" aria-label="เลือกสินค้า" onClick={(e) => e.stopPropagation()} className="w-[640px] max-w-[92vw] rounded-[6px] bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-[#eeeeee] px-[20px] py-[14px]">
          <p className="text-[18px] font-bold text-[#3e3e3e]">เลือกสินค้า</p>
          <button type="button" aria-label="ปิด" onClick={ปิด} className="text-[18px] text-[#868e96] hover:text-[#3e3e3e]">✕</button>
        </div>
        <div className="px-[20px] pt-[14px]">
          <input autoFocus value={คำ} onChange={(e) => setคำ(e.target.value)} placeholder="ค้นหารหัสหรือชื่อสินค้า" className={`${ช่อง} w-full`} />
          <p className="mt-[6px] text-[12px] text-[#868e96]">จากรายการสินค้า ZORT · แสดงไม่เกิน {ค้นทีละ} รายการ พิมพ์เพื่อค้นต่อ</p>
        </div>
        <div className="mt-[8px] max-h-[50vh] overflow-y-auto px-[20px] pb-[16px] text-[14px] text-[#3e3e3e]">
          {ผล === null ? <p className="py-[10px] text-[#868e96]">กำลังค้น…</p>
            : ผิด ? <p className="py-[10px] text-amber-800">⚠️ ค้นรายการสินค้าไม่ได้ — {ผิด} · พิมพ์รหัสในช่องแทนได้</p>
            : !ผล.length ? <p className="py-[10px] text-[#868e96]">ไม่พบสินค้า “{คำ.trim()}”</p>
            : ผล.map((r, i) => r.noSku
              ? <div key={`n${i}`} className="flex gap-[12px] border-b border-[#f1f1f1] py-[8px] text-[#adb5bd]"><span className="w-[160px] shrink-0">—</span><span className="flex-1 min-w-0 truncate">{r.name || '—'}</span><span className="shrink-0 text-[12px]">ไม่มีรหัสใน ZORT เลือกโอนไม่ได้</span></div>
              : <button key={`${r.sku}-${i}`} type="button" onClick={() => เลือก(r.sku, r.name)} className="flex w-full gap-[12px] border-b border-[#f1f1f1] py-[8px] text-left hover:bg-[#f1f3f9]"><span className="w-[160px] shrink-0 truncate">{r.sku}</span><span className="flex-1 min-w-0 truncate">{r.name || '—'}</span></button>)}
        </div>
      </div>
    </div>
  )
}

let รหัสแถว = 1
const แถวว่าง = (): บรรทัด => ({ id: รหัสแถว++, sku: '', name: '', qty: '', หา: '' })

export default function AddTransfer() {
  const [คลังทั้งหมด, setคลังทั้งหมด] = useState<คลัง[] | null>(null)
  const [คลังผิด, setคลังผิด] = useState('')
  const [จาก, setจาก] = useState('')
  const [ไป, setไป] = useState('')
  const [วันนี้, setวันนี้] = useState('')
  const [อ้างอิง, setอ้างอิง] = useState('')
  const [หมายเหตุ, setหมายเหตุ] = useState('')
  const [แถวสินค้า, setแถวสินค้า] = useState<บรรทัด[]>(() => [แถวว่าง()])
  const ช่องรหัส = useRef<Record<number, HTMLInputElement | null>>({})
  const ช่องวัน = useRef<HTMLInputElement | null>(null)
  /** กล่องเลือกสินค้า: เปิดให้บรรทัดไหน (null = ปิด) */
  const [เลือกให้, setเลือกให้] = useState<number | null>(null)
  const ปิดกล่อง = useCallback(() => setเลือกให้(null), [])
  /* 1 ม.ค. c21 แถว 110 (ส้ม feb0eb44 · แนวเดียวกับแถว 20 ของ c14 fb12c236): ZORT เติมเลขใบโอนถัดไปไว้ในช่อง "รายการ" ⇒ คิดจากเลขใบโอนจริงในระบบเรา
     list=transfers (GET เดิมของจอรายการโอน · ท่อเรียง number ได้ ef3165f4) q=TF-ปีเดือน เรียงเลขมากไปน้อย ⇒ เลขมากสุดของเดือนนี้ + 1
     เลขใบโอนทุกใบรูป TF-ปปปปดดNNN (เช่น TF-202610025 · ดูจอรายการโอน) · ห้ามแต่ง: ท่อไม่เรียงให้ / อ่านไม่ได้ / เดือนนี้ยังไม่มีใบในระบบเรา ⇒ ช่องว่าง + เหตุใน title
     ⚠️ ช่องนี้ไม่ส่งค่า (จอนี้ไม่สร้างใบเอง) ⇒ ZORT ออกเลขจริงตอนสร้างใบ อาจเลื่อนถ้ามีใบใหม่เข้ามาก่อน */
  const [เลขถัดไป, setเลขถัดไป] = useState<{ เลข: string; จาก: string } | null>(null)
  const [เหตุไม่มีเลข, setเหตุไม่มีเลข] = useState('กำลังหาเลขใบโอนล่าสุดในระบบเรา')
  useEffect(() => {
    const [ปี, เดือน] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date()).split('-').map(Number)
    if (!ปี || !เดือน) return
    const หัวเลข = `TF-${ปี}${String(เดือน).padStart(2, '0')}`
    /* เผื่อใบที่วันที่ใบอยู่เดือนก่อนแต่เลขเป็นเดือนนี้ ⇒ ค้นตั้งแต่วันแรกของเดือนก่อน */
    const จากวัน = เดือน === 1 ? `${ปี - 1}-12-01` : `${ปี}-${String(เดือน - 1).padStart(2, '0')}-01`
    let เลิก = false
    fetch(`/api/web/core?list=transfers&limit=5&offset=0&q=${encodeURIComponent(หัวเลข)}&from=${จากวัน}&sort=number&dir=desc`)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((j) => {
        if (เลิก) return
        if (!j || !Array.isArray(j.rows)) { setเหตุไม่มีเลข('อ่านรายการใบโอนจากระบบเราไม่ได้ ⇒ ไม่รู้เลขถัดไป (ไม่เดาเลข)'); return }
        if (j.applied?.sort !== 'number' || j.applied?.dir !== 'desc' || j.applied?.sortDefaulted === true) { setเหตุไม่มีเลข('ท่อรายการใบโอนไม่ได้เรียงตามเลขให้ ⇒ หาเลขมากสุดไม่ได้ (ไม่เดาเลข)'); return }
        const เจอ = (j.rows as { number?: unknown }[]).map((r) => (typeof r?.number === 'string' ? r.number : ''))
          .map((n) => n.match(new RegExp(`^${หัวเลข}(\\d{3,})$`))).find((m): m is RegExpMatchArray => !!m)
        /* เดือนนี้ยังไม่มีใบเลย (ท่อตอบ total 0 จริง) ⇒ ใบแรกของเดือน = 001 · ข้อมูลจริง (วัด3 1 ม.ค. GET list=transfers sort=number asc):
           TF-202607001 · TF-202608001 · TF-202609001 · TF-202610001 · TF-202611001 · TF-202612001 ทุกเดือนเริ่ม 001 (3 หลัก) */
        if (!เจอ) {
          if (j.total === 0 && j.rows.length === 0) { setเลขถัดไป({ เลข: `${หัวเลข}001`, จาก: '' }); return }
          setเหตุไม่มีเลข(`อ่านเลขใบโอน ${หัวเลข}… จากระบบเราไม่ได้ ⇒ ไม่รู้เลขถัดไป (ไม่เดาเลข)`); return
        }
        setเลขถัดไป({ เลข: หัวเลข + String(Number(เจอ[1]) + 1).padStart(เจอ[1].length, '0'), จาก: เจอ[0] })
      })
    return () => { เลิก = true }
  }, [])
  /** ปุ่มบนการ์ด: เติมบรรทัดว่างบรรทัดแรก · ไม่มีบรรทัดว่าง = เพิ่มบรรทัดใหม่ */
  const เปิดเลือกบนการ์ด = () => {
    const ว่าง = แถวสินค้า.find((x) => !x.sku.trim())
    if (ว่าง) { setเลือกให้(ว่าง.id); return }
    const ใหม่ = แถวว่าง(); setแถวสินค้า((xs) => [...xs, ใหม่]); setเลือกให้(ใหม่.id)
  }

  useEffect(() => {
    /* วันที่ตั้งต้น = วันนี้ตามเวลาไทย (แบบ ZORT) · ทำในจอหลังโหลด กันวันของเครื่องเซิร์ฟเวอร์ไม่ตรง */
    setวันนี้(วันที่ZORT(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date())))
    let dead = false
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).then((w) => {
      if (dead) return
      if (!Array.isArray(w?.warehouses)) throw new Error(String(w?.error ?? w?.skip ?? 'ท่อไม่ส่งรายชื่อคลัง'))
      const ws: คลัง[] = w.warehouses.map((x: { code: string; name?: string }) => ({ code: String(x.code), name: String(x.name || x.code) }))
      setคลังทั้งหมด(ws)
      /* ZORT ตั้งต้น จาก/ไป = ตัวเลือกแรกทั้งคู่ */
      /* 31 ธ.ค. c10 (คุณ1 อนุมัติ): มาจากเมนู ⋮ หน้าคลัง (แถว 35) ⇒ ?to=รหัส (โอนเข้า) / ?from=รหัส (โอนออก)
         เลือกให้เฉพาะรหัสที่มีจริงในรายชื่อคลัง · ไม่ตรง/ไม่ส่ง = ตัวเลือกแรกเหมือนเดิม · ค่าในจอเท่านั้น ไม่ส่งอะไรเข้า ZORT */
      const qs = new URLSearchParams(window.location.search)
      const มีจริง = (c: string | null) => (c && ws.some((x) => x.code === c) ? c : null)
      if (ws[0]) { setจาก(มีจริง(qs.get('from')) ?? ws[0].code); setไป(มีจริง(qs.get('to')) ?? ws[0].code) }
    }).catch((e) => { if (!dead) { setคลังผิด(String(e instanceof Error ? e.message : e)); setคลังทั้งหมด([]) } })
    return () => { dead = true }
  }, [])

  const แก้แถว = (id: number, ค่า: Partial<บรรทัด>) => setแถวสินค้า((xs) => xs.map((x) => (x.id === id ? { ...x, ...ค่า } : x)))
  /** พิมพ์รหัสเสร็จ ⇒ หาชื่อจริงจาก list=zortproducts (GET) · ตรงรหัสเป๊ะเท่านั้น ไม่เดา */
  const หาชื่อ = async (id: number, sku: string) => {
    const s = sku.trim()
    if (!s) { แก้แถว(id, { หา: '' }); return }
    แก้แถว(id, { หา: 'กำลังหา' })
    try {
      const d = await fetch(`/api/web/core?${new URLSearchParams({ list: 'zortproducts', q: s, limit: '20', offset: '0' })}`).then((r) => r.json())
      const hit = Array.isArray(d?.rows) ? d.rows.find((r: { sku?: unknown }) => String(r.sku ?? '').toLowerCase() === s.toLowerCase()) : null
      if (hit) แก้แถว(id, { sku: String(hit.sku), name: hit.name == null ? '' : String(hit.name), หา: '' })
      else แก้แถว(id, { หา: 'ไม่พบ' })
    } catch { แก้แถว(id, { หา: 'ไม่พบ' }) }
  }
  const ปรับจำนวน = (id: number, d: number) => setแถวสินค้า((xs) => xs.map((x) => {
    if (x.id !== id) return x
    const n = Math.max(0, (Number(x.qty) || 0) + d)
    return { ...x, qty: String(n) }
  }))

  return (
    <div className="pt-[27px] pl-[24px] pr-[39px] pb-[53px]">{/* วัดรอบ 1 (C1_at_1 · 10.0): ทุกอย่างต่ำกว่า ZORT 8px · ท้ายหน้าสูงกว่า 9 ⇒ บนขึ้น · pb 33→49 · 29 ธ.ค. c8 z2812b: หน้าสั้นกว่า 4 ⇒ 53 */}
      <Link href="/core/transfers" className="flex w-fit items-center gap-[6px] text-[15px] leading-[20px] text-[#337ab7] hover:underline"><svg aria-hidden width="8" height="12" viewBox="0 0 8 12"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>รายการโอนสินค้า</Link>
      <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e]">สร้างรายการโอนสินค้า</h1>

      <div className="mt-[28px] bg-white rounded-[6px] pl-[35px] pr-6 pt-[25px]">
        <div className="ml-[18px]"><หัว รูป="📄" ระยะ="-mt-[5px] mb-[20px]" ช่องไฟ="gap-[15px]">ข้อมูล</หัว></div>
        <แถว ป้าย="รายการ"><input value={เลขถัดไป?.เลข ?? ''} readOnly aria-label={เลขถัดไป ? 'รายการ (เลขใบโอนถัดไปที่คาด · ช่องนี้ไม่ส่งค่า)' : 'เลขใบโอน (ZORT ออกให้ตอนบันทึก)'}
          title={เลขถัดไป
            ? `เลขใบโอนถัดไปที่คาด: ${เลขถัดไป.จาก ? `ต่อจาก ${เลขถัดไป.จาก} ซึ่งเป็นเลขมากสุดของเดือนนี้ในระบบเรา` : 'ระบบเรายังไม่มีใบโอนของเดือนนี้ ⇒ ใบแรกของเดือน (ใบโอนทุกเดือนเริ่ม 001)'} · ZORT ออกเลขจริงเองตอนสร้างใบ (ถ้ามีใบใหม่เข้ามาก่อน เลขจะเลื่อน) · ช่องนี้ไม่ส่งค่า — จอนี้ไม่สร้างใบเอง: กดบันทึกแล้วไปสร้างที่เครื่องมือโอน`
            : `เลขใบโอน ZORT ออกให้ตอนสร้างใบ — ${เหตุไม่มีเลข} · จอนี้ไม่สร้างใบเอง: กดบันทึกแล้วไปสร้างที่เครื่องมือโอน`}
          /* 29 ธ.ค. คุณ1: ห้ามเดาเลข ห้ามใส่ข้อความแทน · 1 ม.ค. ส้ม feb0eb44: เติมเลขถัดไปจากเลขจริงในระบบเรา (ไม่ใช่เดา) หาไม่ได้ = ว่างเหมือนเดิม */ className={`${ช่อง} w-full max-w-[315px] cursor-default`} /></แถว>
        <แถว ป้าย="จาก"><เลือกคลัง ค่า={จาก} ตั้ง={setจาก} รายชื่อ={คลังทั้งหมด} ผิด={คลังผิด} /></แถว>
        <แถว ป้าย="ไป"><เลือกคลัง ค่า={ไป} ตั้ง={setไป} รายชื่อ={คลังทั้งหมด} ผิด={คลังผิด} /></แถว>
        <แถว ป้าย="วันที่" สูง={54}>
          <span className="inline-flex">
            <input readOnly value={วันนี้} title="วันที่ของใบ (ตั้งต้น = วันนี้) · กดปฏิทินเพื่อเลือกวัน · กด ✖ เพื่อล้าง" className={`${ช่อง} w-[236px] !h-[34px] !rounded-r-none !bg-[#eeeeee] !border-[#cccccc] cursor-default`} />
            {/* 31 ธ.ค. ตรวจ2/คุณ1: ✖ กับปฏิทินเดิมเป็นรูปเฉย ๆ ⇒ ใช้ได้จริง (ล้างค่า / เปิดตัวเลือกวันที่ของเบราว์เซอร์) · ขนาด/สีเดิม ภาพไม่เปลี่ยน */}
            <button type="button" aria-label="ล้างวันที่" title="ล้างวันที่" onClick={() => setวันนี้('')}
              className="w-[39px] h-[34px] border border-l-0 border-[#cccccc] bg-[#eeeeee] flex items-center justify-center text-[17px] text-[#555555]"><span aria-hidden>✖</span></button>{/* 1 ม.ค. วัด3 s0100: ปุ่ม ZORT พื้นเทา ไอคอนเข้ม #555 ปฏิทินทึบ (เดิมอ่อน #868e96 + ▦) */}
            <button type="button" aria-label="เลือกวันที่" title="เลือกวันที่"
              onClick={() => { const el = ช่องวัน.current; if (!el) return; try { el.showPicker() } catch { el.focus(); el.click() } }}
              className="relative w-[39px] h-[34px] border border-l-0 border-[#cccccc] rounded-r-[4px] bg-[#eeeeee] flex items-center justify-center text-[#555555]">
              <svg aria-hidden width="13" height="14" viewBox="0 0 13 14" fill="currentColor"><rect x="2.5" y="0" width="2" height="3" rx=".5" /><rect x="8.5" y="0" width="2" height="3" rx=".5" /><path d="M0 3.5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1V5H0z" /><path fillRule="evenodd" d="M0 5.8h13V13a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1zM1.5 7v1.6h2V7zm3 0v1.6h2V7zm3 0v1.6h2V7zm3 0v1.6h1.5V7zM1.5 9.6v1.6h2V9.6zm3 0v1.6h2V9.6zm3 0v1.6h2V9.6zm3 0v1.6h1.5V9.6z" /></svg>
              <input ref={ช่องวัน} type="date" tabIndex={-1} aria-hidden onChange={(e) => { if (e.target.value) setวันนี้(วันที่ZORT(e.target.value)) }}
                className="absolute inset-0 w-full h-full opacity-0 pointer-events-none" />
            </button>
          </span>
        </แถว>
        <แถว ป้าย="อ้างอิง" ป้ายลง={8} /* 29 ธ.ค. c8: ZORT ป้ายกลางช่อง (ตัวอักษร y479 · เดิม 471) */><input value={อ้างอิง} onChange={(e) => setอ้างอิง(e.target.value)} className={`${ช่อง} w-full max-w-[315px]`} /></แถว>
      </div>

      <div className="mt-[30px] bg-white rounded-[6px] pl-[20px] pr-[20px] pt-[20px] pb-[40px]">
        <div className="ml-[3px]">
          <หัว รูป={<กล่องหน้าตรง />} ระยะ="mb-[15px]" ขวา={
            <button type="button" onClick={เปิดเลือกบนการ์ด} aria-haspopup="dialog"
              title="เลือกสินค้าจากรายการสินค้า ZORT ลงบรรทัดว่างบรรทัดแรก"
              className="h-[40px] px-[12px] inline-flex items-center border border-[#adb5bd] rounded-[4px] text-[14px] text-[#3e3e3e]">เลือกสินค้า</button>
          }>สินค้า</หัว>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[1124px] text-[14px] text-[#3e3e3e]">
            <div className="flex h-[37px] items-center bg-[#e8ecef] font-['Kanit',sans-serif] font-normal">{/* c21 31 ธ.ค. ภาพ s2200/z110: หัวคอลัมน์ ZORT = Kanit 14 น้ำหนักปกติ (หมึก "รหัสสินค้า" 54px = Kanit-Regular 14 · Boon หนา 14 ได้ 48) */}
              <span className="w-[45px] shrink-0 text-center text-[12px] font-['Boon',sans-serif] text-[#868e96]">#</span>
              <span className="w-[76px] shrink-0 self-stretch border-b border-[#dddddd]" aria-hidden />
              <span className="w-[305px] shrink-0 pl-[1px]">รหัสสินค้า</span>
              <span className="w-[305px] shrink-0 ml-[8px] pl-[1px]">ชื่อสินค้า <span className="text-red-500">*</span></span>
              <span className="w-[326px] shrink-0 ml-[8px] pr-[2px] text-right">จำนวน <span className="text-red-500">*</span></span>
            </div>
            {แถวสินค้า.map((l, i) => (
              <div key={l.id} className="flex items-start h-[95px] pt-[7px] pb-[8px]" /* 29 ธ.ค. c8 (z2812b/z110): แถว ZORT สูง 95 — ปุ่ม ▲▼ ของช่องจำนวนตกลงบรรทัดใต้ช่อง · # กับ เลือก อยู่กลางแถว · ช่อง/✕ ชิดบน */>
                <span className="w-[45px] shrink-0 self-center text-center text-[12px] text-[#868e96]"><span className="inline-block max-w-[21px] overflow-hidden whitespace-nowrap align-bottom">{i + 1}</span></span>{/* 1 ม.ค. c21 (ส้ม feb0eb44 · s0340/z110 x263–282): ช่อง # ของ ZORT เป็นเซลล์แคบ ~21px · เลขจริงถึง 3 หลัก (12px) ยังพอดี · ภาพเทียบ ZORT ตัดจุดตามช่องนี้ ⇒ เราตัดเท่ากัน */}
                <span className="w-[76px] shrink-0 self-center pl-[11px]">
                  <button type="button" onClick={() => setเลือกให้(l.id)} aria-haspopup="dialog" title="เลือกสินค้าจากรายการสินค้า ZORT ลงบรรทัดนี้"
                    className="h-[28px] w-[44px] inline-flex items-center justify-center border border-[#adb5bd] rounded-[3px] text-[12px]">เลือก</button>
                </span>
                <input ref={(el) => { ช่องรหัส.current[l.id] = el }} value={l.sku} onChange={(e) => แก้แถว(l.id, { sku: e.target.value, หา: '' })}
                  onBlur={(e) => void หาชื่อ(l.id, e.target.value)}
                  title={l.หา === 'ไม่พบ' ? 'ไม่พบรหัสนี้ในรายการสินค้า ZORT' : l.หา === 'กำลังหา' ? 'กำลังหาชื่อสินค้า…' : 'พิมพ์รหัสสินค้า แล้วชื่อจะขึ้นจากรายการสินค้าจริง'}
                  className={`${ช่อง} w-[302px] shrink-0 ${l.หา === 'ไม่พบ' ? '!border-amber-500' : ''}`} />
                <input value={l.name} onChange={(e) => แก้แถว(l.id, { name: e.target.value })} title={l.name} className={`${ช่อง} w-[303px] shrink-0 ml-[8px]`} />
                <div className="w-[326px] shrink-0 ml-[8px]">{/* 29 ธ.ค. c8: ZORT ช่องจำนวน x992–1195 ขอบ #ccc · ▲ x992–1026 y715–754 · ▼ x1030–1064 y716–753 (บรรทัดใต้ช่อง) */}
                  <input inputMode="decimal" value={l.qty} onChange={(e) => แก้แถว(l.id, { qty: e.target.value.replace(/[^\d.]/g, '') })} className={`${ช่อง} block w-[204px] text-right !border-[#cccccc]`} />
                  <div className="flex items-start">
                    <button type="button" aria-label="เพิ่มจำนวน" onClick={() => ปรับจำนวน(l.id, 1)} className="-mt-[1px] w-[35px] h-[40px] grid place-items-center border border-[#cccccc] rounded-[4px] bg-white"><span aria-hidden className="border-x-[4px] border-b-[4px] border-x-transparent border-b-[#333333]" /></button>
                    <button type="button" aria-label="ลดจำนวน" onClick={() => ปรับจำนวน(l.id, -1)} className="ml-[3px] w-[35px] h-[38px] grid place-items-center border border-[#cccccc] rounded-[4px] bg-white"><span aria-hidden className="border-x-[4px] border-t-[4px] border-x-transparent border-t-[#333333]" /></button>
                  </div>
                </div>
                <button type="button" aria-label="ลบแถว" onClick={() => setแถวสินค้า((xs) => (xs.length > 1 ? xs.filter((x) => x.id !== l.id) : [แถวว่าง()]))}
                  className="w-[52px] h-[36px] shrink-0 pl-[22px] text-left text-[#337ab7]">✕</button>
              </div>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => setแถวสินค้า((xs) => [...xs, แถวว่าง()])}
          className="mt-[7px] mb-[-2px] h-[39px] flex items-center pl-[12px] pr-[10px] text-[16px] text-[#8691a6] hover:text-[#3e3e3e]">{/* c21 31 ธ.ค. ภาพ s2200/z110: ตัวบางสีเทาอ่อน ไอคอนบวกเส้น แบบเดียวกับจอแก้ใบโอน (แถว 113) */}<svg aria-hidden width="11" height="11" viewBox="0 0 11 11" stroke="currentColor" strokeWidth="1.4" className="mr-[7px]"><path d="M5.5 0v11M0 5.5h11" /></svg>เพิ่มสินค้า</button>
        <div className="mt-[26px] border-t border-[#eeeeee] pt-[20px] flex items-start">
          <span className="w-[144px] shrink-0 text-[16px] font-semibold text-[#3e3e3e]">หมายเหตุ</span>
          <textarea value={หมายเหตุ} onChange={(e) => setหมายเหตุ(e.target.value)} className="w-full max-w-[404px] h-[130px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#80bdff]" />
        </div>
      </div>

      <div className="mt-[30px] flex items-center gap-3">
        <Link href="/core/transfers" className="ml-[31px] text-[16px] font-semibold text-[#868e96] hover:underline">กลับ</Link>
        {/* 31 ธ.ค. ตรวจ2 ข้อ 1 + คุณ1: เดิมคำเตือนมีแค่ title ปุ่ม (คอมเมนต์อ้าง placeholder ช่อง รายการ ซึ่งไม่มีแล้ว) ⇒ ค่าที่กรอกหายเงียบ
            ⇒ บรรทัด ⚠️ เห็นเสมอแบบหน้า edit · อยู่แถวเดียวกับปุ่ม ⇒ หน้าไม่สูงขึ้น · ปุ่มยังพาไปเครื่องมือโอนเดิม (คุณ1 ตัดสิน 31 ธ.ค.: ยังคง /catalog) */}
        <p data-zone="บรรทัดเตือนบันทึกจากจอนี้ไม่ได้ (ตรวจ2 31 ธ.ค.)" className="ml-auto text-right text-[12px] text-amber-800">⚠️ หน้านี้ยังบันทึกใบโอนไม่ได้ ให้ใช้เครื่องมือโอนสินค้า · กดบันทึกแล้วจะไปที่นั่น <span className="text-gray-600">(ค่าที่กรอกในหน้านี้ไม่ถูกส่งไป ต้องกรอกใหม่)</span></p>
        <Link href={เครื่องมือโอน} title={เหตุบันทึก}
          className="w-[101px] h-[42px] shrink-0 rounded-full bg-[#4165ed] text-white text-[16px] inline-flex items-center justify-center hover:opacity-90">บันทึก</Link>
      </div>
      {เลือกให้ !== null && (
        <กล่องเลือกสินค้า ปิด={ปิดกล่อง}
          เลือก={(sku, name) => { const id = เลือกให้; แก้แถว(id, { sku, name, หา: '' }); setเลือกให้(null); setTimeout(() => ช่องรหัส.current[id]?.focus(), 0) }} />
      )}
    </div>
  )
}
