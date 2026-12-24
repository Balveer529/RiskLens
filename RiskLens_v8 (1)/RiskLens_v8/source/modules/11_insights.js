
/* ===================== RiskLens: security insights and glossary =====================
   Plain-language explanations tied to this organisation's actual findings, plus a searchable glossary.
   Glossary terms are also explained in place wherever questions are shown. */
(() => {
"use strict";
const KB = window.RLkb, {ic} = window.RLcore;
views.insights = function (id) {
  const a = pickA(id); if (!a) return page("Security Insights", "", empty());
  const F = KB.findings(a).filter(f => f.x.status !== "Resolved").sort((x, y) => y.ps - x.ps).slice(0, 5);
  const strong = IDS.filter(q => a.effective[q] === 4).slice(0, 6), q0 = views.glq || "";
  const gl = Object.entries(KB.GLOSS).filter(([k]) => !/^(VLANs|encrypted|Multi-Factor Authentication)$/.test(k)).sort((x, y) => x[0].localeCompare(y[0])).filter(([k, v]) => !q0 || (k + " " + v).toLowerCase().includes(q0.toLowerCase()));
  page("Security Insights", `What your results mean, in plain language · ${a.org}`, `
  ${toolbar(a, "insights")}
  <section class="card ins-hero"><h2>${ic("bolt")}The short version</h2><p>${esc(a.org)} is at <b>${a.overall}%</b> (${a.ranking}). ${F.length ? `The five weaknesses below matter most for this organisation, judged by how weak they are, how much their domain counts, the attacks they help stop and how urgent they are.` : "No open weakness remains; keep evidence current and re-assess every 90 days."}</p></section>
  ${F.map((f, i) => `<article class="ins"><div class="insn">${i + 1}</div><div><h3>${KB.glossify(QS[f.q].text)}</h3>
    <div class="insg"><div><h4>In plain words</h4><p>${esc(f.plain)}</p></div><div><h4>What could happen</h4><p>${esc(f.conseq)}</p></div>
     <div><h4>A realistic example</h4><p>${esc((SCEN.find(s => s.w[f.q]) || {}).story || f.why)}</p></div><div><h4>What a small business can do</h4><p>${esc(f.fix)}</p><p class="muted small">You will know it is done when you can show: ${esc(f.evidence)}.</p></div></div>
    <p class="small muted">Why this is on the list: ${esc(f.reasons.join("; "))}. Doing it adds +${f.gain} points.</p><p><button class="link" data-control="${f.q}">Control 360</button> · <a href="#recommendations/${a.id}">All recommendations</a></p></div></article>`).join("")}
  ${strong.length ? `<section class="card"><h2>${ic("badge")}What you already do well</h2><ul>${strong.map(q => `<li>${esc(QS[q].text)}</li>`).join("")}</ul><p class="muted small">Keep the proof for these up to date: evidence older than ${STALE_DAYS} days stops counting in the assured score.</p></section>` : ""}
  <section class="card" id="glossary"><div class="head"><h2>${ic("book")}Glossary</h2><input id="glq" placeholder="Search terms" value="${esc(q0)}" style="max-width:240px;margin:0"></div>
   <dl class="gloss">${gl.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("") || '<p class="muted">No term matches.</p>'}</dl></section>`);
  bindPick("insights");
  $("#glq").oninput = e => { views.glq = e.target.value; clearTimeout(views.glt); views.glt = setTimeout(() => { views.insights(a.id); const i = $("#glq"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); document.getElementById("glossary").scrollIntoView(); }, 250); };
};
})();

/* ---------- Method page: prioritisation, recommendations and tracking are documented with the scoring ---------- */
(() => {
const m12 = views.method;
views.method = function () { m12(); $("#content").insertAdjacentHTML("beforeend", `<section class="card"><h2>Prioritisation, recommendations and tracking</h2>
  <h3>Priority level</h3><p>Every control answered 0, 1 or 2 creates an action. Its level is fixed by the answer: 0 Critical, 1 High, 2 Medium. This is unchanged from earlier versions, so results stay comparable.</p>
  <h3>Priority score (0 to 100)</h3><p>Orders actions within a level and explains why: <b>40%</b> weakness severity ((4 − answer) ÷ 4), <b>20%</b> domain weight (relative to the heaviest domain), <b>25%</b> business impact (the highest risk-register impact, 1 to 5, among the attack scenarios the control feeds; 2 of 5 if it feeds none), <b>15%</b> urgency (full if it is one of the five essential controls or part of an attack-path stage below 40%, otherwise half).</p>
  <h3>Timeframes and cost</h3><p>Target dates: Critical 14 days, High 30 days, Medium 60 days for low-effort and 90 days for other actions. These give the roadmap phases Immediate, Short, Medium and Longer term. Cost class uses your own KES estimate when entered (under 20,000 low, under 100,000 moderate, otherwise investment), otherwise the effort rating.</p>
  <h3>Expected improvement</h3><p>The points the official score would gain if that control alone reached “mostly in place” (3 of 4), with all other answers unchanged.</p>
  <h3>Remediation status</h3><p>Pending, In Progress and Completed are stored; Overdue is derived when the target date has passed. Every change is time-stamped in the action's history and the activity log.</p>
  <h3>Data integrity</h3><p>Data Health recalculates every stored assessment from its saved answers and weights and reports any difference. Re-assessing always creates a new record.</p></section>`); };
})();
