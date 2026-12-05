/* 🧭 แถบขั้นแบบ ZORT /Pickandpack/Main (รับสินค้า type=1 · แพ็คสินค้า type=2 ผังเดียวกัน) — ตัวร่วมสองจอ
 *  📐 การ์ดขาวไม่มีขอบ · สามขั้นกลางจอ ต่อด้วยเส้นประ · ขั้นปัจจุบัน = วงน้ำเงินทึบ ไอคอนขาว · ขั้นอื่น = ไอคอนเส้นน้ำเงิน ไม่มีวง
 *  📏 วัด DOM 21 ต.ค. 2569: ขั้นกว้าง 110 ห่างกัน 215 (รวม 540) · วง 36 ไอคอน 18 · ป้าย Kanit 14 / 12 · การ์ดช่องในบนล่าง 12
 *  🎨 ไอคอนวาดเอง (แว่นขยาย · กล่อง · กล่องมีถูก) — ไม่ใช้ไอคอนของ ZORT */

/** ไอคอนขั้นที่ i (0 แว่นขยาย · 1 กล่อง · 2 กล่องมีถูก) — จอที่มีแถบขั้นแบบเดิมใช้ร่วมได้ */
export function ไอคอนขั้น({ i, สี, ขนาด = 22 }: { i: number; สี: string; ขนาด?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={ขนาด} height={ขนาด} fill="none" stroke={สี} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {i === 0 && <><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></>}
      {/* 6 ธ.ค. ภาพ ZORT /Pickandpack/Main: กล่องมองหน้าตรง (ฝา + เทปกลาง) · ขั้น 3 มีวงถูกมุมขวาล่าง */}
      {i >= 1 && <><rect x="3" y="4" width="18" height="5" rx="1" /><path d={i === 2 ? 'M4.5 9v10a1 1 0 0 0 1 1h6' : 'M4.5 9v10a1 1 0 0 0 1 1h13'} /><path d="M12 4v5" /></>}
      {i === 1 && <path d="M19.5 9v10a1 1 0 0 1-1 1" />}
      {i === 2 && <><path d="M19.5 9v3" /><circle cx="17.5" cy="17.5" r="4" /><path d="M15.8 17.6l1.2 1.2 2.2-2.4" /></>}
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
                <ไอคอนขั้น i={i} สี={i === at ? '#fff' : '#4165ed'} ขนาด={i === 0 ? 18 : 22} />
              </div>
              <p className={`font-['Kanit',sans-serif] text-[14px] leading-[14px] mt-2 ${i <= at ? 'text-[#3e3e3e]' : 'text-[#ced4da]'}`}>ขั้นตอนที่ {i + 1}</p>
              <p className={`font-['Kanit',sans-serif] text-[12px] leading-[18px] ${i <= at ? 'text-[#868e96]' : 'text-[#ced4da]'}`}>{s}</p>
            </div>
            {i < steps.length - 1 && <div className="flex-1 border-t border-dashed border-[#ced4da] mt-[17px] -mx-[28px]" />}
          </div>
        ))}
      </div>
    </div>
  )
}
