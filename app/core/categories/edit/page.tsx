'use client'
// สินค้า → หมวดหมู่ → แก้ไขหมวดหมู่ — ผังจาก ZORT `/Product/EditCategory` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/ecat.png)
// ผัง ZORT: หัว "แก้ไขหมวดหมู่" (ไม่มีลิงก์กลับ) · การ์ดเต็มกว้าง: ป้าย "ชื่อหมวดหมู่*" x250 · ช่อง x420 กว้าง 482 · ปุ่มบันทึกแคปซูลใต้ช่อง
// 🔴 หมวดหมู่เป็นของ ZORT — แก้ชื่อต้องเขียนกลับ ZORT ซึ่งระบบเรายังไม่ทำ (ZORT ดูอย่างเดียว) ⇒ ช่อง/ปุ่มปิด + เตือนเห็นเสมอ
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const เหตุ = 'หมวดหมู่เป็นของ ZORT — แก้ชื่อจากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'

function เนื้อ() {
  const ชื่อ = useSearchParams().get('name') ?? ''
  /* ตรวจ 00:43 P3: ตรวจกับรายชื่อหมวดจริงก่อน — ชื่อพิมพ์ผิด/หมวดที่ถูกลบต้องไม่ดูเหมือนมีจริง
     true = พบ · false = ไม่พบ · null = ตรวจไม่ได้ · undefined = กำลังตรวจ */
  const [พบ, setพบ] = useState<boolean | null | undefined>(undefined)
  useEffect(() => {
    setพบ(undefined) /* ตรวจ 01:08 P3: เปลี่ยนชื่อแล้วล้างผลเก่าก่อน */
    if (!ชื่อ) { setพบ(false); return }
    let dead = false
    fetch('/api/web/core?list=categories').then((r) => r.json()).then((j) => {
      if (dead) return
      setพบ(Array.isArray(j?.rows) ? j.rows.some((r: { name?: string }) => r?.name === ชื่อ) : null)
    }).catch(() => { if (!dead) setพบ(null) })
    return () => { dead = true }
  }, [ชื่อ])
  return (
    <div className="pt-[22px] pl-[24px] pb-[28px]" title={เหตุ}>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[2px]">แก้ไขหมวดหมู่</h1>{/* DOM ZORT 6 ธ.ค.: หัว y82 · การ์ด y140 · ป้าย x235 · ช่อง x421 y160 · ปุ่ม y220 */}
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        {/* โซนเตือนรายหน้า: ต่างโดยตั้งใจ (กติกาคำเตือนต้องเห็นเสมอ) · อนุมัติ CEO ใบ 1206-044137 · 6 ธ.ค. 2569 · กรอบ = กล่องจริงของบรรทัด · ถอดพร้อมคำเตือนเมื่อหน้านี้แก้ได้จริง (ตรวจ 05:06: รายละเอียดย้ายจาก DOM มาไว้คอมเมนต์) */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (CEO 1206-044137)" className="text-[12px] text-amber-800">⚠️ {เหตุ}</p>
      </div>
      {พบ === false && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบหมวด “{ชื่อ || '—'}” ในรายการหมวดหมู่ — อาจพิมพ์ผิดหรือถูกลบ/เปลี่ยนชื่อแล้ว</p>}
      {พบ === null && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ตรวจรายชื่อหมวดไม่ได้ — ยังยืนยันไม่ได้ว่าหมวด “{ชื่อ}” มีอยู่จริง</p>}
      <div className="mt-[28px] bg-white rounded-[6px] pl-[5px] pr-6 pt-[20px] pb-[22px]">
        <div className="flex items-start">
          <span className="w-[186px] shrink-0 pt-0 text-[16px] leading-[23px] font-medium text-[#3e3e3e]">ชื่อหมวดหมู่<span className="text-red-500">*</span></span>
          <div className="w-full max-w-[482px]">
            <input disabled readOnly value={พบ ? ชื่อ : ''} placeholder="—" title={เหตุ} className="w-full h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] cursor-not-allowed" />
            <button type="button" disabled title={เหตุ} className="mt-[20px] w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        </div>
      </div>
      {ชื่อ && <p className="zort-note mt-3 text-[12.5px]"><Link href={`/core/categories/detail?name=${encodeURIComponent(ชื่อ)}`} className="text-[#337ab7] hover:underline">‹ กลับไปรายละเอียดหมวด {ชื่อ}</Link></p>}
    </div>
  )
}

export default function EditCategory() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
