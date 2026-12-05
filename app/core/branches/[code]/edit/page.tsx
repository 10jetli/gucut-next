'use client'
// คลังสินค้า-สาขา → แก้ไข — ผังจาก ZORT `/Warehouse/Edit` (ภาพอ่านอย่างเดียว 6 ธ.ค. 2569 · zort-ui/20261205/wed.png · คลัง NEW)
// ผัง ZORT: ‹ กลับ · หัว "แก้ไขคลังสินค้า/สาขา" · การ์ดเต็มกว้าง: ป้ายซ้าย x250 · ช่อง x420 กว้าง 482 สูง 40 ห่างแถว 60
//   ประเภท(select) · รหัสคลัง/สาขา · ชื่อคลัง/สาขา · เบอร์ติดต่อ · จังหวัด(select) · อำเภอ/เขต(select กว้าง 200) · ที่อยู่(กล่อง 88)
//   ขวา: "รูปโลโก้คลังสินค้า/สาขา" + กล่องรูป 200×142 · ปุ่มบันทึกแคปซูล
// ค่า: list=warehouses (code · name · province · isPos) — ช่องที่ท่อไม่ส่ง (เบอร์ · อำเภอ · ที่อยู่) = ว่าง ไม่เดา
// 🔴 คลังเป็นของ ZORT — แก้ต้องเขียนกลับ ZORT (ZORT ดูอย่างเดียว) ⇒ ทุกช่องปิด + เตือนเห็นเสมอ
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

const เหตุ = 'คลัง/สาขาเป็นของ ZORT — แก้จากจอนี้ไม่ได้ (ต้องแก้ที่ ZORT) · จอนี้ไม่ส่งอะไรเข้า ZORT'
const ช่อง = 'h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] cursor-not-allowed'
type คลัง = { code: string; name: string; province?: string; isPos?: boolean }

function แถว({ ป้าย, children }: { ป้าย: string; children: ReactNode }) {
  return (
    <div className="flex items-start min-h-[60px]">
      <span className="w-[170px] shrink-0 pt-[8px] text-[14px] font-semibold text-[#3e3e3e]">{ป้าย}</span>
      <div className="w-full max-w-[482px]">{children}</div>
    </div>
  )
}

export default function EditWarehouse() {
  const code = decodeURIComponent(String(useParams().code ?? ''))
  const [w, setW] = useState<คลัง | null | undefined>(undefined)
  const [ผิด, setผิด] = useState('')
  useEffect(() => {
    let dead = false
    fetch('/api/web/core?list=warehouses').then((r) => r.json()).then((j) => {
      if (dead) return
      const rows: คลัง[] = Array.isArray(j?.warehouses) ? j.warehouses : []
      if (!Array.isArray(j?.warehouses)) setผิด('ท่อไม่ส่งรายชื่อคลัง')
      setW(rows.find((x) => x.code === code) ?? null)
    }).catch((e) => { if (!dead) { setผิด(String(e instanceof Error ? e.message : e)); setW(null) } })
    return () => { dead = true }
  }, [code])
  const ประเภท = w?.isPos === false ? 'ทั่วไป' : '—'
  return (
    <div className="pt-[22px] pl-[24px] pb-10" title={เหตุ}>
      <Link href={`/core/branches/${encodeURIComponent(code)}`} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-semibold text-[#3e3e3e] mt-[1px]">แก้ไขคลังสินค้า/สาขา</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        <p className="text-[12px] text-amber-800">⚠️ {เหตุ}</p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านข้อมูลคลังไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      <p className="mt-2 text-[12.5px] text-gray-600">ช่องที่ขึ้น “—” หรือว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี/ไม่ระบุ)</p>
      {w === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบคลังรหัส “{code || '—'}” ในรายชื่อจากท่อ</p>}
      <div className="mt-[14px] bg-white rounded-[6px] pl-[20px] pr-6 pt-[18px] pb-[24px] flex flex-wrap gap-x-[100px]">
        <div className="flex-1 min-w-[560px] max-w-[652px]">
          <แถว ป้าย="ประเภท">
            <select disabled title={w?.isPos ? 'คลังนี้เป็นจุดขาย — ยังไม่ได้ดูว่า ZORT เรียกประเภทนี้ว่าอะไร จึงไม่เดา' : เหตุ} className={`${ช่อง} w-full appearance-auto`}><option>{w === undefined ? 'กำลังโหลด…' : ประเภท}</option></select>
          </แถว>
          <แถว ป้าย="รหัสคลัง/สาขา"><input disabled readOnly value={w?.code ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></แถว>
          <แถว ป้าย="ชื่อคลัง/สาขา"><input disabled readOnly value={w?.name ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></แถว>
          <แถว ป้าย="เบอร์ติดต่อ"><input disabled readOnly value="" title="ท่อไม่ส่งเบอร์ติดต่อของคลัง" className={`${ช่อง} w-full`} /></แถว>
          <แถว ป้าย="จังหวัด">
            <select disabled title={เหตุ} className={`${ช่อง} w-full appearance-auto`}><option>{w === undefined ? 'กำลังโหลด…' : w?.province ? w.province : w?.province === '' ? '----ไม่ระบุ----' : '—'}</option>{/* ตรวจ 00:43: 'ไม่ระบุ' เฉพาะเมื่อพบคลังและท่อส่ง province ว่างจริง */}</select>
          </แถว>
          <แถว ป้าย="อำเภอ/เขต">
            <select disabled title="ท่อไม่ส่งอำเภอของคลัง" className={`${ช่อง} w-[200px] appearance-auto`}><option>—</option></select>
          </แถว>
          <แถว ป้าย="ที่อยู่"><textarea disabled readOnly value="" title="ท่อไม่ส่งที่อยู่ของคลัง" className="w-full h-[88px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[14px] cursor-not-allowed" /></แถว>
          <div className="pl-[170px] mt-[16px]">
            <button type="button" disabled title={เหตุ} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        </div>
        <div className="w-[200px] text-center">
          <p className="text-[14px] font-semibold text-[#3e3e3e] mt-[2px]">รูปโลโก้คลังสินค้า/สาขา</p>
          <div className="mt-[6px] w-[200px] h-[142px] border border-[#dee2e6] rounded-[4px] flex items-center justify-center text-[40px] text-[#adb5bd]" aria-label="ยังไม่มีรูปโลโก้" title="ท่อไม่ส่งรูปโลโก้ของคลัง">🏬</div>
        </div>
      </div>
    </div>
  )
}
