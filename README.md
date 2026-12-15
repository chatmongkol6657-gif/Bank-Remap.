# ⚡ Thunder Gauge Lite

**มาตรวัดดิจิทัลอัจฉริยะผ่านพอร์ต K-Line (ISO 9141-2 / ISO 14230) บนชิป ESP32**  
เชื่อมต่อข้อมูลจากกล่อง ECU รถจักรยานยนต์/รถยนต์ ส่งค่าเรียลไทม์ผ่าน **Bluetooth Low Energy (BLE)** และ **Wi-Fi Web Dashboard** พร้อมระบบอัปเดตเฟิร์มแวร์ไร้สาย (**Web OTA**)

---

## ✨ คุณสมบัติหลัก (Features)

* **K-Line ECU Reader (`kline_tester.h`)**: รองรับการทำ Fast Init (25ms Low / 25ms High) ที่ความเร็ว `10400 bps` พร้อมโหมดจำลองข้อมูลอัตโนมัติเมื่อไม่ได้ต่อกับตัวรถ
* **Web Bluetooth Link (`ble_link.h` / `app_ble.js`)**: ส่งข้อมูล JSON ความหน่วงต่ำเข้าเบราว์เซอร์หรือแอปพลิเคชันมือถือโดยไม่ต้องติดตั้งแอปเสริม
* **Embedded Web Dashboard (`tg_server.h` / `page_gz.h`)**: หน้าปัดเกจวัดฝังในหน่วยความจำ Flash เปิดดูผ่านเบราว์เซอร์ได้ทันที
* **Wi-Fi Setup Wizard (`setup_wizard.h`)**: โหมด AP (`ThunderGauge-AP`) สำหรับตั้งค่า Wi-Fi และบันทึกค่าลง NVS (Preferences)
* **Web OTA Update (`ota_update.h` / `app_update.html`)**: อัปเดตไฟล์เฟิร์มแวร์ `.bin` ผ่านหน้าเว็บได้โดยตรง
* **Development & Simulation Tools**: มาพร้อมสคริปต์ Python จำลองกล่อง ECU (`ecu_board.py`) และคำนวณต้นทุน BOM (`mk_budget.py`)

---

## 📂 โครงสร้างโปรเจกต์ (Project Structure)

```text
thunder_gauge_lite/
├── firmware/                     # ซอร์สโค้ดฝั่ง ESP32 (Arduino Framework)
│   ├── thunder_gauge_lite.ino    # ไฟล์หลัก (Main Loop & Initialization)
│   ├── partitions.csv            # ตารางแบ่งพาร์ติชัน 4MB รองรับ Dual OTA
│   ├── kline_tester.h            # ระบบสื่อสาร K-Line UART & Fast Init
│   ├── ble_link.h                # ระบบส่งข้อมูล BLE Notify
│   ├── tg_server.h               # Web Server หลักและ REST API (/api/data)
│   ├── page_gz.h                 # หน้าเว็บ Dashboard (PROGMEM)
│   ├── setup_wizard.h            # หน้าตั้งค่า Wi-Fi และ NVS Storage
│   └── ota_update.h              # ระบบรับไฟล์อัปเดต .bin ผ่าน HTTP POST
│
├── web/                          # ส่วนติดต่อผู้ใช้ฝั่ง Client (Web Bluetooth)
│   ├── smart-gauge-demo.html     # หน้าจอเกจวัดพร้อมโหมดจำลองรอบเครื่อง
│   ├── app_ble.js                # คลาสเชื่อมต่อ Web Bluetooth API
│   ├── app_update.html           # หน้าอัปโหลดเฟิร์มแวร์พร้อม Progress Bar
│   ├── kline_card.html           # คอมโพเนนต์การ์ดแสดงผลสถานะ ECU
│   └── kline_card.js             # Logic อัปเดตตัวเลขบนการ์ด
│
├── tools/                        # เครื่องมือช่วยพัฒนาและคำนวณต้นทุน (Python)
│   ├── ecu_board.py              # โปรแกรมจำลองกล่อง ECU ผ่านสาย USB-TTL
│   └── mk_budget.py              # สคริปต์คำนวณต้นทุน BOM และกำไรต่อชุด
│
├── .gitignore                    # รายการไฟล์ที่ยกเว้นการอัปโหลดขึ้น Git
└── README.md                     # เอกสารคู่มือโปรเจกต์
```

---

## 🔌 การต่อวงจรฮาร์ดแวร์ (Hardware Wiring)

ใช้งานร่วมกับไอซีแปลงระดับสัญญาณ K-Line (เช่น **L9637D** หรือ **MC33660**) เพื่อแปลงระดับแรงดัน 12V ของรถให้เป็น 3.3V สำหรับ ESP32

| ขา ESP32 | หน้าที่ (Function) | ต่อเข้ากับโมดูล K-Line (L9637D) |
| :--- | :--- | :--- |
| **GPIO 16 (RX2)** | รับข้อมูลจาก ECU | ขา `RX` (ผ่านตัวแบ่งแรงดันหากเป็น 5V) |
| **GPIO 17 (TX2)** | ส่งคำสั่งไปยัง ECU | ขา `TX` |
| **3.3V / 5V** | แหล่งจ่ายไฟเลี้ยง | `VCC` (แยก 3.3V สำหรับ ESP32 และ 12V สำหรับฝั่งรถ) |
| **GND** | กราวด์ร่วม | `GND` (กราวด์ตัวถังรถ / ปลั๊ก DLC) |

> ⚠️ **คำเตือน:** สัญญาณ K-Line บนตัวรถใช้แรงดัน **12V** ห้ามต่อสาย K-Line เข้าขา GPIO ของ ESP32 โดยตรงเด็ดขาด ต้องต่อผ่านวงจร Transceiver (เช่น L9637D) เท่านั้น

---

## 🚀 การคอมไพล์และสร้างไฟล์ `.bin` (Build & Flash)

### 1. เตรียมสภาพแวดล้อม (Arduino IDE)
1. ติดตั้งบอร์ด **ESP32 by Espressif Systems** ผ่าน Boards Manager
2. นำไฟล์ทั้งหมดในโฟลเดอร์ `firmware/` ไว้ในโฟลเดอร์เดียวกันชื่อ `thunder_gauge_lite`
3. เปิดไฟล์ `thunder_gauge_lite.ino`

### 2. ตั้งค่าบอร์ดก่อนคอมไพล์
* **Board:** `ESP32 Dev Module`
* **Flash Size:** `4MB (32Mb)`
* **Partition Scheme:** ระบบจะอ่านไฟล์ `partitions.csv` ในโฟลเดอร์โปรเจกต์โดยอัตโนมัติ (รองรับพื้นที่ App ฝั่งละ 1.87MB สำหรับ OTA)

### 3. สร้างไฟล์ `thunder_gauge_lite.bin`
1. ไปที่เมนู **`Sketch` > `Export Compiled Binary`** (หรือกด `Ctrl + Alt + S`)
2. รับไฟล์ไบนารีได้ที่โฟลเดอร์ `build/esp32.esp32.esp32/thunder_gauge_lite.ino.bin`

---

## 📡 การใช้งานเบื้องต้น (Quick Start)

1. **เชื่อมต่อ Wi-Fi:** เมื่อเปิดสวิตช์บอร์ด ESP32 จะสร้าง Hotspot ชื่อ **`ThunderGauge-AP`** (รหัสผ่าน: `12345678`)
2. **เปิดหน้าปัดเกจวัด:** เปิดเบราว์เซอร์แล้วเข้าไปที่ `http://192.168.4.1`
3. **ตั้งค่า Wi-Fi บ้าน/มือถือ:** เข้าไปที่ `http://192.168.4` เพื่อเชื่อมต่อกับ Router หรือ Hotspot หลัก
4. **อัปเดตเฟิร์มแวร์ไร้สาย (OTA):** เข้าไปที่ `http://192.168.4` เลือกไฟล์ `.bin` แล้วกดอัปโหลด
5. **เชื่อมต่อผ่าน Bluetooth (Web BLE):** เปิดไฟล์ `web/smart-gauge-demo.html` บน Google Chrome (Android / Windows / macOS) แล้วกดปุ่ม **เชื่อมต่อ BLE** เลือกอุปกรณ์ชื่อ `ThunderGauge-BLE`

---

## 🛠️ การใช้งานเครื่องมือทดสอบ (Python Tools)

ติดตั้งไลบรารี `pyserial` ก่อนรันสคริปต์จำลองกล่อง ECU:
```bash
pip install pyserial
```

* **จำลองกล่อง ECU บนคอมพิวเตอร์:** (แก้ไขพอร์ต `COM3` หรือ `/dev/ttyUSB0` ในไฟล์ให้ตรงกับเครื่อง)
  ```bash
  python tools/ecu_board.py
  ```
* **คำนวณต้นทุนการผลิต (BOM):**
  ```bash
  python tools/mk_budget.py
  ```

---

## 📄 สัญญาอนุญาต (License)
เผยแพร่ภายใต้สัญญาอนุญาต **MIT License** — สามารถนำไปพัฒนาต่อยอด ดัดแปลง หรือใช้งานเชิงพาณิชย์ได้โดยอิสระ
