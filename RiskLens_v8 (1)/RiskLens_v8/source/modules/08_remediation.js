
/* ===================== RiskLens: recommendations and remediation tracking =====================
   Recommendations: each weakness with why it matters, consequences, fix, priority (with reasons),
   expected gain, framework references, timeframe and cost class, grouped into a roadmap.
   Tracker: Pending / In Progress / Completed / Overdue, progress, owner, target date, completion notes,
   last update and a change history for every action. Changes made anywhere are recorded. */
(() => {
"use strict";
const KB = window.RLkb, {ic, cur} = window.RLcore;
const plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`;
const nowIso = () => new Date().toISOString();
const STATUSES = ["Pending", "In Progress", "Completed"];
const pct = x => x.status === "Resolved" ? 100 : Math.max(0, Math.min(100, Number(x.progress) || (x.status === "In Progress" ? 10 : 0)));

/* one place that changes an action, validates input and records history */
function setAction(a, n, field, value) {
  const x = a.actions[n]; if (!x) return false; let from = x[field], to = value;
  if (field === "status") { to = KB.STATUS_TO[value] || value; if (!RULES.statuses.includes(to)) return false; from = x.status; if (to === "Resolved") x.progress = 100; if (to === "Open" && Number(x.progress) === 100) x.progress = 0; }
  else if (field === "due") { if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) return false; }
  else if (field === "progress") { to = Math.max(0, Math.min(100, Math.round(Number(to) || 0))); if (to === 100 && x.status !== "Resolved") setAction(a, n, "status", "Completed"); else if (to > 0 && x.status === "Open") setAction(a, n, "status", "In Progress"); }
  else if (field === "owner") to = String(to).trim().slice(0, 80);
  else if (field === "notes") to = String(to).slice(0, 1000);
  else if (field === "cost") to = String(to).replace(/[^\d.,]/g, "").slice(0, 20);
  else return false;
  if (String(from ?? "") === String(to ?? "")) return true;
  x[field] = to; x.updated = nowIso(); (x.hist ||= []).push({t:x.updated, f:field, from:field === "notes" ? "" : String(from ?? ""), to:field === "notes" ? "(notes edited)" : String(to)}); x.hist = x.hist.slice(-30);
  if (field === "status") logEv("Action " + KB.statusOf(x).toLowerCase(), (x.description || "").slice(0, 80));
  return true;
}
/* status changes made by older controls (dashboard quick selects, Control 360) are recorded too */
document.addEventListener("change", e => { const q = e.target.dataset?.quick; if (!q) return; const a = byId(e.target.dataset.a), x = a && actionOf(a, q); if (!x) return;
  const n = a.actions.indexOf(x), v = e.target.value; e.target.dataset.quick = ""; setAction(a, n, "status", v === "Resolved" ? "Completed" : v === "Open" ? "Pending" : v); e.target.dataset.quick = q; save(); }, true);

/* ---------- Recommendations ---------- */
views.recommendations = function (id) {
  const a = pickA(id); if (!a) return page("Recommendations", "", empty());
  const F = KB.findings(a), f = views.recf ||= {b:"", c:"", k:""};
  const show = F.filter(o => (!f.b || o.bucket[0] === f.b) && (!f.c || o.cost[0] === f.c) && (!f.k || QS[o.q].category === f.k));
  const tot = F.filter(o => o.x.status !== "Resolved").reduce((s, o) => s + o.gain, 0);
  page("Recommendations", `What to fix, why, and in what order · ${a.org}`, `
  ${toolbar(a, "recommendations", `<a class="btn ghost" href="#actions">Track progress</a><a class="btn ghost" href="#studio/${a.id}">Build report</a>`)}
  <div class="rsum">${KB.BUCKETS.map(([n, d]) => { const L = F.filter(o => o.bucket[0] === n); return `<button class="bk ${f.b === n ? "on" : ""}" data-rb="${n}"><strong>${L.length}</strong><small>${n} · ${d}</small><em>${L.filter(o => o.x.status === "Resolved").length} done</em></button>`; }).join("")}</div>
  <div class="card row recfilt"><label>Cost<select id="rfc"><option value="">All</option>${options(["Low cost", "Moderate cost", "Investment"].map(c => [c, c]), f.c)}</select></label><label>Domain<select id="rfk"><option value="">All</option>${options(CK.map(k => [k, CATS[k].label]), f.k)}</select></label>
   <span class="grow"></span><span class="muted small">${plural(show.length, "recommendation")} shown · completing every open one adds up to <b>+${Math.round(tot * 10) / 10}</b> points (each counted alone)</span></div>
  ${KB.BUCKETS.map(([bn, bd]) => { const L = show.filter(o => o.bucket[0] === bn); return L.length ? `<h2 class="sect">${bn} <small>${bd}</small></h2>${L.map(card).join("")}` : ""; }).join("") || '<section class="card empty"><p class="muted">No weaknesses match. Every control is mostly or fully in place, or the filters exclude them.</p></section>'}
  <p class="muted small">Priority (Critical, High, Medium) comes from the answer, as in every earlier version. The priority score orders actions within each level; the Method page explains it. Timeframes follow the due dates the app sets: Critical 14 days, High 30, Medium 60 (low effort) or 90 days.</p>`);
  bindPick("recommendations");
  $$("[data-rb]").forEach(b => b.onclick = () => { f.b = f.b === b.dataset.rb ? "" : b.dataset.rb; views.recommendations(a.id); });
  $("#rfc").onchange = e => { f.c = e.target.value; views.recommendations(a.id); }; $("#rfk").onchange = e => { f.k = e.target.value; views.recommendations(a.id); };
  $$("[data-track]").forEach(b => b.onclick = () => { setAction(a, Number(b.dataset.track), "status", "In Progress"); save(); views.recommendations(a.id); });
  function card(o) {
    return `<article class="rec pr-${o.priority} ${o.x.status === "Resolved" ? "done" : ""}"><header><span class="pill p-${o.priority}">${o.priority}</span><span class="psc" data-tip="${esc("Priority score: " + o.reasons.join("; "))}">score ${o.ps}</span><h3>${KB.glossify(QS[o.q].text)}</h3><span class="st st-${o.status.replace(" ", "")}">${o.status}</span></header>
     <div class="recgrid"><div><h4>1 · Weakness</h4><p>Answered <b>${o.answer} of 4</b> (${STATE[o.answer]}). ${esc(o.plain)}</p></div>
      <div><h4>2 · Why it matters</h4><p>${esc(o.why)}</p></div>
      <div><h4>3 · Possible consequences</h4><p>${esc(o.conseq)}${o.scen.length ? ` <span class="muted">Feeds: ${o.scen.map(esc).join(", ")}.</span>` : ""}</p></div>
      <div class="fix"><h4>4 · What to do</h4><p>${esc(o.fix)}</p><p class="muted small">Proof it is done: ${esc(o.evidence)}.</p></div>
      <div><h4>5 · Priority</h4><p><b>${o.priority}</b> · score ${o.ps} of 100<br><span class="muted small">${esc(o.reasons.join("; "))}</span></p></div>
      <div><h4>6 · Expected improvement</h4><p><b>+${o.gain}</b> points on the official score when it reaches “mostly in place”.</p></div>
      <div><h4>7 · Framework references</h4><p class="refs">${KB.refs(o.q)}</p></div>
      <div><h4>8 · Timeframe and cost</h4><p><b>${o.bucket[0]}</b> (${o.bucket[1]}) · due ${esc(o.x.due || "–")}<br>${o.cost[0]} <span class="muted small">(${esc(o.cost[1])})</span></p></div></div>
     <footer><button class="link" data-control="${o.q}">Control 360</button>${o.x.status === "Open" ? `<button class="btn ghost" data-track="${o.n}">Start this action</button>` : `<a class="btn ghost" href="#actions">${o.status} · ${pct(o.x)}%</a>`}</footer></article>`;
  }
};

/* ---------- Remediation Tracker (replaces the older Action Centre list) ---------- */
views.actions = function () {
  const f = views.trk ||= {a:"", s:"", p:"", k:"", q:"", sort:"priority"}; const today = todayD();
  if (f.a !== "" && !byId(f.a)) f.a = "";
  const A = f.a === "" ? (latest() ? [latest()] : []) : [byId(f.a)];
  const rows = A.flatMap(a => a.actions.map((x, n) => ({a, x, n, st:KB.statusOf(x), ps:x.qid ? KB.priorityScore(a, x.qid).s : 50})));
  const vis = rows.filter(r => (!f.s || r.st === f.s) && (!f.p || r.x.priority === f.p) && (!f.k || r.x.category === f.k) && (!f.q || (r.x.description + " " + (r.x.owner || "") + " " + r.x.title).toLowerCase().includes(f.q.toLowerCase())));
  const SORT = {priority:(m, n) => PORDER[m.x.priority] - PORDER[n.x.priority] || n.ps - m.ps, due:(m, n) => String(m.x.due).localeCompare(String(n.x.due)), status:(m, n) => STATUSES.concat("Overdue").indexOf(m.st) - STATUSES.concat("Overdue").indexOf(n.st), updated:(m, n) => String(n.x.updated || "").localeCompare(String(m.x.updated || ""))};
  vis.sort(SORT[f.sort] || SORT.priority);
  const c = s => rows.filter(r => r.st === s).length, done = c("Completed"), all = rows.length || 1;
  const avg = Math.round(rows.reduce((s, r) => s + pct(r.x), 0) / all);
  const R = A[0] ? window.RLcore.riskList(A[0]) : [];
  page("Remediation Tracker", `Track every recommended action to completion · ${A[0] ? esc(A[0].org) : "no assessment"}`, `
  <div class="rsum trk">${[["Pending", "r-med"], ["In Progress", "r-info"], ["Overdue", "r-crit"], ["Completed", "r-low"]].map(([s, cl]) => `<button class="${cl} ${f.s === s ? "on" : ""}" data-ts="${s}"><strong>${c(s)}</strong><small>${s}</small></button>`).join("")}</div>
  <section class="card"><div class="head"><h2>${ic("trend")}Progress</h2><span class="muted">${done} of ${rows.length} completed · average progress ${avg}%</span></div><div class="tprog"><i style="width:${done * 100 / all}%"></i><u style="width:${avg}%"></u></div>
   <div class="chart" style="height:150px"><canvas id="trkc"></canvas></div></section>
  <div class="card row trkf"><label>Assessment<select id="tfa"><option value="">Latest</option>${options([...store.items].reverse().map(i => [i.id, `#${i.id} ${i.title}`]), f.a)}</select></label>
   <label>Priority<select id="tfp"><option value="">All</option>${options(["Critical", "High", "Medium"].map(s => [s, s]), f.p)}</select></label><label>Domain<select id="tfk"><option value="">All</option>${options(CK.map(k => [k, CATS[k].label]), f.k)}</select></label>
   <label>Sort by<select id="tfs">${options([["priority", "Priority"], ["due", "Target date"], ["status", "Status"], ["updated", "Last update"]], f.sort)}</select></label><label class="grow">Search<input id="tfq" value="${esc(f.q)}" placeholder="Action or owner"></label></div>
  <section class="card"><div class="tw"><table class="trkt"><tr><th>Action</th><th>Priority</th><th>Status</th><th>Progress</th><th>Owner</th><th>Target date</th><th>Updated</th><th></th></tr>
   ${vis.map(r => { const x = r.x, risks = x.qid ? R.filter(k => k.auto && SCEN.find(s => s.id === k.id)?.w[x.qid]) : [];
    return `<tr class="st-row ${r.st.replace(" ", "")}"><td><b>${esc(x.description)}</b><br><small class="muted">${esc(SHORT[x.category])}${x.qid ? ` · <button class="link" data-control="${x.qid}">${x.qid.toUpperCase().replace("_", " ")}</button>` : ""}${risks.length ? " · risks " + risks.map(k => `<a href="#risks">${k.code}</a>`).join(" ") : ""}</small></td>
     <td><span class="pill p-${x.priority}">${x.priority}</span><br><small class="muted">score ${r.ps}</small></td>
     <td><select data-t="status" data-a="${r.a.id}" data-n="${r.n}" aria-label="Status">${options(STATUSES.map(s => [s, s]), r.st === "Overdue" ? KB.statusOf({...x, due:"9999-12-31"}) : r.st)}</select>${r.st === "Overdue" ? '<br><span class="badc small">Overdue</span>' : ""}</td>
     <td><input type="range" min="0" max="100" step="10" value="${pct(x)}" data-t="progress" data-a="${r.a.id}" data-n="${r.n}" aria-label="Progress"><small>${pct(x)}%</small></td>
     <td><input data-t="owner" data-a="${r.a.id}" data-n="${r.n}" value="${esc(x.owner || "")}" placeholder="Role" maxlength="80" aria-label="Owner"></td>
     <td><input type="date" data-t="due" data-a="${r.a.id}" data-n="${r.n}" value="${esc(x.due || "")}" aria-label="Target date"></td>
     <td><small>${x.updated ? esc(localStamp(x.updated)) : '<span class="muted">–</span>'}</small></td>
     <td><button class="link" data-tn="${r.a.id}:${r.n}">Notes${x.notes ? " ✓" : ""}</button>${x.hist?.length ? ` <button class="link" data-th="${r.a.id}:${r.n}">History (${x.hist.length})</button>` : ""}</td></tr>`; }).join("") || '<tr><td colspan="8" class="muted">No actions match these filters.</td></tr>'}</table></div></section>
  <p class="muted small">Statuses: Pending (not started), In Progress, Completed; Overdue is shown automatically when the target date has passed. Moving progress to 100% completes an action. Every change is time-stamped and kept in the action's history and the activity log.</p>`);
  const ac = cssVar("--accent");
  chart("trkc", {type:"bar", data:{labels:["Critical", "High", "Medium"], datasets:[["Completed", "#10b981"], ["In Progress", ac], ["Pending", "#94a3b8"], ["Overdue", "#ef4444"]].map(([s, col]) => ({label:s, backgroundColor:col, data:["Critical", "High", "Medium"].map(p => rows.filter(r => r.x.priority === p && r.st === s).length), stack:"t", borderRadius:3}))},
    options:{...base, indexAxis:"y", plugins:{legend:{display:true, position:"bottom", labels:{boxWidth:10}}}, scales:{x:{stacked:true, ticks:{precision:0}, grid:{display:false}}, y:{stacked:true, grid:{display:false}}}}});
  $$("[data-ts]").forEach(b => b.onclick = () => { f.s = f.s === b.dataset.ts ? "" : b.dataset.ts; views.actions(); });
  $("#tfa").onchange = e => { f.a = e.target.value; views.actions(); }; $("#tfp").onchange = e => { f.p = e.target.value; views.actions(); }; $("#tfk").onchange = e => { f.k = e.target.value; views.actions(); }; $("#tfs").onchange = e => { f.sort = e.target.value; views.actions(); };
  $("#tfq").oninput = e => { f.q = e.target.value; clearTimeout(f.t); f.t = setTimeout(() => { views.actions(); const i = $("#tfq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); };
  $$("[data-t]").forEach(el => el.onchange = () => { const a = byId(el.dataset.a), ok = setAction(a, Number(el.dataset.n), el.dataset.t, el.value);
    if (!ok) { el.classList.add("invalid"); window.RLui?.toast("high", "That value was not accepted", el.dataset.t === "due" ? "Use a full date." : ""); return; } save(); window.RLui?.toast("info", "Saved", ""); views.actions(); });
  $$("[data-tn]").forEach(b => b.onclick = () => { const [ai, n] = b.dataset.tn.split(":").map(Number), a = byId(ai), x = a.actions[n];
    drawer("Completion notes", `<p><b>${esc(x.description)}</b></p><label>Notes (what was done, where the proof is)<textarea id="tnn" rows="6" maxlength="1000">${esc(x.notes || "")}</textarea></label><p><button class="btn" id="tns">Save notes</button></p>`);
    $("#tns").onclick = () => { setAction(a, n, "notes", $("#tnn").value); save(); closeDrawer(); views.actions(); }; });
  $$("[data-th]").forEach(b => b.onclick = () => { const [ai, n] = b.dataset.th.split(":").map(Number), x = byId(ai).actions[n];
    drawer("Change history", `<p><b>${esc(x.description)}</b></p><table><tr><th>When</th><th>Change</th></tr>${[...x.hist].reverse().map(h => `<tr><td>${esc(localStamp(h.t))}</td><td>${esc(h.f)}: ${esc(h.from || "–")} → ${esc(h.to)}</td></tr>`).join("")}</table>`); });
};
window.RLrem = {setAction, pct, STATUSES};
})();
