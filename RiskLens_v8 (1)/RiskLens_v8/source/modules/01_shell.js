/* ===================== RiskLens v8: shell, access panel, risk register, simulator, roadmap, suppliers =====================
   New shell (sidebar, top bar, notification centre, session timer), Command Centre dashboard with the
   Posture Index, access panel (lock screen, access history, hardening score, privacy shield, panic lock),
   Risk Register with heat maps, Attack Simulator, Security Roadmap and Supplier Risk.
   Everything reads from the same encrypted store; the official score is never changed. */
(() => {
"use strict";

/* ---------- icons ---------- */
const P = {
 dash:'<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
 plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>', hist:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
 check:'<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>', sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
 layers:'<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>', cpu:'<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
 siren:'<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 21h14M12 3V2M4.2 6.2l-.7-.7M19.8 6.2l.7-.7M3 12H2M22 12h-1"/>', cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>', route:'<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
 play:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8z"/>', badge:'<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z"/><path d="m9 12 2 2 4-4"/>',
 coins:'<circle cx="8" cy="8" r="6"/><path d="M18.1 10.4A6 6 0 1 1 10.3 18M7 6h1v4M16.7 13.9l.7.7-2.8 2.8"/>', wallet:'<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4h-4z"/>',
 umb:'<path d="M23 12a11 11 0 0 0-22 0z"/><path d="M12 12v8a2 2 0 0 0 4 0"/>', scale:'<path d="M16 16l3-8 3 8c-.9.6-1.9 1-3 1s-2.1-.4-3-1zM2 16l3-8 3 8c-.9.6-1.9 1-3 1s-2.1-.4-3-1zM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
 grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', truck:'<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
 map:'<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16M16 6v16"/>', key:'<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
 fish:'<path d="M4 4h16v16H4z"/><path d="m4 6 8 7 8-7"/>', globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20z"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M6.5 17A2.5 2.5 0 0 0 4 19.5 2.5 2.5 0 0 0 6.5 22H20v-5"/>', life:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.9 4.9 4.3 4.3M14.8 14.8l4.3 4.3M14.8 9.2l4.3-4.3M4.9 19.1l4.3-4.3"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>', save:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', sheet:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>', search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M17.9 17.9A10 10 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5.1-5.9M9.9 4.2A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.2 3.2M1 1l22 22"/>',
 alert:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>', bolt:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>', brief:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
 shield:'<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z"/>', trend:'<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>'};
const ic = (n, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${P[n] || P.dash}</svg>`;

/* ---------- theme: dark by default unless the person chose light ---------- */
try { if (!localStorage.getItem("risklens.theme")) { document.documentElement.classList.add("dark"); chartColours(); } } catch (e) {}

/* ---------- small helpers ---------- */
const cur = () => byId(dashId) || latest();
const prefs = () => store.prefs ||= {};
const daysSince = d => d ? ageDays(d) : null;
const plural = (n, w, p = w + "s") => `${n} ${n === 1 ? w : p}`;
const NAV = [
 ["Overview", [["dashboard","Command Centre","dash"],["risks","Risk Register","grid"],["roadmap","Security Roadmap","route"],["studio","Report Studio","file",1],["brief","Executive Brief","brief"]]],
 ["Assess", [["assess","New Assessment","plus"],["history","Security History","hist"],["compare","Compare Assessments","trend",1],["recommendations","Recommendations","bolt",1],["actions","Remediation Tracker","check",1],["gap","Maturity and Gap Analysis","target",1],["planner","What-if Planner","sliders"],["frameworks","Framework Coverage","layers",1]]],
 ["Protect", [["device","Device Protection","cpu"],["respond","Incident Response","siren"],["routine","Routine Tasks","cal"],["vendors","Supplier Risk","truck",1]]],
 ["Resilience", [["simulate","Attack Simulator","play",1],["scenarios","Attack Scenarios","target"],["paths","Attack Paths","map"],["assurance","Evidence and Assurance","badge"],["exposure","Risk Exposure (KES)","coins"],["budget","Budget Optimiser","wallet"],["insurance","Insurance Readiness","umb"]]],
 ["Compliance", [["dpa","Kenya Data Protection","scale"]]],
 ["Tools", [["password","Password Strength","key"],["phishing","Phishing Exercise","fish"],["breach","Domain Breach Lookup","globe"]]],
 ["Resources", [["insights","Security Insights","book",1],["method","Method and Limits","book"],["incident","Incident Guide","life"],["templates","Starter Documents","file"],["backup","Backup and Restore","save"],["datahealth","Data Health","cpu",1],["security","Security and Access","lock"]]]];

/* ---------- shell: sidebar and top bar ---------- */
function buildShell() {
  const side = $(".side"); if (!side || side.dataset.rl8) return; side.dataset.rl8 = "1";
  let shut = {}; try { shut = JSON.parse(localStorage.getItem("risklens.navshut")) || {}; } catch (e) {}
  const small = side.querySelector(":scope > small");
  side.querySelector(".brand").innerHTML = `<span class="logo">${ic("shield")}</span><span>RiskLens<small>Cyber posture · v8</small></span>`;
  side.querySelector("nav").innerHTML = NAV.map(([g, items]) => `<button class="grp ${shut[g] ? "shut" : ""}" data-grp="${g}" aria-expanded="${!shut[g]}">${g}</button><div class="items">${items.map(([h, t, i, nw]) =>
    `<a href="#${h}" data-nav="${h}">${ic(i)}<span>${t}</span>${nw ? '<em class="nb new" data-new>NEW</em>' : ""}</a>`).join("")}${g === "Resources" ? `<a data-do="export" tabindex="0" style="cursor:pointer">${ic("sheet")}<span>Export to Excel</span></a>` : ""}</div>`).join("");
  const btns = $("#sidebtns");
  side.insertAdjacentHTML("beforeend", '<div class="foot"></div>'); const foot = side.querySelector(".foot");
  if (btns) foot.appendChild(btns); if (small) { small.textContent = "Version 8 · Encrypted on this computer. A self-assessment, not an audit or certification."; foot.appendChild(small); }
  side.querySelectorAll("[data-grp]").forEach(b => b.onclick = () => { b.classList.toggle("shut"); shut[b.dataset.grp] = b.classList.contains("shut"); b.setAttribute("aria-expanded", !shut[b.dataset.grp]); try { localStorage.setItem("risklens.navshut", JSON.stringify(shut)); } catch (e) {} });
  const hd = $("main header");
  if (hd && !hd.querySelector(".tb6")) {
    const t = document.createElement("div"); t.className = "htxt"; t.append($("#heading"), $("#sub")); hd.prepend(t);
    hd.insertAdjacentHTML("beforeend", `<div class="tb6 no-print"><button id="tbsearch" title="Search (Ctrl K)">${ic("search")}<span class="lbl">Search</span><kbd>Ctrl K</kbd></button>
      <span class="chip" id="sess" title="Locks automatically when idle">${ic("timer")}<span>–</span></span>
      <button id="ntfbtn" title="Notifications" aria-label="Notifications">${ic("bell")}<span class="count" hidden></span></button>
      <button id="tblock" title="Lock now (Ctrl Shift L)" aria-label="Lock now">${ic("lock")}</button></div>`);
    $("#tbsearch").onclick = () => search(); $("#ntfbtn").onclick = openNotices; $("#tblock").onclick = () => lockNow();
  }
}
function refreshShell() {
  buildShell(); if (!dek) return;
  const N = notices(), hot = N.filter(n => n.s <= 1).length, c = $("#ntfbtn .count");
  if (c) { c.hidden = !hot; c.textContent = hot; }
  const a = latest(), badge = (h, n, hotb) => { const l = $(`.side a[data-nav="${h}"]`); if (!l) return; l.querySelector(".nb:not([data-new])")?.remove(); if (n) l.insertAdjacentHTML("beforeend", `<em class="nb ${hotb ? "hot" : ""}">${n}</em>`); };
  const open = a ? a.actions.filter(x => x.status !== "Resolved") : [], over = open.filter(x => x.due && x.due < todayD()).length;
  badge("actions", open.length, over > 0);
  badge("respond", openIncs().length, openIncs().some(i => i.personal && !i.notified));
  badge("routine", ROUTINE.filter(r => routineLast(r[0]) && routineState(r) === "late").length, true);
  badge("vendors", vendors().filter(vLate).length, true);
  if (a) { const hr = riskList(a).filter(r => r.L * r.I >= 15).length; badge("risks", hr, true); }
  let seen = []; try { seen = JSON.parse(localStorage.getItem("risklens.seen")) || []; } catch (e) {}
  const v = location.hash.slice(1).split("/")[0]; if (v && !seen.includes(v)) { seen.push(v); try { localStorage.setItem("risklens.seen", JSON.stringify(seen)); } catch (e) {} }
  $$(".side [data-new]").forEach(e => { if (seen.includes(e.parentElement.dataset.nav)) e.remove(); });
}
const page6 = page;
page = function (title, sub, html) { page6(title, sub, html); try { refreshShell(); } catch (e) {} };

/* ---------- session timer, panic lock, privacy shield ---------- */
setInterval(() => {
  const s = $("#sess span"); if (!s || !dek || !V) return;
  const left = Math.max(0, (V.autolock || 5) * 60000 - (Date.now() - lastBump)), m = Math.floor(left / 60000), sec = Math.floor(left % 60000 / 1000);
  s.textContent = `${m}:${String(sec).padStart(2, "0")}`; $("#sess").classList.toggle("low", left < 60000);
}, 1000);
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "l" && dek) { e.preventDefault(); lockNow(); } });
window.addEventListener("blur", () => { if (dek && store.prefs?.shield) document.body.classList.add("shield"); });
window.addEventListener("focus", () => document.body.classList.remove("shield"));

/* ---------- access history (only times and outcomes, kept unencrypted so failures can be recorded while locked) ---------- */
const AKEY = "risklens.access";
const alog = () => { try { const L = JSON.parse(localStorage.getItem(AKEY)); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
const alogAdd = (ok, m) => { const L = alog(); L.push({t:new Date().toISOString(), ok, m}); try { localStorage.setItem(AKEY, JSON.stringify(L.slice(-120))); } catch (e) {} };
let method = "passphrase";
document.addEventListener("click", e => { if (e.target.closest("#facebtn")) method = "face"; }, true);
document.addEventListener("submit", e => {
  const id = e.target.id;
  if (id === "login") method = V?.mode === "both" ? "passphrase + face" : "passphrase";
  if (id === "rec") method = "recovery code";
  if (id === "setup") method = "new vault";
  if (id === "er" && $("#t")?.value === "ERASE") try { localStorage.removeItem(AKEY); localStorage.removeItem("risklens.navshut"); } catch (x) {}
}, true);
const rf6 = recordFail; recordFail = function () { alogAdd(false, method); return rf6(); };
let sessFails = 0;
const en6 = enter; enter = function (k, st) { const pre = lastAccess().failsSince; en6(k, st); if (dek) { sessFails = pre; alogAdd(true, method); method = "passphrase"; refreshShell(); } };
function lastAccess() {
  const L = alog(); let i = L.length - 1; while (i >= 0 && !L[i].ok) i--;
  return {last: i >= 0 ? L[i] : null, failsSince: L.slice(i + 1).filter(x => !x.ok).length};
}
const ago = t => { const s = (Date.now() - new Date(t)) / 1000; return s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " min ago" : s < 129600 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " days ago"; };

/* ---------- access panel (lock screen) ---------- */
const lockArt = () => `<section class="lockart" aria-hidden="true">
  <div class="lbrand"><span class="logo">${ic("shield")}</span>RiskLens</div>
  <div><svg class="shield6" viewBox="0 0 300 300"><defs><linearGradient id="lg6" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#2dd4bf"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs>
   <circle class="ring" cx="150" cy="150" r="120" stroke-width="2"/><circle class="ring r2" cx="150" cy="150" r="120" stroke-width="2"/><circle class="ring r3" cx="150" cy="150" r="120" stroke-width="2"/>
   <g class="orbit"><circle cx="150" cy="40" r="5" fill="#2dd4bf"/><circle cx="260" cy="150" r="3.5" fill="#818cf8"/><circle cx="70" cy="230" r="4" fill="#5eead4"/></g>
   <circle cx="150" cy="150" r="110" fill="none" stroke="#ffffff10" stroke-dasharray="2 8"/>
   <path d="M150 78 98 98v40c0 33 22 62 52 72 30-10 52-39 52-72V98l-52-20z" fill="url(#lg6)" opacity=".95"/><path d="m128 146 15 15 30-30" fill="none" stroke="#04131a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>
   <h2>Know where you stand. Fix what matters first.</h2><p>Your security assessments, evidence, incidents and plans, encrypted on this computer and opened only by you.</p>
   <div class="trust"><div><b>AES-256 vault</b>PBKDF2 with 600,000 rounds</div><div><b>Stays on this computer</b>No account, no cloud</div><div><b>Face unlock</b>With a blink liveness check</div></div></div>
  <div class="lclock"><span><b id="lktime">--:--</b><br><span id="lkdate"></span></span><span>Ctrl Shift L locks the app at any time</span></div></section>`;
function decorateLock() {
  const L = $("#lock"); if (!L) return;
  document.body.classList.remove("shield");
  if (!L.querySelector(".lockart")) { L.insertAdjacentHTML("afterbegin", lockArt()); L.classList.add("rl8"); }
  $$("#lock .box input[type=password]").forEach(inp => {
    if (inp.parentElement.classList.contains("pwwrap")) return;
    const w = document.createElement("div"); w.className = "pwwrap"; inp.replaceWith(w); w.append(inp);
    w.insertAdjacentHTML("beforeend", `<span role="button" tabindex="0" class="eye" aria-label="Show passphrase">${ic("eye")}</span>`);   /* not a <button>: older code picks the first button in each form */
    w.insertAdjacentHTML("afterend", '<div class="caps" role="status">Caps Lock is on</div>');
    const eye = w.querySelector(".eye"), flip = () => { const show = inp.type === "password"; inp.type = show ? "text" : "password"; eye.innerHTML = ic(show ? "eyeoff" : "eye"); eye.setAttribute("aria-label", show ? "Hide passphrase" : "Show passphrase"); inp.focus(); };
    eye.onclick = flip; eye.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } };
    const caps = e => { const c = w.parentElement.querySelector(".caps"); if (c && e.getModifierState) c.classList.toggle("on", e.getModifierState("CapsLock")); };
    inp.addEventListener("keydown", caps); inp.addEventListener("keyup", caps);
  });
  const form = $("#login");
  if (form && !$("#lock .lastacc")) {
    const {last, failsSince} = lastAccess();
    if (last || failsSince) form.insertAdjacentHTML("beforebegin", `<div class="lastacc ${failsSince ? "warn" : ""}">${ic(failsSince ? "alert" : "user")}<span>${last ? `Last opened ${ago(last.t)} with ${esc(last.m)}.` : ""} ${failsSince ? `<b>${plural(failsSince, "failed attempt")}</b> since then.` : "No failed attempts since."}</span></div>`);
  }
}
const lui6 = lockUI; lockUI = function (html) { lui6(html); decorateLock(); };
setInterval(() => { const t = $("#lktime"); if (!t || $("#lock").hidden) return; const d = new Date(); t.textContent = d.toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit"}); $("#lkdate").textContent = d.toLocaleDateString("en-GB", {weekday:"long", day:"numeric", month:"long", year:"numeric"}); }, 1000);

/* ---------- posture pillars and the Posture Index ---------- */
const PW = {Controls:30, Evidence:15, Resilience:20, Compliance:10, "This computer":10, Routine:15};
function pillars(a) {
  const as = assured(a), res = Math.round(scenRows(a).reduce((s, r) => s + r.v, 0) / SCEN.length * 10) / 10, dp = dpaScore(), dv = store.device?.checks, rs = routineStats();
  const dOk = dv ? dv.filter(c => c.state === "ok").length : 0, dTot = dv ? dv.filter(c => c.state !== "unknown").length : 0, dBad = dv ? dv.filter(c => c.state === "bad" || c.state === "warn").length : 0;
  return [
   {k:"Controls", v:a.overall, sub:`${a.ranking} · official score`, h:"#report/" + a.id},
   {k:"Evidence", v:as.overall, sub:`Assured · ${as.down.length} unproven`, h:"#assurance/" + a.id},
   {k:"Resilience", v:res, sub:"Average of 6 attack scenarios", h:"#scenarios/" + a.id},
   {k:"Compliance", v:dp.v, sub:dp.v === null ? "Kenya DPA: not started" : `Kenya DPA · ${dp.label}`, h:"#dpa"},
   {k:"This computer", v:dv && dTot ? Math.round(dOk * 100 / dTot) : null, sub:dv ? `${dBad} need attention` : "Not checked yet", h:"#device"},
   {k:"Routine", v:rs.pct, sub:rs.started ? `${rs.late} overdue` : "Not started", h:"#routine"}];
}
function postureIndex(pl) { const use = pl.filter(p => p.v !== null), w = use.reduce((s, p) => s + PW[p.k], 0); return w ? Math.round(use.reduce((s, p) => s + p.v * PW[p.k], 0) / w) : 0; }
const grade = v => v >= 85 ? "A" : v >= 70 ? "B" : v >= 55 ? "C" : v >= 40 ? "D" : "E";
function gauge(v, g, n) {
  const r = 84, C = 2 * Math.PI * r, L = C * .75;
  return `<svg class="gauge6" viewBox="0 0 220 200" role="img" aria-label="Posture Index ${v} of 100, grade ${g}"><defs><linearGradient id="g6grad" x1="0" x2="1"><stop offset="0" stop-color="#f87171"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#2dd4bf"/></linearGradient></defs>
   <circle cx="110" cy="105" r="${r}" class="gt" stroke-dasharray="${L.toFixed(1)} ${C.toFixed(1)}" transform="rotate(135 110 105)"/>
   <circle cx="110" cy="105" r="${r}" class="gv" stroke-dasharray="${(L * v / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(135 110 105)"/>
   <text x="110" y="78" text-anchor="middle" class="gl">POSTURE INDEX</text><text x="110" y="122" text-anchor="middle" class="gn">${v}</text><text x="110" y="148" text-anchor="middle" class="gg">Grade ${g}</text>
   <text x="110" y="190" text-anchor="middle" class="gl" style="font-size:9.5px;letter-spacing:.08em">${n} OF 6 PILLARS MEASURED</text></svg>`;
}

/* ---------- notification centre (pulls from every module) ---------- */
function notices() {
  const out = [], a = cur(), today = todayD(), add = (s, i, t, d, h) => out.push({s, i, t, d, h});
  openIncs().forEach(i => i.personal && !i.notified ? add(0, "siren", `Incident: ${incLeft(i) <= 0 ? "72-hour notice overdue" : fmtLeft(incLeft(i)) + " to notify the Commissioner"}`, i.title || PLAYS[i.type].name, "#respond/" + i.id) : add(1, "siren", `Open incident: ${i.title || PLAYS[i.type].name}`, `${Object.keys(i.steps).length} of ${PLAYS[i.type].steps.length} steps done`, "#respond/" + i.id));
  if (sessFails) add(0, "alert", `${plural(sessFails, "failed unlock attempt")} before this session`, "Check who tried to open RiskLens", "#security");
  if (a) {
    const open = a.actions.filter(x => x.status !== "Resolved"), crit = open.filter(x => x.priority === "Critical" && x.due < today).length, high = open.filter(x => x.priority === "High" && x.due < today).length;
    if (crit) add(0, "bolt", `${plural(crit, "critical action")} past due`, "Open the Action Centre to reassign or complete", "#actions");
    if (high) add(1, "check", `${plural(high, "high-priority action")} past due`, "", "#actions");
    const rv = addDays(a.date.slice(0, 10), 90); if (rv < today) add(1, "hist", "Re-assessment overdue", `Was due ${rv}`, "#assess"); else if (ageDays(rv) >= -14) add(2, "hist", "Re-assessment due soon", `Due ${rv}`, "#assess");
    const hr = riskList(a).filter(r => r.L * r.I >= 15); if (hr.length) add(1, "grid", `${plural(hr.length, "critical risk")} in the register`, hr.slice(0, 2).map(r => r.title).join(", "), "#risks");
    const rr = riskList(a).filter(r => r.review && r.review < today); if (rr.length) add(1, "grid", `${plural(rr.length, "risk review")} overdue`, "", "#risks");
    const as = assured(a), gap = Math.round((a.overall - as.overall) * 10) / 10; if (gap >= 5) add(2, "badge", `Assured score is ${gap} points below reported`, "Confirm evidence for strong answers", "#assurance/" + a.id);
    const inc = inconsistencies(a); if (inc.length) add(2, "alert", `${plural(inc.length, "answer")} worth a second look`, inc[0].t, "#assurance/" + a.id);
    const r = route2next(a); if (r.next && r.steps[0]) add(2, "trend", `Fastest step toward ${r.next[1]}`, r.steps[0].description, "#planner/" + a.id);
  }
  const d = store.device; if (d?.checks) { const b = d.checks.filter(c => c.state === "bad"); if (b.length) add(1, "cpu", `This computer: ${b.length} problem${b.length > 1 ? "s" : ""} to fix`, b.map(c => c.title).slice(0, 2).join(", "), "#device"); if (daysSince(d.when?.slice(0, 10)) > 30) add(2, "cpu", "Device check is over a month old", "", "#device"); }
  const rl = ROUTINE.filter(r => routineLast(r[0]) && routineState(r) === "late"); if (rl.length) add(1, "cal", `${plural(rl.length, "routine task")} overdue`, rl.slice(0, 2).map(r => r[1]).join("; "), "#routine");
  const vd = vendors().filter(vLate); if (vd.length) add(1, "truck", `${plural(vd.length, "supplier review")} due`, vd.slice(0, 3).map(v => v.name).join(", "), "#vendors");
  const vh = vendors().filter(v => vTier(v).risk === "High"); if (vh.length) add(2, "truck", `${plural(vh.length, "high-risk supplier")}`, "Agree safeguards or limit what they can reach", "#vendors");
  const bk = daysSince(store.lastBackup); if (bk === null) add(2, "save", "No backup file downloaded yet", "Your data lives only in this browser", "#backup"); else if (bk > 30) add(1, "save", `Last backup was ${bk} days ago`, "Download a fresh backup", "#backup");
  if (!store.dpa || dpaScore().done === 0) add(3, "scale", "Complete the Kenya data protection checklist", "", "#dpa");
  if (!store.device) add(3, "cpu", "Run the device check on this computer", "", "#device");
  if (!routineStats().started) add(3, "cal", "Start your routine security tasks", "", "#routine");
  if (!vendors().length) add(3, "truck", "List the suppliers who handle your data", "", "#vendors");
  return out.sort((x, y) => x.s - y.s);
}
const SEVT = ["Urgent", "Soon", "Worth doing", "Get set up"];
const feedItem = n => `<li><a href="${n.h}"><span class="ic sv${n.s}">${ic(n.i)}</span><span class="tx">${esc(n.t)}${n.d ? `<small>${esc(n.d)}</small>` : ""}</span><span class="sev sev${n.s}">${SEVT[n.s]}</span></a></li>`;
function openNotices() {
  const N = notices();
  drawer("Notifications", N.length ? `<div class="ntf">${[0, 1, 2, 3].map(s => N.some(n => n.s === s) ? `<h3>${SEVT[s]}</h3><ul class="feed6">${N.filter(n => n.s === s).map(feedItem).join("")}</ul>` : "").join("")}</div>` : '<p class="muted">You are all caught up.</p>');
  $$("#drawer .feed6 a").forEach(l => l.addEventListener("click", closeDrawer));
}

/* ---------- risk register ---------- */
const RLv = v => v < 35 ? 5 : v < 50 ? 4 : v < 65 ? 3 : v < 80 ? 2 : 1;
const DEFIMP = {ransom:5, fraud:4, device:3, insider:3, hack:4, outage:4};
const LVL6 = n => n >= 15 ? ["Critical", "r-crit"] : n >= 10 ? ["High", "r-high"] : n >= 5 ? ["Medium", "r-med"] : ["Low", "r-low"];
const hcls = n => n >= 15 ? "h-crit" : n >= 10 ? "h-high" : n >= 5 ? "h-med" : "h-low";
const TREAT = ["Mitigate", "Transfer", "Accept", "Avoid"];
const LNAME = ["", "Rare", "Unlikely", "Possible", "Likely", "Almost certain"], INAME = ["", "Minor", "Moderate", "Significant", "Major", "Severe"];
const rstore = () => { const r = store.risks ||= {}; r.auto ||= {}; r.custom ||= []; r.next ||= 1; return r; };
let gen6 = 0, rlMemo = new Map();
const save6m = save; save = function () { gen6++; rlMemo.clear(); return save6m.apply(this, arguments); };
function riskList(a) {
  const k = a.id + ":" + gen6 + ":" + JSON.stringify(store.exposure || {}).length + ":" + (store.risks?.custom?.length || 0);
  if (!rlMemo.has(k)) { if (rlMemo.size > 20) rlMemo.clear(); rlMemo.set(k, riskList0(a)); }
  return rlMemo.get(k).map(r => ({...r}));
}
function riskList0(a) {
  const ex = exposure(a), R = rstore(), out = [];
  SCEN.forEach((s, n) => {
    const row = ex.rows.find(r => r.s.id === s.id), L = RLv(row.v), I = row.imp > 0 ? [2, 3, 5][row.lvl] : DEFIMP[s.id];
    const e = {...a.effective}; Object.keys(s.w).forEach(q => { const x = actionOf(a, q); if (x && x.status !== "Resolved" && e[q] < 3) e[q] = 3; });
    const m = R.auto[s.id] || {}, qs = Object.keys(s.w), weak = qs.filter(q => a.effective[q] < 3).sort((x, y) => s.w[y] - s.w[x] || a.effective[x] - a.effective[y]);
    out.push({key:"a:" + s.id, code:"R" + (n + 1), auto:true, id:s.id, title:s.name, story:s.story, L, I, Lr:RLv(scen(a, s, e)), v:row.v,
      impNote: row.imp > 0 ? `${kes(row.imp)} (${row.f})` : "Default judgement. Enter your figures under Risk Exposure.", owner:m.owner || "", treat:m.treat || "Mitigate", review:m.review || "", note:m.note || "",
      status:m.status || "Open", target:m.target || "", hist:m.hist || [], domains:[...new Set(qs.map(q => QS[q].category))], weak,
      iso:[...new Set(qs.flatMap(q => QS[q].iso))].sort(), nist:[...new Set(qs.flatMap(q => QS[q].nist))].sort(),
      mitig:weak.map(q => actionOf(a, q)).filter(x => x && x.status !== "Resolved").map(x => x.description).slice(0, 3), href:"#simulate/" + s.id});
  });
  R.custom.forEach(c => out.push({key:"c:" + c.id, code:"C" + c.id, auto:false, ...c, Lr:c.Lt || c.L, impNote:"Your own rating", story:c.desc || c.note || "", status:c.status || "Open", target:c.target || "", hist:c.hist || [],
    domains:c.cat && CATS[c.cat] ? [c.cat] : [], weak:[], iso:[], nist:[], mitig:c.mitig ? [c.mitig] : []}));
  return out;
}
const RSTAT = ["Open", "In treatment", "Monitoring", "Closed"];
function heat(list, resid, mini) {
  let h = `<div class="heat ${mini ? "mini" : ""}">`;
  for (let L = 5; L >= 1; L--) { h += `<span class="ax" title="${LNAME[L]}">${L}</span>`;
    for (let I = 1; I <= 5; I++) { const here = list.filter(r => (resid ? r.Lr : r.L) === L && r.I === I);
      h += `<div class="hc ${hcls(L * I)}" title="Likelihood ${LNAME[L]} · Impact ${INAME[I]}">${here.map(r => `<button class="rk ${r.auto ? "" : "cust"}" data-risk="${r.key}" title="${esc(r.title)}">${r.code}</button>`).join("")}</div>`; } }
  return h + `</div><div class="heatlbl"><span>Impact →</span><span>↑ Likelihood</span></div>`;
}
function riskDrawer(a, key) {
  const r = riskList(a).find(x => x.key === key); if (!r) return;
  const sel = (id, list, v) => `<select id="${id}">${options(list, v)}</select>`, nums = names => [1, 2, 3, 4, 5].map(n => [n, `${n} ${names[n]}`]), KB = window.RLkb;
  drawer(`${r.code} · ${r.title}`, `<p>${esc(r.story)}</p><p><span class="lv ${LVL6(r.L * r.I)[1]}">${LVL6(r.L * r.I)[0]} · ${r.L * r.I}</span> now → <span class="lv ${LVL6(r.Lr * r.I)[1]}">${LVL6(r.Lr * r.I)[0]} · ${r.Lr * r.I}</span> ${r.auto ? "when its open actions are done" : "target"} · status <b>${esc(r.status)}</b></p>
   <p class="muted small">Impact: ${esc(r.impNote)}${r.auto ? `<br>Likelihood comes from the ${esc(r.title)} protection rating (${r.v}%): below 35% = 5, below 50% = 4, below 65% = 3, below 80% = 2, otherwise 1.` : ""}</p>
   ${r.domains.length ? `<p class="small"><b>Domains:</b> ${r.domains.map(k => esc(CATS[k].label)).join(", ")}</p>` : ""}
   ${r.weak.length ? `<p class="small"><b>Weaknesses behind it:</b> ${r.weak.map(q => `<button class="link" data-control="${q}">${esc(KEYNAME[q] || QS[q].text.replace(/\?$/, ""))}</button> (${a.effective[q]})`).join("; ")}</p>` : ""}
   ${r.mitig.length ? `<p class="small"><b>Recommended mitigation:</b></p><ul class="small">${r.mitig.map(m => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}
   ${r.iso.length ? `<p class="refs">${r.iso.map(KB.isoRef).join("")}${r.nist.map(KB.nistRef).join("")}</p>` : ""}
   <div class="dform">${r.auto ? "" : `<label>Title<input id="rtitle" maxlength="120" value="${esc(r.title)}"></label><label>Description<textarea id="rdesc" rows="2" maxlength="600">${esc(r.desc || "")}</textarea></label>
    <div class="two"><label>Domain<select id="rcat"><option value="">Other</option>${options(CK.map(k => [k, CATS[k].label]), r.cat || "")}</select></label><label>Mitigation<input id="rmit" maxlength="300" value="${esc(r.mitig[0] || "")}"></label></div>
    <div class="two"><label>Likelihood${sel("rL", nums(LNAME), r.L)}</label><label>Impact${sel("rI", nums(INAME), r.I)}</label></div><label>Target likelihood after treatment${sel("rLt", nums(LNAME), r.Lr)}</label>`}
    <div class="two"><label>Owner (role)<input id="rown" maxlength="80" value="${esc(r.owner)}"></label><label>Treatment${sel("rtr", TREAT.map(t => [t, t]), r.treat)}</label></div>
    <div class="two"><label>Status${sel("rst", RSTAT.map(t => [t, t]), r.status)}</label><label>Target date<input type="date" id="rtg" value="${esc(r.target)}"></label></div>
    <label>Next review<input type="date" id="rrev" value="${esc(r.review)}"></label><label>Notes / reason (needed when accepting a risk)<textarea id="rnote" rows="3" maxlength="600">${esc(r.note || "")}</textarea></label>
    <p><button class="btn" id="rsave">Save</button> ${r.auto ? `<a class="btn ghost" href="${r.href}">Simulate this attack</a>` : '<button class="btn danger" id="rdel">Delete risk</button>'}</p><div id="rmsg"></div></div>
   ${r.hist.length ? `<h3>Change history</h3><table class="small">${[...r.hist].reverse().slice(0, 15).map(h => `<tr><td>${esc(localStamp(h.t))}</td><td>${esc(h.c)}</td></tr>`).join("")}</table>` : ""}`);
  $("#rsave").onclick = () => {
    const tr = $("#rtr").value, note = $("#rnote").value.trim().slice(0, 600), d = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";
    if (tr === "Accept" && !note) { $("#rmsg").innerHTML = '<div class="notice error">Write down why the risk is accepted, and who agreed.</div>'; return; }
    if (!r.auto && !$("#rtitle").value.trim()) { $("#rmsg").innerHTML = '<div class="notice error">The risk needs a title.</div>'; return; }
    const R = rstore(), fields = {owner:$("#rown").value.trim().slice(0, 80), treat:tr, review:d($("#rrev").value), note, status:RSTAT.includes($("#rst").value) ? $("#rst").value : "Open", target:d($("#rtg").value)};
    const tgt = r.auto ? (R.auto[r.id] ||= {}) : R.custom.find(c => "c:" + c.id === key);
    if (!r.auto) Object.assign(fields, {title:$("#rtitle").value.trim().slice(0, 120), desc:$("#rdesc").value.trim().slice(0, 600), cat:CATS[$("#rcat").value] ? $("#rcat").value : "", mitig:$("#rmit").value.trim().slice(0, 300), L:Number($("#rL").value), I:Number($("#rI").value), Lt:Number($("#rLt").value)});
    const ch = Object.entries(fields).filter(([k, v]) => String(tgt[k] ?? (k === "treat" ? "Mitigate" : k === "status" ? "Open" : "")) !== String(v)).map(([k, v]) => `${k}: ${k === "note" || k === "desc" ? "edited" : (tgt[k] ?? "–") + " → " + v}`);
    Object.assign(tgt, fields); if (ch.length) { (tgt.hist ||= []).push({t:new Date().toISOString(), c:ch.join("; ")}); tgt.hist = tgt.hist.slice(-40); }
    save(); logEv("Risk updated", `${r.code} ${fields.status} ${tr}`); closeDrawer(); route();
  };
  $("#rdel")?.addEventListener("click", () => { if (!confirm("Delete this risk? Its history is deleted too.")) return; const R = rstore(); R.custom = R.custom.filter(c => "c:" + c.id !== key); save(); logEv("Risk deleted", r.code); closeDrawer(); route(); });
}
views.risks = function (id) {
  const a = pickA(id); if (!a) return page("Risk Register", "", empty());
  const all = riskList(a), f = views.rgf ||= {lvl:"", st:"", tr:"", q:"", sort:"score"}, KB = window.RLkb;
  const SORTS = {score:(x, y) => y.L * y.I - x.L * x.I, resid:(x, y) => y.Lr * y.I - x.Lr * x.I, code:(x, y) => x.code.localeCompare(y.code, "en", {numeric:true}), target:(x, y) => (x.target || "9999").localeCompare(y.target || "9999")};
  const list = all.filter(r => (!f.lvl || LVL6(r.L * r.I)[0] === f.lvl) && (!f.st || r.status === f.st) && (!f.tr || r.treat === f.tr) && (!f.q || (r.title + " " + r.story + " " + r.owner).toLowerCase().includes(f.q.toLowerCase()))).sort(SORTS[f.sort] || SORTS.score);
  const cnt = k => all.filter(r => LVL6(r.L * r.I)[0] === k).length;
  page("Risk Register", `Likelihood × impact for every risk, linked to your controls, actions and frameworks · ${a.org}`, `
  ${toolbar(a, "risks", `<a class="btn ghost" href="#exposure/${a.id}">Enter KES figures</a><a class="btn ghost" href="#recommendations/${a.id}">Recommendations</a>`)}
  <div class="rsum">${[["Critical", "r-crit"], ["High", "r-high"], ["Medium", "r-med"], ["Low", "r-low"]].map(([k, c]) => `<button class="${c} ${f.lvl === k ? "on" : ""}" data-rl="${k}"><strong>${cnt(k)}</strong><small>${k} risks</small></button>`).join("")}</div>
  <div class="grid two"><section class="card"><div class="head"><h2>${ic("grid")}Risk now</h2><span class="muted">Click a marker</span></div>${heat(all, false)}</section>
   <section class="card"><div class="head"><h2>${ic("trend")}After open actions are done</h2><span class="muted">Residual risk</span></div>${heat(all, true)}</section></div>
  <div class="card row trkf"><label>Status<select id="rgs"><option value="">All</option>${options(RSTAT.map(t => [t, t]), f.st)}</select></label><label>Treatment<select id="rgt"><option value="">All</option>${options(TREAT.map(t => [t, t]), f.tr)}</select></label>
   <label>Sort by<select id="rgo">${options([["score", "Score now"], ["resid", "Residual score"], ["code", "Reference"], ["target", "Target date"]], f.sort)}</select></label><label class="grow">Search<input id="rgq" value="${esc(f.q)}" placeholder="Risk, description or owner"></label></div>
  <section class="card"><div class="head"><h2>${ic("file")}Register</h2><span class="muted">${list.length} of ${all.length} shown · R = from your assessment · C = added by you</span></div>
   <div class="tw"><table class="rgt"><tr><th>Ref</th><th>Risk</th><th>Weakness</th><th>Now</th><th>Residual</th><th>Treatment · status</th><th>Owner</th><th>Target</th><th>Frameworks</th></tr>
   ${list.map(r => { const n = LVL6(r.L * r.I), m = LVL6(r.Lr * r.I); return `<tr data-risk="${r.key}" class="clickrow"><td><b>${r.code}</b></td><td><b>${esc(r.title)}</b><br><small class="muted">${esc((r.story || "").slice(0, 110))}${(r.story || "").length > 110 ? "…" : ""}</small>${r.domains.length ? `<br><small>${r.domains.map(k => esc(SHORT[k])).join(" · ")}</small>` : ""}</td>
    <td><small>${r.weak.slice(0, 2).map(q => esc(KEYNAME[q] || QS[q].text.slice(0, 40))).join("<br>") || '<span class="muted">–</span>'}</small></td><td><span class="lv ${n[1]}">${n[0]} ${r.L * r.I}</span><br><small class="muted">L${r.L} × I${r.I}</small></td><td><span class="lv ${m[1]}">${m[0]} ${r.Lr * r.I}</span></td>
    <td>${esc(r.treat)}<br><small class="${r.status === "Closed" ? "okc" : "muted"}">${esc(r.status)}</small></td><td>${esc(r.owner) || '<span class="muted">–</span>'}</td><td>${r.target ? `<span class="${r.target < todayD() && r.status !== "Closed" ? "badc" : ""}">${r.target}</span>` : '<span class="muted">–</span>'}</td>
    <td><small>${r.iso.length ? `${r.iso.length} ISO · ${r.nist.length} NIST` : '<span class="muted">–</span>'}</small></td></tr>`; }).join("") || '<tr><td colspan="9" class="muted">No risks match these filters.</td></tr>'}</table></div></section>
  <section class="card"><h2>${ic("plus")}Add your own risk</h2><p class="muted small">For risks the assessment does not cover, such as a key person leaving or a supplier failing.</p>
   <div class="rform"><label>Risk<input id="nrt" maxlength="120" placeholder="e.g. Only one person can run payroll"></label><label>Likelihood<select id="nrl">${options([1, 2, 3, 4, 5].map(n => [n, `${n} ${LNAME[n]}`]), 3)}</select></label><label>Impact<select id="nri">${options([1, 2, 3, 4, 5].map(n => [n, `${n} ${INAME[n]}`]), 3)}</select></label>
   <label>Treatment<select id="nrtr">${options(TREAT.map(t => [t, t]))}</select></label><label>Owner<input id="nro" maxlength="80" placeholder="Role"></label><label>Target date<input type="date" id="nrr"></label><button class="btn" id="nradd">Add</button></div><div id="nrmsg"></div></section>
  <p class="muted small">Likelihood comes from each scenario's protection rating (below 35% = 5, below 50% = 4, below 65% = 3, below 80% = 2, otherwise 1). Impact comes from your KES figures (high 5, medium 3, lower 2) or a default judgement. Score = likelihood × impact: 15+ Critical, 10 to 14 High, 5 to 9 Medium, below 5 Low. Residual assumes every open action on that scenario's controls reaches "mostly in place". These are planning aids, not probabilities.</p>`);
  bindPick("risks");
  $$("[data-rl]").forEach(b => b.onclick = () => { f.lvl = f.lvl === b.dataset.rl ? "" : b.dataset.rl; views.risks(a.id); });
  $("#rgs").onchange = e => { f.st = e.target.value; views.risks(a.id); }; $("#rgt").onchange = e => { f.tr = e.target.value; views.risks(a.id); }; $("#rgo").onchange = e => { f.sort = e.target.value; views.risks(a.id); };
  $("#rgq").oninput = e => { f.q = e.target.value; clearTimeout(f.t); f.t = setTimeout(() => { views.risks(a.id); const i = $("#rgq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
  $("#nradd").onclick = () => { const t = $("#nrt").value.trim(); if (!t) { $("#nrmsg").innerHTML = '<div class="notice error">Give the risk a short title.</div>'; return $("#nrt").focus(); } const R = rstore();
    R.custom.push({id:R.next++, title:t.slice(0, 120), L:Number($("#nrl").value), I:Number($("#nri").value), Lt:Number($("#nrl").value), treat:$("#nrtr").value, owner:$("#nro").value.trim().slice(0, 80), target:/^\d{4}-\d{2}-\d{2}$/.test($("#nrr").value) ? $("#nrr").value : "", review:"", note:"", status:"Open", hist:[{t:new Date().toISOString(), c:"created"}]});
    save(); logEv("Risk added", t.slice(0, 60)); views.risks(a.id); };
};
document.addEventListener("click", e => { const b = e.target.closest("[data-risk]"); if (b && dek && !e.target.closest("[data-control]")) { const a = cur(); if (a) riskDrawer(a, b.dataset.risk); } });

/* ---------- attack simulator ---------- */
const simWhat = {};
function simRun(a, C, raised, mode) {
  const ans = {...a.effective}; raised.forEach(q => ans[q] = Math.max(ans[q], 3));
  const st = C.stages.map(([n, qs]) => ({n, qs, v:stageVal({effective:ans}, qs)}));
  st.forEach(s => s.x = stageState(s.v));
  const stop = st.findIndex(s => s.v >= 65 || (mode === "best" && s.v >= 40));
  return {st, stop};
}
views.simulate = function (arg) {
  const a = pickA(); if (!a) return page("Attack Simulator", "", empty());
  const C = CHAINS.find(c => c.id === arg) || CHAINS[0], wk = a.id + ":" + C.id, raised = simWhat[wk] ||= new Set();
  const qs = [...new Set(C.stages.flatMap(s => s[1]))], ex = exposure(a).rows.find(r => r.s.id === C.id);
  const worst = simRun(a, C, raised, "worst"), best = simRun(a, C, raised, "best"), base0 = simRun(a, C, new Set(), "worst");
  const where = r => r.stop < 0 ? "Gets all the way through" : `Contained at “${r.st[r.stop].n}”`;
  page("Attack Simulator", `Play an attack against your own controls and see where it is stopped · ${a.org}`, `
  <div class="tabs6">${CHAINS.map(c => `<a href="#simulate/${c.id}" class="${c === C ? "on" : ""}">${esc(c.name)}</a>`).join("")}</div>
  <section class="card"><div class="head"><h2>${ic("play")}${esc(C.name)}</h2><span><button class="btn ghost" id="simworst">Worst case</button> <button class="btn" id="simplay">▶ Play attack</button></span></div>
   <div class="arena"><div class="token" id="tok" aria-hidden="true">☠</div><div class="sim-track">${worst.st.map((s, i) => `<div class="snode ${s.x.c}" data-sn="${i}">${s.qs.some(q => raised.has(q)) ? '<span class="wi">what-if</span>' : ""}<small>Stage ${i + 1}</small><b>${esc(s.n)}</b><span>${s.v}%</span><br><small>${s.x.t}</small></div>`).join("")}</div>
   <div class="simlog" id="simlog" aria-live="polite"><div>Ready. Press “Play attack”. Weak stages hold in the best case and give way in the worst case.</div></div></div></section>
  <div class="outc" style="margin-bottom:20px"><div><small>Best case</small><strong>${where(best)}</strong></div><div><small>Worst case</small><strong class="${worst.stop < 0 ? "badc" : ""}">${where(worst)}</strong>${raised.size ? `<small>Before what-if: ${where(base0)}</small>` : ""}</div>
   <div><small>Cost if it gets through</small><strong>${ex && ex.imp > 0 ? kes(ex.imp) : "–"}</strong><small>${ex && ex.imp > 0 ? esc(ex.f) : '<a href="#exposure">Enter your KES figures</a>'}</small></div></div>
  <section class="card"><div class="head"><h2>${ic("sliders")}Harden this path (what-if)</h2><span class="muted">Tick controls to imagine them “mostly in place”, then play again</span></div>
   <table><tr><th></th><th>Control</th><th>Now</th><th>Official score gain</th><th>Action</th></tr>${qs.map(q => { const x = actionOf(a, q), v = a.effective[q]; return `<tr><td><input type="checkbox" data-wi="${q}" ${raised.has(q) ? "checked" : ""} ${v >= 3 ? "disabled" : ""} aria-label="Raise to 3"></td><td><button class="link" data-control="${q}">${esc(QS[q].text)}</button></td><td><span class="cell s${v}" style="width:30px;height:24px">${v}</span></td><td>${v < 3 ? "+" + gain(a, q) : "–"}</td><td>${x ? esc(x.status) + (x.due ? ` · due ${esc(x.due)}` : "") : '<span class="muted">none</span>'}</td></tr>`; }).join("")}</table>
   <p class="no-print"><button class="btn ghost" id="wireset">Clear what-if</button> <button class="btn" id="wiplan" ${raised.size ? "" : "disabled"}>Start the ticked actions (set to In Progress)</button> <span id="wimsg" class="small"></span></p></section>
  <p class="muted small">A stage holds at 65% or more, is weak from 40%, and gets through below 40%, the same rules as Attack Paths. This replays your own answers; it does not predict a real attack.</p>`);
  $$("[data-wi]").forEach(c => c.onchange = () => { c.checked ? raised.add(c.dataset.wi) : raised.delete(c.dataset.wi); views.simulate(C.id); });
  $("#wireset").onclick = () => { raised.clear(); views.simulate(C.id); };
  $("#wiplan").onclick = () => { let n = 0; raised.forEach(q => { const x = actionOf(a, q); if (x && x.status === "Open") { x.status = "In Progress"; n++; } }); save(); $("#wimsg").textContent = n ? `${plural(n, "action")} set to In Progress.` : "Those actions were already started."; };
  let mode = "worst"; $("#simworst").onclick = e => { mode = mode === "worst" ? "best" : "worst"; e.target.textContent = mode === "worst" ? "Worst case" : "Best case"; };
  $("#simplay").onclick = () => play(mode === "worst" ? worst : best);
  function play(r) {
    const tok = $("#tok"), nodes = $$(".snode"), log = $("#simlog"), btn = $("#simplay"); btn.disabled = true;
    nodes.forEach(n => n.classList.remove("passed", "slowed", "blocked")); tok.classList.remove("caught"); log.innerHTML = `<div>» ${esc(C.name)}: attack starts (${mode} case)…</div>`;
    const pos = i => { const n = nodes[i], tr = $(".sim-track"); return n.offsetLeft + n.offsetWidth / 2 - 15 + (tr.offsetLeft || 0); };
    tok.style.transform = `translateX(${pos(0) - 60}px)`; let i = 0;
    const step = () => {
      if (!$("#simlog")) return;
      if (i >= r.st.length) { log.insertAdjacentHTML("beforeend", `<div class="r">✕ The attack got all the way through.${ex && ex.imp > 0 ? " Estimated cost " + kes(ex.imp) + "." : ""}</div>`); btn.disabled = false; return; }
      const s = r.st[i], n = nodes[i]; tok.style.transform = `translateX(${pos(i)}px)`;
      setTimeout(() => {
        if (!$("#simlog")) return;
        if (i === r.stop) { n.classList.add("blocked"); tok.classList.add("caught"); log.insertAdjacentHTML("beforeend", `<div class="g">✓ Contained at “${esc(s.n)}” (${s.v}%). ${i === 0 ? "The attack never gets started." : `It got past ${plural(i, "stage")} first.`}</div>`); btn.disabled = false; return; }
        n.classList.add(s.v >= 40 ? "slowed" : "passed");
        log.insertAdjacentHTML("beforeend", s.v >= 40 ? `<div class="y">! “${esc(s.n)}” slows the attacker but gives way (${s.v}%).</div>` : `<div class="r">» Gets past “${esc(s.n)}”: protection only ${s.v}%.</div>`);
        i++; setTimeout(step, 450);
      }, 700);
    };
    setTimeout(step, 150);
  }
};

/* ---------- security roadmap ---------- */
views.roadmap = function (id) {
  const a = pickA(id); if (!a) return page("Security Roadmap", "", empty());
  const today = todayD(), mk = d => d.slice(0, 7), months = [];
  { const d = new Date(today + "T00:00"); d.setDate(1); for (let i = 0; i < 6; i++) { months.push(iso(d).slice(0, 7)); d.setMonth(d.getMonth() + 1); } }
  const mname = m => new Date(m + "-01T00:00").toLocaleDateString("en-GB", {month:"long", year:"numeric"});
  const open = a.actions.filter(x => x.status !== "Resolved"), over = open.filter(x => x.due && x.due < today), lanes = {}, later = [];
  open.filter(x => !(x.due && x.due < today)).forEach(x => { const m = x.due ? mk(x.due) : null; m && months.includes(m) ? (lanes[m] ||= []).push(x) : later.push(x); });
  const extra = {}; months.forEach(m => extra[m] = []);
  ROUTINE.forEach(r => { let d = routineDue(r) < today ? today : routineDue(r), n = 0; const seen = {};
    while (mk(d) <= months[5] && n++ < 60) { if (months.includes(mk(d))) seen[mk(d)] = (seen[mk(d)] || 0) + 1; d = addDays(d, r[2]); }
    Object.entries(seen).forEach(([m, c]) => extra[m].push({k:"rt", t:r[1], s:c > 1 ? `${c} times this month` : "Routine task"})); });
  const rev = addDays(a.date.slice(0, 10), 90); if (months.includes(mk(rev))) extra[mk(rev)].unshift({k:"ms", t:"Re-assess and compare", s:`Review due ${rev}`});
  openIncs().filter(i => i.personal && !i.notified).forEach(i => { const d = iso(incDeadline(i)); if (months.includes(mk(d))) extra[mk(d)].unshift({k:"inc", t:"Regulator notice deadline", s:i.title || PLAYS[i.type].name}); });
  vendors().forEach(v => { const d = vDue(v); if (d >= today && months.includes(mk(d))) extra[mk(d)].push({k:"rt", t:`Review supplier: ${v.name}`, s:"Supplier Risk"}); });
  let acc = over.map(x => x.qid).filter(Boolean); const proj = [a.overall]; const projAt = {};
  months.forEach(m => { acc = acc.concat((lanes[m] || []).map(x => x.qid).filter(Boolean)); projAt[m] = projected(a, acc).overall; proj.push(projAt[m]); });
  const card = x => `<div class="tk ${x.priority}"><b>${esc(x.description)}</b><small>${esc(SHORT[x.category])} · ${x.priority}${x.due ? " · due " + esc(x.due) : ""}${x.owner ? " · " + esc(x.owner) : ""}${numIn(x.cost) ? " · " + kes(numIn(x.cost)) : ""}</small></div>`;
  const xcard = x => `<div class="tk ${x.k}"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></div>`;
  const rtcard = l => l.length ? `<details class="tk rt"><summary><b>${plural(l.length, "routine or review task")}</b><small>Click to show</small></summary><ul class="small" style="margin:6px 0 0;padding-left:16px">${l.map(x => `<li>${esc(x.t)} <span class="muted">${esc(x.s)}</span></li>`).join("")}</ul></details>` : "";
  const cost = list => list.reduce((s, x) => s + numIn(x.cost), 0);
  page("Security Roadmap", `Six months of actions, routines, reviews and deadlines in one plan · ${a.org}`, `
  ${toolbar(a, "roadmap", `<button class="btn ghost" id="icsbtn">Add actions to calendar (.ics)</button><a class="btn ghost" href="#actions">Edit due dates</a>`)}
  <section class="card"><div class="head"><h2>${ic("trend")}Where the plan takes your score</h2><span class="muted">If each month's actions are done on time</span></div><div class="chart" style="height:240px"><canvas id="projc"></canvas></div></section>
  <div class="lanes">
   ${over.length ? `<div class="lane over"><h3>Overdue <span>${over.length}</span></h3><div class="proj">Do these first</div>${over.map(card).join("")}</div>` : ""}
   ${months.map(m => `<div class="lane"><h3>${mname(m)} <span>${(lanes[m] || []).length}</span></h3><div class="proj">Projected ${projAt[m]}%${cost(lanes[m] || []) ? ` · ${kes(cost(lanes[m]))}` : ""}</div>${extra[m].filter(x => x.k !== "rt").map(xcard).join("")}${(lanes[m] || []).map(card).join("")}${rtcard(extra[m].filter(x => x.k === "rt"))}</div>`).join("")}
   ${later.length ? `<div class="lane"><h3>Later <span>${later.length}</span></h3><div class="proj">No date in the next six months</div>${later.map(card).join("")}</div>` : ""}</div>
  <p class="muted small">Projection: each finished action brings its control to "mostly in place" (3 of 4), as in the What-if Planner. An estimate, not a promise.</p>`);
  bindPick("roadmap");
  const lines = {id:"bl6", beforeDatasetsDraw(c) { const {ctx, chartArea:{left, right}, scales:{y}} = c; ctx.save(); ctx.strokeStyle = cssVar("--line"); ctx.fillStyle = cssVar("--muted"); ctx.font = "11px system-ui"; ctx.textAlign = "right"; ctx.setLineDash([4, 4]);
    RULES.bands.filter(b => b[0]).forEach(([m, n]) => { const py = y.getPixelForValue(m); ctx.beginPath(); ctx.moveTo(left, py); ctx.lineTo(right, py); ctx.stroke(); ctx.fillText(n, right, py - 3); }); ctx.restore(); }};
  chart("projc", {type:"line", plugins:[lines], data:{labels:["Now", ...months.map(m => mname(m).split(" ")[0].slice(0, 3))], datasets:[{data:proj, borderColor:cssVar("--accent"), backgroundColor:cssVar("--accent") + "33", fill:true, tension:.35, pointRadius:4}]},
    options:{...base, scales:{y:{min:0, max:100, grid:{display:false}}, x:{grid:{display:false}}}}});
};

/* ---------- supplier (third-party) risk ---------- */
const VQ = [["contract", "Written contract covering how they handle your data", "Processors: General Regulations reg. 24"], ["breach", "They must tell you quickly about incidents affecting your data", ""],
 ["mfa", "They use multi-factor sign-in on accounts that reach your systems or data", ""], ["loc", "Data stays in Kenya, or transfer safeguards are in place", "Data Protection Act s.48 to 50"],
 ["access", "Their access is limited, reviewed and removed when no longer needed", ""], ["exit", "You could get your data back if they failed or you left", ""]];
const DATAW = {none:0, business:1, personal:2, sensitive:3}, ACCW = {none:0, limited:1, admin:2};
const DATAN = {none:"No data", business:"Business data", personal:"Personal data", sensitive:"Sensitive personal data"}, ACCN = {none:"No system access", limited:"Limited access", admin:"Admin or remote access"};
const vendors = () => { const v = store.vendors; return Array.isArray(v) ? v : (store.vendors = []); };
const vAssure = v => { const used = VQ.filter(q => v.qs?.[q[0]] && v.qs[q[0]] !== "na"); return used.length ? Math.round(used.reduce((s, q) => s + (v.qs[q[0]] === "yes" ? 1 : v.qs[q[0]] === "part" ? .5 : 0), 0) * 100 / used.length) : null; };
function vTier(v) { const c = DATAW[v.data] + ACCW[v.access], s = vAssure(v) ?? 0;
  return {crit: c >= 4 ? "Critical" : c >= 2 ? "Important" : "Low reliance", risk: c >= 4 ? (s < 70 ? "High" : s < 90 ? "Medium" : "Low") : c >= 2 ? (s < 50 ? "High" : s < 80 ? "Medium" : "Low") : (s < 40 ? "Medium" : "Low")}; }
const VCAD = {High:90, Medium:180, Low:365};
const vDue = v => v.reviewed ? addDays(v.reviewed, VCAD[vTier(v).risk]) : todayD();
const vLate = v => !v.reviewed || vDue(v) < todayD();
const vNoContract = () => vendors().filter(v => DATAW[v.data] >= 2 && v.qs?.contract !== "yes");
views.vendors = function () {
  const L = vendors(), today = todayD(), hi = L.filter(v => vTier(v).risk === "High").length, due = L.filter(vLate).length, pd = L.filter(v => DATAW[v.data] >= 2);
  const col = {High:"#ef4444", Medium:"#f59e0b", Low:"#10b981"};
  page("Supplier Risk", "Third parties who hold your data or can reach your systems: cloud, payroll, IT support, payment providers.", `
  <div class="rsum"><div style="--st:var(--accent)"><strong>${L.length}</strong><small>suppliers listed</small></div><div class="r-crit"><strong>${hi}</strong><small>high risk</small></div><div class="r-med"><strong>${due}</strong><small>reviews due</small></div>
   <div class="r-low"><strong>${pd.length ? Math.round(pd.filter(v => v.qs?.contract === "yes").length * 100 / pd.length) + "%" : "–"}</strong><small>of personal-data suppliers under contract</small></div></div>
  <section class="card"><h2>${ic("plus")}Add a supplier</h2><div class="vform"><label>Name<input id="vn" maxlength="80" placeholder="e.g. Payroll bureau"></label><label>What they do<input id="vs" maxlength="120" placeholder="e.g. Runs monthly payroll"></label>
   <label>Data they hold<select id="vd">${options(Object.entries(DATAN))}</select></label><label>Access to your systems<select id="va">${options(Object.entries(ACCN))}</select></label><button class="btn" id="vadd">Add</button></div></section>
  ${L.length ? `<div class="vgrid">${L.map(v => { const t = vTier(v), s = vAssure(v), d = vDue(v); return `<article class="vcard" style="--st:${col[t.risk]}"><div class="head"><h3>${esc(v.name)}</h3><span class="lv ${t.risk === "High" ? "r-crit" : t.risk === "Medium" ? "r-med" : "r-low"}">${t.risk} risk</span></div>
     <div class="meta">${esc(v.service || "")}${v.service ? " · " : ""}${DATAN[v.data]} · ${ACCN[v.access]} · ${t.crit}</div>
     <div class="meter"><i style="width:${s ?? 0}%"></i></div><p class="small muted">Assurance ${s === null ? "not answered" : s + "%"} · ${v.reviewed ? `last reviewed ${esc(v.reviewed)} · next` : "never reviewed · due"} <b class="${vLate(v) ? "badc" : ""}">${d}</b></p>
     ${VQ.map(([k, q, ref]) => `<div class="vq"><span title="${esc(ref)}">${esc(q)}</span><select data-vq="${k}" data-v="${v.id}" aria-label="${esc(q)}">${options([["", "–"], ["yes", "Yes"], ["part", "Partly"], ["no", "No"], ["na", "N/A"]], v.qs?.[k] || "")}</select></div>`).join("")}
     <p class="no-print" style="margin-bottom:0"><button class="btn ghost" data-vrev="${v.id}">Reviewed today</button> <button class="btn danger" data-vdel="${v.id}">Remove</button></p></article>`; }).join("")}</div>`
   : `<section class="card empty"><h2>No suppliers yet</h2><p class="muted">Start with whoever runs your email, accounting, payroll, website, IT support and payments.</p></section>`}
  <p class="muted small">Risk combines how much you rely on them (data held plus system access) with how many safeguards you could confirm. Reviews fall due every 90, 180 or 365 days for high, medium and low risk. Suppliers with personal data feed the Kenya Data Protection checklist.</p>`);
  $("#vadd").onclick = () => { const n = $("#vn").value.trim(); if (!n) return $("#vn").focus(); const id = L.reduce((m, v) => Math.max(m, v.id), 0) + 1;
    L.push({id, name:n.slice(0, 80), service:$("#vs").value.trim().slice(0, 120), data:$("#vd").value, access:$("#va").value, qs:{}, reviewed:""}); save(); logEv("Supplier added", n.slice(0, 60)); views.vendors(); };
  $$("[data-vq]").forEach(s => s.onchange = () => { const v = L.find(x => x.id === Number(s.dataset.v)); (v.qs ||= {})[s.dataset.vq] = s.value; if (!s.value) delete v.qs[s.dataset.vq]; save(); views.vendors(); });
  $$("[data-vrev]").forEach(b => b.onclick = () => { const v = L.find(x => x.id === Number(b.dataset.vrev)); v.reviewed = today; save(); logEv("Supplier reviewed", v.name); views.vendors(); });
  $$("[data-vdel]").forEach(b => b.onclick = () => { if (!confirm("Remove this supplier?")) return; store.vendors = L.filter(x => x.id !== Number(b.dataset.vdel)); save(); views.vendors(); });
};
const dpa6 = views.dpa;
views.dpa = function () { dpa6(); const n = vNoContract().length;
  $("#content").insertAdjacentHTML("afterbegin", n ? `<div class="notice error"><b>${plural(n, "supplier")} hold personal data without a confirmed written contract.</b> This relates to “Processors” below. <a href="#vendors">Open Supplier Risk →</a></div>` : vendors().length ? `<div class="notice">Supplier Risk: every supplier holding personal data has a confirmed contract.</div>` : ""); };

/* ---------- Command Centre dashboard ---------- */
views.dashboard = function () {
  if (!store.items.length) return page("Command Centre", "Your security posture at a glance", `<section class="welcome"><h2>Welcome to RiskLens</h2><p>Measure your protection across 8 domains, see where an attack would get through, and get a plan that raises your ranking fastest. Everything stays encrypted on this computer.</p>
   <div class="steps6"><div><b>STEP 1</b>Answer 32 questions</div><div><b>STEP 2</b>See your score, risks and attack paths</div><div><b>STEP 3</b>Follow the roadmap</div><div><b>STEP 4</b>Re-assess and track progress</div></div>
   <p style="margin-top:22px"><a class="btn" href="#assess">Start an assessment</a> <button class="btn ghost" data-do="sample" style="color:#5eead4">Load sample data</button></p></section>`);
  const a = cur(), p = prevOf(a), r = route2next(a), today = todayD(), pl = pillars(a), idx = postureIndex(pl), g = grade(idx), meas = pl.filter(x => x.v !== null).length;
  const open = a.actions.filter(x => x.status !== "Resolved"), over = open.filter(x => x.due && x.due < today), N = notices(), RL = riskList(a), ex = exposure(a);
  const due = addDays(a.date.slice(0, 10), 90), days = -ageDays(due), bands = [...RULES.bands].reverse(), keyOk = KEYGAPS.filter(q => a.effective[q] >= 3).length;
  const topX = [...ex.rows].sort((x, y) => y.imp - x.imp)[0], al = alertsFor(a, p), inc = inconsistencies(a), doms = CK.map(k => ({k, ...a.cats[k], before:p?.cats[k].percent})).sort((x, y) => x.percent - y.percent);
  const ups = p ? IDS.filter(q => a.effective[q] > p.effective[q]) : [], downs = p ? IDS.filter(q => a.effective[q] < p.effective[q]) : [];
  const line = (q, up) => `<li><span class="${up ? "up4" : "down4"}">${up ? "▲" : "▼"}</span> <button class="link" data-control="${q}">${esc(QS[q].text)}</button> <small>${p.effective[q]} → ${a.effective[q]}</small></li>`;
  const chains = chainRows(a);
  page("Command Centre", `${a.org} · ${a.title} · ${a.date}`, `
  <div class="toolbar no-print"><label>Viewing<select id="pick">${options([...store.items].reverse().map(i => [i.id, `#${i.id} ${i.title} (${i.date.slice(0, 10)})`]), a.id)}</select></label>
    <span class="grow"></span><button class="btn ghost" id="present">Presentation mode</button><a class="btn ghost" href="#brief/${a.id}">Executive brief</a><a class="btn ghost" href="#report/${a.id}">Full report</a><button class="btn" id="again">Re-assess</button></div>
  ${al.length ? `<section class="alerts" role="alert">${al.map(([c, t]) => `<div class="al ${c}"><b>${c === "danger" ? "Needs attention" : "Heads up"}</b> ${esc(t)}</div>`).join("")}</section>` : ""}
  <section class="hero6">
   <div>${gauge(idx, g, meas)}</div>
   <div class="h6main"><span class="eyebrow">Official protection score</span><div class="big6"><strong>${a.overall}<i>%</i></strong><em class="badge b-${a.ranking}">${a.ranking}</em>${p ? delta(a.overall, p.overall, " pts") : ""}</div>
    <p>${RULES.meaning[a.ranking][0]}. ${r.next ? `<b>${Math.round((r.next[0] - a.overall) * 10) / 10} points</b> to ${r.next[1]}.` : "<b>Highest ranking reached.</b>"}</p>
    <div class="track">${bands.map(([m, n], i) => `<div class="seg ${n === a.ranking ? "now" : ""}" style="width:${(bands[i + 1]?.[0] ?? 100) - m}%"><span>${n}</span><small>${m}+</small></div>`).join("")}<i class="marker" style="left:${a.overall}%"></i></div>
    <div class="h6chips"><span>Next review <b>${days >= 0 ? `in ${days} days` : `overdue ${-days} days`}</b></span><span><b>${keyOk}/5</b> essential controls</span><span>${plural(store.items.length, "assessment").replace(/^(\d+)/, "<b>$1</b>")}</span>${r.next && r.reachable ? `<span>Plan reaches <b>${r.end}%</b> in ${plural(r.steps.length, "step")}</span>` : ""}</div></div>
   <div class="h6side">
    <a class="kp ${open.some(x => x.priority === "Critical") ? "alert" : ""}" href="#actions"><span>Open actions</span><strong>${open.length}</strong><small>${open.filter(x => x.priority === "Critical").length} critical · ${open.filter(x => x.priority === "High").length} high</small></a>
    <a class="kp ${over.length ? "alert" : "good"}" href="#roadmap"><span>Overdue</span><strong>${over.length}</strong><small>${over.length ? "past due date" : "nothing late"}</small></a>
    <a class="kp ${RL.some(x => x.L * x.I >= 15) ? "alert" : ""}" href="#risks"><span>Critical risks</span><strong>${RL.filter(x => x.L * x.I >= 15).length}</strong><small>of ${RL.length} in register</small></a>
    <a class="kp" href="#exposure/${a.id}"><span>Largest exposure</span><strong style="font-size:${topX?.imp > 0 ? 19 : 26}px">${topX?.imp > 0 ? kes(topX.imp) : "–"}</strong><small>${topX?.imp > 0 ? esc(topX.s.name) : "enter KES figures"}</small></a></div>
  </section>
  <section class="pillars" aria-label="Posture pillars">${pl.map(x => ring(x.v, x.k, esc(x.sub), x.h)).join("")}</section>
  <div class="grid three6">
   <section class="card"><div class="head"><h2>${ic("bolt")}Do this next</h2><button class="link" id="allntf">All ${N.length} →</button></div>${N.length ? `<ul class="feed6">${N.slice(0, 6).map(feedItem).join("")}</ul>` : '<p class="muted">Nothing urgent. Keep evidence current.</p>'}</section>
   <section class="card"><div class="head"><h2>${ic("grid")}Risk heat map</h2><a href="#risks">Register →</a></div>${heat(RL, false, true)}</section>
   <section class="card"><div class="head"><h2>${ic("play")}Attack paths</h2><a href="#simulate">Simulate →</a></div><div class="mchain">${chains.map(({c, st}) => { const stop = st.findIndex(s => s.v >= 65);
     return `<a href="#simulate/${c.id}"><b style="font-size:13px">${esc(c.name)}</b><small class="${stop < 0 ? "badc" : ""}">${stop < 0 ? "gets through" : stop === 0 ? "blocked at the start" : `contained at stage ${stop + 1}: ${esc(st[stop].n.toLowerCase())}`}</small><span class="dots">${st.map((s, i) => `<i class="${stageState(s.v).c} ${stop >= 0 && i > stop ? "dim" : ""}" title="${esc(s.n)} ${s.v}%"></i>`).join("")}</span></a>`; }).join("")}</div></section>
  </div>
  <section class="card"><div class="head"><h2>${ic("layers")}Domain performance</h2><span class="muted">Weakest first · click for detail</span></div><div class="domwrap"><div class="chart" style="height:300px"><canvas id="radar6" role="img" aria-label="Domain scores radar"></canvas></div>
   <div>${doms.map(d => `<button class="dom" data-domain="${d.k}" title="${esc(d.label)}: ${d.percent}%, weight ${d.weight}"><span>${SHORT[d.k]}</span><span class="rail"><i style="width:${d.percent}%"></i>${d.before !== undefined ? `<u style="left:${d.before}%"></u>` : ""}</span><b>${d.percent}%</b>${delta(d.percent, d.before)}</button>`).join("")}</div></div></section>
  <section class="card"><div class="head"><h2>${ic("shield")}Essential controls</h2><span class="muted">${keyOk} of 5 mostly or fully in place</span></div>
   <div class="essentials">${KEYGAPS.map(q => { const v = a.effective[q]; return `<button data-control="${q}" class="ess s${v}"><b>${v >= 3 ? "✓" : v === 2 ? "!" : "✕"}</b><span>${KEYNAME[q]}<small>${STATE[v]}</small></span></button>`; }).join("")}</div></section>
  <div class="grid two">
   <section class="card route"><div class="head"><h2>${ic("route")}${r.next ? `Fastest route to ${r.next[1]}` : "Stay at the top"}</h2>${r.steps.length ? `<span class="muted">${plural(r.steps.length, "step")} · about ${r.end}%</span>` : ""}</div>
    ${!r.next ? "<p>Review every 90 days and keep evidence current.</p>" : !r.reachable ? `<p>${a.breach?.count && r.next[0] > RULES.cap ? "The recorded breach cap prevents a higher ranking." : "Open actions alone cannot reach it. Re-assess after completing them."}</p>` : ""}
    <ol>${r.steps.slice(0, 5).map(x => `<li><button data-control="${x.qid}"><b>${esc(x.description)}</b><small>${SHORT[x.category]} · ${EFFORT[x.e]} · +${x.g} points</small></button></li>`).join("")}</ol>
    ${r.steps.length > 5 ? `<p class="muted">and ${r.steps.length - 5} more on the <a href="#roadmap/${a.id}">roadmap</a>.</p>` : ""}</section>
   <section class="card"><div class="head"><h2>${ic("trend")}Score over time</h2><span class="muted">${esc(a.org)}</span></div><div class="chart"><canvas id="trend6" role="img" aria-label="Overall score over time"></canvas></div></section></div>
  <div class="grid two">
   <section class="card"><div class="head"><h2>${ic("grid")}Control map</h2><span class="muted">All 32 controls, 0 to 4</span></div>
    <div class="map">${CK.map(k => `<span>${SHORT[k]}</span>${CATS[k].questions.map(q => `<button class="cell s${a.effective[q.id]}" data-control="${q.id}" title="${esc(q.text)} (${STATE[a.effective[q.id]]})" aria-label="${esc(q.text)}: ${a.effective[q.id]} of 4">${a.effective[q.id]}</button>`).join("")}`).join("")}</div></section>
   <section class="card"><div class="head"><h2>${ic("hist")}What changed</h2><span class="muted">${p ? `since #${p.id}` : ""}</span></div>
    ${p ? `<p>${delta(a.overall, p.overall, " pts")} overall${a.ranking !== p.ranking ? ` · ${p.ranking} → <b>${a.ranking}</b>` : ""}</p>${ups.length || downs.length ? `<ul class="chg">${downs.slice(0, 4).map(q => line(q, false)).join("")}${ups.slice(0, 5).map(q => line(q, true)).join("")}</ul>` : '<p class="muted">No control changed.</p>'}` : '<p class="muted">Run a second assessment to see what improved and what slipped.</p>'}
    ${inc.length ? `<h3 class="small muted" style="text-transform:uppercase;letter-spacing:.08em;margin-top:16px">Answers worth a second look</h3><ul>${inc.slice(0, 3).map(x => `<li class="small">${esc(x.t)}</li>`).join("")}</ul>` : ""}</section></div>
  <p class="muted small">The Posture Index blends the six pillars (controls 30, resilience 20, evidence 15, routine 15, compliance 10, this computer 10; pillars not yet measured are left out). It sits beside the official score and never changes it.</p>`);
  const ac = cssVar("--accent");
  chart("radar6", {type:"radar", data:{labels:CK.map(k => SHORT[k]), datasets:[...(p ? [{label:"Previous", data:CK.map(k => p.cats[k].percent), borderColor:cssVar("--muted"), backgroundColor:"transparent", borderDash:[4, 4], pointRadius:0}] : []), {label:"Now", data:CK.map(k => a.cats[k].percent), borderColor:ac, backgroundColor:ac + "33", pointBackgroundColor:ac}]},
    options:{...base, plugins:{legend:{display:!!p, position:"bottom"}}, scales:{r:{min:0, max:100, ticks:{stepSize:25, backdropColor:"transparent", display:false}, grid:{color:cssVar("--line")}, angleLines:{color:cssVar("--line")}, pointLabels:{font:{size:11}}}}}});
  const hist = store.items.filter(i => i.org === a.org);
  const lines = {id:"bl6d", beforeDatasetsDraw(c) { const {ctx, chartArea:{left, right}, scales:{y}} = c; ctx.save(); ctx.strokeStyle = cssVar("--line"); ctx.fillStyle = cssVar("--muted"); ctx.font = "11px system-ui"; ctx.textAlign = "right"; ctx.setLineDash([4, 4]);
    RULES.bands.filter(b => b[0]).forEach(([m, n]) => { const py = y.getPixelForValue(m); ctx.beginPath(); ctx.moveTo(left, py); ctx.lineTo(right, py); ctx.stroke(); ctx.fillText(n, right, py - 3); }); ctx.restore(); }};
  chart("trend6", {type:"line", plugins:[lines], data:{labels:hist.map(i => `#${i.id} · ${i.date.slice(5, 10)}`), datasets:[{data:hist.map(i => i.overall), borderColor:ac, backgroundColor:ac + "2a", fill:true, tension:.3, borderWidth:2.5, pointRadius:hist.map(i => i === a ? 7 : 4)}]},
    options:{...base, scales:{y:{min:0, max:100, grid:{display:false}}, x:{offset:true, grid:{display:false}}}, plugins:{legend:{display:false}, tooltip:{callbacks:{title:t => hist[t[0].dataIndex].title}}}}});
  $("#pick").onchange = e => { dashId = Number(e.target.value); views.dashboard(); };
  $("#present").onclick = () => present(true);
  $("#allntf").onclick = openNotices;
  $("#again").onclick = () => {
    if (draftGet() && !confirm("Replace your unfinished assessment with answers from this one?")) return;
    const d = {organisation:a.org, title:"", notes:"", role:a.role || "", scope:a.scope || ""};
    IDS.forEach(q => d[q] = String(a.raw[q])); CK.forEach(k => d["w_" + k] = String(a.weights[k])); draftSet(d); location.hash = "assess";
  };
};

/* ---------- Security and Access page ---------- */
function hardening() {
  const pf = prefs(), L = alog(), wk = L.filter(x => !x.ok && Date.now() - new Date(x.t) < 7 * 864e5).length, bk = daysSince(store.lastBackup), rc = daysSince(pf.recAt), vf = daysSince(pf.verAt);
  const it = [
   [V.mode === "either" ? "warn" : "ok", "Unlock method", V.mode === "pass" ? "Passphrase only" : V.mode === "both" ? "Passphrase and face" : "Face or passphrase: a photo may fool the camera"],
   [(V.autolock || 5) <= 5 ? "ok" : (V.autolock || 5) <= 15 ? "warn" : "bad", "Auto-lock", `After ${V.autolock || 5} minutes of inactivity`],
   [pf.shield ? "ok" : "warn", "Privacy shield", pf.shield ? "Content hides when you switch away" : "Off: content stays visible when you switch away"],
   [bk !== null && bk <= 30 ? "ok" : bk !== null && bk <= 90 ? "warn" : "bad", "Backup file", bk === null ? "Never downloaded from this vault" : `Last downloaded ${bk} days ago`],
   [rc !== null && rc <= 365 ? "ok" : "warn", "Recovery code", rc === null ? "Not renewed yet in this version; make a new one and store it offline" : `Renewed ${rc} days ago`],
   [wk === 0 ? "ok" : wk <= 2 ? "warn" : "bad", "Failed unlocks (7 days)", wk ? `${wk} failed attempt${wk > 1 ? "s" : ""}` : "None"],
   [vf !== null && vf <= 30 ? "ok" : "warn", "Activity log verified", vf === null ? "Never verified" : `${vf} days ago`]];
  return {it, v:Math.round(it.reduce((s, x) => s + (x[0] === "ok" ? 1 : x[0] === "warn" ? .5 : 0), 0) * 100 / it.length)};
}
const sec6 = views.security;
views.security = function () {
  sec6(); $("#heading").textContent = "Security and Access";
  const h = hardening(), L = alog(), days = [...Array(14).keys()].map(i => iso(new Date(Date.now() - (13 - i) * 864e5)));
  const cnt = ok => days.map(d => L.filter(x => x.ok === ok && iso(new Date(x.t)) === d).length);
  $("#content").insertAdjacentHTML("afterbegin", `
  <section class="card"><div class="head"><h2>${ic("shield")}Access hardening</h2><span class="muted">How well this vault is protected</span></div>
   <div class="hard"><div>${ring(h.v, "Hardening", h.v >= 80 ? "Strong" : h.v >= 55 ? "Fair" : "Needs work", "#security")}</div>
   <ul class="hlist">${h.it.map(([s, t, d]) => `<li class="${s}"><i>${s === "ok" ? "✓" : s === "warn" ? "!" : "✕"}</i><span><b>${t}</b><small>${esc(d)}</small></span></li>`).join("")}</ul></div>
   <p style="margin-top:14px"><label class="switch"><input type="checkbox" id="shieldsw" ${prefs().shield ? "checked" : ""}> Privacy shield: blur RiskLens whenever this window loses focus</label></p>
   <p class="muted small">Panic lock: press <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>L</kbd> anywhere to lock instantly.</p></section>
  <div class="grid two"><section class="card"><div class="head"><h2>${ic("hist")}Access activity</h2><span class="muted">Last 14 days</span></div><div class="chart" style="height:220px"><canvas id="accc"></canvas></div></section>
   <section class="card"><div class="head"><h2>${ic("user")}Recent unlock attempts</h2><button class="link" id="accexp">Export CSV</button></div>
    <table><tr><th>When</th><th>Result</th><th>Method</th></tr>${[...L].reverse().slice(0, 9).map(x => `<tr><td>${esc(localStamp(x.t))}</td><td>${x.ok ? '<span class="okc">Opened</span>' : '<span class="badc">Failed</span>'}</td><td>${esc(x.m)}</td></tr>`).join("") || '<tr><td colspan="3" class="muted">No attempts recorded yet.</td></tr>'}</table>
    <p class="muted small">Only the time, result and method are kept, unencrypted, so failed attempts can be noted while the vault is locked.</p></section></div>`);
  chart("accc", {type:"bar", data:{labels:days.map(d => d.slice(5)), datasets:[{label:"Opened", data:cnt(true), backgroundColor:cssVar("--accent")}, {label:"Failed", data:cnt(false), backgroundColor:"#ef4444"}]},
    options:{...base, plugins:{legend:{display:true, position:"bottom"}}, scales:{x:{stacked:true, grid:{display:false}}, y:{stacked:true, beginAtZero:true, ticks:{precision:0}}}}});
  $("#shieldsw").onchange = e => { prefs().shield = e.target.checked; save(); logEv("Privacy shield " + (e.target.checked ? "on" : "off"), ""); views.security(); };
  $("#accexp").onclick = () => download(`RiskLens_access_${todayD()}.csv`, "Time,Result,Method\n" + alog().map(x => `${x.t},${x.ok ? "opened" : "failed"},${x.m}`).join("\n") + "\n", "text/csv");
};
document.addEventListener("click", e => {
  if (!dek) return;
  if (e.target.id === "bk") { store.lastBackup = todayD(); save(); setTimeout(refreshShell, 50); }
  if (e.target.id === "newrec") setTimeout(() => { if ($("#newcode .code")) { prefs().recAt = todayD(); save(); } }, 3000);
  if (e.target.id === "verify") setTimeout(() => { if ($("#vout")?.classList.contains("okc")) { prefs().verAt = todayD(); save(); } }, 1500);
});

/* ---------- backups, Excel and sample data understand the new modules ---------- */
const restore6 = restore;
restore = function (text) {
  const src = JSON.parse(text), keepAcc = store.prefs, keepBk = store.lastBackup, n = restore6(text), d = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "", s = (v, k) => String(v ?? "").slice(0, k), n15 = v => Math.min(5, Math.max(1, Math.round(Number(v)) || 3));
  const R = src.risks || {}, auto = {};
  SCEN.forEach(sc => { const m = R.auto?.[sc.id]; if (m) auto[sc.id] = {owner:s(m.owner, 80), treat:TREAT.includes(m.treat) ? m.treat : "Mitigate", review:d(m.review), note:s(m.note, 600), status:RSTAT.includes(m.status) ? m.status : "Open", target:d(m.target), hist:(Array.isArray(m.hist) ? m.hist : []).slice(-40).map(h => ({t:s(h?.t, 30), c:s(h?.c, 300)})).filter(h => !isNaN(new Date(h.t)))}; });
  const custom = (Array.isArray(R.custom) ? R.custom : []).slice(0, 200).map((c, i) => ({id:i + 1, title:s(c.title, 120) || "Untitled risk", L:n15(c.L), I:n15(c.I), Lt:n15(c.Lt ?? c.L), treat:TREAT.includes(c.treat) ? c.treat : "Mitigate", owner:s(c.owner, 80), review:d(c.review), note:s(c.note, 600), desc:s(c.desc, 600), cat:CATS[c.cat] ? c.cat : "", mitig:s(c.mitig, 300), status:RSTAT.includes(c.status) ? c.status : "Open", target:d(c.target), hist:(Array.isArray(c.hist) ? c.hist : []).slice(-40).map(h => ({t:s(h?.t, 30), c:s(h?.c, 300)})).filter(h => !isNaN(new Date(h.t)))}));
  store.risks = {auto, custom, next:custom.length + 1};
  const ans = new Set(["yes", "part", "no", "na"]);
  store.vendors = (Array.isArray(src.vendors) ? src.vendors : []).slice(0, 300).map((v, i) => { const qs = {}; VQ.forEach(([k]) => { if (ans.has(v?.qs?.[k])) qs[k] = v.qs[k]; });
    return {id:i + 1, name:s(v?.name, 80) || "Supplier", service:s(v?.service, 120), data:DATAW[v?.data] !== undefined ? v.data : "none", access:ACCW[v?.access] !== undefined ? v.access : "none", qs, reviewed:d(v?.reviewed)}; });
  store.prefs = {shield:keepAcc?.shield === true, recAt:keepAcc?.recAt, verAt:keepAcc?.verAt};
  store.lastBackup = [d(src.lastBackup), d(keepBk)].filter(Boolean).sort().pop() || undefined;
  baseSave(); return n;
};
const xl6 = exportExcel;
exportExcel = function () {
  const w = XLSX.writeFile, a = latest();
  XLSX.writeFile = (book, name) => {
    const sh = (nm, rows) => XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), nm);
    if (a) sh("Risk Register", [["Ref", "Risk", "Description", "Domains", "Weaknesses", "Likelihood", "Impact", "Score now", "Level", "Residual score", "Residual level", "Treatment", "Status", "Owner", "Target date", "Review", "Recommended mitigation", "ISO 27001", "NIST CSF", "Impact basis", "Notes"],
      ...riskList(a).map(r => [r.code, r.title, r.story || "", r.domains.map(k => CATS[k].label).join("; "), r.weak.map(q => QS[q].text).join("; "), r.L, r.I, r.L * r.I, LVL6(r.L * r.I)[0], r.Lr * r.I, LVL6(r.Lr * r.I)[0], r.treat, r.status, r.owner, r.target, r.review, r.mitig.join("; "), r.iso.join(", "), r.nist.join(", "), r.impNote, r.note || ""])]);
    sh("Suppliers", [["Supplier", "Service", "Data", "Access", "Reliance", "Risk", "Assurance %", "Last review", "Next review", ...VQ.map(q => q[1])], ...vendors().map(v => [v.name, v.service, DATAN[v.data], ACCN[v.access], vTier(v).crit, vTier(v).risk, vAssure(v) ?? "", v.reviewed, vDue(v), ...VQ.map(q => v.qs?.[q[0]] || "")])]);
    if (a) { const pl = pillars(a); sh("Posture", [["Pillar", "Score", "Weight in index"], ...pl.map(x => [x.k, x.v ?? "not measured", PW[x.k]]), ["Posture Index", postureIndex(pl), ""], ["Grade", grade(postureIndex(pl)), ""]]); }
    return w(book, name);
  };
  try { xl6(); } finally { XLSX.writeFile = w; }
};
const ls6 = loadSample;
loadSample = function () {
  ls6();
  if (!vendors().length) store.vendors = [
   {id:1, name:"Cloud email provider (example)", service:"Email and file storage", data:"personal", access:"admin", qs:{contract:"yes", breach:"part", mfa:"yes", loc:"part", access:"part", exit:"yes"}, reviewed:""},
   {id:2, name:"Payroll bureau (example)", service:"Monthly payroll", data:"sensitive", access:"limited", qs:{contract:"no", breach:"no", mfa:"part", loc:"yes", exit:"part"}, reviewed:""},
   {id:3, name:"IT support contractor (example)", service:"Laptop and network support", data:"business", access:"admin", qs:{contract:"part", mfa:"no", access:"no"}, reviewed:""}];
  save();
};

/* ---------- shared with later layers ---------- */
window.RLcore = {ic, pillars, postureIndex, grade, gauge, notices, feedItem, openNotices, riskList, heat, LVL6, vendors, vTier, vLate, alog, lastAccess, hardening, refreshShell, simRun, PW, SEVT, plural, cur, prefs, ago};

/* ---------- start ---------- */
buildShell();
if (document.body.classList.contains("locked") && !$("#lock").hidden) decorateLock();
})();

