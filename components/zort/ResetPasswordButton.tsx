'use client'
import { useState } from 'react'

/** 🔐 ปุ่ม "รีเซ็ตรหัสผ่าน" ในแถวผู้ใช้ (แบบ ZORT /User/list · CEO อนุมัติแบบ 30 พ.ย. 00:35)
 *  เซิร์ฟเวอร์ตรวจสิทธิ์เจ้าของร้านเอง (PUT /api/staff-users) — ปุ่มนี้แค่ทางเข้า
 *  ยืนยันก่อน · รหัสชั่วคราวโชว์ครั้งเดียวในกล่องคัดลอก ปิดแล้วหาย (ไม่เก็บในเครื่อง ไม่ส่งไปไหน)
 *  ผู้ใช้จาก env (ไม่มี id) รีเซ็ตจากจอไม่ได้ ⇒ ปุ่มปิดพร้อมเหตุ */
const BTN = "inline-flex items-center whitespace-nowrap h-[29px] px-[10px] rounded-full border border-[#adb5bd] bg-white text-[12px] font-['Kanit',sans-serif] text-[#3e3e3e] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"

export default function ResetPasswordButton({ id, name }: { id?: string; name: string }) {
  const [ขั้น, setขั้น] = useState<'ปิด' | 'ยืนยัน' | 'กำลังทำ' | 'ได้รหัส'>('ปิด')
  const [รหัส, setรหัส] = useState('')
  const [ผิด, setผิด] = useState('')
  const [คัดลอกแล้ว, setคัดลอกแล้ว] = useState(false)
  const [เตือนบันทึก, setเตือนบันทึก] = useState('')

  if (!id) return <button type="button" disabled className={BTN} title="ผู้ใช้นี้ตั้งรหัสใน env — รีเซ็ตจากจอนี้ไม่ได้ (แก้ที่ env แล้ว deploy ใหม่)">รีเซ็ตรหัสผ่าน</button>

  const ทำ = async () => {
    setขั้น('กำลังทำ'); setผิด('')
    try {
      const r = await fetch('/api/staff-users', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, confirm: true }) })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.ok || !j.temp) throw new Error(j?.error || `รีเซ็ตไม่สำเร็จ (${r.status})`)
      setรหัส(j.temp); setเตือนบันทึก(j.auditWarn ? String(j.auditWarn) : ''); setขั้น('ได้รหัส')
    } catch (e) {
      setผิด(e instanceof Error ? e.message : String(e)); setขั้น('ยืนยัน')
    }
  }
  const ปิด = () => { setรหัส(''); setขั้น('ปิด'); setผิด(''); setคัดลอกแล้ว(false) }

  return (
    <>
      <button type="button" className={BTN} onClick={() => setขั้น('ยืนยัน')}>รีเซ็ตรหัสผ่าน</button>
      {ขั้น !== 'ปิด' && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/40 text-left">
          <div className="w-[420px] max-w-[92vw] rounded-md bg-white p-5 shadow-lg font-['Kanit','Boon',sans-serif] text-[#3e3e3e]">
            {ขั้น !== 'ได้รหัส' ? (
              <>
                <h2 className="text-[18px] font-medium mb-2">รีเซ็ตรหัสผ่านของ “{name}”?</h2>
                <p className="text-[14px] mb-1">ระบบจะสร้างรหัสชั่วคราวให้ (ใช้ได้ 24 ชม.) · เครื่องที่คนนี้ล็อกอินค้างอยู่จะหลุดภายใน 30 วิ · ล็อกอินครั้งต่อไปต้องตั้งรหัสใหม่</p>
                {ผิด && <p className="text-[13px] text-red-700 mt-2">⚠️ {ผิด}</p>}
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" className={BTN} onClick={ปิด} disabled={ขั้น === 'กำลังทำ'}>ยกเลิก</button>
                  <button type="button" onClick={ทำ} disabled={ขั้น === 'กำลังทำ'} className="h-[29px] px-3 rounded-full bg-[#4165ed] text-white text-[13px] disabled:opacity-60">{ขั้น === 'กำลังทำ' ? 'กำลังรีเซ็ต…' : 'ยืนยันรีเซ็ต'}</button>
                </div>
              </>
            ) : (
              <>
                <h2 className="text-[18px] font-medium mb-2">รหัสชั่วคราวของ “{name}”</h2>
                {เตือนบันทึก && <p className="text-[13px] text-red-700 mb-2">⚠️ {เตือนบันทึก}</p>}
                <p className="text-[13px] text-amber-800 mb-2">⚠️ โชว์ครั้งเดียว — ปิดกล่องนี้แล้วดูอีกไม่ได้ · ส่งให้เจ้าตัวทางที่ปลอดภัย</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 select-all rounded border border-[#adb5bd] bg-gray-50 px-3 py-2 text-[16px] tracking-wider">{รหัส}</code>
                  <button type="button" className={BTN} onClick={() => { navigator.clipboard?.writeText(รหัส).then(() => setคัดลอกแล้ว(true)).catch(() => {}) }}>{คัดลอกแล้ว ? 'คัดลอกแล้ว ✓' : 'คัดลอก'}</button>
                </div>
                <div className="mt-4 flex justify-end"><button type="button" className={BTN} onClick={ปิด}>ปิด</button></div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
