/* 🧭 แถบขั้นแบบ ZORT /Pickandpack/Main (รับสินค้า type=1 · แพ็คสินค้า type=2 ผังเดียวกัน) — ตัวร่วมสองจอ
 *  📐 การ์ดขาวไม่มีขอบ · สามขั้นกลางจอ ต่อด้วยเส้นประ · ขั้นปัจจุบัน = วงน้ำเงินทึบ ไอคอนขาว · ขั้นอื่น = ไอคอนเส้นน้ำเงิน ไม่มีวง
 *  📏 วัด DOM 21 ต.ค. 2569: ขั้นกว้าง 110 ห่างกัน 215 (รวม 540) · วง 36 ไอคอน 18 · ป้าย Kanit 14 / 12 · การ์ดช่องในบนล่าง 12
 *  🎨 ไอคอนวาดเอง (แว่นขยาย · กล่อง · กล่องมีถูก) — ไม่ใช้ไอคอนของ ZORT */

/** ไอคอนขั้นที่ i (0 แว่นขยาย · 1 กล่อง · 2 กล่องมีถูก) — จอที่มีแถบขั้นแบบเดิมใช้ร่วมได้ */
export function ไอคอนขั้น({ i, สี, ขนาด = 22 }: { i: number; สี: string; ขนาด?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={ขนาด} height={ขนาด} fill="none" stroke={สี} strokeWidth={i === 0 ? 3.2 : 1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{/* 6 ธ.ค. DOM ZORT: ขั้น 1 แว่นทึบหนา (solid) · กล่องเส้นบาง (light) ขนาด 18 */}
      {i === 0 && <><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></>}
      {/* 6 ธ.ค. ภาพ ZORT /Pickandpack/Main: กล่องมองหน้าตรง (ฝา + เทปกลาง) · ขั้น 3 มีวงถูกมุมขวาล่าง */}
      {/* กล่องสี่เหลี่ยม: เส้นฝาที่ 1/3 · รอยต่อกลางฝา · ขั้น 3 มีวงถูกมุมขวาล่างทับขอบ */}
      {(i === 1 || i >= 3) && <><path d="M4 10l1.4-4.9A1.5 1.5 0 0 1 6.8 4h10.4a1.5 1.5 0 0 1 1.4 1.1L20 10v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" /><path d="M4 10h16M12 4v6" /></>}{/* ขั้น 4 ขึ้นไป (ถ้ามีจอใช้) = กล่อง · ผู้ตรวจ 0814 ข้อ 3 */}
      {i === 2 && <><path d="M13 20H5.5A1.5 1.5 0 0 1 4 18.5V10l1.4-4.9A1.5 1.5 0 0 1 6.8 4h10.4a1.5 1.5 0 0 1 1.4 1.1L20 10v3" /><path d="M4 10h16M12 4v6" /><circle cx="18" cy="18" r="4.2" /><path d="M16.2 18.1l1.3 1.3 2.3-2.5" /></>}
    </svg>
  )
}

export default function StepperZ({ steps, at }: { steps: readonly string[]; at: number }) {
  return (
    <div className="bg-white rounded-[6px] mt-px py-[11px] mb-[30px] flex justify-center">{/* 5 ธ.ค. วัดภาพ ZORT 11+15: การ์ด y125–223 (สูง 98) · ห่างการ์ดหลัก 30 */}
      <div className="flex items-start w-full max-w-[540px]">
        {steps.map((s, i) => (
          <div key={s} className="flex items-start flex-1 last:flex-none">
            <div className="flex flex-col items-center w-[110px] shrink-0">
              <div className="w-9 h-9 rounded-full grid place-items-center" style={i === at ? { background: '#4165ed' } : undefined}>
                <ไอคอนขั้น i={i} สี={i === at ? '#fff' : '#4165ed'} ขนาด={i === 0 ? 20 : 24} />
              </div>
              <p className={`font-['Kanit',sans-serif] text-[14px] leading-[14px] mt-2 ${i <= at ? 'text-[#3e3e3e]' : 'text-[#ced4da]'}`}>{`ขั้นตอนที่ ${i + 1}`}</p>{/* 31 ธ.ค. c22: ข้อความก้อนเดียวแบบ ZORT (เดิม JSX แยกเลขเป็นโหนดเดี่ยว ⇒ ตัวปิดมองเป็นตัวเลขข้อมูลแล้วปิดเป็นจุดฝั่งเราฝั่งเดียว) */}
              <p className={`font-['Kanit',sans-serif] text-[12px] leading-[18px] ${i <= at ? 'text-[#868e96]' : 'text-[#ced4da]'}`}>{s}</p>
            </div>
            {i < steps.length - 1 && <div className="flex-1 border-t border-dashed border-[#ced4da] mt-[17px] -mx-[36px]" />}
          </div>
        ))}
      </div>
    </div>
  )
}
