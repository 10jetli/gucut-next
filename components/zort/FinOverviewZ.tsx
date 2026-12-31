'use client'
/* 📐 การเงิน → ดูภาพรวม แบบ ZORT (/Fin/Report · ภาพ ZORT ถ่ายใหม่ 5 ธ.ค. 2569 zort-ui/20261205/31.png)
 *  ผัง ZORT: หัว "การเงินพื้นฐาน" → สองการ์ดคู่ [จำนวนเงินคงเหลือ = วงกลมยอดรายกระเป๋า] [รายได้อื่น รายจ่ายอื่น = กราฟเส้นรายเดือน + กล่องเลือก]
 *  🔴 การ์ดซ้าย: ZORT ไม่เปิดเส้นยอดคงเหลือรายกระเป๋า (ยิงตรวจ 150 คู่ 404 · หน้ากระเป๋าเงินวาดฝั่งเซิร์ฟเวอร์) และท่านประธานสั่ง
 *     หน้ากระเป๋าเงิน/COD "ค่อยทำสุดท้าย" (30 พ.ย. 18:32) ⇒ วางผังการ์ด + เขียนเหตุ **ห้ามวาดวงกลมปลอม**
 *  🟢 การ์ดขวา: ถาม ZORT สดผ่านท่อ `?zortlist=incomes|expenses&from&to` (เส้นเดียวกับจอรายได้อื่น/รายจ่ายอื่น)
 *     ⇒ ได้รายการจริง รวมเป็นรายเดือน · ถามไม่สำเร็จ / ได้ไม่ครบ (count > rows) / อ่านวันที่ไม่ได้ = เขียนเหตุ ไม่วาดเส้นศูนย์
 */
import { useEffect, useMemo, useState } from 'react'
import ZortCardTitle from './ZortCardTitle'
import { ขั้นแกน } from './ZortBarChart'
import ไอคอนZ from './ZortIcon'
import { ฝั่งที่ติดจาก } from '@/lib/upstream-state'

const เดือนไทย = (ym: string) => `${['', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][Number(ym.slice(5, 7))] ?? ym}/${Number(ym.slice(0, 4)) + 543}`
const วันไทย = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
/** เดือนปัจจุบัน + ย้อน 3 เดือน (ภาพ ZORT: ก.ย.–ธ.ค.) · ถอย = จำนวนเดือนที่กด ‹ (ZORT เลื่อนทีละ 1 เดือน · ส้มกดดู 21 ธ.ค.) */
function ช่วงเดือน(ถอย = 0) {
  const today = วันไทย(); const y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7))
  const เดือน: string[] = []
  for (let k = 3; k >= 0; k--) { const d = new Date(Date.UTC(y, m - 1 - k - ถอย, 1)); เดือน.push(d.toISOString().slice(0, 7)) }
  const สิ้น = new Date(Date.UTC(y, m - ถอย, 0)).toISOString().slice(0, 10) /* วันสุดท้ายของเดือนท้ายช่วง */
  return { from: `${เดือน[0]}-01`, to: ถอย === 0 ? today : สิ้น, เดือน }
}
type ผล = { ค่า: Record<string, number> } | { เหตุ: string }
const วันที่ของแถว = (r: Record<string, unknown>) => {
  for (const k of ['date', 'transactiondate', 'documentdate', 'createdate']) { const v = r[k]; if (typeof v === 'string' && /^\d{4}-\d{2}/.test(v)) return v.slice(0, 7) }
  return null
}
async function ถาม(ชุด: 'incomes' | 'expenses', from: string, to: string): Promise<ผล> {
  try {
    const r = await fetch(`/api/web/core?${new URLSearchParams({ zortlist: ชุด, limit: '200', from, to })}`)
    const d = await r.json().catch(() => null)
    const ฝั่ง = ฝั่งที่ติดจาก(d)
    if (ฝั่ง === 'ปลายทางล้ม' || d?.unknown) return { เหตุ: `ถาม ZORT ไม่สำเร็จ (${String(d?.error ?? 'ไม่ทราบเหตุ')})` }
    if (!r.ok || d?.error || !Array.isArray(d?.rows)) return { เหตุ: String(d?.error ?? `ท่อตอบ HTTP ${r.status}`) }
    const rows = d.rows as Record<string, unknown>[]
    if (typeof d.count === 'number' && d.count > rows.length) return { เหตุ: `ZORT มี ${d.count} รายการ แต่ดึงมาได้ ${rows.length} — รวมรายเดือนไม่ครบ` }
    /* ตรวจ 19:13 P3: ท่อไม่บอก count แล้วได้เต็มเพดาน = อาจถูกตัด ⇒ ไม่รวมเหมือนครบ */
    if (typeof d.count !== 'number' && rows.length >= 200) return { เหตุ: `ได้ ${rows.length} รายการเต็มเพดาน และท่อไม่บอกจำนวนทั้งหมด — อาจไม่ครบ` }
    const ค่า: Record<string, number> = {}
    for (const row of rows) {
      /* ใบยกเลิกไม่นับ (ถ้าท่อส่งสถานะมา) · ตรวจ 19:13 P2: amount ต้องเป็นตัวเลขจริง — null/'' ห้ามกลายเป็น 0 */
      if ([row.status, row.paymentstatus].some((v) => /void|cancel|ยกเลิก/i.test(String(v ?? '')))) continue /* ตรวจ 19:37 P3: ดูสองช่องแยกกัน */
      const m = วันที่ของแถว(row); const raw = row.amount
      const a = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN
      if (!m || !Number.isFinite(a)) return { เหตุ: 'อ่านวันที่/มูลค่าของรายการไม่ได้ — ยังรวมรายเดือนไม่ได้' }
      ค่า[m] = (ค่า[m] ?? 0) + a
    }
    return { ค่า }
  } catch (e) { return { เหตุ: String(e instanceof Error ? e.message : e) } }
}

export default function FinOverviewZ() {
  const [ถอย, setถอย] = useState(0)
  const { from, to, เดือน } = useMemo(() => ช่วงเดือน(ถอย), [ถอย])
  const [รับ, setรับ] = useState<ผล | null>(null)
  const [จ่าย, setจ่าย] = useState<ผล | null>(null)
  /* ปุ่มล่างซ้ายของ ZORT: กราฟเส้น / กราฟแท่ง (ตรวจ4 21 ธ.ค. — เดิมปุ่มแท่งปิด) · ข้อมูลชุดเดียวกัน แค่วาดต่างแบบ */
  const [แบบ, setแบบ] = useState<'เส้น' | 'แท่ง'>('เส้น')
  useEffect(() => {
    let dead = false
    setรับ(null); setจ่าย(null)
    ถาม('incomes', from, to).then((x) => { if (!dead) setรับ(x) })
    ถาม('expenses', from, to).then((x) => { if (!dead) setจ่าย(x) })
    return () => { dead = true }
  }, [from, to])

  const ชุด = [{ n: 'รายได้อื่น', สี: '#97aefc', ผล: รับ }, { n: 'รายจ่ายอื่น', สี: '#f2938c', ผล: จ่าย }]
  const เหตุ = ชุด.map((s) => (s.ผล && 'เหตุ' in s.ผล ? `${s.n}: ${s.ผล.เหตุ}` : '')).filter(Boolean)
  const พร้อม = รับ && จ่าย && เหตุ.length === 0
  const ค่า = ชุด.map((s) => เดือน.map((m) => (s.ผล && 'ค่า' in s.ผล ? s.ผล.ค่า[m] ?? 0 : 0)))
  const W = 534, H = 300, L = 46, R = 20, T = 48, B = 68 /* ภาพ ZORT: พื้นกราฟ y267→451 · 31 ธ.ค. c16 (แถว 45 ภาพ s2200/z45 ตัวปิด c2c): กล่องกราฟ ZORT 534×300 ที่ y216 ⇒ viewBox กว้างเท่าจอ (สเกล 1) สูง 300 · เดิม 560 ย่อเหลือสูง 288 */
  const max = Math.max(1, ...ค่า.flat())
  const ขั้น = max <= 40 ? 10 : ขั้นแกน(max)
  const ยอด = Math.max(40, Math.ceil(max / ขั้น) * ขั้น)
  /* ตรวจ 19:13 P2: ขีดแกนตั้งตามขั้นจริง (ไม่แบ่ง 4 ส่วนตายตัว) ⇒ ป้ายตรงค่าเส้นเสมอ */
  const ขีด = Array.from({ length: Math.round(ยอด / ขั้น) + 1 }, (_, i) => i * ขั้น)
  const x = (i: number) => L + ((W - L - R) * (i + 0.5)) / เดือน.length
  const y = (v: number) => T + (H - T - B) * (1 - v / ยอด)
  const ย่อ = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(2)}K` : v.toLocaleString('th-TH'))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-[30px] mt-[16px] pt-[8px] pb-[34px]">{/* ภาพ ZORT: การ์ดเริ่ม y140 สูง 426 */}
      <section className="bg-white rounded-[6px] p-5 shadow-[0_3px_6px_#4165ed1a] min-h-[426px]">
        <ZortCardTitle รูป="◔">จำนวนเงินคงเหลือ</ZortCardTitle>{/* ภาพ ZORT z20_31: ไอคอนวงกลมแบ่งส่วน (ไม่ใช่เหรียญ) */}
        {/* ภาพ ZORT z2812c/z45: พื้นที่วงกลมกว้าง 510 สูง 343 (x250–759 y204–546) ⇒ ของเราเป็นพื้นที่กราฟขนาดเดียวกัน
            30 ธ.ค. (c12 · แถว 45 ภาพ v2205/z45 + zmask-c1): กล่องเทาฝั่ง ZORT x250–784 = กว้าง 535 ⇒ ขยาย 510 → 535 จัดกลางใหม่
            แต่ไม่มีข้อมูล: วงว่างสีจาง ไม่มีตัวเลข ไม่มีชิ้นส่วน + ข้อความเตือนเดิมอยู่กลางวง (ไม่แต่งยอด) */}
        <svg viewBox="0 0 535 343" width={535} height={343} className="block mt-[10px]" role="img" aria-label="ยังแสดงยอดคงเหลือรายกระเป๋าเงินไม่ได้">
          <circle cx={267.5} cy={171.5} r={150} fill="none" stroke="#eef1f6" strokeWidth={34} />
          <foreignObject x={97.5} y={111.5} width={340} height={120}>
            <div className="h-full flex items-center justify-center text-center text-[12.5px] text-amber-800 leading-relaxed">
              <p>
                ⚠️ <b>ยังแสดงยอดคงเหลือรายกระเป๋าเงินไม่ได้</b> — ZORT ไม่เปิดเส้นยอดกระเป๋าเงินให้ระบบภายนอก
                {' '}(ไม่ใช่ว่าเงินเป็นศูนย์) · หน้ากระเป๋าเงินอยู่ท้ายคิวตามที่ท่านประธานสั่ง · ดูยอดจริงที่ ZORT
              </p>
            </div>
          </foreignObject>
        </svg>
      </section>
      <section className="bg-white rounded-[6px] p-5 shadow-[0_3px_6px_#4165ed1a] min-h-[426px]">
        <div className="flex items-center justify-between">
          <ZortCardTitle รูป="↗">รายได้อื่น รายจ่ายอื่น</ZortCardTitle>
          <select className="text-[14px] border border-[#adb5bd] rounded px-3 h-[40px] bg-white text-[#3e3e3e] w-[188px]" defaultValue="all" aria-label="ชุดกราฟ">
            <option value="all">รายได้อื่น รายจ่ายอื่น</option>
            {/* ตัวเลือกครบตาม <select> ของ ZORT (ส้มอ่าน 21 ธ.ค.) · สองตัวหลังต้องรู้ชื่อช่องหมวดหมู่ของรายการ — ร้านยังไม่มีรายการให้ตรวจ ⇒ ปิดไว้ ไม่เดา */}
            <option value="income-cat" disabled>รายได้อื่นแบ่งตามหมวดหมู่</option>
            <option value="expense-cat" disabled>รายจ่ายอื่นแบ่งตามหมวดหมู่</option>
          </select>
        </div>
        {!รับ || !จ่าย ? (
          <p className="mt-6 text-[12.5px] text-gray-400">กำลังถาม ZORT…</p>
        ) : !พร้อม ? (
          <p className="mt-6 text-[12.5px] text-amber-800">⚠️ <b>ยังวาดกราฟไม่ได้</b> — {เหตุ.join(' · ')} · ไม่ใช่ว่ายอดเป็นศูนย์</p>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full h-auto mt-[16px] font-['Lato','Boon',sans-serif]" role="img" aria-label="กราฟรายได้อื่น รายจ่ายอื่น รายเดือน">
            {ชุด.map((s, i) => (
              <g key={s.n} transform={`translate(${L + 30 + i * 105},19)`}>
                <line x1={0} x2={22} y1={0} y2={0} stroke={s.สี} strokeWidth={2} /><circle cx={11} cy={0} r={3} fill={s.สี} />
                <text x={27} y={4} className="fill-[#3e3e3e] text-[11px]">{s.n}</text>
              </g>
            ))}
            {ขีด.map((v, i) => (
              <g key={i}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={i === 0 ? '#666' : '#e5e5e5'} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-[#3e3e3e] text-[11px]">{ย่อ(v)}</text>
              </g>
            ))}
            {แบบ === 'แท่ง' && ชุด.map((s, j) => (
              <g key={s.n}>
                {ค่า[j].map((v, i) => { const กว้าง = 16; const x0 = x(i) - กว้าง - 1 + j * (กว้าง + 2); return <rect key={i} x={x0} y={y(v)} width={กว้าง} height={Math.max(0, y(0) - y(v))} fill={s.สี}><title>{`${s.n} ${เดือนไทย(เดือน[i])}: ${v.toLocaleString('th-TH')} บาท (ถาม ZORT สด)`}</title></rect> })}
              </g>
            ))}
            {แบบ === 'เส้น' && ชุด.map((s, j) => (
              <g key={s.n}>
                <path d={ค่า[j].map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={s.สี} strokeWidth={1.6} />
                {ค่า[j].map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={3} fill={s.สี}><title>{`${s.n} ${เดือนไทย(เดือน[i])}: ${v.toLocaleString('th-TH')} บาท (ถาม ZORT สด)`}</title></circle>)}
              </g>
            ))}
            {เดือน.map((m, i) => <text key={m} x={x(i)} y={H - B + 18} textAnchor="middle" className="fill-[#3e3e3e] text-[11.5px]">{เดือนไทย(m)}</text>)}
            <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="fill-[#3e3e3e] text-[11.5px] italic">เดือน</text>
          </svg>
        )}
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setแบบ('เส้น')} aria-pressed={แบบ === 'เส้น'} className={`w-7 h-7 grid place-items-center ${แบบ === 'เส้น' ? '' : 'opacity-40'}`} title="กราฟเส้น"><ไอคอนZ k="↗" size={16} color="#4165ed" /></button>
            <button type="button" onClick={() => setแบบ('แท่ง')} aria-pressed={แบบ === 'แท่ง'} className={`w-7 h-7 grid place-items-center ${แบบ === 'แท่ง' ? '' : 'opacity-40'}`} title="กราฟแท่ง"><ไอคอนZ k="▥" size={16} color="#4165ed" /></button>
          </div>
          <div className="flex gap-1 text-[18px] leading-none">{/* ZORT: ‹ เลื่อนย้อน 1 เดือน · › จางเมื่ออยู่เดือนล่าสุด */}
            <button type="button" onClick={() => setถอย((v) => v + 1)} className="w-7 h-7 grid place-items-center rounded-[6px] text-[#868e96] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b9c7f9]" aria-label="เดือนก่อนหน้า">‹</button>
            <button type="button" onClick={() => setถอย((v) => Math.max(0, v - 1))} disabled={ถอย === 0} className="w-7 h-7 grid place-items-center rounded-[6px] text-[#868e96] disabled:text-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b9c7f9]" aria-label="เดือนถัดไป">›</button>
          </div>
        </div>
      </section>
    </div>
  )
}
