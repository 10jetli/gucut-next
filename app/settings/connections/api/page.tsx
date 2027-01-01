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
import ไอคอนZ from '@/components/zort/ZortIcon'

const เหตุคีย์ = 'คีย์และโทเคนของร้านไม่แสดงบนจอนี้โดยตั้งใจ — ดู/จัดการที่ ZORT เท่านั้น'
const เหตุปุ่ม = 'จอนี้ดูอย่างเดียว — ปุ่มนี้ปิดไว้ ไม่ส่งอะไรเข้า ZORT'
const เหตุคัดลอก = 'จอนี้ไม่มีการคัดลอกคีย์'
const เหตุจด = 'ค่าที่จดจากจอ ZORT (ไม่ได้ดึงสด) — ค่าล่าสุดดูที่ ZORT'
const แท็บ = ['ทั่วไป', 'Test Tool', 'Webhook'] as const

/** จุดปิดคีย์ — ลายพื้นหลัง ไม่ใช่ตัวอักษร (จำนวนจุดตายตัว ไม่สัมพันธ์กับความยาวคีย์จริง) */
function จุด({ n, ระยะ, ขนาด, สูง }: { n: number; ระยะ: number; ขนาด: number; สูง: number }) {
  /* 1 ม.ค. c19 แถว 79 (ส้ม 723125e7): เดิมเป็นลายพื้นหลัง radial-gradient ทำซ้ำ — Chrome ปัดขนาดช่องลายเป็นจำนวนเต็ม ⇒ จุดท้ายแถวโดนตัดจางเป็นเงา
     ⇒ วาดทีละจุดเป็น span กลมวางตำแหน่งจริง (ยังไม่มีตัวอักษรคีย์ใน DOM เหมือนเดิม · จำนวนจุดตายตัว) */
  return (
    <span aria-label="ซ่อนไว้" title={เหตุคีย์} className="relative inline-block shrink-0 select-none" style={{ width: n * ระยะ, height: สูง }}>
      {Array.from({ length: n }, (_, i) => <span key={i} className="absolute rounded-full bg-[#3e3e3e]" style={{ left: i * ระยะ, top: (สูง - ขนาด) / 2, width: ขนาด, height: ขนาด }} />)}
    </span>
  )
}

function ไอคอนคัดลอก({ className = '', ชิด }: { className?: string; ชิด?: number }) {
  return (
    <svg aria-hidden width="12" height="15" viewBox="0 0 12 15" className={`shrink-0 ${className}`} style={ชิด === undefined ? undefined : { marginLeft: ชิด }}>
      <title>{เหตุคัดลอก}</title>
      <rect x="3.5" y="0.5" width="8" height="10" rx="1.5" fill="none" stroke="#989fa6" />
      <rect x="0.5" y="4.5" width="8" height="10" rx="1.5" fill="#fff" stroke="#989fa6" />{/* 1 ม.ค. c19 แถว 79: เส้นสีตามภาพ s1400/z79 (#989fa6 · เดิม #c3c8cd จางกว่า) */}
    </svg>
  )
}

/** ไอคอนวงกลมฟ้าอ่อน 27px หน้าหัวแถว (x259-285) · 1 ม.ค. c11 แถว 79 (ส้ม a2eff12a): ลายในวงใช้ชุดวาดเองที่ทีมมีอยู่ ความหมายใกล้ ZORT ไม่ลอกลาย
 *  Request Limit = ลูกศรหมุน (ชุดเดียวกับ ⟳ การ์ด CategoryMovesZ/WarehouseDetailZ) · คลังสินค้า/สาขา + ช่องทางการขาย = ▦คลัง ของ ZortIcon */
function วงกลม({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden className="w-[27px] h-[27px] shrink-0 rounded-full bg-[#d0daff] text-[#5b7aef] flex items-center justify-center">
      {children}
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

/* 1 ม.ค. c11 แถว 79 (ส้ม a2eff12a · กติกาคุณ1 ห้ามลอกลาย ZORT): เฟืองชุดวาดเองที่ทีมใช้อยู่แล้ว (หัวตอน "ตั้งค่าอื่นๆ" /core/settings-profile) */
const ไอคอนเฟือง = (
  <svg aria-hidden width="14" height="14" viewBox="0 0 15 15" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"><path d="M6.4 1h2.2l.4 1.8 1.2.6 1.6-1 1.5 1.5-1 1.6.6 1.2 1.8.4v2.2l-1.8.4-.6 1.2 1 1.6-1.5 1.5-1.6-1-1.2.6-.4 1.8H6.4L6 12.6l-1.2-.6-1.6 1-1.5-1.5 1-1.6-.6-1.2L.3 8.3V6.1l1.8-.4.6-1.2-1-1.6 1.5-1.5 1.6 1L6 1.8z" /><circle cx="7.5" cy="7.2" r="2.2" /></svg>
)

/** ป้ายคีย์ + จุด + ไอคอนคัดลอก — แถวละ 78px (ป้าย y326 · จุด y361 · ป้ายถัดไป y404) */
/* 1 ม.ค. c19 แถว 79: จุดเพิ่มเป็น 16/40 (ยาวขึ้น 1 ช่อง 8.79px) ⇒ ระยะไอคอนคัดลอก 24→13 ให้ขอบขวาไอคอนตรงภาพ z79 (x445/656) */
function แถวคีย์({ ป้าย, n, ชิด = 13 }: { ป้าย: string; n: number; ชิด?: number }) {
  return (
    <div className="h-[78px]">
      {/* วัด3 r9: ป้าย ZORT กว้างกว่า ~13% (apikey 44 vs 39px) และต่ำกว่า 2px ⇒ 16px + pt 2 · จุดลง 2px เล็กลง */}
      <p className="pt-[2px] h-[23px] leading-[21px] text-[16px] text-[#3e3e3e]">{ป้าย}</p>
      <div className="mt-[13px] h-[14px] flex items-center pl-[3px]">{/* 1 ม.ค. c19 แถว 79: ภาพ z79 จุด 16/40 เริ่ม x280 (เดิม 15/39 ลายพื้นหลังตัดจุดท้ายจาง) */}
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
                <วงกลม><ไอคอนZ k="กรอบรายการ" size={17} /></วงกลม>{/* 1 ม.ค. c19 แถว 79: เดิม rect/path ไม่มี svg ห่อ ⇒ วงเปล่า · ใช้ชุดไอคอนทีม (ไม่ลอกลาย ZORT) */}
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
              <แถวคีย์ ป้าย="storename" n={16} />
              <แถวคีย์ ป้าย="apikey" n={40} />
              <แถวคีย์ ป้าย="apisecret" n={40} />
            </div>
            {/* Request Limit y576 · คลังสินค้า y652 · ช่องทางการขาย y723 */}
            <div className="mt-[22px] flex items-center h-[27px]" title={เหตุจด}>
              <วงกลม><svg width="15" height="13" viewBox="0 0 17 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M14.5 5.5A6 6 0 0 0 3.3 4M2.5 8.5A6 6 0 0 0 13.7 10" /><path d="M14.8 1.8v3.9h-3.9M2.2 12.2V8.3h3.9" /></svg></วงกลม>
              <span className="ml-[17px] font-[Kanit,sans-serif] text-[20px] leading-[27px] font-medium text-[#3e3e3e]">Request Limit ต่อวัน : ดูที่ ZORT</span>
            </div>
            {([['คลังสินค้า/สาขา', 49], ['ช่องทางการขาย', 32]] as const).map(([ป้าย, mt]) => (
              <div key={ป้าย} className="flex items-start justify-between h-[39px]" style={{ marginTop: mt }}>
                <div className="flex items-center h-[27px]" title={เหตุจด}>
                  <วงกลม><ไอคอนZ k="▦คลัง" size={17} /></วงกลม>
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
