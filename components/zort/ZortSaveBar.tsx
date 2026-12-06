'use client'
/* 💾 ท้ายฟอร์มเขียนเข้า ZORT แบบจอ ZORT — "กลับ" ซ้าย · "บันทึก + สร้างใหม่" · "บันทึก" ขวา
 *  📏 DOM ZORT /Buy/Add 6 ธ.ค. 2569: กลับ 91×42 สีเทา · บันทึก+สร้างใหม่ 173×42 ขอบ #adb5bd · บันทึก 150×42 พื้น #4165ed · Kanit 16 · มุม 24
 *
 *  🔒 ด่านเดิมครบทุกข้อ (CEO ใบ 1206-082600 ทาง 2):
 *   1. กดปุ่มไหนก็ตาม ⇒ รัน "ทดลองส่ง" (dry-run) ก่อนเสมอ — ไม่มีทางข้าม
 *   2. ทดลองผ่าน ⇒ เปิดกล่องยืนยันที่แสดงผลทดลอง + ปุ่ม "ส่งเข้า ZORT จริง" ที่คนต้องกดเอง
 *      ห้ามยืนยันอัตโนมัติ · โฟกัสเริ่มที่ "ยกเลิก" (กด Enter = ยกเลิก ไม่ใช่ส่ง)
 *   3. ทดลองไม่ผ่าน ⇒ ไม่เปิดกล่อง เหตุขึ้นบนจอตามเดิม (จอเจ้าของแสดง err/ผลเขียน) · ไม่มีปุ่มส่งจริง
 *   4. ตัวกันซ้ำ/ref/กันกดสองครั้งอยู่ใน send() ของจอเจ้าของ — คอมโพเนนต์นี้ไม่แตะ
 *      "บันทึก + สร้างใหม่" = ลำดับเดียวกัน แล้วโหลดจอใหม่ **หลังส่งจริงสำเร็จเท่านั้น** (ได้ ref ใหม่ + ฟอร์มว่าง)
 *   5. ไม่วาดปุ่มที่เราทำไม่ได้จริง (เช่น ZORT "บันทึก + คัดลอกลิงก์")
 *  โหมดของเรา (ไม่ใช่โหมด ZORT) จอเจ้าของคงสองปุ่มเดิม — ไม่ใช้คอมโพเนนต์นี้
 */
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'

export interface ZortSaveBarProps {
  /** ลิงก์ปุ่ม "กลับ" */
  backHref: string
  busy: boolean
  /** รันทดลองส่ง — คืน true เมื่อท่อตอบว่าทดลองผ่าน (dryRun && ok !== false) */
  runDry: () => Promise<boolean>
  /** ส่งจริง — คืน true เมื่อท่อตอบ ok (สร้างเอกสารแล้ว) */
  sendReal: () => Promise<boolean>
  /** ทดลองผ่านแล้วและเนื้อหายังไม่เปลี่ยน (ค่าจากจอเจ้าของ) — ปุ่มส่งจริงในกล่องเปิดเมื่อเป็นจริงเท่านั้น */
  dryOk: boolean
  /** ถ้าส่งจริงไม่ได้ (ยังไม่เปิด / แบบง่าย ฯลฯ) ให้บอกเหตุ — กล่องจะแสดงเหตุแทนปุ่มส่งจริง */
  realBlocked?: ReactNode
  /** สรุปสิ่งที่จะส่ง/ผลทดลอง แสดงในกล่องยืนยัน */
  summary: ReactNode
}

export default function ZortSaveBar({ backHref, busy, runDry, sendReal, dryOk, realBlocked, summary }: ZortSaveBarProps) {
  const [เปิด, setเปิด] = useState<null | 'save' | 'new'>(null)
  const [กำลังส่งจริง, setกำลังส่งจริง] = useState(false)
  const ยกเลิกRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (เปิด) ยกเลิกRef.current?.focus() }, [เปิด])
  useEffect(() => {
    if (!เปิด) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !กำลังส่งจริง) setเปิด(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [เปิด, กำลังส่งจริง])

  const กดบันทึก = async (แบบ: 'save' | 'new') => {
    if (busy) return
    const ผ่าน = await runDry() // ด่าน 1: ทดลองก่อนเสมอ
    if (ผ่าน) setเปิด(แบบ) // ด่าน 2/3: ผ่านเท่านั้นถึงเปิดกล่อง
  }
  const ส่งจริง = async () => {
    if (!dryOk || realBlocked || กำลังส่งจริง) return
    setกำลังส่งจริง(true)
    try {
      const ok = await sendReal()
      if (ok) {
        const แบบ = เปิด
        setเปิด(null)
        if (แบบ === 'new') window.location.reload() // ฟอร์มว่าง + ref ใหม่ เฉพาะหลังส่งจริงสำเร็จ
      }
    } finally { setกำลังส่งจริง(false) }
  }

  const ปุ่ม = "font-['Kanit',sans-serif] text-[16px] leading-[24px] h-[42px] rounded-[24px] disabled:opacity-50"
  return (
    <>
      <div className="flex items-center justify-between mt-[33px]">
        <Link href={backHref} className={`${ปุ่ม} w-[91px] grid place-items-center text-[#868e96] hover:underline`}>กลับ</Link>
        <div className="flex items-center gap-[10px]">
          <button type="button" onClick={() => กดบันทึก('new')} disabled={busy}
            className={`${ปุ่ม} w-[173px] bg-white text-[#3e3e3e] border border-[#adb5bd] hover:bg-gray-50`}>
            {busy && !เปิด ? 'กำลังทดลอง…' : 'บันทึก + สร้างใหม่'}
          </button>
          <button type="button" onClick={() => กดบันทึก('save')} disabled={busy}
            className={`${ปุ่ม} w-[150px] bg-[#4165ed] text-white border border-[#4165ed] hover:opacity-90`}>
            {busy && !เปิด ? 'กำลังทดลอง…' : 'บันทึก'}
          </button>
        </div>
      </div>

      {เปิด && (
        <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="zsb-title">
          <div className="bg-white rounded-[8px] shadow-xl w-full max-w-[560px] max-h-[85vh] overflow-y-auto p-5">
            <p id="zsb-title" className="text-[18px] font-medium text-[#3e3e3e] mb-1">ทดลองส่งผ่านแล้ว — ยืนยันส่งเข้า ZORT จริง?</p>
            <p className="text-[12.5px] text-gray-500 mb-3">
              ยังไม่มีอะไรเข้า ZORT จนกว่าจะกด &ldquo;ส่งเข้า ZORT จริง&rdquo; · ต้องทดลองส่งให้ผ่านก่อนทุกครั้ง · แก้อะไรในฟอร์มหลังทดลอง ต้องปิดกล่องแล้วกดบันทึกใหม่
              {เปิด === 'new' && <> · ส่งสำเร็จแล้วจอจะล้างฟอร์มให้สร้างใบใหม่</>}
            </p>
            <div className="text-[13px]">{summary}</div>
            {realBlocked && <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3">⚠️ {realBlocked}</p>}
            {!realBlocked && !dryOk && <p className="text-[12.5px] text-amber-800 mt-3">⚠️ เนื้อหาเปลี่ยนหลังทดลองส่ง — ปิดกล่องแล้วกดบันทึกใหม่</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button ref={ยกเลิกRef} type="button" onClick={() => setเปิด(null)} disabled={กำลังส่งจริง}
                className="text-[14px] px-5 h-[38px] rounded-full border border-[#adb5bd] text-[#3e3e3e] bg-white">ยกเลิก</button>
              {!realBlocked && (
                <button type="button" onClick={ส่งจริง} disabled={!dryOk || กำลังส่งจริง || busy}
                  className="text-[14px] font-semibold px-5 h-[38px] rounded-full bg-[#4165ed] text-white disabled:opacity-40 disabled:cursor-not-allowed">
                  {กำลังส่งจริง ? 'กำลังส่ง…' : 'ส่งเข้า ZORT จริง'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
