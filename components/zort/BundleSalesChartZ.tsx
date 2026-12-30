'use client'
/* 📈 กราฟยอดขายของสินค้าชุด — โหมดเหมือน ZORT (/Bundle/Details)
   วัดจากภาพ ZORT 6 ธ.ค. 2569 (20261206/bdd.png · การ์ดกว้าง 575 สูง 428):
   ป้ายชื่อชุด (สี่เหลี่ยม 24×12 #97adfd) · แกน y 0–40 ขั้น 10 (เส้นหลัก #ccc เส้นรอง #ebebeb)
   พื้นที่กราฟ x 70–547 y 134–318 · เดือน ก.ย./2569 … 4 เดือนล่าสุด · ลูกศร ‹ ใต้กราฟ
   🔴 เดือนที่ "ยังไม่รู้" ไม่วาดจุด (ห้ามวาดเป็น 0) — ตรรกะ null อยู่ที่ lib/bundle-sales.ts */
import type { MonthSales } from '@/lib/bundle-sales'

/* 30 ธ.ค. (c12 · แถว 65 วัด3): svg เหลือเฉพาะพื้นที่กราฟ 528×300 ที่ซ้าย 20 บน 75 ในการ์ด (ภาพ v2205/z65 กล่องเทา x250–777 y985–1284)
   พิกัดวาดเดิมนับจากมุมการ์ด ⇒ เลื่อน −20/−75 · จุดบอกหน้าและลูกศรอยู่นอกพื้นที่กราฟ ⇒ แยกเป็น svg เล็กของตัวเอง */
const OX = 20
const OY = 75
const W = 528
const H = 300
const L = 70 - OX
const R = 547 - OX
const T = 134 - OY
const B = 318 - OY
const สีเส้น = '#97adfd'
const เดือนไทย = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

/** ป้ายเดือนแบบ ZORT "ก.ย./2569" จากคีย์ YYYY-MM */
function ป้ายเดือน(key: string): string {
  const [y, m] = key.split('-')
  const ปี = Number.parseInt(y, 10)
  const เดือน = Number.parseInt(m, 10)
  if (!Number.isFinite(ปี) || !Number.isFinite(เดือน) || เดือน < 1 || เดือน > 12) return key
  return `${เดือนไทย[เดือน - 1]}/${ปี + 543}`
}

/** ขั้นแกน y แบบ Chart.js: ไม่มีค่าเกิน 0 ⇒ 0–40 (ตามจอ ZORT) · มีค่า ⇒ ปัดขึ้นเป็นเลขสวย 4 ขั้น */
function ขั้นแกน(max: number): number {
  if (!(max > 0)) return 10
  const ดิบ = max / 4
  const p = 10 ** Math.floor(Math.log10(ดิบ))
  for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= ดิบ) return k * p
  return 10 * p
}

/** ลูกศร ‹ ใต้กราฟ (ตรวจ1 30 ธ.ค.: เดิมเป็นภาพตกแต่ง กดแล้วไม่เลื่อน = ปุ่มหลอก)
 *  ตอนนี้เลื่อนได้จริงทีละ 4 เดือน — บัตรสต็อกส่งประวัติขายทั้งหมดมาในการยิงครั้งเดียวอยู่แล้ว
 *  · ไม่มีแถวขายที่เก่ากว่าช่วงที่เห็น ⇒ ปิดปุ่ม (cursor ปกติ) + title บอกตามจริง ไม่ทำเป็นกดได้
 *  · › กลับมาเดือนล่าสุด ขึ้นเฉพาะตอนถอยไปแล้ว (หน้าแรกเหมือน ZORT ไม่มี ›) */
export interface ลูกศรกราฟ {
  ถอยได้: boolean
  เหตุถอยไม่ได้: string
  ถอยแล้ว: number
  ถอย: () => void
  หน้า: () => void
}

export default function BundleSalesChartZ({ ชื่อ, ชุด, ลูกศร }: { ชื่อ: string; ชุด: MonthSales[]; ลูกศร?: ลูกศรกราฟ }) {
  const ค่าสูง = Math.max(0, ...ชุด.map((s) => s.amount ?? 0))
  const ขั้น = ขั้นแกน(ค่าสูง)
  const บน = ขั้น * 4
  const yOf = (v: number) => B - (v / บน) * (B - T)
  const กว้างช่อง = (R - L) / Math.max(1, ชุด.length)
  const xOf = (i: number) => L + กว้างช่อง * (i + 0.5)
  const จุด = ชุด.map((s, i) => (s.amount === null ? null : `${xOf(i)},${yOf(s.amount)}`))
  /* เส้นขาดตรงเดือนที่ยังไม่รู้ — แยกเป็นช่วง ๆ */
  const ช่วง: string[][] = []
  let ปัจจุบัน: string[] = []
  for (const p of จุด) {
    if (p === null) { if (ปัจจุบัน.length) ช่วง.push(ปัจจุบัน); ปัจจุบัน = [] } else ปัจจุบัน.push(p)
  }
  if (ปัจจุบัน.length) ช่วง.push(ปัจจุบัน)
  const fmt = (v: number) => v.toLocaleString('en-US')

  return (
    <>
    {/* จุดบอกหน้า 3 จุดบนขอบการ์ด (ZORT ภาพ 6 ธ.ค.: อ่อน · น้ำเงินเข้ม · น้ำเงิน) — นอกพื้นที่กราฟ */}
    <svg width={30} height={6} viewBox="470 0 30 6" className="absolute left-[470px] top-0 pointer-events-none" aria-hidden="true">
      <circle cx={475} cy={3} r={3} fill="#d2dbfc" />
      <circle cx={485} cy={3} r={3} fill="#435cac" />
      <circle cx={495} cy={3} r={3} fill="#4364e4" />
    </svg>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute pointer-events-none" style={{ left: OX, top: OY }}
      role="img" aria-label={`กราฟยอดขาย ${ชื่อ}`}>
      <rect x={L} y={103 - OY} width={24} height={12} fill={สีเส้น} />
      <text x={99 - OX} y={113 - OY} fontSize={12} fill="#666" fontFamily="Helvetica Neue, Helvetica, Arial, sans-serif">{ชื่อ}</text>
      {Array.from({ length: 9 }, (_, k) => {
        const v = (บน / 8) * k
        const y = Math.round(yOf(v)) + 0.5
        const หลัก = k % 2 === 0
        return (
          <g key={k}>
            <line x1={L} x2={R} y1={y} y2={y} stroke={k === 0 ? '#333' : หลัก ? '#ccc' : '#ebebeb'} strokeWidth={1} />
            {หลัก && (
              <text x={L - 14} y={y + 4} fontSize={12} textAnchor="end" fill="#666"
                fontFamily="Helvetica Neue, Helvetica, Arial, sans-serif">{fmt(v)}</text>
            )}
          </g>
        )
      })}
      {ชุด.map((s, i) => (
        <text key={s.key} x={xOf(i)} y={B + 18} fontSize={12} textAnchor="middle" fill="#666"
          fontFamily="Helvetica Neue, Helvetica, Arial, sans-serif">{ป้ายเดือน(s.key)}</text>
      ))}
      <g data-zone="เส้นข้อมูลกราฟ — ต่างเฉพาะข้อมูล (CEO ใบ 1206-160800)">
        {ช่วง.map((pts, i) => (
          <polyline key={i} points={pts.join(' ')} fill="none" stroke={สีเส้น} strokeWidth={3} />
        ))}
      </g>
    </svg>
    {/* ลูกศร ‹ ใต้กราฟ — นอกพื้นที่กราฟ · เลื่อนได้จริงเมื่อมีแถวขายเก่ากว่า ไม่งั้นปิดและบอกเหตุใน title */}
    <button type="button" onClick={ลูกศร?.ถอยได้ ? ลูกศร.ถอย : undefined} disabled={!ลูกศร?.ถอยได้}
      title={ลูกศร?.ถอยได้ ? 'ดู 4 เดือนก่อนหน้า' : (ลูกศร?.เหตุถอยไม่ได้ || 'แสดงได้เฉพาะ 4 เดือนล่าสุด')}
      aria-label={ลูกศร?.ถอยได้ ? 'ดู 4 เดือนก่อนหน้า' : (ลูกศร?.เหตุถอยไม่ได้ || 'แสดงได้เฉพาะ 4 เดือนล่าสุด')}
      className={`absolute left-[30px] top-[382px] w-[10px] h-[14px] p-0 border-0 bg-transparent block leading-none focus:outline-none focus-visible:ring-1 focus-visible:ring-[#4364e4] ${ลูกศร?.ถอยได้ ? 'cursor-pointer' : 'cursor-default'}`}>
      <svg width={10} height={14} viewBox="30 382 10 14" className="block" aria-hidden="true">
        <polyline points="38,384 33,389 38,394" fill="none" stroke="#999" strokeWidth={1.2} />
      </svg>
    </button>
    {ลูกศร && ลูกศร.ถอยแล้ว > 0 && (
      <button type="button" onClick={ลูกศร.หน้า} title="ดู 4 เดือนถัดไป" aria-label="ดู 4 เดือนถัดไป"
        className="absolute left-[535px] top-[382px] w-[10px] h-[14px] p-0 border-0 bg-transparent block leading-none cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#4364e4]">
        <svg width={10} height={14} viewBox="30 382 10 14" className="block" aria-hidden="true">
          <polyline points="33,384 38,389 33,394" fill="none" stroke="#999" strokeWidth={1.2} />
        </svg>
      </button>
    )}
    </>
  )
}
