'use client'
/* 📊 กราฟแท่งแบบ ZORT — แกนตั้งมีเส้นตาราง · คำอธิบายสีด้านบน · ชื่อแกนนอนด้านล่าง
 * ผังจากจอ /Category/Detail ของ ZORT (ดูภาพ 19 ต.ค. 2569): แกนตั้ง 0 · 50K · 100K · 150K + เส้นจางครึ่งช่อง ·
 * แท่งกว้างราว 60% ของช่อง สี #97aefc · ชื่อเดือนใต้แท่ง · คำว่า "เดือน" เอียงใต้แกน
 *
 * 🔴 ค่า `null` = **ยังไม่รู้** — วาดแท่งลายทางเต็มความสูง ไม่ใช่แท่ง 0 (0 คือรู้แล้วว่าไม่มีขาย)
 */
import type { ReactNode } from 'react'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

export interface BarPoint { label: string; value: number | null }

/** ขั้นแกนที่อ่านง่าย (1 · 2 · 2.5 · 5 × 10^n) ให้ได้ราว ๆ `n` ช่อง */
export function ขั้นแกน(max: number, n = 3): number {
  const raw = max / n
  const mag = 10 ** Math.floor(Math.log10(raw))
  for (const f of [1, 2, 2.5, 5, 10]) if (f * mag >= raw) return f * mag
  return 10 * mag
}
export const ย่อเลข = (v: number) => v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}K` : String(v)

export default function ZortBarChart({ points, legend, xTitle = 'เดือน', สูง = 240, เลขทุกเส้น = false, ศูนย์แกนลบ = false, ภาพเดียว }: {
  points: BarPoint[]
  /** คำอธิบายสีเหนือกราฟ (เช่น ชื่อหมวด) */
  legend?: ReactNode
  xTitle?: string
  /** ความสูงพื้นที่แท่ง (px) */
  สูง?: number
  /** ใส่เลขทุกเส้น (รวมครึ่งขั้น) — ZORT /Product/Details แสดง 0·250·500·750·1K (ภาพโหลดครบ 18 ธ.ค.) · ค่าเดิม = เฉพาะขั้นเต็ม */
  เลขทุกเส้น?: boolean
  /** ยอดรู้ครบและเป็นศูนย์ทุกแท่ง ⇒ แกน -1..1 เส้นศูนย์กลาง แบบ ZORT /Product/Details (ภาพ pd_z) · ค่าเดิม = ปิด */
  ศูนย์แกนลบ?: boolean
  /** วาดทั้งกราฟ (คำอธิบายสี แกน แท่ง ชื่อเดือน ชื่อแกน) เป็น <svg> ก้อนเดียวขนาด w×h แบบไลบรารีกราฟของ ZORT
   *  (29 ธ.ค. c6: ZORT /Product/CategoryDetail กราฟเป็น svg ก้อนเดียว ⇒ ตัวปิดข้อมูลปิดทั้งก้อน · ของเราเป็นกล่อง HTML ไม่ถูกปิด)
   *  ผังข้างในเท่าแบบ HTML: คำอธิบายสี 21 + เว้น 8 · แกนตั้ง 60 · พื้นที่แท่ง `สูง` · ชื่อเดือน · ชื่อแกน · `ขอบ` = ระยะจากมุมภาพถึงมุมผังเดิม
   *  ค่าเดิม = ไม่ใช้ (ทุกหน้าที่ใช้อยู่ไม่เปลี่ยน) */
  ภาพเดียว?: { w: number; h: number; ขอบซ้าย: number; ขอบบน: number }
}) {
  const รู้ = points.map((p) => p.value ?? 0)
  const max = Math.max(1, ...รู้)
  const ขั้น = ขั้นแกน(max)
  const ยอด = Math.ceil(max / ขั้น) * ขั้น
  const เส้น = Array.from({ length: Math.round(ยอด / ขั้น) * 2 + 1 }, (_, i) => (i * ขั้น) / 2)
  const ลบได้ = ศูนย์แกนลบ && points.length > 0 && points.every((p) => p.value === 0)
  const ล่าง = ลบได้ ? -1 : 0
  const แนว = ลบได้ ? Array.from({ length: 9 }, (_, i) => -1 + i / 4) : เส้น
  const y = (v: number) => สูง - ((v - ล่าง) / (ยอด - ล่าง)) * สูง
  if (ภาพเดียว) {
    const { w, h, ขอบซ้าย: L, ขอบบน: T } = ภาพเดียว
    const บนแท่ง = T + (legend ? 29 : 0), ซ้ายแท่ง = L + 60, กว้างแท่ง = w - ซ้ายแท่ง, ช่อง = points.length ? กว้างแท่ง / points.length : 0
    const ลาย = `zbl-${w}-${h}`
    return (
      <svg width={w} height={h} className="block font-['Lato','Boon',sans-serif]" role="img" fill="#3e3e3e"
        aria-label={`กราฟแท่ง${typeof legend === 'string' ? ` ${legend}` : ''}: ${points.map((p) => `${p.label} ${p.value === null ? 'ยังไม่รู้' : ย่อเลข(p.value)}`).join(' · ')}`}>
        <defs><pattern id={ลาย} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="8" fill="#e5e7eb" /><rect x="4" width="4" height="8" fill="#fff" /></pattern></defs>
        {legend && <g><rect x={L + 70} y={T + 4} width={32} height={13} fill="#97aefc" /><text x={L + 110} y={T + 15} fontSize={14}>{typeof legend === 'string' ? legend : ''}</text></g>}
        {แนว.filter((_, i) => (เลขทุกเส้น && !ลบได้) || i % 2 === 0).map((v) => (
          <text key={`t${v}`} x={ซ้ายแท่ง - 12} y={บนแท่ง + y(v)} fontSize={13} textAnchor="end" dominantBaseline="central">{ย่อเลข(v)}</text>
        ))}
        {แนว.map((v, i) => (
          <line key={`l${v}`} x1={ซ้ายแท่ง} x2={w} y1={บนแท่ง + y(v) + 0.5} y2={บนแท่ง + y(v) + 0.5}
            stroke={(ลบได้ ? v === 0 : i === 0) ? '#666' : i % 2 === 0 ? '#d4d4d4' : '#ececec'} />
        ))}
        {/* ความสูงแท่ง = ข้อมูล ⇒ โซนข้อมูลกราฟตามใบ CEO 1206-160800 (เหมือนแบบ HTML) */}
        <g data-zone={เหมือนZORT ? 'แท่งข้อมูลกราฟ — ต่างเฉพาะข้อมูล (CEO ใบ 1206-160800)' : undefined}>
          {points.map((p, i) => {
            const กว้าง = ช่อง * 0.62, x = ซ้ายแท่ง + i * ช่อง + (ช่อง - กว้าง) / 2
            const สูงแท่ง = p.value === null ? สูง : (p.value / ยอด) * สูง
            return <rect key={p.label} x={x} y={บนแท่ง + สูง - สูงแท่ง} width={กว้าง} height={สูงแท่ง} fill={p.value === null ? `url(#${ลาย})` : '#97aefc'}>
              <title>{p.value === null ? 'ยังไม่รู้ยอด ไม่ใช่ 0' : ย่อเลข(p.value)}</title></rect>
          })}
        </g>
        {points.map((p, i) => <text key={`x${p.label}`} x={ซ้ายแท่ง + (i + 0.5) * ช่อง} y={บนแท่ง + สูง + 19} fontSize={14} textAnchor="middle">{p.label}</text>)}
        <text x={ซ้ายแท่ง + กว้างแท่ง / 2} y={บนแท่ง + สูง + 42} fontSize={13} fontStyle="italic" textAnchor="middle">{xTitle}</text>
      </svg>
    )
  }
  return (
    <div className="font-['Lato','Boon',sans-serif] text-[#3e3e3e]">
      {legend && (
        <p className="flex items-center gap-2 text-[14px] mb-2 pl-[70px]">
          <span className="inline-block w-[32px] h-[13px] bg-[#97aefc]" />{legend}
        </p>
      )}
      <div className="flex">
        {/* แกนตั้ง — เลขเฉพาะขั้นเต็ม · เส้นจางครึ่งขั้นไม่มีเลข (แบบ ZORT) */}
        <div className="relative w-[60px] shrink-0" style={{ height: สูง }}>
          {แนว.filter((_, i) => (เลขทุกเส้น && !ลบได้) || i % 2 === 0).map((v) => (
            <span key={v} className="absolute right-3 text-[13px] -translate-y-1/2" style={{ top: y(v) }}>{ย่อเลข(v)}</span>
          ))}
        </div>
        <div className="relative flex-1 min-w-0" style={{ height: สูง }}>
          {แนว.map((v, i) => (
            <span key={v} className={`absolute left-0 right-0 border-t ${(ลบได้ ? v === 0 : i === 0) ? 'border-[#666]' : i % 2 === 0 ? 'border-[#d4d4d4]' : 'border-[#ececec]'}`}
              style={{ top: y(v) }} />
          ))}
          {/* ความสูงแท่ง = ข้อมูล (ยอดของเรากับ ZORT คิดคนละฐาน) ⇒ โซนข้อมูลกราฟตามใบ CEO 1206-160800 (แบบเดียวกับเส้นกราฟรายงาน) */}
          <div className="absolute inset-0 flex items-end" data-zone={เหมือนZORT ? 'แท่งข้อมูลกราฟ — ต่างเฉพาะข้อมูล (CEO ใบ 1206-160800)' : undefined}>
            {points.map((p) => (
              <div key={p.label} className="flex-1 h-full flex items-end justify-center min-w-0"
                title={p.value === null ? 'ยังไม่รู้ยอด ไม่ใช่ 0' : ย่อเลข(p.value)}>
                {p.value === null
                  ? <div className="w-[62%] h-full bg-[repeating-linear-gradient(45deg,#e5e7eb,#e5e7eb_4px,#fff_4px,#fff_8px)]" />
                  : <div className="w-[62%] bg-[#97aefc]" style={{ height: `${(p.value / ยอด) * 100}%` }} />}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex pl-[60px] mt-1">
        {points.map((p) => <span key={p.label} className="flex-1 text-center text-[14px] min-w-0 truncate">{p.label}</span>)}
      </div>
      <p className="text-center text-[13px] italic mt-1 pl-[60px]">{xTitle}</p>
    </div>
  )
}
