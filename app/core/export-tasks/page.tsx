'use client'
// การจัดการ Task — ผังจาก ZORT `/excels/viewallexport` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/vae.png)
// ผัง ZORT: หัว "การจัดการ Task" (ไม่มีลิงก์กลับ) · การ์ดตารางเต็มกว้าง: วันที่ · ประเภท · ไฟล์ · สถานะ · (ปุ่ม ดูรายละเอียด/ดาวน์โหลด) · แบ่งหน้า
// 🔴 CEO ใบ 1206-014721: ZORT ไม่เปิดรายการงาน export ทาง API (กวาด Excel/Export/Task/Job/File/Report/Label = 404 ทุกเส้น)
//    ⇒ ตารางว่าง หัวคอลัมน์ครบ + แบ่งหน้าแบบ ZORT + บอกเหตุบนจอ · **ห้ามเอางาน export ของระบบเราใส่แทน**
const เหตุ = 'ZORT ไม่เปิดรายการงาน (Task) ทาง API — ดูที่ ZORT'

export default function ExportTasks() {
  return (
    <div className="pt-[22px] pl-[24px] pr-[30px] pb-10">
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[36px] font-semibold text-[#3e3e3e] mt-[44px]">การจัดการ Task</h1>
        {/* เห็นเสมอ: เหตุที่ตารางว่าง */}
        <p className="text-[12px] text-amber-800 pb-1.5">⚠️ {เหตุ}</p>
      </div>
      <div className="mt-[14px] bg-white rounded-[6px] overflow-x-auto">
        <table className="w-full min-w-[900px] text-[14px] text-[#3e3e3e]">
          <thead><tr className="h-[40px] text-left font-semibold border-b border-[#e9ecef]">
            <th className="w-[260px] pl-[12px]">วันที่</th><th className="w-[380px]">ประเภท</th><th className="w-[130px]">ไฟล์</th><th className="w-[200px]">สถานะ</th><th aria-hidden />
          </tr></thead>
          <tbody>
            <tr className="h-[48px]"><td colSpan={5} className="text-center text-[#868e96]" title={เหตุ}>— ({เหตุ})</td></tr>
          </tbody>
        </table>
      </div>
      <div className="mt-[10px] flex items-center gap-[6px]" aria-label="แบ่งหน้า">
        <span className="w-[24px] h-[24px] inline-flex items-center justify-center border border-[#adb5bd] rounded-[3px] text-[12px] text-[#3e3e3e] bg-[#e9ecef]">1</span>
      </div>
    </div>
  )
}
