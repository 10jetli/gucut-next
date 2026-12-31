'use client'
// ร้านค้าออนไลน์ → เพิ่มเซลเพจ — ผังจาก ZORT `/SalePage/Create` (ภาพ+DOM ถ่ายใหม่ 5 ธ.ค. 2569 zort-ui/20261205/28.png · อ่านอย่างเดียว)
// ผัง ZORT: ← กลับ · หัว "สร้าง Sale Page" · การ์ดฟอร์มกว้าง 700 (แท็บ สินค้า/โปรโมชั่น/ขนส่ง/ตั้งค่า สูง 56)
//           → คลังสินค้า* · สินค้าคงเหลือ (สวิตช์ติดลบได้) · สินค้า* + เลือกสินค้า · ชื่อ Sale Page* + ลิงก์ shop.zalepage.net · รูป Slideshow* (กล่องลากวาง)
//           · Uploaded Images · ขายแล้ว · ติดต่อร้านค้า (Line ID/Facebook/Instagram/Lazada/Shopee) · รายละเอียด (ปุ่มบล็อก 6 ชนิด · ตัวแก้อักษร · ปุ่ม Call to Action) · บันทึก
//           ขวา: แผง Preview (กล่องรูป · โลโก้+ชื่อบริษัท · ปุ่ม Buy Now)
// 🔴 ZORT ไม่เปิด API เซลเพจ (ดูหัวไฟล์จอรายการ /core/salepages) ⇒ **สร้างจากระบบเราไม่ได้** — ทุกช่องปิด เหตุใน title
//    + บรรทัดเตือนบนจอเห็นเสมอ (ห้ามมีช่องที่กรอกแล้วค่าหายเงียบ ๆ) · ร้านใช้ gucut.com แทนเซลเพจอยู่แล้ว
import { RDW_ICONS } from '@/components/zort/rdw-icons'
import Link from 'next/link'
import { useState } from 'react'
import { useCompanyName, ย่อนิติบุคคล } from '@/components/layout/TopBar'

const เหตุ = 'ZORT ไม่เปิด API เซลเพจ — จอนี้สร้างเซลเพจไม่ได้ (สร้างที่ ZORT)'
const ช่อง = 'w-full h-[40px] border border-[#ced4da] rounded-[6px] bg-white px-4 text-[16px] text-[#3e3e3e] placeholder:text-[#adb5bd] cursor-not-allowed'
const ป้าย = "block text-[16px] leading-[24px] font-semibold text-[#3e3e3e] mb-2"
const แท็บ = ['สินค้า', 'โปรโมชั่น', 'ขนส่ง', 'ตั้งค่า'] as const

/** ตัวย่อในกรอบโลโก้ preview — ย่อจากชื่อบริษัทที่ดึงสด (เดิมพิมพ์ "ST" ตายตัว · คุณ1-ZORT 31 ธ.ค. ข้อ 3)
 *  ตัดคำนำหน้า/ท้ายนิติบุคคล แล้วเอาอักษรแรกของ 2 คำแรก (ข้ามสระหน้า เ แ โ ใ ไ) · ไม่มีชื่อ = กรอบว่าง */
function อักษรย่อร้าน(ชื่อ: string): string {
  const แกน = ชื่อ.replace(/^(บริษัท|ห้างหุ้นส่วนจำกัด|บจก\.|หจก\.|บมจ\.)\s*/, '').replace(/\s*จำกัด(\s*\(มหาชน\))?$/, '').trim()
  return แกน.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => (w.replace(/^[เแโใไ]/, '')[0] ?? '').toUpperCase()).join('')
}

export default function SalePageCreate() {
  const [แท็บที่เปิด, setแท็บ] = useState<(typeof แท็บ)[number]>('สินค้า')
  const บริษัท = useCompanyName()
  return (
    <div className="flex flex-wrap xl:flex-nowrap gap-[44px] xl:gap-[50px] xl:pl-[48px] pb-[88px] -mt-[3px] [&_h1]:[font-family:Boon,sans-serif] [&_button]:[font-family:Boon,sans-serif]" title={เหตุ}>{/* DOM ZORT 6 ธ.ค.: หัว/แท็บ/ปุ่มใช้ Boon (ของกลางเราตั้ง h1/button เป็น Kanit) */}{/* 5 ธ.ค. DOM ZORT: ฟอร์มเริ่ม x260 · หัว y87 · ภาพ ledger 28 ธ.ค. (z42): การ์ดฟอร์ม x254–953 · Preview x1004 ⇒ pl 54→48 · gap 44→50 ให้ Preview คงที่ */}
      <div className="w-full max-w-[700px]">
        <Link href="/core/salepages" className="inline-flex items-center gap-1.5 text-[16px] text-[#868e96] hover:underline">← กลับ</Link>
        <div className="flex flex-wrap items-end gap-x-4 mt-[8px]">
          <h1 className="text-[24px] font-medium text-[#161616] leading-[36px]">สร้าง Sale Page</h1>
          {/* เห็นเสมอ: จอนี้ไม่ส่งอะไรเข้า ZORT */}
          {/* data-zone: บรรทัดเตือน "สร้างจากจอนี้ไม่ได้" ZORT ไม่มี — ยกเว้นตอนเทียบภาพเฉพาะกล่องนี้ (CEO 1206-044137 · รายงานทั้งก่อน/หลังโซน) · ถอดเมื่อจอนี้สร้างเซลเพจได้จริง */}
          <p data-zone="บรรทัดเตือนแก้จากจอนี้ไม่ได้ (CEO 1206-044137)" className="text-[12px] text-amber-800 pb-1.5">⚠️ {เหตุ}</p>
        </div>
        <div className="mt-[16px] mb-[7px] bg-white rounded-[6px] shadow-[0_1px_3px_#0000001a]">
          <div className="flex bg-[#e8ecef] rounded-t-[6px]">
            {แท็บ.map((t) => (
              <button key={t} type="button" onClick={() => setแท็บ(t)}
                className={`flex-1 h-[56px] text-[16px] font-medium ${แท็บที่เปิด === t ? 'text-[#161616]' : 'text-[#a7a7a7]'}`}>{t}</button>
            ))}
          </div>
          {แท็บที่เปิด !== 'สินค้า' ? (
            <p className="px-4 py-10 text-[14px] text-[#868e96]">แท็บ{แท็บที่เปิด}ของ ZORT — {เหตุ}</p>
          ) : (
          <div className="px-4 pt-4 pb-[17px]">
            <label className={ป้าย}>คลังสินค้า <span className="text-red-500">*</span></label>
            <select disabled title={เหตุ} className={`${ช่อง} appearance-auto`}><option>เลือกคลังสินค้า</option></select>
            <p className={ป้าย} style={{ marginTop: 16 }}>สินค้าคงเหลือ</p>
            <span aria-disabled="true" className="flex items-center gap-3 h-[24px] text-[16px] text-[#3e3e3e] cursor-not-allowed" title={เหตุ}>
              <span className="w-[34px] h-[20px] rounded-full bg-[#ced4da] relative" aria-hidden><span className="absolute left-[2px] top-[2px] w-[16px] h-[16px] rounded-full bg-white" /></span>
              สินค้าคงเหลือติดลบได้ (สำหรับสินค้า pre-order)
            </span>
            <label className={ป้าย} style={{ marginTop: 16 }}>สินค้า <span className="text-red-500">*</span></label>
            <input disabled title={เหตุ} placeholder="ชื่อสินค้า" className={ช่อง} />
            <p className="text-[14px] leading-[21px] text-[#3e3e3e]" style={{ marginTop: 5 }}>ใส่ชื่อสินค้า เพื่อเริ่มสร้าง Sale page</p>
            <div className="h-[72px] rounded-[6px] bg-[#eff2f9] flex items-center justify-end px-4" style={{ marginTop: 12 }}>
              <button type="button" disabled title={เหตุ} className="h-[28px] px-3 text-[12px] bg-white border border-[#ced4da] rounded-[4px] cursor-not-allowed">เลือกสินค้า</button>
            </div>
            <label className={ป้าย} style={{ marginTop: 16 }}>ชื่อ Sale Page <span className="text-red-500">*</span></label>
            <input disabled title={เหตุ} placeholder="ตั้งชื่อ Salepage" className={ช่อง} />
            <div className="flex" style={{ marginTop: 16 }}>
              <span className="h-[40px] px-4 flex items-center bg-[#edf2f7] border border-[#ced4da] rounded-l-[6px] text-[16px] text-[#3e3e3e] whitespace-nowrap">https://shop.zalepage.net/</span>
              <input disabled title={เหตุ} className={`${ช่อง} !rounded-l-none -ml-px`} />
            </div>
            <label className={ป้าย} style={{ marginTop: 32 }}>รูป Slideshow <span className="text-red-500">*</span></label>
            <p className="text-[14px] text-[#3e3e3e] leading-[21px]">แนะนำภาพขนาด 600x600 pixels และเป็นสี่เหลี่ยมจัตุรัส<br />นามสกุลไฟล์ที่ต้องการ jpg, png ขนาดไฟล์ไม่เกิน 1000 kB.<br />ใส่ได้สูงสุด 8 รูป.</p>
            <div aria-disabled="true" style={{ marginTop: 15 }} className="h-[120px] border border-dashed border-[#4165ed] rounded-[6px] bg-[#4165ed1a] flex flex-col items-center justify-center text-[#4165ed] cursor-not-allowed" title={เหตุ}>
              <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden><path d="M13 1v24M1 13h24" stroke="currentColor" strokeWidth="2" /></svg>
              <span className="text-[14px] mt-1">ลาก&amp;วาง รูปของคุณที่นี่ หรือ กดเพื่อ browse...</span>
            </div>
            <p className={`${ป้าย} !mb-0`} style={{ marginTop: 14 }}>Uploaded Images (0)</p>
            <p className="text-[14px] leading-[21px] text-[#868e96]">ลากที่รูปเพื่อเรียงลำดับรูปใน slideshow</p>
            <hr className="border-[#e9ecef]" style={{ marginTop: 24, marginBottom: 23 }} />
            <label className={ป้าย}>ขายแล้ว</label>
            <input disabled title={เหตุ} placeholder="ขายแล้ว" className={ช่อง} />
            <p className={`${ป้าย} !mb-0`} style={{ marginTop: 16 }}>ติดต่อร้านค้า</p>
            <div className="space-y-4" style={{ marginTop: 16 }}>
              {['Line ID', 'Facebook URL', 'Instagram URL', 'Lazada URL', 'Shopee URL'].map((t) => (
                <div key={t} className="flex">
                  <span className="w-[145px] shrink-0 h-[40px] px-4 flex items-center bg-[#edf2f7] border border-[#ced4da] rounded-l-[6px] text-[16px] text-[#3e3e3e]">{t}</span>
                  <input disabled title={เหตุ} aria-label={t} className={`${ช่อง} !rounded-l-none -ml-px`} />
                </div>
              ))}
            </div>
            <hr className="border-[#e9ecef]" style={{ marginTop: 20, marginBottom: 19 }} />
            <p className={`${ป้าย} !mb-4`}>รายละเอียด</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">{/* ตรวจ 20:38: มือถือ 3 คอลัมน์ ไม่ล้นทับกัน */}
              {['อักษร', 'รูป', 'YouTube\nVideo', 'Marketplace Button', 'Social\nButton', 'Call to Action'].map((t) => (
                <button key={t} type="button" disabled title={เหตุ} className="h-[56px] px-1 border border-dashed border-[#4165ed] rounded-[6px] bg-[#4165ed1a] text-[12px] text-[#161616] leading-[18px] whitespace-pre-line cursor-not-allowed">{t}</button>
              ))}
            </div>
            <div className="rounded-[6px] border border-[#e9ecef] overflow-hidden" style={{ marginTop: 16 }}>
              <p className="bg-[#eff2f9] h-[56px] px-4 flex items-center text-[16px] text-[#3e3e3e]">อักษร</p>
              {/* DOM ZORT 6 ธ.ค. (react-draft-wysiwyg): แถบ y1668 สูง 69 padding 6/5/0 เส้นล่าง #e8ecef
                  แถว 1 ปุ่ม 7 อัน y1679 (กล่อง 20 สูง · ขอบ #f1f1f1 · ห่าง 8) + ดรอปดาวน์ 110/60/115 สูง 30 · แถว 2 ปุ่ม 17 อัน y1710 · ช่องพิมพ์ y1742 สูง 56 */}
              <div className="pt-[6px] pl-[5px] pr-[5px] border-b border-[#e8ecef] text-[12px] text-[#222]" aria-hidden>
                <div className="flex flex-wrap items-center min-h-[30px] mb-[6px] gap-y-[6px]">{/* ตัดบรรทัดได้บนจอแคบ (ผู้ตรวจ 0738 ข้อ 2) */}
                  {RDW_ICONS.slice(0, 7).map((g, k) => (
                    <span key={k} title={เหตุ} aria-label={g.t || undefined} style={{ width: g.w, opacity: g.op }} className="mx-[4px] h-[20px] border border-[#f1f1f1] rounded-[2px] grid place-items-center"><img src={g.src} alt="" /></span>
                  ))}
                  {[['Normal', 110], ['16', 60], ['Font', 115]].map(([t, w]) => (
                    <span key={t} style={{ width: w as number }} className="mx-[3px] h-[30px] px-[5px] border border-[#f1f1f1] rounded-[2px] flex items-center justify-between text-[14px]">{t}<span className="text-[12px]">▼</span></span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center min-h-[20px] mb-[6px] gap-y-[6px]">
                  {RDW_ICONS.slice(7).map((g, k) => (
                    <span key={k} title={เหตุ} aria-label={g.t || undefined} style={{ width: g.w, opacity: g.op }} className="mx-[4px] h-[20px] border border-[#f1f1f1] rounded-[2px] grid place-items-center"><img src={g.src} alt="" /></span>
                  ))}
                </div>
              </div>
              <div className="h-[58px]" />
            </div>
            <div className="rounded-[6px] border border-[#e9ecef]" style={{ marginTop: 16 }}>
              {/* DOM ZORT: หัวการ์ดมีปุ่มเลื่อนขึ้น/ลง 40×40 + ปุ่มลบวงแดง 24 · ช่องค่าตั้งต้นของฟอร์ม ZORT (ไม่ใช่ข้อมูลร้าน) · สีมีกล่องสี 40 ซ้าย · ปุ่มล้าง 20 ขวา */}
              <div className="bg-[#eff2f9] h-[56px] pl-4 pr-[14px] flex items-center gap-3 text-[16px] text-[#3e3e3e]">
                <svg aria-hidden width="20" height="14" viewBox="0 0 20 14" stroke="#4165ed" strokeWidth="1.6" strokeLinecap="round"><path d="M1 1h18M1 7h18M1 13h18" /></svg><span className="flex-1">ปุ่ม Call to Action</span>{/* 6 ธ.ค. ภาพ ZORT: ไอคอนเส้น (เดิมตัวอักษร ☰ ⌃ ⌄ ×) */}
                <button type="button" disabled title={เหตุ} aria-label="เลื่อนขึ้น" className="w-[40px] h-[40px] grid place-items-center cursor-not-allowed"><svg aria-hidden width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="#868e96" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M1 9l8-8 8 8" /></svg></button>
                <button type="button" disabled title={เหตุ} aria-label="เลื่อนลง" className="w-[40px] h-[40px] -ml-2 grid place-items-center cursor-not-allowed"><svg aria-hidden width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="#868e96" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M1 1l8 8 8-8" /></svg></button>
                <button type="button" disabled title={เหตุ} aria-label="ลบ" className="w-[24px] h-[24px] ml-2 rounded-full bg-[#f03e3e] grid place-items-center cursor-not-allowed"><svg aria-hidden width="10" height="10" viewBox="0 0 10 10" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"><path d="M1 1l8 8M9 1L1 9" /></svg></button>
              </div>
              <div className="p-4 space-y-2">
                {[['อักษร', 'Buy Now', ''], ['Link', '', 'https://'], ['Background', '#3821C6', 'สี'], ['สีตัวอักษร', '#FFFFFF', 'สี']].map(([t, v, ph]) => (
                  <div key={t} className="flex relative">
                    <span className="w-[146px] shrink-0 h-[40px] px-4 whitespace-nowrap flex items-center bg-[#edf2f7] border border-[#ced4da] rounded-l-[6px] text-[15px] text-[#3e3e3e]">{t}</span>
                    {ph === 'สี' && <span className="absolute left-[146px] top-0 w-[40px] h-[40px] grid place-items-center" aria-hidden><span className="w-[20px] h-[20px] border border-[#ced4da]" style={{ background: v }} /></span>}
                    <input disabled readOnly title={เหตุ} aria-label={t} value={v} placeholder={ph === 'สี' ? '' : ph}
                      className={`${ช่อง} !rounded-l-none -ml-px !text-[#3e3e3e] ${ph === 'สี' ? '!pl-[41px]' : ''}`} />
                    {v && <span className="absolute right-[10px] top-[10px] w-[20px] h-[20px] rounded-full bg-[#adb5bd] text-white text-[12px] grid place-items-center" aria-hidden>×</span>}
                  </div>
                ))}
              </div>
            </div>
            {/* 📏 ภาพ ZORT 6 ธ.ค.: เส้นคั่นเต็มกว้างการ์ด 16px เหนือปุ่ม · ใต้ปุ่ม 16 · ตัวหนา */}<div style={{ marginTop: 40 }} className="-mx-4 px-4 pt-[15px] border-t border-[#ececec]"><button type="button" disabled title={เหตุ} className="w-full h-[40px] rounded-full bg-[#4165ed] text-white text-[16px] font-semibold cursor-not-allowed">บันทึก</button></div>
          </div>
          )}
        </div>
      </div>
      <aside className="w-full max-w-[420px] bg-white px-4 pt-[21px] min-h-[600px] min-[1440px]:fixed min-[1440px]:top-[52px] min-[1440px]:bottom-0 min-[1440px]:right-[16px] min-[1440px]:w-[420px] min-[1440px]:pt-[24px] min-[1440px]:z-[5] min-[1440px]:overflow-y-auto" aria-label="ตัวอย่างเซลเพจ">{/* ภาพ ZORT: คอลัมน์ Preview ติดจอ ใต้แถบบน (y52) ยาวถึงล่างสุด ทับท้ายเว็บ
          ⚠️ ติดจอเฉพาะจอ ≥1440 (ฟอร์มจบ x960 · แผงเริ่ม x1004 ไม่ทับ) — จอ 1280–1439 แผงอยู่ในแถวปกติ ไม่ทับฟอร์ม (ผู้ตรวจ 0738 ข้อ 1) */}
        {/* วัดภาพ ZORT 6 ธ.ค.: หัว Preview 20px y81 · ปุ่มพับ 40×40 · เส้นใต้ y132 #dedede · กล่องรูป y157–402 #eff2f9 · แถบ 464–484 #f8f8f8 · ชื่อร้าน y512 · Buy Now y608 */}
        <div className="flex items-start justify-between h-[56px] border-b border-[#dedede]">
          <span className="text-[20px] leading-[30px] mt-[5px] text-[#3e3e3e]">Preview</span>
          <span className="w-[40px] h-[40px] grid place-items-center text-[#868e96] text-[18px]" aria-hidden>⌄</span>
        </div>
        <div className="mt-[24px] h-[245px] bg-[#eff2f9]" />
        <div className="mt-[62px] h-[20px] bg-[#f8f8f8]" />
        {/* CEO ใบ 1207-055216: โลโก้ร้าน = ข้อมูลบัญชีร้าน (แบบชื่อบริษัทแถบบน) ⇒ data-zone เฉพาะกรอบโลโก้ · กรอบ 64×64 ตำแหน่งตรงภาพ ZORT (x1020 y512 · ชื่อบริษัท x1100 ⇒ ห่าง 16) · 29 ธ.ค. วัด3 zc1h/z42: กล่องโลโก้ ZORT 64×64 (เดิมเรา 60) · Buy Now ขยับขึ้น 4 คงตำแหน่งเดิม */}
        <div className="flex items-start gap-4 mt-[29px]">
          <span data-zone="โลโก้ร้าน — ข้อมูลบัญชีร้าน (CEO ใบ 1207-055216)" className="w-[64px] h-[64px] shrink-0 rounded bg-[#e9ecef] grid place-items-center text-[16px] font-bold text-[#4165ed]">{บริษัท ? อักษรย่อร้าน(บริษัท) : ''}</span>
          <span className="text-[16px] leading-[24px] font-medium text-[#3b4fc4] mt-0">{บริษัท ? ย่อนิติบุคคล(บริษัท) : ''}</span>
        </div>
        <div className="mt-[31px] h-[48px] rounded-[6px] bg-[#3821C6] text-white text-[18px] font-semibold grid place-items-center">Buy Now</div>
      </aside>
    </div>
  )
}
