/* 📈 กราฟเส้นแบบ ZORT — แกนตั้งเลขย่อ (0 · 20K · 40K …) มีเส้นตาราง · คำอธิบายเส้นด้านบน · ป้ายวันเอียง · "ช่วงเวลา" ใต้แกน
 * 📏 วัด DOM /Dashboard/SalesReport 21 ต.ค. 2569 (การ์ดกว้าง 489): svg 449×300 · พื้นที่เส้น x72–443 y59–243 (ในsvg)
 *    เลขแกน 11 #444 · ป้ายวัน 11 #222 เอียง −30° ทุก ~3 วัน (11 ป้าย / 31 วัน) · คำอธิบายเส้นที่ x101 y29 · เส้น #97adfd หนา 2 ไม่มีจุด
 * ⚠️ วาดจากเลขชุดเดียวกับกราฟเดิมของจอเท่านั้น — ไม่มีเลขใหม่ · ใช้ขั้นแกนตัวเดียวกับ ZortBarChart (ไม่คัดลอก) */
import { ขั้นแกน, ย่อเลข } from './ZortBarChart'

export interface LinePoint { label: string; value: number }

export default function ZortLineChart({ points, legend, xTitle = 'ช่วงเวลา', ป้ายกำกับ, จุด = false, กว้างวิว = 449, ผัง }: {
  points: LinePoint[]
  /** ชื่อเส้นเหนือกราฟ เช่น "ยอดขายรวม" */
  legend: string
  xTitle?: string
  /** aria-label ของกราฟ */
  ป้ายกำกับ: string
  /** จุดกลมทุกค่า + จุดบนคำอธิบายเส้น — แบบกราฟของ ZORT (ภาพ /Dashboard/BuyReport และ /Dashboard/SalesReport 29 พ.ย. 2569 มีจุดทั้งคู่) */
  จุด?: boolean
  /** ความกว้าง viewBox — ZORT /Dashboard/BuyReport svg 528×300 (วัด 1 ธ.ค.) · ค่าตั้งต้น 449 = SalesReport · สูงคงที่ 300 */
  กว้างวิว?: number
  /** ผังแกนวัดจากภาพ ZORT รายจอ (ไม่ส่ง = ผังเดิม) · แบบแถบ: จุดอยู่กลางช่องเท่า ๆ กัน (Chart.js category offset) · R เกินกล่องได้ (ZORT ล้นกรอบ) */
  ผัง?: { L: number; R: number; T: number; B: number; แบบแถบ?: boolean; ชื่อY?: number; ป้ายเลื่อน?: number; ป้ายขนาด?: number
    /** ไม่ส่ง = ค่าเดิมทุกตัว · BuyReport ภาพ 19 ธ.ค.: เส้นหลัก #ccc + เส้นครึ่งขั้น #ebebeb · ป้ายแกน X ใหญ่กว่า · ชื่อแกนหนา · ป้าย Y ห่างแกน 13 */
    สีเส้น?: string; เส้นครึ่ง?: string; ป้ายXขนาด?: number; ชื่อขนาด?: number; ชื่อหนา?: boolean; ป้ายYห่าง?: number; ตัวป้ายเลื่อน?: number }
}) {
  const W = กว้างวิว, H = 300
  const { L, R, T, B } = ผัง ?? { L: 72, R: กว้างวิว - 6, T: 59, B: 243 }
  /* ZORT วาดแกน 0–40 ตอนทุกค่าเป็นศูนย์ (ภาพ /Dashboard/BuyReport 29 พ.ย. 2569) */
  const max = points.every((p) => !p.value) ? 40 : Math.max(1, ...points.map((p) => p.value))
  const ขั้น = ขั้นแกน(max, 4)
  const ยอด = Math.ceil(max / ขั้น) * ขั้น
  const ขีด = Array.from({ length: Math.round(ยอด / ขั้น) + 1 }, (_, i) => i * ขั้น)
  const n = points.length
  const ขอบ = n <= 6 ? 26 : 9 // ป้ายแนวนอนต้องเว้นขอบไม่ให้ป้ายท้ายถูกตัด
  const x = (i: number) => ผัง?.แบบแถบ ? L + ((R - L) * (i + 0.5)) / Math.max(1, n)
    : n <= 1 ? (L + R) / 2 : L + ขอบ + ((R - L - ขอบ * 2) * i) / (n - 1)
  const y = (v: number) => B - (v / ยอด) * (B - T)
  const ทุก = Math.max(1, Math.ceil(n / 11))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible font-['Lato','Boon',sans-serif]" role="img" aria-label={ป้ายกำกับ}>
      {/* ผัง.ป้ายเลื่อน/ป้ายขนาด: ตำแหน่ง/ขนาดป้ายเส้นต่อจอ (ค่าเดิม = ไม่ส่ง) · BuyReport ภาพปล่อย POST 7 ธ.ค.: ซ้ายกว่า 25 ตัว 14 */}
      <line x1={82 + (ผัง?.ป้ายเลื่อน ?? 0)} x2={112 + (ผัง?.ป้ายเลื่อน ?? 0)} y1={34} y2={34} stroke="#97adfd" strokeWidth={2} />
      {จุด && <circle cx={97 + (ผัง?.ป้ายเลื่อน ?? 0)} cy={34} r={3.5} fill="#97adfd" />}
      <text x={116 + (ผัง?.ป้ายเลื่อน ?? 0) + (ผัง?.ตัวป้ายเลื่อน ?? 0)} y={38} fontSize={ผัง?.ป้ายขนาด ?? 11} fill="#222">{legend}</text>
      {ขีด.map((v, i) => (
        <g key={v}>
          <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke={i === 0 ? '#333' : (ผัง?.สีเส้น ?? '#e6e6e6')} strokeWidth={1} />
          {ผัง?.เส้นครึ่ง && i > 0 && <line x1={L} x2={R} y1={y(v - ขั้น / 2)} y2={y(v - ขั้น / 2)} stroke={ผัง.เส้นครึ่ง} strokeWidth={1} />}
          <text x={L - (ผัง?.ป้ายYห่าง ?? 8)} y={y(v) + 4} fontSize={11} fill="#444" textAnchor="end">{ย่อเลข(v)}</text>
        </g>
      ))}
      <path d={points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}
        fill="none" stroke="#97adfd" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {จุด && points.map((p, i) => <circle key={`c${i}`} cx={x(i)} cy={y(p.value)} r={3.5} fill="#97adfd" />)}
      {points.map((p, i) => i % ทุก === 0 && (
        <text key={i} x={x(i)} y={B + 18} fontSize={ผัง?.ป้ายXขนาด ?? 11} fill="#222" textAnchor={n <= 6 ? 'middle' : 'end'}
          transform={n <= 6 ? undefined : `rotate(-30 ${x(i)} ${B + 14})`}>{p.label}</text>
      ))}
      <text x={(L + R) / 2} y={n <= 6 && ผัง?.ชื่อY ? ผัง.ชื่อY : H - 4} fontSize={ผัง?.ชื่อขนาด ?? 11} fontWeight={ผัง?.ชื่อหนา ? 600 : undefined} fill="#222" textAnchor="middle" fontStyle="italic">{xTitle}</text>
    </svg>
  )
}
