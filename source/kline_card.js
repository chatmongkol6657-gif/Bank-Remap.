class KLineCard {
  constructor() {
    this.badge = document.getElementById("kl-badge");
    this.rpm = document.getElementById("kl-rpm");
    this.spd = document.getElementById("kl-spd");
    this.tmp = document.getElementById("kl-tmp");
    this.bat = document.getElementById("kl-bat");
  }

  update(data) {
    if (!data) return;
    const isConn = Boolean(data.conn);
    this.badge.innerText = isConn ? "ECU Connected" : "Demo / Offline";
    this.badge.style.background = isConn ? "#22c55e" : "#f59e0b";

    this.rpm.innerText = data.rpm ?? 0;
    this.spd.innerText = data.spd ?? 0;
    this.tmp.innerText = `${data.tmp ?? 0} °C`;
    this.bat.innerText = `${Number(data.bat ?? 0).toFixed(1)} V`;
  }
}

