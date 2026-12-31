'use client'
// ตั้งค่า → ข้อมูลส่วนตัว (ปิดแถว 37)
//
// ✅ ได้ภาพจอ ZORT แล้ว 7 ก.ย. 2569 (`zort-ui/103`) — ผังคือการ์ดฟอร์มกลางจอ:
//    ข้อมูลส่วนตัว (ชื่อผู้ใช้ · อีเมล+ยืนยัน · รหัสผ่าน+เปลี่ยน · สวิตช์ 2FA ปิดอยู่)
//    + ตั้งค่าอื่นๆ (ลายเซ็นดิจิทัล · ภาษา) + ปุ่มบันทึก
//    ⇒ ใส่การ์ดฟอร์มตามผังไว้บนสุด แต่ละแถวตอบด้วยของจริงของเรา — แถวที่เราไม่มี
//      เขียนเหตุผลตรง ๆ (ห้ามทำช่องกรอก/สวิตช์หลอกที่กดแล้วไม่บันทึก)
//
// ZORT เมนูนี้ = โปรไฟล์ของคนที่ล็อกอินอยู่ (ชื่อ อีเมล เปลี่ยนรหัส ตั้งการแจ้งเตือน)
// ของเรา **ไม่มีบัญชีผู้ใช้จริง** — ล็อกอินด้วยรหัสผ่านล้วน ไม่มีชื่อผู้ใช้ ไม่มีอีเมล
// ⇒ จอนี้ตอบเท่าที่มีจริง: **ตอนนี้คุณล็อกอินเป็นใคร · เข้าได้ถึงไหน · จะเปลี่ยนรหัสยังไง**
//
// 🔴 **ห้ามทำฟอร์ม "เปลี่ยนรหัสผ่าน" บนจอนี้เด็ดขาด**
//    รหัสอยู่ใน env ที่ Netlify ฟอร์มบนเว็บเปลี่ยนไม่ได้จริง
//    ⇒ ฟอร์มที่กดแล้วไม่มีอะไรเกิดขึ้น อันตรายกว่าไม่มีฟอร์ม เพราะคนเชื่อว่าเปลี่ยนไปแล้ว
//       แล้วเดินจากไปโดยที่รหัสเดิมยังใช้ได้อยู่
//
// 🔴 **ห้ามแสดงค่าคุกกี้ `gucut_auth` ไม่ว่ากรณีใด**
//    (แก้แล้ว 6 ก.ย. 2569: ตอนนี้เก็บ "ลายนิ้วมือของรหัส" ไม่ใช่ตัวรหัส — lib/auth-token.ts
//     ก่อนหน้านั้นเก็บตัวรหัสเองจริง ๆ) จอนี้ถาม /api/auth/whoami ซึ่งคืนแค่ role กับชื่อ
import { useEffect, useState } from 'react'
import Link from 'next/link'
import LoadingState from '@/components/ui/LoadingState'
import ErrorBox from '@/components/ui/ErrorBox'
import { PageHead, Pill } from '@/components/zort'
import ZortLookFold from '@/components/zort/ZortLookFold'
import { การ์ด, ปิด, แถวZ, หัวมีไอคอน } from '@/components/zort/ZortForm'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

interface Who { role?: 'admin' | 'staff' | 'account' | null; name?: string; error?: string }

export default function SettingsProfilePage() {
  const [w, setW] = useState<Who | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ดูบัญชี, setดูบัญชี] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('/api/auth/whoami')
      .then((r) => r.json())
      .then((d: Who) => { if (alive) { setW(d); setLoading(false) } })
      .catch((e) => { if (alive) { setError(String(e?.message ?? e)); setLoading(false) } })
    return () => { alive = false }
  }, [])

  /* ⚠️ สามสถานะ ไม่ใช่สอง — โหลดไม่สำเร็จ ≠ ยังไม่ล็อกอิน
     ถ้ายุบรวม จอจะเขียนว่า "ยังไม่ล็อกอิน" ตอนที่จริง ๆ แค่เน็ตสะดุด */
  const role = w?.role ?? null

  return (
    <div className={`p-4 md:p-6 ${เหมือนZORT ? "md:pb-[27px] xl:pr-[39px]" : ""}`}>{/* 29 ธ.ค. c11: z2812b/z55 การ์ด ZORT จบ x1395 (ของเรา 1410) */}
      <PageHead
        title="ข้อมูลส่วนตัว"
        /* มติ CEO 30 พ.ย. 2569: ต้องบอกบนจอว่าเป็นบัญชีหลังร้านของเรา ไม่ใช่บัญชี ZORT */
        /* 📐 โหมด ZORT: ป้ายบัญชีย้ายไปมุมขวาบน (ที่เดียวกับลิงก์ "ชวนเพื่อนใช้งาน ZORT" ของ ZORT) — ยังเห็นบนจอเสมอตามมติ CEO แต่ไม่ดันการ์ดลง */
        /* CEO 1 ธ.ค. 10:45: ข้อความนี้ย้ายเข้า ⓘ ตามกติกาฟีเจอร์เสริม (เดิมค้างมุมขวาบนตรงลิงก์ 'ชวนเพื่อนใช้งาน ZORT') */
        /* 31 ธ.ค. c3 แถว 55: ปุ่มกว้างตายตัว 113 (= กว้างจริงของข้อความ วัด dev r83 โซน 119−6) — ตัวปิด zmask-c1 ล้างข้อความปุ่มแถวหัวจอเป็น ••••• แล้วปุ่มหด
           โซน ⓘ หดตาม (119→27) เหลือลิงก์มุมขวาบนของ ZORT โผล่ให้นับ ⇒ เว็บจริง 2.1 · กว้างตายตัวแล้วโซนเท่าเดิม (จำลองบนภาพ m1535/l55: 2.1→1.6) หน้าตาจริงไม่เปลี่ยน */
        actions={เหมือนZORT ? (
          <span className="relative">
            <button type="button" onClick={() => setดูบัญชี((v) => !v)} aria-expanded={ดูบัญชี} data-zone-ink="1" data-zone="ปุ่ม ⓘ ฟีเจอร์เสริมของเรา CEO 02:37" className="inline-block w-[113px] text-right whitespace-nowrap text-[12.5px] text-gray-500 hover:underline">ⓘ บัญชีนี้คือบัญชีอะไร</button>
            {ดูบัญชี && <span className="absolute right-0 top-full mt-1 z-10 w-[300px] max-w-[80vw] text-[12.5px] text-gray-600 bg-white border border-gray-200 rounded shadow px-3 py-2">บัญชีหลังร้าน admin.gucut.com (ไม่ใช่บัญชีผู้ใช้ใน ZORT)</span>}
          </span>
        ) : undefined}
        summary={เหมือนZORT ? undefined :
          <>
            ตอนนี้คุณล็อกอินเป็นใคร และเข้าได้ถึงไหน
            {' | '}
            <span className="text-gray-400">อ่านจากคุกกี้จริงของคุณ ไม่ใช่ค่าที่พิมพ์ไว้</span>
          </>
        }
      />

      {error && <ErrorBox title="ถามสิทธิ์ของคุณไม่ได้">{error}</ErrorBox>}
      {loading && <LoadingState />}

      {!loading && !error && เหมือนZORT && (
        /* 📐 ผังตาม DOM ZORT /User/Profile (วัด 30 พ.ย. 2569 ที่ 1440): ป้าย x498 กว้าง 158 · ช่อง x670 กว้าง 443 ·
           แถว y301/361/408/455 · หัวตอน y253/537 · ปุ่มบันทึกกลาง y702 · ค่าในช่องเป็นบัญชีหลังร้านเรา (data-zone — ต่างโดยตั้งใจ) */
        <div className="pt-[12px] pb-[2px]">{/* ถ่ายคู่ 8 ธ.ค. 16:11: การ์ด ZORT เริ่ม y140 ของเรา y128 · เนื้อในตรงแล้ว ⇒ เลื่อนขอบการ์ด ไม่เลื่อนเนื้อ */}<div className={`${การ์ด} !mt-0 font-['Kanit','Boon',sans-serif]`}>
          {/* 📐 พิกัดของ ZORT ใช้เฉพาะจอกว้าง (xl) — จอแคบหดตามจอ ไม่ล้นการ์ด (ผู้ตรวจ 20:07 ข้อ 2) */}
          <div className="relative pl-4 xl:pl-[236px] pr-4 xl:pr-6 pt-[22px] pb-[9px] text-[#3e3e3e]">{/* 📏 ZORT ปัจจุบัน (DOM 1 ธ.ค.): ป้าย x498 กว้าง 172 · ช่อง x670 · ลบรูป y201 · หัวตอน y251 */}
            <div className="w-full xl:w-[615px] xl:ml-[16px] text-center">
              {/* ZORT ปัจจุบัน (REA ev_7b7ec09e 1 ธ.ค.): ไม่มีรูปโปรไฟล์ ⇒ ไม่มีกล่องรูป เหลือลิงก์ 'ลบรูปภาพ' · โซนกรอบรูปเดิมถอดแล้ว (CEO 08:36) */}
              <div aria-hidden title="ระบบเรายังไม่เก็บรูปบัญชี" className="mx-auto -mt-[16px] -mb-[7px] w-[100px] h-[100px] bg-[#d9d9d9]" />{/* 29 ธ.ค. c11: ภาพ z2812b/z55 ZORT มีกรอบรูป 100×100 ที่ y170 ลิงก์ลบรูปอยู่ใต้กรอบ (วัด3 30 ธ.ค.: เดิมเรา y194 ลิงก์ทับกรอบ) ⇒ กรอบเปล่า (ยังไม่มีรูปบัญชี ไม่ใส่รูปปลอม) */}<span className="inline-flex items-center gap-[5px] mt-[13px] text-[14px] text-[#337ab7] cursor-not-allowed" aria-disabled="true" title="ระบบเรายังไม่เก็บรูปบัญชี">{/* 9 ธ.ค. ภาพคู่ 11:26: ZORT สูงกว่า 2px แคบกว่า 7px ⇒ ถังขยะเส้นบาง (วาดเอง) แทนอีโมจิ */}<svg aria-hidden width="11" height="13" viewBox="0 0 11 13"><path d="M1 3h9M4 3V1.5h3V3M2 3l.7 9h5.6L9 3M4.5 5.5v4.5M6.5 5.5v4.5" fill="none" stroke="currentColor" strokeWidth="1.1" /></svg>ลบรูปภาพ</span>
            </div>
            <หัวZ รูป={<svg aria-hidden width="17" height="15" viewBox="0 0 17 15" fill="none" stroke="#4165ed" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"><circle cx="6.5" cy="3.6" r="2.9" /><path d="M.8 14.2c.4-3.4 2.6-5.3 5.7-5.3 1 0 1.9.2 2.6.6M.8 14.2H8" /><circle cx="12.6" cy="11.2" r="1.3" /><path d="M12.6 7.8v1.2M12.6 13.4v1.2M9.2 11.2h1.2M14.8 11.2H16M10.2 8.8l.8.8M14.2 12.8l.8.8M10.2 13.6l.8-.8M14.2 9.6l.8-.8" /></svg>}>ข้อมูลส่วนตัว</หัวZ>
            <แถวZORT ป้าย="ชื่อผู้ใช้งาน" สูง={60}><input data-zone="ค่าในช่อง (บัญชีหลังร้านเรา — กติกาหน้า 42 · CEO 10:45 · ตรวจสไตล์ช่องแทน)" data-zone-content="1" data-zone-ink="1" className="w-full max-w-[443px] xl:w-[443px] h-[40px] border border-[#adb5bd] rounded px-3 text-[14px] bg-white" readOnly value={role === 'admin' ? 'แอดมิน (เจ้าของร้าน)' : w?.name || (role === 'staff' ? 'พนักงาน' : role === 'account' ? 'ฝ่ายบัญชี' : '-')} /></แถวZORT>
            <แถวZORT ป้าย="อีเมล"><span className="flex w-full max-w-[443px] xl:w-[443px] justify-between pt-[2px] text-[14px]"><span data-zone="ค่าอีเมล (บัญชีหลังร้านเรา — กติกาหน้า 42 · CEO 10:45)" data-zone-ink="1" className="text-gray-400">ไม่มีในระบบเรา</span><span className="text-[#337ab7] opacity-50 cursor-not-allowed" aria-disabled="true" title="ยังไม่มีอีเมลให้ยืนยัน — บัญชีระบบเราผูกกับรหัสผ่าน ไม่ใช่อีเมล">ยืนยันอีเมล</span></span></แถวZORT>
            <แถวZORT ป้าย="รหัสผ่าน"><span className="flex w-full max-w-[443px] xl:w-[443px] justify-between pt-[2px] text-[14px]"><span>******</span>{role === 'admin' ? <Link href="/core/settings-users" className="relative top-[3px] text-[#337ab7] hover:underline" title="เปลี่ยนรหัสที่หน้าผู้ใช้งาน (เจ้าของร้าน)"><svg aria-hidden width="16" height="15" viewBox="0 0 16 15" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" className="inline-block align-[-2px] mr-[5px]"><path d="M7 2.5H.6v11.9h12V8" /><path d="M5 10l.6-2.6L12.4.6l2.1 2.1-6.8 6.8z" /></svg>เปลี่ยนรหัสผ่าน</Link> : <span className="relative top-[3px] text-[#337ab7] opacity-50 cursor-not-allowed" aria-disabled="true" title="เปลี่ยนรหัสได้เฉพาะเจ้าของร้าน (หน้าผู้ใช้งาน)"><svg aria-hidden width="16" height="15" viewBox="0 0 16 15" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" className="inline-block align-[-2px] mr-[5px]"><path d="M7 2.5H.6v11.9h12V8" /><path d="M5 10l.6-2.6L12.4.6l2.1 2.1-6.8 6.8z" /></svg>เปลี่ยนรหัสผ่าน</span>}</span></แถวZORT>
            <แถวZORT ป้าย="รหัสยืนยันสองขั้นตอน"><span className="sr-only" title="ไม่มีในระบบเรา (ดูกล่อง ⓘ ข้างล่าง)">ไม่มีในระบบเรา</span>{/* 1 ม.ค. ภาพ s0000/z55: ZORT ช่องนี้ว่าง ⇒ ไม่วาด — (คนอ่านจอยังได้ยิน · เหตุผลอยู่ในกล่อง ⓘ) */}{/* 29 ธ.ค. c11: z2812b/z55 ZORT แถวนี้ว่าง ไม่มีสวิตช์ ⇒ เราเลิกวาดสวิตช์ปิด (เหตุผลอยู่ในกล่อง ⓘ) */}</แถวZORT>
            <หัวZ ห่างบน รูป={<svg aria-hidden width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="#4165ed" strokeWidth="1.1" strokeLinejoin="round"><path d="M6.4 1h2.2l.4 1.8 1.2.6 1.6-1 1.5 1.5-1 1.6.6 1.2 1.8.4v2.2l-1.8.4-.6 1.2 1 1.6-1.5 1.5-1.6-1-1.2.6-.4 1.8H6.4L6 12.6l-1.2-.6-1.6 1-1.5-1.5 1-1.6-.6-1.2L.3 8.3V6.1l1.8-.4.6-1.2-1-1.6 1.5-1.5 1.6 1L6 1.8z" /><circle cx="7.5" cy="7.2" r="2.2" /></svg>}>ตั้งค่าอื่นๆ</หัวZ>
            <แถวZORT ป้าย="ลายเซ็นอิเล็กทรอนิกส์"><span className="text-[15px] font-light text-[#337ab7] cursor-not-allowed" aria-disabled="true" title="ไม่มีในระบบเรา">เพิ่มรูปภาพ</span>{/* 31 ธ.ค. c6 ภาพ s2200/z55: ZORT ลิงก์สีปกติ ไม่จาง · เรายังกดไม่ได้ (aria-disabled + title) */}</แถวZORT>
            <แถวZORT ป้าย="ภาษา" สูง={73}><select disabled className="w-[200px] h-[40px] border border-[#adb5bd] rounded px-3 text-[14px] bg-white"><option>ภาษาไทย</option></select></แถวZORT>
            <div className="w-full xl:w-[601px] xl:ml-[17px] text-center">
              <button type="button" disabled title="จอนี้อ่านอย่างเดียว — บัญชีหลังร้านเรา ไม่ใช่บัญชี ZORT" className="rounded-full w-[101px] h-[42px] ml-[7px] text-[16px] text-white bg-[#4165ed] cursor-not-allowed" aria-disabled="true">บันทึก</button>
            </div>
          </div>
        </div></div>
      )}

      {!loading && !error && (
        <ZortLookFold tone={role === null ? 'amber' : 'gray'} เปิดไว้={role === null}
          สรุป={role === null ? '⚠️ ยังไม่ได้ล็อกอิน หรือรหัสในเครื่องนี้ใช้ไม่ได้แล้ว' : 'ⓘ สิทธิ์ของคุณ การเข้าสู่ระบบครั้งนี้ และวิธีเปลี่ยนรหัส'}>
        <>
          <div className="bg-white border border-gray-200 rounded-md p-4 mb-4">
            <p className="text-[12.5px] text-gray-400 mb-1">ตอนนี้เข้าระบบเป็น</p>
            {role === 'admin' && (
              <>
                <p className="text-[17px] font-semibold text-gray-900 flex items-center gap-2">
                  👑 แอดมิน <Pill tone="green">เข้าได้ทุกหน้า</Pill>
                </p>
                <p className="text-[12.5px] text-gray-600 mt-1.5 leading-relaxed">
                  เห็นยอดขาย ต้นทุน คูปอง และการตั้งค่าทั้งหมด
                </p>
              </>
            )}
            {role === 'staff' && (
              <>
                <p className="text-[17px] font-semibold text-gray-900 flex items-center gap-2">
                  🧑‍🔧 {w?.name || 'พนักงาน'} <Pill tone="blue">เฉพาะโอนสินค้า</Pill>
                </p>
                <p className="text-[12.5px] text-gray-600 mt-1.5 leading-relaxed">
                  {w?.name
                    ? <>ล็อกอินด้วย<b>รหัสรายคน</b> ระบบจึงรู้ว่าเป็นคุณ</>
                    /* ⚠️ ไม่มีชื่อ = ใช้รหัสรวมรุ่นเก่า ⇒ ระบบแยกไม่ออกว่าใคร ต้องบอกตรง ๆ */
                    : <>ล็อกอินด้วย<b>รหัสรวมรุ่นเก่า</b> — ระบบ<b>แยกไม่ออกว่าเป็นใคร</b>
                      {' '}ขอรหัสรายคนจากเจ้าของร้านจะดีกว่า</>}
                </p>
              </>
            )}
            {/* ชั้นที่สาม เพิ่ม 14 ก.ย. 2569 (งานกระดาน t_mu1bkqy4)
                ⚠️ ต้องเขียนให้ชัดว่า **แก้อะไรไม่ได้** ไม่งั้นคนกดปุ่มบันทึกแล้วเจอ 403 โดยไม่รู้ว่าทำไม */}
            {role === 'account' && (
              <>
                <p className="text-[17px] font-semibold text-gray-900 flex items-center gap-2">
                  🧮 {w?.name || 'ฝ่ายบัญชี'} <Pill tone="green">เฉพาะการเงิน · ดูอย่างเดียว</Pill>
                </p>
                <p className="text-[12.5px] text-gray-600 mt-1.5 leading-relaxed">
                  เห็นหน้าการเงิน (ภาพรวมการเงิน · รายได้/รายจ่ายอื่น · โอนเงิน · กระเป๋าเงิน ·
                  เอกสารบัญชี · รวมบิลทุกเจ้า · สะพาน PEAK) — เปิดหน้าอื่นจะถูกพามาที่หน้าการเงิน
                  <br />
                  ⚠️ <b>บันทึกหรือแก้อะไรไม่ได้เลย</b> ปุ่มที่ต้องเขียนข้อมูลจะขึ้นว่าไม่มีสิทธิ์
                  {' '}— เป็นความตั้งใจของชั้นนี้ ไม่ใช่ระบบพัง
                </p>
              </>
            )}
            {role === null && (
              <p className="text-[15px] text-amber-800">
                ⚠️ ยังไม่ได้ล็อกอิน หรือรหัสในเครื่องนี้ใช้ไม่ได้แล้ว —{' '}
                <Link href="/login" className="text-[#337ab7] hover:underline">เข้าสู่ระบบ</Link>
              </p>
            )}
          </div>

          {/* ── ผังตามภาพ 103: การ์ดฟอร์มโปรไฟล์ของ ZORT — แถวไหนเราไม่มี บอกเหตุผลแทน ── */}
          <div className="bg-white border border-gray-200 rounded-md p-4 md:p-5 mb-4">
            <p className="text-[12.5px] font-semibold text-gray-800 mb-3">👤 ข้อมูลส่วนตัว <span className="text-[11.5px] font-normal text-gray-400">(ผังตาม ZORT)</span></p>
            {([
              ['ชื่อผู้ใช้งาน',
                role === 'admin' ? 'แอดมิน (เจ้าของร้าน)'
                  : role === 'account' ? (w?.name || 'ฝ่ายบัญชี')
                    : role === 'staff' ? (w?.name || 'พนักงาน (รหัสรวมรุ่นเก่า — ระบบแยกไม่ออกว่าใคร)') : '—', ''],
              ['อีเมล', '', 'ไม่มีในระบบเรา — บัญชีผูกกับรหัสผ่าน ไม่ใช่อีเมล (ZORT ผูกกับอีเมล)'],
              ['รหัสผ่าน', '******', ''],
              ['รหัสยืนยันสองขั้นตอน', '', 'ไม่มีในระบบเรา — ZORT ของร้านก็ปิดสวิตช์นี้อยู่ (ภาพจอจริง 7 ก.ย. 2569)'],
              ['ลายเซ็นดิจิทัล', '', 'ไม่มีในระบบเรา — ไม่มีเอกสารที่ต้องใช้ลายเซ็นบนจอฝั่งนี้'],
              ['ภาษา', 'ภาษาไทย', ''],
            ] as Array<[string, string, string]>).map(([label, value, why]) => (
              <div key={label} className="flex items-start gap-3 mb-2.5">
                <span className="w-[170px] shrink-0 text-[12.5px] text-gray-500 pt-1.5">{label}</span>
                {value
                  ? <span className="flex-1 max-w-[420px] text-[12.5px] text-gray-800 bg-gray-50 border border-gray-200 rounded px-3 py-1.5">{value}</span>
                  : <span className="flex-1 max-w-[420px] text-[12.5px] text-gray-400 bg-gray-50/60 border border-dashed border-gray-200 rounded px-3 py-1.5">{why}</span>}
              </div>
            ))}
            <p className="text-[11.5px] text-gray-400 mt-3">
              ไม่มีปุ่ม &ldquo;บันทึก&rdquo; ของ ZORT — จอนี้อ่านอย่างเดียว
              (เปลี่ยนรหัสดูกล่อง &ldquo;เปลี่ยนรหัสผ่าน&rdquo; ข้างล่าง)
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-[14px] font-semibold text-gray-900 mb-1.5">การเข้าสู่ระบบครั้งนี้</p>
              <dl className="text-[12.5px] space-y-1.5">
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">อยู่ได้นาน</dt>
                  <dd className="text-gray-800">90 วัน นับจากวันที่ล็อกอิน</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">เก็บที่</dt>
                  <dd className="text-gray-800">คุกกี้ <code className="text-[11.5px]">gucut_auth</code></dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">สคริปต์ในหน้าอ่านได้ไหม</dt>
                  <dd className="text-emerald-700">ไม่ได้ (httpOnly)</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">ส่งผ่านเน็ตแบบเข้ารหัส</dt>
                  <dd className="text-emerald-700">ใช่ (secure)</dd>
                </div>
              </dl>
              {/* 🔴 ข้อเท็จจริงที่คนใช้ควรรู้ — ไม่ใช่รายละเอียดทางเทคนิคที่ซ่อนได้
                  คุกกี้ = ตัวรหัสผ่านเอง ⇒ เปลี่ยนรหัสที่ Netlify = ทุกเครื่องหลุดพร้อมกันทันที
                  ซึ่งเป็นเรื่องดีเวลาต้องไล่คนออก แต่ต้องรู้ล่วงหน้าว่าตัวเองก็หลุดด้วย */}
              <p className="text-[11.5px] text-gray-500 mt-2.5 leading-relaxed">
                ⚠️ ระบบนี้<b>ไม่มีบัญชีผู้ใช้</b> — ล็อกอินด้วยรหัสผ่านล้วน
                คุกกี้เก็บ<b>ลายนิ้วมือของรหัส</b> ไม่ใช่ตัวรหัส (แก้ 6 ก.ย. 2569) ·
                ผลตามมาที่ควรรู้: <b>เปลี่ยนรหัสเมื่อไหร่ ทุกเครื่องที่ใช้รหัสนั้นหลุดพร้อมกันทันที
                รวมเครื่องคุณเอง</b> — ตั้งใจให้เป็นแบบนี้ เวลาต้องตัดสิทธิ์ใครจะได้ตัดได้จริง
              </p>
            </div>

            <div className="bg-white border border-gray-200 rounded-md p-4">
              <p className="text-[14px] font-semibold text-gray-900 mb-1.5">เปลี่ยนรหัสผ่าน</p>
              <p className="text-[12.5px] text-gray-600 leading-relaxed">
                รหัสอยู่ในไฟล์ตั้งค่าบนเครื่อง Linode (ไม่ใช่บนเว็บ) แล้วต้องรีสตาร์ตจอหลังร้าน ·
                รหัสแอดมินคือ <code className="text-[11.5px]">SITE_PASSWORD</code> ·
                รหัสพนักงานรายคนคือ <code className="text-[11.5px]">STAFF_PASS_1..8</code>
              </p>
              {/* 🔴 อธิบายว่าทำไมไม่มีปุ่ม — ไม่งั้นคนรอบหน้าจะ "เติมให้ครบ" แล้วได้ฟอร์มหลอก */}
              <p className="text-[11.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-2.5 leading-relaxed">
                ⚠️ <b>ไม่มีปุ่มเปลี่ยนรหัสบนจอนี้โดยตั้งใจ</b> — รหัสอยู่ใน env
                ฟอร์มบนเว็บเปลี่ยนไม่ได้จริง ปุ่มที่กดแล้วไม่มีอะไรเกิดขึ้นอันตรายกว่าไม่มีปุ่ม
                เพราะคนจะเชื่อว่าเปลี่ยนแล้ว ทั้งที่รหัสเดิมยังใช้ได้อยู่
              </p>
              <p className="text-[12.5px] mt-2.5">
                <Link href="/core/settings-users" className="text-[#337ab7] hover:underline">
                  ดูรายชื่อผู้ใช้ทั้งหมดและสิทธิ์ →
                </Link>
              </p>
            </div>
          </div>

          <p className="text-[11.5px] text-gray-400 mt-3 leading-relaxed">
            {/* 🔴 ข้อความเดิม "ของเรายังไม่มีบัญชีผู้ใช้จริง" **เท็จแล้ว** (เจอ 15 ก.ย. 2569)
                มีทะเบียนผู้ใช้จริงที่ lib/staff-users.ts + ฟอร์มเพิ่มที่ /core/settings-users/add
                ที่ยังไม่มีคือ **การตั้งค่ารายคน** (อีเมล · การแจ้งเตือน) ผูกกับบัญชีเหล่านั้น
                ⇒ เขียนให้ตรงว่าขาดอะไร ไม่ใช่บอกว่าไม่มีบัญชีเลย */}
            ZORT เมนูนี้มีชื่อ อีเมล และการแจ้งเตือน<b>รายคน</b> — ของเรามีบัญชีผู้ใช้แล้ว
            {' '}(<Link href="/core/settings-users" className="text-[#337ab7] hover:underline">ตั้งค่า → ผู้ใช้งาน</Link>)
            {' '}แต่<b>ยังไม่มีการตั้งค่ารายคนผูกกับบัญชี</b> จึงมีได้เท่านี้ (ยังไม่ได้ทำ ไม่ใช่ทำไม่ได้) ·
            อยากออกจากระบบเครื่องนี้เครื่องเดียว ใช้ปุ่ม{' '}
            <Link href="/login" className="text-[#337ab7] hover:underline">เข้าสู่ระบบ</Link>{' '}
            แล้วออกจากระบบที่นั่น
          </p>
        </>
        </ZortLookFold>
      )}
    </div>
  )
}

/** หัวตอนแบบ ZORT: วงกลมไอคอนฟ้าอ่อน + ตัวหนา 16 (y253/537 · วัด DOM 30 พ.ย.) */
function หัวZ({ children, ห่างบน, รูป }: { children: React.ReactNode; ห่างบน?: boolean; รูป: React.ReactNode }) {
  return (
    <div className={`flex items-center gap-[8px] w-[615px] pl-[4px] xl:ml-[21px] ${ห่างบน ? 'mt-[33px]' : 'mt-[29px]'} mb-[19px]`}>
      <span data-zone="วงกลมไอคอนหัวตอน (ลายไอคอน ZORT ไม่ลอก · CEO 10:37)" className="w-[27px] h-[27px] ml-[1px] mr-[3px] shrink-0 rounded-full bg-[#d0daff] grid place-items-center">{รูป}</span>{/* 31 ธ.ค. c6 ภาพ s2200/z55: วง ZORT 27 x516–542 · ลายวาดเอง คน+เฟือง / เฟือง (เดิมจุด ●) */}
      <span className="text-[20px] font-medium ml-[2px]">{children}</span>
    </div>
  )
}
/** แถวแบบ ZORT: ป้ายกับช่องชิดบนเท่ากัน · ระยะต่อแถวตาม DOM ZORT (แถวช่องกรอก 60 · แถวทั่วไป 47) */
function แถวZORT({ ป้าย, children, สูง = 47 }: { ป้าย: string; children: React.ReactNode; สูง?: number }) {
  return (
    <div className="flex items-start gap-0" style={{ height: สูง }}>
      <span className="w-[158px] xl:w-[180px] xl:pl-[22px] shrink-0 font-['Boon',sans-serif] text-[16px] font-medium leading-[23px]">{ป้าย}</span>
      <div>{children}</div>
    </div>
  )
}
