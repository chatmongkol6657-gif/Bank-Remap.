# รายการชิ้นส่วนและต้นทุนต่อหน่วย (บาท)
bom_items = [
    {"part": "ESP32-WROOM-32 DevKit", "qty": 1, "unit_cost": 125.0},
    {"part": "IC K-Line Transceiver (L9637D)", "qty": 1, "unit_cost": 35.0},
    {"part": "DC-DC Step Down 12V to 5V", "qty": 1, "unit_cost": 28.0},
    {"part": "ตัวต้านทาน 510Ω / ตัวเก็บประจุ / ไดโอด", "qty": 1, "unit_cost": 15.0},
    {"part": "แผ่น PCB สั่งผลิต (เฉลี่ยต่อแผ่น)", "qty": 1, "unit_cost": 45.0},
    {"part": "ปลั๊ก DLC 4-Pin / 6-Pin + สายไฟ", "qty": 1, "unit_cost": 55.0},
    {"part": "กล่องพลาสติก ABS / พิมพ์ 3D", "qty": 1, "unit_cost": 40.0},
]

def generate_budget(batch_size=10, target_price=790.0):
    total_unit_cost = sum(item["qty"] * item["unit_cost"] for item in bom_items)
    total_batch_cost = total_unit_cost * batch_size
    profit_per_unit = target_price - total_unit_cost
    margin_pct = (profit_per_unit / target_price) * 100

    print("=" * 55)
    print(f"📊 สรุปงบประมาณผลิต Thunder Gauge Lite ({batch_size} ชุด)")
    print("=" * 55)
    for item in bom_items:
        cost = item["qty"] * item["unit_cost"]
        print(f"- {item['part']:<38} : {cost:>6.2f} บาท")
    print("-" * 55)
    print(f"ต้นทุนรวมต่อ 1 ชุด      : {total_unit_cost:>8.2f} บาท")
    print(f"งบลงทุนรวม ({batch_size} ชุด)   : {total_batch_cost:>8.2f} บาท")
    print(f"ราคาขายตั้งเป้า         : {target_price:>8.2f} บาท")
    print(f"กำไรสุทธิต่อชุด          : {profit_per_unit:>8.2f} บาท ({margin_pct:.1f}%)")
    print("=" * 55)

if __name__ == "__main__":
    generate_budget(batch_size=20, target_price=790.0)

