'use client'
/* 📐 ส่วนข้อมูลของหน้ารายละเอียดคลังแบบ ZORT (/Warehouse/Details · ภาพ 5 ธ.ค. 2569 zort-ui/20261205/wd.png)
 *  ท่อ (CEO 5 ธ.ค. ใบ 1205-211736 · GET ทั้งหมด):
 *   - list=warehousecatvalue&warehouse= → {known, rows[{category,value,valueAvailable,skus}], totalValue, collectedAtUtc, reason?}
 *     known:false (KLD/ANJ) ⇒ **ห้ามวาดวงกลม 0** เขียนเหตุ
 *   - list=warehousemoves&warehouse=[&type][&limit&offset] → rows[{day,type,sku,name,qty,ref,party,status,from,to}] · total · nextOffset
 *     โอน/ปรับ/ยอดยกมา มีแต่หัวใบ ⇒ sku/name/qty null ⇒ '—' (ไม่ใช่ 0)
 *  คลัง = (ร้าน, รหัส) — ไม่ส่ง store ให้ท่อเดาจากใบจริง แล้วอ่าน applied.store มาบอกบนจอ
 */
import { คลาสตัวเลือก } from './formCtl'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { Fragment, useEffect, useState } from 'react'
import ZortCardTitle from './ZortCardTitle'
import ZortPie from './ZortPie'
import ExportButton from './ExportButton'
import { fmtMoney, fmtNum } from '@/lib/format'
import { relDay } from './index'
import Link from 'next/link'
import { findOrderId } from '@/lib/open-order'

const สีหลัก = ['#97aefc', '#f2938c', '#3b8df0', '#f6c344', '#13af82', '#a78bfa', '#ef7d32', '#6b7280', '#5ec2e6', '#e57fb7']
/** ตรวจ 21:38 P3: เกิน 10 หมวดไม่วนสีซ้ำ — สีที่ 11+ เดินวงล้อสีแบบมุมทอง (ไม่ชนกันในวงเดียว) */
/* โหมด ZORT (ภาพ /Warehouse/Details 7 ธ.ค. รอ 30 วิ): ZORT วนสีชุดเดียวกัน 6 สี — ลอกลำดับจากจุดคำอธิบาย */
const สีZORT = ['#97adfd', '#ff8373', '#2f8dde', '#ffda83', '#ffa3ca', '#9bd1ff']
const สีวงที่ = (i: number) => (เหมือนZORT ? สีZORT[i % สีZORT.length] : i < สีหลัก.length ? สีหลัก[i] : `hsl(${Math.round((i * 137.508) % 360)} 65% 62%)`)
const เวลาไทย = (utc?: string) => {
  if (!utc) return ''
  const d = new Date(utc.replace(' ', 'T') + (utc.endsWith('Z') ? '' : 'Z')); if (Number.isNaN(d.getTime())) return utc
  const t = new Date(d.getTime() + 7 * 3600e3).toISOString(); return `${Number(t.slice(8, 10))}/${Number(t.slice(5, 7))}/${Number(t.slice(0, 4)) + 543}`
}

/** ตัดชื่อหมวดให้พอกว้าง (แทน truncate ของ CSS ที่ใช้ใน <svg> ไม่ได้) — วัดด้วยแบบอักษรเดียวกับที่วาด Arial 12 */
let ไม้วัด: CanvasRenderingContext2D | null | undefined
function ตัดให้พอ(t: string, กว้าง: number) {
  if (ไม้วัด === undefined) { ไม้วัด = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d'); if (ไม้วัด) ไม้วัด.font = '12px Arial, sans-serif' }
  if (!ไม้วัด || ไม้วัด.measureText(t).width <= กว้าง) return t
  let n = t.length
  while (n > 1 && ไม้วัด.measureText(t.slice(0, n) + '…').width > กว้าง) n--
  return t.slice(0, n) + '…'
}

export function WarehouseCatPieZ({ code }: { code: string }) {
  const [d, setD] = useState<{ known: boolean; rows: { category: string; value: number | null }[]; reason: string; at: string } | null>(null)
  const [เหตุ, setเหตุ] = useState('')
  const [หน้า, setหน้า] = useState(0)
  useEffect(() => {
    let dead = false
    setD(null); setเหตุ(''); setหน้า(0) /* ตรวจ 21:38 P3: เปลี่ยนคลังล้างของเก่า */
    fetch(`/api/web/core?${new URLSearchParams({ list: 'warehousecatvalue', warehouse: code })}`).then((r) => r.json()).then((j) => {
      if (dead) return
      if (j?.error || typeof j?.known !== 'boolean') throw new Error(String(j?.error ?? 'ท่อยังไม่ส่งมูลค่ารายหมวด (list=warehousecatvalue)'))
      /* ตรวจ 21:38 P3: ท่อต้องยืนยันว่ากรองคลังนี้ — ไม่ยืนยัน = ไม่แสดง (กันป้าย "คลัง X" บนข้อมูลที่ไม่ได้กรอง) */
      const ยืนยัน = j.applied?.warehouse ?? j.warehouse
      /* ตรวจ 22:04 P3: ไม่ส่งคลังกลับมา = ไม่ยืนยัน = ไม่แสดง (เข้มเท่า MovementZ) */
      if (ยืนยัน === undefined || ยืนยัน === null || String(ยืนยัน) !== code) throw new Error(`ท่อไม่ได้ยืนยันว่ากรองคลัง ${code} (ตอบ ${ยืนยัน ?? 'ไม่มี'})`)
      setD({ known: j.known, rows: Array.isArray(j.rows) ? j.rows : [], reason: String(j.reason ?? ''), at: String(j.collectedAtUtc ?? '') })
    }).catch((e) => { if (!dead) setเหตุ(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
  }, [code])
  const แถว = (d?.rows ?? []).filter((r) => typeof r.value === 'number' && r.value > 0).sort((a, b) => (b.value as number) - (a.value as number))
  /** ตรวจ 21:38 P2: หมวดที่ไม่รู้มูลค่า (null) / ติดลบ ห้ามหายเงียบ — นับแล้วบอกบนจอ · วงกลมคิด % จากหมวดที่รู้ค่าเท่านั้น */
  const ไม่รู้ = (d?.rows ?? []).filter((r) => typeof r.value !== 'number').length
  const ติดลบ = (d?.rows ?? []).filter((r) => typeof r.value === 'number' && r.value < 0).length
  const รวม = แถว.reduce((a, r) => a + (r.value as number), 0)
  const ต่อหน้า = 8, หน้าทั้งหมด = Math.max(1, Math.ceil(แถว.length / ต่อหน้า))
  return (
    <div className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a] px-5 pt-4 pb-5 min-h-[380px]">
      <ZortCardTitle วงฟอร์ม รูป="↗">มูลค่าสินค้าคงเหลือ รายหมวดหมู่</ZortCardTitle>{/* 30 ธ.ค. c16 วัด z111: วงหัวการ์ดจอนี้ 27 (x852-878 y796-822) ไม่ใช่ 34 */}
      {เหตุ ? <p className="mt-[110px] mx-auto max-w-[300px] text-center text-[12.5px] text-amber-800">⚠️ ยังวาดวงกลมไม่ได้ — {เหตุ} · <b>ไม่ใช่ว่ามูลค่าเป็นศูนย์</b></p>
        : !d ? <p className="mt-6 text-[12.5px] text-gray-400">กำลังโหลด…</p>
        : !d.known ? <p className="mt-[110px] mx-auto max-w-[320px] text-center text-[12.5px] text-amber-800">⚠️ ยังไม่รู้มูลค่ารายหมวดของคลังนี้ — {d.reason || 'ท่อไม่มีข้อมูลรายหมวดของคลังนี้'} · <b>ไม่ใช่ว่ามูลค่าเป็นศูนย์</b></p>
        : แถว.length === 0 ? (ไม่รู้ > 0
          ? <p className="mt-[110px] mx-auto max-w-[320px] text-center text-[12.5px] text-amber-800">⚠️ ยังไม่รู้มูลค่าของ {fmtNum(ไม่รู้)} หมวด — วาดวงกลมไม่ได้ · <b>ไม่ใช่ว่ามูลค่าเป็นศูนย์</b></p>
          : <p className="mt-6 text-[12.5px] text-gray-500">ท่อตอบว่าคลังนี้ไม่มีมูลค่าคงเหลือในหมวดใด{ติดลบ ? ` (มี ${ติดลบ} หมวดติดลบ)` : ''}</p>)
        : เหมือนZORT ? (
          <>
            {/* 29 ธ.ค. c6 (ภาพ z111 VH2850): วงกลม + คำอธิบายสีของ ZORT เป็นภาพกราฟก้อนเดียว 528×300 (x250 y840) ⇒ ตัวปิดข้อมูลปิดทั้งก้อน
                ของเราเดิมเป็นวง <svg> 185 + คำอธิบายเป็นตัวหนังสือ ⇒ ปิดแค่วง · วาดเป็น <svg> ก้อนเดียวขนาดเท่า ZORT (แบบไลบรารีกราฟ) ให้ปิดเท่ากันสองฝั่ง
                ข้อมูล/ตำแหน่งวง/คำอธิบาย/ปุ่มเลื่อนหน้าเหมือนเดิมทุกอย่าง (วงกลาง x456 y1000 ตามที่จูนไว้ 9 ธ.ค.) */}
            <svg width={528} height={300} className="block mt-[14px]" role="img" aria-label="สัดส่วนมูลค่าคงเหลือรายหมวดหมู่ พร้อมคำอธิบายสี">
              <defs><clipPath id={`wcp-${code}`}><rect x={323} y={0} width={150} height={300} /></clipPath></defs>
              <g transform="translate(114 68)">
                <ZortPie ป้าย="สัดส่วนมูลค่าคงเหลือรายหมวดหมู่" ขนาด={185} รู={0.38} ชิ้น={แถว.map((r, i) => ({ ค่า: r.value as number, สี: สีวงที่(i) }))} />
              </g>
              <g clipPath={`url(#wcp-${code})`} fontFamily="Arial, sans-serif" fontSize={12} fill="#3e3e3e">
                {แถว.slice(หน้า * ต่อหน้า, หน้า * ต่อหน้า + ต่อหน้า).map((r, k) => {
                  const i = หน้า * ต่อหน้า + k, y = 68 + k * 20
                  return <g key={r.category}>
                    <title>{`${r.category}: ${fmtMoney(r.value as number)} บาท (${((r.value as number) / รวม * 100).toFixed(1)}%)`}</title>
                    <circle cx={329} cy={y + 10} r={6} fill={สีวงที่(i)} />
                    <text x={341} y={y + 14}>{ตัดให้พอ(r.category, 132)}</text>
                  </g>
                })}
              </g>
              {หน้าทั้งหมด > 1 && (
                <text x={323} y={68 + Math.min(ต่อหน้า, แถว.length - หน้า * ต่อหน้า) * 20 + 18} fontFamily="Arial, sans-serif" fontSize={12} fill="#4165ed" className="select-none">
                  <tspan role="button" aria-label="หน้าก่อน" fill={หน้า === 0 ? '#d1d5db' : '#4165ed'} className={หน้า === 0 ? '' : 'cursor-pointer'} onClick={() => { if (หน้า > 0) setหน้า((h) => h - 1) }}>▲</tspan>
                  <tspan>{` ${หน้า + 1}/${หน้าทั้งหมด} `}</tspan>
                  <tspan role="button" aria-label="หน้าถัดไป" fill={หน้า >= หน้าทั้งหมด - 1 ? '#d1d5db' : '#4165ed'} className={หน้า >= หน้าทั้งหมด - 1 ? '' : 'cursor-pointer'} onClick={() => { if (หน้า < หน้าทั้งหมด - 1) setหน้า((h) => h + 1) }}>▼</tspan>
                </text>
              )}
            </svg>
            {(ไม่รู้ > 0 || ติดลบ > 0) && <p className="text-[11.5px] text-amber-800">⚠️ วงกลมคิดจาก {fmtNum(แถว.length)} หมวดที่รู้มูลค่า{ไม่รู้ ? ` · ไม่รู้มูลค่า ${fmtNum(ไม่รู้)} หมวด (ไม่อยู่ในวง)` : ''}{ติดลบ ? ` · ติดลบ ${fmtNum(ติดลบ)} หมวด (ไม่อยู่ในวง)` : ''}</p>}
            {d.at && <p className="zort-note text-[11px] text-gray-400">มูลค่าจากจอหมวดหมู่ ZORT · คัดเมื่อ {เวลาไทย(d.at)}</p>}
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-6 mt-[88px] ml-[114px]">{/* 9 ธ.ค. ภาพคู่ 12:05: จุดกลางวง ZORT ขวากว่า 74 ต่ำกว่า 48 */}
            <ZortPie ป้าย="สัดส่วนมูลค่าคงเหลือรายหมวดหมู่" ขนาด={185} รู={เหมือนZORT ? 0.38 : 0} ชิ้น={แถว.map((r, i) => ({ ค่า: r.value as number, สี: สีวงที่(i) }))} />
            <div className="font-['Arial',sans-serif] text-[12px] leading-[20px] text-[#3e3e3e] min-w-0">
              {แถว.slice(หน้า * ต่อหน้า, หน้า * ต่อหน้า + ต่อหน้า).map((r, k) => {
                const i = หน้า * ต่อหน้า + k
                return <p key={r.category} title={`${r.category}: ${fmtMoney(r.value as number)} บาท (${((r.value as number) / รวม * 100).toFixed(1)}%)`} className="truncate max-w-[150px]">
                  <span className="inline-block w-3 h-3 rounded-full align-middle mr-1.5" style={{ background: สีวงที่(i) }} />{r.category}</p>
              })}
              {หน้าทั้งหมด > 1 && (
                <p className="mt-1 text-[12px] text-[#4165ed] select-none">
                  <button type="button" disabled={หน้า === 0} onClick={() => setหน้า((h) => h - 1)} className="disabled:text-gray-300">▲</button>
                  {' '}{หน้า + 1}/{หน้าทั้งหมด}{' '}
                  <button type="button" disabled={หน้า >= หน้าทั้งหมด - 1} onClick={() => setหน้า((h) => h + 1)} className="disabled:text-gray-300">▼</button>
                </p>
              )}
            </div>
            {(ไม่รู้ > 0 || ติดลบ > 0) && <p className="basis-full text-[11.5px] text-amber-800">⚠️ วงกลมคิดจาก {fmtNum(แถว.length)} หมวดที่รู้มูลค่า{ไม่รู้ ? ` · ไม่รู้มูลค่า ${fmtNum(ไม่รู้)} หมวด (ไม่อยู่ในวง)` : ''}{ติดลบ ? ` · ติดลบ ${fmtNum(ติดลบ)} หมวด (ไม่อยู่ในวง)` : ''}</p>}
            {d.at && <p className="zort-note basis-full text-[11px] text-gray-400">มูลค่าจากจอหมวดหมู่ ZORT · คัดเมื่อ {เวลาไทย(d.at)}</p>}
          </div>
        )}
    </div>
  )
}

export const ชนิดเคลื่อน: Record<string, string> = { sale: 'ขาย', purchase: 'ซื้อ', transfer: 'โอน', adjust: 'ปรับ', initial: 'ยอดยกมา' }
export const สถานะเคลื่อน: Record<string, string> = { Success: 'สำเร็จ', Pending: 'รอดำเนินการ', Voided: 'ยกเลิก', Void: 'ยกเลิก', Cancelled: 'ยกเลิก' }
const ชนิด = ชนิดเคลื่อน
const สถานะ = สถานะเคลื่อน
interface แถวเคลื่อน { day: string; /** null = ใบโอนที่ไม่อยู่ในกระจก D1 (ท่อ zort-movement) */ type: string | null; sku: string | null; name: string | null; qty: number | null; ref: string | null; party: string | null; status: string | null; from: string | null; to: string | null; /** ท่อ zort-movement (c9): หน่วย + วันเวลาไทย yyyy-MM-dd HH:mm:ss · ไม่มี = ไม่ส่ง */ unit?: string | null; at?: string | null }
/** คำตอบท่อ (JSON ดิบ) + แหล่งที่ใช้ */
type ผลถาม = { j: ReturnType<typeof JSON.parse>; แหล่ง: 'zort' | 'กระจก' }
const ต่อหน้า = 20
/** ประเภทที่ชื่อบอกทิศเอง (ขาย = ออก · ซื้อ = เข้า) — เอาเครื่องหมายออกได้แบบ ZORT */
const ทิศตายตัว = new Set<string | null>(['sale', 'purchase'])

export function WarehouseMovesZ({ code }: { code: string }) {
  const [ประเภท, setประเภท] = useState('')
  const [หน้า, setหน้า] = useState(0)
  /** แหล่ง: zort = ท่อ zort-movement (GetMovementOrders/Transfers · c9 24c8cec8 · 30 วันล่าสุด) · กระจก = เส้นเดิม (ใช้เมื่อ ZORT ล้ม/ท่อไม่ยืนยัน) */
  const [d, setD] = useState<{ rows: แถวเคลื่อน[]; total: number | null; มีต่อ: boolean; ร้าน: string; แหล่ง: 'zort' | 'กระจก' } | null>(null)
  const [รู้จำนวน, setรู้จำนวน] = useState<{ key: string; total: number | null } | null>(null)
  const [เหตุ, setเหตุ] = useState('')
  /** ตรวจใช้งาน 31 ธ.ค.: ZORT กดรหัส/ชื่อ/เลขใบในตารางนี้ได้ — ใบขายต้องหา id จริงจากเลขใบก่อน (lib/open-order) เปิดไม่ได้ = บอกเหตุ ไม่เดา */
  const [เปิดใบ, setเปิดใบ] = useState<{ ref: string; msg: string } | null>(null)
  const เปิดใบขาย = async (ref: string) => {
    setเปิดใบ({ ref, msg: '' })
    const r = await findOrderId(ref)
    if (r.ok) window.location.href = `/core/sales/detail?id=${encodeURIComponent(r.id)}`
    else setเปิดใบ({ ref, msg: r.msg })
  }
  const url = (limit: number, offset: number, zort = true) => `/api/web/core?${new URLSearchParams({ list: 'warehousemoves', warehouse: code, ...(zort ? { source: 'zort' } : {}), limit: String(limit), offset: String(offset), ...(ประเภท ? { type: ประเภท } : {}) })}`
  useEffect(() => { setหน้า(0) }, [ประเภท, code])
  useEffect(() => {
    let dead = false
    setD(null); setเหตุ('')
    /* ZORT ก่อน (ข้อมูลเดียวกับจอ ZORT) · ล้ม (503 unknown) / ไม่ยืนยัน zort-movement ⇒ ถอยไปกระจกเดิม พร้อมคำเตือนเดิม — ไม่โชว์ว่าเป็น 0 */
    const ถาม = (zort: boolean) => fetch(url(ต่อหน้า, หน้า * ต่อหน้า, zort)).then((r) => r.json())
    ถาม(true).then((j): ผลถาม | Promise<ผลถาม> => (Array.isArray(j?.rows) && !j?.error && j.applied?.source === 'zort-movement' ? { j, แหล่ง: 'zort' } : ถาม(false).then((k) => ({ j: k, แหล่ง: 'กระจก' as const })))).then(({ j, แหล่ง }) => {
      if (dead) return
      if (j?.error || !Array.isArray(j?.rows)) throw new Error(String(j?.error ?? 'ท่อยังไม่ส่งรายการเคลื่อนไหวของคลัง (list=warehousemoves)'))
      if (String(j.applied?.warehouse ?? '') !== code) throw new Error(`ท่อไม่ได้ยืนยันว่ากรองคลัง ${code} (applied.warehouse = ${j.applied?.warehouse ?? 'ไม่มี'})`)
      const total = typeof j.total === 'number' ? j.total : null
      setรู้จำนวน({ key: `${code}|${ประเภท}`, total })
      setD({ rows: j.rows, total, มีต่อ: typeof j.nextOffset === 'number', ร้าน: String(j.applied?.store ?? j.store ?? ''), แหล่ง })
    }).catch((e) => { if (!dead) setเหตุ(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, ประเภท, หน้า])
  const total = รู้จำนวน?.key === `${code}|${ประเภท}` ? รู้จำนวน.total : null
  const หน้าทั้งหมด = total !== null ? Math.max(1, Math.ceil(total / ต่อหน้า)) : หน้า + (d?.มีต่อ ? 2 : 1)
  const ปุ่ม = (() => {
    const n = หน้าทั้งหมด; if (n <= 9) return Array.from({ length: n }, (_, i) => i)
    /* ZORT r111 (หน้า 1 ของ 2635): 1–5 … 1317 1318 … 2633–2635 = สูตรเดียวกับ pagesรายงาน ใน PageNav (คู่กลาง = floor(total/(ต่อหน้า×2))) · ตรวจ2 30 ธ.ค. */
    if (เหมือนZORT && total !== null) {
      const m = Math.max(1, Math.floor(total / (ต่อหน้า * 2)))
      const [g1, g2] = หน้า + 1 > m ? [m - 1, m] : [m, m + 1]
      const s0 = หน้า < 3 ? 0 : Math.min(หน้า - 2, Math.max(0, n - 5))
      return Array.from(new Set([0, ...Array.from({ length: 5 }, (_, i) => s0 + i), g1 - 1, g2 - 1, n - 3, n - 2, n - 1].filter((i) => i >= 0 && i < n))).sort((a, b) => a - b)
    }
    return Array.from(new Set([0, 1, 2, 3, 4, หน้า - 1, หน้า, หน้า + 1, n - 3, n - 2, n - 1].filter((i) => i >= 0 && i < n))).sort((a, b) => a - b)
  })()
  const ขีด = (v: string | null | undefined) => (v ? v : '—')
  /** แถวปรับสต็อก: ทิศจากข้อมูลจริง (คลังปลายทาง = เข้า · ต้นทาง = ออก · ไม่รู้คลังใช้เครื่องหมาย qty) · ไม่รู้ทิศ = null ⇒ คง "-" ไม่เดา */
  const ทิศปรับ = (r: แถวเคลื่อน): 'เข้า' | 'ออก' | null => r.type !== 'adjust' ? null : r.to === code ? 'เข้า' : r.from === code ? 'ออก' : typeof r.qty === 'number' && r.qty !== 0 ? (r.qty > 0 ? 'เข้า' : 'ออก') : null
  return (
    <div className={`bg-white rounded-[6px] ${เหมือนZORT ? '' : 'shadow-[0_3px_6px_#4165ed1a]'}`}>{/* c15 ตัวปิด C′: การ์ดนี้ใน ZORT ไม่มีเงา */}
      <div className={`flex items-center justify-between gap-3 px-5 ${เหมือนZORT ? 'pt-5 pb-[4px]' : 'pt-4 pb-3'}`}>{/* ภาพ z111 dep0600: ตัวเลือกห่างขอบการ์ดบน 20 · ขอบการ์ด→หัวตาราง 80 */}
        <ZortCardTitle วงฟอร์ม รูป={เหมือนZORT ? '📋' : '▦'}>สินค้าเคลื่อนไหวทั้งหมด</ZortCardTitle>{/* ZORT: ไอคอนหัวการ์ดนี้เป็นกระดานรายการ (คลิปบอร์ด) */}
        <select value={ประเภท} onChange={(e) => setประเภท(e.target.value)} aria-label="ประเภทการเคลื่อนไหว"
          className={คลาสตัวเลือก('h-10 w-[190px] border border-[#ccc] rounded px-2.5 text-[14px] bg-white text-[#555]', 'w-[190px]')}>{/* ภาพ z111 dep0600: ขอบตัวเลือก #adb5bd (ตัวช่วยร่วม) */}
          <option value="">ทั้งหมด</option>
          {Object.entries(ชนิด).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      {/* ขอบเขตเห็นเสมอ: ร้านที่ท่อตีความ · โอน/ปรับ/ยอดยกมามีแต่หัวใบ */}
      <p className={`px-5 text-[11.5px] text-amber-800 ${เหมือนZORT ? 'leading-[16px] pb-0' : 'pb-2'}`}>{/* ภาพ ZORT z111 (28 ธ.ค.): ขอบการ์ด→หัวตาราง 80 · คำเตือนคงไว้ บีบระยะรอบ ๆ แทน */}⚠️ {d?.ร้าน ? <>คลังนี้ของร้าน <b>{d.ร้าน}</b> · </> : null}{d?.แหล่ง === 'zort' ? <>รายการจาก ZORT 30 วันล่าสุด · ใบโอนที่ระบบเรายังไม่มีสำเนา ⇒ ประเภท/จำนวน/เลขใบเป็น &ldquo;—&rdquo; (ไม่ใช่ 0) · วันที่ = วันของใบ</> : <>รวมใบยกเลิก (ดูสถานะ) · โอน/ปรับ/ยอดยกมา มีแต่หัวใบ ⇒ รหัส/ชื่อ/จำนวนเป็น &ldquo;—&rdquo; (ไม่ใช่ 0) · วันที่ = วันของใบ</>}</p>
      {เหตุ ? <p className="px-5 py-5 text-[12.5px] text-amber-800">⚠️ ยังดึงส่วนนี้ไม่ได้ — {เหตุ} · <b>ไม่ใช่ว่าไม่มีข้อมูล</b></p>
        : !d ? <p className="px-5 py-5 text-[12.5px] text-gray-400">กำลังโหลด…</p>
        : d.rows.length === 0 ? <p className="px-5 py-5 text-[12.5px] text-gray-500">{หน้า > 0 ? 'หน้านี้เลยท้ายรายการแล้ว (ข้อมูลอาจเปลี่ยนระหว่างเปิดดู) — กดหน้าก่อน' : `ไม่มีรายการเคลื่อนไหว${ประเภท ? `ประเภท${ชนิด[ประเภท]}` : ''}ของคลังนี้`}</p>
        : (
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[980px] table-fixed text-[14px] text-[#3e3e3e] ${เหมือนZORT ? 'leading-[20px]' : ''}`}>{/* ภาพ wd_z: ชื่อ 2 บรรทัดห่าง 20 (ของเรา 21) */}
              {/* ภาพ ZORT wd_z: ขอบซ้ายคอลัมน์ 0/139/256/373/633/722/964/1048 (การ์ดกว้าง 1165) · หัว 44 Kanit 15/500 */}
              <colgroup><col className="w-[139px]" /><col className="w-[117px]" /><col className="w-[117px]" /><col className="w-[260px]" /><col className="w-[89px]" /><col className="w-[242px]" /><col className="w-[84px]" /><col /></colgroup>
              <thead className="bg-[#e8ecef]"><tr className="h-[44px] text-left [&>th]:font-['Kanit',sans-serif] [&>th]:!font-medium [&>th]:text-[15px]">{/* ภาพ ZORT 7 ธ.ค.: หัวตารางพื้นเทา */}
                {['วันที่', 'ประเภท', 'รหัสสินค้า', 'ชื่อสินค้า'].map((t) => <th key={t} className="px-2 font-normal">{t}</th>)}
                <th className="px-2 font-normal text-right">จำนวน</th><th className="px-2 font-normal">รายการ</th><th className="px-2 font-normal">สถานะ</th><th className="px-2 pr-5 font-normal">จาก/ไป</th>
              </tr></thead>
              <tbody>
                {d.rows.map((r, i) => (
                  <tr key={`${r.ref}-${r.sku}-${i}`} className={`align-top ${เหมือนZORT ? 'even:bg-[#f8f9fa] [&>td]:!py-[8px]' : 'border-b border-[#e8ecf8]'}`}>{/* ภาพ ZORT wd_z: แถว 56 สลับพื้น #f8f9fa ไม่มีเส้น (ของเรา 59 มีเส้น) */}
                    <td className="px-2 py-[9px] whitespace-nowrap" title={r.at ?? r.day ?? undefined}>{r.day ? relDay(r.day.slice(0, 10)) : '—'}</td>{/* ZORT: วันนี้/เมื่อวานนี้ (relDay คิดวันไทย) */}
                    <td className="px-2 py-[9px]">{r.type ? (ชนิด[r.type] ?? r.type) : '—'}</td>
                    <td className="px-2 py-[9px] text-[#4165ed]">{r.sku ? <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="hover:underline">{r.sku}</Link> : '—'}</td>
                    <td className={`px-2 py-[9px] text-[#337ab7] ${เหมือนZORT ? 'pr-9' : ''}`}>{r.sku && r.name ? <Link href={`/core/stock/${encodeURIComponent(r.sku)}`} className="hover:underline">{r.name}</Link> : ขีด(r.name)}</td>{/* ภาพ ZORT v2015/z111: ชื่อตัดบรรทัดที่ x≈825 (ขอบคอลัมน์ 862) ⇒ เว้นขวา ~36 — “(3/8p)” แล้วขึ้น “ขนาดเล็ก…” บรรทัดใหม่แบบ ZORT (คะแนน dev 15.2→15.0) */}
                    <td className="px-2 py-[9px] text-right tabular-nums" title={typeof r.qty === 'number' && เหมือนZORT && ทิศตายตัว.has(r.type) ? `${r.type === 'sale' ? 'ออก' : 'เข้า'} ${fmtNum(Math.abs(r.qty))}` : typeof r.qty === 'number' && เหมือนZORT && ทิศปรับ(r) ? `ปรับ${ทิศปรับ(r)} ${fmtNum(Math.abs(r.qty))}` : undefined}>{typeof r.qty === 'number' ? (เหมือนZORT && ทิศปรับ(r) ? <span className="underline">{fmtNum(Math.abs(r.qty))}</span> : fmtNum(เหมือนZORT && ทิศตายตัว.has(r.type) ? Math.abs(r.qty) : r.qty)) : '—'}</td>{/* ตรวจ2 30 ธ.ค. ภาพ z111: แถวปรับ ZORT เลขไม่มีเครื่องหมาย ขีดเส้นใต้ · ทิศไปอยู่ช่องจาก/ไป (ปรับเข้า/ปรับออก) */}{/* ZORT: แถวขาย/ซื้อไม่มีเครื่องหมาย (ทิศอยู่ในช่องประเภท) · ปรับ/โอน/ยอดยกมา คงเครื่องหมาย — ทิศอ่านจากชื่อไม่ได้ (ผู้ตรวจ 1731) */}
                    <td className="px-2 py-[9px]" title={เหมือนZORT && r.party ? `คู่ค้า: ${r.party}` : undefined}>{r.ref && r.type === 'sale' ? <button type="button" onClick={() => void เปิดใบขาย(r.ref as string)} disabled={เปิดใบ?.ref === r.ref && !เปิดใบ.msg} className="text-left text-[#4165ed] hover:underline disabled:opacity-50">{r.ref}</button>
                      : r.ref && r.type === 'purchase' ? <Link href={`/core/purchases/detail?no=${encodeURIComponent(r.ref)}`} className="text-[#4165ed] hover:underline">{r.ref}</Link>
                      : <span className="text-[#4165ed]">{ขีด(r.ref)}</span>}{/* โอน/ปรับ: ยังไม่ยืนยันว่า ref ผูกใบไหน ⇒ ข้อความ (เดา = พาไปผิดใบ) */}{r.party && !เหมือนZORT && <span className="block text-[11.5px] text-[#868e96]">{r.party}</span>}</td>{/* ภาพ ZORT v2015/z111: ช่องรายการมีแต่เลขใบ ไม่มีบรรทัดคู่ค้า ⇒ โหมด ZORT ย้ายคู่ค้าไป title ของช่อง (ชี้แล้วเห็น · ยังอยู่ใน Excel) */}
                    {/* ภาพ ZORT v2015/z111: ป้ายสถานะ 54×22 พื้น #cefff1 ตัว 14 สี #459d7c ชิดขอบคอลัมน์ (x1193) ⇒ แถวบรรทัดเดียว 8+22+8 = 38 เท่า ZORT (เดิม 40×20 · 36) */}<td className={`py-[9px] ${เหมือนZORT ? 'pl-0 pr-2' : 'px-2'}`}>{r.status ? <span className={`inline-block rounded-full ${เหมือนZORT ? 'min-w-[54px] h-[22px] leading-[22px] px-3 text-center text-[14px]' : 'px-2 text-[12px]'} ${/void|cancel/i.test(r.status) ? 'bg-red-50 text-red-700' : r.status === 'Success' ? (เหมือนZORT ? 'bg-[#cefff1] text-[#459d7c]' : 'bg-[#e6f7f1] text-[#13af82]') : 'bg-amber-50 text-amber-800'}`}>{สถานะ[r.status] ?? r.status}</span> : '—'}</td>
                    <td className="px-2 pr-5 py-[9px] whitespace-nowrap">{เหมือนZORT && ทิศปรับ(r) ? `ปรับ${ทิศปรับ(r)}` : r.from && r.to ? `${r.from} → ${r.to}` : r.to ? `→ ${r.to}` : r.from && r.type === 'transfer' ? `${r.from} →` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {เปิดใบ?.msg && <p className="px-5 pt-3 text-[12px] text-amber-800">⚠️ เปิดใบ {เปิดใบ.ref} ไม่ได้ — {เปิดใบ.msg}</p>}
      <div className={`flex items-center justify-between px-5 ${เหมือนZORT ? 'pt-[19px] pb-[25px]' : 'py-4'}`}>{/* ภาพ ZORT wd_z: ปุ่มเลขหน้า 25×27 ห่าง 8 · c15 ตัวปิด C′: ใต้ตาราง→เลขหน้า ZORT 27 (เรา 24) · ใต้ตาราง→ขอบการ์ด ZORT 71 (เรา 59) ⇒ บน +3 ล่าง +9 */}
        {เหมือนZORT ? (
          /* ส้ม 31 ธ.ค. (ภาพ m1610 · วัด3 ดูด้วยตา): โครงแบบ ZORT = ปุ่มอินไลน์ต่อกันในกล่องเดียว ไม่ห่อทีละปุ่ม · คั่นด้วย "..." เป็นข้อความเปล่า
             ปุ่ม Lato 12 #3e3e3e ขอบ #adb5bd สูง 28 · หน้าปัจจุบันพื้น #dee2e6 กดไม่ได้ · ห่างกัน mr 4 + ช่องว่าง (ชุดคลาสเดียวกับ PageNav โครงZORT · ไม่แตะ PageNav) */
          <div className="overflow-hidden whitespace-nowrap text-[16px] leading-[28px] text-[#3e3e3e]">
            {ปุ่ม.map((i, k) => (
              <Fragment key={i}>
                {k > 0 && i - ปุ่ม[k - 1] > 1 && '... '}
                <button type="button" onClick={() => setหน้า(i)} disabled={i === หน้า} aria-current={i === หน้า ? 'page' : undefined}
                  className={`inline-block align-top mr-[4px] px-2 py-[7px] rounded border border-[#adb5bd] font-['Lato','Boon',sans-serif] text-[12px] leading-none text-[#3e3e3e] ${i === หน้า ? 'bg-[#dee2e6]' : 'bg-white hover:bg-gray-50'}`}>{i + 1}</button>{' '}
              </Fragment>
            ))}
          </div>
        ) : (
        <div className="flex gap-[8px]">
          {ปุ่ม.map((i, k) => (
            <span key={i} className="flex gap-[8px]">
              {k > 0 && i - ปุ่ม[k - 1] > 1 && <span className="px-1 text-[12px] text-gray-400">…</span>}
              <button type="button" onClick={() => setหน้า(i)} className={`min-w-[25px] h-[27px] px-1 text-[12px] border border-[#ced4da] rounded-[3px] ${i === หน้า ? 'bg-[#e9ecef]' : 'bg-white'}`}>{i + 1}</button>
            </span>
          ))}
        </div>
        )}
        <ExportButton เมนูZORT={!เหมือนZORT} label="Download Excel" spec={{ /* ZORT r111: ปุ่มนี้ไม่มี ▾ */
          filename: `เคลื่อนไหวคลัง-${code}${ประเภท ? `-${ประเภท}` : ''}`,
          title: `สินค้าเคลื่อนไหวทั้งหมด คลัง ${code}`,
          scope: `คลัง ${code}${ประเภท ? ` · ประเภท${ชนิด[ประเภท]}` : ' · ทุกประเภท'}`,
          note: 'รวมใบยกเลิก (ดูสถานะ) · โอน/ปรับ/ยอดยกมา มีแต่หัวใบ ⇒ รหัส/ชื่อ/จำนวนว่าง (ไม่รู้ ไม่ใช่ 0) · จำนวน ขาย=ลบ ซื้อ=บวก',
          limit: 100, /* ท่อ zort-movement รับ 1–100 */
          fetchPage: async (offset: number, limit: number) => {
            const j = await fetch(url(limit, offset, d?.แหล่ง !== 'กระจก')).then((r) => r.json())
            if (j?.error || !Array.isArray(j?.rows)) throw new Error(String(j?.error ?? 'ดึงรายการไม่สำเร็จ'))
            return { rows: j.rows as แถวเคลื่อน[], total: typeof j.total === 'number' ? j.total : null, done: typeof j.nextOffset !== 'number' }
          },
          header: ['วันที่', 'ประเภท', 'รหัสสินค้า', 'ชื่อสินค้า', 'จำนวน', 'รายการ', 'คู่ค้า', 'สถานะ', 'จาก', 'ไป'],
          toRow: (r: แถวเคลื่อน) => [r.day, r.type ? (ชนิด[r.type] ?? r.type) : null, r.sku, r.name, r.qty, r.ref, r.party, r.status, r.from, r.to],
        }} />
      </div>
    </div>
  )
}

/** 📐 การ์ด "มูลค่าสินค้าคงเหลือ รายคลัง" ของหน้ารายละเอียดหมวดหมู่แบบ ZORT (/Product/CategoryDetail · ภาพ 5 ธ.ค. 2569)
 *  ท่อ: list=warehouses (รายชื่อคลัง) + list=warehousecatvalue&warehouse= ต่อคลัง → หาแถวของหมวดนี้
 *  คลังที่ known:false / ไม่ยืนยันคลัง / ถามไม่ได้ = "ไม่รู้" (ไม่อยู่ในวง · ไม่ใช่ 0) · หมวดไม่อยู่ในคลังที่รู้ = 0 จริงของคลังนั้น */
export function CategoryWarehousePieZ({ category }: { category: string }) {
  const [ผล, setผล] = useState<{ code: string; name: string; value: number | null; เหตุ?: string }[] | null>(null)
  const [เหตุ, setเหตุ] = useState('')
  useEffect(() => {
    let dead = false
    setผล(null); setเหตุ('')
    ;(async () => {
      const w = await fetch('/api/web/core?list=warehouses').then((r) => r.json())
      const คลัง: { code: string; name: string }[] = (Array.isArray(w?.warehouses) ? w.warehouses : [])
        .map((x: { code?: string; name?: string }) => ({ code: String(x?.code ?? ''), name: String(x?.name || x?.code || '') })).filter((x: { code: string }) => x.code)
      if (!คลัง.length) throw new Error('ท่อไม่ส่งรายชื่อคลัง')
      const out = await Promise.all(คลัง.map(async (k) => {
        try {
          const j = await fetch(`/api/web/core?${new URLSearchParams({ list: 'warehousecatvalue', warehouse: k.code })}`).then((r) => r.json())
          if (j?.error || typeof j?.known !== 'boolean') return { ...k, value: null, เหตุ: String(j?.error ?? 'ถามไม่ได้') }
          if (String(j.applied?.warehouse ?? j.warehouse ?? '') !== k.code) return { ...k, value: null, เหตุ: 'ท่อไม่ยืนยันคลัง' }
          if (!j.known) return { ...k, value: null, เหตุ: String(j.reason || 'ไม่รู้มูลค่ารายหมวดของคลังนี้') }
          /* ตรวจ 23:03 P2: known:true แต่ไม่มี rows = คำตอบผิดรูป ⇒ ไม่รู้ (ไม่ใช่ 0) */
          if (!Array.isArray(j.rows)) return { ...k, value: null, เหตุ: 'ท่อตอบรายหมวดผิดรูป (ไม่มี rows)' }
          const row = j.rows.find((r: { category?: string }) => r.category === category)
          return { ...k, value: row ? (typeof row.value === 'number' ? row.value : null) : 0, เหตุ: row && typeof row.value !== 'number' ? 'ไม่รู้มูลค่า' : undefined }
        } catch (e) { return { ...k, value: null, เหตุ: String(e instanceof Error ? e.message : e) } }
      }))
      if (!dead) setผล(out)
    })().catch((e) => { if (!dead) setเหตุ(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
  }, [category])
  const รู้ = (ผล ?? []).filter((r) => typeof r.value === 'number' && r.value > 0)
  const ไม่รู้ = (ผล ?? []).filter((r) => r.value === null)
  /* ตรวจ 23:03 P2/P3: ติดลบ/ศูนย์ ไม่หายเงียบ */
  const ติดลบ = (ผล ?? []).filter((r) => typeof r.value === 'number' && r.value < 0)
  const ศูนย์ = (ผล ?? []).filter((r) => r.value === 0)
  const รวม = รู้.reduce((a, r) => a + (r.value as number), 0)
  return (
    <div className="bg-white rounded-[6px] px-5 pt-4 pb-5 min-h-[369px]">{/* z92 29 ธ.ค.: การ์ดนี้สูง 369 ไม่ยืดตามการ์ดขายดี */}
      <span className="block pl-[4px]"><ZortCardTitle วง28 รูป="🛒">มูลค่าสินค้าคงเหลือ รายคลัง</ZortCardTitle></span>{/* ภาพ ZORT 9 ธ.ค.: การ์ดนี้ใช้ไอคอนรถเข็น */}
      {เหตุ ? <p className="mt-[100px] text-center text-[12.5px] text-amber-800">⚠️ ยังวาดวงกลมไม่ได้ — {เหตุ} · ไม่ใช่ว่ามูลค่าเป็นศูนย์</p>
        : !ผล ? <p className="mt-6 text-[12.5px] text-gray-400">กำลังโหลด…</p>
        : รู้.length === 0 ? (ไม่รู้.length
          ? <p className="mt-[100px] text-center text-[12.5px] text-amber-800">⚠️ ยังไม่รู้มูลค่าของหมวดนี้รายคลัง ({ไม่รู้.map((r) => r.name).join(' · ')}) — ไม่ใช่ว่ามูลค่าเป็นศูนย์{ศูนย์.length ? ` · เป็น 0 ที่ ${ศูนย์.map((r) => r.name).join(' · ')}` : ''}{ติดลบ.length ? ` · ติดลบ: ${ติดลบ.map((r) => `${r.name} ${fmtMoney(r.value as number)}`).join(' · ')}` : ''}</p>
          : <p className="mt-[100px] text-center text-[12.5px] text-gray-600">มูลค่าคงเหลือของหมวดนี้{ศูนย์.length ? ` เป็น 0 ที่ ${ศูนย์.map((r) => r.name).join(' · ')}` : ''}{ติดลบ.length ? ` · ติดลบที่ ${ติดลบ.map((r) => `${r.name} ${fmtMoney(r.value as number)}`).join(' · ')}` : ''} — ไม่มีส่วนบวกให้วาดวงกลม</p>)
        : เหมือนZORT ? (
          <>
            {/* 29 ธ.ค. c6 (ภาพ ZORT ปิดข้อมูล z92 VH2873): วงโดนัท + ป้ายคลังของ ZORT เป็นภาพกราฟก้อนเดียว x848 y843 528×260 ⇒ ตัวปิดข้อมูลปิดทั้งก้อน
                ของเราเดิมเป็นวง <svg> 165 + ป้ายเป็นตัวหนังสือ ⇒ ปิดแค่วง · วาดเป็น <svg> ก้อนเดียวขนาด/ตำแหน่งเท่า ZORT (วง x970 y897 · ป้าย x1180 ที่เดิม) */}
            <svg width={528} height={260} className="block mt-[20px]" role="img" aria-label="สัดส่วนมูลค่าคงเหลือของหมวดรายคลัง พร้อมป้ายคลัง">
              <g transform="translate(122 54)">
                <ZortPie ป้าย="สัดส่วนมูลค่าคงเหลือของหมวดรายคลัง" ขนาด={165} รู={0.4} ไม่เขียนเปอร์เซ็นต์ ชิ้น={รู้.map((r, i) => ({ ค่า: r.value as number, สี: สีวงที่(i) }))} />
              </g>
              <g fontFamily="Arial, sans-serif" fontSize={12} fill="#3e3e3e">
                {รู้.map((r, i) => <g key={r.code}>
                  <title>{`${r.name}: ${fmtMoney(r.value as number)} บาท (${((r.value as number) / รวม * 100).toFixed(1)}%)`}</title>
                  <circle cx={338} cy={54 + i * 20 + 10} r={6} fill={สีวงที่(i)} />
                  <text x={350} y={54 + i * 20 + 14}>{r.name}</text>
                </g>)}
              </g>
            </svg>
            <div className="ml-[115px] mt-[5px] space-y-[45px] empty:hidden">
              {ไม่รู้.length > 0 && <p className="text-[11.5px] text-amber-800">⚠️ ไม่รู้มูลค่าของคลัง {ไม่รู้.map((r) => r.name).join(' · ')} (ไม่อยู่ในวง · ไม่ใช่ 0)</p>}
              {ศูนย์.length > 0 && <p className="text-[11.5px] text-gray-600">มูลค่าเป็น 0 ที่ {ศูนย์.map((r) => r.name).join(' · ')} (ไม่อยู่ในวง)</p>}
              {ติดลบ.length > 0 && <p className="text-[11.5px] text-amber-800">⚠️ มูลค่าติดลบ (ไม่อยู่ในวง): {ติดลบ.map((r) => `${r.name} ${fmtMoney(r.value as number)}`).join(' · ')}</p>}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-start gap-[45px] mt-[68px] ml-[115px]">{/* ภาพ ZORT /Product/CategoryDetail 9 ธ.ค.: วงโดนัท นอก 158 รู 40% ไม่เขียน % · ป้ายคลังชิดบนขวาของวง */}
            <ZortPie ป้าย="สัดส่วนมูลค่าคงเหลือของหมวดรายคลัง" ขนาด={165} รู={0.4} ไม่เขียนเปอร์เซ็นต์ ชิ้น={รู้.map((r, i) => ({ ค่า: r.value as number, สี: สีวงที่(i) }))} />
            <div className="font-['Arial',sans-serif] text-[12px] leading-[20px] text-[#3e3e3e]">
              {รู้.map((r, i) => <p key={r.code} title={`${r.name}: ${fmtMoney(r.value as number)} บาท (${((r.value as number) / รวม * 100).toFixed(1)}%)`}><span className="inline-block w-3 h-3 rounded-full align-middle mr-1.5" style={{ background: สีวงที่(i) }} />{r.name}</p>)}
            </div>
            {ไม่รู้.length > 0 && <p className="basis-full text-[11.5px] text-amber-800">⚠️ ไม่รู้มูลค่าของคลัง {ไม่รู้.map((r) => r.name).join(' · ')} (ไม่อยู่ในวง · ไม่ใช่ 0)</p>}
            {ศูนย์.length > 0 && <p className="basis-full text-[11.5px] text-gray-600">มูลค่าเป็น 0 ที่ {ศูนย์.map((r) => r.name).join(' · ')} (ไม่อยู่ในวง) {/* ตรวจ 23:28 P3 */}</p>}
            {ติดลบ.length > 0 && <p className="basis-full text-[11.5px] text-amber-800">⚠️ มูลค่าติดลบ (ไม่อยู่ในวง): {ติดลบ.map((r) => `${r.name} ${fmtMoney(r.value as number)}`).join(' · ')}</p>}
          </div>
        )}
    </div>
  )
}
