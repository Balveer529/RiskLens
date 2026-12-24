/* ===================== RiskLens v8: Live Protection and premium Command Centre =====================
   The local server (run.bat) watches this computer continuously: new risky files, ransomware-like bursts in
   watched folders, tripwire files, removable drives and, on Windows, Defender, firewall, listening ports,
   start-up programs, administrator accounts and Defender detections. This page streams those events. */
(() => {
"use strict";
const {ic, plural, cur, prefs, refreshShell} = window.RLcore, R7 = window.RLdash;
const L8 = {status:null, since:0, events:[], timer:null, first:true, busy:false, chart:null, filter:"all", err:null};
const SEV = {critical:["Critical", 0], high:["High", 1], medium:["Medium", 2], info:["Info", 3]};
window.RLui = {toast:(...x) => toast(...x)};
window.RLlive = {state:() => liveState(), get status() { return L8.status; }, get events() { return L8.events; }, poll:() => poll(), set:on => setLive(on)};
const KIND_IC = {file:"file", ransomware:"alert", tripwire:"bolt", usb:"save", defender:"shield", firewall:"shield", network:"globe", startup:"play", accounts:"user", folder:"layers", system:"timer"};
const ago = t => { const s = Math.max(0, (Date.now() - new Date(t)) / 1000); return s < 10 ? "just now" : s < 60 ? Math.round(s) + " s ago" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago"; };
const dur = s => s < 60 ? s + " s" : s < 3600 ? Math.floor(s / 60) + " min" : Math.floor(s / 3600) + " h " + Math.floor(s % 3600 / 60) + " min";
const ackKey = e => e.t + "|" + e.title;
const acked = e => (store.liveAck || []).includes(ackKey(e));
const unacked = () => L8.events.filter(e => (e.sev === "critical" || e.sev === "high") && !acked(e));
function liveState() {
  const s = L8.status; if (!apiOn()) return {c:"na", t:"Needs run.bat", d:"Start RiskLens with run.bat to switch on live protection."};
  if (L8.err && !s) return {c:"off", t:"Not connected", d:"The local RiskLens server is not answering."};
  if (!s || !s.running) return {c:"off", t:"Off", d:"Live protection is switched off."};
  const u = unacked(); if (u.some(e => e.sev === "critical")) return {c:"crit", t:"Threat alert", d:`${plural(u.filter(e => e.sev === "critical").length, "critical alert")} to review`};
  if (u.length) return {c:"warn", t:"Attention", d:`${plural(u.length, "alert")} to review`};
  return {c:"ok", t:"Protected", d:`Watching live · ${s.cycles.toLocaleString("en-US")} checks`};
}

/* ---------- polling ---------- */
async function poll() {
  if (L8.busy || !dek || !apiOn()) return; L8.busy = true;
  try {
    const s = await api("live/status?since=" + L8.since); L8.err = null; L8.status = s;
    const fresh = s.events || []; if (s.next < L8.since) { L8.events = []; L8.since = 0; }   // server restarted
    if (fresh.length) { L8.events = L8.events.concat(fresh).slice(-400); L8.since = fresh[fresh.length - 1].id; }
    const serious = fresh.filter(e => (e.sev === "critical" || e.sev === "high") && !acked(e));
    if (L8.first) { L8.first = false; const missed = serious.filter(e => e.t > (store.liveSeen || "")); if (missed.length) toast("high", `${plural(missed.length, "alert")} while you were away`, missed[0].title, "#live"); }
    else serious.forEach(e => { toast(e.sev, e.title, e.detail || e.path, "#live"); desktop(e); });
    fresh.filter(e => e.sev === "critical").forEach(e => logEv("Live alert", e.title.slice(0, 120)));
    if (fresh.length) { store.liveSeen = fresh[fresh.length - 1].t; save(); }
    credit(s);
  } catch (e) { L8.err = e.message || "error"; }
  finally { L8.busy = false; paint(); }
}
function startPolling() { if (L8.timer || !apiOn()) return; poll(); L8.timer = setInterval(poll, 3000); }
function stopPolling() { clearInterval(L8.timer); L8.timer = null; L8.events = []; L8.since = 0; L8.first = true; L8.status = null; }
const en8 = enter; enter = function (k, st) { en8(k, st); if (dek) startPolling(); };
const lk8 = lockNow; lockNow = async function (n) { stopPolling(); $("#toasts")?.replaceChildren(); return lk8(n); };
/* live watching of folders counts as the routine "check watched folders" task, once a day */
function credit(s) { if (!s.running || !s.watchers?.some(w => w.id === "folders" && w.state === "on")) return; const r = store.routine ||= {}, t = todayD();
  if (r.fim !== t && s.uptime > 60) { r.fim = t; save(); logEv("Routine done automatically", "Watched folders checked by live protection"); } }

/* ---------- toasts and desktop alerts ---------- */
function toast(sev, title, detail, href) {
  let box = $("#toasts"); if (!box) { document.body.insertAdjacentHTML("beforeend", '<div id="toasts" class="no-print" aria-live="assertive"></div>'); box = $("#toasts"); }
  const el = document.createElement("div"); el.className = "toast8 s-" + sev;
  el.innerHTML = `<span class="tdot"></span><div><b>${esc(title)}</b>${detail ? `<small>${esc(String(detail).slice(0, 140))}</small>` : ""}</div><button aria-label="Close">×</button>`;
  el.onclick = e => { if (e.target.tagName !== "BUTTON" && href) location.hash = href; el.remove(); };
  box.prepend(el); [...box.children].slice(4).forEach(x => x.remove()); setTimeout(() => el.classList.add("out"), sev === "critical" ? 20000 : 9000); setTimeout(() => el.remove(), sev === "critical" ? 20600 : 9600);
}
function desktop(e) { try { if (window.Notification && Notification.permission === "granted" && document.hidden) new Notification("RiskLens: " + e.title, {body:(e.detail || e.path || "").slice(0, 180), tag:"rl" + e.id}); } catch (x) {} }

/* ---------- top-bar live chip ---------- */
function chip() {
  const tb = $(".tb6"); if (!tb) return; let c = $("#livechip");
  if (!c) { $("#cpbtn") ? $("#cpbtn").insertAdjacentHTML("afterend", '<a id="livechip" href="#live" class="livechip"><i></i><span></span></a>') : tb.insertAdjacentHTML("afterbegin", '<a id="livechip" href="#live" class="livechip"><i></i><span></span></a>'); c = $("#livechip"); }
  const st = liveState(); c.className = "livechip " + st.c; c.querySelector("span").textContent = st.c === "ok" ? "Live" : st.c === "na" ? "Live off" : st.t; c.title = st.d;
}

/* ---------- Live Protection page ---------- */
const orb = (st, big) => `<div class="orb8 ${st.c} ${big ? "big" : ""}" aria-hidden="true"><i></i><i></i><i></i><b>${st.c === "crit" ? "!" : st.c === "warn" ? "!" : st.c === "ok" ? "✓" : "–"}</b></div>`;
views.live = function () {
  if (!apiOn()) return page("Live Protection", "Real-time watching of this computer", `<section class="lv-hero na">${orb({c:"na"}, true)}<div><span class="eyebrow">Live protection</span><h2>Start RiskLens with run.bat to switch this on</h2>
    <p>Live protection runs in the small local RiskLens server, so it needs the app to be opened by <b>run.bat</b> (Windows) or <b>run.sh</b>, not by double-clicking the HTML file. It then watches this computer every few seconds:</p>
    <ul class="ticks"><li>Disguised programs and macro files arriving in Downloads, Desktop and Temp</li><li>Bursts of file changes that look like ransomware in folders you watch</li><li>Tripwire files that should never change</li><li>New USB drives</li><li>On Windows: Defender switched off, firewall off, new open ports, new start-up programs, new administrators and Defender detections</li></ul></div></section>`);
  const st = liveState();
  page("Live Protection", "Real-time watching of this computer, streamed from the local RiskLens server", `
  <section class="lv-hero ${st.c}" id="lvhero"></section>
  <div class="lv-tiles" id="lvtiles"></div>
  <div class="grid lv-main"><section class="card"><div class="head"><h2>${ic("bell")}Live event stream</h2><span class="lv-filter">${["all", "critical", "high", "medium", "info"].map(f => `<button data-lf="${f}" class="${L8.filter === f ? "on" : ""}">${f === "all" ? "All" : SEV[f][0]}</button>`).join("")}</span></div><div id="lvfeed" class="lvfeed"></div></section>
   <div><section class="card"><div class="head"><h2>${ic("trend")}Activity</h2><span class="muted">Last 30 minutes</span></div><div class="chart" style="height:180px"><canvas id="lvchart"></canvas></div></section>
    <section class="card"><div class="head"><h2>${ic("bolt")}Ransomware tripwires</h2></div><p class="small muted">Places two small decoy files in a folder you choose. Ransomware encrypts everything it finds, so if they change you get a critical alert within seconds. They are the only files RiskLens ever writes.</p>
     <div class="row"><label style="flex:1">Folder<input id="cvpath" placeholder="e.g. C:\\Users\\you\\Documents\\Accounts"></label><button class="btn" id="cvplace">Place</button><button class="btn ghost" id="cvremove">Remove</button></div><div id="cvlist"></div></section>
    <section class="card"><div class="head"><h2>${ic("shield")}Try it safely</h2></div><p class="small">Save any file in Downloads named <code>test.pdf.exe</code> (rename a text file). An alert appears here within seconds. Delete it afterwards.</p>
     <p class="small"><button class="btn ghost" id="lvnotif">Enable desktop alerts</button> <span class="muted" id="lvnmsg"></span></p></section></div></div>`);
  const ac = cssVar("--accent");
  chart("lvchart", {type:"bar", data:{labels:[...Array(30).keys()].map(i => i === 29 ? "now" : (29 - i) % 5 === 0 ? `-${29 - i}m` : ""), datasets:[["critical", "#ef4444"], ["high", "#f97316"], ["medium", "#eab308"], ["info", ac]].map(([k, c]) => ({label:SEV[k][0], data:Array(30).fill(0), backgroundColor:c, borderRadius:3, stack:"s"}))},
    options:{...base, animation:{duration:300}, plugins:{legend:{display:true, position:"bottom", labels:{boxWidth:10}}}, scales:{x:{stacked:true, grid:{display:false}, ticks:{autoSkip:false, maxRotation:0}}, y:{stacked:true, beginAtZero:true, ticks:{precision:0}, grid:{color:cssVar("--line")}}}}});
  L8.chart = charts[charts.length - 1];
  $$("[data-lf]").forEach(b => b.onclick = () => { L8.filter = b.dataset.lf; $$("[data-lf]").forEach(x => x.classList.toggle("on", x === b)); paint(); });
  const cv = async act => { const p = $("#cvpath").value.trim(); if (!p) return $("#cvpath").focus(); try { const r = await api("live/canary", {action:act, path:p}); if (!r.ok) throw new Error(r.error); logEv("Tripwire " + (act === "place" ? "placed" : "removed"), ""); toast("info", act === "place" ? "Tripwires placed" : `Removed ${r.removed} tripwire file(s)`, p); poll(); } catch (e) { toast("high", "Could not do that", e.message); } };
  $("#cvplace").onclick = () => cv("place"); $("#cvremove").onclick = () => cv("remove");
  $("#lvnotif").onclick = async () => { if (!window.Notification) return $("#lvnmsg").textContent = "This browser has no desktop alerts."; const p = await Notification.requestPermission(); $("#lvnmsg").textContent = p === "granted" ? "Desktop alerts are on while RiskLens is open in the background." : "Permission was not given."; };
  paint(); poll();
};
async function setLive(on) { try { await api(on ? "live/start" : "live/stop", {auto:$("#lvauto") ? $("#lvauto").checked : undefined}); logEv("Live protection " + (on ? "started" : "stopped"), ""); } catch (e) { toast("high", "Could not change live protection", e.message); } poll(); }
function eventRow(e) { const a = acked(e), serious = e.sev === "critical" || e.sev === "high";
  return `<div class="ev8 s-${e.sev} ${a ? "ack" : ""}"><span class="evic">${ic(KIND_IC[e.kind] || "alert")}</span><div class="evb"><div class="evh"><span class="sv8">${SEV[e.sev]?.[0] || e.sev}</span><b>${esc(e.title)}</b><time title="${esc(e.t)}">${ago(e.t)}</time></div>
   ${e.detail ? `<p>${esc(e.detail)}</p>` : ""}${e.path ? `<code>${esc(e.path)}</code>` : ""}${e.sha256 ? `<small class="muted">SHA-256 ${esc(e.sha256.slice(0, 24))}…</small>` : ""}
   ${serious && !a ? `<div class="evact"><button class="btn" data-inc="${e.id}">Start incident response</button><button class="btn ghost" data-ack="${e.id}">Mark reviewed</button></div>` : ""}</div></div>`; }
function paint() {
  chip();
  const s = L8.status, st = liveState();
  const h = $("#lvhero"); if (h) { h.className = "lv-hero " + st.c;
    h.innerHTML = `${orb(st, true)}<div class="lvh-main"><span class="eyebrow">Live protection</span><h2>${st.t}</h2><p>${esc(st.d)}</p>
     <div class="lvm">${s ? `<span><b>${s.running ? dur(s.uptime) : "–"}</b>uptime</span><span><b>${(s.cycles || 0).toLocaleString("en-US")}</b>checks run</span><span><b>${s.last && s.running ? Math.max(0, Math.round(s.now - s.last)) + " s" : "–"}</b>since last check</span><span class="c"><b>${s.hour.critical}</b>critical / h</span><span class="h"><b>${s.hour.high}</b>high / h</span>` : '<span class="muted">Connecting…</span>'}</div></div>
     <div class="lvh-ctl">${s?.running ? '<button class="btn danger8" id="lvstop">Stop</button>' : '<button class="btn" id="lvstart">Start live protection</button>'}<label class="switch"><input type="checkbox" id="lvauto" ${s?.auto ? "checked" : ""}> Start automatically with RiskLens</label>${unacked().length ? '<button class="btn ghost" id="lvackall">Mark all reviewed</button>' : ""}</div>`;
    $("#lvstart") && ($("#lvstart").onclick = () => setLive(true)); $("#lvstop") && ($("#lvstop").onclick = () => setLive(false));
    $("#lvauto").onchange = e => api("live/auto", {auto:e.target.checked}).then(poll).catch(() => {});
    $("#lvackall") && ($("#lvackall").onclick = () => { store.liveAck = [...new Set([...(store.liveAck || []), ...unacked().map(ackKey)])].slice(-500); save(); paint(); refreshShell(); }); }
  const t = $("#lvtiles"); if (t && s) t.innerHTML = s.watchers.map(w => `<div class="lvt ${w.state}"><i></i><b>${esc(w.name)}</b><small>${esc(w.detail)}</small><em>${{on:"Watching", off:"Off", idle:"Not set up", alert:"Tripped", na:"Not on this system"}[w.state] || w.state}</em></div>`).join("");
  const f = $("#lvfeed"); if (f) { const list = [...L8.events].reverse().filter(e => L8.filter === "all" || e.sev === L8.filter).slice(0, 80);
    f.innerHTML = list.length ? list.map(eventRow).join("") : `<div class="lvempty">${s?.running ? `${orb({c:"ok"})}<p><b>All quiet.</b> Nothing suspicious since live protection started.</p>` : "<p>Start live protection to see events here.</p>"}</div>`; }
  const cl = $("#cvlist"); if (cl && s) cl.innerHTML = s.canaries.length ? `<table>${s.canaries.map(c => `<tr><td><small>${esc(c.path)}</small></td><td>${c.tripped ? '<span class="badc">Tripped</span>' : '<span class="okc">Intact</span>'}</td></tr>`).join("")}</table>` : "";
  if (L8.chart && $("#lvchart")) { const now = Date.now(), b = {critical:Array(30).fill(0), high:Array(30).fill(0), medium:Array(30).fill(0), info:Array(30).fill(0)};
    L8.events.forEach(e => { const m = Math.floor((now - new Date(e.t)) / 60000); if (m >= 0 && m < 30 && b[e.sev]) b[e.sev][29 - m]++; });
    L8.chart.data.datasets.forEach((d, i) => d.data = b[["critical", "high", "medium", "info"][i]]); L8.chart.update("none"); }
  const w = $("#lvwidget"); if (w) w.outerHTML = liveWidget();
  const g = $("#greet .gl"); if (g) g.outerHTML = greetLive();
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-ack]"); if (a) { const ev = L8.events.find(x => x.id === Number(a.dataset.ack)); if (ev) { store.liveAck = [...(store.liveAck || []), ackKey(ev)].slice(-500); save(); paint(); } }
  const i = e.target.closest("[data-inc]"); if (i) { const ev = L8.events.find(x => x.id === Number(i.dataset.inc)); if (!ev) return; const L = incs();
    const rec = {id:L.reduce((m, x) => Math.max(m, x.id), 0) + 1, type:["ransomware", "tripwire"].includes(ev.kind) ? "ransom" : "other", title:ev.title.slice(0, 120), aware:new Date(ev.t).toISOString(), personal:false, steps:{}, notes:`From live protection (${ev.t}): ${ev.title}. ${ev.detail || ""} ${ev.path || ""}`.slice(0, 4000), closed:null, notified:false};
    L.push(rec); store.liveAck = [...(store.liveAck || []), ackKey(ev)].slice(-500); save(); logEv("Incident opened", "From live alert: " + ev.title.slice(0, 80)); location.hash = "respond/" + rec.id; }
});
setInterval(() => { if (location.hash.startsWith("#live") || location.hash === "" || location.hash.startsWith("#dashboard")) $$(".ev8 time, .lvw time").forEach(t => t.textContent = ago(t.title)); }, 15000);

/* ---------- dashboard: live widget, greeting, premium touches ---------- */
function liveWidget() {
  const st = liveState(), s = L8.status, recent = [...L8.events].reverse().filter(e => e.kind !== "system").slice(0, 3);
  return `<section class="card lvw ${st.c}" id="lvwidget"><div class="lvw-l">${orb(st)}<div><span class="eyebrow">Live protection</span><b>${st.t}</b><small>${esc(st.d)}</small></div></div>
   <div class="lvw-m">${recent.length ? recent.map(e => `<a href="#live" class="lvwe s-${e.sev}"><span class="sv8">${SEV[e.sev]?.[0]}</span>${esc(e.title)}<time title="${esc(e.t)}">${ago(e.t)}</time></a>`).join("") : `<span class="muted small">${st.c === "na" ? "Open RiskLens with run.bat to stream live events from this computer." : s?.running ? "No suspicious activity. Watching downloads, desktop, watched folders, drives" + (s.windows ? " and Windows protection." : ".") : "Switch it on to watch this computer in real time."}</span>`}</div>
   <div class="lvw-r"><a class="btn ${st.c === "off" ? "" : "ghost"}" href="#live">${st.c === "off" ? "Turn on" : "Open"}</a></div></section>`;
}
R7.WDEF.live = ["Live protection", 12];
Object.values(R7.PRESETS).forEach(p => { if (!p.includes("live")) p.splice(1, 0, "live"); });
R7.widgets.live = () => liveWidget();
const hour = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const greetLive = () => { const st = liveState(); return `<a class="gl ${st.c}" href="#live"><i></i>${st.c === "ok" ? "Live protection on" : st.c === "na" ? "Live protection needs run.bat" : st.t}</a>`; };
R7.after.push(a => {
  const d = new Date().toLocaleDateString("en-GB", {weekday:"long", day:"numeric", month:"long", year:"numeric"});
  $("#content").insertAdjacentHTML("afterbegin", `<section id="greet" class="greet8"><div><small>${esc(d)}</small><h2>${hour()}, ${esc(a.org)}</h2></div><div class="gr">${greetLive()}
    <a class="gq" href="#assess">${ic("plus")}New assessment</a><a class="gq" href="#simulate">${ic("play")}Simulate attack</a><button class="gq" id="gcp">${ic("bolt")}Ask Copilot</button></div></section>`);
  $("#gcp").onclick = () => $("#cpbtn")?.click();
  $(".hero6")?.classList.add("prem");
});
const dash8 = views.dashboard;
views.dashboard = function () { const d = prefs().dash; if (d?.order && !d.order.includes("live")) { const i = d.order.indexOf("hero"); d.order.splice(i < 0 ? 0 : i + 1, 0, "live"); } dash8(); paint(); };

/* ---------- Copilot learns about live protection ---------- */
R7.intents.push(t => {
  if (!/live|real.?time|monitor|right now|alerts?\b|watching|tripwire|canary/.test(t)) return null;
  const st = liveState(), s = L8.status, u = unacked();
  if (st.c === "na") return {h:"Live protection needs RiskLens to be started with run.bat. Then it watches this computer every few seconds."};
  if (!s?.running) return {h:`Live protection is off. <a class="cpb" href="#live">Turn it on</a>`};
  return {h:`Live protection is <b>${st.t.toLowerCase()}</b>: running for ${dur(s.uptime)}, ${s.cycles.toLocaleString("en-US")} checks, ${s.hour.critical} critical and ${s.hour.high} high alerts in the last hour.${u.length ? `<br>Needs review: ${u.slice(-3).map(e => esc(e.title)).join("; ")}` : ""} <a class="cpb" href="#live">Open Live Protection</a>`};
});

/* ---------- nav, version, start ---------- */
function nav8() { const g = $(`.side [data-grp="Protect"]`)?.nextElementSibling; if (g && !$('.side a[data-nav="live"]')) g.insertAdjacentHTML("afterbegin", `<a href="#live" data-nav="live">${ic("shield")}<span>Live Protection</span><em class="nb new" data-new>LIVE</em></a>`); chip(); }
const page8 = page; page = function (...x) { page8(...x); nav8(); };
nav8();
$(".side .brand small") && ($(".side .brand small").textContent = "Cyber posture · v8");
$(".side .foot small") && ($(".side .foot small").textContent = "Version 8 · Encrypted on this computer. A self-assessment, not an audit or certification.");
if (dek) startPolling();
})();

