'use client'
// ปุ่ม "ระงับการใช้งาน" มุมขวาบนของ /core/settings-users/detail (ผัง ZORT /User/Details) — 31 ธ.ค. c20
// เดิมปุ่มนี้เป็นลิงก์พาไปหน้าเพิ่มผู้ใช้ (กดแล้วไม่ได้ระงับ) ⇒ ตอนนี้ระงับ/เปิดใช้งานจริงผ่าน PATCH /api/staff-users
// เซิร์ฟเวอร์ตรวจสิทธิ์เจ้าของร้านเอง (ไม่ใช่แอดมิน = 403 ⇒ ขึ้นข้อความผิดพลาดบนจอ ไม่เงียบ)
// ใช้ได้เฉพาะผู้ใช้ที่เพิ่มจากหน้าเว็บ (มี id) · ผู้ใช้จาก env ปุ่มปิดพร้อมเหตุ (หน้าเรียกส่ง id ว่าง)
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

const ฐาน = 'ml-auto -mt-[38px] mb-[11px] inline-flex items-center justify-center w-[159px] h-[42px] rounded-full font-[Kanit,sans-serif] font-medium text-white text-[16px]'

export default function SuspendButton({ id, name, active }: { id?: string; name: string; active: boolean }) {
  const router = useRouter()
  const [ขั้น, setขั้น] = useState<'ปิด' | 'ยืนยัน' | 'กำลังทำ'>('ปิด')
  const [ผิด, setผิด] = useState('')
  const [ผล, setผล] = useState('')
  const กล่อง = useRef<HTMLDivElement>(null)
  const เปิดกล่อง = ขั้น !== 'ปิด'
  /* 31 ธ.ค. c20 (คุณ1): เปิดกล่อง = โฟกัสเข้ากล่อง (ปุ่มยกเลิก ปลอดภัยสุด) · Esc ปิด (ยกเว้นตอนกำลังบันทึก) */
  useEffect(() => {
    if (!เปิดกล่อง) return
    กล่อง.current?.querySelector<HTMLButtonElement>('button[data-cancel]')?.focus()
    const กด = (e: KeyboardEvent) => { if (e.key === 'Escape' && ขั้น !== 'กำลังทำ') { setขั้น('ปิด'); setผิด('') } }
    document.addEventListener('keydown', กด)
    return () => document.removeEventListener('keydown', กด)
  }, [เปิดกล่อง, ขั้น])

  if (!id) return (
    <button type="button" disabled aria-disabled="true" title="ผู้ใช้จาก env ระงับได้ด้วยการลบค่าใน Netlify แล้ว deploy — จอนี้ระงับให้ไม่ได้"
      className={`${ฐาน} bg-[#f25757] cursor-not-allowed disabled:opacity-50`}>{/* 31 ธ.ค. c8 b28772db (ตรวจ5/คุณ1): กดไม่ได้ ⇒ จาง 50 แบบ "ยืนยันอีเมล" หน้า 55 — คงไว้ตอนย้ายมาเป็นปุ่มนี้ */}ระงับการใช้งาน</button>
  )

  const ทำ = async () => {
    setขั้น('กำลังทำ'); setผิด('')
    try {
      const r = await fetch('/api/staff-users', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, active: !active }) })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.ok) throw new Error(j?.error || `บันทึกไม่สำเร็จ (${r.status})`)
      setผล(String(j.note ?? '')); setขั้น('ปิด')
      router.refresh()
    } catch (e) {
      setผิด(e instanceof Error ? e.message : String(e)); setขั้น('ยืนยัน')
    }
  }

  return (
    <>
      {active
        ? <button type="button" onClick={() => setขั้น('ยืนยัน')} className={`${ฐาน} bg-[#f25757] hover:bg-[#e04848]`}>ระงับการใช้งาน</button>
        : <button type="button" onClick={() => setขั้น('ยืนยัน')} title="ผู้ใช้นี้ถูกระงับแล้ว — กดเพื่อเปิดใช้งานอีกครั้ง" className={`${ฐาน} bg-[#4165ed] hover:bg-[#3454d6]`}>เปิดใช้งาน</button>}
      {ผล && <p role="status" className="basis-full text-right text-[12px] text-[#1f9070] -mt-[6px]">{ผล}</p>}
      {ขั้น !== 'ปิด' && (
        <div ref={กล่อง} role="dialog" aria-modal="true" aria-label={active ? `ระงับการใช้งานของ ${name}` : `เปิดใช้งาน ${name}`} className="fixed inset-0 z-50 grid place-items-center bg-black/40 text-left">
          <div className="w-[420px] max-w-[92vw] rounded-md bg-white p-5 shadow-lg font-['Kanit','Boon',sans-serif] text-[#3e3e3e]">
            <h2 className="text-[18px] font-medium mb-2">{active ? `ระงับการใช้งานของ “${name}”?` : `เปิดใช้งาน “${name}” อีกครั้ง?`}</h2>
            <p className="text-[14px] mb-2">ผู้ใช้: <b>{name}</b> (เพิ่มจากหน้าเว็บ)</p>
            <p className="text-[14px] mb-1">{active
              ? 'ล็อกอินครั้งใหม่จะถูกปฏิเสธทันที · เครื่องที่ยังค้างล็อกอินอยู่จะหลุดเมื่อโทเคนหมดอายุ (ไม่เกิน 8 ชั่วโมง) · เปิดกลับได้ทีหลัง'
              : 'คนนี้จะล็อกอินด้วยรหัสเดิมได้ทันที'}</p>
            {ผิด && <p className="text-[13px] text-red-700 mt-2">⚠️ {ผิด}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" data-cancel onClick={() => { setขั้น('ปิด'); setผิด('') }} disabled={ขั้น === 'กำลังทำ'} className="h-[29px] px-3 rounded-full border border-[#adb5bd] bg-white text-[13px] disabled:opacity-60">ยกเลิก</button>
              <button type="button" onClick={ทำ} disabled={ขั้น === 'กำลังทำ'} className={`h-[29px] px-3 rounded-full text-white text-[13px] disabled:opacity-60 ${active ? 'bg-[#f25757]' : 'bg-[#4165ed]'}`}>{ขั้น === 'กำลังทำ' ? 'กำลังบันทึก…' : active ? 'ยืนยันระงับ' : 'ยืนยันเปิดใช้งาน'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
