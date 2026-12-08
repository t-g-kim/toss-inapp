import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, "../assets");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.msgId = 1;
    this.callbacks = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = (err) => reject(err);
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const { resolve, reject } = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
    });
  }

  send(method, params = {}) {
    const id = this.msgId++;
    return new Promise((resolve, reject) => {
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function capture() {
  console.log("🚀 Launching headless Chrome for apptech-hub real screenshots...");
  const chrome = spawn(
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    [
      "--headless=new",
      "--remote-debugging-port=9229",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
    ],
    { stdio: "ignore" }
  );

  await sleep(1800);

  try {
    const targetRes = await fetch(
      "http://127.0.0.1:9229/json/new?http://localhost:3000/?app=apptech-hub&standalone=true",
      { method: "PUT" }
    );
    const target = await targetRes.json();
    const client = new CDPClient(target.webSocketDebuggerUrl);
    await client.connect();

    await client.send("Page.enable");
    await client.send("Runtime.enable");

    // Mobile 424x699 @ 1.5x DPR => crisp 636x1048 edge-to-edge mobile UI
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 424,
      height: 699,
      deviceScaleFactor: 1.5,
      mobile: true,
    });

    await sleep(2200);

    // Screenshot 1: 인기 탐색 탭
    console.log("📸 Capturing screenshot_1.png (인기 탐색)...");
    const ss1 = await client.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(ASSETS_DIR, "screenshot_1.png"), Buffer.from(ss1.data, "base64"));

    // Switch to 내 루틴 탭, check 1 item & expand 1st guide
    await client.send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const routineTab = buttons.find(b => b.textContent && b.textContent.includes('내 루틴') && b.closest('.grid-cols-3'));
          if (routineTab) routineTab.click();
        })()
      `,
    });
    await sleep(600);

    await client.send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const guideBtn = buttons.find(b => b.textContent && b.textContent.trim() === '가이드');
          if (guideBtn) guideBtn.click();
          window.scrollTo({ top: 0 });
        })()
      `,
    });
    await sleep(600);

    console.log("📸 Capturing screenshot_2.png (내 루틴 & 접속 경로 가이드)...");
    const ss2 = await client.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(ASSETS_DIR, "screenshot_2.png"), Buffer.from(ss2.data, "base64"));

    // Switch to 수익 계산기 탭
    await client.send("Runtime.evaluate", {
      expression: `
        (() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const calcTab = buttons.find(b => b.textContent && b.textContent.includes('수익 계산기'));
          if (calcTab) calcTab.click();
          window.scrollTo({ top: 0 });
        })()
      `,
    });
    await sleep(800);

    console.log("📸 Capturing screenshot_3.png (하루 투자 시간 맞춤 수익 계산기)...");
    const ss3 = await client.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(ASSETS_DIR, "screenshot_3.png"), Buffer.from(ss3.data, "base64"));

    client.close();
    console.log("✅ Raw screenshots captured!");
  } finally {
    chrome.kill();
  }
}

capture().catch((err) => {
  console.error("❌ Capture failed:", err);
  process.exit(1);
});
