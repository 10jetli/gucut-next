'use client'
// ตั้งค่า → เชื่อมต่อบริการอื่น → PEAK — ผังจาก ZORT `/Integration/EditAccounting` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/ieac.png)
// ผัง ZORT: ‹ กลับ · หัว "ตั้งค่า PEAK" + โลโก้ · การ์ดมีแท็บ (ทั่วไป · โอนเงินเข้าบัญชีขายสินค้า · โอนเงินเข้าบัญชีซื้อสินค้า · จับคู่ Mapping ข้อมูล · การส่งข้อมูล)
//   แท็บทั่วไป: "การอัพเดทข้อมูลเอกสารอัตโนมัติ" วิทยุ 4 ตัว · "กำหนดหมายเลขรายการโดย" ZORT/PEAK · ปุ่มบันทึก
// 🔴 ZORT ไม่เปิดข้อมูลการตั้งค่าการเชื่อมต่อทาง API (CEO ใบ 1206-010625 · Integration = 404 ทุกเส้น)
//    ⇒ ไม่เลือกตัวเลือกใด (ไม่เดา) · ทุกช่องปิด + บอกเหตุบนจอ · สะพาน PEAK ของระบบเราเป็นคนละเรื่อง (ไม่เอามาใส่แทน)
import { useState } from 'react'
import Link from 'next/link'

const เหตุ = 'ZORT ไม่เปิดข้อมูลการตั้งค่าการเชื่อมต่อทาง API — ดูที่ ZORT · จอนี้ไม่ส่งอะไรเข้า ZORT'
const แท็บ = ['ทั่วไป', 'โอนเงินเข้าบัญชีขายสินค้า', 'โอนเงินเข้าบัญชีซื้อสินค้า', 'จับคู่ Mapping ข้อมูล', 'การส่งข้อมูล'] as const

function วิทยุ({ ป้าย }: { ป้าย: string }) {
  return (
    <label className="flex items-center gap-[10px] h-[27px] text-[14px] text-[#3e3e3e] cursor-not-allowed" title={เหตุ}>
      <input type="radio" disabled className="w-[13px] h-[13px]" />{ป้าย}
    </label>
  )
}

export default function PeakSettings() {
  const [เปิด, setเปิด] = useState<(typeof แท็บ)[number]>('ทั่วไป')
  return (
    <div className="pt-[22px] pl-[24px] pr-[30px] pb-10" title={เหตุ}>
      <Link href="/settings/connections" className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-semibold text-[#3e3e3e] mt-[1px]">ตั้งค่า PEAK</h1>
        {/* เห็นเสมอ: เหตุที่ไม่มีตัวเลือกถูกเลือก */}
        <p className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">ไม่มีตัวเลือกถูกเลือก = ไม่รู้ค่าที่ตั้งไว้ (ไม่ใช่ว่าไม่ได้ตั้ง)</span></p>
      </div>
      <div className="mt-[14px] bg-white rounded-[6px]">
        <div className="flex flex-wrap border-b border-[#e9ecef] px-[20px]">
          {แท็บ.map((t) => (
            <button key={t} type="button" onClick={() => setเปิด(t)}
              className={`h-[44px] px-[14px] text-[14px] border-b-2 ${เปิด === t ? 'border-[#4165ed] text-[#4165ed]' : 'border-transparent text-[#868e96]'}`}>{t}</button>
          ))}
        </div>
        {เปิด !== 'ทั่วไป' ? (
          <p className="px-[20px] py-10 text-[13px] text-[#868e96]">แท็บ{เปิด}ของ ZORT — —  ({เหตุ})</p>
        ) : (
          <div className="px-[20px] pt-[20px] pb-[24px]">
            <p className="text-[18px] font-semibold text-[#3e3e3e] mb-[8px]">การอัพเดทข้อมูลเอกสารอัตโนมัติ</p>
            {['ไม่มีการอัพเดท', 'อัพเดทข้อมูลขายไปยัง PEAK', 'อัพเดทข้อมูลซื้อไปยัง PEAK', 'อัพเดทข้อมูลขายและซื้อไปยัง PEAK'].map((t) => <วิทยุ key={t} ป้าย={t} />)}
            <p className="text-[18px] font-semibold text-[#3e3e3e] mt-[24px] mb-[8px]">กำหนดหมายเลขรายการโดย</p>
            {['ZORT', 'PEAK'].map((t) => <วิทยุ key={t} ป้าย={t} />)}
            <button type="button" disabled title={เหตุ} className="mt-[16px] w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        )}
      </div>
    </div>
  )
}
