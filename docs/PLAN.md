# แผนพัฒนา BA Requirement Intake Portal

เป้าหมาย: รับแจ้ง ติดตาม และยกเลิก Requirement ผ่าน Dashboard และ API ที่มีสัญญาเดียวกัน

1. กำหนดสัญญา API และสเปก — เสร็จเมื่อ enum, validation, การลบ และรูปแบบ error ชัดเจน
2. พัฒนา SQL และ HTTP handler — ทดสอบผ่าน HTTP API กับ PostgreSQL จำลองในเครื่อง; สร้างรหัสโดย sequence เพื่อรองรับคำขอพร้อมกัน
3. พัฒนา Dashboard และ Modal — สร้าง/กรอง/ค้นหา/เปลี่ยนสถานะ/ลบ พร้อม keyboard focus และ error feedback
4. พัฒนา API Docs — ตัวอย่างครบ 3 เส้น พร้อมฟอร์มส่งคำขอผ่าน adapter เดียวกับ Dashboard
5. เชื่อม Supabase Realtime — reload เมื่อ INSERT/UPDATE/DELETE, แจ้งสถานะการเชื่อมต่อ, cleanup subscription
6. ตรวจ typecheck, production build, API integration suite, browser desktop/mobile และ code review แยก Standards/Spec
7. จัดทำ README, env example และ commit เฉพาะโปรเจกต์นี้ใน branch ปัจจุบัน

การทดสอบที่ผู้ใช้ยืนยัน: HTTP API ทั้ง 3 เส้นเป็น seam หลัก และตรวจ UI ผ่านเบราว์เซอร์

ข้อจำกัด: ยังไม่ได้ตั้งค่า issue tracker; สเปกจึงบันทึกในโครงการแทนการสร้าง issue. ยังไม่มี Supabase project/credential สำหรับตรวจ hosted Realtime หรือ deploy จริง. เตรียม source สำหรับ Lovable ตามคำขอ ไม่เผยแพร่ระบบอัตโนมัติ.
