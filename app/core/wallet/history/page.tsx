'use client'
// การเงิน → กระเป๋าเงิน → ประวัติกระเป๋าเงิน — ผังตรง ZORT `/Fin/WalletHistory?walletid=…`
// 📏 วัด DOM ZORT 21 ธ.ค. 2569 (อ่านอย่างเดียว · ภาพเก็บนอกรีโป /root/priv/c6/z_wh.png):
//    ลิงก์กลับ ‹ กระเป๋าเงิน Kanit 14 #337ab7 y83 · หัวจอ = ชื่อกระเป๋า Kanit 30/500 · บรรทัดจำนวน Kanit 16 y142
//    ช่องค้น 400×40 + ค้นหาขั้นสูง · ตาราง y247 หัวสูง 44 · ไม่มีคอลัมน์ #
//    วันที่ชำระเงิน 155 · รายละเอียด 297 · เปลี่ยนแปลง 238 · เริ่มต้น 238 · คงเหลือ 238 (สามช่องหลังชิดขวา)
//    แถวสูง 36 × 20 แถวต่อหน้า · แถบเลขหน้า y1031 · Export to Excel y1083
//
// 🔴 ZORT ไม่เปิด API กระเป๋าเงิน (ยิงตรวจ 15 ก.ย. 2569) ⇒ เราไม่รู้ชื่อกระเป๋าและไม่มีรายการ ⇒ หัวจอเป็นชื่อจอ ไม่ใช่ชื่อกระเป๋าที่เดา
//    ตัวตารางเป็นสถานะว่าง "ยังไม่มีข้อมูล" · ห้ามวาดแถวตัวอย่าง ห้ามใส่ตัวเลขสมมติ
import Link from 'next/link'
import { PageHead, ZORT_BACK_LINK } from '@/components/zort'
import { WalletSearchRow, WalletEmptyTable, WalletPagerExport, เหตุไม่มีข้อมูล, type WalletCol } from '@/components/zort/WalletZ'

const COLS: WalletCol[] = [
  { label: 'วันที่ชำระเงิน', กว้าง: 155 },
  { label: 'รายละเอียด', กว้าง: 297 },
  { label: 'เปลี่ยนแปลง', กว้าง: 238, right: true },
  { label: 'เริ่มต้น', กว้าง: 238, right: true },
  { label: 'คงเหลือ', กว้าง: 238, right: true },
]

export default function WalletHistoryPage() {
  return (
    <div className="p-4 md:p-6">
      <Link href="/core/wallet" className={ZORT_BACK_LINK}>‹ กระเป๋าเงิน</Link>
      <PageHead
        title="ประวัติกระเป๋าเงิน"
        summary={<span title={เหตุไม่มีข้อมูล}>จำนวน - รายการ</span>}
      />
      <WalletSearchRow />
      <WalletEmptyTable cols={COLS} แถวสูง={36} />
      <WalletPagerExport />
    </div>
  )
}
