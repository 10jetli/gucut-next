'use client'
/* หน้าแรก `/`
   · โหมดเหมือน ZORT → ผัง /Dashboard/Initial ของ ZORT (components/zort/HomeInitialZ) — คำตัดสินคุณ1-ZORT 29 ธ.ค. 2569
   · โหมดปกติ → แดชบอร์ดเดิมเหมือนเดิมทุกอย่าง
   📦 แดชบอร์ดเดิม (การ์ด/กราฟยอดขาย/วงกลมคลัง/ตารางเคลื่อนไหว) ย้ายไฟล์ไปที่ app/dashboard-overview/page.tsx
      เปิดได้ที่ /dashboard-overview และจากปุ่มทางลัด "ดูรายงาน" ของหน้าแรกโหมด ZORT — **ไม่ได้ลบ** */
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import DashboardOverview from './dashboard-overview/page'
import HomeInitialZ from '@/components/zort/HomeInitialZ'

export default function HomePage() {
  return เหมือนZORT ? <HomeInitialZ /> : <DashboardOverview />
}
