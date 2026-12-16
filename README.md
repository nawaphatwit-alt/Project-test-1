# แจ้งหนี้รายเดือน (Monthly Debt & Headroom Tracker)

เว็บแอปพลิเคชันสำหรับวางแผนและติดตามภาระหนี้ที่ต้องชำระรายเดือน ออกแบบในสไตล์ Business Banking UI พร้อมระบบคำนวณดอกเบี้ยและประเมินความสามารถในการชำระหนี้ (Headroom) แบบอัตโนมัติ

## ฟีเจอร์หลัก

- **ตั้งค่ารายได้และเพดานหนี้ (10% – 100%)**: คำนวณเพดานภาระหนี้สูงสุดเทียบกับรายได้ต่อเดือน พร้อมเกณฑ์ 30% (ปลอดภัย), 40% (มาตรฐาน), 60% (ตึงตัว)
- **Fix หนี้รายเดือน (รายจ่ายประจำ / Subscriptions)**: บันทึกรายจ่ายประจำ เช่น ค่าเน็ต, YouTube Premium, AI Services, ประกัน
- **หนี้ผ่อนชำระ (Installment Debts)**: รองรับการคำนวณ 3 รูปแบบ:
  - `0%` (ผ่อน 0% หารงวด)
  - `ลดต้นลดดอก` (Reducing Rate / Effective Interest Rate)
  - `ดอกเบี้ยคงที่` (Flat Rate)
  - พร้อมตารางคำนวณเงินต้นและดอกเบี้ยรายงวด
- **แยกบิลตามบัตรและบัญชี + Mark as Paid**: สรุปยอดที่ต้องจ่ายแยกตามบัตรเครดิตหรือบัญชีธนาคาร พร้อมปุ่มติ๊กจ่ายแล้วที่บันทึกลงประวัติ `Payment_Logs`
- **กราฟและปฏิทินวันหมดหนี้**:
  - กราฟแนวโน้มภาระหนี้ 6 / 12 เดือนเทียบกับเส้นเพดาน
  - กราฟโดนัทสัดส่วนยอดบิลแยกตามบัตร
  - เกจวัด Headroom พร้อมแถบสัดส่วนรายได้
  - ปฏิทินคาดการณ์วันหมดหนี้และกราฟแท่งซ้อนรายเดือน
- **รองรับ 2 ภาษา (ไทย / English) และฟอนต์ Sukhumvit Set**: สลับภาษาได้ทันทีทั้งหน้าแรก แถบด้านข้าง และบนมือถือ
- **จัดเก็บข้อมูลในเครื่อง (LocalStorage) & ส่งออก CSV**: ใช้งานได้ทันทีโดยไม่ต้องล็อกอิน และส่งออกประวัติการชำระเงินเป็นไฟล์ CSV ได้

## การติดตั้งและรันโปรเจกต์

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. รันเซิร์ฟเวอร์พัฒนา (Port 3000)
npm run dev

# 3. ตรวจสอบ TypeScript และ Build สำหรับ Production
npm run lint
npm run build
```

## อัปโหลดขึ้น GitHub และเปิดใช้งาน GitHub Pages

โปรเจกต์นี้ตั้งค่า `base: './'` ใน `vite.config.ts` และมีเวิร์กโฟลว์ `.github/workflows/deploy.yml` ไว้พร้อมแล้ว:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO_NAME.git
git push -u origin main
```

จากนั้นเข้าไปที่ **Settings → Pages → Source** ใน GitHub repository ของคุณแล้วเลือก **GitHub Actions** ระบบจะ Build และเปิดเว็บให้อัตโนมัติทุกครั้งที่ push

## โครงสร้างไฟล์สำคัญ

- `index.html` — HTML Entry Point และฟอนต์ (`Sukhumvit Set` / `Prompt`)
- `src/App.tsx` — หน้าหลักและตัวจัดการมุมมองทั้ง 4 ส่วน
- `src/lib/i18n.tsx` — ระบบสลับภาษา ไทย / English
- `src/lib/calculations.ts` — สูตรคำนวณดอกเบี้ย ตารางผ่อนชำระ Headroom และไทม์ไลน์หมดหนี้
- `src/lib/localStore.ts` — ระบบจัดเก็บข้อมูล 4 ตาราง (`Users`, `Cards`, `Debts`, `Payment_Logs`) ใน `localStorage`
- `src/components/` — คอมโพเนนต์กราฟ เกจ หน้าต่างเพิ่ม/แก้ไขหนี้ และตารางฐานข้อมูล
