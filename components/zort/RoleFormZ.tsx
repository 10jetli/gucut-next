'use client'
// ฟอร์มสิทธิ์การใช้งานแบบ ZORT — ใช้ร่วม /core/settings-roles/new (`/Setting/AddUserRole`) กับ /edit (`/Setting/EditUserRole`)
// ผังวัดจาก DOM ZORT 5 ธ.ค. 2569 (zort-ui/20261205/aur.png · eur.png · eur-form.txt):
//   การ์ดกว้าง 900 · ป้ายหมวดชิดขวาคอลัมน์ 223 (x235) · วิทยุ x473/550/647 · หมวดห่าง 68 มีเส้นคั่น
//   เลือก "ทั้งหมด" ⇒ ใต้หมวดกางกล่องสิทธิ์ย่อย (x473 กว้าง 637 · หัวกล่องเทา · แถวห่าง 27 · ย่อยเยื้อง 30)
// 🔴 สิทธิ์ของระบบเรากำหนดในโค้ด (middleware.ts) — ฟอร์มนี้ **ปิดทุกช่อง** + บรรทัดเตือนเห็นเสมอ ไม่ส่งอะไรออก
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ผังสิทธิ์ZORT, type แถวย่อยZ } from '@/lib/zort-role-tree'

const ตัวเลือกที่สาม: Record<string, string> = {
  'ใบเสนอราคา': 'ดูรายการเท่านั้น', 'รายการขาย': 'ดูรายการเท่านั้น', 'รายการรับคืน': 'ดูรายการเท่านั้น', 'รายการซื้อ': 'ดูรายการเท่านั้น',
  'หน้าสินค้าและหมวดหมู่': 'ดูข้อมูลเท่านั้น', 'หน้าคลังสินค้า': 'บางส่วน', 'หน้าโอนสินค้า': 'ดูข้อมูลเท่านั้น',
  'หน้าผู้ติดต่อ': 'ดูข้อมูลเท่านั้น', 'การเงินพื้นฐาน': 'บางส่วน', 'ตั้งค่า': 'บางส่วน',
}

function หัว({ รูป, children }: { รูป: ReactNode; children: string }) {
  return (
    <p className="flex items-center gap-[10px] h-[30px] text-[17px] font-semibold text-[#3e3e3e]">
      <span aria-hidden className="self-start w-[27px] h-[27px] ml-[1px] mr-[2px] shrink-0 rounded-full bg-[#d0daff] text-[#4165ed] text-[13px] flex items-center justify-center">{รูป}</span>{/* 31 ธ.ค. c6 แถว 102/103 ภาพ s2200: วง ZORT 27 #d0daff ขอบบนเท่าเดิม x254–280 (เดิม 30 #e0e7fd) */}
      {children}
    </p>
  )
}

/** ดูปิด = หน้าตาปิด (เทา) แบบจอแก้ไขของ ZORT · ไม่ปิด = หน้าตาปกติแบบจอเพิ่มของ ZORT แต่ยังกดไม่ได้ (ไม่รับเมาส์/คีย์บอร์ด) */
function ตัวเลือก({ ป้าย, ชนิด = 'radio', เลือก, เหตุ, className = '', ดูปิด = true }: { ป้าย: string; ชนิด?: 'radio' | 'checkbox'; เลือก?: boolean; เหตุ: string; className?: string; ดูปิด?: boolean }) {
  return (
    <label className={`inline-flex items-center gap-[12px] h-[23px] text-[16px] font-medium text-[#3e3e3e] cursor-not-allowed whitespace-nowrap ${className}`} title={เหตุ}>
      <input type={ชนิด} disabled={ดูปิด} aria-disabled checked={!!เลือก} readOnly tabIndex={-1} className={`w-[13px] h-[13px] ${ดูปิด ? 'accent-[#4165ed]' : 'accent-auto'} pointer-events-none`} />{ป้าย}
    </label>
  )
}

/* 6 ธ.ค. วัดตำแหน่งหัวหมวด ZORT เทียบของเรา: หมวดมีกล่องสั้น ~2px ⇒ ช่องล่าง 19 · แถววิทยุมีป้ายกลุ่ม (5 แถว/หมวด) เกิน ~0.5/แถว ⇒ 26.5 */
/** กล่องสิทธิ์ย่อยของหมวด — กลุ่ม (ป้ายซ้าย x471 + ตัวเลือกขวา x592) เรียงตาม ZORT */
function กล่องย่อย({ หัว: ชื่อหัว, แถว, ติ๊ก, เหตุ }: { หัว: string; แถว: แถวย่อยZ[]; ติ๊ก: boolean; เหตุ: string }) {
  const ชุด: ReactNode[] = []
  let ป้ายกลุ่ม: string | null = null; let วิทยุแรกของกลุ่ม = true
  แถว.forEach((r, i) => {
    if ('กลุ่ม' in r) { ป้ายกลุ่ม = r.กลุ่ม; วิทยุแรกของกลุ่ม = true; return }
    const เลือก = ติ๊ก && (r.ชนิด === 'ติ๊ก' || วิทยุแรกของกลุ่ม) /* ทั้งหมด = ติ๊กทุกช่อง · วิทยุเลือกตัวแรก (แสดงทั้งหมด) แบบ ZORT */
    if (r.ชนิด === 'วิทยุ') วิทยุแรกของกลุ่ม = false
    if (r.ขวา) {
      ชุด.push(<div key={i} className="flex h-[26.5px]"><span className="w-[105px] ml-[2px] text-[14px] font-medium text-[#3e3e3e] leading-[23px] whitespace-nowrap"><span className="block max-w-[54px] whitespace-normal break-all leading-[20px] pt-[1.5px]">{ป้ายกลุ่ม ?? ''}</span>{/* 30 ธ.ค. t5: ภาพ z2812b/z103 ป้าย "หมวดหมู่ผู้ติดต่อ" ตัดสองบรรทัด "หมวดหมู่ผู้ / ติดต่อ" ห่าง 20 (กว้างหมึกบรรทัดแรก 51) */}</span>{/* 6 ธ.ค. ภาพ ZORT: ป้ายกลุ่ม x486 · วิทยุ x593 (ของเรา 482/605) */}<ตัวเลือก ป้าย={r.ป้าย} ชนิด="radio" เลือก={เลือก} เหตุ={เหตุ} /></div>)
      ป้ายกลุ่ม = null
    } else {
      ชุด.push(<div key={i} className={`h-[27px] ${r.ย่อย ? 'pl-[30px]' : ''}`}><ตัวเลือก ป้าย={r.ป้าย} ชนิด={r.ชนิด === 'ติ๊ก' ? 'checkbox' : 'radio'} เลือก={เลือก} เหตุ={เหตุ} /></div>)
    }
  })
  return (
    <div className="border border-[#dee2e6] rounded-[4px] px-[12px] pt-[8px] pb-[14px] mt-[10px] first:mt-0">
      <p className="text-[14px] leading-[24px] text-[#868e96]">{ชื่อหัว}</p>
      {ชุด}
    </div>
  )
}

/** เต็ม = สิทธิ์นี้เข้าได้ทุกอย่างจริง (Admin) ⇒ แสดง "ทั้งหมด" + ติ๊กครบแบบ ZORT
 *  ไม่เต็ม/ไม่รู้ = ไม่เลือกอะไรเลย (ไม่เดาว่าสิทธิ์เราเท่ากับช่องไหนของ ZORT) */
export default function RoleFormZ({ หัวเรื่อง, ชื่อสิทธิ์ = '', เต็ม, เหตุ, ค่าตั้งต้นไม่มี, ดูปิด = true }: { หัวเรื่อง: string; ชื่อสิทธิ์?: string; เต็ม?: boolean; เหตุ: string; ค่าตั้งต้นไม่มี?: boolean; ดูปิด?: boolean }) {
  return (
    <div className={`pb-[29px] pt-[22px] pl-[24px]`} title={เหตุ}>{/* DOM ZORT: หัว x230 y83 · การ์ด x230 · เนื้อใน x266 */}
      <Link href="/core/settings-roles" className="inline-flex items-center gap-1 text-[14px] text-[#337ab7] hover:underline">‹ สิทธิ์การใช้งาน</Link>{/* 30 ธ.ค. t5: สีลิงก์กลับแบบ ZORT #337ab7 (ภาพ z2812b/z102 z103) */}
      <h1 className="text-[30px] leading-[30px] font-medium text-[#3e3e3e] mt-[1px]">{หัวเรื่อง}</h1>
      {/* เห็นเสมอ: จอนี้ไม่บันทึกอะไร */}
      {/* โซนบรรทัดเตือน (คลาสอนุมัติล่วงหน้า CEO 1206-080900 · 6 ธ.ค.) — กล่อง = ตัวบรรทัด */}
      <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (CEO 1206-080900 · 6 ธ.ค.)" className="text-[12px] text-amber-800 mt-1 w-fit">⚠️ {เหตุ}</p>
      <div className="mt-[8px] w-full max-w-[900px] bg-white rounded-[6px] pl-[36px] pr-[25px] pt-[18px] pb-[24px] overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="-ml-[13px]"><หัว รูป="ⓘ">ข้อมูลรายละเอียด</หัว></div>{/* ฟอร์มเพิ่ม: ภาพ ZORT 8 ธ.ค. หัวการ์ดชิดซ้ายกว่าเรา 13 */}
          <div className="flex items-center mt-[17px] h-[40px]">
            <span className={`w-[199px] ${ค่าตั้งต้นไม่มี ? 'pr-[28px]' : 'pr-[19px]'} text-right text-[16px] font-medium text-[#3e3e3e]`}>ชื่อสิทธิ์การใช้งาน<span className="text-red-500">*</span></span>
            <input disabled readOnly value={ชื่อสิทธิ์} title={เหตุ} className={`${ค่าตั้งต้นไม่มี ? 'w-[330px]' : 'w-[318px] ml-[8px]'} h-[40px] border border-[#adb5bd] rounded-[4px] px-3 text-[14px] cursor-not-allowed ${ชื่อสิทธิ์ ? 'bg-[#eeeeee]' : 'bg-white'}`} />
          </div>
          <div className={ชื่อสิทธิ์ || เต็ม ? 'mt-[31px]' : ค่าตั้งต้นไม่มี ? 'mt-[51px]' : 'mt-[47px]'}>{/* ฟอร์มเพิ่ม: ภาพ ZORT 8 ธ.ค. 02:52 แถวแรก y376 ของเรา y372 */}<div className="-ml-[13px]"><หัว รูป={<svg aria-hidden width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="#4165ed" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"><path d="M.8 6C2.8 2.6 5.2 1 8 1s5.2 1.6 7.2 5c-2 3.4-4.4 5-7.2 5S2.8 9.4.8 6z" /><circle cx="8" cy="6" r="2.6" /><circle cx="8" cy="6" r=".5" /></svg>}>กำหนดสิทธิ์ต่างๆ</หัว></div></div>
          <div className="mt-0">
            {ผังสิทธิ์ZORT.map((หมวด, i) => {
              const ที่สาม = ตัวเลือกที่สาม[หมวด.ชื่อ]
              /* 📏 ภาพ ZORT /Setting/AddUserRole 8 ธ.ค. 02:52: ฟอร์มเพิ่ม แถว 'หน้าโอนสินค้า' ปุ่มเลือกเป็นสีเทา (ZORT ปิดจนกว่าจะให้สิทธิ์หน้าคลังสินค้า) — ป้ายยังเข้มเหมือนเดิม */
              const โอนปิด = !!ค่าตั้งต้นไม่มี && หมวด.ชื่อ === 'หน้าโอนสินค้า'
              return (
                <div key={หมวด.ชื่อ} className={`relative pt-[20px] ${เต็ม && หมวด.กล่อง.length ? 'pb-[19px]' : 'pb-[24px]'} ${i < ผังสิทธิ์ZORT.length - 1 ? 'border-b border-[#eeeeee]' : ''}`}>
                  <span className="absolute -left-[31px] top-[20px] w-[223px] pr-[15px] text-right text-[16px] font-medium text-[#3e3e3e] leading-[23px]">{หมวด.ชื่อ}</span>
                  <div className="flex gap-[30px] pl-[207px] h-[23px]">
                    <ตัวเลือก ป้าย="ไม่มี" เลือก={!เต็ม && !!ค่าตั้งต้นไม่มี} เหตุ={เหตุ} ดูปิด={ดูปิด || โอนปิด} />
                    <ตัวเลือก ป้าย="ทั้งหมด" เลือก={!!เต็ม} เหตุ={เหตุ} ดูปิด={ดูปิด || โอนปิด} />
                    {ที่สาม && <ตัวเลือก ป้าย={ที่สาม} เหตุ={เหตุ} ดูปิด={ดูปิด || โอนปิด} />}
                  </div>
                  {เต็ม && หมวด.กล่อง.length > 0 && (
                    <div className="ml-[207px] mt-[14px] max-w-[637px]">
                      {หมวด.กล่อง.map((ก) => <กล่องย่อย key={ก.หัว} หัว={ก.หัว} แถว={ก.แถว} ติ๊ก เหตุ={เหตุ} />)}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <button type="button" disabled title={เหตุ}
            className={`ml-[207px] ${ค่าตั้งต้นไม่มี ? 'mt-[20px]' : 'mt-[21px]'} w-[101px] h-[42px] rounded-full bg-[#4165ed] text-white text-[16px] cursor-not-allowed ${ดูปิด ? 'opacity-50' : ''}`}>บันทึก</button>
        </div>
      </div>
    </div>
  )
}
