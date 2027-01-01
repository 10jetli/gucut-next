'use client'
// การจัดการ Task — ผังจาก ZORT `/excels/viewallexport` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/vae.png)
// ผัง ZORT: หัว "การจัดการ Task" (ไม่มีลิงก์กลับ) · การ์ดตารางเต็มกว้าง: วันที่ · ประเภท · ไฟล์ · สถานะ · (ปุ่ม ดูรายละเอียด/ดาวน์โหลด) · แบ่งหน้า
// 🔴 CEO ใบ 1206-014721: ZORT ไม่เปิดรายการงาน export ทาง API (กวาด Excel/Export/Task/Job/File/Report/Label = 404 ทุกเส้น)
//    ⇒ ตารางว่าง หัวคอลัมน์ครบ + แบ่งหน้าแบบ ZORT + บอกเหตุบนจอ · **ห้ามเอางาน export ของระบบเราใส่แทน**
const เหตุ = 'ZORT ไม่เปิดรายการงาน (Task) ทาง API — ดูที่ ZORT'

// พิกัดวัดจากภาพ ZORT 1440 (20261206/vae.png · 1 px ภาพ = 1 px CSS): การ์ด x230–1410 บน 140 · หัวตาราง 44 พื้น #e8ecef
//   แถว 48 สลับ ขาว/#f8f9fa ไม่มีเส้นคั่น · คอลัมน์ วันที่ 261 · ประเภท 368 · ไฟล์ 145 · สถานะ (ข้อความหัว x+8)
//   แบ่งหน้า ห่างการ์ด 20 · กล่อง 25×28 (ภาพ zc1d/z115) ขอบ #adb5bd พื้นหน้าที่เลือก #dee2e6
export default function ExportTasks() {
  return (
    <div className="pt-[22px] pl-[24px] pr-[25px] pb-[52px]">{/* 1 ม.ค. c14 แถว 115 (ภาพ s0745/z115 ไม่มีแถบเลื่อน): การ์ด ZORT x230–1410 ของเรา 1396 ⇒ ขวา 39→25 · เดิม: ขวา 39 ⇒ การ์ดจบ x1395 ตามภาพ ZORT z115 (28 ธ.ค.) · ล่าง 52 (c19 31 ธ.ค.): ภาพ dep0720/z115 ขอบล่างแบ่งหน้า→บรรทัดแรกท้ายหน้า 89px ของเรา 77 ⇒ +12 */}
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[2px]" title={เหตุ}>การจัดการ Task</h1>
        {/* ZORT ไม่มีข้อความข้างหัว (ภาพ vae) ⇒ เหตุที่ตารางว่างย้ายไปเป็น title ของหัว · แถวว่างในตารางยังบอก "ดูรายการ Task ที่ ZORT" ให้เห็นเสมอ (ซ่อน ไม่ใช่ลบ) */}
      </div>
      <div className="mt-[28px] bg-white shadow-[0_3px_6px_#4165ed1a] overflow-x-auto">{/* การ์ดบน 140 = 58+22+32+28 · เงาการ์ดแบบ ZORT หน้าอื่น (ภาพ zc1d/z115: เงาฟ้า ข้างละ 6 บน 3 ล่าง 9) */}
        <table className="w-full min-w-[900px] text-[14px] text-[#3e3e3e]">
          <thead className="bg-[#e8ecef]"><tr className="h-[44px] text-left [&>th]:font-normal [&>th]:font-['Kanit','Boon',sans-serif] [&>th]:text-[14px] [&>th]:pl-[8px] [&>th]:pb-[3px]">{/* 29 ธ.ค. t1 ภาพ zc1d/z115 (zmask-c1): หัวคอลัมน์ ZORT Kanit 14 ปกติ (แบบ TH ใน components/zort) · ข้อความหัวเริ่ม x238/463/850/997 ⇒ วันที่ 225 · ประเภท 387 · ไฟล์ 147 · 30 ธ.ค. c8: ภาพทางการใน ledger (dep0720/z115) หัวเริ่ม x239/515/881/1012 ⇒ 277 · 366 · 131 (ZORT จัดกว้างตามข้อมูลในตาราง) */}
            <th className="w-[372px]">วันที่</th><th className="w-[281px]">ประเภท</th><th className="w-[186px]">ไฟล์</th>{/* 1 ม.ค. c14 แถว 115 (ภาพ ZORT ล่าสุด s0745/z115 07:51 การ์ด 1180 ไม่มีแถบเลื่อน): หัว ZORT x239/611/892/1078 ⇒ 372 · 281 · 186 · ภาพ s2200 (31 ธ.ค. 22:33) หัว 463/700/995 เป็นภาพเก่า ZORT เปลี่ยนแล้ว — s0340 (04:37) และ s0745 ได้ชุด 607/611 ทั้งคู่ */}{/* 1 ม.ค. c6 แถว 115 (ตาวัด3 ภาพ s0340/z115 ตารางว่าง): หัว ZORT x239/606/884/1066 ⇒ 367 · 278 · 182 (เดิม 462/699/995) */}{/* 31 ธ.ค. c7 แถว 115 (ตาส้ม s2200/z115): หัวคอลัมน์ ZORT x239/462/700/995 (ZORT กว้างตามข้อมูลงานของเขา · เดิมเรา 516/881/1013) */}<th className="w-[200px]">สถานะ</th><th aria-hidden />
          </tr></thead>
          <tbody>
            <tr className="h-[48px]"><td colSpan={5} className="text-center text-[13px] text-[#868e96]" title={เหตุ}>{/* c19 31 ธ.ค.: ลิงก์จริงไปหน้า Task ของ ZORT (แบบ /core/stock/no-image) — ZORT การ์ดนี้มีลิงก์/ปุ่มในแถว ของเราไม่มี ⇒ กฎ (ฐ) ของ zmask-c1 ล้างหัวคอลัมน์ 2–4 เหลือ ••••• ช่องเดียว (วัด3 แถว 115 ภาพ m1720) */}ไม่มีรายการให้แสดง — <a href="https://secure.zortout.com/excels/viewallexport" target="_blank" rel="noreferrer" className="underline hover:text-[#3e3e3e]">ดูรายการ Task ที่ ZORT</a></td></tr>
          </tbody>
        </table>
      </div>
      <div className="mt-[20px] flex items-center gap-[8px]" aria-label="แบ่งหน้า">
        <span className="w-[25px] h-[28px] inline-flex items-center justify-center border border-[#adb5bd] rounded-[4px] text-[12px] text-[#3e3e3e] bg-[#dee2e6]">1</span>
      </div>
    </div>
  )
}
