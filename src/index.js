/**
 * LinguaPro Ultimate — Cloudflare Workers + Workers AI
 * AI binding required: AI
 * Deploy: npx wrangler deploy
 */

const MODEL = "@cf/meta/m2m100-1.2b";
const MAX_CHARS = 5000;
const MAX_BODY_BYTES = 30000;

const LANGUAGES = [
  ["Arabic", "ar"], ["Bengali", "bn"], ["Chinese", "zh"],
  ["Dutch", "nl"], ["English", "en"], ["Finnish", "fi"],
  ["French", "fr"], ["German", "de"], ["Greek", "el"],
  ["Hebrew", "he"], ["Hindi", "hi"], ["Indonesian", "id"],
  ["Italian", "it"], ["Japanese", "ja"], ["Korean", "ko"],
  ["Malay", "ms"], ["Persian", "fa"], ["Polish", "pl"],
  ["Portuguese", "pt"], ["Russian", "ru"], ["Spanish", "es"],
  ["Swahili", "sw"], ["Swedish", "sv"], ["Thai", "th"],
  ["Turkish", "tr"], ["Ukrainian", "uk"], ["Urdu", "ur"],
  ["Vietnamese", "vi"]
];

const LANGUAGE_CODES = new Set(LANGUAGES.map(([, code]) => code));

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function secure(response) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set(
    "Content-Security-Policy",
    "default-src 'self'; " +
    "style-src 'unsafe-inline'; " +
    "script-src 'unsafe-inline'; " +
    "connect-src 'self'; " +
    "img-src 'self' data:; " +
    "base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  );
  headers.set("X-Robots-Tag", "noindex, nofollow");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

const PAGE = String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#080d1d">
<meta name="description" content="A clean multilingual translation workspace powered by Cloudflare Workers AI.">
<title>LinguaPro — Translation Studio</title>
<style>
:root{color-scheme:dark;--bg:#080d1d;--panel:#111a32;--line:#293958;--muted:#9ba9c4;--text:#f4f7ff;--violet:#8b6cff;--cyan:#65d9d1}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 12% 20%,#28205b 0,transparent 38%),radial-gradient(ellipse at 90% 85%,#073d49 0,transparent 34%),var(--bg);font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--text)}
header{height:72px;border-bottom:1px solid #ffffff16;display:flex;align-items:center;justify-content:space-between;padding:0 22px;position:sticky;top:0;background:#080d1def;backdrop-filter:blur(16px);z-index:5}
.brand{display:flex;align-items:center;gap:11px;font-weight:800;font-size:21px}
.logo{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,#8667ff,#48c9cf);font-size:22px}
.pill,.status{border:1px solid #31504f;background:#102a31;color:#9de8d9;border-radius:30px;padding:9px 13px;font-size:12px}
main{max-width:1160px;margin:auto;padding:58px 22px 70px}
.hero{text-align:center;max-width:820px;margin:0 auto 40px}
.eyebrow{color:#b4a5ff;font-weight:800;font-size:12px;letter-spacing:3px}
.hero h1{font-size:clamp(38px,7vw,68px);line-height:1.07;letter-spacing:-2.5px;margin:17px 0}
.gradient{background:linear-gradient(90deg,#a18aff,#69d9d3);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{color:#aebbd1;font-size:16px;line-height:1.7;max-width:680px;margin:auto}
.stats{display:flex;justify-content:center;margin:30px auto 44px}
.stat{padding:0 28px;text-align:center;border-right:1px solid #ffffff20}
.stat:last-child{border:0}.stat strong{display:block;font-size:22px}.stat span{color:var(--muted);font-size:12px}
.workspace{border:1px solid #40507199;border-radius:26px;padding:28px;background:linear-gradient(145deg,#17213df2,#10182ef2);box-shadow:0 28px 90px #0007;max-width:920px;margin:auto}
.worktop{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:23px}
.worktop h2{font-size:27px;margin:6px 0}.smallcap{font-size:11px;letter-spacing:2.5px;color:#b6a7ff;font-weight:800}
.langrow{display:grid;grid-template-columns:1fr 56px 1fr;gap:12px;align-items:end}
.field label{display:block;color:#a6b3cb;font-size:11px;font-weight:800;letter-spacing:2px;margin:0 0 9px 4px}
select{width:100%;background:#091329;border:1px solid var(--line);color:white;padding:17px 12px;border-radius:15px;font-size:14px;outline:none}
select:focus,textarea:focus{border-color:#8b6cff}
.swap{height:54px;width:56px;border:1px solid #806cff;border-radius:15px;background:#211d4b;color:#b5a7ff;font-size:26px;cursor:pointer}
.textgrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:17px}
.textpanel{background:#091329;border:1px solid var(--line);border-radius:18px;overflow:hidden;min-height:250px}
.panelhead{display:flex;justify-content:space-between;align-items:center;padding:17px 18px 0;color:#a6b3cb;font-size:11px;font-weight:800;letter-spacing:1.8px}
.ghost{background:none;border:0;color:#aebbd1;cursor:pointer;font-size:13px;padding:5px}
textarea{width:100%;height:185px;resize:vertical;background:transparent;border:0;outline:none;color:#f4f7ff;padding:17px 18px;font:16px/1.65 inherit;min-height:150px}
textarea::placeholder{color:#70809f}
.result{white-space:pre-wrap;overflow-wrap:anywhere;padding:17px 18px;min-height:185px;font-size:16px;line-height:1.65}
.result.empty{color:#71809d}
.panelfoot{display:flex;justify-content:space-between;gap:8px;padding:0 18px 14px;color:#7f8eaa;font-size:11px}
.actions{display:flex;gap:11px;align-items:center;margin-top:18px}
.primary{flex:1;border:0;border-radius:14px;padding:17px;background:linear-gradient(100deg,#8665ff,#536de9);color:white;font-size:15px;font-weight:800;cursor:pointer}
.primary:disabled{opacity:.55;cursor:wait}
.secondary{border:1px solid #344564;background:#121d36;color:#c8d2e5;border-radius:13px;padding:15px 17px;cursor:pointer}
.hint,.notice{color:#9aa9c2;font-size:12px;line-height:1.7;margin-top:15px}
.features{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;max-width:920px;margin:40px auto 0}
.feature{border:1px solid #ffffff15;background:#ffffff08;border-radius:17px;padding:20px}
.feature b{display:block;margin:9px 0}.feature p{color:#9eabc2;font-size:12px;line-height:1.6;margin-bottom:0}
.notice{text-align:center}
footer{text-align:center;color:#687995;font-size:12px;padding:27px}
.toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#1b2946;border:1px solid #4b5d7b;padding:12px 17px;border-radius:12px;display:none;z-index:9;max-width:90%;text-align:center}
@media(max-width:700px){header{height:64px;padding:0 15px}.brand{font-size:18px}main{padding:42px 12px 50px}.hero h1{letter-spacing:-1.5px}.hero p{font-size:14px}.stat{padding:0 15px}.stat strong{font-size:19px}.stat span{font-size:10px}.workspace{padding:19px 13px;border-radius:21px}.worktop h2{font-size:22px}.langrow{grid-template-columns:1fr 42px 1fr;gap:6px}.swap{width:42px;height:51px}.selectwrap select{padding:15px 6px;font-size:12px}.textgrid,.features{grid-template-columns:1fr}.actions{flex-wrap:wrap}.primary{min-width:100%}}
</style>
</head>
<body>
<header>
  <div class="brand"><span class="logo">L</span> LinguaPro <span style="font-size:9px;color:#9caaca;letter-spacing:1px">STUDIO</span></div>
  <div class="pill">● Secure workspace</div>
</header>
<main>
<section class="hero">
  <div class="eyebrow">YOUR WORLD, IN EVERY LANGUAGE</div>
  <h1>Words connect us.<br><span class="gradient">Translate the world.</span></h1>
  <p>একটি সহজ, সুন্দর ও নিরাপদ অনুবাদ workspace। ভাষা নির্বাচন করুন, লেখা লিখুন এবং অনুবাদ শুরু করুন।</p>
  <div class="stats">
    <div class="stat"><strong>28</strong><span>Languages</span></div>
    <div class="stat"><strong>1 click</strong><span>Simple workflow</span></div>
    <div class="stat"><strong>24/7</strong><span>Service endpoint</span></div>
  </div>
</section>
<section class="workspace">
  <div class="worktop">
    <div><div class="smallcap">TRANSLATION STUDIO</div><h2>Translate anything</h2></div>
    <div class="status" id="status">● Ready to translate</div>
  </div>
  <div class="langrow">
    <div class="field"><label for="source">FROM</label><div class="selectwrap"><select id="source"></select></div></div>
    <button class="swap" id="swap" type="button" aria-label="Swap languages">⇄</button>
    <div class="field"><label for="target">TO</label><div class="selectwrap"><select id="target"></select></div></div>
  </div>
  <div class="textgrid">
    <div class="textpanel">
      <div class="panelhead"><span>YOUR TEXT</span><button class="ghost" id="clear" type="button">Clear</button></div>
      <textarea id="input" maxlength="5000" placeholder="এখানে আপনার লেখা লিখুন..."></textarea>
      <div class="panelfoot"><span id="count">0 / 5000</span><button class="ghost" id="paste" type="button">Paste</button></div>
    </div>
    <div class="textpanel">
      <div class="panelhead"><span>TRANSLATION RESULT</span><button class="ghost" id="copy" type="button">Copy</button></div>
      <div id="output" class="result empty">Your translation will appear here.</div>
      <div class="panelfoot"><span>Cloudflare Workers AI</span><span id="resultCount"></span></div>
    </div>
  </div>
  <div class="actions"><button class="primary" id="translate" type="button">Translate now　→</button><button class="secondary" id="reset" type="button">Reset</button></div>
  <p class="hint">🔒 কোনো API token এই পেজে রাখা হয়নি। অনুবাদের অনুরোধ Worker-এর server-side AI binding ব্যবহার করে।</p>
</section>
<div class="features">
  <div class="feature"><div>🌍</div><b>Multilingual</b><p>তালিকাভুক্ত ২৮টি ভাষার মধ্যে অনুবাদ।</p></div>
  <div class="feature"><div>⚡</div><b>Simple workflow</b><p>মোবাইল ও ডেস্কটপে ব্যবহার উপযোগী interface।</p></div>
  <div class="feature"><div>🛡️</div><b>Security-first</b><p>ইনপুট যাচাই ও নিরাপত্তা response headers যুক্ত।</p></div>
</div>
<p class="notice">ব্যবহার Cloudflare Workers AI-এর quota, model availability ও account limits-এর অধীন। অফুরন্ত ব্যবহারের নিশ্চয়তা নেই।</p>
</main>
<footer>© 2026 LinguaPro · Translation Studio</footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script>
const languages = [
["Arabic","العربية","ar"],["Bengali","বাংলা","bn"],["Chinese","中文","zh"],["Dutch","Nederlands","nl"],
["English","English","en"],["Finnish","Suomi","fi"],["French","Français","fr"],["German","Deutsch","de"],
["Greek","Ελληνικά","el"],["Hebrew","עברית","he"],["Hindi","हिन्दी","hi"],["Indonesian","Bahasa Indonesia","id"],
["Italian","Italiano","it"],["Japanese","日本語","ja"],["Korean","한국어","ko"],["Malay","Bahasa Melayu","ms"],
["Persian","فارسی","fa"],["Polish","Polski","pl"],["Portuguese","Português","pt"],["Russian","Русский","ru"],
["Spanish","Español","es"],["Swahili","Kiswahili","sw"],["Swedish","Svenska","sv"],["Thai","ไทย","th"],
["Turkish","Türkçe","tr"],["Ukrainian","Українська","uk"],["Urdu","اردو","ur"],["Vietnamese","Tiếng Việt","vi"]
];
const $ = id => document.getElementById(id);
const source = $("source"), target = $("target"), input = $("input"), output = $("output");
for (const [name,label,code] of languages) {
  for (const select of [source,target]) {
    const option = document.createElement("option");
    option.value = code; option.textContent = label + " · " + name; select.appendChild(option);
  }
}
source.value = "bn"; target.value = "en";
let toastTimer;
function toast(message) {
  const t = $("toast"); t.textContent = message; t.style.display = "block";
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.display = "none", 2600);
}
input.addEventListener("input", () => $("count").textContent = input.value.length + " / 5000");
$("swap").addEventListener("click", () => { const old=source.value; source.value=target.value; target.value=old; });
$("clear").addEventListener("click", () => { input.value=""; $("count").textContent="0 / 5000"; input.focus(); });
$("reset").addEventListener("click", () => {
  $("clear").click(); output.textContent="Your translation will appear here."; output.classList.add("empty");
  $("resultCount").textContent=""; $("status").textContent="● Ready to translate";
});
$("paste").addEventListener("click", async () => {
  try { input.value=await navigator.clipboard.readText(); input.dispatchEvent(new Event("input")); }
  catch { toast("Clipboard permission was not granted."); }
});
$("copy").addEventListener("click", async () => {
  if (output.classList.contains("empty")) return toast("Nothing to copy yet.");
  try { await navigator.clipboard.writeText(output.textContent); toast("Translation copied!"); }
  catch { toast("Could not access clipboard."); }
});
$("translate").addEventListener("click", async () => {
  const text=input.value.trim();
  if (!text) return toast("আগে অনুবাদের জন্য কিছু লিখুন।");
  if (text.length>5000) return toast("সর্বোচ্চ ৫,০০০ অক্ষর লিখতে পারবেন।");
  if (source.value===target.value) return toast("দুটি আলাদা ভাষা নির্বাচন করুন।");
  const btn=$("translate"); btn.disabled=true; btn.textContent="Translating…";
  $("status").textContent="● Translating"; output.classList.remove("empty"); output.textContent="অনুবাদ করা হচ্ছে…";
  try {
    const response=await fetch("/api/translate", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({text,source:source.value,target:target.value})
    });
    const data=await response.json().catch(()=>({error:"Server returned an invalid response."}));
    if (!response.ok) throw new Error(data.error || "Translation failed.");
    output.textContent=data.translatedText || "No translation returned.";
    $("resultCount").textContent=output.textContent.length+" chars";
    $("status").textContent="● Translation complete";
  } catch(error) {
    output.textContent=error.message || "অনুবাদ করা যায়নি। পরে আবার চেষ্টা করুন।";
    $("status").textContent="● Service unavailable"; toast("অনুবাদ সম্পন্ন হয়নি।");
  } finally { btn.disabled=false; btn.textContent="Translate now　→"; }
});
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      return secure(new Response(PAGE, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
      }));
    }

    if (url.pathname === "/api/health" && request.method === "GET") {
      return secure(json({ ok: true, service: "LinguaPro", aiConfigured: !!env.AI }));
    }

    if (url.pathname !== "/api/translate") {
      return secure(json({ error: "Not found" }, 404));
    }

    if (request.method !== "POST") {
      return secure(json({ error: "Method not allowed" }, 405));
    }

    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) {
      return secure(json({ error: "Cross-origin request blocked" }, 403));
    }

    const fetchSite = request.headers.get("Sec-Fetch-Site");
    if (fetchSite === "cross-site") {
      return secure(json({ error: "Cross-site request blocked" }, 403));
    }

    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return secure(json({ error: "Content-Type must be application/json" }, 415));
    }

    const contentLength = Number(request.headers.get("Content-Length") || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return secure(json({ error: "Request too large" }, 413));
    }

    let body;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
        return secure(json({ error: "Request too large" }, 413));
      }
      body = JSON.parse(raw);
    } catch {
      return secure(json({ error: "Invalid JSON" }, 400));
    }

    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const source = typeof body?.source === "string" ? body.source : "";
    const target = typeof body?.target === "string" ? body.target : "";

    if (!text) return secure(json({ error: "Please enter text to translate." }, 400));
    if (text.length > MAX_CHARS) return secure(json({ error: "Maximum 5000 characters per request." }, 413));
    if (!LANGUAGE_CODES.has(source) || !LANGUAGE_CODES.has(target)) {
      return secure(json({ error: "Unsupported language selection." }, 400));
    }
    if (source === target) return secure(json({ error: "Choose two different languages." }, 400));

    if (!env.AI || typeof env.AI.run !== "function") {
      return secure(json({ error: "Workers AI binding is missing. Add an AI binding named AI in Worker Settings." }, 503));
    }

    try {
      const result = await env.AI.run(MODEL, {
        text,
        source_lang: source,
        target_lang: target
      });
      const translatedText = result?.translated_text || result?.translation || result?.translatedText;
      if (typeof translatedText !== "string" || !translatedText.trim()) {
        return secure(json({ error: "The translation model returned an empty result. Please retry." }, 502));
      }
      return secure(json({ translatedText, source, target }));
    } catch {
      return secure(json({
        error: "Translation service is temporarily unavailable or the account quota was reached. Please try again later."
      }, 503));
    }
  }
};
