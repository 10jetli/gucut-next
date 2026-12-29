'use client'
// การ์ด "พูดคุย" ท้ายจอรายละเอียดใบแบบ ZORT (โหมด ZORT เท่านั้น · CEO 1 ธ.ค. 13:17)
// 🔴 ห้ามเป็นการ์ดเปล่าที่ดูเหมือน "ไม่มีคอมเมนต์" — ใบใน ZORT อาจมีคอมเมนต์อยู่จริง แต่ ZORT API ไม่ส่งมา
//    ⇒ เขียนบอกในการ์ดเสมอ · ช่องพิมพ์ปิดพร้อมเหตุ (การพิมพ์คอมเมนต์ = เขียนเข้า ZORT · ห้ามผ่านเส้นภายใน)
import { ZORT_ICON_BG } from '@/components/zort'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import { StMark } from '@/components/layout/TopBarActions'

/** ห่างใต้แถวคอมเมนต์: ใบซื้อ/ใบเสนอราคา 15 (การ์ดสูง 240) · ใบโอน 24 (ผู้ตรวจ 1209 · 6 ธ.ค. วัดแยกหน้า ไม่ใช้ค่าเดียวทุกหน้า) */
/** แบบใบ = DOM ZORT ใบเสนอราคา 6 ธ.ค.: หัว→เส้นคั่น 100 · เส้น→ช่องพิมพ์ 21 · ช่องพิมพ์ชิดท้ายการ์ด (สูงรวมเท่าเดิม) */
export default function ZortChatCard({ ห่างบน = 45, ห่างล่าง: ห่างล่างที่ส่ง, แบบใบ = false, หัวลง = 0, เส้นถึงช่อง, ป้ายย่อ = false }: { /** กล่องรูปข้างช่องพิมพ์เป็นป้ายอักษรย่อมีพื้นสี 50x50 (แบบช่องรูปอวตาร ZORT) */ ป้ายย่อ?: boolean; /** เลื่อนหัว+ปุ่มลงในการ์ด (px) */ หัวลง?: number; /** ระยะเส้นคั่น→ช่องพิมพ์ (ไม่ส่ง = ค่าเดิมตามแบบ) */ เส้นถึงช่อง?: number; ห่างบน?: number; ห่างล่าง?: number; แบบใบ?: boolean }) {
  /* ผู้ตรวจ 1234: แบบใบผูกระยะชุดเดียว (28 + pt20/pb27 = สูงเท่าแบบเดิม 24 + pt28/pb32) — ไม่ต้องส่งคู่เอง */
  const ห่างล่าง = ห่างล่างที่ส่ง ?? (แบบใบ ? 28 : 24)
  if (!เหมือนZORT) return null
  return (
    <section style={{ marginTop: ห่างบน }} className="mb-4 bg-white rounded-[6px] px-5 pt-5 pb-[18px]">{/* ZORT: การ์ดพูดคุยห่างการ์ดก่อนหน้า ~90 (มีบรรทัดพับของเราคั่นอยู่แล้ว) */}
      <div className="max-w-[600px] mx-auto">
        <div className="flex items-center gap-3 -mt-1 mb-[20px]" style={หัวลง ? { marginTop: หัวลง - 4 } : undefined}>{/* ภาพ ZORT 22:00 (ใบโอน): หัวสูงกว่าเดิม 4 · ปุ่มแท็กต่ำกว่าเดิม 4 */}
          <span aria-hidden className="w-7 h-7 rounded-full grid place-items-center" style={{ background: ZORT_ICON_BG }}>{/* ไอคอนกล่องข้อความสองใบ เส้นวาดเอง (ไม่ลอกไฟล์ ZORT) */}
            <svg width="16" height="15" viewBox="0 0 16 15" fill="none" stroke="#4165ed" strokeWidth="1.3" strokeLinejoin="round"><path d="M1.5 2.2a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v4.6a1 1 0 0 1-1 1H5.2L3 9.6V7.8h-.5a1 1 0 0 1-1-1z" /><path d="M10.5 5h3a1 1 0 0 1 1 1v4.6a1 1 0 0 1-1 1H13v1.8l-2.2-1.8H7.5a1 1 0 0 1-1-1V7.8" /></svg>
          </span>
          <h2 className="font-['Kanit',sans-serif] text-[20px] font-medium text-[#3e3e3e] m-0">พูดคุย</h2>
        </div>
        {/* ผัง ZORT (REA ev_1ac55508): ปุ่มแท็กคน (เล็ก มีกรอบ) · เส้นคั่น · ST + ช่องพิมพ์ — ข้อความบอกเหตุของเราอยู่ข้างปุ่ม (โซนหมึก) */}
        <div className="flex items-center gap-3" style={{ marginBottom: ห่างล่าง }}>{/* 6 ธ.ค. วัดภาพ ZORT (ใบซื้อ/ใบเสนอราคา): การ์ดพูดคุยสูง 240 — เดิม 249 */}
          <button type="button" disabled title="ปิดไว้ — แท็กคนในคอมเมนต์คือการเขียนเข้า ZORT · ทำได้ที่ ZORT"
            className="inline-grid place-items-center w-[41px] h-[28px] border border-[#adb5bd] rounded-[4px] bg-white cursor-not-allowed">
            <svg aria-hidden width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="#3e3e3e" strokeWidth="1.2"><circle cx="6" cy="4" r="2.6" /><path d="M1.5 13c0-2.8 2-4.4 4.5-4.4s4.5 1.6 4.5 4.4" /><path d="M11 9.5l1.4 1.4 2.6-2.6" /></svg>
          </button>
          <p data-zone="เส้นเตือนของเรา (ZORT ไม่มี) — บอกเหตุการ์ดพูดคุย (CEO 13:17 · ชั้นคำเตือนอนุมัติล่วงหน้า · 7 ธ.ค. เดิมโซนหมึก)" className="font-['Boon',sans-serif] text-[13px] text-[#868e96] m-0">คอมเมนต์ในใบอยู่ใน ZORT — ZORT API ไม่ส่งมา (ใบนี้อาจมีคอมเมนต์อยู่ที่ ZORT)</p>
        </div>
        <div className={`border-t border-[#e9ecef] flex items-start gap-3 ${แบบใบ ? 'pt-[20px] pb-[27px]' : 'pt-[28px] pb-[32px]'}`} style={เส้นถึงช่อง !== undefined ? { paddingTop: เส้นถึงช่อง } : undefined}>
          {/* 29 ธ.ค. กล่องโลโก้ 50x50 ตามช่องรูปของ ZORT (เดิม pt8+โลโก้38 = สูง 46 · วัด3 แถว114) โลโก้ยังอยู่ที่เดิม */}
          {ป้ายย่อ
            ? <span className="w-[50px] h-[50px] shrink-0 grid place-items-center font-black tracking-[-0.06em] leading-none select-none text-[20px] text-[#1f6fd0]" style={{ background: ZORT_ICON_BG }} aria-hidden data-zone="โลโก้ร้าน — ข้อมูลบัญชีร้าน (CEO ใบ 1207-055216)">ST</span>/* 29 ธ.ค. ส้ม-ZORT แถว98 (วัด3): ZORT ช่องนี้เป็นรูปอวตาร 50x50 (ตัวปิดเป็นกล่องเทา) ⇒ ป้ายอักษรย่อร้านมีพื้นสี 50x50 แบบช่องรูป ให้ตัวปิดกฎเดียวกันปิดทั้งสองฝั่ง */
            : <span className="w-[50px] h-[50px] pt-[8px] grid justify-items-center content-start" aria-hidden data-zone="โลโก้ร้าน — ข้อมูลบัญชีร้าน (CEO ใบ 1207-055216)"><StMark size={38} /></span>}
          <textarea disabled rows={2} aria-label="เขียนข้อความ (ปิดไว้)" title="ปิดไว้ — การพิมพ์คอมเมนต์คือการเขียนเข้า ZORT ซึ่ง ZORT API ไม่เปิดให้ · พิมพ์ได้ที่ ZORT"
            placeholder="เขียนข้อความที่นี่...." className="flex-1 h-[52px] border border-[#767676] rounded-[2px] px-[2px] py-[2px] text-[14px] bg-white cursor-not-allowed" />
        </div>
      </div>
    </section>
  )
}
