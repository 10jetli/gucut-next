'use client'
/* 📐 การ์ด "สินค้าเคลื่อนไหวทั้งหมด" ของหน้ารายละเอียดหมวดหมู่แบบ ZORT (/Product/CategoryDetail · แถว 92)
 *  ท่อ (ตกลงกับ c9 30 ธ.ค. 2569): GET list=warehousemoves&category=<ชื่อหมวดตรงตัว>&limit=20&offset[&type]
 *    ⇒ rows[{ day, type, sku, name, qty, ref, party, status, from, to, unit?, at? }] · total|null · nextOffset · applied{ category, store, type, source:'zort-movement' }
 *    ที่มา ZORT GetMovementOrders + GetMovementTransfers · เรียง at ใหม่สุดก่อน · หน้าละ 20
 *    party/status = null เมื่อจับคู่ใบจากท่อไม่ได้ (GetMovement* ไม่มีชื่อคู่ค้า/สถานะ) ⇒ ขึ้น '—'
 *  ท่อจริง c9 24c8cec8: ใส่ category= แล้วเป็น zort-movement เอง · from/to ไม่ส่ง = 30 วันล่าสุด · at ส่วนใหญ่ null ⇒ ใช้ day · ZORT ล้ม = 503 {unknown:true, rows:null} ⇒ แถว — (ห้ามเป็น 0)
 *  🔴 ท่อยังไม่ขึ้น / ตอบผิด / applied.category ไม่ตรงหมวดนี้ ⇒ แถวว่าง "—" เหมือนเดิม (ไม่รู้ ≠ ไม่มี) · ห้ามแต่งแถว
 *  ผังคอลัมน์วัดจากภาพ ZORT z92 29 ธ.ค. (ดู colgroup) — อย่าแก้โดยไม่วัดใหม่
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import ZortCardTitle from './ZortCardTitle'
import ExportButton from './ExportButton'
import { คลาสตัวเลือก } from './formCtl'
import { TH, relDay } from './index'
import { fmtNum } from '@/lib/format'
import { ชนิดเคลื่อน as ชนิด, สถานะเคลื่อน as สถานะ } from './WarehouseDetailZ'

interface แถว { day: string | null; /** null = ใบโอนที่ไม่อยู่ในกระจก D1 (c9 24c8cec8) */ type: string | null; sku: string | null; name: string | null; qty: number | null; ref: string | null; party: string | null; status: string | null; from: string | null; to: string | null; unit?: string | null; at?: string | null }
const ต่อหน้า = 20
/** ขาย = ออก · ซื้อ = เข้า ⇒ ชื่อประเภทบอกทิศเอง โชว์เลขไม่ติดเครื่องหมายแบบ ZORT (title บอกทิศ) */
const ทิศตายตัว = new Set<string | null>(['sale', 'purchase'])
const ขีด = (v: string | null | undefined) => (v ? v : '—')
const แถวว่าง = 'h-[63px] bg-[#eff2f9] text-center text-[14px] text-[#3e3e3e]'

export default function CategoryMovesZ({ category }: { category: string }) {
  const [ประเภท, setประเภท] = useState('')
  const [หน้า, setหน้า] = useState(0)
  const [รอบ, setรอบ] = useState(0)
  const [d, setD] = useState<{ rows: แถว[]; total: number | null; มีต่อ: boolean } | null>(null)
  const [เหตุ, setเหตุ] = useState('')
  /** ท่อเคยตอบรูปที่ถูกอย่างน้อยหนึ่งครั้ง — ใช้เปิดตัวเลือก/ปุ่มรีเฟรช (ก่อนท่อขึ้นคงปิดไว้เหมือนเดิม) */
  const [ท่อพร้อม, setท่อพร้อม] = useState(false)
  /** รหัสคลัง → ชื่อคลัง จาก list=warehouses (ZORT โชว์ชื่อ เช่น "โกดัง" ในช่องจาก/ไป) · ถามไม่ได้ = โชว์รหัสตามที่ท่อส่ง */
  const [ชื่อคลัง, setชื่อคลัง] = useState<Record<string, string>>({})
  useEffect(() => {
    let dead = false
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).then((w) => {
      if (dead || !Array.isArray(w?.warehouses)) return
      const m: Record<string, string> = {}
      for (const x of w.warehouses as { code?: string; name?: string }[]) if (x?.code && x?.name) m[String(x.code)] = String(x.name)
      setชื่อคลัง(m)
    }).catch(() => {})
    return () => { dead = true }
  }, [])
  const คลัง = (v: string | null) => (v ? (ชื่อคลัง[v] ?? v) : '-')
  const url = (limit: number, offset: number) => `/api/web/core?${new URLSearchParams({ list: 'warehousemoves', category, limit: String(limit), offset: String(offset), ...(ประเภท ? { type: ประเภท } : {}) })}`
  useEffect(() => { setหน้า(0) }, [ประเภท, category])
  useEffect(() => {
    if (!category) return
    let dead = false
    setD(null); setเหตุ('')
    fetch(url(ต่อหน้า, หน้า * ต่อหน้า)).then((r) => r.json()).then((j) => {
      if (dead) return
      if (j?.error || !Array.isArray(j?.rows)) throw new Error(String(j?.error ?? 'ท่อยังไม่ส่งรายการเคลื่อนไหวของหมวด (list=warehousemoves&category=)'))
      if (String(j.applied?.category ?? '') !== category) throw new Error(`ท่อไม่ได้ยืนยันว่ากรองหมวด "${category}" (applied.category = ${j.applied?.category ?? 'ไม่มี'})`)
      setท่อพร้อม(true)
      setD({ rows: j.rows as แถว[], total: typeof j.total === 'number' ? j.total : null, มีต่อ: typeof j.nextOffset === 'number' })
    }).catch((e) => { if (!dead) setเหตุ(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, ประเภท, หน้า, รอบ])

  const หน้าทั้งหมด = d?.total != null ? Math.max(1, Math.ceil(d.total / ต่อหน้า)) : หน้า + (d?.มีต่อ ? 2 : 1)
  const ปุ่ม = (() => { const n = หน้าทั้งหมด; if (n <= 10) return Array.from({ length: n }, (_, i) => i); const กลาง = Math.floor(n / 2); return Array.from(new Set([0, 1, 2, 3, 4, กลาง - 1, กลาง, n - 3, n - 2, n - 1, หน้า - 1, หน้า, หน้า + 1].filter((i) => i >= 0 && i < n))).sort((a, b) => a - b) })()
  const มีแถว = !!d && d.rows.length > 0
  const ปิดเหตุ = 'ยังรีเฟรชไม่ได้ — ท่อไม่ส่งรายการเคลื่อนไหวรายเอกสาร'
  const ไอคอนรีเฟรช = <svg aria-hidden width="17" height="14" viewBox="0 0 17 14" fill="none" stroke="#868e96" strokeWidth="1.3" strokeLinecap="round"><path d="M14.5 5.5A6 6 0 0 0 3.3 4M2.5 8.5A6 6 0 0 0 13.7 10" /><path d="M14.8 1.8v3.9h-3.9M2.2 12.2V8.3h3.9" /></svg>

  return (
    <div className="bg-white rounded-[6px] mb-[1px]">{/* mb 1: บรรทัดพับ ⓘ ของเรา (~29) นั่งในช่องว่างใต้การ์ด ท้ายเว็บจึงตรง ZORT · วัดภาพ ZORT 9 ธ.ค.: หัวการ์ด 80 · หัวตาราง 44 · แถวว่าง 63 พื้น #eff2f9 · ท้ายการ์ด 72 */}
      <div className="flex flex-wrap items-center gap-3 pl-[24px] pr-[20px] pt-[20px] pb-[20px]">
        <div className="mr-auto"><ZortCardTitle วง28 รูป="▥">สินค้าเคลื่อนไหวทั้งหมด{ท่อพร้อม
          ? <button type="button" onClick={() => setรอบ((n) => n + 1)} title="รีเฟรชรายการเคลื่อนไหว" aria-label="รีเฟรชรายการเคลื่อนไหว" className="inline-grid place-items-center ml-[4px] align-middle">{ไอคอนรีเฟรช}</button>
          : <span title={ปิดเหตุ} className="inline-grid place-items-center ml-[4px] align-middle cursor-not-allowed">{ไอคอนรีเฟรช}</span>}</ZortCardTitle></div>
        <select disabled={!ท่อพร้อม} value={ประเภท} onChange={(e) => setประเภท(e.target.value)} aria-label="ประเภทการเคลื่อนไหว"
          title={ท่อพร้อม ? undefined : 'ยังเลือกชนิดการเคลื่อนไหวไม่ได้ — ท่อไม่ส่งรายการเคลื่อนไหวรายเอกสาร'}
          className={คลาสตัวเลือก(`font-['Lato','Boon',sans-serif] text-[12px] text-[#555] h-[38px] border border-[#ccc] rounded px-2 py-1 bg-white ${ท่อพร้อม ? '' : 'cursor-not-allowed'}`, 'max-w-full')}>
          <option value="">สินค้าเคลื่อนไหวทั้งหมด</option>
          {ท่อพร้อม && Object.entries(ชนิด).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] table-fixed">
          {/* วัดภาพ ZORT z92 29 ธ.ค.: หัวคอลัมน์เริ่ม 38·108·188·505·569 · จำนวน ชิดขวาจบ 779 · จาก 795 · ไป 914 · วันที่ 1027 (เดิม 9 ธ.ค. 71·79·315·71·220·54·133·99) */}
          {/* 31 ธ.ค. c16 ภาพ z92 ทั้งแบบปิด (v2015) และไม่ปิด (zc6) ตรงกัน: ชื่อสินค้าตัดที่ x659 · ป้ายสถานะ 690–741 อยู่กลางคอลัมน์ ⇒ ชื่อ 294 · สถานะ 87 จัดกลาง (รวมเท่าเดิม 381 · คอลัมน์หลังรายการขยับตามตัวปิดฝั่ง ZORT จึงไม่แตะ) */}
          <colgroup>{[70, 80, 294, 87, 169, 56, 119, 113].map((w, i) => <col key={i} style={{ width: w }} />)}<col /></colgroup>
          <thead className="bg-[#e9ecef]">
            <tr>{['ประเภท', 'รหัสสินค้า', 'ชื่อสินค้า', 'สถานะ', 'รายการ', 'จำนวน', 'จาก', 'ไป', 'วันที่'].map((h) => <th key={h} className={`${TH} !px-[9px] ${h === 'จำนวน' ? 'text-right !pr-[7px]' : h === 'สถานะ' ? 'text-center' : 'text-left'}`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {!มีแถว ? (
              <tr><td colSpan={9} className={แถวว่าง}
                title={เหตุ ? `ยังดึงไม่ได้ — ${เหตุ} · ไม่รู้ ≠ ไม่มี` : !d ? 'กำลังโหลด…' : หน้า > 0 ? 'หน้านี้เลยท้ายรายการแล้ว' : 'ท่อยืนยันว่าหมวดนี้ไม่มีรายการเคลื่อนไหว'}>—</td></tr>
            ) : d!.rows.map((r, i) => (
              <tr key={`${r.ref}-${r.sku}-${i}`} className="align-top even:bg-[#f8f9fa] text-[14px] leading-5 text-[#3e3e3e] [&>td]:px-[9px] [&>td]:py-2">
                <td>{r.type ? (ชนิด[r.type] ?? r.type) : '—'}</td>
                <td className="break-words">{r.sku ? <Link href={`/core/stock?q=${encodeURIComponent(r.sku)}`} className="text-[#337ab7] hover:underline">{r.sku}</Link> : '—'}</td>
                <td className="break-all">{r.name && r.sku ? <Link href={`/core/stock?q=${encodeURIComponent(r.sku)}`} className="text-[#337ab7] hover:underline">{r.name}</Link> : ขีด(r.name)}</td>{/* ภาพ ZORT z92: ชื่อตัดกลางคำ (Ti/tanium) */}
                <td className="text-center">{r.status ? <span className={`inline-block px-3 py-1 rounded-[24px] text-[14px] leading-[14px] ${/void|cancel/i.test(r.status) ? 'bg-red-50 text-red-700' : r.status === 'Success' ? 'bg-[#cefff1] text-[#1f9070]' : 'bg-amber-50 text-amber-800'}`}>{สถานะ[r.status] ?? r.status}</span> : '—'}</td>{/* ภาพ ZORT z92: ป้ายเขียว "สำเร็จ" */}
                <td className="break-words" title={r.party ? `คู่ค้า: ${r.party}` : undefined}><span className="text-[#4165ed]">{ขีด(r.ref)}</span></td>{/* ZORT ไม่โชว์คู่ค้าในช่องนี้ ⇒ ย้ายเข้า title */}
                <td className="text-right tabular-nums !pr-[7px]" title={typeof r.qty === 'number' ? `${ทิศตายตัว.has(r.type) ? (r.type === 'sale' ? 'ออก ' : 'เข้า ') : ''}${fmtNum(ทิศตายตัว.has(r.type) ? Math.abs(r.qty) : r.qty)}${r.unit ? ` ${r.unit}` : ''}` : 'ไม่รู้จำนวน'}>
                  {typeof r.qty === 'number' ? fmtNum(ทิศตายตัว.has(r.type) ? Math.abs(r.qty) : r.qty) : '—'}
                </td>
                <td className="break-words" title={r.from ?? undefined}>{คลัง(r.from)}</td>
                <td className="break-words" title={r.to ?? undefined}>{คลัง(r.to)}</td>{/* ภาพ ZORT z92: ว่าง = "-" */}
                <td className="whitespace-nowrap" title={r.at ?? r.day ?? undefined}>{r.day ? relDay(r.day.slice(0, 10)) : r.at ? relDay(r.at.slice(0, 10)) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* 31 ธ.ค. c16 แถบเลขหน้าตามภาพ ZORT ไม่ปิด zc6/z92: 1 2 3 4 5 … 351 352 … 701 702 703 (ต้น 5 · กลาง 2 · ท้าย 3) · ปุ่มเริ่ม x250 สูง 28 ห่าง 8 · เลข 1 หลักกว้าง 25 / 3 หลัก 39 · ขอบ #adb5bd · หน้าปัจจุบัน #dee2e6 · "..." สีเข้มไม่มีระยะเพิ่ม */}
      <div className="flex flex-wrap items-center justify-end gap-3 pl-[20px] pr-[20px] pt-[22px] pb-[23px]">
        {มีแถว && หน้าทั้งหมด > 1 && (
          <div className="mr-auto flex flex-wrap gap-[8px]">
            {ปุ่ม.map((i, k) => (
              <span key={i} className="flex gap-[8px]">
                {k > 0 && i - ปุ่ม[k - 1] > 1 && <span className="self-center text-[12px] text-[#3e3e3e]">...</span>}
                <button type="button" onClick={() => setหน้า(i)} className={`min-w-[25px] h-[28px] px-[9px] text-[12px] text-[#3e3e3e] border border-[#adb5bd] rounded-[3px] ${i === หน้า ? 'bg-[#dee2e6]' : 'bg-white'}`}>{i + 1}</button>
              </span>
            ))}
          </div>
        )}
        {มีแถว ? (
          <ExportButton เมนูZORT label="Download Excel" spec={{
            filename: `เคลื่อนไหวหมวด-${category}${ประเภท ? `-${ประเภท}` : ''}`,
            title: `สินค้าเคลื่อนไหวทั้งหมด หมวด ${category}`,
            scope: `หมวด ${category}${ประเภท ? ` · ประเภท${ชนิด[ประเภท] ?? ประเภท}` : ' · ทุกประเภท'}`,
            note: 'ที่มา ZORT GetMovementOrders/GetMovementTransfers · คู่ค้า/สถานะว่าง = จับคู่ใบไม่ได้ (ไม่รู้ ไม่ใช่ไม่มี) · จำนวน ขาย=ลบ ซื้อ=บวก',
            limit: 100, /* ท่อ zort-movement รับ limit 1–100 */
            fetchPage: async (offset: number, limit: number) => {
              const j = await fetch(url(limit, offset)).then((r) => r.json())
              if (j?.error || !Array.isArray(j?.rows)) throw new Error(String(j?.error ?? 'ดึงรายการไม่สำเร็จ'))
              if (String(j.applied?.category ?? '') !== category) throw new Error('ท่อไม่ได้ยืนยันหมวด')
              return { rows: j.rows as แถว[], total: typeof j.total === 'number' ? j.total : null, done: typeof j.nextOffset !== 'number' }
            },
            header: ['วันเวลา', 'ประเภท', 'รหัสสินค้า', 'ชื่อสินค้า', 'จำนวน', 'หน่วย', 'รายการ', 'คู่ค้า', 'สถานะ', 'จาก', 'ไป'],
            toRow: (r: แถว) => [r.at ?? r.day, r.type ? (ชนิด[r.type] ?? r.type) : null, r.sku, r.name, r.qty, r.unit ?? null, r.ref, r.party, r.status, r.from, r.to],
          }} />
        ) : (
          <span title="ยังไม่มีข้อมูลให้ส่งออก (ท่อยังไม่ส่งรายการเคลื่อนไหวของหมวด)" className="inline-flex items-center gap-1 h-[28px] px-[10px] border border-[#adb5bd] rounded-[4px] bg-white text-[13px] font-medium text-[#3e3e3e] cursor-not-allowed"><svg aria-hidden width="11" height="13" viewBox="0 0 11 13" fill="none" stroke="#3e3e3e" strokeWidth="1.1"><path d="M1 1h6l3 3v8H1z" /><path d="M3.5 6l4 4M7.5 6l-4 4" /></svg>Download Excel</span>
        )}
      </div>
    </div>
  )
}
