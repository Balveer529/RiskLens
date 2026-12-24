
/* ===================== RiskLens: Report Studio =====================
   A structured assessment report built from stored data only: cover, contents, executive summary,
   details, position, domain findings, weaknesses, risk register, frameworks, recommendations,
   roadmap and conclusion. Print or save as PDF with page numbers; Excel export stays available. */
(() => {
"use strict";
const KB = window.RLkb, {ic, cur} = window.RLcore;
const plural = (n, w, pl = w + "s") => `${n} ${n === 1 ? w : pl}`;
const SECTIONS = [["summary", "Executive summary"], ["details", "Organisation and assessment details"], ["position", "Overall risk position"], ["domains", "Domain findings"],
 ["weak", "Identified weaknesses"], ["register", "Risk register summary"], ["frameworks", "Framework mapping"], ["recs", "Prioritised recommendations"], ["roadmap", "Remediation roadmap and progress"],
 ["conclusion", "Conclusion"], ["method", "Appendix: method and limitations"]];
const opt = () => { const o = window.RLcore.prefs().report ||= {}; o.sec ||= Object.fromEntries(SECTIONS.map(([k]) => [k, true])); o.by ||= ""; o.cls ||= "Confidential"; o.top ||= 10; return o; };
function chartImg(cfg, w = 900, h = 380) {
  try { const c = document.createElement("canvas"); c.width = w; c.height = h; const ch = new Chart(c, {...cfg, options:{...cfg.options, responsive:false, animation:false, devicePixelRatio:2,
    plugins:{...(cfg.options?.plugins || {}), legend:{display:true, position:"bottom", labels:{color:"#333"}}}, scales:Object.fromEntries(Object.entries(cfg.options?.scales || {}).map(([k, v]) => [k, {...v, ticks:{...(v.ticks || {}), color:"#333"}, grid:{color:"#e5e7eb"}}]))}});
    const url = c.toDataURL("image/png"); ch.destroy(); return `<img class="dimg" src="${url}" alt="">`; } catch (e) { return '<p class="muted">Chart could not be drawn.</p>'; }
}
function build(a, o) {
  const p = prevOf(a), F = KB.findings(a), R = window.RLcore.riskList(a).sort((x, y) => y.L * y.I - x.L * x.I), as = assured(a), cf = window.RLassess?.conf(a), on = k => o.sec[k];
  const doms = CK.map(k => ({k, ...a.cats[k]})).sort((x, y) => x.percent - y.percent), next = RULES.bands.slice().reverse().find(b => b[0] > a.overall);
  const open = a.actions.filter(x => x.status !== "Resolved"), today = new Date().toLocaleDateString("en-GB", {day:"numeric", month:"long", year:"numeric"});
  const list = SECTIONS.filter(([k]) => on(k)); let n = 0; const num = {}; list.forEach(([k]) => num[k] = k === "method" ? "A" : ++n);
  const H = k => `<h2 class="dsec" id="d-${k}">${num[k]}. ${SECTIONS.find(s => s[0] === k)[1]}</h2>`;
  const iso = {}; IDS.forEach(q => QS[q].iso.forEach(c => (iso[c] ||= []).push(q))); const pc = qs => ratio1(qs.reduce((s, q) => s + a.effective[q], 0) * 100, 4 * qs.length);
  const meaning = RULES.meaning[a.ranking][0];
  const concl = `${esc(a.org)} currently has ${meaning.toLowerCase()} (${a.overall}%, ${a.ranking}). ${next ? `Reaching ${next[1]} needs about ${Math.round((next[0] - a.overall) * 10) / 10} more points; the recommendations in section ${num.recs || "8"} are ordered to get there fastest.` : "This is the highest ranking; the priority now is keeping evidence current and re-assessing every 90 days."} ${F.filter(f => f.priority === "Critical" && f.x.status !== "Resolved").length ? `The ${plural(F.filter(f => f.priority === "Critical" && f.x.status !== "Resolved").length, "critical weakness")} should be treated within 14 days.` : "No critical weakness remains open."} ${as.overall < a.overall - 5 ? `Evidence should be gathered for strong answers: the assured score (${as.overall}%) is well below the reported score.` : ""}`;
  return `<article class="doc">
  <section class="dcover"><div class="dbrand"><span class="dlogo">${ic("shield")}</span>RiskLens</div><p class="dkind">Cybersecurity risk assessment report</p><h1>${esc(a.org)}</h1><p class="dsub">${esc(a.title)}</p>
   <div class="dscore"><div><b>${a.overall}%</b><span>Official protection score</span></div><div><b>${a.ranking}</b><span>Protection ranking</span></div><div><b>${R.filter(r => r.L * r.I >= 15).length} / ${R.filter(r => r.L * r.I >= 10 && r.L * r.I < 15).length}</b><span>Critical / high risks</span></div></div>
   <table class="dmeta"><tr><td>Assessment</td><td>#${a.id}, ${esc(a.date)}</td></tr><tr><td>Report date</td><td>${today}</td></tr>${a.role ? `<tr><td>Completed by</td><td>${esc(a.role)}</td></tr>` : ""}${o.by ? `<tr><td>Prepared by</td><td>${esc(o.by)}</td></tr>` : ""}<tr><td>Classification</td><td>${esc(o.cls)}</td></tr></table>
   <p class="dfine">Self-assessment produced with RiskLens. Not an audit, certification or legal opinion.</p></section>
  <section class="dtoc"><h2>Contents</h2><ol>${list.map(([k, t]) => `<li><span>${num[k]}.</span> ${t}</li>`).join("")}</ol></section>
  ${on("summary") ? `<section>${H("summary")}<p class="lead">${esc(a.org)} scored <b>${a.overall}%</b>, ranked <b>${a.ranking}</b>: ${esc(meaning.toLowerCase())}.${p ? ` This is ${a.overall >= p.overall ? "an improvement" : "a decline"} of ${Math.abs(Math.round((a.overall - p.overall) * 10) / 10)} points since the assessment of ${esc(p.date.slice(0, 10))}.` : ""}</p>
    <ul><li>Strongest area: <b>${esc(doms[7].label)}</b> (${doms[7].percent}%). Weakest area: <b>${esc(doms[0].label)}</b> (${doms[0].percent}%).</li>
     <li>${plural(F.length, "weakness", "weaknesses")} found; ${F.filter(f => f.priority === "Critical").length} critical, ${F.filter(f => f.priority === "High").length} high priority.</li>
     <li>Highest risks: ${R.slice(0, 3).map(r => `${esc(r.title)} (${LVL(r)})`).join("; ")}.</li>
     <li>Most valuable next steps: ${F.filter(f => f.x.status !== "Resolved").slice(0, 3).map(f => esc(f.x.description)).join("; ") || "keep current controls and evidence up to date"}.</li></ul></section>` : ""}
  ${on("details") ? `<section>${H("details")}<table class="dtab"><tr><th>Organisation</th><td>${esc(a.org)}</td></tr><tr><th>Assessment</th><td>#${a.id} ${esc(a.title)}, ${esc(a.date)}</td></tr>${a.scope ? `<tr><th>Scope</th><td>${esc(a.scope)}</td></tr>` : ""}${a.role ? `<tr><th>Completed by</th><td>${esc(a.role)}</td></tr>` : ""}
    ${a.profile ? `<tr><th>Business profile</th><td>${(window.RLassess?.PROFILE || []).map(([k, t, op]) => `${esc(t)} ${esc((op.find(x => x[0] === a.profile[k]) || ["", "–"])[1])}`).join("; ")}</td></tr>` : ""}
    <tr><th>Domain weights</th><td>${CK.map(k => `${esc(SHORT[k])} ${a.weights[k]}`).join(" · ")}</td></tr><tr><th>Adjustments</th><td>${a.quizPct !== null && a.quizPct !== undefined ? `Phishing exercise ${a.quizPct}% applied. ` : ""}${a.breach?.count ? `Breach cap applied for ${esc(a.breach.domain)}.` : ""}${(a.quizPct === null || a.quizPct === undefined) && !a.breach?.count ? "None" : ""}</td></tr>
    ${cf ? `<tr><th>Answer certainty</th><td>${cf.certainty}% of answers fairly or fully certain; likely score range ${cf.lo} to ${cf.hi}%</td></tr>` : ""}</table></section>` : ""}
  ${on("position") ? `<section>${H("position")}<table class="dtab"><tr><th>Official score</th><td><b>${a.overall}%</b>${a.uncapped !== a.overall ? ` (${a.uncapped}% before the breach cap)` : ""}</td></tr><tr><th>Ranking</th><td><b>${a.ranking}</b>: ${esc(meaning)}</td></tr><tr><th>Assured score</th><td>${as.overall}% (strong answers without current evidence counted as partial)</td></tr></table>
    <table class="dtab"><tr><th>Ranking</th><th>Score from</th><th>Meaning</th></tr>${[...RULES.bands].map(([m, nm]) => `<tr class="${nm === a.ranking ? "dhl" : ""}"><td>${nm}</td><td>${m}%</td><td>${esc(RULES.meaning[nm][0])}</td></tr>`).join("")}</table></section>` : ""}
  ${on("domains") ? `<section>${H("domains")}${chartImg({type:"bar", data:{labels:CK.map(k => SHORT[k]), datasets:[{label:"Domain score %", data:CK.map(k => a.cats[k].percent), backgroundColor:CK.map(k => a.cats[k].percent >= 70 ? "#10b981" : a.cats[k].percent >= 50 ? "#f59e0b" : "#ef4444")}, ...(p ? [{label:"Previous", data:CK.map(k => p.cats[k].percent), backgroundColor:"#cbd5e1"}] : [])]}, options:{scales:{y:{min:0, max:100}}}})}
    <table class="dtab"><tr><th>Domain</th><th>Weight</th><th>Score</th>${p ? "<th>Change</th>" : ""}<th>Weakest control</th></tr>${CK.map(k => { const w = CATS[k].questions.map(q => q.id).sort((x, y) => a.effective[x] - a.effective[y])[0]; const d = p ? Math.round((a.cats[k].percent - p.cats[k].percent) * 10) / 10 : 0;
     return `<tr><td>${esc(CATS[k].label)}</td><td>${a.weights[k]}</td><td><b>${a.cats[k].percent}%</b></td>${p ? `<td>${d > 0 ? "+" : ""}${d || "–"}</td>` : ""}<td>${a.effective[w] < 3 ? `${esc(QS[w].text)} (${a.effective[w]})` : "all mostly or fully in place"}</td></tr>`; }).join("")}</table></section>` : ""}
  ${on("weak") ? `<section>${H("weak")}${F.length ? `<table class="dtab"><tr><th>Control</th><th>Answer</th><th>Priority</th><th>Why it matters to the business</th></tr>${F.map(f => `<tr><td>${esc(QS[f.q].text)}</td><td>${f.answer} of 4</td><td>${f.priority}</td><td>${esc(f.conseq)}</td></tr>`).join("")}</table>` : "<p>No control was rated below “mostly in place”.</p>"}</section>` : ""}
  ${on("register") ? `<section>${H("register")}<table class="dtab"><tr><th>Ref</th><th>Risk</th><th>L × I</th><th>Level</th><th>Residual</th><th>Treatment</th><th>Owner</th><th>Status</th></tr>${R.map(r => `<tr><td>${r.code}</td><td>${esc(r.title)}</td><td>${r.L} × ${r.I}</td><td>${LVL(r)}</td><td>${window.RLcore.LVL6(r.Lr * r.I)[0]} ${r.Lr * r.I}</td><td>${esc(r.treat)}</td><td>${esc(r.owner) || "–"}</td><td>${esc(r.status)}</td></tr>`).join("")}</table>
    <p class="dfine">Likelihood from scenario protection ratings; impact from KES figures or default judgement; residual assumes open actions are completed.</p></section>` : ""}
  ${on("frameworks") ? `<section>${H("frameworks")}<h3>ISO/IEC 27001:2022 Annex A</h3><table class="dtab"><tr><th>Theme</th><th>Controls assessed</th><th>Average</th><th>At 75% or more</th></tr>${Object.entries(KB.ISO_THEME).map(([t, [nm, tot]]) => { const L = Object.keys(iso).filter(c => c.startsWith("A." + t + ".")); return `<tr><td>A.${t} ${nm}</td><td>${L.length} of ${tot}</td><td>${L.length ? Math.round(L.reduce((s, c) => s + pc(iso[c]), 0) / L.length) + "%" : "–"}</td><td>${L.filter(c => pc(iso[c]) >= 75).length}</td></tr>`; }).join("")}</table>
    <h3>NIST CSF 2.0</h3><table class="dtab"><tr><th>Function</th><th>Score</th><th>Questions</th></tr>${Object.entries(KB.FUNC).map(([f, fn]) => { const qs = IDS.filter(q => QS[q].nist.some(c => c.startsWith(f))); return `<tr><td>${fn} (${f})</td><td>${qs.length ? pc(qs) + "%" : "not assessed"}</td><td>${qs.length}</td></tr>`; }).join("")}</table>
    <p class="dfine">Mapping shows which requirements the answers relate to. It is not a certification or a formal NIST profile.</p></section>` : ""}
  ${on("recs") ? `<section>${H("recs")}${F.filter(f => f.x.status !== "Resolved").slice(0, o.top).map((f, i) => `<div class="drec"><h3>${i + 1}. ${esc(f.x.description)}</h3><table class="dtab"><tr><th>Weakness</th><td>${esc(QS[f.q].text)} Answered ${f.answer} of 4.</td></tr><tr><th>Why it matters</th><td>${esc(f.why)} ${esc(f.conseq)}</td></tr>
    <tr><th>Priority</th><td>${f.priority} (score ${f.ps}): ${esc(f.reasons.join("; "))}</td></tr><tr><th>Expected improvement</th><td>+${f.gain} points</td></tr><tr><th>Timeframe and cost</th><td>${f.bucket[0]} (${f.bucket[1]}), ${f.cost[0]}</td></tr><tr><th>Framework</th><td>${f.iso.map(c => `ISO ${c} ${esc(KB.ISO_T[c] || "")}`).join("; ")}; ${[...f.nist, ...f.sub].map(c => "NIST " + c).join(", ")}</td></tr></table></div>`).join("") || "<p>No open recommendation.</p>"}</section>` : ""}
  ${on("roadmap") ? `<section>${H("roadmap")}<table class="dtab"><tr><th>Phase</th><th>Actions</th><th>Completed</th><th>In progress</th><th>Overdue</th></tr>${KB.BUCKETS.map(([b, d]) => { const L = F.filter(f => f.bucket[0] === b); return `<tr><td>${b} (${d})</td><td>${L.length}</td><td>${L.filter(f => f.status === "Completed").length}</td><td>${L.filter(f => f.status === "In Progress").length}</td><td>${L.filter(f => f.status === "Overdue").length}</td></tr>`; }).join("")}</table>
    <table class="dtab"><tr><th>Action</th><th>Owner</th><th>Target date</th><th>Status</th></tr>${a.actions.map(x => `<tr><td>${esc(x.description)}</td><td>${esc(x.owner) || "–"}</td><td>${esc(x.due || "–")}</td><td>${KB.statusOf(x)}${x.progress && x.status !== "Resolved" ? ` (${x.progress}%)` : ""}</td></tr>`).join("")}</table></section>` : ""}
  ${on("conclusion") ? `<section>${H("conclusion")}<p>${concl}</p></section>` : ""}
  ${on("method") ? `<section>${H("method")}<p>Each of the 32 questions is answered from 0 (not in place) to 4 (fully in place and verified). A domain score is the sum of its four answers as a percentage of 16. The official score is the weighted average of the eight domain scores using the weights in section ${num.details || "2"}, rounded half up to one decimal. Rankings: Platinum 85%+, Gold 70%+, Silver 50%+, Bronze 30%+, otherwise Critical. A confirmed domain breach caps the score at ${RULES.cap}%. The phishing exercise can only lower the email-recognition answer.</p>
    <p>Priority (Critical, High, Medium) follows the answer (0, 1, 2). The priority score orders actions within a level: 40% weakness severity, 20% domain weight, 25% business impact from the attack scenarios the control feeds, 15% urgency (essential control or a broken attack-path stage). The assured score counts strong answers without evidence from the last ${STALE_DAYS} days as partial.</p>
    <p><b>Limitations.</b> Answers are self-reported. The report is decision support for planning and does not certify compliance with ISO/IEC 27001, NIST CSF or the Kenya Data Protection Act.</p></section>` : ""}
  </article>`;
}
const LVL = r => `${window.RLcore.LVL6(r.L * r.I)[0]} ${r.L * r.I}`;
views.studio = function (id) {
  const a = pickA(id); if (!a) return page("Report Studio", "", empty());
  const o = opt();
  page("Report Studio", `A professional assessment report from your stored data · ${a.org}`, `
  <div class="studio"><aside class="stopt no-print"><section class="card"><h2>${ic("file")}Report contents</h2>${SECTIONS.map(([k, t]) => `<label class="check"><input type="checkbox" data-sec="${k}" ${o.sec[k] ? "checked" : ""}> ${t}</label>`).join("")}
    <label>Prepared by<input id="stby" maxlength="80" value="${esc(o.by)}" placeholder="Name or role"></label><label>Classification<select id="stcls">${options(["Confidential", "Internal", "Restricted", "Public"].map(c => [c, c]), o.cls)}</select></label>
    <label>Recommendations to include<select id="sttop">${options([5, 10, 15, 32].map(n => [n, n === 32 ? "All" : "Top " + n]), o.top)}</select></label>
    <label>Assessment<select id="stpick">${options([...store.items].reverse().map(i => [i.id, `#${i.id} ${i.title}`]), a.id)}</select></label>
    <p><button class="btn" id="stprint">${ic("save")} Print or save as PDF</button></p><p><button class="btn ghost" id="stxl">Export everything to Excel</button></p>
    <p class="muted small">In the print window choose “Save as PDF”. Page numbers and the classification appear in the footer.</p></section></aside>
   <div class="stprev" id="stprev">${build(a, o)}</div></div>`);
  const re = () => { save(); $("#stprev").innerHTML = build(a, opt()); };
  $$("[data-sec]").forEach(c => c.onchange = () => { opt().sec[c.dataset.sec] = c.checked; re(); });
  $("#stby").onchange = e => { opt().by = e.target.value.trim().slice(0, 80); re(); }; $("#stcls").onchange = e => { opt().cls = e.target.value; re(); }; $("#sttop").onchange = e => { opt().top = Number(e.target.value); re(); };
  $("#stpick").onchange = e => location.hash = "studio/" + e.target.value;
  $("#stprint").onclick = () => { logEv("Report printed", `#${a.id}`); window.print(); };
  $("#stxl").onclick = () => exportExcel();
};
window.RLreport = {build, SECTIONS};
})();

/* ---------- Excel: recommendations, remediation tracker and gap analysis sheets ---------- */
const xl10 = exportExcel;
exportExcel = function () { const w = XLSX.writeFile, a = latest(), KB = window.RLkb;
  XLSX.writeFile = (book, name) => {
    const sh = (nm, rows) => { let n = nm, i = 2; while (book.SheetNames.includes(n)) n = nm + " " + i++; XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), n); };
    if (a) {
      sh("Recommendations", [["Priority", "Priority score", "Weakness", "Answer (0-4)", "Why it matters", "Possible consequences", "Corrective action", "Evidence it is done", "Expected improvement (points)", "ISO 27001", "NIST CSF", "Roadmap stage", "Cost", "Status"],
        ...KB.findings(a).map(o => [o.priority, o.ps, o.plain, o.answer, o.why, o.conseq, o.fix, o.evidence, o.gain, o.iso.join(", "), [...o.nist, ...o.sub].join(", "), o.bucket[0], o.cost.join(" · "), o.status])]);
      sh("Remediation Tracker", [["Assessment", "Action", "Domain", "Priority", "Status", "Progress %", "Owner", "Target date", "Last update", "Cost (KES)", "Notes"],
        ...store.items.flatMap(i => i.actions.map(x => [`#${i.id} ${i.title}`, x.title, CATS[x.category]?.label || "", x.priority, KB.statusOf(x), window.RLrem.pct(x), x.owner || "", x.due || "", (x.updated || "").slice(0, 10), x.cost || "", x.notes || ""]))]);
      sh("Gap Analysis", [["Domain", "Current %", "Target %", "Gap", "Weighted points", "Maturity tier", "Gap class"],
        ...window.RLanalysis.gaps(a).map(g => [CATS[g.k].label, g.v, g.t, g.g, g.pts, window.RLanalysis.tier(g.v), g.cls])]);
    }
    return w(book, name); };
  try { xl10(); } finally { XLSX.writeFile = w; } };
