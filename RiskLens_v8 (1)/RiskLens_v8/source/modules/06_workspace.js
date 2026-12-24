/* ===================== RiskLens v8: professional workspace =====================
   Command palette (search and act across every module), Control 360, dashboard workspaces,
   Security Timeline, setup checklist, operations and compliance snapshots, breadcrumbs, shortcuts. */
(() => {
"use strict";
const {ic, plural, cur, prefs, riskList, vendors, vTier, vLate, LVL6, hardening} = window.RLcore;
const D = window.RLdash, LV = () => window.RLlive, AS = () => window.RLassess;
const lc = s => String(s || "").toLowerCase();
const fmtDay = d => new Date(d + "T00:00").toLocaleDateString("en-GB", {weekday:"short", day:"numeric", month:"short", year:"numeric"});

/* =============== 1. Command palette =============== */
function sources() {
  const a = cur(), out = [], add = (g, t, sub, icon, go, kw = "") => out.push({g, t, sub, icon, go, k:lc(t + " " + sub + " " + kw)});
  $$(".side nav a[href]").forEach(l => add("Pages", l.querySelector("span")?.textContent || l.textContent.trim(), l.closest(".items")?.previousElementSibling?.textContent || "", "dash", () => location.hash = l.getAttribute("href")));
  const live = LV()?.status;
  [["New assessment", "Start the guided assessment", "plus", () => location.hash = "assess"],
   [live?.running ? "Stop live protection" : "Start live protection", "Real-time watching of this computer", "shield", () => { location.hash = "live"; setTimeout(() => LV()?.set(!live?.running), 300); }, "monitor realtime"],
   ["Report an incident", "Open the response checklist", "siren", () => location.hash = "respond", "breach hacked attack"],
   ["Run device check", "Check this computer's protection", "cpu", () => { location.hash = "device"; setTimeout(() => $("#scan")?.click(), 400); }, "scan antivirus defender"],
   ["Ask Copilot", "Plain-English questions about your data", "bolt", () => $("#cpbtn")?.click(), "help chat"],
   ["Customise dashboard", "Drag, resize and hide cards", "dash", () => { location.hash = "dashboard"; setTimeout(() => $("#custom7")?.click(), 300); }, "layout widgets"],
   ["Presentation mode", "Full-screen dashboard for meetings", "play", () => { location.hash = "dashboard"; setTimeout(() => present(true), 300); }],
   ["Export to Excel", "Everything in one workbook", "sheet", () => exportExcel(), "xlsx spreadsheet"],
   ["Download backup", "Save an encrypted copy of your data", "save", () => { location.hash = "backup"; setTimeout(() => $("#bk")?.click(), 300); }],
   ["Security timeline", "Everything that happened, in order", "hist", () => location.hash = "timeline", "history log activity"],
   ["Lock now", "Ctrl Shift L", "lock", () => lockNow()],
   ["Theme: Midnight HUD", "Dark, cyan", "eye", () => $('.skinpick [data-skin="hud"]')?.click()], ["Theme: Savannah", "Warm amber", "eye", () => $('.skinpick [data-skin="savannah"]')?.click()], ["Theme: Daylight", "Light", "eye", () => $('.skinpick [data-skin="daylight"]')?.click()],
   ["Collapse or expand menu", "Icon rail", "layers", () => $("#railbtn")?.click()], ["Keyboard shortcuts", "Press ?", "key", () => shortcuts()]]
   .forEach(([t, s, i, go, kw]) => add("Commands", t, s, i, go, kw));
  if (a) {
    IDS.forEach(q => add("Controls", QS[q].text, `${SHORT[QS[q].category]} · ${a.effective[q]} of 4 · ${STATE[a.effective[q]]}`, "check", () => c360(a, q), q + " " + QS[q].iso.join(" ")));
    riskList(a).forEach(r => add("Risks", r.title, `${r.code} · ${LVL6(r.L * r.I)[0]} ${r.L * r.I} · ${r.treat}`, "grid", () => { location.hash = "risks"; setTimeout(() => $(`[data-risk="${r.key}"]`)?.click(), 350); }));
    D.THREATS.forEach(t => add("Threats", t.n, `${D.thVal(a, t)}% ready`, "target", () => location.hash = "threats/" + a.id, t.s));
    a.actions.filter(x => x.status !== "Resolved").forEach(x => add("Actions", x.description, `${x.priority} · ${x.status}${x.due ? " · due " + x.due : ""}`, "check", () => x.qid ? c360(a, x.qid) : location.hash = "actions"));
  }
  vendors().forEach(v => add("Suppliers", v.name, `${vTier(v).risk} risk · ${v.service || ""}`, "truck", () => location.hash = "vendors"));
  incs().forEach(i => add("Incidents", i.title || PLAYS[i.type].name, i.closed ? "Closed" : "Open", "siren", () => location.hash = "respond/" + i.id));
  [...store.items].reverse().forEach(i => add("Assessments", `#${i.id} ${i.title || i.org}`, `${i.org} · ${i.date.slice(0, 10)} · ${i.overall}% ${i.ranking}`, "hist", () => location.hash = "report/" + i.id));
  (LV()?.events || []).slice(-20).reverse().filter(e => e.kind !== "system").forEach(e => add("Live events", e.title, `${e.sev} · ${e.t.replace("T", " ")}`, "shield", () => location.hash = "live"));
  return out;
}
function score(e, words) { let s = 0; for (const w of words) { const i = e.k.indexOf(w); if (i < 0) return -1; s += (i === 0 ? 6 : e.k[i - 1] === " " ? 4 : 1) + (lc(e.t).includes(w) ? 3 : 0); } return s + (e.g === "Commands" ? 1 : 0); }
const ORDER = ["Commands", "Pages", "Controls", "Risks", "Actions", "Threats", "Incidents", "Suppliers", "Assessments", "Live events"];
let recent = [];
search = function () {
  if (document.body.classList.contains("locked") || !dek) return;
  $("#cmdk")?.remove(); closeDrawer();
  const all = sources(); let sel = 0, hits = [];
  document.body.insertAdjacentHTML("beforeend", `<div id="cmdk" class="no-print" role="dialog" aria-label="Command palette"><div class="ck-shade"></div><div class="ck"><div class="ck-in">${ic("search")}<input id="ckq" placeholder="Search pages, controls, risks, suppliers… or type > for commands" autocomplete="off" spellcheck="false"><kbd>Esc</kbd></div><div id="ckl" class="ck-l" role="listbox"></div>
   <div class="ck-f"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>></kbd> commands only</span><span class="grow"></span><span>${all.length} items</span></div></div></div>`);
  const close = () => $("#cmdk")?.remove();
  const draw = () => {
    let q = lc($("#ckq").value.trim()), cmd = q.startsWith(">"); if (cmd) q = q.slice(1).trim(); const words = q.split(/\s+/).filter(Boolean);
    if (!words.length && !cmd) hits = [...recent.map(t => all.find(e => e.t === t)).filter(Boolean).map(e => ({...e, g:"Recent"})), ...all.filter(e => e.g === "Commands").slice(0, 7), ...all.filter(e => e.g === "Pages").slice(0, 6)];
    else hits = all.filter(e => !cmd || e.g === "Commands").map(e => ({e, s:words.length ? score(e, words) : 1})).filter(x => x.s >= 0).sort((x, y) => ORDER.indexOf(x.e.g) - ORDER.indexOf(y.e.g) || y.s - x.s).map(x => x.e);
    const per = {}; hits = hits.filter(e => (per[e.g] = (per[e.g] || 0) + 1) <= (words.length ? 6 : 8)).slice(0, 40); sel = Math.min(sel, Math.max(0, hits.length - 1));
    let g = ""; $("#ckl").innerHTML = hits.map((h, i) => (h.g !== g ? `<div class="ck-g">${esc(g = h.g)}</div>` : "") + `<button class="ck-i ${i === sel ? "on" : ""}" data-ck="${i}" role="option" aria-selected="${i === sel}">${ic(h.icon)}<span><b>${esc(h.t)}</b><small>${esc(h.sub)}</small></span>${h.g === "Commands" ? "<em>Run</em>" : ""}</button>`).join("") || '<p class="ck-none">Nothing matches. Try fewer words.</p>';
    $$("#ckl [data-ck]").forEach(b => b.onclick = () => run(Number(b.dataset.ck)));
    $("#ckl .on")?.scrollIntoView({block:"nearest"});
  };
  const run = i => { const h = hits[i]; if (!h) return; recent = [h.t, ...recent.filter(t => t !== h.t)].slice(0, 4); close(); setTimeout(h.go, 0); };
  $("#ckq").oninput = () => { sel = 0; draw(); };
  $("#ckq").onkeydown = e => { if (e.key === "ArrowDown") { sel = Math.min(hits.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === "Enter") { e.preventDefault(); run(sel); } else if (e.key === "Escape") close(); };
  $("#cmdk .ck-shade").onclick = close; draw(); $("#ckq").focus();
};

/* =============== 2. Control 360 =============== */
function c360(a, q) {
  const v = a.effective[q], x = actionOf(a, q), ev = a.evidence?.[q], C = a.confidence?.[q], org = store.items.filter(i => i.org === a.org);
  const scen = SCEN.filter(s => s.w[q]), stages = CHAINS.flatMap(c => c.stages.filter(s => s[1].includes(q)).map(s => ({c, n:s[0]}))), th = D.THREATS.filter(t => t.w[q]), risks = riskList(a).filter(r => r.auto && SCEN.find(s => s.id === r.id)?.w[q]);
  const evd = ev?.has ? evDate(a, q) : null, stale = evd && ageDays(evd) > STALE_DAYS, cf = {guess:"Guess", fair:"Fairly sure", proof:"Have proof"}[C];
  drawer(`${SHORT[QS[q].category]} · Control 360`, `<div class="c360" data-q="${q}">
   <div class="c3h"><span class="cell s${v}">${v}</span><div><b>${esc(QS[q].text)}</b><p class="muted">${STATE[v]}${cf ? ` · answered as <i>${cf}</i>` : ""}</p>
    <p class="tags">${QS[q].iso.map(c => `<span>ISO ${esc(c)}</span>`).join("")}${QS[q].nist.map(c => `<span>NIST ${esc(c)}</span>`).join("")}<span>${q.toUpperCase().replace("_", " ")}</span></p></div></div>
   ${org.length > 1 ? `<h3>History at ${esc(a.org)}</h3><div class="c3hist">${org.map(i => `<span class="cell s${i.effective[q]}" title="#${i.id} ${i.date.slice(0, 10)}">${i.effective[q]}</span>`).join('<i></i>')}</div>` : ""}
   <h3>In plain words</h3><p>${esc(window.RLkb.PLAIN[q])}</p>
   <h3>Why it matters</h3><p>${esc(HELP[q][1])} ${v < 3 ? esc(window.RLkb.CONSEQ[q]) : ""} ${v < 3 ? `Bringing it to “mostly in place” adds <b>+${gain(a, q)} points</b> to the official score.` : ""}</p>
   ${v < 3 ? `<p class="small muted">Priority score ${window.RLkb.priorityScore(a, q).s}: ${esc(window.RLkb.priorityScore(a, q).reasons.join("; "))}</p>` : ""}
   <p class="refs">${window.RLkb.refs(q)}</p>
   <h3>Evidence</h3><p>${ev?.has ? `Seen ${esc(evd)}${stale ? ' <span class="badc">out of date</span>' : ' <span class="okc">current</span>'}` : '<span class="muted">Not confirmed</span>'}${ev?.note ? ` · ${esc(ev.note)}` : ""}</p><p class="muted small">Look for: ${esc(HELP[q][2])}.</p>
   <div class="row"><input id="c3note" maxlength="200" placeholder="Where the proof is kept" value="${esc(ev?.note || "")}"><button class="btn ghost" id="c3ev">I have seen it today</button></div>
   ${x ? `<h3>Action</h3><p><b>${esc(x.description)}</b></p><div class="c3act"><label>Status<select data-quick="${q}" data-a="${a.id}">${options(RULES.statuses.map(s => [s, s]), x.status)}</select></label><label>Owner<input id="c3own" maxlength="80" value="${esc(x.owner || "")}" placeholder="Role"></label><label>Due<input type="date" id="c3due" value="${esc(x.due || "")}"></label><label>Cost (KES)<input id="c3cost" inputmode="numeric" value="${esc(x.cost || "")}"></label></div><button class="btn" id="c3save">Save action</button> <span id="c3msg" class="small"></span>` : ""}
   <h3>Where it protects you</h3><div class="c3links">
    ${scen.map(s => `<a href="#scenarios/${a.id}">${ic("target")}<span><b>${esc(s.name)}</b><small>attack scenario · ${scen.length ? "weight " + s.w[q] : ""}</small></span></a>`).join("")}
    ${stages.map(s => `<a href="#simulate/${s.c.id}">${ic("play")}<span><b>${esc(s.c.name)}</b><small>attack path stage: ${esc(s.n)}</small></span></a>`).join("")}
    ${th.map(t => `<a href="#threats/${a.id}">${ic("alert")}<span><b>${esc(t.n)}</b><small>Kenya threat · ${D.thVal(a, t)}% ready</small></span></a>`).join("")}
    ${risks.map(r => `<a href="#risks">${ic("grid")}<span><b>${esc(r.code)} ${esc(r.title)}</b><small>risk · ${LVL6(r.L * r.I)[0]} ${r.L * r.I}</small></span></a>`).join("")}</div></div>`);
  $("#c3ev").onclick = () => { a.evidence ||= {}; a.evidence[q] = {has:true, note:$("#c3note").value.trim().slice(0, 200), date:todayD()}; save(); logEv("Evidence confirmed", q.toUpperCase()); c360(a, q); };
  $("#c3save")?.addEventListener("click", () => { const n = a.actions.indexOf(x), R = window.RLrem; R.setAction(a, n, "owner", $("#c3own").value); if ($("#c3due").value) R.setAction(a, n, "due", $("#c3due").value); R.setAction(a, n, "cost", $("#c3cost").value); save(); $("#c3msg").textContent = "Saved."; });
}
document.addEventListener("click", e => { const c = e.target.closest("[data-control]"); if (!c || !dek || c.closest("#drawer")) return; const a = cur(); if (!a) return; e.stopPropagation(); e.preventDefault(); c360(a, c.dataset.control); }, true);
window.RLpro = {c360};

/* =============== 3. Workspaces on the Command Centre =============== */
const WS = {
 overview:["Overview", "dash", ["hero", "live", "setup", "pillars", "riskdist", "remed", "next", "heat", "paths", "trend", "route"]],
 risk:["Risk and threats", "target", ["riskdist", "heat", "threats", "paths", "points", "drift", "domains", "map", "essentials"]],
 ops:["Operations", "bolt", ["opsw", "remed", "live", "next", "route", "changed", "trend"]],
 comp:["Compliance and assurance", "badge", ["compw", "journey", "essentials", "domains", "map", "pillars"]]};
D.WDEF.setup = ["Setup checklist", 12]; D.WDEF.opsw = ["Operations snapshot", 12]; D.WDEF.compw = ["Compliance snapshot", 12];
function wsLayout(tab) {
  const P = prefs(), L = P.wsl ||= {};
  if (!L[tab]) { if (tab === "overview" && P.dash && !P.wsMigrated) { L.overview = P.dash; P.wsMigrated = 1; ["opsw", "compw"].forEach(k => { if (!L.overview.order.includes(k)) { L.overview.order.push(k); (L.overview.hide ||= []).push(k); } }); if (!L.overview.order.includes("setup")) L.overview.order.splice(2, 0, "setup"); }
    else { const want = WS[tab][2], rest = Object.keys(D.WDEF).filter(k => !want.includes(k)); L[tab] = {order:[...want, ...rest], hide:rest, span:{}}; } }
  return L[tab];
}
const dashP = views.dashboard;
views.dashboard = function () { const tab = WS[prefs().ws] ? prefs().ws : "overview"; prefs().dash = wsLayout(tab); dashP(); };
D.after.push(a => {
  const tab = WS[prefs().ws] ? prefs().ws : "overview";
  ($("#greet") || $("#content").firstElementChild).insertAdjacentHTML("afterend", `<nav class="wstabs" aria-label="Workspaces">${Object.entries(WS).map(([k, [n, i]]) => `<button data-wspace="${k}" class="${k === tab ? "on" : ""}" aria-current="${k === tab}">${ic(i)}<span>${n}</span></button>`).join("")}</nav>`);
  $$(".wstabs [data-wspace]").forEach(b => b.onclick = () => { prefs().ws = b.dataset.wspace; save(); views.dashboard(); });
});

/* ---- new widgets ---- */
function setupSteps(a) {
  const live = LV()?.status, h = hardening();
  return [["Complete an assessment", !!a, "#assess"], ["Add a business profile", !!a?.profile, "#assess"], ["Check this computer", !!store.device, "#device"],
   ["Switch on live protection", !!live?.running, "#live"], ["Place ransomware tripwires", !!live?.canaries?.length, "#live"], ["List your suppliers", vendors().length >= 1, "#vendors"],
   ["Start the data protection checklist", dpaScore().done > 0, "#dpa"], ["Start routine tasks", routineStats().started, "#routine"], ["Download a backup", !!store.lastBackup, "#backup"], ["Harden access (80% or more)", h.v >= 80, "#security"]];
}
D.widgets.setup = a => { const S = setupSteps(a), n = S.filter(s => s[1]).length, next = S.find(s => !s[1]);
  return `<section class="card setup8"><div class="head"><h2>${ic("check")}Setup checklist</h2><span class="muted">${n} of ${S.length} done</span></div>
   <div class="sprog"><i style="width:${n * 100 / S.length}%"></i></div><div class="ssteps">${S.map(([t, d, h]) => `<a href="${h}" class="${d ? "done" : ""}"><i>${d ? "✓" : ""}</i>${esc(t)}</a>`).join("")}</div>
   ${next ? `<p class="small">Next: <a href="${next[2]}"><b>${esc(next[0])}</b> →</a></p>` : '<p class="small okc"><b>Everything is set up.</b> Keep evidence and routines current.</p>'}</section>`; };
D.widgets.opsw = a => { const today = todayD(), open = a.actions.filter(x => x.status !== "Resolved"), over = open.filter(x => x.due && x.due < today), oi = openIncs(), rs = routineStats(), dv = store.device, st = LV()?.state() || {c:"na", t:"–"}, vd = vendors().filter(vLate);
  const T = (h, t, v, s, c) => `<a href="${h}" class="opt ${c || ""}"><span>${t}</span><b>${v}</b><small>${s}</small></a>`;
  return `<section class="card"><div class="head"><h2>${ic("bolt")}Operations snapshot</h2><span class="muted">Live state of day-to-day security work</span></div><div class="opgrid">
   ${T("#live", "Live protection", st.t, st.c === "ok" ? "watching now" : st.c === "na" ? "needs run.bat" : "see alerts", st.c === "crit" ? "bad" : st.c === "warn" ? "warn" : st.c === "ok" ? "good" : "")}
   ${T("#respond", "Open incidents", oi.length, oi.some(i => i.personal && !i.notified) ? "72-hour clock running" : oi.length ? "in progress" : "none open", oi.length ? "bad" : "good")}
   ${T("#actions", "Overdue actions", over.length, `${open.length} open in total`, over.length ? "warn" : "good")}
   ${T("#routine", "Routine tasks", rs.started ? rs.pct + "%" : "–", rs.started ? `${rs.late} overdue` : "not started", rs.started && rs.late ? "warn" : rs.started ? "good" : "")}
   ${T("#device", "This computer", dv ? dv.checks.filter(c => c.state === "bad").length + " to fix" : "–", dv ? "checked " + esc((dv.when || "").slice(0, 10)) : "not checked", dv && dv.checks.some(c => c.state === "bad") ? "bad" : dv ? "good" : "")}
   ${T("#vendors", "Supplier reviews", vd.length, `${vendors().length} suppliers`, vd.length ? "warn" : vendors().length ? "good" : "")}</div></section>`; };
D.widgets.compw = a => { const dp = dpaScore(), as = assured(a), iso = {}; IDS.forEach(q => QS[q].iso.forEach(c => (iso[c] ||= []).push(q)));
  const pct = qs => Math.round(qs.reduce((s, q) => s + a.effective[q], 0) * 100 / (4 * qs.length)), isoN = Object.keys(iso), isoMet = isoN.filter(c => pct(iso[c]) >= 75).length;
  const nist = Object.entries(RULES.nist).map(([c, n]) => { const qs = IDS.filter(q => QS[q].nist.some(x => x.startsWith(c))); return [n, qs.length ? pct(qs) : 0]; });
  const pd = vendors().filter(v => ["personal", "sensitive"].includes(v.data)), cc = pd.length ? Math.round(pd.filter(v => v.qs?.contract === "yes").length * 100 / pd.length) : null, cf = AS()?.conf(a);
  const M = (t, v, s, h) => `<a href="${h}" class="cm"><span>${t}</span><b>${v}</b><small>${s}</small></a>`;
  return `<section class="card"><div class="head"><h2>${ic("badge")}Compliance snapshot</h2><span class="muted">Not an audit or certification</span></div><div class="cmgrid">
   ${M("Kenya DPA readiness", dp.v === null ? "–" : dp.v + "%", dp.v === null ? "not started" : dp.label, "#dpa")}${M("ISO 27001 controls at 75%+", `${isoMet}/${isoN.length}`, "Annex A controls touched", "#frameworks/" + a.id)}
   ${M("Assured score", as.overall + "%", `reported ${a.overall}%`, "#assurance/" + a.id)}${M("Supplier contracts", cc === null ? "–" : cc + "%", "of personal-data suppliers", "#vendors")}${M("Answer certainty", cf ? cf.certainty + "%" : "–", cf ? `range ${cf.lo}–${cf.hi}%` : "next assessment", "#report/" + a.id)}</div>
   <div class="nistbars">${nist.map(([n, v]) => `<div><span>${esc(n)}</span><i><u style="width:${v}%"></u></i><b>${v}%</b></div>`).join("")}</div></section>`; };

/* =============== 4. Security Timeline =============== */
const TYPE = [["assess", "Assessments", /assessment|re-assess/i], ["action", "Actions", /action|plan|routine|evidence|risk|supplier|budget/i], ["incident", "Incidents", /incident|breach|notif/i], ["live", "Live protection", /live|tripwire/i], ["access", "Access", /unlock|lock|passphrase|face|recovery|access|shield|vault|sign/i], ["system", "System", /./]];
const typeOf = ev => TYPE.find(t => t[2].test(ev))[0];
views.timeline = function () {
  const E = [];
  (store.log || []).forEach(l => E.push({t:l.t, ty:typeOf(l.ev), ti:l.ev, d:l.d}));
  store.items.forEach(i => E.push({t:new Date(i.date.replace(" ", "T")).toISOString?.() || i.date, ty:"assess", ti:`Assessment #${i.id} scored ${i.overall}% (${i.ranking})`, d:i.org, h:"#report/" + i.id, big:1}));
  incs().forEach(i => { E.push({t:i.aware, ty:"incident", ti:`Incident started: ${i.title || PLAYS[i.type].name}`, d:"", h:"#respond/" + i.id, big:1}); if (i.closed) E.push({t:i.closed, ty:"incident", ti:`Incident closed: ${i.title || PLAYS[i.type].name}`, h:"#respond/" + i.id}); });
  (LV()?.events || []).filter(e => e.sev === "critical" || e.sev === "high").forEach(e => E.push({t:new Date(e.t).toISOString(), ty:"live", ti:e.title, d:e.path || e.detail, h:"#live", sev:e.sev}));
  const L = E.filter(e => e.t && !isNaN(new Date(e.t))).sort((x, y) => new Date(y.t) - new Date(x.t)), f = views.tlf || "all", q = lc(views.tlq || "");
  const show = L.filter(e => (f === "all" || e.ty === f) && (!q || lc(e.ti + " " + e.d).includes(q))).slice(0, 400);
  const days = {}; show.forEach(e => (days[iso(new Date(e.t))] ||= []).push(e));
  const ICON = {assess:"hist", action:"check", incident:"siren", live:"shield", access:"lock", system:"timer"};
  page("Security Timeline", "Everything that happened, from every module, in one place", `
  <div class="tlbar"><div class="lv-filter">${[["all", "All"], ...TYPE.map(t => [t[0], t[1]])].map(([k, n]) => `<button data-tlf="${k}" class="${f === k ? "on" : ""}">${n} <small>${k === "all" ? L.length : L.filter(e => e.ty === k).length}</small></button>`).join("")}</div><input id="tlq" placeholder="Filter…" value="${esc(views.tlq || "")}"></div>
  ${Object.keys(days).length ? Object.entries(days).map(([d, list]) => `<section class="tlday"><h3>${fmtDay(d)}</h3><ol class="tl">${list.map(e => `<li class="t-${e.ty} ${e.big ? "big" : ""} ${e.sev ? "s-" + e.sev : ""}"><span class="tli">${ic(ICON[e.ty])}</span><div><time>${new Date(e.t).toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit"})}</time>${e.h ? `<a href="${e.h}"><b>${esc(e.ti)}</b></a>` : `<b>${esc(e.ti)}</b>`}${e.d ? `<small>${esc(String(e.d).slice(0, 160))}</small>` : ""}</div></li>`).join("")}</ol></section>`).join("") : '<section class="card empty"><p class="muted">Nothing recorded yet.</p></section>'}
  <p class="muted small">Built from the tamper-evident activity log, assessments, incidents and live alerts. <a href="#security">Verify the activity log →</a></p>`);
  $$("[data-tlf]").forEach(b => b.onclick = () => { views.tlf = b.dataset.tlf; views.timeline(); });
  $("#tlq").oninput = e => { views.tlq = e.target.value; clearTimeout(views.tlt); views.tlt = setTimeout(() => { views.timeline(); const i = $("#tlq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
};

/* =============== 5. Breadcrumbs, shortcuts, nav =============== */
function crumbs() {
  const v = location.hash.slice(1).split("/")[0] || "dashboard", l = $(`.side a[data-nav="${v}"]`), g = l?.closest(".items")?.previousElementSibling?.textContent || "";
  const h = $("main header .htxt"); if (h) h.dataset.crumb = ("RiskLens // " + (g || "Workspace") + " // " + (l?.querySelector("span")?.textContent || "")).toUpperCase();
}
function nav() { const g = $('.side [data-grp="Overview"]')?.nextElementSibling; if (g && !$('.side a[data-nav="timeline"]')) g.insertAdjacentHTML("beforeend", `<a href="#timeline" data-nav="timeline" title="Security Timeline">${ic("hist")}<span>Security Timeline</span><em class="nb new" data-new>NEW</em></a>`); }
const pg = page; page = function (...x) { pg(...x); nav(); crumbs(); };
nav();
function shortcuts() {
  drawer("Keyboard shortcuts", `<table class="kbt">${[["Ctrl K", "Command palette: search and run anything"], ["Ctrl J", "Copilot"], ["Ctrl Shift L", "Lock now"], ["?", "This list"], ["G then D", "Command Centre"], ["G then A", "New assessment"], ["G then L", "Live protection"], ["G then R", "Risk register"], ["G then T", "Security timeline"], ["G then S", "Attack simulator"], ["Esc", "Close panels"], ["0 – 4, G / F / P", "Answer and rate confidence (assessment)"], ["Alt + arrows", "Move a card (customise mode)"]].map(([k, t]) => `<tr><td>${k.split(" ").map(x => /^(then|\/|–|\+)$/.test(x) ? x : `<kbd>${esc(x)}</kbd>`).join(" ")}</td><td>${esc(t)}</td></tr>`).join("")}</table>`);
}
let gWait = 0;
document.addEventListener("keydown", e => {
  if (!dek || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || $(".az")) return;
  if (e.key === "?") { e.preventDefault(); return shortcuts(); }
  const k = e.key.toLowerCase();
  if (gWait && Date.now() - gWait < 1200) { const to = {d:"dashboard", a:"assess", l:"live", r:"risks", t:"timeline", s:"simulate"}[k]; gWait = 0; if (to) { e.preventDefault(); location.hash = to; } return; }
  if (k === "g") gWait = Date.now();
});
})();
