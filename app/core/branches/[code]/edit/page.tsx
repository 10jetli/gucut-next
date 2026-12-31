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
const ช่อง = 'h-[40px] border border-[#ced4da] rounded-[4px] bg-white px-3 text-[14px] text-[#3e3e3e] disabled:text-[#3e3e3e] disabled:opacity-100 cursor-not-allowed'
type คลัง = { code: string; name: string; province?: string; isPos?: boolean }

function แถว({ ป้าย, children, สูง = 60 }: { ป้าย: string; children: ReactNode; สูง?: number }) {
  return (
    <div className="flex items-start" style={{ minHeight: สูง }}>
      <span className="w-[185px] shrink-0 pl-[15px] text-[16px] leading-[22px] -mt-px font-medium text-[#3e3e3e]">{ป้าย}</span>{/* DOM ZORT: ป้ายเยื้องใน 15 · ช่องเริ่มขวาอีก 2 */}
      <div className="w-full max-w-[475px]">{children}</div>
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
  /* 31 ธ.ค. c8 ตรวจหน้าผ่าน (แถว 112): เดิม isPos=false ⇒ "ทั่วไป" = เดาค่า · ZORT GetWarehouses ไม่ส่งประเภทคลัง ⇒ "—" (ชุดเดียวกับหน้ารายการคลัง c10 31 ธ.ค.) */
  const ประเภท = '—'
  return (
    <div className="pt-[22px] pl-[24px] pb-[59px]" title={เหตุ}>
      <Link href={`/core/branches/${encodeURIComponent(code)}`} className="inline-flex items-center gap-1 text-[14px] text-[#4165ed] hover:underline">‹ กลับ</Link>
      <div className="flex flex-wrap items-end gap-x-4">
        <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">แก้ไขคลังสินค้า/สาขา</h1>
        {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
        {/* โซนเตือนรายหน้า: ต่างโดยตั้งใจ (กติกาคำเตือนต้องเห็นเสมอ) · อนุมัติ CEO ใบ 1206-044137 · 6 ธ.ค. 2569 · กรอบ = กล่องจริงของบรรทัด · ถอดพร้อมคำเตือนเมื่อหน้านี้แก้ได้จริง (ตรวจ 05:06: รายละเอียดย้ายจาก DOM มาไว้คอมเมนต์) */}
        <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (CEO 1206-044137)" className="text-[12px] text-amber-800">⚠️ {เหตุ} · <span className="text-gray-600">“—”/ว่าง = ท่อยังไม่ส่งค่านั้น (ไม่ใช่ว่าไม่มี)</span></p>
      </div>
      {ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ อ่านข้อมูลคลังไม่ได้ — {ผิด} (ช่องว่าง ≠ ค่าว่างจริง)</p>}
      {w === null && !ผิด && <p className="mt-2 text-[12.5px] text-amber-800">⚠️ ไม่พบคลังรหัส “{code || '—'}” ในรายชื่อจากท่อ</p>}
      <div className="mt-[29px] bg-white rounded-[6px] pl-[5px] pr-6 pt-[35px] pb-[24px] flex flex-wrap gap-x-[156px]">{/* 30 ธ.ค. c8 แถว 112 (z2812b/z112): คอลัมน์รูปโลโก้ ZORT หัว x1081 กรอบ x1049 เราเดิม x1092/x1060 ⇒ ช่องห่าง 167→156 */}{/* DOM ZORT 6 ธ.ค.: การ์ด y164 · ป้าย x235 16px · ช่อง x418 กว้าง 475 · แถวห่าง 60 · โลโก้ x1060 */}
        <div className="w-[658px] max-w-full">
          <แถว ป้าย="ประเภท">
            <select title={w ? '⚠ ZORT ไม่ส่งประเภทคลังมาให้ (ไม่รู้ ไม่ใช่ว่าไม่มี — ไม่ใส่ ทั่วไป ให้เอง) · ' + เหตุ : เหตุ} aria-label="ประเภท (ไม่รู้ค่า)" className={`${ช่อง} w-full appearance-auto !border-[#adb5bd] !cursor-pointer`}><option>{w === undefined ? 'กำลังโหลด…' : ประเภท + ' ⚠'}</option></select>{/* 1 ม.ค. c14 ส้ม e532ed32 ภาพ s0000/z112: ZORT แสดง ทั่วไป แต่หน้านี้แก้คลังที่มีอยู่ ⇒ เป็นค่าของคลัง ไม่ใช่ค่าตั้งต้นฟอร์มเพิ่มใหม่ · ท่อไม่ส่ง ⇒ คง — + ⚠ (เหตุใน title) · กรอบปกติ #adb5bd แบบ ZORT (เดิม disabled จาง) */}
          </แถว>
          <แถว ป้าย="รหัสคลัง/สาขา"><input disabled readOnly value={w?.code ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></แถว>
          <แถว ป้าย="ชื่อคลัง/สาขา"><input disabled readOnly value={w?.name ?? ''} title={เหตุ} className={`${ช่อง} w-full`} /></แถว>
          <แถว ป้าย="เบอร์ติดต่อ"><input disabled readOnly value="" title="ท่อไม่ส่งเบอร์ติดต่อของคลัง" className={`${ช่อง} w-full`} /></แถว>
          <แถว ป้าย="จังหวัด">
            <select disabled title={เหตุ} className={`${ช่อง} w-full appearance-auto`}><option>{w === undefined ? 'กำลังโหลด…' : w?.province ? w.province : w?.province === '' ? '----ไม่ระบุ----' : '—'}</option>{/* ตรวจ 00:43: 'ไม่ระบุ' เฉพาะเมื่อพบคลังและท่อส่ง province ว่างจริง */}</select>
          </แถว>
          <แถว ป้าย="อำเภอ/เขต">
            <select defaultValue="" title="ท่อไม่ส่งอำเภอของคลัง (ตัวเลือกว่างแบบ ZORT ไม่ใช่ค่าที่บันทึกไว้) · จอนี้ไม่บันทึก" className={`${ช่อง} w-[200px] appearance-auto cursor-pointer`}><option value="">----ไม่ระบุ----</option></select>{/* 31 ธ.ค. c14 แถว112 (ส้ม e33316f5 · s2200/z112): ZORT เปิดใช้ ค่าตั้งต้น "----ไม่ระบุ----" = ตัวเลือกว่างของ select · เดิม disabled "—" · ไม่มีรายชื่ออำเภอจากท่อ ⇒ ไม่ใส่ตัวเลือกเดา */}
          </แถว>
          <แถว ป้าย="ที่อยู่" สูง={110}><textarea disabled readOnly value="" title="ท่อไม่ส่งที่อยู่ของคลัง" className="w-full h-[90px] border border-[#ced4da] rounded-[4px] bg-white px-3 py-2 text-[14px] cursor-not-allowed" /></แถว>
          <div className="pl-[183px]">
            <button type="button" disabled title={เหตุ} className="w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed">บันทึก</button>
          </div>
        </div>
        <div className="w-[200px] text-center">
          <p className="text-[16px] font-semibold text-[#3e3e3e] -mt-px">รูปโลโก้คลังสินค้า/สาขา</p>
          {/* 6 ธ.ค. ภาพ ZORT: กรอบเส้นประ · วงเทา 96 · รูปโกดัง (หลังคาโค้ง + ช่องประตู + กล่อง) — วาดเอง ไม่ใช้รูปของ ZORT */}
          <div className="mt-[4px] w-[200px] h-[142px] border border-dashed border-[#dee2e6] rounded-[4px] flex items-center justify-center" aria-label="ยังไม่มีรูปโลโก้" title="ท่อไม่ส่งรูปโลโก้ของคลัง">{/* 30 ธ.ค. c8: กล่องรูปแทน ZORT 100×100 ที่ (1099,247) กลางกรอบ (กฎตัวปิด ม2) · หัว y203 กรอบ y226 ⇒ หัว -1 · ช่องบน 6→4 */}<span aria-hidden className="w-[100px] h-[100px] rounded-full bg-[#ced4da] grid place-items-center">
            <svg width="64" height="52" viewBox="0 0 64 52" fill="#fff"><path d="M32 2 L62 18 V50 H54 V24 H10 V50 H2 V18 Z" /><rect x="14" y="27" width="36" height="5" /><rect x="14" y="34" width="36" height="16" /><g fill="#ced4da"><rect x="18" y="38" width="8" height="12" /><rect x="28" y="42" width="8" height="8" /><rect x="38" y="36" width="8" height="14" /></g></svg>
          </span></div>
        </div>
      </div>
    </div>
  )
}
