import { createHash } from "node:crypto";

const PAGE = `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CoinW Wallet</title><style>
body{margin:0;background:#0d1117;color:#e6edf3;font-family:sans-serif}
main{max-width:440px;margin:auto;padding:16px}
section{background:#161b22;border:1px solid #30363d;border-radius:14px;padding:16px;margin:14px 0}
input,button{box-sizing:border-box;width:100%;padding:13px;margin:6px 0;border-radius:10px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-size:16px}
button{background:#238636;border:0;font-weight:bold}
button:disabled{background:#30363d;color:#8b949e}
.row{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #30363d}
select{box-sizing:border-box;width:100%;padding:13px;margin:6px 0;border-radius:10px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-size:16px}
#total{font-size:30px;color:#3fdcaa;text-align:center;font-weight:bold}
</style></head><body><main>
<h2>CoinW Wallet</h2>
<section><h3>🔗 API কানেকশন</h3>
<input id="k" placeholder="আপনার API Key দিন" autocomplete="off">
<input id="s" type="password" placeholder="আপনার Secret Key দিন" autocomplete="off">
<button id="c">Connect API</button>
<button id="x">Key মুছে ফেলুন</button>
<div id="msg">কানেক্ট করা নেই</div></section>
<section><h3>💰 Total USDT Balance</h3><div id="total">-- USDT</div>
<button id="b">Balance Check</button><div id="list"></div></section>
<section><h3>🚀 Withdrawal</h3>
<select id="coin"><option value="">কয়েন বাছুন</option><option>USDT</option><option>BTC</option><option>ETH</option><option>BNB</option><option>TRX</option><option>SOL</option><option>XRP</option></select>
<select id="net"><option value="">নেটওয়ার্ক বাছুন</option><option>TRC20</option><option>BEP20</option><option>ERC20</option><option>Bitcoin</option><option>Solana</option><option>XRP Ledger</option></select>
<input id="addr" placeholder="প্রাপকের ওয়ালেট ঠিকানা">
<input placeholder="Memo / Tag (প্রয়োজন হলে)">
<input id="amt" inputmode="decimal" placeholder="পরিমাণ (যেমন: 50)">
<button id="w">Withdrawal অনুরোধ (এখনো চালু নয়)</button></section>
<section><h3>📋 Status / Activity Log</h3><ul id="log"></ul></section>
</main><script>
const $ = id => document.getElementById(id);
function log(t) { const li = document.createElement("li"); li.textContent = new Date().toLocaleTimeString() + " — " + t; $("log").prepend(li); }
function say(t) { $("msg").textContent = t; log(t); }
async function load() {
  const key = $("k").value.trim(), secret = $("s").value.trim();
  $("total").textContent = "-- USDT"; $("list").textContent = "";
  if (!key || !secret) return say("প্রথমে API Key ও Secret Key দিন");
  say("সংযোগ হচ্ছে...");
  try {
    const r = await fetch("/api/balance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, secret }) });
    const text = await r.text();
    let j; try { j = JSON.parse(text); } catch (e) {}
    if (!r.ok || !j || !j.data || String(j.code) !== "200") return say("সংযোগ হয়নি: " + text.slice(0, 300));
    say("✅ সংযুক্ত");
    const u = j.data.USDT;
    if (u !== undefined) $("total").textContent = (typeof u === "object" ? Object.values(u).reduce((a, n) => a + Number(n), 0) : Number(u)) + " USDT";
    for (const [coin, v] of Object.entries(j.data)) {
      const vals = v && typeof v === "object" ? Object.entries(v) : [["balance", v]];
      if (vals.every(p => Number(p[1]) === 0)) continue;
      const d = document.createElement("div"); d.className = "row";
      d.textContent = coin + " — " + vals.map(p => p[0] + ": " + p[1]).join(" | ");
      $("list").append(d);
    }
  } catch (e) { say("নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন"); }
}
$("c").onclick = load; $("b").onclick = load;
$("x").onclick = () => { $("k").value = ""; $("s").value = ""; $("total").textContent = "-- USDT"; $("list").textContent = ""; say("Key মুছে ফেলা হয়েছে"); };
$("w").onclick = () => { const t = "কোনো টাকা পাঠানো হয়নি। উইথড্র এখনো চালু নয়, CoinW অ্যাপ থেকে পাঠান।"; log(t); alert(t); };
</script></body></html>`;

export default {
  async fetch(req, env) {
    const login = env.PASS && "Basic " + btoa(env.PASS + ":" + env.PASS);
    if (!login || req.headers.get("Authorization") !== login) {
      return new Response("Login", { status: 401,
        headers: { "WWW-Authenticate": "Basic" } });
    }
    const url = new URL(req.url);
    if (url.pathname === "/api/balance" && req.method === "POST") {
      const { key, secret } = await req.json();
      if (!key || !secret) return new Response("Key দিন", { status: 400 });
      const sign = createHash("md5")
        .update("api_key=" + key + "&secret_key=" + secret)
        .digest("hex").toUpperCase();
      const r = await fetch("https://api.coinw.com/api/v1/private?command=returnCompleteBalances&api_key="
        + encodeURIComponent(key) + "&sign=" + sign, { method: "POST" });
      return new Response(await r.text(), { status: r.status });
    }
    return new Response(PAGE, { headers: {
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
};
