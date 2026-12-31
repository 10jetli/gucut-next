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
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import ZortCardTitle from './ZortCardTitle'
import { ไอคอนไฟล์ } from './ExportButton'


const ร้าน = [
  { key: 'lazada', name: 'Lazada-gucut', logo: '/logos/lazada.png' },
  { key: 'shopee', name: 'Shopee-gucut', logo: '/logos/shopee.png' },
  { key: 'tiktok', name: 'TIKTOK', logo: '/logos/tiktok.png' },
] as const

const โซน = 'ค่ารายงานการเงินมาร์เก็ตเพลส — ข้อมูลต่าง/ยังไม่รู้ (CEO ใบ 1207-090048 · 7 ธ.ค.)'
const TH = "font-normal font-['Kanit',sans-serif] text-[#3e3e3e] text-[14px] px-2" /* 18 ธ.ค. วัดหน้า ZORT ที่โหลดครบ: หัวตาราง Kanit 14/400 */
const ปุ่มปิด = "inline-flex items-center gap-1 h-[28px] px-2 border border-[#adb5bd] rounded-[4px] text-[12px] font-['Kanit',sans-serif] text-[#3e3e3e] bg-white "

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
  /* 7 ธ.ค. 14:06 ท่อกระจกรอบ Lazada (CEO ใบ 1207-134837 · หลัก 37a790af): GET list=mkplazadarounds — อ่านกระจก ไม่ยิง Lazada สด
        ⚠️ ความครบของกระจกดูที่ mirrorTruncated (ไม่ใช่ truncated ของตัวห่อ) · ยอดโอนพิสูจน์แล้วแค่ 1 รอบ ⇒ ยังไม่แสดง (—) จนท่านอนุมัติ */
  type รอบLz = { statement: string; orders: string[]; orderCount?: number | null; paidStatus?: string[]; transferAmount?: number | null; firstDay?: string | null }
  const [รอบทั้งหมด, setรอบทั้งหมด] = useState<รอบLz[] | null>(null)
  const [กระจกไม่ครบ, setกระจกไม่ครบ] = useState<boolean | null>(null)
  const [พลาด, setพลาด] = useState('')
  /* 31 ธ.ค. c22: รอบของการ์ดโอนเงินกับการ์ดค่าส่งแยกกัน — ภาพ ZORT 7 ธ.ค. (zort-ui/20261206/mk04 · mk05): เลือก 04/05 Dec ในการ์ดโอนเงิน การ์ดค่าส่งยังเป็น 06 Dec
     และ ZORT ดึงคนละเส้น (doGetMarketPlaceTransferList · doGetMarketPlaceReconcileList) ⇒ เดิมใช้ค่าร่วมกัน เปลี่ยนการ์ดหนึ่งอีกการ์ดเปลี่ยนตาม = ไม่เหมือน ZORT */
  const [ช่วงโอน, setช่วงโอน] = useState('')
  const [ช่วงค่าส่ง, setช่วงค่าส่ง] = useState('')
  const [แถวเสีย, setแถวเสีย] = useState(0)
  useEffect(() => {
    let dead = false
    fetch('/api/web/core?list=mkplazadarounds&days=14').then((r) => r.json()).then((d) => {
      if (dead) return
      if (!d || d.error || !Array.isArray(d.rows)) throw new Error(String(d?.error || 'ท่อไม่ส่งรอบมา'))
      /* ผู้ตรวจ 1445: แถวรูปแบบผิดนับแล้วบอกบนจอ (ไม่ทิ้งเงียบ) · เรียงใหม่→เก่าเองตาม firstDay (ไม่พึ่งลำดับท่อ) */
      const ดิบ = d.rows as รอบLz[]
      const rows = ดิบ.filter((r) => r && typeof r.statement === 'string' && Array.isArray(r.orders))
        .sort((a, b) => String(b.firstDay ?? '').localeCompare(String(a.firstDay ?? '')))
      setแถวเสีย(ดิบ.length - rows.length)
      setรอบทั้งหมด(rows)
      setกระจกไม่ครบ(typeof d.mirrorTruncated === 'boolean' ? d.mirrorTruncated : null)
      if (rows[0]) { setช่วงโอน(rows[0].statement); setช่วงค่าส่ง(rows[0].statement) }
    }).catch((e) => { if (!dead) setพลาด(String(e instanceof Error ? e.message : e)) })
    return () => { dead = true }
  }, [])
  const ผล = รอบทั้งหมด
  const ร้านนี้ = ร้าน.find((r) => r.key === เลือก)!
  /* กระจกบอกว่าซิงก์ล่าสุดไม่ครบ / ไม่รู้ ⇒ ต้องบอกบนจอ */
  const ตัดหน้า = เลือก === 'lazada' && กระจกไม่ครบ !== false && รอบทั้งหมด !== null
  /* รอบที่แสดง = รอบที่เลือกในช่องช่วง (ตั้งต้น = รอบล่าสุดในกระจก · กติกาเลือกรอบของ ZORT ยังไม่พิสูจน์ — ท่านสั่งถ่ายคู่ 2 วันก่อนเขียน) */
  const หารอบ = useCallback((ช่วง: string) => {
    if (เลือก !== 'lazada' || !รอบทั้งหมด) return null
    const r = รอบทั้งหมด.find((x) => x.statement === ช่วง) ?? รอบทั้งหมด[0]
    return r ? { ชื่อ: r.statement, เลข: r.orders, จำนวน: typeof r.orderCount === 'number' ? r.orderCount : null, ยอด: typeof r.transferAmount === 'number' ? r.transferAmount : null, ยังไม่จ่าย: Array.isArray(r.paidStatus) && r.paidStatus.some((x) => /not\s*paid/i.test(x)) } : null
  }, [รอบทั้งหมด, เลือก])
  const รอบโอน = useMemo(() => หารอบ(ช่วงโอน), [หารอบ, ช่วงโอน])
  const รอบค่าส่ง = useMemo(() => หารอบ(ช่วงค่าส่ง), [หารอบ, ช่วงค่าส่ง])
  const แถวโอน = รอบโอน ? [รอบโอน] : []
  const แถวค่าส่ง = รอบค่าส่ง ? [รอบค่าส่ง] : []
  const เหตุว่าง = พลาด ? `อ่านข้อมูลไม่สำเร็จ: ${พลาด} — ไม่ได้แปลว่าไม่มี`
    : ผล === null ? 'กำลังโหลด…'
    : เลือก !== 'lazada' ? `${ร้านนี้.name}: ยังไม่ได้จับคู่ข้อมูลการเงินกับคอลัมน์ของ ZORT (ห้ามแต่งตัวเลข)`
    : 'ยังไม่มีรอบบัญชีของ Lazada ในกระจก (ย้อนสองสัปดาห์)'
  type รอบที่แสดง = ReturnType<typeof หารอบ>
  const หัวการ์ด = (ชื่อการ์ด: string, รอบ: รอบที่แสดง, setช่วง: (v: string) => void, รอง?: ReactNode) => (
    /* 18 ธ.ค. วัดหน้า ZORT ที่โหลดครบ: หัว→หัวตาราง การ์ดโอนเงิน 76 · การ์ดค่าส่ง 55 */
    /* 30 ธ.ค. c10 ภาพ z73-c1: หัวการ์ดโอนเงิน ZORT 845→939 = 94 ของเรา 96 ⇒ pb 22→20 */
    /* 29 ธ.ค. c10 ภาพ z2912/z73: การ์ดโอนเงิน หัวสูง 94 กล่องรอบบัญชีชิดล่างแนวบรรทัดรอง (y879–919) โลโก้อยู่แนวบรรทัดชื่อ · การ์ดค่าส่ง หัวสูง 80 (บน/ล่าง 20) */
    <div className={`flex flex-wrap gap-3 px-5 ${รอง !== undefined ? 'items-end pt-[17px] pb-[20px]' : 'items-center pt-[20px] pb-[20px]'}`}>
      <div className="mr-auto">{/* 31 ธ.ค. ส้ม s2200 (ภาพ z73 + r2112): บรรทัดรอง ZORT เริ่มชิดซ้ายการ์ด x250 ใต้โลโก้ (ไม่เยื้องตามชื่อ) ⇒ โลโก้+ชื่ออยู่แถวเดียว บรรทัดรองแยกลงมา */}
        <div className={`flex gap-2 ${รอง !== undefined ? 'items-start' : 'items-center'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ร้านนี้.logo} alt="" className={`w-[30px] h-[30px] rounded-full object-contain ${รอง !== undefined ? 'mt-[3px]' : ''}`} />
          <p className="text-[20px] font-medium text-[#3e3e3e] font-['Kanit',sans-serif] leading-[30px]">{ชื่อการ์ด}
            {/* 18 ธ.ค. ภาพคู่: คำเตือนกระจกย้ายมาท้ายหัวบรรทัดเดียวกัน (ยังเห็นบนจอ) — ไม่ดันการ์ดสูงกว่า ZORT */}
            {ตัดหน้า && <span className="zort-note-inline ml-2 align-middle text-[11.5px] font-normal font-['Boon',sans-serif] text-amber-700" title="กระจกการเงิน Lazada: ซิงก์ล่าสุดไม่ครบช่วง หรือยังไม่รู้ (mirrorTruncated) ⇒ รอบ/เลขออเดอร์อาจยังไม่ครบ">⚠️ กระจกอาจยังไม่ครบ ⓘ</span>}</p>
        </div>
        {รอง !== undefined && <p className="text-[15px] text-[#3e3e3e] mt-[2px]" data-zone={โซน}>{รอง}</p>}
        {แถวเสีย > 0 && <p className="zort-note text-[11.5px] text-amber-700">⚠️ ข้ามรอบรูปแบบผิด {แถวเสีย.toLocaleString('th-TH')} รอบ</p>}
      </div>
      {/* 📏 29 ธ.ค. t3: ภาพ ZORT r2112/z73 กล่องรอบบัญชี x919–1134 ห่างช่องค้น 25 (เดิม 12) · ตัวอักษร 14 */}
      <select className="text-[14px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[216px] mr-[13px]" aria-label="รอบบัญชี" value={รอบ?.ชื่อ ?? ''} onChange={(e) => setช่วง(e.target.value)} disabled={!รอบทั้งหมด?.length || เลือก !== 'lazada'}>
        {เลือก === 'lazada' && รอบทั้งหมด?.length ? รอบทั้งหมด.map((r) => <option key={r.statement} value={r.statement}>{r.statement}</option>) : <option value="">—</option>}
      </select>
      {/* 18 ธ.ค. ภาพคู่: ช่องค้นหา ZORT มีแว่นขยายนำหน้า */}
      <span className="relative">
        <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#868e96" strokeWidth="2.5" className="absolute left-[14px] top-1/2 -translate-y-1/2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <input placeholder="พิมพ์คำค้นหา" aria-label="ค้นหา" disabled title="ยังค้นในการ์ดนี้ไม่ได้ — ตารางแสดงทีละรอบบัญชี เลือกรอบจากกล่องข้าง ๆ แทน" className="h-10 w-[216px] rounded-full border border-[#ced4da] pl-[36px] pr-4 text-[13px] bg-white" />
      </span>
    </div>
  )
  /* 31 ธ.ค. ส้ม s2200 (ตัวปิดเฉพาะข้อมูล): ปุ่ม Download ของ ZORT สีปกติ ⇒ ของเราสีปกติ กดแล้วบอกตรง ๆ ว่ายังไม่มีไฟล์ (ไม่ยิงอะไร) */
  const แจ้งดาวน์โหลด = () => window.alert('ยังดาวน์โหลดไฟล์ของรอบนี้จากระบบเราไม่ได้ — ZORT ดึงไฟล์จาก Lazada เอง ของเรายังไม่มีไฟล์นี้')
  const ท้าย = (
    <div className="px-5 pt-4 pb-[24px]">{/* 29 ธ.ค. c10 ภาพ z2912/z73: ปุ่ม 1 กว้าง 25 สูง 28 ขอบ #adb5bd พื้น #dee2e6 · ใต้ปุ่มถึงขอบการ์ด 24 */}
      <nav aria-label="เลขหน้า" className="inline-flex"><span className="inline-grid place-items-center w-[25px] h-[28px] border border-[#adb5bd] rounded-[3px] bg-[#dee2e6] text-[12px] text-[#3e3e3e]" aria-current="page">1</span></nav>
    </div>
  )
  return (
    <>
      <section className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a] px-5 h-[80px] flex items-center">
        <p className="mr-auto text-[20px] font-medium leading-[22px] text-[#3e3e3e] font-['Kanit',sans-serif]">รอบบัญชี</p>
        <select value={เลือก} onChange={(e) => setเลือก(e.target.value as typeof เลือก)} aria-label="ร้านมาร์เก็ตเพลส" title="รายชื่อตามจอ ZORT 7 ธ.ค. 2569 — ยังไม่ดึงสด" /* 31 ธ.ค. คุณ1-ZORT (audit-c5 ข้อ 2): รายชื่อร้านตายตัว (ภาพ MKPReport 7 ธ.ค.) ⇒ บอกที่มา */
          className="text-[13px] border border-[#ced4da] rounded px-3 h-10 bg-white text-[#3e3e3e] w-[134px] mr-5">
          {ร้าน.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
        </select>
      </section>

      <section className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a]">
        {หัวการ์ด('รายงานการโอนเงิน', รอบโอน, setช่วงโอน, <>จำนวน <span>{ผล === null || พลาด || เลือก !== 'lazada' ? '—' : แถวโอน.length.toLocaleString('th-TH')}</span> รายการ, มูลค่าทั้งหมด <span>{รอบโอน && รอบโอน.ยอด !== null ? รอบโอน.ยอด.toLocaleString('th-TH', { maximumFractionDigits: 2 }) : '—'}</span> บาท</>)}
        <div className="overflow-x-auto min-h-[164px]">{/* 30 ธ.ค. c10 ภาพ z73-c1: ZORT ใต้หัวตารางถึงปุ่มเลขหน้า 136 ทั้งโอนเงิน (แถวสูง 57) และค่าส่ง (แถวสูง 35) ⇒ ตารางมีความสูงขั้นต่ำ · 44 หัว + 120 (ปุ่มห่างอีก 16 จาก pt-4) · ของเราเดิมปุ่มชิดแถว 60–70 */}
          <table className="w-full min-w-[900px] text-[14px] text-[#3e3e3e]">
            <thead className="bg-[#e8ecef]"><tr className="h-[44px]">{/* 31 ธ.ค. ส้ม s2200 (ตัวปิดเฉพาะข้อมูล): ZORT ตารางปกติ คอลัมน์กว้างตามเนื้อหา (z73 กลางหัว โอนเงิน x314·534·787·975·1135 · ค่าส่ง x282·412·535·666·878·1082·1207) ⇒ เลิกตรึงความกว้างคอลัมน์ */}
              {/* 30 ธ.ค. c10 ภาพ z73-c1 (v1950): ZORT ตารางโอนเงินกว้างคอลัมน์ 354·296·76·104·134·216 (กลางหัวคอลัมน์ x407·732·918·1008·1127 ตรงกลางค่าในแถว · ข้อมูลรอบเดียวกับของเรา) · เดิม 289·243·152·217·…·120 จากภาพ z2912 */}<th className={TH}>รอบบัญชี</th><th className={TH}>หมายเลขธุรกรรม</th><th className={TH}>จำนวนรายการ</th>
              <th className={TH}>รายการ</th><th className={TH}>จำนวนเงิน</th><th />
            </tr></thead>
            <tbody>
              {แถวโอน.length ? แถวโอน.map((รอบ) => (
                <tr key={รอบ.ชื่อ} className="align-top text-center">
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.ชื่อ}</td>
                  <td className="py-2 px-2 text-gray-400" data-zone={โซน} title="ท่อยังไม่มีหมายเลขธุรกรรมการโอน">—</td>
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.จำนวน === null ? '—' : รอบ.จำนวน.toLocaleString('th-TH')}</td>
                  <td className="py-2 px-2" data-zone={โซน}><เลขเรียง เลข={รอบ.เลข} /></td>
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.ยอด !== null ? รอบ.ยอด.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'}{รอบ.ยังไม่จ่าย && <span className="block text-[11.5px] text-amber-700" title="สถานะต้นทาง Lazada: Not Paid — ยอดยังไม่นิ่ง/ยังไม่โอน">ยังไม่จ่าย ⓘ</span>}</td>{/* CEO ใบ 1207-142223: ถ่ายคู่รอบ 05 Dec + 04 Dec ยอดตรง ZORT ⇒ แสดงได้ ไม่ติด ⓘ */}
                  <td className="py-2 px-2"><button type="button" className={ปุ่มปิด} title="ZORT ดาวน์โหลดไฟล์ของรอบจาก Lazada — ของเรายังไม่มีไฟล์นี้" onClick={แจ้งดาวน์โหลด}><ไอคอนไฟล์ />Download</button></td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="py-6 text-center text-[12.5px] text-gray-500" data-zone={โซน}>{เหตุว่าง}</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {ท้าย}
      </section>

      <section className="bg-white rounded-[6px] shadow-[0_3px_6px_#4165ed1a] !mb-[31px]">{/* 29 ธ.ค. c10 ภาพ z2912/z73: การ์ดค่าส่งห่างการ์ดบน 30 เท่าการ์ดอื่น (เลิก +14 ที่ชดเชยแถวข้อมูลสั้น) · ขอบล่างการ์ด→Copyright 97 */}
        {หัวการ์ด('รายงานค่าส่ง', รอบค่าส่ง, setช่วงค่าส่ง)}
        <div className="overflow-x-auto min-h-[164px]">{/* 30 ธ.ค. c10 ภาพ z73-c1: ZORT ใต้หัวตารางถึงปุ่มเลขหน้า 136 ทั้งโอนเงิน (แถวสูง 57) และค่าส่ง (แถวสูง 35) ⇒ ตารางมีความสูงขั้นต่ำ · 44 หัว + 120 (ปุ่มห่างอีก 16 จาก pt-4) · ของเราเดิมปุ่มชิดแถว 60–70 */}
          <table className="w-full min-w-[900px] text-[14px] text-[#3e3e3e]">
            <thead className="bg-[#e8ecef]"><tr className="h-[44px]">{/* 31 ธ.ค. ส้ม s2200 (ตัวปิดเฉพาะข้อมูล): ZORT ตารางปกติ คอลัมน์กว้างตามเนื้อหา (z73 กลางหัว โอนเงิน x314·534·787·975·1135 · ค่าส่ง x282·412·535·666·878·1082·1207) ⇒ เลิกตรึงความกว้างคอลัมน์ */}
              {/* 30 ธ.ค. c10 ภาพ z73-c1 (v1950): ZORT ตารางค่าส่งกว้างคอลัมน์ 240·204·68·74·220·148·76·150 (กลางหัว x350·572·708·779·926·1110·1222) · หัวแคบตัดสองบรรทัดในแถบสูง 44 เท่าเดิม · เดิม 208·175·156·138·…·100 */}<th className={TH}>รอบบัญชี</th><th className={TH}>หมายเลขธุรกรรม</th><th className={TH}>รายการ</th>
              <th className={TH}>ค่าส่งเก็บจากลูกค้า</th><th className={TH}>ค่าส่งออกโดย Marketplace</th>
              <th className={TH}>ค่าจัดส่งตามจริง</th><th className={TH}>ส่วนต่าง</th><th />
            </tr></thead>
            <tbody>
              {แถวค่าส่ง.length ? แถวค่าส่ง.map((รอบ) => (
                <tr key={รอบ.ชื่อ} className="align-top text-center">
                  <td className="py-2 px-2" data-zone={โซน}>{รอบ.ชื่อ}</td>
                  <td className="py-2 px-2 text-gray-400" data-zone={โซน}>—</td>
                  <td className="py-2 px-2" data-zone={โซน}><เลขเรียง เลข={รอบ.เลข} /></td>
                  {[0, 1, 2, 3].map((i) => (
                    <td key={i} className="py-2 px-2 text-gray-400" data-zone={โซน} title="ค่าส่งของ Lazada ยังไม่มีสูตรที่พิสูจน์แล้ว — ไม่แต่งตัวเลข">—</td>
                  ))}
                  <td className="py-2 px-2"><button type="button" className={ปุ่มปิด} title="ZORT ดาวน์โหลดไฟล์ของรอบจาก Lazada — ของเรายังไม่มีไฟล์นี้" onClick={แจ้งดาวน์โหลด}><ไอคอนไฟล์ />Download</button></td>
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
