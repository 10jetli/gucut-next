'use client'
// ตั้งค่า → สิทธิ์การใช้งาน → แก้ไข — ผังจาก ZORT `/Setting/EditUserRole` (ภาพ+DOM 5 ธ.ค. 2569 · zort-ui/20261205/eur-form.txt)
// ?role=<ชื่อ> จากตาราง ROLES (lib/roles-table.ts — ชุดเดียวกับหน้ารายการ)
// Admin เข้าได้ทุกหน้าจริง ⇒ แสดง "ทั้งหมด" + ติ๊กครบแบบ ZORT
// พนักงาน/บัญชี: สิทธิ์ของเราไม่ได้แบ่งตามช่องของ ZORT ⇒ **ไม่เลือกอะไรเลย** (ไม่เดา) + บอกว่าเข้าอะไรได้จริง
// 🔴 แก้จากจอนี้ไม่ได้ (สิทธิ์อยู่ใน middleware.ts) · ทุกช่องปิด + เตือนเห็นเสมอ
import { Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import RoleFormZ from '@/components/zort/RoleFormZ'
import { ROLES } from '@/lib/roles-table'

function เนื้อ() {
  const ชื่อ = useSearchParams().get('role') ?? ''
  const r = ROLES.find((x) => x.name === ชื่อ)
  if (!r) return (
    <div className="p-6 text-[14px] text-amber-800">
      ⚠️ ไม่รู้จักสิทธิ์ “{ชื่อ || '—'}” — <Link href="/core/settings-roles" className="text-[#4165ed] hover:underline">กลับไปหน้าสิทธิ์การใช้งาน</Link>
    </div>
  )
  const เต็ม = r.name === 'Admin'
  const เหตุ = เต็ม
    ? 'สิทธิ์ของระบบเรากำหนดในโค้ด (middleware.ts) — แก้จากจอนี้ไม่ได้ · Admin เข้าได้ทุกหน้าจริง'
    : `สิทธิ์ของระบบเรากำหนดในโค้ด (middleware.ts) — แก้จากจอนี้ไม่ได้ · ${r.name} ไม่ได้แบ่งตามช่องของ ZORT จึงไม่เลือกช่องใด (ไม่เดา) · เข้าได้จริง: ${r.detail.replace(/\*\*/g, '')}`
  return <RoleFormZ หัวเรื่อง="แก้ไขสิทธิ์การใช้งาน" ชื่อสิทธิ์={r.name} เต็ม={เต็ม} เหตุ={เหตุ} />
}

export default function EditUserRole() {
  return <Suspense fallback={null}><เนื้อ /></Suspense>
}
