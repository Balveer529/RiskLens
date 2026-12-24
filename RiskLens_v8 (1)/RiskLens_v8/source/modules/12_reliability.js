
/* ===================== RiskLens: reliability, data management and dashboard indicators =====================
   Schema versioning and safe migration, Data Health (re-verifies every stored score against its answers),
   friendly global error handling, a busy indicator and clear messages for server calls,
   backup restore that keeps tracking details, responsive tables, remediation and risk-distribution cards. */
(() => {
"use strict";
const KB = window.RLkb, {ic, prefs, riskList, LVL6} = window.RLcore, D = window.RLdash;
const SCHEMA = 8, diag = [];
const plural = (n, w, pl = w + "s") => `${n} ${n === 1 ? w : pl}`;
const d10 = v => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : "";

/* ---------- migration: never deletes data, only fills missing structure ---------- */
function migrate() {
  if (!store || typeof store !== "object") return;
  const fixes = []; store.items = Array.isArray(store.items) ? store.items : []; store.next = Math.max(Number(store.next) || 1, ...store.items.map(i => i.id + 1), 1);
  store.items.forEach(i => { i.actions = Array.isArray(i.actions) ? i.actions : []; i.evidence ||= {};
    i.actions.forEach(x => { if (!RULES.statuses.includes(x.status)) { x.status = "Open"; fixes.push(`#${i.id}: unknown action status reset`); } if (!d10(x.due)) { x.due = plusDays(daysFor(x)); fixes.push(`#${i.id}: missing due date added`); } if (x.status === "Resolved" && x.progress !== 100) x.progress = 100; }); });
  if ((store.schema || 0) < SCHEMA) { fixes.push(`data format ${store.schema || "before 8"} → ${SCHEMA}`); store.schema = SCHEMA; }
  return fixes;
}
const en12 = enter; enter = function (k, s) { en12(k, s); if (dek) { const f = migrate(); if (f?.length) { save(); logEv("Data migrated", f.slice(0, 3).join("; ")); } } };

/* ---------- integrity: recompute every score from its stored answers ---------- */
function verify() {
  const out = [];
  store.items.forEach(i => { try { const e = applyQuiz(i.raw, i.quizPct ?? null), r = score(e, i.weights, !!(i.breach && i.breach.count));
    const eff = IDS.every(q => e[q] === i.effective[q]), ok = r.overall === i.overall && r.ranking === i.ranking && CK.every(k => r.cats[k].percent === i.cats[k].percent) && eff;
    out.push({i, ok, r, why:ok ? "" : `stored ${i.overall}% ${i.ranking}, recalculated ${r.overall}% ${r.ranking}${eff ? "" : "; effective answers differ"}`}); }
    catch (e) { out.push({i, ok:false, why:"answers incomplete or invalid"}); } });
  return out;
}
function health() {
  const V = verify(), acts = store.items.flatMap(i => i.actions), issues = [];
  V.filter(v => !v.ok).forEach(v => issues.push(["bad", `Assessment #${v.i.id}: ${v.why}`]));
  const ids = store.items.map(i => i.id); if (new Set(ids).size !== ids.length) issues.push(["bad", "Two assessments share the same number"]);
  acts.filter(x => !d10(x.due)).length && issues.push(["warn", `${acts.filter(x => !d10(x.due)).length} actions have no target date`]);
  const bk = store.lastBackup ? ageDays(store.lastBackup) : null; if (bk === null || bk > 30) issues.push(["warn", bk === null ? "No backup downloaded yet" : `Last backup ${bk} days ago`]);
  let bytes = 0; try { bytes = (localStorage.getItem("risklens.vault") || localStorage.getItem(KEY) || "").length; } catch (e) {}
  return {V, issues, acts, bytes};
}
window.RLdata = {migrate, verify, health, SCHEMA};
views.datahealth = function () {
  const H = health(), okN = H.V.filter(v => v.ok).length, rs = store.risks?.custom?.length || 0;
  page("Data Health", "Checks that your records are complete, consistent and recoverable", `
  <div class="cmpk">${[["Assessments", store.items.length, `${okN} verified`], ["Actions", H.acts.length, `${H.acts.filter(x => x.status === "Resolved").length} completed`], ["Own risks", rs, `${(store.risks && Object.keys(store.risks.auto || {}).length) || 0} register edits`],
    ["Suppliers", (store.vendors || []).length, ""], ["Incidents", (store.incidents || []).length, ""], ["Log entries", (store.log || []).length, "tamper-evident"]].map(([t, v, s]) => `<div><span>${t}</span><b>${v}</b><small>${s}</small></div>`).join("")}</div>
  <section class="card"><div class="head"><h2>${ic("check")}Calculation check</h2><button class="btn ghost" id="dhv">Run again</button></div>
   <p>${okN === H.V.length ? `<span class="okc"><b>All ${plural(H.V.length, "assessment")} recalculated from their stored answers and matched exactly</b></span> (domain scores, overall score and ranking).` : `<span class="badc"><b>${H.V.length - okN} of ${H.V.length} did not match.</b></span>`}</p>
   <div class="tw"><table><tr><th>#</th><th>Organisation</th><th>Date</th><th>Stored</th><th>Recalculated</th><th>Result</th></tr>${H.V.map(v => `<tr><td>${v.i.id}</td><td>${esc(v.i.org)}</td><td>${esc(v.i.date)}</td><td>${v.i.overall}% ${esc(v.i.ranking)}</td><td>${v.r ? `${v.r.overall}% ${v.r.ranking}` : "–"}</td><td>${v.ok ? '<span class="okc">Match</span>' : `<span class="badc">${esc(v.why)}</span>`}</td></tr>`).join("")}</table></div></section>
  <section class="card"><h2>${ic("alert")}Findings</h2>${H.issues.length ? `<ul>${H.issues.map(([c, t]) => `<li class="${c === "bad" ? "badc" : ""}">${esc(t)}</li>`).join("")}</ul>` : '<p class="okc">No problems found.</p>'}
   <p><button class="btn ghost" id="dhm">Repair missing structure</button> <a class="btn ghost" href="#backup">Backup and Restore</a> <a class="btn ghost" href="#security">Verify activity log</a></p><div id="dhmsg"></div></section>
  <section class="card"><h2>${ic("cpu")}Storage and errors</h2><p class="small">Data format version ${store.schema || "–"} · encrypted vault size ${Math.round(H.bytes / 1024)} KB in this browser · history is append-only: re-assessing creates a new record and never overwrites an earlier one.</p>
   ${diag.length ? `<p class="small"><b>Errors caught this session:</b></p><ul class="small">${diag.slice(-10).reverse().map(d => `<li>${esc(d.t.slice(11, 19))} ${esc(d.m)}</li>`).join("")}</ul>` : '<p class="small muted">No errors caught this session.</p>'}</section>`);
  $("#dhv").onclick = () => views.datahealth();
  $("#dhm").onclick = () => { const f = migrate(); save(); logEv("Data repair", (f || []).join("; ").slice(0, 200) || "nothing to fix"); $("#dhmsg").innerHTML = `<div class="notice">${f?.length ? esc(f.join("; ")) : "Nothing needed repair."}</div>`; };
};

/* ---------- errors: tell the person plainly, keep details for Data Health ---------- */
const report = (m, src) => { diag.push({t:new Date().toISOString(), m:String(m).slice(0, 200)}); if (diag.length > 50) diag.shift();
  if (dek) window.RLui?.toast("high", "Something went wrong", "That action did not finish. Your saved data is unchanged. If it keeps happening, see Resources > Data Health.", "#datahealth"); console.error("[RiskLens]", src || "", m); };
window.addEventListener("error", e => { if (e.message && !/ResizeObserver/.test(e.message)) report(e.message, e.filename ? "script" : ""); });
window.addEventListener("unhandledrejection", e => report(e.reason?.message || e.reason || "unknown", "promise"));

/* ---------- server calls: busy bar and understandable failures ---------- */
let busy = 0, busyT;
const busyBar = on => { let b = $("#busy8"); if (!b) { document.body.insertAdjacentHTML("beforeend", '<div id="busy8" aria-hidden="true"></div>'); b = $("#busy8"); } b.classList.toggle("on", on); };
const api12 = api;
api = async function (path, body) {
  const quiet = /^live\/status/.test(path); if (!quiet) { busy++; clearTimeout(busyT); busyT = setTimeout(() => busy && busyBar(true), 250); }
  try { return await api12(path, body); }
  catch (e) { if (e instanceof TypeError) throw new Error("The local RiskLens server is not answering. Check that the run.bat window is still open, then try again."); throw e; }
  finally { if (!quiet && --busy <= 0) { busy = 0; clearTimeout(busyT); busyBar(false); } }
};

/* ---------- restore keeps tracking details, evidence dates and workspace settings ---------- */
const rs12 = restore;
restore = function (text) {
  const src = JSON.parse(text), keepP = store.prefs || {}, n = rs12(text), s = (v, k) => String(v ?? "").slice(0, k);
  (src.items || []).forEach((si, i) => { const it = store.items[i]; if (!it || !si) return;
    IDS.forEach(q => { const e = si.evidence?.[q]; if (e?.has && d10(e.date) && it.evidence?.[q]) it.evidence[q].date = e.date; });
    it.actions.forEach(x => { const o = (si.actions || []).find(y => y && y.qid === x.qid && (x.qid || y.description === x.description)); if (!o) return;
      if (o.cost !== undefined) x.cost = s(o.cost, 20).replace(/[^\d.,]/g, ""); if (Number.isFinite(Number(o.progress))) x.progress = Math.max(0, Math.min(100, Math.round(Number(o.progress))));
      if (o.notes) x.notes = s(o.notes, 1000); if (!isNaN(new Date(o.updated))) x.updated = s(o.updated, 30);
      if (Array.isArray(o.hist)) x.hist = o.hist.slice(-30).map(h => ({t:s(h?.t, 30), f:s(h?.f, 20), from:s(h?.from, 120), to:s(h?.to, 120)})).filter(h => !isNaN(new Date(h.t))); }); });
  const P = src.prefs || {}, ok = v => v && typeof v === "object";
  store.prefs ||= {};
  if (ok(P.targets)) { const T = {}; CK.forEach(k => { const v = Number(P.targets[k]); if (v >= 0 && v <= 100) T[k] = Math.round(v); }); store.prefs.targets = T; } else if (keepP.targets) store.prefs.targets = keepP.targets;
  const W = D.WDEF; if (ok(P.wsl)) { const L = {}; Object.entries(P.wsl).forEach(([t, l]) => { if (!["overview", "risk", "ops", "comp"].includes(t) || !ok(l) || !Array.isArray(l.order)) return; L[t] = {order:l.order.filter(k => W[k]).slice(0, 40), hide:(Array.isArray(l.hide) ? l.hide : []).filter(k => W[k]), span:{}}; Object.entries(l.span || {}).forEach(([k, v]) => { if (W[k] && [4, 6, 12].includes(Number(v))) L[t].span[k] = Number(v); }); }); store.prefs.wsl = L; store.prefs.wsMigrated = 1; }
  else if (keepP.wsl) { store.prefs.wsl = keepP.wsl; store.prefs.wsMigrated = 1; }
  if (["overview", "risk", "ops", "comp"].includes(P.ws)) store.prefs.ws = P.ws;
  if (ok(P.report)) store.prefs.report = {sec:Object.fromEntries((window.RLreport?.SECTIONS || []).map(([k]) => [k, P.report.sec?.[k] !== false])), by:s(P.report.by, 80), cls:["Confidential", "Internal", "Restricted", "Public"].includes(P.report.cls) ? P.report.cls : "Confidential", top:[5, 10, 15, 32].includes(P.report.top) ? P.report.top : 10};
  migrate(); baseSave(); return n;
};

/* ---------- responsive tables and tablet layout ---------- */
const pg12 = page;
page = function (...x) { pg12(...x); $$("#content table").forEach(t => { if (!t.closest(".tw") && !t.closest(".doc")) { const w = document.createElement("div"); w.className = "tw"; t.replaceWith(w); w.append(t); } }); };
const autoRail = () => { let saved = null; try { saved = localStorage.getItem("risklens.rail"); } catch (e) {} if (saved === null && innerWidth < 1180 && innerWidth > 760 && !document.body.classList.contains("navrail")) $("#railbtn")?.click(); };
addEventListener("resize", () => { clearTimeout(window.__rr); window.__rr = setTimeout(autoRail, 200); }); setTimeout(autoRail, 0);

/* ---------- dashboard indicators: risk distribution and remediation progress ---------- */
D.WDEF.riskdist = ["Risk distribution", 6]; D.WDEF.remed = ["Remediation progress", 6];
D.widgets.riskdist = a => { const R = riskList(a), lv = ["Critical", "High", "Medium", "Low"], F = a.actions.filter(x => x.qid && x.status !== "Resolved");
  const col = {Critical:"#ef4444", High:"#f97316", Medium:"#eab308", Low:"#10b981"}, rc = lv.map(l => R.filter(r => LVL6(r.L * r.I)[0] === l).length), wc = ["Critical", "High", "Medium"].map(p => F.filter(x => x.priority === p).length);
  const bar = (vals, labs, tot, href) => `<a class="dist" href="${href}">${vals.map((v, i) => v ? `<i style="flex:${v};background:${col[labs[i]]}" title="${labs[i]}: ${v}">${v}</i>` : "").join("") || '<i style="flex:1;background:var(--panel2)">none</i>'}</a><div class="distl">${labs.map((l, i) => `<span><u style="background:${col[l]}"></u>${l} ${vals[i]}</span>`).join("")}</div>`;
  return `<section class="card"><div class="head"><h2>${ic("grid")}Risk distribution</h2><a href="#risks/${a.id}">Register →</a></div>
   <p class="small muted">Risks in the register by level (likelihood × impact)</p>${bar(rc, lv, R.length, "#risks/" + a.id)}
   <p class="small muted" style="margin-top:14px">Open weaknesses by priority</p>${bar(wc, ["Critical", "High", "Medium"], F.length, "#recommendations/" + a.id)}</section>`; };
D.widgets.remed = a => { const S = a.actions.map(x => KB.statusOf(x)), c = s => S.filter(x => x === s).length, done = c("Completed"), tot = S.length || 1;
  const recent = a.actions.filter(x => x.status === "Resolved" && x.updated && ageDays(x.updated.slice(0, 10)) <= 30).length;
  return `<section class="card"><div class="head"><h2>${ic("check")}Remediation progress</h2><a href="#actions">Tracker →</a></div>
   <div class="rmring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="t"/><circle cx="60" cy="60" r="50" class="v" stroke-dasharray="${(done / tot * 314.2).toFixed(1)} 314.2" transform="rotate(-90 60 60)"/></svg><b>${Math.round(done * 100 / tot)}%</b></div>
   <div class="rmstats">${[["Completed", "#10b981"], ["In Progress", "var(--accent)"], ["Pending", "#94a3b8"], ["Overdue", "#ef4444"]].map(([s, col]) => `<a href="#actions"><u style="background:${col}"></u>${s}<b>${c(s)}</b></a>`).join("")}</div>
   <p class="small muted">${done} of ${S.length} actions completed · ${recent} in the last 30 days</p></section>`; };
})();
