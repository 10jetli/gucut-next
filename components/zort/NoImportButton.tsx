import { HEAD_BTN_GHOST } from '@/components/zort/headBtn'
import { เหมือนZORT } from '@/lib/โหมดเหมือนzort'

/** ปุ่ม "นำเข้าไฟล์ (Excel)" ตามผัง ZORT ของจอที่เรายังนำเข้าไม่ได้ — กดไม่ได้พร้อมเหตุ
 *  (ห้ามชี้ไปหน้านำเข้าสินค้า: คนจะอัปไฟล์ผิดชนิด) */
export default function NoImportButton({ ของ }: { ของ: string }) {
  if (!เหมือนZORT) return null
  return (
    <button type="button" disabled className={`${HEAD_BTN_GHOST} cursor-not-allowed`}
      title={`ยังนำเข้า${ของ}จากไฟล์ไม่ได้ — หน้านำเข้าของเรายังไม่รับชนิดนี้`}>
      นำเข้าไฟล์ (Excel)
    </button>
  )
}
