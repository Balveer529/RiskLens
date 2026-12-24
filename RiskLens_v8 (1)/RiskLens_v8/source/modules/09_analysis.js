
/* ===================== RiskLens: maturity and gap analysis, comparison, framework coverage ===================== */
(() => {
"use strict";
const KB = window.RLkb, {ic} = window.RLcore;
const plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`;
const r1 = v => Math.round(v * 10) / 10;
const sign = v => (v > 0 ? "+" : "") + r1(v);
const TIERS = [[0, "1 Initial"], [30, "2 Developing"], [50, "3 Defined"], [70, "4 Managed"], [85, "5 Optimised"]];
const tier = v => [...TIERS].reverse().find(t => v >= t[0])[1];

/* ---------- maturity and gap analysis ---------- */
const targets = () => { const T = window.RLcore.prefs().targets ||= {}; CK.forEach(k => { if (!(T[k] >= 0 && T[k] <= 100)) T[k] = 75; }); return T; };
function gaps(a) { const T = targets(), W = CK.reduce((s, k) => s + a.weights[k], 0) || 1;
  return CK.map(k => { const v = a.cats[k].percent, g = Math.max(0, T[k] - v); return {k, v, t:T[k], g, pts:r1(g * a.weights[k] / W), cls:v >= T[k] ? "Meets target" : g <= 15 ? "Small gap" : g <= 35 ? "Significant gap" : "Critical gap"}; }); }
views.gap = function (id) {
  const a = pickA(id); if (!a) return page("Maturity and Gap Analysis", "", empty());
  const G = gaps(a), T = targets(), strong = G.filter(x => x.v >= x.t).sort((x, y) => y.v - x.v), weak = G.filter(x => x.v < x.t).sort((x, y) => y.pts - x.pts);
  const missing = IDS.filter(q => a.effective[q] === 0), thin = IDS.filter(q => a.effective[q] === 1), urgent = a.actions.filter(x => x.priority === "Critical" && x.status !== "Resolved");
  const W = CK.reduce((s, k) => s + a.weights[k], 0) || 1, targetOverall = r1(CK.reduce((s, k) => s + Math.max(a.cats[k].percent, T[k]) * a.weights[k], 0) / W);
  page("Maturity and Gap Analysis", `Where you are, against the position you set as your target · ${a.org}`, `
  ${toolbar(a, "gap")}
  <div class="notice">Maturity levels and targets here are RiskLens planning measures based on your answers. They are not ISO certification levels or a formal NIST assessment.</div>
  <div class="grid two"><section class="card"><div class="head"><h2>${ic("layers")}Current against target</h2><span class="muted">Domain score, %</span></div><div class="chart" style="height:320px"><canvas id="gapc"></canvas></div></section>
   <section class="card"><div class="head"><h2>${ic("target")}Target position</h2><span class="muted">Default 75% = mostly in place</span></div>
    <p class="small">Reaching every target lifts the official score from <b>${a.overall}%</b> to about <b>${targetOverall}%</b> (${ranking(targetOverall)}), using your current weights.</p>
    <div class="tgrid">${CK.map(k => `<label>${esc(SHORT[k])}<input type="number" min="0" max="100" step="5" data-tg="${k}" value="${T[k]}"></label>`).join("")}</div>
    <p><button class="btn ghost" id="tgall">Set all to 75%</button> <button class="btn ghost" id="tgprof">Higher targets for my heaviest domains</button></p></section></div>
  <section class="card"><div class="head"><h2>${ic("grid")}Gap by domain</h2><span class="muted">Points = how much of the official score the gap costs</span></div>
   <div class="tw"><table><tr><th>Domain</th><th>Current</th><th>Maturity</th><th>Target</th><th>Gap</th><th>Points at stake</th><th>Assessment</th></tr>
   ${[...G].sort((x, y) => y.pts - x.pts).map(x => `<tr><td><button class="link" data-domain="${x.k}">${esc(CATS[x.k].label)}</button></td><td><b>${x.v}%</b></td><td>${tier(x.v)}</td><td>${x.t}%</td><td>${x.g ? "−" + r1(x.g) : "–"}</td><td>${x.pts || "–"}</td><td><span class="gpc g-${x.cls.split(" ")[0].toLowerCase()}">${x.cls}</span></td></tr>`).join("")}</table></div></section>
  <div class="grid two"><section class="card"><h2>${ic("badge")}Stronger areas</h2>${strong.length ? `<ul>${strong.map(x => `<li><b>${esc(CATS[x.k].label)}</b> ${x.v}% · ${tier(x.v)}</li>`).join("")}</ul>` : '<p class="muted">No domain has reached its target yet.</p>'}</section>
   <section class="card"><h2>${ic("alert")}Weaker areas</h2>${weak.length ? `<ul>${weak.map(x => `<li><b>${esc(CATS[x.k].label)}</b> ${x.v}%, ${r1(x.g)} below target</li>`).join("")}</ul>` : '<p class="okc">Every domain meets its target.</p>'}</section></div>
  <div class="grid two"><section class="card"><h2>${ic("x")}Missing or insufficient measures</h2>
    ${missing.length ? `<p class="small"><b>Not in place (0):</b></p><ul class="small">${missing.map(q => `<li><button class="link" data-control="${q}">${esc(QS[q].text)}</button></li>`).join("")}</ul>` : ""}
    ${thin.length ? `<p class="small"><b>Weak (1):</b></p><ul class="small">${thin.map(q => `<li><button class="link" data-control="${q}">${esc(QS[q].text)}</button></li>`).join("")}</ul>` : ""}${!missing.length && !thin.length ? '<p class="muted">No control is missing or weak.</p>' : ""}</section>
   <section class="card"><h2>${ic("bolt")}Needs immediate attention</h2>${urgent.length ? `<ul class="small">${urgent.map(x => `<li>${esc(x.description)} <span class="muted">due ${esc(x.due || "–")}</span></li>`).join("")}</ul><a class="btn ghost" href="#recommendations/${a.id}">Open recommendations</a>` : '<p class="muted">No open critical-priority action.</p>'}</section></div>
  <p class="muted small">Maturity tiers use the domain score: 1 Initial (below 30%), 2 Developing (30%+), 3 Defined (50%+), 4 Managed (70%+), 5 Optimised (85%+). Gap classes: small up to 15 points below target, significant up to 35, critical beyond.</p>`);
  bindPick("gap");
  chart("gapc", {type:"bar", data:{labels:CK.map(k => SHORT[k]), datasets:[{label:"Current", data:CK.map(k => a.cats[k].percent), backgroundColor:CK.map(k => a.cats[k].percent >= T[k] ? "#10b981" : a.cats[k].percent >= T[k] - 15 ? "#f59e0b" : "#ef4444"), borderRadius:4},
    {label:"Target", data:CK.map(k => T[k]), type:"line", borderColor:cssVar("--accent2"), backgroundColor:"transparent", pointStyle:"line", pointRadius:12, borderWidth:3, showLine:false}]},
    options:{...base, plugins:{legend:{display:true, position:"bottom"}, tooltip:{callbacks:{afterLabel:c => c.datasetIndex === 0 ? `Target ${T[CK[c.dataIndex]]}% · ${tier(c.raw)}` : ""}}}, scales:{y:{min:0, max:100}, x:{grid:{display:false}}},
    onClick:(e, el) => { if (el[0]) document.querySelector(`[data-domain="${CK[el[0].index]}"]`)?.click(); }}});
  $$("[data-tg]").forEach(i => i.onchange = () => { const v = Number(i.value); if (!(v >= 0 && v <= 100)) { i.value = targets()[i.dataset.tg]; return; } targets()[i.dataset.tg] = Math.round(v); save(); views.gap(a.id); });
  $("#tgall").onclick = () => { CK.forEach(k => targets()[k] = 75); save(); views.gap(a.id); };
  $("#tgprof").onclick = () => { const s = [...CK].sort((x, y) => a.weights[y] - a.weights[x]); CK.forEach(k => targets()[k] = s.indexOf(k) < 3 ? 85 : 75); save(); views.gap(a.id); };
};

/* ---------- comparison and history ---------- */
views.compare = function (list) {
  let ids = String(list || "").split(",").map(Number).filter(n => byId(n));
  const L = latest(); if (!L) return page("Assessment Comparison", "", empty());
  if (ids.length < 2) { const same = store.items.filter(i => i.org === L.org); ids = same.length > 1 ? [same[same.length - 2].id, L.id] : [L.id]; }
  const items = ids.map(byId).sort((x, y) => x.id - y.id), A = items[0], B = items[items.length - 1];
  const pick = (id, cur) => `<select id="${id}">${options([...store.items].reverse().map(i => [i.id, `#${i.id} ${i.org} · ${i.date.slice(0, 10)} · ${i.overall}%`]), cur)}</select>`;
  if (items.length < 2) return page("Assessment Comparison", "Compare two assessments", `<section class="card empty"><h2>Only one assessment</h2><p class="muted">Re-assess to compare. Earlier assessments are never overwritten.</p><a class="btn" href="#assess">New assessment</a></section>`);
  const better = IDS.filter(q => B.effective[q] > A.effective[q]), worse = IDS.filter(q => B.effective[q] < A.effective[q]);
  const fresh = IDS.filter(q => B.effective[q] < 3 && A.effective[q] >= 3), still = IDS.filter(q => B.effective[q] < 3 && A.effective[q] < 3), fixed = IDS.filter(q => B.effective[q] >= 3 && A.effective[q] < 3);
  const doneA = A.actions.filter(x => x.status === "Resolved").length, doneB = B.actions.filter(x => x.status === "Resolved").length;
  const asA = assured(A).overall, asB = assured(B).overall, hist = store.items.filter(i => i.org === B.org);
  const li = (q, extra) => `<li><button class="link" data-control="${q}">${esc(QS[q].text)}</button> <small>${A.effective[q]} → ${B.effective[q]}${extra || ""}</small></li>`;
  page("Assessment Comparison", `#${A.id} (${A.date.slice(0, 10)}) against #${B.id} (${B.date.slice(0, 10)}) · earlier records are kept unchanged`, `
  <div class="card row"><label>From${pick("cmpa", A.id)}</label><label>To${pick("cmpb", B.id)}</label><span class="grow"></span>${A.org !== B.org ? '<span class="badc small">Different organisations</span>' : ""}</div>
  <div class="cmpk">${[["Official score", `${A.overall}% → ${B.overall}%`, B.overall - A.overall, " pts"], ["Ranking", `${A.ranking} → ${B.ranking}`, bandIdx(A.ranking) - bandIdx(B.ranking), ""], ["Assured score", `${asA}% → ${asB}%`, asB - asA, " pts"],
    ["Open actions", `${A.actions.length - doneA} → ${B.actions.length - doneB}`, (A.actions.length - doneA) - (B.actions.length - doneB), ""], ["Controls improved", better.length, better.length, ""], ["Controls worse", worse.length, -worse.length, ""]]
    .map(([t, v, d, u]) => `<div class="${d > 0 ? "up" : d < 0 ? "down" : ""}"><span>${t}</span><b>${v}</b><small>${d ? (d > 0 ? "▲ " : "▼ ") + (u ? sign(Math.abs(d) * Math.sign(d)) + u : "") : "no change"}</small></div>`).join("")}</div>
  <div class="grid two"><section class="card"><div class="head"><h2>${ic("layers")}Domains</h2></div><div class="tw"><table><tr><th>Domain</th><th>#${A.id}</th><th>#${B.id}</th><th>Change</th></tr>
    ${CK.map(k => { const d = B.cats[k].percent - A.cats[k].percent; return `<tr><td>${esc(CATS[k].label)}</td><td>${A.cats[k].percent}%</td><td><b>${B.cats[k].percent}%</b></td><td class="${d > 0 ? "okc" : d < 0 ? "badc" : "muted"}">${d ? sign(d) : "–"}</td></tr>`; }).join("")}</table></div></section>
   <section class="card"><div class="head"><h2>${ic("trend")}Trend at ${esc(B.org)}</h2><span class="muted">${plural(hist.length, "assessment")}</span></div><div class="chart" style="height:300px"><canvas id="cmpt"></canvas></div></section></div>
  <div class="grid two"><section class="card"><h2>Weaknesses resolved <small class="muted">${fixed.length}</small></h2>${fixed.length ? `<ul class="small">${fixed.map(q => li(q)).join("")}</ul>` : '<p class="muted">None.</p>'}</section>
   <section class="card"><h2>New weaknesses <small class="muted">${fresh.length}</small></h2>${fresh.length ? `<ul class="small">${fresh.map(q => li(q)).join("")}</ul>` : '<p class="muted">None.</p>'}</section></div>
  <div class="grid two"><section class="card"><h2>Still unresolved <small class="muted">${still.length}</small></h2>${still.length ? `<ul class="small">${still.map(q => li(q, B.effective[q] > A.effective[q] ? " (improving)" : "")).join("")}</ul>` : '<p class="muted">None.</p>'}</section>
   <section class="card"><h2>Got worse <small class="muted">${worse.length}</small></h2>${worse.length ? `<ul class="small">${worse.map(q => li(q)).join("")}</ul>` : '<p class="muted">Nothing deteriorated.</p>'}</section></div>
  <section class="card"><h2>Remediation progress</h2><p>#${A.id}: ${doneA} of ${A.actions.length} actions completed (${A.actions.length ? Math.round(doneA * 100 / A.actions.length) : 0}%). #${B.id}: ${doneB} of ${B.actions.length} completed (${B.actions.length ? Math.round(doneB * 100 / B.actions.length) : 0}%).</p></section>`);
  const ac = cssVar("--accent"), col = ["#60a5fa", "#fbbf24", "#f472b6", "#a78bfa", "#34d399", "#fb923c", "#22d3ee", "#e879f9"];
  chart("cmpt", {type:"line", data:{labels:hist.map(i => `#${i.id} ${i.date.slice(5, 10)}`), datasets:[{label:"Official score", data:hist.map(i => i.overall), borderColor:ac, borderWidth:3, tension:.3},
    ...CK.map((k, n) => ({label:SHORT[k], data:hist.map(i => i.cats[k].percent), borderColor:col[n], borderWidth:1.5, tension:.3, hidden:true}))]},
    options:{...base, plugins:{legend:{display:true, position:"bottom", labels:{boxWidth:10}}}, scales:{y:{min:0, max:100}, x:{grid:{display:false}}}}});
  const go = () => location.hash = `compare/${$("#cmpa").value},${$("#cmpb").value}`; $("#cmpa").onchange = go; $("#cmpb").onchange = go;
};

/* ---------- framework coverage ---------- */
const CLAUSES = [
 ["4", "Context of the organisation", "Business profile and scope recorded with each assessment", a => a.profile && a.scope ? 2 : a.profile || a.scope ? 1 : 0],
 ["5", "Leadership (incl. 5.2 information security policy)", "Policy question SA3 and the executive brief for management", a => a.effective.sa_q3 >= 3 ? 2 : a.effective.sa_q3 >= 1 ? 1 : 0],
 ["6.1.2", "Information security risk assessment", "This assessment, attack scenarios and the risk register", a => 2],
 ["6.1.3", "Information security risk treatment", "Treatment decision and owner for each register risk", a => { const R = window.RLcore.riskList(a), d = R.filter(r => r.owner).length; return d === R.length ? 2 : d ? 1 : 0; }],
 ["6.2", "Information security objectives", "Domain targets in the gap analysis", a => window.RLcore.prefs().targets ? 2 : 1],
 ["7.2 / 7.3", "Competence and awareness", "Awareness domain and the phishing exercise", a => a.cats.sa.percent >= 70 ? 2 : a.cats.sa.percent >= 40 ? 1 : 0],
 ["7.5", "Documented information", "Evidence records and starter documents", a => { const c = coverage(a); return c.strong && c.backed / c.strong >= .8 ? 2 : c.backed ? 1 : 0; }],
 ["8.2 / 8.3", "Risk assessment and treatment carried out", "Re-assessment every 90 days and the remediation tracker", a => { const o = a.actions.length ? a.actions.filter(x => x.status === "Resolved").length / a.actions.length : 1; return ageDays(a.date.slice(0, 10)) <= 90 && o >= .5 ? 2 : 1; }],
 ["9.1", "Monitoring, measurement, analysis and evaluation", "Score history, comparison, drift forecast", a => store.items.filter(i => i.org === a.org).length > 1 ? 2 : 1],
 ["9.2", "Internal audit", "Not covered: RiskLens is a self-assessment, not an audit", a => null],
 ["9.3", "Management review", "Executive brief and the full report for management", a => 1],
 ["10.1 / 10.2", "Continual improvement, nonconformity and corrective action", "Remediation tracker, incident response and lessons learned", a => a.actions.some(x => x.status === "Resolved") ? 2 : 1]];
views.frameworks = function (id) {
  const a = pickA(id); if (!a) return page("Framework Coverage", "ISO/IEC 27001:2022 and NIST CSF 2.0", empty());
  const pc = qs => ratio1(qs.reduce((s, q) => s + a.effective[q], 0) * 100, 4 * qs.length), tab = views.fwt || "iso";
  const iso = {}; IDS.forEach(q => QS[q].iso.forEach(c => (iso[c] ||= []).push(q))); const codes = Object.keys(iso).sort((x, y) => x.localeCompare(y, "en", {numeric:true}));
  const nc = {}; IDS.forEach(q => QS[q].nist.forEach(c => (nc[c] ||= []).push(q)));
  const th = t => codes.filter(c => c.startsWith("A." + t + "."));
  const bar = v => `<span class="fwbar"><i style="width:${v}%;background:${v >= 75 ? "#10b981" : v >= 50 ? "#f59e0b" : "#ef4444"}"></i></span>`;
  const qlist = qs => qs.map(q => `<button class="link" data-control="${q}" title="${esc(QS[q].text)}">${q.toUpperCase().replace("_", "")}</button>`).join(" ");
  page("Framework Coverage", `How your answers relate to ISO/IEC 27001:2022 and NIST CSF 2.0 · ${a.org}`, `
  ${toolbar(a, "frameworks")}
  <div class="notice">RiskLens is a self-assessment and decision-support tool. These views show which framework requirements your answers relate to; they are not an ISO certification, an audit or a formal NIST profile.</div>
  <div class="fwk">${[["ISO 27001 Annex A", `${codes.length} of 93 controls assessed`, `${codes.filter(c => pc(iso[c]) >= 75).length} at 75%+`], ["NIST CSF 2.0", `${Object.keys(nc).length} categories in 6 functions`, `${Object.keys(nc).filter(c => pc(nc[c]) >= 75).length} at 75%+`],
    ["ISO 27001 clauses 4 to 10", `${CLAUSES.filter(c => c[3](a) !== null).length} of ${CLAUSES.length} supported`, `${CLAUSES.filter(c => c[3](a) === 2).length} with good evidence in RiskLens`]].map(([t, s, d]) => `<div><span>${t}</span><b>${s}</b><small>${d}</small></div>`).join("")}</div>
  <nav class="tabs6">${[["iso", "Annex A controls"], ["nist", "NIST CSF 2.0"], ["clauses", "ISO clauses 4 to 10"]].map(([k, t]) => `<a href="#frameworks/${a.id}" data-fwt="${k}" class="${tab === k ? "on" : ""}">${t}</a>`).join("")}</nav>
  ${tab === "iso" ? Object.entries(KB.ISO_THEME).map(([t, [name, total]]) => { const L = th(t); return `<section class="card"><div class="head"><h2>${ic("badge")}A.${t} ${name}</h2><span class="muted">${L.length} of ${total} assessed · average ${L.length ? Math.round(L.reduce((s, c) => s + pc(iso[c]), 0) / L.length) : "–"}%</span></div>
     <div class="tw"><table><tr><th>Control</th><th>Title</th><th>Score</th><th></th><th>Questions</th></tr>${L.map(c => `<tr><td><b>${c}</b></td><td>${esc(KB.ISO_T[c] || "")}</td><td>${pc(iso[c])}%</td><td>${bar(pc(iso[c]))}</td><td>${qlist(iso[c])}</td></tr>`).join("")}</table></div></section>`; }).join("")
  : tab === "nist" ? Object.entries(KB.FUNC).map(([f, fn]) => { const cats = Object.keys(nc).filter(c => c.startsWith(f)).sort(), qs = [...new Set(cats.flatMap(c => nc[c]))];
     return `<section class="card"><div class="head"><h2>${ic("layers")}${fn} (${f})</h2><span class="muted">${qs.length ? pc(qs) + "% across " + plural(qs.length, "question") : "not covered by the question set"}</span></div>
     ${cats.length ? `<div class="tw"><table><tr><th>Category</th><th>Name</th><th>Score</th><th></th><th>Questions</th><th>Related subcategories</th></tr>${cats.map(c => `<tr><td><b>${c}</b></td><td>${esc(KB.NIST_T[c] || "")}</td><td>${pc(nc[c])}%</td><td>${bar(pc(nc[c]))}</td><td>${qlist(nc[c])}</td><td><small>${[...new Set(nc[c].flatMap(q => (KB.NIST_SUB[q] || []).filter(s => s.startsWith(c))))].join(", ") || "–"}</small></td></tr>`).join("")}</table></div>` : ""}</section>`; }).join("")
  : `<section class="card"><div class="head"><h2>${ic("file")}Management system clauses</h2><span class="muted">How RiskLens can help you produce evidence</span></div>
     <div class="tw"><table><tr><th>Clause</th><th>Requirement</th><th>Where RiskLens helps</th><th>Your status</th></tr>${CLAUSES.map(([c, t, h, f]) => { const v = f(a); return `<tr><td><b>${c}</b></td><td>${t}</td><td class="small">${h}</td><td>${v === null ? '<span class="muted">Outside scope</span>' : v === 2 ? '<span class="okc">Good evidence</span>' : v === 1 ? '<span class="warnc">Partial</span>' : '<span class="badc">Gap</span>'}</td></tr>`; }).join("")}</table></div>
     <p class="muted small">Clauses 4 to 10 are management-system requirements. RiskLens records information that supports them; meeting them needs your own documented ISMS and, for certification, an accredited audit.</p></section>`}
  <p class="muted small">Annex A titles and NIST CSF 2.0 category names are given for reference. Subcategory references are supplementary pointers chosen by RiskLens; check them against the official CSF 2.0 text before relying on them.</p>`);
  bindPick("frameworks");
  $$("[data-fwt]").forEach(l => l.onclick = e => { e.preventDefault(); views.fwt = l.dataset.fwt; views.frameworks(a.id); });
};
window.RLanalysis = {gaps, targets, tier, CLAUSES};
})();
