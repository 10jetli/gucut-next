/** ป้ายชื่อ PEAK ข้างหัวจอแบบ ZORT (/Integration/DetailAccounting · EditAccounting)
 *  27 ธ.ค. t5: วาดเอง 106×30 ตามตำแหน่ง/สีในภาพ ZORT ea_z.png (x386 y116) — ไม่ใช้รูปของ ZORT
 *  แบบเดียวกับโล่ LINE ที่วาดเองในหน้า DetailPermissionMessenger */
export default function PeakMark({ className = "" }: { className?: string }) {
  return (
    <svg width="106" height="30" viewBox="0 0 106 30" role="img" aria-label="PEAK" className={className}>
      <defs>
        <linearGradient id="peak-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00a2e4" />
          <stop offset="1" stopColor="#00cfdb" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="27" height="27" fill="none" stroke="url(#peak-g)" strokeWidth="3" />
      <polygon points="14,9 21.5,21.5 18.5,21.5 14,13.6 9.5,21.5 6.5,21.5" fill="url(#peak-g)" />
      <g fill="none" stroke="#d7d8d9">
        <path d="M36.5 24V7.5H40Q43.5 7.5 43.5 11.2Q43.5 15 40 15H36.5" strokeWidth="3" />
        <path d="M94 6v18" strokeWidth="2" /><path d="M104.5 6.5 95.5 15l9.5 8.5" strokeWidth="2.2" />
      </g>
      <g fill="#d7d8d9"><rect x="50" y="6" width="12" height="3" /><rect x="50" y="14" width="12" height="2" /><rect x="50" y="21" width="12" height="3" /></g>
      <polygon points="77,6 87.5,24 83,24 77,13 71,24 66.5,24" fill="url(#peak-g)" />
    </svg>
  )
}
