const SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
const CHARACTERISTIC_UUID = "beb5483e-36e1-4688-b7f5-ea07361b26a8";

class ThunderBLE {
  constructor(onDataCallback, onStatusCallback) {
    this.device = null;
    this.characteristic = null;
    this.onData = onDataCallback || (() => {});
    this.onStatus = onStatusCallback || (() => {});
  }

  async connect() {
    try {
      this.onStatus("กำลังค้นหา ThunderGauge-BLE...");
      this.device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: "ThunderGauge" }],
        optionalServices: [SERVICE_UUID]
      });

      this.device.addEventListener("gattserverdisconnected", () => {
        this.onStatus("ตัดการเชื่อมต่อ BLE แล้ว");
      });

      const server = await this.device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);
      this.characteristic = await service.getCharacteristic(CHARACTERISTIC_UUID);

      await this.characteristic.startNotifications();
      this.characteristic.addEventListener("characteristicvaluechanged", (e) => {
        const text = new TextDecoder().decode(e.target.value);
        try {
          const data = JSON.parse(text);
          this.onData(data);
        } catch (err) {
          console.warn("Invalid JSON from BLE:", text);
        }
      });

      this.onStatus("เชื่อมต่อ BLE สำเร็จ!");
    } catch (error) {
      this.onStatus("ผิดพลาด: " + error.message);
    }
  }

  disconnect() {
    if (this.device && this.device.gatt.connected) {
      this.device.gatt.disconnect();
    }
  }
}
