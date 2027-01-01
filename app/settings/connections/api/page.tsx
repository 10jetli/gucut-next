'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → API — ผังจาก ZORT `/Integration/ApiReference`
// ภาพอ้างอิง 21 ธ.ค. (z21m_apiref 1440x1057 · คีย์ในภาพปิดเป็นจุดแล้ว · เก็บนอกรีโป) — พิกัดในคอมเมนต์ = พิกเซลภาพนั้น
// ผัง ZORT: ‹ กลับ + หัว "API Reference" · ขวาบน ปุ่มแคปซูล API Document / Download Postman File (y82-123)
//   · การ์ดขาวมุมเหลี่ยม x215-1410 y163-837 · แท็บ ทั่วไป/Test Tool/Webhook (เส้นใต้ฟ้า 3px y207)
//   · หัว Endpoint Url + จุด •••• + ไอคอนคัดลอก + ปุ่ม "ปิดใช้งาน" (ขวา) · storename/apikey/apisecret = ป้าย + จุด + ไอคอนคัดลอก (ไม่ใช่ช่องกรอก)
//   · แถวไอคอนวงกลม Request Limit · คลังสินค้า/สาขา · ช่องทางการขาย (สองแถวหลังมีปุ่ม "ตั้งค่า") · ลิงก์ API Log มุมขวาล่าง
//   · ใต้การ์ด: ข้อความกลางจอ 3 บรรทัด y930-1003 = ท้ายจอ (footer) ของระบบ ไม่ใช่ของหน้านี้ ⇒ ไม่ใส่ซ้ำ
// 🔴 CEO 21 ธ.ค.: ห้ามแสดงคีย์จริง ⇒ จุด •••• เป็นลายพื้นหลัง CSS ตายตัว (ไม่มีตัวอักษรคีย์อยู่ใน DOM เลย) · ห้ามดึง/อ่านคีย์จากที่ไหน
//    · ไม่มีการคัดลอก (ไอคอนคัดลอกเป็นรูปเฉย ๆ) · ปุ่มทุกปุ่ม disabled + จาง + tooltip · หน้านี้ไม่ยิงคำขอใด ๆ
import { useState, type ReactNode } from 'react'
import Link from 'next/link'

const เหตุคีย์ = 'คีย์และโทเคนของร้านไม่แสดงบนจอนี้โดยตั้งใจ — ดู/จัดการที่ ZORT เท่านั้น'
const เหตุปุ่ม = 'จอนี้ดูอย่างเดียว — ปุ่มนี้ปิดไว้ ไม่ส่งอะไรเข้า ZORT'
const เหตุคัดลอก = 'จอนี้ไม่มีการคัดลอกคีย์'
const เหตุจด = 'ค่าที่จดจากจอ ZORT (ไม่ได้ดึงสด) — ค่าล่าสุดดูที่ ZORT'
const แท็บ = ['ทั่วไป', 'Test Tool', 'Webhook'] as const

/** จุดปิดคีย์ — ลายพื้นหลัง ไม่ใช่ตัวอักษร (จำนวนจุดตายตัว ไม่สัมพันธ์กับความยาวคีย์จริง) */
function จุด({ n, ระยะ, ขนาด, สูง }: { n: number; ระยะ: number; ขนาด: number; สูง: number }) {
  const r = ขนาด / 2
  return (
    <span aria-label="ซ่อนไว้" title={เหตุคีย์} className="inline-block shrink-0 select-none"
      style={{ width: n * ระยะ, height: สูง, backgroundImage: `radial-gradient(circle at ${r}px 50%, #3e3e3e ${r - 0.4}px, transparent ${r + 0.4}px)`, backgroundSize: `${ระยะ}px ${สูง}px`, backgroundRepeat: 'repeat-x' }} />
  )
}

function ไอคอนคัดลอก({ className = '', ชิด }: { className?: string; ชิด?: number }) {
  return (
    <svg aria-hidden width="12" height="15" viewBox="0 0 12 15" className={`shrink-0 ${className}`} style={ชิด === undefined ? undefined : { marginLeft: ชิด }}>
      <title>{เหตุคัดลอก}</title>
      <rect x="3.5" y="0.5" width="8" height="10" rx="1.5" fill="none" stroke="#c3c8cd" />
      <rect x="0.5" y="4.5" width="8" height="10" rx="1.5" fill="#fff" stroke="#c3c8cd" />
    </svg>
  )
}

/** ไอคอนวงกลมฟ้าอ่อน 27px หน้าหัวแถว (x259-285) · 1 ม.ค. c11 แถว 79 วัด3: ไอคอนตาม ZORT = ลูกศรหมุน (Request Limit) · โกดัง (คลังสินค้า/สาขา และ ช่องทางการขาย ใช้รูปเดียวกัน) */
function วงกลม({ children, กว้าง = 14, สูง = 14 }: { children: ReactNode; กว้าง?: number; สูง?: number }) {
  return (
    <span aria-hidden className="w-[27px] h-[27px] shrink-0 rounded-full bg-[#d0daff] text-[#5b7aef] flex items-center justify-center">
      <svg width={กว้าง} height={สูง} viewBox={`0 0 ${กว้าง} ${สูง}`} fill="none" stroke="currentColor" strokeWidth="1.2">{children}</svg>
    </span>
  )
}

function ปุ่มเทา({ กว้าง, children }: { กว้าง: number; children: ReactNode }) {
  return (
    <button type="button" disabled title={เหตุปุ่ม} style={{ width: กว้าง }}
      className="h-[39px] shrink-0 inline-flex items-center justify-center gap-[8px] rounded-[4px] border border-[#adb5bd] bg-white text-[14px] text-[#3e3e3e] cursor-not-allowed">{/* 28 ธ.ค. t5: ยัง disabled แต่สีเต็มแบบ ZORT (เหมือนปุ่มบันทึก 84/86) */}
      {children}
    </button>
  )
}

const ไอคอนเฟือง = (
  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">{/* 1 ม.ค. c11 แถว 79 วัด3: เฟือง 6 ฟันมน แบบปุ่มตั้งค่า ZORT (เดิมวาดเป็นดาว) */}<path d="M7.00 0.40 7.56 0.55 8.07 0.94 8.48 1.49 8.80 2.07 9.08 2.54 9.40 2.84 9.82 2.97 10.37 2.98 11.03 2.97 11.71 3.05 12.31 3.28 12.72 3.70 12.87 4.26 12.78 4.90 12.51 5.52 12.17 6.09 11.90 6.57 11.80 7.00 11.90 7.43 12.17 7.91 12.51 8.48 12.78 9.10 12.87 9.74 12.72 10.30 12.31 10.72 11.71 10.95 11.03 11.03 10.37 11.02 9.82 11.03 9.40 11.16 9.08 11.46 8.80 11.93 8.48 12.51 8.07 13.06 7.56 13.45 7.00 13.60 6.44 13.45 5.93 13.06 5.52 12.51 5.20 11.93 4.92 11.46 4.60 11.16 4.18 11.03 3.63 11.02 2.97 11.03 2.29 10.95 1.69 10.72 1.28 10.30 1.13 9.74 1.22 9.10 1.49 8.48 1.83 7.91 2.10 7.43 2.20 7.00 2.10 6.57 1.83 6.09 1.49 5.52 1.22 4.90 1.13 4.26 1.28 3.70 1.69 3.28 2.29 3.05 2.97 2.97 3.63 2.98 4.18 2.97 4.60 2.84 4.92 2.54 5.20 2.07 5.52 1.49 5.93 0.94 6.44 0.55Z" /><circle cx="7" cy="7" r="2" /></svg>
)

/** ป้ายคีย์ + จุด + ไอคอนคัดลอก — แถวละ 78px (ป้าย y326 · จุด y361 · ป้ายถัดไป y404) */
function แถวคีย์({ ป้าย, n, ชิด = 24 }: { ป้าย: string; n: number; ชิด?: number }) {
  return (
    <div className="h-[78px]">
      {/* วัด3 r9: ป้าย ZORT กว้างกว่า ~13% (apikey 44 vs 39px) และต่ำกว่า 2px ⇒ 16px + pt 2 · จุดลง 2px เล็กลง */}
      <p className="pt-[2px] h-[23px] leading-[21px] text-[16px] text-[#3e3e3e]">{ป้าย}</p>
      <div className="mt-[13px] h-[14px] flex items-center pl-[2px]">
        <จุด n={n} ระยะ={8.79} ขนาด={3.1} สูง={6} />
        <ไอคอนคัดลอก className="" ชิด={ชิด} />
      </div>
    </div>
  )
}

export default function ApiReference() {
  const [เปิด, setเปิด] = useState<(typeof แท็บ)[number]>('ทั่วไป')
  return (
    <div className="pt-[20px] pl-[9px] pr-[24px] pb-[58px]">{/* วัด3 r8: พื้นที่เนื้อหาเริ่ม x206 ⇒ ซ้าย 9 = การ์ด x215 · ขวา 24 = 1410 · หัวจอเยื้องเข้าอีก 15 (x230 ถึง 1395) · pb 58 ⇒ ท้ายจอ (footer) ลงที่เดียวกับ ZORT y930 */}
      <div className="flex items-start justify-between pl-[15px] pr-[15px]">
        <div>
          <Link href="/settings/connections" className="mt-[5px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>การเชื่อมต่อ</Link>{/* 28 ธ.ค. t5: ลูกศรเส้น Kanit แบบหน้า 80/85 */}
          <h1 className="-mt-[8px] -mb-[1px] text-[30px] leading-[44px] font-medium text-[#3e3e3e]">API Reference</h1>
        </div>
        <div className="flex gap-[8px] pt-[4px]">{/* แคปซูล 993-1157 · 1165-1395 · สูง 42 */}
          {[['API Document', 165], ['Download Postman File', 230]].map(([t, w]) => (
            <button key={t} type="button" disabled title="เอกสาร/ไฟล์ Postman เปิดจาก ZORT — จอนี้ไม่ดาวน์โหลดอะไร" style={{ width: w as number }}
              className="h-[42px] rounded-full border border-[#adb5bd] bg-[#f1f3f5] text-[16px] text-[#868e96] cursor-not-allowed">{t}</button>
          ))}
        </div>
      </div>
      <div className="mt-[22px] bg-white">{/* มุมเหลี่ยม ไม่มีขอบ ตาม ZORT */}
        <div role="tablist" className="flex gap-[4px] h-[47px] items-stretch">
          {แท็บ.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={เปิด === t} onClick={() => setเปิด(t)}
              className={`px-[16px] pt-[5px] text-[15.5px] border-b-[3px] ${เปิด === t ? 'border-[#4165ed] text-[#4165ed]' : 'border-transparent text-[#adb5bd]'}`}>{t}</button>
          ))}
        </div>
        {เปิด !== 'ทั่วไป' ? (
          <p className="px-[44px] pt-[39px] pb-[40px] text-[14px] text-[#868e96]">แท็บ {เปิด} ของ ZORT — ใช้ที่ ZORT (จอนี้ไม่ส่งคำขอทดสอบหรือตั้ง Webhook)</p>
        ) : (
          <div className="pl-[44px] pr-[40px] pt-[39px] pb-[21px]">
            {/* หัว Endpoint Url · ปุ่มปิดใช้งาน 1266-1369 y249-287 */}
            <div className="flex items-start justify-between h-[38px]">
              <div className="flex items-center h-[27px] mt-[2px]">
                <วงกลม><rect x="1.5" y="2.5" width="11" height="9" rx="1" /><path d="M1.5 5h11" /></วงกลม>
                <span className="ml-[12px] w-[126px] shrink-0 font-[Kanit,sans-serif] text-[20px] leading-[27px] font-medium text-[#3e3e3e]">Endpoint Url :</span>
                <จุด n={33} ระยะ={6.2} ขนาด={5.2} สูง={8} />
                <ไอคอนคัดลอก className="ml-[18px]" />
              </div>
              <ปุ่มเทา กว้าง={104}>
                <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M7 1v6" /><path d="M3.8 3.2a5 5 0 1 0 6.4 0" /></svg>
                ปิดใช้งาน
              </ปุ่มเทา>
            </div>
            <div className="mt-[33px] pl-[18px]">
              <แถวคีย์ ป้าย="storename" n={15} />
              <แถวคีย์ ป้าย="apikey" n={39} />
              <แถวคีย์ ป้าย="apisecret" n={39} />
            </div>
            {/* Request Limit y576 · คลังสินค้า y652 · ช่องทางการขาย y723 */}
            <div className="mt-[22px] flex items-center h-[27px]" title={เหตุจด}>
              <วงกลม><g transform="scale(0.5833)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11a8.1 8.1 0 0 1 15.5 -2m.5 -4v4h-4" /><path d="M20 13a8.1 8.1 0 0 1 -15.5 2m-.5 4v-4h4" /></g></วงกลม>
              <span className="ml-[17px] font-[Kanit,sans-serif] text-[20px] leading-[27px] font-medium text-[#3e3e3e]">Request Limit ต่อวัน : ดูที่ ZORT</span>
            </div>
            {([['คลังสินค้า/สาขา', 49], ['ช่องทางการขาย', 32]] as const).map(([ป้าย, mt]) => (
              <div key={ป้าย} className="flex items-start justify-between h-[39px]" style={{ marginTop: mt }}>
                <div className="flex items-center h-[27px]" title={เหตุจด}>
                  <วงกลม กว้าง={18} สูง={15}><path d="M1 14.4V4.2L9 0.8l8 3.4v10.2" /><path d="M4.5 14.4V8h5v6.4M4.5 11.2h10v3.2M4.5 14.4h10" /></วงกลม>
                  <span className="ml-[12px] font-[Kanit,sans-serif] text-[20px] leading-[27px] font-medium text-[#3e3e3e]">{ป้าย} : ทั้งหมด</span>
                </div>
                <ปุ่มเทา กว้าง={83}>{ไอคอนเฟือง}ตั้งค่า</ปุ่มเทา>
              </div>
            ))}
            {/* API Log 1336-1389 y799-812 — ไม่มีหน้า log ฝั่งเรา ⇒ ข้อความสีลิงก์ ไม่พาไปไหน */}
            <div className="mt-[34px] -mr-[19px] flex justify-end">
              <span aria-disabled="true" title="บันทึกการเรียก API ดูที่ ZORT" className="inline-flex items-center gap-[2px] h-[20px] text-[16px] text-[#337ab7] underline cursor-not-allowed">API Log
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
