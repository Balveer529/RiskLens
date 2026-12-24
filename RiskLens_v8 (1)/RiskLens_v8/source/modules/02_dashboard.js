/* ===================== RiskLens v8: dashboard layout, Copilot, threat radar, drift, journey =====================
   Customisable dashboard (drag, resize, hide, presets), RiskLens Copilot (an offline assistant that answers
   from your own data), Kenya Threat Radar, Posture Drift Forecast, Maturity Journey, stronger access panel.
   Every number comes from data already in the encrypted store. The official score is never changed. */
(() => {
"use strict";
const {ic, pillars, postureIndex, grade, notices, feedItem, riskList, LVL6, vendors, vTier, vLate, hardening, refreshShell, plural, cur, prefs} = window.RLcore;
const P7 = {spark:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
  radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/>', drift:'<path d="M3 7c3 0 3 4 6 4s3-4 6-4 3 4 6 4M3 17c3 0 3-4 6-4s3 4 6 4 3-4 6-4"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', move:'<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>',
  send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>', x:'<path d="M18 6 6 18M6 6l12 12"/>', layout:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>', coin:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 0 0-5 0c0 3 5 2 5 5a2.5 2.5 0 0 1-5 0M12 5v2M12 17v2"/>'};
const I7 = n => P7[n] ? `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${P7[n]}</svg>` : ic(n);
const r1 = v => Math.round(v * 10) / 10;
const mon = d => new Date(d + "T00:00").toLocaleDateString("en-GB", {month:"short", year:"numeric"});

/* =============== 1. Kenya Threat Radar =============== */
const THREATS = [
 {id:"simswap", n:"SIM swap and mobile-money takeover", s:"SIM swap", w:{ac_q2:3, sa_q2:2, ac_q1:1, ir_q1:1, ir_q4:1},
  look:"A fraudster convinces a mobile network to move your business line to a new SIM, then resets M-Pesa, bank and email logins that trust SMS codes.",
  move:"Use an authenticator app instead of SMS codes where you can, set a SIM PIN, and agree with your bank how large payments are confirmed."},
 {id:"bec", n:"Fake supplier invoice or changed bank details", s:"Invoice fraud", w:{sa_q2:3, ac_q2:3, sa_q1:2, ac_q3:1, ir_q4:1},
  look:"An email that looks like it is from a real supplier or director asks you to pay a new account, often urgently and near month end.",
  move:"Confirm any change of bank or paybill details by phoning a number you already hold, never one in the email."},
 {id:"impers", n:"Fake KRA, bank or courier messages", s:"Impersonation", w:{sa_q1:3, sa_q2:3, ep_q1:1, pm_q2:1},
  look:"Emails and SMS that copy tax, bank or delivery brands to steal logins or install malware through a link or attachment.",
  move:"Teach staff to open the official site or app directly instead of following links, and to report suspicious messages."},
 {id:"ransom", n:"Ransomware", s:"Ransomware", w:{dp_q1:3, dp_q2:3, ep_q1:2, pm_q1:2, ns_q4:2, ac_q2:2, sa_q2:1, pm_q4:1},
  look:"Files and systems are locked and a payment is demanded. It usually starts with a phishing email or exposed remote access.",
  move:"Keep an offline or separate backup and prove it restores. Never leave Remote Desktop open to the internet."},
 {id:"web", n:"Website or online shop break-in", s:"Website attack", w:{pm_q1:3, pm_q2:3, ns_q1:2, pm_q3:1, dp_q1:1, ir_q2:1},
  look:"Out-of-date website software or plugins are used to deface the site, steal customer data or plant scam pages.",
  move:"Update the website platform and plugins monthly, remove unused plugins, and keep a copy of the site off the server."},
 {id:"social", n:"Hijacked WhatsApp Business or social pages", s:"Social account", w:{ac_q2:3, ac_q1:2, sa_q2:2, ac_q4:1},
  look:"Someone tricks staff into sharing a verification code and takes over the business account to scam customers.",
  move:"Turn on two-step verification on WhatsApp and every social page, and limit who holds the admin role."},
 {id:"insider", n:"Insider fraud at the till, payroll or stock", s:"Insider fraud", w:{ac_q3:3, ac_q4:3, ir_q2:2, sa_q3:1, dp_q4:1},
  look:"A trusted person, or someone who left, uses access they should not have to move money, create fake staff or hide stock losses.",
  move:"Remove access on the day people leave and separate who records a payment from who approves it."},
 {id:"theft", n:"Laptop or phone theft", s:"Device theft", w:{ep_q3:3, ep_q4:2, dp_q3:2, ac_q1:1},
  look:"A device is snatched in transit or taken from the office with customer records, email and banking still signed in.",
  move:"Encrypt laptops and phones, set screen locks, and make sure you can lock or wipe them remotely."},
 {id:"power", n:"Power surges, outages and equipment failure", s:"Power and outage", w:{ps_q4:3, ps_q3:2, dp_q1:2, dp_q2:1},
  look:"Outages and surges damage servers, routers and disks, and stop trading for days.",
  move:"Put critical equipment on a UPS with surge protection and keep a tested copy of your data elsewhere."},
 {id:"usb", n:"Infected USB drives and pirated software", s:"USB and pirated software", w:{ep_q1:3, ep_q2:3, pm_q2:1, sa_q3:1},
  look:"Malware arrives on a borrowed flash disk or a cracked copy of accounting or office software.",
  move:"Use licensed software only, scan or block USB drives, and keep antivirus updated on every computer."}];
const thVal = (a, t, ans = a.effective) => { let n = 0, d = 0; for (const [q, w] of Object.entries(t.w)) { n += ans[q] * w; d += 4 * w; } return ratio1(n * 100, d); };
const thWeak = (a, t) => Object.entries(t.w).map(([q, w]) => ({q, w, v:a.effective[q], lost:(4 - a.effective[q]) * w})).filter(x => x.v < 3).sort((x, y) => y.lost - x.lost);
const thRows = a => THREATS.map(t => ({t, v:thVal(a, t), b:band4(thVal(a, t)), weak:thWeak(a, t)}));
views.threats = function (id) {
  const a = pickA(id); if (!a) return page("Kenya Threat Radar", "", empty());
  const rows = thRows(a), worst = [...rows].sort((x, y) => x.v - y.v);
  page("Kenya Threat Radar", `How ready you are for the attacks Kenyan small businesses meet most · ${a.org}`, `
  ${toolbar(a, "threats")}
  <div class="grid two"><section class="card"><div class="head"><h2>${I7("radar")}Readiness by threat</h2><span class="muted">0 to 100</span></div><div class="chart" style="height:360px"><canvas id="thr"></canvas></div></section>
   <section class="card"><div class="head"><h2>${ic("alert")}Least ready</h2><span class="muted">Fix these first</span></div>
    ${worst.slice(0, 4).map(r => `<div class="thrank"><span class="tier ${r.b.c}">${r.v}%</span><div><b>${esc(r.t.n)}</b><small>${esc(r.t.move)}</small></div></div>`).join("")}</section></div>
  <div class="thgrid">${rows.map(r => { const x = r.weak[0], act = x && actionOf(a, x.q), e = {...a.effective}; r.weak.slice(0, 2).forEach(w => e[w.q] = 3); const up = r1(thVal(a, r.t, e) - r.v);
   return `<article class="thc ${r.b.c}"><div class="head"><h3>${esc(r.t.n)}</h3><span class="tier ${r.b.c}">${r.b.t}</span></div>
    <div class="meter4 ${r.b.c}"><i style="width:${r.v}%"></i></div><p class="small"><b>${r.v}%</b> ready${up > 0 ? ` · <span class="okc">+${up} if the two weakest controls reach 3</span>` : ""}</p>
    <p class="small muted"><b>What it looks like:</b> ${esc(r.t.look)}</p><p class="small"><b>First move:</b> ${esc(r.t.move)}</p>
    ${x ? `<p class="small">Weakest control: <button class="link" data-control="${x.q}">${esc(QS[x.q].text)}</button> (${x.v} of 4)${act ? ` · action ${esc(act.status)}` : ""}</p>` : '<p class="small okc">Every related control is mostly or fully in place.</p>'}</article>`; }).join("")}</div>
  <p class="muted small">Each threat is a weighted average of your existing answers, like Attack Scenarios. The threat list and weights are RiskLens judgement for Kenyan small businesses, not statistics.</p>`);
  bindPick("threats");
  const ac = cssVar("--accent");
  chart("thr", {type:"radar", data:{labels:rows.map(r => r.t.s), datasets:[{label:"Readiness", data:rows.map(r => r.v), borderColor:ac, backgroundColor:ac + "30", pointBackgroundColor:rows.map(r => r.v < 35 ? "#ef4444" : r.v < 60 ? "#f59e0b" : "#10b981"), pointRadius:4}]},
    options:{...base, scales:{r:{min:0, max:100, ticks:{display:false, stepSize:25}, grid:{color:cssVar("--line")}, angleLines:{color:cssVar("--line")}, pointLabels:{font:{size:11}}}}}});
};

/* =============== 2. Posture Drift Forecast =============== */
function assuredAt(a, D) {
  const e = {...a.effective}, lapse = [];
  IDS.forEach(q => { if (e[q] >= 3) { const ev = a.evidence?.[q], until = ev?.has ? addDays(evDate(a, q), STALE_DAYS) : null; if (!until || until < D) { e[q] = 2; } } });
  return score(e, a.weights, !!(a.breach && a.breach.count));
}
function routineAt(D) { if (!routineStats().started) return null; return Math.round(ROUTINE.filter(r => { const l = routineLast(r[0]); return l && addDays(l, r[2]) >= D; }).length * 100 / ROUTINE.length); }
function drift(a) {
  const today = todayD(), pts = [];
  for (let i = 0; i <= 12; i++) { const D = addDays(today, i * 30), as = assuredAt(a, D), pl = pillars(a).map(p => ({...p}));
    pl.find(p => p.k === "Evidence").v = as.overall; pl.find(p => p.k === "Routine").v = routineAt(D);
    pts.push({D, as:as.overall, rk:as.ranking, idx:postureIndex(pl)}); }
  const ev = []; IDS.forEach(q => { const x = a.evidence?.[q]; if (a.effective[q] >= 3 && x?.has) { const u = addDays(evDate(a, q), STALE_DAYS); if (u >= today && u <= addDays(today, 365)) ev.push({d:u, t:`Evidence expires: ${KEYNAME[q] || QS[q].text.replace(/\?$/, "")}`, q, h:"#assurance/" + a.id}); } });
  ROUTINE.forEach(r => { const l = routineLast(r[0]); if (l) { const d = addDays(l, r[2]); if (d >= today && d <= addDays(today, 120)) ev.push({d, t:`Routine falls due: ${r[1]}`, h:"#routine"}); } });
  ev.push({d:addDays(a.date.slice(0, 10), 90), t:"Re-assessment due", h:"#assess"});
  const drop = pts.find(p => bandIdx(p.rk) > bandIdx(pts[0].rk));
  return {pts, ev:ev.sort((x, y) => x.d < y.d ? -1 : 1), drop, unproven:IDS.filter(q => a.effective[q] >= 3 && !a.evidence?.[q]?.has).length};
}
const driftChart = (id, d) => { const ac = cssVar("--accent");
  chart(id, {type:"line", data:{labels:d.pts.map(p => mon(p.D)), datasets:[{label:"Assured score", data:d.pts.map(p => p.as), borderColor:ac, backgroundColor:ac + "22", fill:true, tension:.25, pointRadius:2},
    {label:"Posture Index", data:d.pts.map(p => p.idx), borderColor:"#818cf8", borderDash:[5, 4], tension:.25, pointRadius:0}]},
    options:{...base, plugins:{legend:{display:true, position:"bottom"}}, scales:{y:{min:0, max:100, grid:{display:false}}, x:{grid:{display:false}, ticks:{maxRotation:0, autoSkip:true, maxTicksLimit:7}}}}}); };
const driftLine = d => { const a0 = d.pts[0], a12 = d.pts[12], lift = d.unproven ? ` Confirming evidence for the ${plural(d.unproven, "strong answer")} with none would lift it toward <b>${cur()?.overall}%</b>.` : "";
  return (d.drop ? `If nothing is re-confirmed, the assured ranking drops from <b>${a0.rk}</b> to <b>${d.drop.rk}</b> around <b>${mon(d.drop.D)}</b>.` : a12.as < a0.as ? `If nothing is re-confirmed, the assured score slides from <b>${a0.as}%</b> to <b>${a12.as}%</b> over 12 months.` : `Your assured score holds at <b>${a0.as}%</b> for the next 12 months${a0.idx > a12.idx ? ", but routines lapsing pull the Posture Index down" : ""}.`) + lift; };
views.drift = function (id) {
  const a = pickA(id); if (!a) return page("Posture Drift Forecast", "", empty());
  const d = drift(a);
  page("Posture Drift Forecast", `What happens to your protection if nothing is done · ${a.org}`, `
  ${toolbar(a, "drift")}
  <section class="card driftbig"><div class="head"><h2>${I7("drift")}Next 12 months</h2><span class="muted">Assured score and Posture Index</span></div><p class="lead7">${driftLine(d)}</p><div class="chart" style="height:300px"><canvas id="drc"></canvas></div></section>
  <div class="grid two"><section class="card"><div class="head"><h2>${ic("cal")}Keep-alive calendar</h2><span class="muted">${plural(d.ev.length, "date")} in the next year</span></div>
    <ul class="kal">${d.ev.slice(0, 14).map(e => `<li><time>${e.d}</time><a href="${e.h}">${esc(e.t)}</a></li>`).join("") || '<li class="muted">Nothing falls due.</li>'}</ul></section>
   <section class="card"><div class="head"><h2>${ic("badge")}Why it drifts</h2></div><ul class="small">
    <li>Strong answers count fully only while their evidence is less than ${STALE_DAYS} days old. ${d.unproven ? `<b>${plural(d.unproven, "strong answer")}</b> ${d.unproven === 1 ? "has" : "have"} no evidence at all, so ${d.unproven === 1 ? "it" : "they"} already count as 2.` : ""}</li>
    <li>Routine tasks stop counting as on track once their next due date passes.</li><li>Your answers themselves are not changed; this shows how much of today's score you can still prove later.</li></ul>
    <p><a class="btn" href="#assurance/${a.id}">Re-confirm evidence</a> <a class="btn ghost" href="#routine">Routine tasks</a></p></section></div>`);
  bindPick("drift"); driftChart("drc", d);
};

/* =============== 3. Maturity Journey =============== */
const LEVELS = [[0, "Initial", "Security depends on luck and individuals."], [30, "Developing", "Some basics exist but are not consistent."], [50, "Defined", "Core controls are in place and written down."], [70, "Managed", "Controls are checked, evidenced and improved."], [85, "Optimised", "Security is routine, measured and tested."]];
function badges(a) {
  const p = prevOf(a), cov = coverage(a), rs = routineStats(), dv = store.device?.checks, VL = vendors(), dp = dpaScore(), h = hardening();
  return [
   ["First steps", "Record your first assessment", 1, 1],
   ["Climber", "Raise your score between assessments", p && a.overall > p.overall ? 1 : 0, 1],
   ["Locked door", "Multi-factor sign-in mostly in place", Math.min(a.effective.ac_q2, 3), 3],
   ["Safety net", "Backups run and are restore-tested", Math.min(a.effective.dp_q1, 3) + Math.min(a.effective.dp_q2, 3), 6],
   ["Essentials", "All five essential controls at 3 or more", KEYGAPS.filter(q => a.effective[q] >= 3).length, 5],
   ["Proof", "80% of strong answers backed by evidence", cov.strong ? Math.min(cov.backed, Math.ceil(cov.strong * .8)) : 0, cov.strong ? Math.ceil(cov.strong * .8) : 1],
   ["Clockwork", "Every routine task on track", rs.started ? ROUTINE.filter(r => ["ok", "soon"].includes(routineState(r))).length : 0, ROUTINE.length],
   ["Rehearsed", "Incident plan written and tested", Math.min(a.effective.ir_q1, 3) + Math.min(a.effective.ir_q3, 3), 6],
   ["Supply chain", "Three suppliers listed and reviewed", Math.min(VL.filter(v => v.reviewed).length, 3), 3],
   ["Data guardian", "Kenya data protection checklist at 70%", Math.min(dp.v ?? 0, 70), 70],
   ["Clean machine", "Device check with nothing to fix", dv ? (dv.some(c => c.state === "bad") ? 0 : 1) : 0, 1],
   ["Vault keeper", "Access hardening at 80% or more", Math.min(h.v, 80), 80],
   ["Gold standard", "Reach Gold ranking", Math.min(a.overall, 70), 70]].map(([n, d, v, m]) => ({n, d, v, m, got:v >= m, pct:Math.round(Math.min(1, v / m) * 100)}));
}
const levelOf = v => [...LEVELS].reverse().find(l => v >= l[0]);
views.journey = function (id) {
  const a = pickA(id); if (!a) return page("Maturity Journey", "", empty());
  const B = badges(a), got = B.filter(b => b.got).length, L = levelOf(a.overall), li = LEVELS.indexOf(L);
  page("Maturity Journey", `Your progress from first steps to optimised security · ${a.org}`, `
  ${toolbar(a, "journey")}
  <section class="card"><div class="head"><h2>${I7("trophy")}Maturity level</h2><span class="muted">From the official score</span></div>
   <div class="ladder">${LEVELS.map((l, i) => `<div class="${i < li ? "past" : i === li ? "now" : ""}"><b>${i + 1}. ${l[1]}</b><small>${l[0]}%+</small><p>${l[2]}</p></div>`).join("")}</div></section>
  <section class="card"><div class="head"><h2>${ic("badge")}Milestones</h2><span class="muted">${got} of ${B.length} earned</span></div>
   <div class="bgrid">${B.map(b => `<div class="bdg ${b.got ? "got" : ""}"><span class="medal">${b.got ? "★" : Math.round(b.pct) + "%"}</span><b>${esc(b.n)}</b><small>${esc(b.d)}</small><div class="meter"><i style="width:${b.pct}%"></i></div></div>`).join("")}</div></section>`);
  bindPick("journey");
};

/* =============== 4. Dashboard: widgets, layout editor, new cards =============== */
const WDEF = {hero:["Score and Posture Index", 12], pillars:["Six pillars", 12], next:["Do this next", 4], heat:["Risk heat map", 4], paths:["Attack paths", 4], points:["Where your points go", 6], drift:["Drift forecast", 6],
  threats:["Kenya threat radar", 6], journey:["Maturity journey", 6], domains:["Domain performance", 12], essentials:["Essential controls", 12], route:["Fastest route", 6], trend:["Score over time", 6], map:["Control map", 6], changed:["What changed", 6]};
const PRESETS = {
  "Balanced": ["hero", "pillars", "next", "heat", "paths", "points", "drift", "threats", "journey", "domains", "essentials", "route", "trend", "map", "changed"],
  "Executive": ["hero", "pillars", "threats", "drift", "heat", "journey", "trend", "points"],
  "Analyst": ["hero", "next", "points", "map", "domains", "route", "paths", "heat", "changed", "essentials", "threats", "drift", "trend", "pillars", "journey"],
  "Compact": ["hero", "next", "heat", "paths", "route", "trend"]};
window.RLdash = {WDEF, PRESETS, widgets:{}, intents:[], after:[], THREATS, thVal, drift, badges, levelOf, LEVELS};
const layout = () => { const d = prefs().dash ||= {}; d.order ||= PRESETS.Balanced.slice(); d.hide ||= []; d.span ||= {}; Object.keys(WDEF).forEach(k => { if (!d.order.includes(k)) d.order.push(k); }); return d; };
function pointsLost(a) { const W = CK.reduce((s, k) => s + a.weights[k], 0) || 1; return CK.map(k => ({k, lost:a.weights[k] * (100 - a.cats[k].percent) / W, pct:a.cats[k].percent})).sort((x, y) => y.lost - x.lost); }
function newWidgets(a) { const out = newWidgets0(a); Object.entries(window.RLdash.widgets).forEach(([k, f]) => { try { out[k] = f(a); } catch (e) {} }); return out; }
function newWidgets0(a) {
  const pl = pointsLost(a), mx = Math.max(...pl.map(x => x.lost), 1), d = drift(a), th = thRows(a).sort((x, y) => x.v - y.v), B = badges(a), L = levelOf(a.overall), li = LEVELS.indexOf(L);
  return {
   points:`<section class="card"><div class="head"><h2>${I7("coin")}Where your points go</h2><span class="muted">${r1(100 - a.uncapped)} points missing</span></div>
     <div class="stack7"><i style="width:${a.uncapped}%"></i><span>${a.uncapped}% earned</span></div>
     ${pl.map(x => `<button class="pl7" data-domain="${x.k}"><span>${SHORT[x.k]}</span><span class="rail7"><i style="width:${x.lost * 100 / mx}%"></i></span><b>−${r1(x.lost)}</b></button>`).join("")}
     <p class="muted small">Points each domain costs you, after its weight. Fixing the top two recovers ${r1(pl[0].lost + pl[1].lost)} points at most.</p></section>`,
   drift:`<section class="card"><div class="head"><h2>${I7("drift")}Drift forecast</h2><a href="#drift/${a.id}">Details →</a></div><p class="small">${driftLine(d)}</p><div class="chart" style="height:190px"><canvas id="drw"></canvas></div></section>`,
   threats:`<section class="card"><div class="head"><h2>${I7("radar")}Kenya threat radar</h2><a href="#threats/${a.id}">All 10 →</a></div><div class="thmini">
     ${th.slice(0, 5).map(r => `<a href="#threats/${a.id}"><span>${esc(r.t.n)}</span><span class="meter4 ${r.b.c}"><i style="width:${r.v}%"></i></span><b>${r.v}%</b></a>`).join("")}</div><p class="muted small">Least ready first.</p></section>`,
   journey:`<section class="card"><div class="head"><h2>${I7("trophy")}Maturity journey</h2><a href="#journey/${a.id}">Milestones →</a></div>
     <div class="lvl7">${LEVELS.map((l, i) => `<span class="${i <= li ? "on" : ""}" title="${l[1]}">${i + 1}</span>`).join("")}</div><p><b>Level ${li + 1}: ${L[1]}.</b> <span class="muted">${L[2]}</span></p>
     <div class="bmini">${B.map(b => `<span class="${b.got ? "got" : ""}" title="${esc(b.n)}: ${esc(b.d)} (${b.pct}%)">${b.got ? "★" : "☆"}</span>`).join("")}</div><p class="muted small">${B.filter(b => b.got).length} of ${B.length} milestones earned.</p></section>`};
}
function countUp(root) {
  $$(root + " .big6 strong, " + root + " .gauge6 .gn, " + root + " .kp strong, " + root + " .pil text").forEach(el => {
    const tn = [...el.childNodes].find(n => n.nodeType === 3 && /\d/.test(n.nodeValue)); if (!tn) return;
    const m = tn.nodeValue.match(/-?\d+(\.\d+)?/); if (!m) return; const end = parseFloat(m[0]), dec = (m[1] || "").length - (m[1] ? 1 : 0), pre = tn.nodeValue.slice(0, m.index), post = tn.nodeValue.slice(m.index + m[0].length), t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3); tn.nodeValue = pre + (end * e).toFixed(dec) + post; if (k < 1) requestAnimationFrame(f); };
    if (end > 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(f);
  });
}
const dash7 = views.dashboard;
views.dashboard = function () {
  dash7(); const a = cur(); if (!a || !$(".hero6")) return;
  const pick = {hero:$(".hero6"), pillars:$("section.pillars")};
  const trio = $(".grid.three6"); if (trio) [pick.next, pick.heat, pick.paths] = [...trio.children];
  pick.domains = $("#radar6")?.closest("section"); pick.essentials = $(".essentials")?.closest("section"); pick.route = $("section.route"); pick.trend = $("#trend6")?.closest("section");
  pick.map = $(".map")?.closest("section"); pick.changed = pick.map?.nextElementSibling;
  const NW = newWidgets(a), L = layout(), grid = document.createElement("div"); grid.className = "wgrid"; grid.id = "wgrid";
  pick.hero.before(grid);
  L.order.forEach(k => { let el = pick[k]; if (!el && NW[k]) { const t = document.createElement("div"); t.innerHTML = NW[k]; el = t.firstElementChild; } if (!el) return;
    const w = document.createElement("div"); w.className = "w"; w.dataset.w = k; w.dataset.span = L.span[k] || WDEF[k][1]; w.hidden = L.hide.includes(k); w.append(el); grid.append(w); });
  $$("#content > .grid").forEach(g => { if (!g.children.length) g.remove(); });
  $(".toolbar .grow")?.insertAdjacentHTML("afterend", `<button class="btn ghost" id="custom7">${I7("layout")} Customise</button>`);
  grid.insertAdjacentHTML("beforebegin", `<div id="wbar" class="wbar no-print" hidden><b>Customise your dashboard</b><span class="muted small">Drag cards to reorder · S M L to resize · × to hide</span><span class="grow"></span>
    <label>Preset<select id="wpreset"><option value="">Choose…</option>${Object.keys(PRESETS).map(p => `<option>${p}</option>`).join("")}</select></label><span id="wtray"></span><button class="btn" id="wdone">Done</button></div>`);
  if ($("#drw")) driftChart("drw", drift(a));
  $("#custom7").onclick = () => setCustom(true); $("#wdone").onclick = () => setCustom(false);
  $("#wpreset").onchange = e => { if (!e.target.value) return; const d = layout(); d.order = PRESETS[e.target.value].slice(); d.hide = Object.keys(WDEF).filter(k => !d.order.includes(k)); d.span = {}; Object.keys(WDEF).forEach(k => { if (!d.order.includes(k)) d.order.push(k); }); save(); views.dashboard(); setCustom(true); };
  window.RLdash.after.forEach(f => { try { f(a); } catch (e) {} });
  countUp("#content");
};
function setCustom(on) {
  document.body.classList.toggle("custom7", on); $("#wbar").hidden = !on;
  $$("#wgrid .w").forEach(w => { w.draggable = on; w.querySelector(".wctl")?.remove();
    if (on) w.insertAdjacentHTML("afterbegin", `<div class="wctl"><span class="grip">${I7("move")} ${esc(WDEF[w.dataset.w][0])}</span><span>${[["S", 4], ["M", 6], ["L", 12]].map(([t, n]) => `<button data-ws="${n}" class="${String(n) === w.dataset.span ? "on" : ""}">${t}</button>`).join("")}<button data-wh title="Hide">×</button></span></div>`); });
  tray();
}
function tray() { const L = layout(); $("#wtray").innerHTML = L.hide.length ? "Hidden: " + L.hide.map(k => `<button class="chip7" data-wshow="${k}">+ ${esc(WDEF[k][0])}</button>`).join("") : ""; }
const persist = () => { const L = layout(); L.order = $$("#wgrid .w").map(w => w.dataset.w); L.hide = $$("#wgrid .w").filter(w => w.hidden).map(w => w.dataset.w); save(); };
let dragW = null;
document.addEventListener("dragstart", e => { const w = e.target.closest?.(".w"); if (!w || !document.body.classList.contains("custom7")) return; dragW = w; w.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", w.dataset.w); } catch (x) {} });
document.addEventListener("dragover", e => { if (!dragW) return; const t = e.target.closest?.(".w"); if (!t || t === dragW) return; e.preventDefault(); const r = t.getBoundingClientRect(), after = (e.clientY - r.top) / r.height > .5 || (e.clientX - r.left) / r.width > .6 && r.height < 400; t[after ? "after" : "before"](dragW); });
document.addEventListener("dragend", () => { if (!dragW) return; dragW.classList.remove("dragging"); dragW = null; persist(); });
document.addEventListener("click", e => {
  const s = e.target.closest("[data-ws]"); if (s) { const w = s.closest(".w"); w.dataset.span = s.dataset.ws; layout().span[w.dataset.w] = Number(s.dataset.ws); save(); setCustom(true); return; }
  const h = e.target.closest("[data-wh]"); if (h) { h.closest(".w").hidden = true; persist(); tray(); return; }
  const sh = e.target.closest("[data-wshow]"); if (sh) { const w = $(`#wgrid .w[data-w="${sh.dataset.wshow}"]`); if (w) w.hidden = false; persist(); tray(); }
});
/* keyboard alternative to drag: Alt + arrow keys move the focused card */
document.addEventListener("keydown", e => { if (!document.body.classList.contains("custom7") || !e.altKey) return; const w = document.activeElement?.closest?.(".w"); if (!w) return;
  if (e.key === "ArrowUp" || e.key === "ArrowLeft") { w.previousElementSibling?.before(w); e.preventDefault(); persist(); w.querySelector("button")?.focus(); }
  if (e.key === "ArrowDown" || e.key === "ArrowRight") { w.nextElementSibling?.after(w); e.preventDefault(); persist(); w.querySelector("button")?.focus(); } });

/* =============== 5. RiskLens Copilot (offline, rule-based, answers from your data) =============== */
const btn = (t, h) => `<a class="cpb" href="${h}">${esc(t)}</a>`, dbtn = (t, d) => `<button class="cpb" data-cpdo="${d}">${esc(t)}</button>`;
const SCN = {ransom:/ransom|encrypt.*files|locked files/, fraud:/fraud|phish|payment|invoice|scam/, device:/laptop|stolen|lost device|phone theft|theft/, insider:/insider|employee|staff misuse|leaver/, hack:/hack|website|internet.facing|server|break.?in/, outage:/outage|power|fire|flood|disaster/};
const CHIPS0 = ["What should I fix first?", "How do I reach the next ranking?", "Am I ready for ransomware?", "What if I had KES 100,000?", "What will happen if I do nothing?", "Which suppliers worry you?"];
function answer(text) {
  const t = text.toLowerCase().trim(), a = cur(), today = todayD();
  for (const f of window.RLdash.intents) { const r = f(t, a); if (r) return r; }
  if (!a && !/help|hello|hi\b|lock|theme|dark|light/.test(t)) return {h:`There is no assessment yet, so I have nothing to read. ${btn("Start an assessment", "#assess")} ${dbtn("Load sample data", "sample")}`};
  if (/^(hi|hello|hey|habari|jambo)\b|help|what can you/.test(t)) return {h:`I read your own RiskLens data on this computer and answer with fixed rules, so nothing leaves this machine. Ask me about your score, what to fix first, a threat such as ransomware or SIM swap, your budget, suppliers, compliance, evidence or what happens if nothing changes.`, c:CHIPS0};
  if (/\block\b/.test(t)) return {h:"Locking now.", run:() => lockNow()};
  if (/dark|light|theme/.test(t)) return {h:"Switched the theme.", run:() => $("#theme").click()};
  const kes7 = t.match(/(?:kes|ksh|shillings?)?\s*([\d,.]+)\s*(k|m|thousand|million)?/);
  if (/budget|afford|spend|money|kes|ksh|shilling|cost/.test(t)) {
    let n = (kes7 ? numIn(kes7[1]) * ({k:1e3, thousand:1e3, m:1e6, million:1e6}[kes7[2]] || 1) : 0) || numIn(store.budget);
    if (!n) return {h:`Tell me an amount, for example “what if I had KES 150,000?”. I use the costs you entered per action. ${btn("Enter costs", "#budget/" + a.id)}`};
    const o = optimise(a, n);
    if (!o.items.length) return {h:`No action has a cost yet, so I cannot plan spending. Add your own estimates in the Budget Optimiser first. ${btn("Budget Optimiser", "#budget/" + a.id)}`};
    return {h:`With <b>${kes(n)}</b> the best combination is ${plural(o.pick.length, "action")} costing ${kes(o.spent)}, taking you from <b>${a.overall}%</b> to about <b>${o.r.overall}%</b> (${o.r.ranking}).<ul>${o.pick.slice(0, 5).map(i => `<li>${esc(i.x.description)} <small>${kes(i.cost)} · +${i.g}</small></li>`).join("")}</ul>${btn("Open Budget Optimiser", "#budget/" + a.id)}`};
  }
  if (/sim.?swap|m.?pesa|mobile money|whatsapp|kra|usb|pirat|invoice|social/.test(t)) { const th = THREATS.find(x => new RegExp(x.s.split(" ")[0], "i").test(t) || (x.id === "simswap" && /sim|m.?pesa|mobile money/.test(t)) || (x.id === "social" && /whatsapp|social/.test(t)) || (x.id === "impers" && /kra/.test(t)) || (x.id === "usb" && /usb|pirat/.test(t)) || (x.id === "bec" && /invoice/.test(t)));
    if (th) { const v = thVal(a, th), w = thWeak(a, th)[0]; return {h:`<b>${esc(th.n)}</b>: you are <b>${v}%</b> ready (${band4(v).t.toLowerCase()}). ${esc(th.look)}<br><b>First move:</b> ${esc(th.move)}${w ? `<br>Your weakest related control: ${esc(QS[w.q].text)} (${w.v} of 4).` : ""} ${btn("Threat Radar", "#threats/" + a.id)}`}; } }
  for (const [id, re] of Object.entries(SCN)) if (re.test(t) && /ready|risk|protect|safe|happen|chance|exposed|how|am i|what about|\?/.test(t + "?")) {
    const s = SCEN.find(x => x.id === id), v = scen(a, s), c = chainRows(a).find(r => r.c.id === id), stop = c.st.findIndex(x => x.v >= 65), ex = exposure(a).rows.find(r => r.s.id === id), dr = drivers(a, s).slice(0, 2);
    return {h:`<b>${esc(s.name)}</b>: protection <b>${v}%</b> (${band4(v).t.toLowerCase()}). In the attack path it is ${stop < 0 ? '<b class="badc">not stopped at any stage</b>' : `stopped at “${esc(c.st[stop].n)}”`}. ${ex?.imp > 0 ? `If it gets through it could cost about <b>${kes(ex.imp)}</b>.` : ""}${dr.length ? `<br>Biggest gaps: ${dr.map(x => esc(QS[x.q].text)).join("; ")}.` : ""}<br>${btn("Simulate it", "#simulate/" + id)} ${btn("Scenario details", "#scenarios/" + a.id)}`};
  }
  if (/first|priorit|urgent|what should|to.?do|next step|focus/.test(t)) { const N = notices().slice(0, 4); return {h:N.length ? `Most urgent first:<ol>${N.map(n => `<li><a href="${n.h}">${esc(n.t)}</a>${n.d ? ` <small>${esc(n.d)}</small>` : ""}</li>`).join("")}</ol>` : "Nothing urgent right now. Keep evidence current and re-assess in 90 days.", c:["How do I reach the next ranking?", "What will happen if I do nothing?"]}; }
  if (/gold|platinum|silver|bronze|rank|improve|raise|increase|better score|level up/.test(t)) { const r = route2next(a);
    if (!r.next) return {h:"You are at the top ranking. Keep evidence current and run the routine tasks."};
    return {h:`You need <b>${r1(r.next[0] - a.overall)} more points</b> for ${r.next[1]}. ${r.reachable ? `Doing these ${plural(r.steps.length, "action")} gets you to about ${r.end}%:` : "Open actions alone will not get there, but these help most:"}<ol>${r.steps.slice(0, 5).map(x => `<li>${esc(x.description)} <small>+${x.g} · ${EFFORT[x.e]}</small></li>`).join("")}</ol>${btn("Open the roadmap", "#roadmap/" + a.id)}`}; }
  if (/score|stand|posture|how (am i|are we) doing|rating|ranking|overall/.test(t)) { const pl = pillars(a), idx = postureIndex(pl), p = prevOf(a);
    return {h:`Official score <b>${a.overall}%</b> (${a.ranking}). Posture Index <b>${idx}</b>, grade ${grade(idx)}. ${p ? `That is ${a.overall >= p.overall ? "up" : "down"} ${r1(Math.abs(a.overall - p.overall))} points since #${p.id}.` : ""} Weakest pillar: <b>${esc([...pl].filter(x => x.v !== null).sort((x, y) => x.v - y.v)[0].k)}</b>.`, c:["How do I reach the next ranking?", "Where do my points go?"]}; }
  if (/points go|losing|lost points|why.*low|weakest|domain/.test(t)) { const pl = pointsLost(a); return {h:`Your biggest point losses: <ol>${pl.slice(0, 3).map(x => `<li>${esc(CATS[x.k].label)}: −${r1(x.lost)} (scores ${x.pct}%)</li>`).join("")}</ol>`}; }
  if (/nothing|future|drift|decay|later|next year|forecast/.test(t)) { const d = drift(a); return {h:`${driftLine(d)} The next date that matters: <b>${d.ev[0] ? esc(d.ev[0].t) + " on " + d.ev[0].d : "none"}</b>. ${btn("Drift forecast", "#drift/" + a.id)}`}; }
  if (/overdue|late|behind|past due/.test(t)) { const o = a.actions.filter(x => x.status !== "Resolved" && x.due && x.due < today); return {h:o.length ? `${plural(o.length, "action")} past due:<ul>${o.slice(0, 6).map(x => `<li>${esc(x.description)} <small>${x.priority} · due ${x.due}</small></li>`).join("")}</ul>${btn("Action Centre", "#actions")}` : "Nothing is past due. Well done."}; }
  if (/risk|heat|register/.test(t)) { const R = riskList(a).sort((x, y) => y.L * y.I - x.L * x.I).slice(0, 3); return {h:`Top risks:<ol>${R.map(r => `<li>${esc(r.title)}: ${LVL6(r.L * r.I)[0]} (${r.L * r.I}), ${r.treat.toLowerCase()}${r.owner ? `, owner ${esc(r.owner)}` : ", no owner yet"}</li>`).join("")}</ol>${btn("Risk Register", "#risks/" + a.id)}`}; }
  if (/supplier|vendor|third.?part|contractor/.test(t)) { const VL = vendors(); if (!VL.length) return {h:`You have not listed any suppliers. Start with email, accounting, payroll, website and IT support. ${btn("Supplier Risk", "#vendors")}`};
    const hi = VL.filter(v => vTier(v).risk === "High"); return {h:`${plural(VL.length, "supplier")} listed, <b>${hi.length} high risk</b>${hi.length ? `: ${hi.map(v => esc(v.name)).join(", ")}` : ""}. ${VL.filter(vLate).length} review(s) due. ${btn("Supplier Risk", "#vendors")}`}; }
  if (/complian|dpa|data protection|odpc|law|legal|register with/.test(t)) { const d = dpaScore(); return {h:`Kenya data protection readiness: <b>${d.v === null ? "not started" : d.v + "% (" + d.label + ")"}</b>, ${d.done} of ${DPA.length} questions answered. ${btn("Open the checklist", "#dpa")} <br><small class="muted">Not legal advice.</small>`}; }
  if (/incident|breach|hacked|attacked|ransom note|help now|emergency/.test(t)) { const o = openIncs(); return {h:o.length ? `${plural(o.length, "open incident")}. ${o.map(i => `${btn(i.title || PLAYS[i.type].name, "#respond/" + i.id)}`).join(" ")}` : `If something is happening now: if money is moving, call your bank or mobile-money provider first. Then start a response checklist, which also runs the 72-hour clock for personal data. ${btn("Start incident response", "#respond")}`}; }
  if (/evidence|proof|assured|audit/.test(t)) { const as = assured(a); return {h:`Assured score <b>${as.overall}%</b> against reported ${a.overall}%. ${plural(as.down.length, "strong answer")} lack current evidence${as.down.length ? `: ${as.down.slice(0, 4).map(x => esc(KEYNAME[x.q] || x.q.toUpperCase())).join(", ")}` : ""}. ${btn("Evidence and Assurance", "#assurance/" + a.id)}`}; }
  if (/device|computer|antivirus|defender|firewall|bitlocker/.test(t)) { const d = store.device; return {h:d?.checks ? `Last device check ${esc(d.when)}: ${d.checks.filter(c => c.state === "bad").length} to fix, ${d.checks.filter(c => c.state === "warn").length} to check. ${btn("Device Protection", "#device")}` : `This computer has not been checked yet. Start RiskLens with run.bat, then run the check. ${btn("Device Protection", "#device")}`}; }
  if (/change|progress|compare|since last/.test(t)) { const p = prevOf(a); return {h:p ? `Since #${p.id}: ${a.overall >= p.overall ? "+" : ""}${r1(a.overall - p.overall)} points, ${IDS.filter(q => a.effective[q] > p.effective[q]).length} controls better and ${IDS.filter(q => a.effective[q] < p.effective[q]).length} worse. ${btn("Compare", `#compare/${p.id},${a.id}`)}` : "Run a second assessment and I can tell you what changed."}; }
  /* fallback: search controls and pages */
  const words = t.split(/\W+/).filter(w => w.length > 3);
  const hitsQ = IDS.map(q => ({q, s:words.filter(w => QS[q].text.toLowerCase().includes(w)).length})).filter(x => x.s).sort((x, y) => y.s - x.s).slice(0, 3);
  const hitsP = $$("nav a[href]").map(l => ({l, s:words.filter(w => l.textContent.toLowerCase().includes(w)).length})).filter(x => x.s).slice(0, 3);
  if (hitsQ.length || hitsP.length) return {h:`Here is what I found:${hitsQ.length ? `<ul>${hitsQ.map(x => `<li>${esc(QS[x.q].text)}: you answered <b>${a.effective[x.q]} of 4</b> (${STATE[a.effective[x.q]]}). <small>${esc(HELP[x.q][1])}</small></li>`).join("")}</ul>` : ""}${hitsP.map(x => btn(x.l.textContent.replace("NEW", "").trim(), x.l.getAttribute("href"))).join(" ")}`};
  return {h:"I did not understand that. Try one of these:", c:CHIPS0};
}
function buildCopilot() {
  if ($("#copilot")) return;
  document.body.insertAdjacentHTML("beforeend", `<aside id="copilot" class="no-print" aria-label="RiskLens Copilot" hidden><header><span class="cplogo">${I7("spark")}</span><div><b>RiskLens Copilot</b><small>Answers from your data · offline</small></div><button id="cpx" aria-label="Close">${I7("x")}</button></header>
   <div id="cplog" aria-live="polite"></div><div id="cpchips"></div><form id="cpf"><input id="cpin" placeholder="Ask about your security…" autocomplete="off" maxlength="200"><button aria-label="Send">${I7("send")}</button></form></aside>`);
  $("#cpx").onclick = () => toggleCp(false);
  $("#cpf").onsubmit = e => { e.preventDefault(); const v = $("#cpin").value.trim(); if (v) ask(v); $("#cpin").value = ""; };
  $("#copilot").addEventListener("click", e => { const c = e.target.closest("[data-chip]"); if (c) ask(c.dataset.chip); const d = e.target.closest("[data-cpdo]"); if (d && d.dataset.cpdo === "sample") { loadSample(); route(); } });
}
function say7(html, who) { const L = $("#cplog"); L.insertAdjacentHTML("beforeend", `<div class="msg ${who}">${html}</div>`); L.scrollTop = L.scrollHeight; }
function chips(list) { $("#cpchips").innerHTML = (list || []).map(c => `<button data-chip="${esc(c)}">${esc(c)}</button>`).join(""); }
function ask(q) { say7(esc(q), "me"); let r; try { r = answer(q); } catch (e) { r = {h:"Something went wrong reading that part of your data."}; } setTimeout(() => { say7(r.h, "bot"); chips(r.c || CHIPS0.filter(c => c !== q).slice(0, 3)); r.run?.(); }, 160); }
function toggleCp(on) {
  buildCopilot(); const C = $("#copilot"); on = on ?? C.hidden; C.hidden = !on; document.body.classList.toggle("cpopen", on);
  if (on && !$("#cplog").children.length) { const a = cur(); say7(a ? `Hello. ${a.org} is at <b>${a.overall}%</b> (${a.ranking}) with ${plural(notices().filter(n => n.s <= 1).length, "item")} needing attention. What would you like to know?` : "Hello. Run an assessment and I can answer questions about it.", "bot"); chips(CHIPS0); }
  if (on) $("#cpin").focus();
}
document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j" && dek) { e.preventDefault(); toggleCp(); } });
const lk7 = lockNow; lockNow = async function (n) { if ($("#copilot")) { $("#cplog").innerHTML = ""; toggleCp(false); } return lk7(n); };
document.addEventListener("click", e => { if (e.target.closest("#copilot a[href]") && innerWidth < 900) toggleCp(false); });

/* =============== 6. Shell additions: nav links, top-bar button =============== */
function shell7() {
  const add = (grp, h, t, icon, after) => { if ($(`.side a[data-nav="${h}"]`)) return; const g = $(`.side [data-grp="${grp}"]`)?.nextElementSibling; if (!g) return;
    const html = `<a href="#${h}" data-nav="${h}">${I7(icon)}<span>${t}</span><em class="nb new" data-new>NEW</em></a>`, ref = after && g.querySelector(`[data-nav="${after}"]`); ref ? ref.insertAdjacentHTML("afterend", html) : g.insertAdjacentHTML("beforeend", html); };
  add("Overview", "drift", "Drift Forecast", "drift", "risks"); add("Overview", "journey", "Maturity Journey", "trophy", "drift"); add("Resilience", "threats", "Kenya Threat Radar", "radar", "simulate");
  const tb = $(".tb6"); if (tb && !$("#cpbtn")) { tb.insertAdjacentHTML("afterbegin", `<button id="cpbtn" class="cpbtn" title="RiskLens Copilot (Ctrl J)">${I7("spark")}<span class="lbl">Copilot</span></button>`); $("#cpbtn").onclick = () => toggleCp(); }
}
const page7 = page; page = function (...x) { page7(...x); shell7(); };
shell7();

$(".side .brand small") && ($(".side .brand small").textContent = "Cyber posture · v8");
$(".side .foot small") && ($(".side .foot small").textContent = "Version 8 · Encrypted on this computer. A self-assessment, not an audit or certification.");

/* =============== 7. Access panel: strength meter, lockout ring, security tips =============== */
const TIPS = ["Never share a one-time code, even with someone who says they are from your bank or Safaricom.", "Phone a supplier on a number you already have before paying new bank details.",
 "A backup you have never restored is a hope, not a backup.", "Remove a leaver's access on their last day, not at the end of the month.", "Turn on two-step verification on WhatsApp Business and every social page.",
 "Keep one copy of your backups disconnected from the network.", "Update the website and its plugins at least monthly.", "Lock your screen every time you leave your desk: Windows key + L."];
function meter7(inp) { if (!inp || inp.dataset.m7) return; inp.dataset.m7 = 1; const host = inp.closest(".pwwrap") || inp; host.insertAdjacentHTML("afterend", '<div class="sbar7" aria-hidden="true"><i></i></div>');
  const bar = host.nextElementSibling.firstElementChild; inp.addEventListener("input", () => { const v = inp.value, s = v ? strength(v) : {bits:0}; const pct = Math.min(100, s.bits / 90 * 100); bar.style.width = pct + "%"; bar.style.background = s.bits < 40 ? "#ef4444" : s.bits < 60 ? "#f59e0b" : s.bits < 80 ? "#22c55e" : "#2dd4bf"; }); }
const lui7 = lockUI; lockUI = function (html) { lui7(html); meter7($("#p1")); meter7($("#np"));
  if ($("#login") && !$("#lock .tip7")) $("#lock .box").insertAdjacentHTML("beforeend", `<p class="tip7"><b>Security tip</b> ${esc(TIPS[Math.floor(Date.now() / 864e5) % TIPS.length])}</p>`); };
const sec7 = views.security; views.security = function () { sec7(); meter7($("#n1")); };
if (!$("#lock")?.hidden) { meter7($("#p1")); if ($("#login") && !$("#lock .tip7")) $("#lock .box").insertAdjacentHTML("beforeend", `<p class="tip7"><b>Security tip</b> ${esc(TIPS[Math.floor(Date.now() / 864e5) % TIPS.length])}</p>`); }

/* =============== 8. Brief and Excel know the new analysis =============== */
const brief7 = views.brief;
views.brief = function (id) { brief7(id); const a = pickA(id); if (!a) return; const th = thRows(a).sort((x, y) => x.v - y.v).slice(0, 3), d = drift(a), L = levelOf(a.overall);
  $("#content").insertAdjacentHTML("beforeend", `<section class="card"><h2>Threat readiness and outlook</h2><p>Maturity level <b>${LEVELS.indexOf(L) + 1} of 5 (${L[1]})</b>. Least ready for: ${th.map(r => `${esc(r.t.n)} (${r.v}%)`).join("; ")}.</p><p>${driftLine(d)}</p></section>`); };
const xl7 = exportExcel;
exportExcel = function () { const w = XLSX.writeFile, a = latest();
  XLSX.writeFile = (book, name) => { if (a) { XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Threat", "Readiness %", "Band", "Weakest control", "First move"], ...thRows(a).map(r => [r.t.n, r.v, r.b.t, r.weak[0] ? QS[r.weak[0].q].text : "", r.t.move])]), "Threat Radar");
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Date", "Assured score %", "Assured ranking", "Posture Index"], ...drift(a).pts.map(p => [p.D, p.as, p.rk, p.idx])]), "Drift Forecast"); }
    return w(book, name); };
  try { xl7(); } finally { XLSX.writeFile = w; } };
const restore7 = restore;
restore = function (text) { const keep = store.prefs?.dash, n = restore7(text), src = JSON.parse(text), d = src.prefs?.dash, ok = k => Object.prototype.hasOwnProperty.call(WDEF, k);
  const dash = d && Array.isArray(d.order) ? {order:d.order.filter(ok).slice(0, 30), hide:(Array.isArray(d.hide) ? d.hide : []).filter(ok), span:{}} : keep;
  if (dash && d?.span) Object.entries(d.span).forEach(([k, v]) => { if (ok(k) && [4, 6, 12].includes(Number(v))) dash.span[k] = Number(v); });
  if (dash) { store.prefs ||= {}; store.prefs.dash = dash; } baseSave(); return n; };
})();

