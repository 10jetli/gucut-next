'use client'
// การเงิน → กระเป๋าเงิน → แก้ไขกระเป๋าเงิน — ผังตรง ZORT `/Fin/walletedit?&wid=…`
// 📏 วัด DOM ZORT 21 ธ.ค. 2569 (อ่านอย่างเดียว · ภาพเก็บนอกรีโป /root/priv/c6/z_we.png):
//    หัวจอ "แก้ไขกระเป๋าเงิน - <ชื่อ>" Kanit 30/500 y82 · การ์ดขาว y140 กว้างเต็ม ช่องใน 20 (ล่าง 24)
//    ป้ายซ้าย Boon 16 (ชื่อกระเป๋าเงิน/ประเภท 500 · การแสดงผล 400) กว้าง 171 · ช่องกรอก x421 300×40 ห่างแถว 60
//    ติ๊ก แสดงในรายการซื้อขาย / แสดงในหน้าสั่งซื้อและเซลเพจ (Boon 16/500 ห่าง 28) · ปุ่ม บันทึก 123×42 Kanit 16 y356
//
// 🔴 ZORT ไม่เปิด API กระเป๋าเงิน (ยิงตรวจ 15 ก.ย. 2569) ⇒ ไม่รู้ค่าเดิมของกระเป๋า (ช่องว่าง ไม่เดา) และบันทึกไม่ได้
//    ⇒ ปุ่มบันทึกปิด (opacity-50 + tooltip) · ไม่มี onSubmit · ไม่ยิง POST
//    ⇒ ตัวเลือก "ประเภท" ไม่ลอกรายการเดา — มีแต่ตัวว่าง จนกว่าจะอ่านรายการจริงของ ZORT ได้
import { useState } from 'react'
import { ปุ่มหลักปิด, เหตุไม่มีข้อมูล } from '@/components/zort/WalletZ'

const ป้าย = "block font-['Boon',sans-serif] text-[16px] leading-[23px] text-[#3e3e3e] w-[171px] shrink-0 pl-[15px] pr-[15px]"
const ช่อง = "w-[300px] max-w-full h-10 bg-white border border-[#adb5bd] rounded-[4px] px-3 text-[14px] text-[#3e3e3e] font-['Boon',sans-serif]"

export default function WalletEditPage() {
  const [ชื่อ, setชื่อ] = useState('')
  const [ในซื้อขาย, setในซื้อขาย] = useState(false)
  const [ในเซลเพจ, setในเซลเพจ] = useState(false)
  return (
    <div className="p-4 md:p-6">
      <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mb-[28px]">แก้ไขกระเป๋าเงิน</h1>
      <form className="bg-white pl-[5px] pr-5 pt-5 pb-6" onSubmit={(e) => e.preventDefault()} title={เหตุไม่มีข้อมูล}>
        <div className="flex flex-wrap items-start mb-5">
          <label htmlFor="wallet-name" className={`${ป้าย} font-medium`}>ชื่อกระเป๋าเงิน</label>
          <div className="pl-[15px]"><input id="wallet-name" value={ชื่อ} onChange={(e) => setชื่อ(e.target.value)} className={ช่อง} /></div>
        </div>
        <div className="flex flex-wrap items-start mb-5">
          <label htmlFor="wallet-type" className={`${ป้าย} font-medium`}>ประเภท</label>
          <div className="pl-[15px]">
            <select id="wallet-type" defaultValue="" className={ช่อง} title={`${เหตุไม่มีข้อมูล} — รายการประเภทตามจอ ZORT แต่ยังไม่รู้ว่ากระเป๋านี้เป็นประเภทไหน`}>
              <option value="">ยังไม่มีข้อมูล</option>
              {/* ตัวเลือกประเภทของ ZORT /Fin/walletedit (ส้มอ่าน <select> จริง 21 ธ.ค. 2569) — เลือกดูได้ บันทึกยังปิด */}
              {['ไม่ระบุ', 'เงินสด', 'บัญชีธนาคาร', 'E-Wallet', 'พร้อมเพย์'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-start">
          <span className={`${ป้าย} font-normal`}>การแสดงผล</span>
          <div className="pl-[15px]">
            <label className="flex items-center gap-[4px] font-['Boon',sans-serif] text-[16px] leading-[24px] font-medium text-[#3e3e3e] h-6 mb-1">
              <input type="checkbox" checked={ในซื้อขาย} onChange={(e) => setในซื้อขาย(e.target.checked)} className="w-[13px] h-[13px]" />
              แสดงในรายการซื้อขาย
            </label>
            <label className="flex items-center gap-[4px] font-['Boon',sans-serif] text-[16px] leading-[24px] font-medium text-[#3e3e3e] h-6">
              <input type="checkbox" checked={ในเซลเพจ} onChange={(e) => setในเซลเพจ(e.target.checked)} className="w-[13px] h-[13px]" />
              แสดงในหน้าสั่งซื้อและเซลเพจ
            </label>
            <div className="mt-6">
              <ปุ่มหลักปิด className="w-[123px] h-[42px] px-[30px]">บันทึก</ปุ่มหลักปิด>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
