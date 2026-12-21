'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → API — ผังจาก ZORT `/Integration/ApiReference`
// ⚠️ ภาพ ZORT ถูกลบแล้ว (apir.png มีคีย์ร้าน · handoff 6 ธ.ค. 01:18 คุณส้ม) ⇒ ทำจากบันทึกผังอย่างเดียว ห้ามเปิดหน้าจริงถ่ายใหม่
// ผังที่จด: แท็บ ทั่วไป/Test Tool/Webhook · การ์ด Endpoint Url (+ storename/apikey/apisecret + ปุ่มรีเซ็ต) · Request Limit ต่อวัน 50,000
//   · คลังสินค้า/สาขา: ทั้งหมด · ช่องทางการขาย: ทั้งหมด · ปุ่ม API Document / Download Postman File
// 🔴 CEO 21 ธ.ค.: ช่องคีย์/โทเคนทุกช่องเป็นข้อความคงที่ "•••••• (ซ่อนไว้)" · ห้ามดึง/อ่าน/แสดงคีย์จริงจากที่ไหน
//    · ไม่มีปุ่มคัดลอก ไม่มีปุ่มแสดงคีย์ · ปุ่มสร้างคีย์ใหม่ = ปุ่มจาง + tooltip · หน้านี้ไม่ยิงคำขอใด ๆ
import { useState } from 'react'
import Link from 'next/link'

const ซ่อน = '•••••• (ซ่อนไว้)'
const เหตุคีย์ = 'คีย์และโทเคนของร้านไม่แสดงบนจอนี้โดยตั้งใจ — ดู/จัดการที่ ZORT เท่านั้น'
const เหตุปุ่ม = 'สร้าง/รีเซ็ตคีย์ทำที่ ZORT — จอนี้ไม่ส่งอะไรเข้า ZORT'
const เหตุจด = 'ค่าที่จดจากจอ ZORT 6 ธ.ค. 2569 (ไม่ได้ดึงสด) — ค่าล่าสุดดูที่ ZORT'
// ที่อยู่ API สาธารณะของ ZORT (เอกสารทางการ · ใช้อยู่แล้วใน lib ของเรา) — ไม่ใช่ความลับ
const ENDPOINT = 'https://open-api.zortout.com/v4'
const แท็บ = ['ทั่วไป', 'Test Tool', 'Webhook'] as const

function แถว({ ป้าย, ค่า, title, ซ่อนค่า }: { ป้าย: string; ค่า: string; title?: string; ซ่อนค่า?: boolean }) {
  return (
    <div className="flex items-center min-h-[42px] text-[16px] text-[#3e3e3e]">
      <span className="w-[200px] shrink-0 font-medium">{ป้าย}</span>
      <span className={`flex-1 h-[38px] leading-[38px] px-[12px] border border-[#dee2e6] rounded-[4px] bg-[#e9ecef] truncate ${ซ่อนค่า ? 'text-[#868e96] select-none' : ''}`} title={title}>{ค่า}</span>
    </div>
  )
}

export default function ApiReference() {
  const [เปิด, setเปิด] = useState<(typeof แท็บ)[number]>('ทั่วไป')
  return (
    <div className="pt-[22px] pl-[24px] pr-[24px] pb-[58px]">{/* ระยะขอบเดียวกับหน้า PEAK (/Integration/EditAccounting) */}
      <Link href="/settings/connections" className="inline-flex items-center gap-[6px] text-[14px] text-[#337ab7] hover:underline"><span>‹</span><span>กลับ</span></Link>
      <div className="flex flex-wrap items-center gap-x-4 mt-[2px] -mb-[1px]">
        <h1 className="text-[30px] leading-[44px] font-semibold text-[#3e3e3e]">API Reference</h1>
        <p className="text-[12px] text-amber-800">🔒 {เหตุคีย์}</p>
      </div>
      <div className="mt-[25px] bg-white rounded-[6px]">
        <div className="flex gap-[34px] px-[17px] border-b border-[#e9ecef] h-[46px] items-end font-[Kanit,sans-serif] text-[16px]">
          {แท็บ.map((t) => (
            <button key={t} type="button" onClick={() => setเปิด(t)}
              className={เปิด === t ? 'pb-[10px] border-b-[3px] border-[#4165ed] text-[#4165ed] -mb-px' : 'pb-[12px] text-[#adb5bd]'}>{t}</button>
          ))}
        </div>
        {เปิด !== 'ทั่วไป' ? (
          <p className="px-[20px] py-10 text-[13px] text-[#868e96]">แท็บ {เปิด} ของ ZORT — ใช้ที่ ZORT (จอนี้ไม่ส่งคำขอทดสอบหรือตั้ง Webhook)</p>
        ) : (
          <div className="px-[20px] pt-[16px] pb-[22px] space-y-[29px]">
            <div>
              <div className="flex items-center justify-between mb-[13px]">
                <p className="font-[Kanit,sans-serif] text-[20px] leading-[30px] font-normal text-[#3e3e3e]">Endpoint Url</p>
                <button type="button" disabled title={เหตุปุ่ม} className="h-[38px] px-[16px] rounded-full bg-[#4165ed] text-white text-[14px] opacity-50 cursor-not-allowed">รีเซ็ตคีย์ / สร้างคีย์ใหม่</button>
              </div>
              <div className="space-y-[8px] max-w-[900px]">
                <แถว ป้าย="Endpoint Url" ค่า={ENDPOINT} />
                <แถว ป้าย="storename" ค่า={ซ่อน} title={เหตุคีย์} ซ่อนค่า />
                <แถว ป้าย="apikey" ค่า={ซ่อน} title={เหตุคีย์} ซ่อนค่า />
                <แถว ป้าย="apisecret" ค่า={ซ่อน} title={เหตุคีย์} ซ่อนค่า />
              </div>
            </div>
            <div className="space-y-[8px] max-w-[900px]">
              <แถว ป้าย="Request Limit ต่อวัน" ค่า="50,000" title={เหตุจด} />
              <แถว ป้าย="คลังสินค้า/สาขา" ค่า="ทั้งหมด" title={เหตุจด} />
              <แถว ป้าย="ช่องทางการขาย" ค่า="ทั้งหมด" title={เหตุจด} />
            </div>
            <div className="flex flex-wrap gap-[12px]">
              {['API Document', 'Download Postman File'].map((t) => (
                <button key={t} type="button" disabled title="เอกสาร/ไฟล์ Postman เปิดจาก ZORT — จอนี้ไม่ดาวน์โหลดอะไร" className="h-[42px] px-[20px] rounded-full border border-[#4165ed] bg-white text-[#4165ed] text-[16px] opacity-50 cursor-not-allowed">{t}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
