import { createHash } from "node:crypto";

const COINW = "https://api.coinw.com/api/v1";

const json = (body, status = 200) =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const PAGE = `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CoinW Wallet & Dashboard</title>
<style>
:root{--bg:#0d1117;--card:#161b22;--line:#30363d;--text:#e6edf3;--muted:#8b949e;--green:#238636;--green2:#2ea043;--red:#f85149}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,"Segoe UI",Arial,sans-serif}
main{max-width:520px;margin:auto;padding:16px}
h2{font-size:22px;margin:8px 0 16px;font-weight:600;border-bottom:1px solid var(--line);padding-bottom:10px}
h3{font-size:14px;color:var(--muted);margin:0 0 12px;font-weight:600}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:14px;box-shadow:0 4px 12px rgba(0,0,0,0.2)}
.tabs{display:flex;gap:8px;margin-bottom:14px}
.tab{flex:1;padding:10px;background:var(--card);border:1px solid var(--line);color:var(--muted);border-radius:10px;font:inherit;font-size:13px;cursor:pointer;font-weight:500}
.tab.on{background:var(--line);color:var(--text);border-color:var(--muted)}
label{display:block;font-size:12px;color:var(--muted);margin:10px 0 4px}
input{width:100%;padding:11px;background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--text);font-size:14px}
input:focus{outline:none;border-color:var(--green)}
.btn{width:100%;padding:12px;margin-top:14px;background:var(--green);color:#fff;border:0;border-radius:8px;font:inherit;font-weight:600;cursor:pointer}
.btn:hover{background:var(--green2)}
.btn.ghost{background:var(--line);color:var(--text);margin-top:0}
.status{margin-top:10px;font-size:13px;text-align:center;color:var(--muted)}
.status.err{color:var(--red)}
.status.ok{color:var(--green2)}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}
.row:last-child{border-bottom:0}
.row small{display:block;color:var(--muted);font-size:11px;margin-top:2px}
.tag{font-size:11px;padding:2px 8px;border-radius:4px;background:var(--bg);color:var(--muted);border:1px solid var(--line);white-space:nowrap}
.empty{padding:12px 0;color:var(--muted);font-size:13px;text-align:center}
</style></head><body><main>
<h2>CoinW Dashboard</h2>

<div class="tabs">
  <button class="tab on" data-tab="wallet">ব্যালেন্স</button>
  <button class="tab" data-tab="pairs">মার্কেট পেয়ার</button>
  <button class="tab" data-tab="limits">ডিপোজিট / উইথড্র</button>
</div>

<div id="wallet" class="card">
  <h3>API সংযোগ (Wallet Balance)</h3>
  <label>API Key</label>
  <input id="k" placeholder="আপনার API Key দিন" autocomplete="off">
  <label>Secret Key</label>
  <input id="s" type="password" placeholder="আপনার Secret Key দিন" autocomplete="off">
  <button class="btn" id="c">ব্যালেন্স দেখুন</button>
  <div id="msg" class="status"></div>
  <div id="list" style="margin-top:12px"></div>
</div>

<div id="pairs" class="card" hidden>
  <h3>ট্রেডিং পেয়ার তথ্য (Spot Pairs)</h3>
  <button class="btn ghost" onclick="loadPairs()">পেয়ার লোড করুন</button>
  <div id="pairsList" style="margin-top:12px"></div>
</div>

<div id="limits" class="card" hidden>
  <h3>ডিপোজিট ও উইথড্র লিমিট</h3>
  <button class="btn ghost" onclick="loadLimits()">লিমিট লোড করুন</button>
  <div id="limitsList" style="margin-top:12px"></div>
</div>
</main>
<script>
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
const row = (parent, left, right, meta) => {
  const d = el("div", "row");
  const l = el("div"); l.append(el("span", "", left));
  if (meta) l.append(el("small", "", meta));
  d.append(l, el("span", "tag", right));
  parent.append(d);
};

document.querySelectorAll(".tab").forEach(t => {
  t.onclick = () => {
    document.querySelectorAll(".tab").forEach(x => x.classList.remove("on"));
    t.classList.add("on");
    ["wallet", "pairs", "limits"].forEach(id => $(id).hidden = id !== t.dataset.tab);
  };
});

$("c").onclick = async () => {
  const msg = $("msg"), list = $("list");
  const key = $("k").value.trim();
  const secret = $("s").value.trim();
  if (!key || !secret) {
    msg.className = "status err";
    msg.textContent = "API Key এবং Secret Key প্রদান করুন";
    return;
  }
  msg.className = "status"; msg.textContent = "সংযোগ হচ্ছে...";
  list.innerHTML = "";
  try {
    const r = await fetch("/api/balance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, secret }),
    });
    const text = await r.text();
    let j; try { j = JSON.parse(text); } catch {}
    if (!r.ok || !j || !j.data || String(j.code) !== "200") {
      msg.className = "status err";
      msg.textContent = "সংযোগ হয়নি: " + (j && j.msg ? j.msg : text.slice(0, 200));
      return;
    }
    msg.className = "status ok";
    msg.textContent = "✅ সংযুক্ত";
    for (const [coin, v] of Object.entries(j.data)) {
      if (v && typeof v === "object") {
        if (Object.values(v).every(n => Number(n) === 0)) continue;
        row(list, coin, Object.entries(v).map(([n, q]) => n + ": " + q).join(" | "));
      } else if (Number(v) !== 0) row(list, coin, String(v));
    }
    if (!list.children.length) list.append(el("div", "empty", "কোনো ব্যালেন্স নেই"));
  } catch (e) {
    msg.className = "status err";
    msg.textContent = "নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন";
  }
};

async function loadPairs() {
  const box = $("pairsList");
  box.innerHTML = '<div class="status">লোড হচ্ছে...</div>';
  try {
    const r = await fetch("/api/pairs");
    const j = await r.json();
    const pairs = Array.isArray(j.data) ? j.data : [];
    box.innerHTML = "";
    pairs.slice(0, 40).forEach(p => {
      const name = p.currencyPair || (p.currencyBase + "_" + p.currencyQuote);
      row(box, name, "Precision: " + p.pricePrecision, "Min: " + p.minBuyCount + " " + p.currencyBase);
    });
    if (!box.children.length) box.append(el("div", "empty", "কোনো পেয়ার পাওয়া যায়নি"));
  } catch (e) {
    box.innerHTML = '<div class="status err">পেয়ার লোড করা যায়নি</div>';
  }
}

async function loadLimits() {
  const box = $("limitsList");
  box.innerHTML = '<div class="status">লোড হচ্ছে...</div>';
  try {
    const r = await fetch("/api/limits");
    const j = await r.json();
    const data = j.data || {};
    box.innerHTML = "";
    Object.values(data)
      .filter(c => c && c.symbol)
      .slice(0, 40)
      .forEach(c => {
        const dep = c.recharge === "1" ? "Deposit: ON" : "Deposit: OFF";
        const wd = c.withDraw === "1" ? "Withdraw: ON" : "Withdraw: OFF";
        row(box, c.symbol, dep + " · " + wd, "Min: " + c.minQty + " · Max: " + c.maxQty + (c.chain ? " · Chain: " + c.chain : ""));
      });
    if (!box.children.length) box.append(el("div", "empty", "কোনো ডেটা পাওয়া যায়নি"));
  } catch (e) {
    box.innerHTML = '<div class="status err">লিমিট লোড করা যায়নি</div>';
  }
}
</script></body></html>`;

export default {
  async fetch(req, env) {
    // Password protection is optional — only enforced if PASS env var is set
    const login = env.PASS && "Basic " + btoa(env.PASS + ":" + env.PASS);
    if (login && req.headers.get("Authorization") !== login) {
      return new Response("Login", { status: 401, headers: { "WWW-Authenticate": "Basic" } });
    }

    const { pathname } = new URL(req.url);

    if (pathname === "/api/balance" && req.method === "POST") {
      try {
        const { key, secret } = await req.json();
        if (!key || !secret) return json({ code: "400", msg: "API Key এবং Secret প্রয়োজন" }, 400);
        const sign = createHash("md5")
          .update("api_key=" + key + "&secret_key=" + secret)
          .digest("hex")
          .toUpperCase();
        const r = await fetch(
          COINW + "/private?command=returnCompleteBalances&api_key=" + encodeURIComponent(key) + "&sign=" + sign,
          { method: "POST" }
        );
        return json(await r.text(), r.status);
      } catch (e) {
        return json({ code: "500", msg: "Server error" }, 500);
      }
    }

    if (pathname === "/api/pairs") {
      try {
        const r = await fetch(COINW + "/public?command=getInstrumentInformation");
        return json(await r.text(), r.status);
      } catch (e) {
        return json({ code: "500", msg: "পেয়ার লোড করা যায়নি" }, 500);
      }
    }

    if (pathname === "/api/limits") {
      try {
        const r = await fetch(COINW + "/public?command=returnCurrencies");
        return json(await r.text(), r.status);
      } catch (e) {
        return json({ code: "500", msg: "লিমিট লোড করা যায়নি" }, 500);
      }
    }

    return new Response(PAGE, {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  },
};
