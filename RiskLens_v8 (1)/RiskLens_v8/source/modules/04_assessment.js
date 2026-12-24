/* ===================== RiskLens v8: guided assessment =====================
   Business profile with context-aware weighting, one domain per step, answer confidence with a score range,
   live score preview, inline evidence and contradiction checks, previous answers shown when re-assessing.
   The official score formula is unchanged: 32 answers of 0 to 4, weighted by domain. */
(() => {
"use strict";
const {ic, plural} = window.RLcore;
const CONF = [["guess", "Guess"], ["fair", "Fairly sure"], ["proof", "Have proof"]];
const TPL = {retail:"Retail / mobile money", health:"Healthcare clinic", school:"School / college", tech:"Technology start-up", prof:"Professional services", other:"Default (proposal Table 3.4)"};
const PROFILE = [
 ["sector", "What kind of organisation is it?", [["retail", "Shop, retail or mobile money"], ["health", "Clinic or health"], ["school", "School or college"], ["tech", "Tech or online business"], ["prof", "Professional services"], ["other", "Something else"]]],
 ["staff", "How many people use its computers and phones?", [["s", "1 to 9"], ["m", "10 to 49"], ["l", "50 or more"]]],
 ["data", "How much personal data does it hold?", [["little", "Very little"], ["some", "Customer or staff records"], ["sens", "Health, children's or financial data"]]],
 ["pay", "Does it send or receive money electronically?", [["y", "Yes: M-Pesa, bank or card"], ["n", "No, or rarely"]]],
 ["remote", "Do people work remotely or on their own devices?", [["y", "Yes"], ["n", "No"]]],
 ["web", "Does it run a website, online shop or customer portal?", [["y", "Yes"], ["n", "No"]]],
 ["it", "Who looks after IT?", [["in", "Our own staff"], ["out", "An outside company"], ["none", "Nobody in particular"]]]];
const az = {step:0, d:{}, focus:null};
const qsOf = k => CATS[k].questions.map(q => q.id);
const ans = (d, q) => d[q] === undefined || d[q] === "" ? null : Number(d[q]);
const confOf = (d, q) => d["conf_" + q] || (d["has_" + q] ? "proof" : "");

/* ---------- context-aware weighting ---------- */
function suggest(p) {
  const tpl = TPL[p.sector] || TPL.other, w = {...RULES.templates[tpl]}, why = [];
  const bump = (k, n, t) => { w[k] += n; why.push(`${SHORT[k]} +${n}: ${t}`); };
  if (p.data === "sens") { bump("dp", 4, "you hold sensitive personal data"); bump("ac", 2, "access to sensitive data must be tight"); }
  else if (p.data === "some") bump("dp", 2, "you hold customer or staff records");
  if (p.pay === "y") { bump("sa", 3, "payment fraud starts with tricking people"); bump("ac", 2, "payment accounts need strong sign-in"); }
  if (p.remote === "y") { bump("ep", 3, "devices leave the office"); bump("ns", 1, "remote access must be secured"); }
  if (p.web === "y") { bump("pm", 3, "internet-facing software must stay patched"); bump("ns", 1, "it is exposed to the internet"); }
  if (p.it === "out") bump("ac", 1, "an outside company holds admin access");
  if (p.it === "none") { bump("pm", 2, "nobody is assigned to updates"); bump("ir", 1, "nobody is assigned to respond"); }
  if (p.staff === "l") { bump("ir", 2, "more people means more incidents to coordinate"); bump("ps", 1, "more sites and equipment"); }
  const tot = CK.reduce((s, k) => s + w[k], 0); CK.forEach(k => w[k] = Math.round(w[k] * 10000 / tot) / 100);
  return {w, why, tpl};
}
const profileDone = d => PROFILE.every(([k]) => d["p_" + k]);
const profOf = d => Object.fromEntries(PROFILE.map(([k]) => [k, d["p_" + k] || ""]));
function weights(d) {
  if (d.wmode === "manual") { const w = {}; CK.forEach(k => w[k] = Number(d["w_" + k])); if (CK.every(k => w[k] >= 0 && w[k] <= 100) && CK.some(k => w[k] > 0)) return w; }
  if (profileDone(d)) return suggest(profOf(d)).w;
  if (CK.every(k => d["w_" + k] !== undefined && d["w_" + k] !== "")) { const w = {}; CK.forEach(k => w[k] = Number(d["w_" + k])); return w; }
  return {...Object.values(RULES.templates)[0]};
}

/* ---------- live preview with a confidence range ---------- */
function preview(d) {
  const W = weights(d), qp = d.use_quiz && quizResult !== null ? Math.min(4, Math.floor(quizResult * 4 / 100)) : null, cap = d.use_breach && breachResult?.count;
  let n = 0, lo = 0, hi = 0, den = 0, answered = 0; const doms = {};
  CK.forEach(k => { const q = qsOf(k).filter(x => ans(d, x) !== null); answered += q.length; if (!q.length) { doms[k] = null; return; }
    let s = 0, sl = 0, sh = 0; q.forEach(x => { let v = ans(d, x); if (x === "sa_q2" && qp !== null) v = Math.min(v, qp); const c = confOf(d, x), u = c === "guess" ? 1 : c === "fair" ? .5 : c === "proof" ? 0 : .5;
      s += v; sl += Math.max(0, v - u); sh += Math.min(4, v + u); });
    const den4 = 4 * q.length; doms[k] = s * 100 / den4; n += doms[k] * W[k]; lo += sl * 100 / den4 * W[k]; hi += sh * 100 / den4 * W[k]; den += W[k]; });
  const f = v => { const x = den ? Math.round(v / den * 10) / 10 : 0; return cap ? Math.min(x, RULES.cap) : x; };
  const sure = IDS.filter(q => ans(d, q) !== null && ["proof", "fair"].includes(confOf(d, q))).length;
  return {v:f(n), lo:f(lo), hi:f(hi), doms, answered, W, certainty:answered ? Math.round(sure * 100 / answered) : 0, guesses:IDS.filter(q => ans(d, q) !== null && confOf(d, q) === "guess")};
}
const stepWorth = (d, q) => { const W = weights(d), tot = CK.reduce((s, k) => s + W[k], 0) || 1; return Math.round(W[QS[q].category] / tot * 100 / 16 * 10) / 10; };
const prevFor = d => { const org = (d.organisation || "").trim().toLowerCase(); return org ? [...store.items].reverse().find(i => i.org.toLowerCase() === org) : null; };
const contra = d => { const e = {}; IDS.forEach(q => e[q] = ans(d, q) ?? -9); return inconsistencies({effective:e, raw:e}).filter(x => x.qs.length && x.qs.every(q => ans(d, q) !== null)); };

/* ---------- view ---------- */
const STEPS = () => [["profile", "Business"], ...CK.map(k => [k, SHORT[k]]), ["review", "Review"]];
views.assess = function () {
  az.d = draftGet() || {}; if (!(az.step >= 0 && az.step < STEPS().length)) az.step = 0;
  const pv = prevFor(az.d); if (pv?.profile && !profileDone(az.d)) { PROFILE.forEach(([k]) => az.d["p_" + k] = pv.profile[k]); if (CK.every(k => az.d["w_" + k] !== undefined)) az.d.wmode = "manual"; draftSet(az.d); }
  page("New Assessment", "A guided assessment in 10 short steps. Your answers save as you go.", `
  <div class="az"><nav class="azsteps" id="azsteps" aria-label="Assessment steps"></nav>
   <div class="azbody"><div id="azmain" class="azmain"></div><aside id="azside" class="azside" aria-live="polite"></aside></div>
   <div class="azfoot no-print"><button class="btn ghost" id="azback">← Back</button><span id="azprog" class="muted small"></span><button class="btn" id="aznext">Next →</button></div></div>`);
  $("#azback").onclick = () => go(az.step - 1); $("#aznext").onclick = () => az.step === STEPS().length - 1 ? submit() : go(az.step + 1);
  draw();
};
function go(i) { az.last = null; az.step = Math.max(0, Math.min(STEPS().length - 1, i)); draw(); $("#content").scrollIntoView({block:"start"}); window.scrollTo(0, 0); }
function put(k, v) { if (v === null || v === undefined) delete az.d[k]; else az.d[k] = v; draftSet(az.d); }
function draw() { steps(); main(); side(); foot(); }
function steps() {
  const d = az.d; $("#azsteps").innerHTML = STEPS().map(([k, t], i) => { const done = k === "profile" ? !!(d.organisation && profileDone(d)) : k === "review" ? false : qsOf(k).every(q => ans(d, q) !== null), part = CATS[k] && qsOf(k).some(q => ans(d, q) !== null);
    return `<button data-step="${i}" class="${i === az.step ? "on" : ""} ${done ? "done" : part ? "part" : ""}" aria-current="${i === az.step ? "step" : "false"}"><i>${done ? "✓" : i + 1}</i><span>${esc(t)}</span></button>`; }).join("");
  $$("[data-step]").forEach(b => b.onclick = () => go(Number(b.dataset.step)));
}
function foot() { const n = preview(az.d).answered, last = az.step === STEPS().length - 1; $("#azprog").textContent = `${n} of 32 answered · step ${az.step + 1} of ${STEPS().length}`; $("#azback").disabled = az.step === 0; $("#aznext").textContent = last ? "Calculate my score" : "Next →"; $("#aznext").classList.toggle("go", last); }
function main() {
  const [k] = STEPS()[az.step], d = az.d, M = $("#azmain");
  if (k === "profile") return profileStep(M, d);
  if (k === "review") return reviewStep(M, d);
  const p = prevFor(d), sc = RULES.scales;
  M.innerHTML = `<header class="azhead"><span class="eyebrow">Domain ${az.step} of 8 · weight ${Math.round(weights(d)[k] * 10) / 10}</span><h2>${esc(CATS[k].label)}</h2><p class="muted">Answer for what you can show today, not what is planned. Keys: <kbd>0</kbd>–<kbd>4</kbd> to answer, then <kbd>G</kbd> guess, <kbd>F</kbd> fairly sure or <kbd>P</kbd> have proof.</p></header>
   ${CATS[k].questions.map((q, n) => { const v = ans(d, q.id), c = confOf(d, q.id), pv = p?.raw?.[q.id];
    return `<article class="qz ${v !== null ? "answered" : ""}" id="qz_${q.id}" data-qz="${q.id}" tabindex="-1"><header><span class="qn">${k.toUpperCase()} · ${n + 1}</span><h3>${window.RLkb.glossify(q.text)}<small class="plain">${esc(window.RLkb.PLAIN[q.id] || "")}</small></h3>${pv !== undefined ? `<span class="prevc" title="Your answer in #${p.id}">Last time ${pv}</span>` : ""}</header>
     <div class="opts" role="radiogroup" aria-label="${esc(q.text)}">${sc[q.scale].map((t, i) => `<button type="button" role="radio" aria-checked="${v === i}" class="op ${v === i ? "on" : ""} o${i}" data-a="${q.id}" data-v="${i}"><b>${i}</b><span>${esc(t)}</span></button>`).join("")}</div>
     <div class="qmeta"><div class="conf" role="group" aria-label="How sure are you?"><span>How sure?</span>${CONF.map(([ck, ct]) => `<button type="button" data-c="${q.id}" data-cv="${ck}" class="${c === ck ? "on" : ""} c-${ck}" aria-pressed="${c === ck}">${ct}</button>`).join("")}</div>
      <span class="worth" title="How much each step on this question moves the overall score">±${stepWorth(d, q.id)} pts per step</span></div>
     <div class="qhelp"><p><b>Why it matters:</b> ${esc(HELP[q.id][1])}</p><p><b>Proof to look for:</b> ${esc(HELP[q.id][2])}.</p>
      ${c === "proof" ? `<label>Where the proof is kept (optional)<input data-note="${q.id}" maxlength="200" value="${esc(d["note_" + q.id] || "")}" placeholder="e.g. IT folder > Backups > restore-test-2026.pdf"></label>` : ""}</div></article>`; }).join("")}
   <div class="azinline" id="azcontra"></div>`;
  wire(); inlineContra();
}
function wire() {
  $$("[data-a]").forEach(b => b.onclick = () => { const q = b.dataset.a; put(q, b.dataset.v); az.focus = q; az.last = q; refreshQ(q); nextUnanswered(q); });
  $$("[data-c]").forEach(b => b.onclick = () => { const q = b.dataset.c, v = b.dataset.cv, nx = az.focus; put("conf_" + q, v); put("has_" + q, v === "proof"); main(); az.focus = nx && nx !== q && ans(az.d, nx) === null ? nx : q; az.last = q; $("#qz_" + az.focus)?.focus({preventScroll:true}); side(); });
  $$("[data-note]").forEach(i => i.oninput = () => put("note_" + i.dataset.note, i.value.slice(0, 200)));
  $$("[data-qz]").forEach(c => c.addEventListener("focusin", () => az.focus = c.dataset.qz));
}
function refreshQ(q) { const c = $("#qz_" + q), v = ans(az.d, q); c.classList.toggle("answered", v !== null); c.querySelectorAll("[data-a]").forEach(b => { const on = Number(b.dataset.v) === v; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }); side(); steps(); foot(); inlineContra(); }
function nextUnanswered(q) { const L = qsOf(QS[q].category), i = L.indexOf(q), n = L.slice(i + 1).find(x => ans(az.d, x) === null); if (n) { az.focus = n; const el = $("#qz_" + n); el?.focus({preventScroll:true}); el?.scrollIntoView({block:"center", behavior:"smooth"}); } }
function inlineContra() { const el = $("#azcontra"); if (!el) return; const c = contra(az.d); el.innerHTML = c.length ? `<div class="notice"><b>Worth a second look:</b> ${c.map(x => esc(x.t)).join(" ")}</div>` : ""; }
document.addEventListener("keydown", e => {
  if (!$(".az") || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  const q = az.focus && $("#qz_" + az.focus) ? az.focus : $$("[data-qz]").find(c => ans(az.d, c.dataset.qz) === null)?.dataset.qz || az.last; if (!q) return;
  if (/^[0-4]$/.test(e.key)) { e.preventDefault(); $(`[data-a="${q}"][data-v="${e.key}"]`)?.click(); }
  const cm = {g:"guess", f:"fair", p:"proof"}[e.key.toLowerCase()], cq = az.last && $("#qz_" + az.last) ? az.last : q;   /* confidence goes to the question just answered */
  if (cm) { e.preventDefault(); $(`[data-c="${cq}"][data-cv="${cm}"]`)?.click(); }
});
function profileStep(M, d) {
  const s = profileDone(d) ? suggest(profOf(d)) : null, W = weights(d);
  M.innerHTML = `<header class="azhead"><span class="eyebrow">Step 1 · About the business</span><h2>Who is being assessed?</h2><p class="muted">The answers below tune how much each domain counts, so the score reflects what matters for this kind of organisation.</p></header>
   <section class="azcard"><div class="fields2">
    <label>Organisation name *<input data-f="organisation" maxlength="100" value="${esc(d.organisation || "")}"></label><label>Assessment title<input data-f="title" maxlength="120" value="${esc(d.title || "")}" placeholder="e.g. Q1 2027 review"></label>
    <label>Completed by (job role, not a name)<input data-f="role" maxlength="80" value="${esc(d.role || "")}" placeholder="IT administrator"></label><label>Systems and sites covered<input data-f="scope" maxlength="200" value="${esc(d.scope || "")}" placeholder="Head office: laptops, email, point of sale"></label>
    <label class="wide">Notes (no personal data)<textarea data-f="notes" maxlength="2000" rows="2">${esc(d.notes || "")}</textarea></label></div>
    ${prevFor(d) ? `<p class="small okc">Found ${esc(prevFor(d).org)}'s last assessment (#${prevFor(d).id}): each question will show your previous answer.</p>` : ""}</section>
   <section class="azcard"><h3>Business profile</h3><div class="prof">${PROFILE.map(([k, t, o]) => `<div class="pq"><b>${esc(t)}</b><div class="segc">${o.map(([v, l]) => `<button type="button" data-p="${k}" data-pv="${v}" class="${d["p_" + k] === v ? "on" : ""}">${esc(l)}</button>`).join("")}</div></div>`).join("")}</div></section>
   <section class="azcard"><div class="head"><h3>How much each domain counts</h3><label class="switch small"><input type="checkbox" id="wman" ${d.wmode === "manual" ? "checked" : ""}> Set weights myself</label></div>
    ${d.wmode === "manual" ? `<div class="wgrid8">${CK.map(k => `<label>${esc(SHORT[k])}<input type="number" min="0" max="100" step="0.01" data-w="${k}" value="${esc(d["w_" + k] ?? W[k])}"></label>`).join("")}</div>`
      : `<div class="wbars">${CK.map(k => `<div><span>${esc(SHORT[k])}</span><i style="width:${W[k] * 4}%"></i><b>${W[k]}</b></div>`).join("")}</div>
      <p class="small muted">${s ? `Based on the <b>${esc(s.tpl)}</b> template, adjusted because: ${s.why.length ? s.why.map(esc).join("; ") : "no adjustments needed"}.` : "Answer the profile questions to get weights suited to this organisation."}</p>`}</section>
   ${quizResult !== null || breachResult?.count ? `<section class="azcard">${quizResult !== null ? `<label class="check"><input type="checkbox" data-chk="use_quiz" ${d.use_quiz !== false ? "checked" : ""}> Apply the phishing exercise result (${quizResult}%). It can only lower the "recognising suspicious emails" answer.</label>` : ""}
     ${breachResult?.count ? `<label class="check"><input type="checkbox" data-chk="use_breach" ${d.use_breach !== false ? "checked" : ""}> Apply the breach cap for ${esc(breachResult.domain)}: ranking cannot be above Silver.</label>` : ""}</section>` : ""}`;
  if (quizResult !== null && d.use_quiz === undefined) put("use_quiz", true); if (breachResult?.count && d.use_breach === undefined) put("use_breach", true);
  $$("[data-f]").forEach(i => i.oninput = () => { put(i.dataset.f, i.value); if (i.dataset.f === "organisation") { steps(); side(); } });
  $$("[data-p]").forEach(b => b.onclick = () => { put("p_" + b.dataset.p, b.dataset.pv); if (d.wmode !== "manual" && profileDone(az.d)) { const w = suggest(profOf(az.d)).w; CK.forEach(k => put("w_" + k, String(w[k]))); } main(); side(); steps(); });
  $("#wman").onchange = e => { put("wmode", e.target.checked ? "manual" : "auto"); if (e.target.checked) CK.forEach(k => put("w_" + k, String(W[k]))); main(); side(); };
  $$("[data-w]").forEach(i => i.oninput = () => { put("w_" + i.dataset.w, i.value); side(); });
  $$("[data-chk]").forEach(i => i.onchange = () => { put(i.dataset.chk, i.checked); side(); });
}
function reviewStep(M, d) {
  const P = preview(d), miss = IDS.filter(q => ans(d, q) === null), c = contra(d);
  M.innerHTML = `<header class="azhead"><span class="eyebrow">Final step</span><h2>Review before scoring</h2></header>
   <section class="azcard"><div class="revgrid">${CK.map((k, i) => { const n = qsOf(k).filter(q => ans(d, q) !== null).length; return `<button class="revd ${n === 4 ? "ok" : n ? "part" : ""}" data-step="${i + 1}"><b>${esc(SHORT[k])}</b><span>${n}/4</span></button>`; }).join("")}</div></section>
   ${!d.organisation ? '<div class="notice error">Add the organisation name in step 1.</div>' : ""}
   ${miss.length ? `<section class="azcard"><h3>${plural(miss.length, "question")} still unanswered</h3><ul class="small">${miss.slice(0, 10).map(q => `<li><button class="link" data-jump="${q}">${esc(QS[q].text)}</button></li>`).join("")}</ul></section>` : ""}
   <section class="azcard"><h3>How sure you are</h3><p>Certainty <b>${P.certainty}%</b>: ${plural(P.answered - P.guesses.length, "answer")} you are fairly or fully sure of. Your score is likely between <b>${P.lo}%</b> and <b>${P.hi}%</b>.</p>
    ${P.guesses.length ? `<p class="small muted">Guesses to check before you rely on the result:</p><ul class="small">${P.guesses.map(q => `<li><button class="link" data-jump="${q}">${esc(QS[q].text)}</button> (answered ${d[q]})</li>`).join("")}</ul>` : '<p class="small okc">No answer was marked as a guess.</p>'}</section>
   ${c.length ? `<section class="azcard"><h3>Answers worth a second look</h3><ul class="small">${c.map(x => `<li>${esc(x.t)} ${x.qs.map(q => `<button class="link" data-jump="${q}">${q.toUpperCase().replace("_", " ")}</button>`).join(" ")}</li>`).join("")}</ul></section>` : ""}
   <div id="azerr"></div>`;
  $$("#azmain [data-step]").forEach(b => b.onclick = () => go(Number(b.dataset.step)));
  $$("[data-jump]").forEach(b => b.onclick = () => { const q = b.dataset.jump; az.focus = q; go(CK.indexOf(QS[q].category) + 1); setTimeout(() => { const el = $("#qz_" + q); el?.scrollIntoView({block:"center"}); el?.classList.add("flash"); el?.focus({preventScroll:true}); }, 60); });
}
function side() {
  const d = az.d, P = preview(d), rk = P.answered ? ranking(P.v) : null, W = P.W, p = prevFor(d), ring = P.answered * 100 / 32;
  $("#azside").innerHTML = `<div class="azlive"><span class="eyebrow">Live score preview</span>
   <div class="azring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="t"/><circle cx="60" cy="60" r="52" class="v" stroke-dasharray="${(P.v * 3.267).toFixed(1)} 326.7" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="44" class="p" stroke-dasharray="${(ring * 2.765).toFixed(1)} 276.5" transform="rotate(-90 60 60)"/></svg>
    <div><b>${P.answered ? P.v : "–"}<i>${P.answered ? "%" : ""}</i></b>${rk ? `<em class="badge b-${rk}">${rk}</em>` : '<small class="muted">answer to see it</small>'}</div></div>
   ${P.answered ? `<p class="azrange">Likely <b>${P.lo}–${P.hi}%</b> · certainty ${P.certainty}%</p>` : ""}
   ${p && P.answered ? `<p class="small muted">Last time (#${p.id}): ${p.overall}% ${p.ranking}</p>` : ""}
   <div class="azdoms">${CK.map(k => `<div title="${esc(CATS[k].label)}"><span>${esc(SHORT[k])}</span><i><u style="width:${P.doms[k] ?? 0}%" class="${P.doms[k] === null ? "" : P.doms[k] >= 70 ? "g" : P.doms[k] >= 50 ? "m" : "l"}"></u></i><b>${P.doms[k] === null ? "–" : Math.round(P.doms[k])}</b></div>`).join("")}</div>
   <p class="small muted">${P.answered}/32 answered. Outer ring: score so far. Inner ring: progress.</p></div>`;
}
function submit() {
  const d = az.d, miss = IDS.filter(q => ans(d, q) === null), org = (d.organisation || "").trim(), W = weights(d), err = [];
  if (miss.length) err.push(`${plural(miss.length, "question")} unanswered.`); if (!org) err.push("Enter the organisation name in step 1.");
  if (!(CK.every(k => W[k] >= 0 && W[k] <= 100) && CK.some(k => Math.round(W[k] * 100) > 0))) err.push("Weights must be 0 to 100, with at least one above zero.");
  if (err.length) { if (az.step !== STEPS().length - 1) go(STEPS().length - 1); $("#azerr").innerHTML = err.map(m => `<div class="notice error">${esc(m)}</div>`).join(""); return; }
  const raw = {}, evidence = {}, confidence = {}; IDS.forEach(q => { raw[q] = ans(d, q); const c = confOf(d, q); if (c) confidence[q] = c; const has = c === "proof", note = (d["note_" + q] || "").trim().slice(0, 200); if (has || note) evidence[q] = {has, note, ...(has ? {date:todayD()} : {})}; });
  pending = {role:(d.role || "").trim().slice(0, 80), scope:(d.scope || "").trim().slice(0, 200), evidence, confidence, profile:profileDone(d) ? profOf(d) : null};
  const item = addAssessment(org.slice(0, 100), (d.title || "").trim().slice(0, 120), (d.notes || "").trim().slice(0, 2000), raw, W, d.use_quiz && quizResult !== null ? quizResult : null, d.use_breach && breachResult?.count ? breachResult : null);
  draftClear(); az.step = 0; az.d = {}; location.hash = "report/" + item.id;
}

/* ---------- report, method, Copilot and backups learn about confidence and profile ---------- */
function conf(a) {
  const C = a.confidence; if (!C || !Object.keys(C).length) return null;
  let lo = 0, hi = 0, den = 0; const W = a.weights;
  CK.forEach(k => { let sl = 0, sh = 0; qsOf(k).forEach(q => { const v = a.effective[q], u = C[q] === "guess" ? 1 : C[q] === "fair" ? .5 : C[q] === "proof" ? 0 : .5; sl += Math.max(0, v - u); sh += Math.min(4, v + u); }); lo += sl * 100 / 16 * W[k]; hi += sh * 100 / 16 * W[k]; den += W[k]; });
  const cap = a.breach?.count ? RULES.cap : 100, r = v => Math.min(cap, Math.round(v / den * 10) / 10);
  return {lo:r(lo), hi:r(hi), certainty:Math.round(IDS.filter(q => ["proof", "fair"].includes(C[q])).length * 100 / 32), guesses:IDS.filter(q => C[q] === "guess")};
}
window.RLassess = {conf, suggest, PROFILE};
const rep81 = views.report;
views.report = function (id) {
  rep81(id); const a = byId(id); if (!a) return; const c = conf(a), pf = a.profile;
  const html = (c ? `<section class="card"><h2>${ic("badge")}Answer confidence</h2><div class="hero"><div><strong class="big">${c.certainty}%</strong><small>certainty</small></div><div><strong class="big">${c.lo}–${c.hi}%</strong><small>likely score range</small></div>
     <p>The official score is ${a.overall}%. Guesses count ±1 step and "fairly sure" answers ±½ step, which gives the range. ${c.guesses.length ? `${plural(c.guesses.length, "guess", "guesses")} to verify:` : "No answer was a guess."}</p></div>
     ${c.guesses.length ? `<ul class="small">${c.guesses.map(q => `<li>${esc(QS[q].text)} (answered ${a.raw[q]})</li>`).join("")}</ul>` : ""}</section>` : "")
   + (pf ? `<section class="card"><h2>${ic("user")}Business profile and weighting</h2><p class="small">${PROFILE.map(([k, t, o]) => `${esc(t)} <b>${esc((o.find(x => x[0] === pf[k]) || ["", "–"])[1])}</b>`).join(" · ")}</p><p class="small muted">${esc(suggest(pf).why.join("; ") || "Template weights used without adjustment.")}</p></section>` : "");
  if (html) $$("#content > section.card").at(-1)?.insertAdjacentHTML("beforebegin", html);
};
const meth81 = views.method;
views.method = function () { meth81(); $("#content").insertAdjacentHTML("beforeend", `<section class="card"><h2>Guided assessment method</h2>
  <h3>Context-aware weighting</h3><p>The business profile picks a starting template by sector, then adds points to domains that matter more for that profile: sensitive data (data and backup +4, access +2), electronic payments (awareness +3, access +2), remote work (endpoint +3, network +1), a website or shop (patching +3, network +1), outsourced IT (access +1), no IT owner (patching +2, incident response +1), 50 or more staff (incident response +2, physical +1). Weights are then scaled to total 100. You can always set them yourself.</p>
  <h3>Answer confidence and the score range</h3><p>Each answer can be marked Guess, Fairly sure or Have proof. The official score uses the answers as given. The likely range moves guesses one step down and up, "fairly sure" and unmarked answers half a step, and proven answers not at all, then applies the same weighting. Certainty is the share of answers marked fairly sure or proven. "Have proof" also records the evidence as seen today, which feeds the assured score.</p>
  <h3>Live preview</h3><p>While answering, the preview scores only the questions answered so far in each domain. It becomes the official score when all 32 are answered.</p></section>`); };
window.RLdash?.intents.push((t, a) => { if (!a || !/sure|confiden|certain|guess|range/.test(t)) return null; const c = conf(a);
  return {h:c ? `Certainty <b>${c.certainty}%</b>. The official score is ${a.overall}%, likely between <b>${c.lo}%</b> and <b>${c.hi}%</b>. ${c.guesses.length ? `Check these guesses first: ${c.guesses.slice(0, 3).map(q => esc(QS[q].text)).join("; ")}.` : ""} <a class="cpb" href="#report/${a.id}">Open report</a>` : "This assessment was recorded before confidence ratings existed. Your next assessment will have them."}; });
const rest81 = restore;
restore = function (text) { const n = rest81(text), src = JSON.parse(text), okc = new Set(["guess", "fair", "proof"]);
  (src.items || []).forEach((s, i) => { const it = store.items[i]; if (!it) return; const C = {}; IDS.forEach(q => { if (okc.has(s?.confidence?.[q])) C[q] = s.confidence[q]; }); if (Object.keys(C).length) it.confidence = C;
    if (s?.profile && typeof s.profile === "object") { const P = {}; PROFILE.forEach(([k, , o]) => { if (o.some(x => x[0] === s.profile[k])) P[k] = s.profile[k]; }); if (Object.keys(P).length === PROFILE.length) it.profile = P; } });
  baseSave(); return n; };
})();

