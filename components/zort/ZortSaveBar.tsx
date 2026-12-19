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
 *      ส่งจริงแล้วกล่องแสดงผล (สำเร็จ/ไม่แน่ชัด + เหตุ) ให้คนรับทราบก่อนเสมอ — ไม่ปิด/ไม่โหลดเอง
 *      "บันทึก + สร้างใหม่" = ลำดับเดียวกัน แล้วโหลดจอใหม่เมื่อคนกด "รับทราบ" หลังส่งจริงสำเร็จเท่านั้น (ได้ ref ใหม่)
 *   ⚠️ จอที่เรียกใช้ต้องส่งด้วยเลขอ้างอิง (ref) ที่สร้างครั้งเดียวตอนเปิดจอ และท่อกันซ้ำด้วยเลขนั้น (06/12/17 ตรวจแล้ว 6 ธ.ค.)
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
  /** ข้อความผิดพลาดของจอเจ้าของ (เช่น เน็ตหลุดตอนส่งจริง) — ต้องเห็นในกล่อง ไม่ใช่ซ่อนหลังฉาก (ผู้ตรวจ 0844 P2-1) */
  err?: string
  /** จอเจ้าของล็อกฟอร์มแล้ว (เช่น 06: กดส่งจริงไปแล้วไม่ว่าผลไหน) ⇒ ปิดทุกปุ่ม */
  ล็อก?: boolean
  /** ระยะการ์ด→แถวปุ่ม (ค่าตั้งต้น 33 ตาม ZORT) — จอที่มีบรรทัดเตือนอยู่เหนือปุ่ม (ในลำดับปกติ) ลดลงเท่าความสูงบรรทัดนั้น */
  ห่างบน?: number
  /** ภาพ ZORT /Sell/Add: มีปุ่ม "บันทึก + คัดลอกลิงก์" ซ้ายสุดของกลุ่มปุ่ม — เราไม่มีลิงก์ให้ลูกค้าของใบ ⇒ ปุ่มเทาปิด (นับแบบ ZORT) */
  ปุ่มคัดลอกลิงก์?: boolean
}

export default function ZortSaveBar({ backHref, busy, runDry, sendReal, dryOk, realBlocked, summary, ล็อก = false, err = '', ห่างบน = 33, ปุ่มคัดลอกลิงก์ = false }: ZortSaveBarProps) {
  const [เปิด, setเปิด] = useState<null | 'save' | 'new'>(null)
  const [กำลังส่งจริง, setกำลังส่งจริง] = useState(false)
  /** สถานะกล่อง: ยืนยัน → (ส่งจริง) → สำเร็จ | ไม่แน่ชัด · สองสถานะหลังไม่มีปุ่มส่งจริง */
  const [ขั้น, setขั้น] = useState<'ยืนยัน' | 'สำเร็จ' | 'ไม่แน่ชัด'>('ยืนยัน')
  const ยกเลิกRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (เปิด) ยกเลิกRef.current?.focus() }, [เปิด, ขั้น])
  useEffect(() => {
    if (!เปิด) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !กำลังส่งจริง && !(ขั้น === 'สำเร็จ' && เปิด === 'new')) setเปิด(null) /* สำเร็จแบบสร้างใหม่ ต้องกดรับทราบ (โหลดจอ ref ใหม่) — ผู้ตรวจ 0914 P3-4 */ }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [เปิด, กำลังส่งจริง, ขั้น])

  const กดบันทึก = async (แบบ: 'save' | 'new') => {
    if (busy || ล็อก) return
    const ผ่าน = await runDry() // ด่าน 1: ทดลองก่อนเสมอ
    if (ผ่าน) { setขั้น('ยืนยัน'); setเปิด(แบบ) } // ด่าน 2/3: ผ่านเท่านั้นถึงเปิดกล่อง
  }
  const ส่งจริง = async () => {
    if (!dryOk || realBlocked || กำลังส่งจริง || ล็อก || ขั้น !== 'ยืนยัน') return
    setกำลังส่งจริง(true)
    try {
      /* ผู้ตรวจ 0844: ส่งจริงแล้ว **ไม่ปิดกล่องเอง ไม่โหลดจอเอง** — แสดงผล (เลขเอกสาร/คำเตือน/เหตุ) ให้คนกดรับทราบก่อน
         ไม่สำเร็จ/ไม่รู้ผล ⇒ ไม่มีปุ่มส่งซ้ำในกล่องนี้ ต้องปิดแล้วกดบันทึกใหม่ (ทดลองก่อนอีกรอบ · ref เดิมกันซ้ำถ้าใบแรกเข้าไปแล้ว) */
      const ok = await sendReal()
      setขั้น(ok ? 'สำเร็จ' : 'ไม่แน่ชัด')
    } catch { setขั้น('ไม่แน่ชัด') } finally { setกำลังส่งจริง(false) }
  }

  const ปุ่ม = "font-['Kanit',sans-serif] text-[16px] leading-[24px] h-[42px] rounded-[24px] disabled:opacity-50"
  return (
    <>
      <div className="flex items-center justify-between mb-[27px]" style={{ marginTop: ห่างบน }}>{/* ภาพ ZORT: ปุ่ม→ท้ายเว็บ 89 (วัด 12 + ใบเสนอราคา ⇒ +27 ตรงสุด) */}
        <Link href={backHref} className={`${ปุ่ม} w-[91px] grid place-items-center text-[#868e96] hover:underline`}>กลับ</Link>
        <div className="flex items-center gap-[10px]">
          {ปุ่มคัดลอกลิงก์ && <button type="button" disabled title="ZORT สร้างลิงก์ของใบให้ลูกค้า — จอนี้ทำไม่ได้"
            className={`${ปุ่ม} w-[192px] bg-white text-[#3e3e3e] border border-[#adb5bd] cursor-not-allowed !opacity-100`}>บันทึก + คัดลอกลิงก์</button>}
          <button type="button" onClick={() => กดบันทึก('new')} disabled={busy || ล็อก}
            className={`${ปุ่ม} w-[173px] bg-white text-[#3e3e3e] border border-[#adb5bd] hover:bg-gray-50`}>
            {busy && !เปิด ? 'กำลังทดลอง…' : 'บันทึก + สร้างใหม่'}
          </button>
          <button type="button" onClick={() => กดบันทึก('save')} disabled={busy || ล็อก}
            className={`${ปุ่ม} w-[150px] bg-[#4165ed] text-white border border-[#4165ed] hover:opacity-90`}>
            {busy && !เปิด ? 'กำลังทดลอง…' : 'บันทึก'}
          </button>
        </div>
      </div>

      {เปิด && (
        <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="zsb-title">
          <div className="bg-white rounded-[8px] shadow-xl w-full max-w-[560px] max-h-[85vh] overflow-y-auto p-5">
            <p id="zsb-title" className="text-[18px] font-medium text-[#3e3e3e] mb-1">
              {ขั้น === 'สำเร็จ' ? '✅ ส่งเข้า ZORT แล้ว' : ขั้น === 'ไม่แน่ชัด' ? '⚠️ ส่งจริงไม่สำเร็จ หรือไม่รู้ผล' : realBlocked ? 'ทดลองส่งผ่านแล้ว — แต่จอนี้ยังส่งจริงไม่ได้' : 'ทดลองส่งผ่านแล้ว — ยืนยันส่งเข้า ZORT จริง?'}
            </p>
            {ขั้น === 'ไม่แน่ชัด' && (
              <p className="text-[12.5px] text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 mb-3">
                🔴 <b>ก่อนส่งใหม่ ให้เปิด ZORT ดูก่อนว่ามีใบนี้แล้วหรือยัง</b> — ZORT อาจบันทึกไปแล้วแม้จอได้ error · {ล็อก ? <>ฟอร์มนี้ล็อกแล้ว ส่งซ้ำจากใบนี้ไม่ได้ — ถ้าใน ZORT ยังไม่มีใบนี้ค่อยเปิดใบใหม่ (ได้เลขอ้างอิงใหม่ ตัวกันซ้ำจะไม่ช่วยใบเดิม)</> : <>ส่งใหม่ต้องปิดกล่องแล้วกดบันทึก (ทดลองก่อนอีกรอบ · ส่งด้วยเลขอ้างอิงเดิมของใบนี้)</>}
              </p>
            )}
            {err && <p className="text-[12.5px] text-red-800 bg-red-50 border border-red-300 rounded px-3 py-2 mb-3">{err}</p>}
            <p className={`text-[12.5px] text-gray-500 mb-3 ${ขั้น !== 'ยืนยัน' ? 'hidden' : ''}`}>
              ยังไม่มีอะไรเข้า ZORT จนกว่าจะกด &ldquo;ส่งเข้า ZORT จริง&rdquo; · ต้องทดลองส่งให้ผ่านก่อนทุกครั้ง · แก้อะไรในฟอร์มหลังทดลอง ต้องปิดกล่องแล้วกดบันทึกใหม่
              {เปิด === 'new' && <> · ส่งสำเร็จแล้วจอจะล้างฟอร์มให้สร้างใบใหม่</>}
            </p>
            <div className="text-[13px]">{summary}</div>
            {realBlocked && <p className="text-[12.5px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-3">⚠️ {realBlocked}</p>}
            {!realBlocked && !dryOk && ขั้น === 'ยืนยัน' && <p className="text-[12.5px] text-amber-800 mt-3">⚠️ เนื้อหาเปลี่ยนหลังทดลองส่ง — ปิดกล่องแล้วกดบันทึกใหม่</p>}
            <div className="flex justify-end gap-2 mt-4">
              {ขั้น === 'สำเร็จ' && เปิด === 'new' ? (
                <button ref={ยกเลิกRef} type="button" onClick={() => window.location.reload()}
                  className="text-[14px] font-semibold px-5 h-[38px] rounded-full bg-[#4165ed] text-white">รับทราบ — สร้างใบใหม่ (โหลดจอใหม่ ได้เลขอ้างอิงใหม่)</button>
              ) : (
              <button ref={ยกเลิกRef} type="button" onClick={() => setเปิด(null)} disabled={กำลังส่งจริง}
                className="text-[14px] px-5 h-[38px] rounded-full border border-[#adb5bd] text-[#3e3e3e] bg-white">{ขั้น === 'ยืนยัน' ? 'ยกเลิก' : 'ปิด'}</button>
              )}
              {!realBlocked && ขั้น === 'ยืนยัน' && (
                <button type="button" onClick={ส่งจริง} disabled={!dryOk || กำลังส่งจริง || busy || ล็อก}
                  className="text-[14px] font-semibold px-5 h-[38px] rounded-full bg-[#4165ed] text-white disabled-readable disabled:cursor-not-allowed">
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
