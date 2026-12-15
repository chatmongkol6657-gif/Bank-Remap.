import serial
import time
import random

# ตั้งค่าพอร์ต COM ที่ต่อเข้ากับวงจร K-Line
PORT = "COM3"  # บน Linux/Mac ใช้ "/dev/ttyUSB0"
BAUD = 10400

def calc_checksum(data: bytes) -> int:
    return sum(data) & 0xFF

def main():
    try:
        ser = serial.Serial(PORT, BAUD, timeout=0.1)
        print(f"[ECU SIM] เปิดพอร์ต {PORT} ที่ความเร็ว {BAUD} bps สำเร็จ")
    except Exception as e:
        print(f"[ERROR] ไม่สามารถเปิดพอร์ตได้: {e}")
        return

    while True:
        if ser.in_waiting > 0:
            req = ser.read(ser.in_waiting)
            print(f"[RX <- ESP32] {req.hex(' ').upper()}")

            # ตอบกลับคำสั่ง Start Communication (0x81)
            if b'\x81' in req:
                resp = bytes([0x83, 0xF1, 0x11, 0xC1, 0xEF, 0x8F])
                resp += bytes([calc_checksum(resp)])
                ser.write(resp)
                print(f"[TX -> ESP32] Init OK: {resp.hex(' ').upper()}")

            # ตอบกลับคำสั่งอ่านค่า Live Data (เช่น PID 0x21)
            else:
                rpm = random.randint(1500, 6000)
                rpm_hi, rpm_lo = (rpm >> 8) & 0xFF, rpm & 0xFF
                speed = int(rpm / 65)
                temp = 85 + 40  # Offset +40 ตามมาตรฐาน OBD
                payload = bytes([0x85, 0xF1, 0x11, 0x61, rpm_hi, rpm_lo, speed, temp])
                payload += bytes([calc_checksum(payload)])
                ser.write(payload)
                print(f"[TX -> ESP32] RPM={rpm} SPD={speed}: {payload.hex(' ').upper()}")

        time.sleep(0.02)

if __name__ == "__main__":
    main()

