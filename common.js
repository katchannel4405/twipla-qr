import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig, ADMIN_EMAIL } from "./config.js";

export const app = initializeApp(firebaseConfig);
// データを端末(IndexedDB)にも保存し、オフラインでも読み書きできるようにする
function makeDb() {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    console.warn("端末保存が使えないため通常モードで動作します", e);
    return initializeFirestore(app, { localCache: memoryLocalCache() });
  }
}
export const db = makeDb();
export const auth = getAuth(app);
export { ADMIN_EMAIL };

export const QR_PREFIX = "QRU";

// 最初のログイン状態が確定するまで待つ
export function authReady() {
  return new Promise((resolve) => {
    const unsub = onAuthStateChanged(auth, (user) => { unsub(); resolve(user); });
  });
}

export function isAdminUser(user) {
  return !!(user && user.email && user.email.toLowerCase() === String(ADMIN_EMAIL).toLowerCase());
}

// X IDのゆれを吸収（@・URL・全角・大文字小文字）
export function normalizeXid(s) {
  if (!s) return "";
  s = String(s).normalize("NFKC").trim();
  s = s.replace(/^https?:\/\/(www\.|mobile\.)?(x|twitter)\.com\//i, "");
  s = s.split(/[\/?#\s]/)[0];
  s = s.replace(/^@+/, "");
  return s.toLowerCase();
}
export const XID_RE = /^[a-z0-9_]{1,20}$/;

export function yen(n) {
  return "¥" + (Number(n) || 0).toLocaleString("ja-JP");
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// QR画像（data URL）を作る。qrcode-generator（window.qrcode）を使用
export function qrDataUrl(text, cell = 8) {
  const qr = window.qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return qr.createDataURL(cell, 2);
}

export function fmtDate(d, t) {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  const w = "日月火水木金土"[new Date(y, m - 1, day).getDay()];
  return `${y}/${m}/${day}(${w})` + (t ? ` ${t}` : "");
}

export function fmtTime(ts) {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

export function baseUrl() {
  return new URL("./", location.href).href;
}

export function toast(msg) {
  let el = document.getElementById("toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2200);
}
