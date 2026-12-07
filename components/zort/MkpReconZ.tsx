'use client'
/* 📐 แท็บ Marketplace โหมด ZORT — 3 การ์ดล่างของ /Dashboard/MKPReport (ภาพปล่อย POST 7 ธ.ค. · CEO ใบ 1207-060047)
   รอบบัญชี (เลือกร้านมาร์เก็ตเพลส) · รายงานการโอนเงิน · รายงานค่าส่ง

   🔴 คำตัดสิน CEO (ใบ 1207-090048 · 7 ธ.ค. 09:01): ท่อมีกระจกการเงิน Shopee เท่านั้นที่พิสูจน์แล้ว
      Lazada/TikTok **ยังไม่มีสูตรที่พิสูจน์แล้ว ห้ามแต่งตัวเลข** ⇒ ทำโครงการ์ด+หัวตารางให้ตรง ZORT ทุกช่อง
      ค่าเงินที่ไม่รู้ขึ้น "—" (ไม่ใช่ 0) · ทุกเซลล์ค่าใส่ data-zone (ข้อมูลต่าง)
   ที่ใช้ได้จริงจากท่อ `?mkpfinance=1` (อ่านสด · GET):
      · Lazada (grain fee-line): `statement` = รอบบัญชี · `orderRef` = เลขออเดอร์ในรอบ ⇒ จำนวนรายการ = นับเลขออเดอร์ไม่ซ้ำ
        (เป็นการนับ ไม่ใช่ยอดเงิน) · หมายเลขธุรกรรม/จำนวนเงินโอน ท่อไม่มี ⇒ "—"
      · Shopee (wallet-txn) · TikTok (statement) — ยังไม่จับคู่กับคอลัมน์ ZORT ⇒ แถวว่างพร้อมเหตุ
   ⚠️ ปุ่ม Download/รออนุมัติ ของ ZORT = ส่งออก/อนุมัติฝั่ง ZORT ⇒ ของเราทำเป็นปุ่มปิด (ไม่มีอะไรให้ดาวน์โหลด) */
import { useEffect, useMemo, useState } from 'react'
import ZortCardTitle from './ZortCardTitle'
import { ไอคอนไฟล์ } from './ExportButton'

type แถวLazada = { statement?: string | null; orderRef?: string | null }
type ผลเจ้า = { platform: string; ok?: boolean; grain?: string; rows?: unknown[]; skip?: string; error?: string; truncated?: boolean }

const ร้าน = [
  { key: 'lazada', name: 'Lazada-gucut', logo: '/logos/lazada.png' },
  { key: 'shopee', name: 'Shopee-gucut', logo: '/logos/shopee.png' },
  { key: 'tiktok', name: 'TIKTOK', logo: '/logos/tiktok.png' },
] as const

const โซน = 'ค่ารายงานการเงินมาร์เก็ตเพลส — ข้อมูลต่าง/ยังไม่รู้ (CEO ใบ 1207-090048 · 7 ธ.ค.)'
const TH = 'font-semibold text-[#3e3e3e] text-[14px] px-2'
const ปุ่มปิด = "inline-flex items-center gap-1 h-[28px] px-2 border border-[#adb5bd] rounded-[4px] text-[12px] font-['Kanit',sans-serif] text-[#3e3e3e] bg-white cursor-not-allowed"

function เลขเรียง({ เลข }: { เลข: string[] }) {
  return (
    <span className="inline-flex flex-col items-center leading-[20px]">
      {เลข.slice(0, 5).map((n) => <span key={n}>{n}</span>)}
      {เลข.length > 5 && <span>.....</span>}
    </span>
  )
}

export default function MkpReconZ() {
  const [เลือก, setเลือก] = useState<(typeof ร้าน)[number]['key']>('lazada')
  const [ผล, setผล] = useState<ผลเจ้า[] | null>(null)
  const [พลาด, setพลาด] = useState('')
  useEffect(() => {
    let dead = false
    fetch('/api/web/core?mkpfinance=1&days=7').then((r) => r.json()).then((d) => {
      if (dead) return
      if (d?.error) throw new Error(String(d.error))
      setผล(Array.isArray(d?.results) ? d.results : [])
    }).catch((e) => { if (!dead) setพลาด(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
  }, [])
  const ร้านนี้ = ร้าน.find((r) => r.key === เลือก)!
  /* ท่อตัดหน้าแรก (truncated) ⇒ รอบ/เลขออเดอร์อาจไม่ครบ ต้องบอกบนจอ ไม่ใช่เงียบ (7 ธ.ค. · ท่อ mkpfinance หน้าละ 20 บรรทัดค่าธรรมเนียม) */
  const ตัดหน้า = เลือก === 'lazada' && !!ผล?.find((r) => r.platform === 'lazada')?.truncated
  /* รอบล่าสุดของ Lazada: จัดกองตาม statement แล้วเอารอบที่ใหม่สุด (ZORT เปิดมาที่รอบล่าสุดเหมือนกัน) */
  const รอบ = useMemo(() => {
    if (เลือก !== 'lazada' || !ผล) return null
    const lz = ผล.find((r) => r.platform === 'lazada')
    if (!lz?.ok || !Array.isArray(lz.rows)) return null
    const กอง = new Map<string, Set<string>>()
    for (const r of lz.rows as แถวLazada[]) {
      if (!r?.statement) continue
      const s = กอง.get(r.statement) ?? new Set<string>()
      if (r.orderRef) s.add(r.orderRef)
      กอง.set(r.statement, s)
    }
    const เวลา = (t: string) => Date.parse(t.split(' - ')[0] ?? '') || 0
    const [ชื่อ, ชุด] = Array.from(กอง.entries()).sort((a, b) => เวลา(b[0]) - เวลา(a[0]))[0] ?? [] // coerce-ok: ไม่มีรอบ ⇒ ชื่อ undefined ⇒ คืน null (การ์ดขึ้นเหตุว่าง ไม่ใช่ 0)
    return ชื่อ ? { ชื่อ, เลข: Array.from(ชุด ?? []) } : null // coerce-ok: มีชื่อ = มีชุดเสมอ (สร้างคู่กันใน Map)
  }, [ผล, เลือก])
  /* แถวในตาราง = รอบในช่วงที่เลือก (ZORT เปิดมาที่รอบล่าสุด) ⇒ หัวการ์ดนับจากแถวที่แสดงจริง (ผู้ตรวจ 1105 #1) */
  const แถวรอบ = รอบ ? [รอบ] : []
  const เหตุว่าง = พลาด ? `อ่านข้อมูลไม่สำเร็จ: ${พลาด} — ไม่ได้แปลว่าไม่มี`
    : ผล === null ? 'กำลังโหลด…'
    : เลือก !== 'lazada' ? `${ร้านนี้.name}: ยังไม่ได้จับคู่ข้อมูลการเงินกับคอลัมน์ของ ZORT (ห้ามแต่งตัวเลข)`
    : 'ยังไม่มีรอบบัญชีของ Lazada ในช่วง 7 วัน'
  const หัวการ์ด = (ชื่อการ์ด: string, รอง?: string) => (
    <div className="flex flex-wrap items-center gap-3 px-5 pt-5 pb-4">
      <div className="mr-auto flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ร้านนี้.logo} alt="" className="w-[30px] h-[30px] rounded-full object-contain" />
        <div>
          <p className="text-[18px] font-semibold text-[#3e3e3e] font-['Kanit',sans-serif] leading-tight">{ชื่อการ์ด}</p>
          {รอง !== undefined && <p className="text-[15px] text-[#3e3e3e]" data-zone={โซน}>{รอง}</p>}
          {ตัดหน้า && <p className="text-[11.5px] text-amber-700" title="ท่อการเงิน Lazada ส่งมาเฉพาะหน้าแรกของบรรทัดค่าธรรมเนียม (truncated) ⇒ รอบที่แสดงและเลขออเดอร์อาจยังไม่ครบ">⚠️ ข้อมูลหน้าแรกเท่านั้น อาจไม่ครบ ⓘ</p>}
        </div>
      </div>
      <select className="text-[13px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[216px]" aria-label="รอบบัญชี" value={รอบ?.ชื่อ ?? ''} onChange={() => {}}>
        <option value={รอบ?.ชื่อ ?? ''}>{รอบ?.ชื่อ ?? '—'}</option>
      </select>
      <input placeholder="พิมพ์คำค้นหา" aria-label="ค้นหา" disabled className="h-10 w-[216px] rounded-full border border-[#ced4da] px-4 text-[13px] bg-white" />
    </div>
  )
  const ท้าย = (
    <div className="px-5 pt-4 pb-5">
      <span className="inline-grid place-items-center w-[24px] h-[26px] border border-[#ced4da] rounded-[3px] bg-[#e9ecef] text-[12px] text-[#3e3e3e]" aria-hidden>1</span>
    </div>
  )
  return (
    <>
      <section className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a] px-5 h-[80px] flex items-center">
        <p className="mr-auto text-[18px] font-semibold text-[#3e3e3e] font-['Kanit',sans-serif]">รอบบัญชี</p>
        <select value={เลือก} onChange={(e) => setเลือก(e.target.value as typeof เลือก)} aria-label="ร้านมาร์เก็ตเพลส"
          className="text-[13px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[134px] mr-5">
          {ร้าน.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
        </select>
      </section>

      <section className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a]">
        {หัวการ์ด('รายงานการโอนเงิน', `จำนวน ${ผล === null || พลาด || เลือก !== 'lazada' ? '—' : แถวรอบ.length.toLocaleString('th-TH')} รายการ, มูลค่าทั้งหมด — บาท`)}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[14px] text-[#3e3e3e]">
            <thead className="bg-[#e8ecef]"><tr className="h-[44px]">
              <th className={TH}>รอบบัญชี</th><th className={TH}>หมายเลขธุรกรรม</th><th className={TH}>จำนวนรายการ</th>
              <th className={TH}>รายการ</th><th className={TH}>จำนวนเงิน</th><th className="w-[120px]" />
            </tr></thead>
            <tbody>
              {แถวรอบ.length ? แถวรอบ.map((รอบ) => (
                <tr key={รอบ.ชื่อ} className="align-top text-center">
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.ชื่อ}</td>
                  <td className="py-2 px-2 text-gray-400" data-zone={โซน} title="ท่อยังไม่มีหมายเลขธุรกรรมการโอน">—</td>
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.เลข.length.toLocaleString('th-TH')}</td>
                  <td className="py-2 px-2" data-zone={โซน}><เลขเรียง เลข={รอบ.เลข} /></td>
                  <td className="py-2 px-2 text-gray-400" data-zone={โซน} title="ยอดโอนของ Lazada ยังไม่มีสูตรที่พิสูจน์แล้ว — ไม่แต่งตัวเลข">—</td>
                  <td className="py-2 px-2"><span className={ปุ่มปิด} title="ZORT ดาวน์โหลดไฟล์ของรอบจาก Lazada — ของเรายังไม่มีไฟล์นี้"><ไอคอนไฟล์ />Download</span></td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="py-6 text-center text-[12.5px] text-gray-500" data-zone={โซน}>{เหตุว่าง}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {ท้าย}
      </section>

      <section className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a]">
        {หัวการ์ด('รายงานค่าส่ง')}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-[14px] text-[#3e3e3e]">
            <thead className="bg-[#e8ecef]"><tr className="h-[44px]">
              <th className={TH}>รอบบัญชี</th><th className={TH}>หมายเลขธุรกรรม</th><th className={TH}>รายการ</th>
              <th className={TH}>ค่าส่งเก็บจากลูกค้า</th><th className={TH}>ค่าส่งออกโดย Marketplace</th>
              <th className={TH}>ค่าจัดส่งตามจริง</th><th className={TH}>ส่วนต่าง</th><th className="w-[100px]" />
            </tr></thead>
            <tbody>
              {แถวรอบ.length ? แถวรอบ.map((รอบ) => (
                <tr key={รอบ.ชื่อ} className="align-top text-center">
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.ชื่อ}</td>
                  <td className="py-2 px-2 text-gray-400" data-zone={โซน}>—</td>
                  <td className="py-2 px-2" data-zone={โซน}><เลขเรียง เลข={รอบ.เลข} /></td>
                  {[0, 1, 2, 3].map((i) => (
                    <td key={i} className="py-2 px-2 text-gray-400" data-zone={โซน} title="ค่าส่งของ Lazada ยังไม่มีสูตรที่พิสูจน์แล้ว — ไม่แต่งตัวเลข">—</td>
                  ))}
                  <td className="py-2 px-2"><span className={ปุ่มปิด} title="ZORT ดาวน์โหลดไฟล์ของรอบจาก Lazada — ของเรายังไม่มีไฟล์นี้"><ไอคอนไฟล์ />Download</span></td>
                </tr>
              )) : (
                <tr><td colSpan={8} className="py-6 text-center text-[12.5px] text-gray-500" data-zone={โซน}>{เหตุว่าง}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {ท้าย}
      </section>
    </>
  )
}
