(() => {
  const SERVICE_UUID = "4fafc201-1fb5-459e-8fcc-c5c9c331914b";
  const TELEM_UUID   = "beb5483e-36e1-4688-b7f5-ea07361b26a8";
  const RPC_UUID     = "beb5483e-36e1-4688-b7f5-ea07361b26a9";

  // ตัวจัดการหน้าต่าง Overlay (setup.html / update.html)
  window.TGOV = {
    frame: null,
    open(url) {
      if (this.frame) this.close(false);
      const wrap = document.createElement("div");
      wrap.id = "tg-ov";
      wrap.style.cssText = "position:fixed;inset:0;z-index:9999;background:#0b0e14;display:flex;flex-direction:column;animation:tgFade .18s ease";
      const ifr = document.createElement("iframe");
      ifr.src = url;
      ifr.style.cssText = "border:0;width:100%;height:100%;flex:1;background:#0b0e14";
      wrap.appendChild(ifr);
      document.body.appendChild(wrap);
      this.frame = wrap;
    },
    close(result) {
      if (this.frame) {
        this.frame.remove();
        this.frame = null;
      }
      if (result && typeof window.onTGSetupSaved === "function") {
        window.onTGSetupSaved(result);
      }
    }
  };

  // ตัวจัดการการเชื่อมต่อ BLE และจำลอง fetch() ผ่าน Bluetooth
  window.TGBLE = {
    state: "demo",
    device: null,
    telemChar: null,
    rpcChar: null,
    listeners: new Set(),

    onData(fn) { this.listeners.add(fn); },
    emit(data) { this.listeners.forEach(fn => fn(data)); },

    async connect() {
      if (!window.isSecureContext || !navigator.bluetooth) {
        throw new Error("ต้องเปิดผ่าน HTTPS หรือ localhost และใช้ Chrome/Edge");
      }
      this.state = "connecting";
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ namePrefix: "ThunderGauge" }],
        optionalServices: [SERVICE_UUID]
      });

      device.addEventListener("gattserverdisconnected", () => {
        this.state = "demo";
        this.telemChar = null;
        this.rpcChar = null;
        window.dispatchEvent(new CustomEvent("tg-ble-state", { detail: "demo" }));
      });

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);
      this.telemChar = await service.getCharacteristic(TELEM_UUID);

      try {
        this.rpcChar = await service.getCharacteristic(RPC_UUID);
      } catch (_) {
        this.rpcChar = null; // รองรับบอร์ดรุ่นเก่าที่ยังไม่มี RPC Characteristic
      }

      await this.telemChar.startNotifications();
      this.telemChar.addEventListener("characteristicvaluechanged", (e) => {
        const str = new TextDecoder().decode(e.target.value);
        try {
          this.emit(JSON.parse(str));
        } catch (_) {}
      });

      this.device = device;
      this.state = "connected";
      window.dispatchEvent(new CustomEvent("tg-ble-state", { detail: "connected" }));
      return true;
    },

    disconnect() {
      if (this.device && this.device.gatt.connected) {
        this.device.gatt.disconnect();
      }
    }
  };

  // Global fetch interceptor สำหรับหน้าลูก (setup.html / update.html)
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (url, opts = {}) => {
    if (typeof url === "string" && url.startsWith("/api/")) {
      // 1. หากต่อ BLE อยู่และมี RPC Characteristic ให้ส่งคำสั่งผ่าน BLE
      if (window.TGBLE.state === "connected" && window.TGBLE.rpcChar) {
        const packet = JSON.stringify({ url, method: opts.method || "GET", body: opts.body || null });
        await window.TGBLE.rpcChar.writeValue(new TextEncoder().encode(packet));
        const resBuf = await window.TGBLE.rpcChar.readValue();
        const resTxt = new TextDecoder().decode(resBuf);
        return new Response(resTxt, { status: 200, headers: { "Content-Type": "application/json" } });
      }
      // 2. หากอยู่ในโหมด Demo หรือยังไม่ได้ต่อบอร์ด ให้จำลองการตอบกลับที่สมบูรณ์
      if (url === "/api/setup" && opts.method === "POST") {
        localStorage.setItem("tg_cfg", opts.body);
        return new Response(JSON.stringify({ ok: true, saved: "local" }), { status: 200 });
      }
      if (url === "/api/setup") {
        const saved = localStorage.getItem("tg_cfg") || "{}";
        return new Response(saved, { status: 200 });
      }
      if (url.startsWith("/api/kline/test")) {
        await new Promise(r => setTimeout(r, 450));
        return new Response(JSON.stringify({ ok: true, table: "0x17", ecu: "Honda PGM-FI" }), { status: 200 });
      }
    }
    return nativeFetch(url, opts);
  };
})();
