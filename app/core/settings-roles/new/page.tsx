'use client'
// ตั้งค่า → สิทธิ์การใช้งาน → เพิ่มสิทธิ์การใช้งาน — ผังจาก ZORT `/Setting/AddUserRole` (ภาพ+DOM 5 ธ.ค. 2569)
// ZORT ค่าตั้งต้นทุกหมวด = "ไม่มี" (ยังไม่กางกล่องย่อย) · ฟอร์มกลางอยู่ components/zort/RoleFormZ.tsx
// 🔴 สิทธิ์ของระบบเรากำหนดใน middleware.ts — เพิ่มจากจอนี้ไม่ได้ ทุกช่องปิด + เตือนเห็นเสมอ
import RoleFormZ from '@/components/zort/RoleFormZ'

export default function AddUserRole() {
  return <RoleFormZ หัวเรื่อง="เพิ่มสิทธิ์การใช้งาน" ค่าตั้งต้นไม่มี ดูปิด={false}
    เหตุ="สิทธิ์ของระบบเรากำหนดในโค้ด (middleware.ts) — จอนี้เพิ่มสิทธิ์ไม่ได้ และไม่ส่งอะไรเข้า ZORT" />
}
