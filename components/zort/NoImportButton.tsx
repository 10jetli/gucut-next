'use client'
import { useState } from 'react'
import { HEAD_BTN_GHOST } from '@/components/zort/headBtn'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'
import ZortPreviewModal, { type ช่องป๊อปอัป } from '@/components/zort/ZortPreviewModal'

/** ปุ่ม "นำเข้าไฟล์ (Excel)" ตามผัง ZORT ของจอที่เรายังนำเข้าไม่ได้
 *  · มีป๊อปอัปของ ZORT (อ่านช่องจากจอจริง 29 พ.ย. 2569) ⇒ เปิดป๊อปอัปโหมดดูตัวอย่าง (ท่านประธานสั่งกดทุกปุ่มต้องเปิดของเหมือน ZORT)
 *  · ไม่มี ⇒ กดไม่ได้พร้อมเหตุ (ห้ามชี้ไปหน้านำเข้าสินค้า: คนจะอัปไฟล์ผิดชนิด) */
export default function NoImportButton({ ของ, ป๊อปอัป }: { ของ: string; ป๊อปอัป?: { title: string; fields: ช่องป๊อปอัป[] } }) {
  const [เปิด, setเปิด] = useState(false)
  if (!เหมือนZORT) return null
  if (ป๊อปอัป) return (
    <>
      <button type="button" onClick={() => setเปิด(true)} className={HEAD_BTN_GHOST}>นำเข้าไฟล์ (Excel)</button>
      {เปิด && <ZortPreviewModal title={ป๊อปอัป.title} fields={ป๊อปอัป.fields} onClose={() => setเปิด(false)} />}
    </>
  )
  return (
    <button type="button" disabled className={`${HEAD_BTN_GHOST} cursor-not-allowed`}
      title={`ยังนำเข้า${ของ}จากไฟล์ไม่ได้ — หน้านำเข้าของเรายังไม่รับชนิดนี้`}>
      นำเข้าไฟล์ (Excel)
    </button>
  )
}

/** ช่องของป๊อปอัปนำเข้าแบบ ZORT สองแบบที่พบ (อ่านจอจริง 29 พ.ย. 2569) */
export const นำเข้ามีประเภท: ช่องป๊อปอัป[] = [{ label: 'ประเภท', kind: 'select' }, { label: 'เลือกไฟล์ Excel', kind: 'file' }]
export const นำเข้าไฟล์เดียว: ช่องป๊อปอัป[] = [{ label: 'เลือกไฟล์ (Excel)', kind: 'file' }]
