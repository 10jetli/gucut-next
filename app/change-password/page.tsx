'use client'
import { useState } from 'react'

/** 🔐 ตั้งรหัสใหม่หลังล็อกอินด้วยรหัสชั่วคราว (CEO อนุมัติแบบ 30 พ.ย. 00:35)
 *  middleware บังคับให้คนที่ต้องเปลี่ยนรหัสเข้าได้แค่หน้านี้ · เปลี่ยนเสร็จได้คุกกี้ใหม่ทันที */
export default function ChangePasswordPage() {
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const ส่ง = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (pass.length < 8) { setErr('รหัสใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร'); return }
    if (pass !== pass2) { setErr('รหัสใหม่สองช่องไม่ตรงกัน'); return }
    setBusy(true)
    try {
      const r = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: pass, confirm: pass2 }) })
      const j = await r.json().catch(() => null)
      if (!r.ok || !j?.ok) throw new Error(j?.error || `เปลี่ยนรหัสไม่สำเร็จ (${r.status})`)
      window.location.href = j.role === 'account' ? '/core/finance' : '/catalog/index.html#trf'
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
      setBusy(false)
    }
  }
  const ออก = async () => { await fetch('/api/auth/login', { method: 'DELETE' }).catch(() => {}); window.location.href = '/login' }

  return (
    <div className="min-h-screen grid place-items-center bg-[#f0f2f9] p-4 font-['Kanit','Boon',sans-serif] text-[#3e3e3e]">
      <form onSubmit={ส่ง} className="w-[380px] max-w-full rounded-md bg-white p-6 shadow">
        <h1 className="text-[22px] font-medium mb-1">ตั้งรหัสผ่านใหม่</h1>
        <p className="text-[13px] text-gray-500 mb-4">คุณเข้าด้วยรหัสชั่วคราว — ต้องตั้งรหัสใหม่ก่อนใช้งาน</p>
        <label className="block text-[14px] mb-1">รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label>
        <input type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full h-[40px] border border-[#adb5bd] rounded px-3 mb-3" />
        <label className="block text-[14px] mb-1">พิมพ์รหัสผ่านใหม่อีกครั้ง</label>
        <input type="password" autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} className="w-full h-[40px] border border-[#adb5bd] rounded px-3" />
        {err && <p className="mt-3 text-[13px] text-red-700">⚠️ {err}</p>}
        <button type="submit" disabled={busy} className="mt-4 w-full h-[42px] rounded-full bg-[#4165ed] text-white disabled:opacity-60">{busy ? 'กำลังบันทึก…' : 'บันทึกรหัสใหม่'}</button>
        <button type="button" onClick={ออก} className="mt-2 w-full text-[13px] text-[#337ab7] hover:underline">ออกจากระบบ</button>
      </form>
    </div>
  )
}
