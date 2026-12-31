'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → PEAK — ผังจาก ZORT `/Integration/EditAccounting` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/ieac.png)
// ผัง ZORT: ‹ กลับ · หัว "ตั้งค่า PEAK" + โลโก้ · การ์ดมีแท็บ (ทั่วไป · โอนเงินเข้าบัญชีขายสินค้า · โอนเงินเข้าบัญชีซื้อสินค้า · จับคู่ Mapping ข้อมูล · การส่งข้อมูล)
//   แท็บทั่วไป: "การอัพเดทข้อมูลเอกสารอัตโนมัติ" วิทยุ 4 ตัว · "กำหนดหมายเลขรายการโดย" ZORT/PEAK · ปุ่มบันทึก
// 🔴 ZORT ไม่เปิดข้อมูลการตั้งค่าการเชื่อมต่อทาง API (CEO ใบ 1206-010625 · Integration = 404 ทุกเส้น)
//    ⇒ ไม่เลือกตัวเลือกใด (ไม่เดา) · ทุกช่องปิด + บอกเหตุบนจอ · สะพาน PEAK ของระบบเราเป็นคนละเรื่อง (ไม่เอามาใส่แทน)
import PeakMark from "@/components/zort/PeakMark"
import { useState } from 'react'
import Link from 'next/link'

const เหตุ = 'ZORT ไม่เปิดข้อมูลการตั้งค่าการเชื่อมต่อทาง API — ดูที่ ZORT · จอนี้ไม่ส่งอะไรเข้า ZORT'
const แท็บ = ['ทั่วไป', 'ใบเสร็จรับเงินและรายจ่าย', 'ใบแจ้งหนี้และบันทึกรายจ่าย', 'รายการถูก Masking ข้อมูล', 'การส่งข้อมูล'] as const

function วิทยุ({ ป้าย, ล่าง1 }: { ป้าย: string; ล่าง1?: boolean }) {
  return (
    <label className={`${ล่าง1 ? 'relative top-[1px] ' : ''}flex items-center gap-[12px] h-[27.5px] text-[16px] font-medium text-[#3e3e3e] cursor-not-allowed`} title={เหตุ}>{/* 9 ธ.ค. ภาพคู่ 11:21: ป้ายตัวเลือก ZORT ใหญ่กว่า */}
      <input type="radio" disabled className="appearance-none w-[13px] h-[13px] rounded-full border border-[#767676] bg-white relative top-[-0.5px]" />{ป้าย}
    </label>
  )
}

export default function PeakSettings() {
  const [เปิด, setเปิด] = useState<(typeof แท็บ)[number]>('ทั่วไป')
  return (
    <div className="pt-[22px] pl-[24px] pr-[24px] pb-[58px]" title={เหตุ}>{/* ภาพ ZORT 19 ธ.ค. 15:3x (อ่านอย่างเดียว): การ์ดจบขวา x1410 ⇒ เว้นขวา 24 · แท็บแรกเริ่ม x247 */}
      {/* 9 ธ.ค. ภาพ ZORT /Integration/EditAccounting (20261206/iea.png): แท็บ/ตัวเลือกชุดใหม่ของ ZORT · ระยะเดียวกับหน้า DetailAccounting */}
      <Link href="/settings/connections/detail?group=accounting&name=PEAK" className="relative top-[3px] left-[-2px] inline-flex items-center gap-1 font-['Kanit',sans-serif] text-[14px] leading-[20px] text-[#337ab7] hover:underline"><svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true" className="mr-[3px]"><path d="M6.5 1 1.5 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>กลับ</Link>{/* 27 ธ.ค. t5: ลูกศร/ตัวอักษรแบบหน้า 81 (ภาพ ZORT ea_z ตรงกัน) · 29 ธ.ค. c2: ภาพใหม่ z2812c/z85 ลูกศรเริ่ม x244 (เรา 246) ⇒ ซ้าย 2 */}
      <div className="flex flex-wrap items-center gap-x-4 mt-[2px] -mb-[1px]">
        <h1 className="text-[30px] leading-[44px] font-medium text-[#3e3e3e]">ตั้งค่า PEAK</h1>
          <PeakMark className="relative top-[3px] -ml-[10px]" />
        {/* เห็นเสมอ: เหตุที่ไม่มีตัวเลือกถูกเลือก · ตรวจ5: ย่อเหลือป้ายสั้นแบบหน้า DetailPermissionMessenger — ข้อความเต็มอยู่ใน title */}
        <p className="text-[12px] text-amber-800" title={`${เหตุ} · ไม่มีตัวเลือกถูกเลือก = ไม่รู้ค่าที่ตั้งไว้ (ไม่ใช่ว่าไม่ได้ตั้ง)`}>⚠️ ค่าอยู่ที่ ZORT</p>
      </div>
      <div className="mt-[25px] bg-white rounded-[6px]">
        <div className="flex gap-[4px] h-[47px] items-end font-[Kanit,sans-serif] text-[16px] tracking-[-0.12px]">{/* 1 ม.ค. c2 (ภาพ z2812c/z85): ข้อความแท็บ ZORT เริ่ม x314/510/718/925 (เรา 312/508/716/923) ⇒ ช่องห่าง 2→4 · ข้อความแท็บ ZORT แคบกว่าเรา ~2% (159 vs 162) ⇒ ชิดตัวอักษร -0.12px */}
          {แท็บ.map((t) => (
            <button key={t} type="button" onClick={() => setเปิด(t)}
              className={เปิด === t ? 'px-[16px] pb-[9px] border-b-[3px] border-[#4165ed] text-[#4165ed]' : 'px-[16px] pb-[11px] text-[#adb5bd]'}>{t}</button>
          ))}
        </div>
        {เปิด !== 'ทั่วไป' ? (
          <p className="px-[20px] py-10 text-[13px] text-[#868e96]">แท็บ{เปิด}ของ ZORT — —  ({เหตุ})</p>
        ) : (
          <div className="px-[20px] pt-[15px] pb-[24px] space-y-[29px]">
            {/* 20 ธ.ค. ภาพ ZORT ea_z: หัวข้อในการ์ด = Kanit 20/400 (หมึกกว้าง 264 สูง 20 · ทดลองวาดเทียบ: Kanit20/400 ต่าง 692 จุด · Boon22/500 เดิม 2247) · บรรทัด 30 + ล่าง 13 = สูงเท่าเดิม 43 หมึกเริ่ม y242 เท่าเดิม */}
            <div>
              <p className="font-[Kanit,sans-serif] text-[20px] leading-[30px] font-medium text-[#3e3e3e] mb-[13px]">การอัพเดทข้อมูลเอกสารอัตโนมัติ</p>
              {['ไม่มีการอัพเดท', 'อัพเดทข้อมูลรายวันไป PEAK', 'อัพเดทข้อมูลรายเดือนไป PEAK', 'อัพเดทข้อมูลรายชั่วโมงไป PEAK'].map((t, i) => <วิทยุ key={t} ป้าย={t} ล่าง1={i === 3} />)}{/* 1 ม.ค. c2: ตัวเลือกที่ 4 ของ ZORT ข้อความ y369 (เรา 368 · สูงแถว 27.5 ปัดลง) ⇒ ลง 1px */}
            </div>
            <div className="!mt-[32px]">
              <p className="font-[Kanit,sans-serif] text-[20px] leading-[30px] font-medium text-[#3e3e3e] mb-[14px]">กำหนดหมายเลขรายการโดย</p>
              {['ZORT', 'PEAK'].map((t) => <วิทยุ key={t} ป้าย={t} />)}
            </div>
            <button type="button" disabled title={เหตุ} className="!mt-[23px] block w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        )}
      </div>
    </div>
  )
}
