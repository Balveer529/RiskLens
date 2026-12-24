
/* ===================== RiskLens: knowledge base and prioritisation =====================
   Plain-language wording, business consequences, framework titles, CSF 2.0 subcategory references,
   a glossary, and the explainable priority model used by recommendations, the tracker and reports.
   Nothing here changes the official score. */
(() => {
"use strict";
/* ISO/IEC 27001:2022 Annex A titles for every control the question set references */
const ISO_T = {"A.5.1":"Policies for information security", "A.5.5":"Contact with authorities", "A.5.9":"Inventory of information and other associated assets",
 "A.5.10":"Acceptable use of information and other associated assets", "A.5.12":"Classification of information", "A.5.13":"Labelling of information", "A.5.15":"Access control",
 "A.5.17":"Authentication information", "A.5.18":"Access rights", "A.5.24":"Information security incident management planning and preparation",
 "A.5.26":"Response to information security incidents", "A.5.27":"Learning from information security incidents", "A.5.29":"Information security during disruption",
 "A.5.30":"ICT readiness for business continuity", "A.6.2":"Terms and conditions of employment", "A.6.3":"Information security awareness, education and training",
 "A.6.5":"Responsibilities after termination or change of employment", "A.6.7":"Remote working", "A.6.8":"Information security event reporting",
 "A.7.1":"Physical security perimeters", "A.7.2":"Physical entry", "A.7.5":"Protecting against physical and environmental threats", "A.7.10":"Storage media",
 "A.7.11":"Supporting utilities", "A.8.1":"User endpoint devices", "A.8.2":"Privileged access rights", "A.8.5":"Secure authentication", "A.8.7":"Protection against malware",
 "A.8.8":"Management of technical vulnerabilities", "A.8.13":"Information backup", "A.8.15":"Logging", "A.8.16":"Monitoring activities",
 "A.8.19":"Installation of software on operational systems", "A.8.20":"Networks security", "A.8.21":"Security of network services", "A.8.22":"Segregation of networks", "A.8.24":"Use of cryptography"};
const ISO_THEME = {5:["Organizational controls", 37], 6:["People controls", 8], 7:["Physical controls", 14], 8:["Technological controls", 34]};
/* NIST CSF 2.0 category names */
const NIST_T = {"GV.PO":"Policy", "ID.AM":"Asset Management", "ID.IM":"Improvement", "PR.AA":"Identity Management, Authentication, and Access Control", "PR.AT":"Awareness and Training",
 "PR.DS":"Data Security", "PR.IR":"Technology Infrastructure Resilience", "PR.PS":"Platform Security", "DE.CM":"Continuous Monitoring", "RS.MA":"Incident Management",
 "RS.CO":"Incident Response Reporting and Communication", "RC.RP":"Incident Recovery Plan Execution"};
/* CSF 2.0 subcategories that relate most closely to each question (supplementary; the official mapping stays at category level) */
const NIST_SUB = {ac_q1:["PR.AA-01"], ac_q2:["PR.AA-03"], ac_q3:["PR.AA-05"], ac_q4:["PR.AA-01", "PR.AA-05"], ns_q1:["PR.IR-01"], ns_q2:["PR.IR-01"], ns_q3:["PR.IR-01"],
 ns_q4:["PR.AA-03", "PR.IR-01"], ep_q1:["DE.CM-09"], ep_q2:[], ep_q3:["PR.DS-01"], ep_q4:[], dp_q1:["PR.DS-11"], dp_q2:["PR.DS-11", "RC.RP-03"], dp_q3:["PR.DS-01", "PR.DS-02"],
 dp_q4:["ID.AM-05"], pm_q1:["PR.PS-02"], pm_q2:["PR.PS-02"], pm_q3:["ID.AM-01", "ID.AM-02"], pm_q4:["ID.AM-08", "PR.PS-03"], sa_q1:["PR.AT-01"], sa_q2:["PR.AT-01"],
 sa_q3:["GV.PO-01"], sa_q4:["PR.AT-01"], ir_q1:["RS.MA-01", "ID.IM-04"], ir_q2:["DE.CM-01", "DE.CM-09"], ir_q3:["ID.IM-02", "ID.IM-04"], ir_q4:["RS.CO-02", "RS.CO-03"],
 ps_q1:["PR.AA-06"], ps_q2:["PR.AA-06"], ps_q3:["RC.RP-01", "ID.IM-04"], ps_q4:["PR.IR-02"]};
const FUNC = {GV:"Govern", ID:"Identify", PR:"Protect", DE:"Detect", RS:"Respond", RC:"Recover"};
/* each question in plain words, and what can go wrong for the business when it is weak */
const PLAIN = {
 ac_q1:"Do your passwords have to be long and hard to guess? Length matters most; forced regular changes are no longer recommended unless a password may have leaked.",
 ac_q2:"Do important logins (email, banking, M-Pesa portals, remote access) need a second check such as a phone code or app approval?",
 ac_q3:"Does each person only have access to the systems and files they need for their job?",
 ac_q4:"When someone leaves or changes role, are their accounts and access removed straight away?",
 ns_q1:"Is there a firewall (a filter between your office network and the internet) that is set up properly, not just switched on?",
 ns_q2:"Are guests, staff computers and important equipment kept on separate parts of the network?",
 ns_q3:"Is the Wi-Fi protected with modern encryption and a strong password, with a separate network for visitors?",
 ns_q4:"Is working from outside the office only possible through a secure, encrypted connection for named people?",
 ep_q1:"Does every computer have antivirus or endpoint protection that is switched on and up to date?",
 ep_q2:"Are USB flash disks and other removable drives controlled so that malware cannot come in and data cannot walk out?",
 ep_q3:"If a laptop is lost or stolen, is its disk encrypted so nobody can read the files?",
 ep_q4:"Are staff phones and personal devices that open work email or files protected and manageable (screen lock, remote wipe)?",
 dp_q1:"Are important files copied automatically to a backup on a regular schedule?",
 dp_q2:"Have you actually tried restoring files from a backup to prove it works?",
 dp_q3:"Is sensitive data protected with encryption when stored and when sent?",
 dp_q4:"Do you label information by how sensitive it is, so people know how to handle it?",
 pm_q1:"Are Windows and other operating system updates installed within a set number of days?",
 pm_q2:"Are browsers, plug-ins and other apps kept up to date?",
 pm_q3:"Do you have a list of the computers, devices and software you use?",
 pm_q4:"Are old systems that no longer get security updates replaced or kept away from the network?",
 sa_q1:"Do staff get regular, practical training on scams such as phishing and fake calls?",
 sa_q2:"Would staff recognise a suspicious email or message, and do they know who to tell?",
 sa_q3:"Is there a short written policy that tells staff how to use computers, email and data safely?",
 sa_q4:"Do new staff learn the security basics before they get access to systems?",
 ir_q1:"Is there a written plan for what to do, and who to call, when something goes wrong?",
 ir_q2:"Are activity records (logs) kept and looked at so that suspicious activity is noticed?",
 ir_q3:"Have you practised the plan, for example with a short tabletop exercise?",
 ir_q4:"Do you know who must be told during an incident (staff, customers, the Data Commissioner) and how?",
 ps_q1:"Are servers and network equipment in a locked room or cabinet?",
 ps_q2:"Are visitors to sensitive areas accompanied and recorded?",
 ps_q3:"Is there a plan for keeping the business running during a long outage, fire or flood?",
 ps_q4:"Are key systems protected against power cuts and surges (UPS, surge protection)?"};
const CONSEQ = {
 ac_q1:"Weak or reused passwords let attackers sign in as your staff and reach email, files and money.",
 ac_q2:"A single stolen password is enough to take over email, bank or mobile-money accounts, which is how most payment fraud starts.",
 ac_q3:"One compromised account can reach everything, so a small mistake becomes a business-wide breach.",
 ac_q4:"Former staff or attackers using old accounts can still reach data and payment systems.",
 ns_q1:"Services exposed to the internet can be found and attacked automatically within hours.",
 ns_q2:"Malware or a visitor's device on one part of the network can spread to every computer and server.",
 ns_q3:"Anyone nearby can join or eavesdrop on the network and reach business systems.",
 ns_q4:"Exposed remote access, especially Remote Desktop, is a leading way in for ransomware.",
 ep_q1:"Common malware runs unchecked and can steal passwords or encrypt files.",
 ep_q2:"Infected USB drives bring malware in, and data can be copied out without trace.",
 ep_q3:"A stolen laptop becomes a data breach that may need reporting to the Data Commissioner.",
 ep_q4:"Lost or shared phones expose business email, customer data and sign-in codes.",
 dp_q1:"Ransomware, theft or a failed disk can destroy records the business cannot rebuild.",
 dp_q2:"Untested backups often fail at the moment they are needed, turning an incident into permanent loss.",
 dp_q3:"Intercepted or stolen data can be read directly, increasing legal and reputational harm.",
 dp_q4:"Staff cannot tell what needs protecting, so sensitive data is shared or stored carelessly.",
 pm_q1:"Attackers use known, already-fixed weaknesses; unpatched systems are easy targets.",
 pm_q2:"Out-of-date browsers and plug-ins let malicious websites and attachments run code.",
 pm_q3:"You cannot protect, update or recover what you do not know you have.",
 pm_q4:"Unsupported systems never receive fixes, so every new weakness stays open for good.",
 sa_q1:"Untrained staff are the easiest route for phishing, invoice fraud and SIM-swap scams.",
 sa_q2:"Scams go unreported, so attackers have more time and the same trick works again.",
 sa_q3:"Without agreed rules, unsafe habits become normal and are hard to correct or enforce.",
 sa_q4:"New starters get access before they know the risks, often in their most targeted weeks.",
 ir_q1:"During an incident people improvise, lose time and may miss legal deadlines such as the 72-hour notice.",
 ir_q2:"Break-ins go unnoticed for weeks, increasing the damage and the cost of recovery.",
 ir_q3:"An untested plan usually fails on first use: wrong contacts, missing steps, unclear roles.",
 ir_q4:"Customers, staff and regulators hear late or inconsistently, damaging trust and increasing legal exposure.",
 ps_q1:"Anyone in the building can unplug, steal or tamper with the systems the business depends on.",
 ps_q2:"Unrecorded visitors can access equipment or information without anyone knowing.",
 ps_q3:"A long outage stops trading and recovery is slower and more expensive without a plan.",
 ps_q4:"Power cuts and surges damage equipment and corrupt data, causing downtime."};
const GLOSS = {"MFA":"Multi-factor authentication: a second check after the password, such as a code or app approval.", "Multi-Factor Authentication":"A second check after the password, such as a code or app approval.",
 "phishing":"Fake emails or messages that trick people into giving passwords, money or access.", "ransomware":"Malware that locks your files and demands payment.",
 "firewall":"A filter between your network and the internet that blocks unwanted connections.", "VPN":"A secure, encrypted connection into the office network from elsewhere.",
 "RDP":"Remote Desktop: Windows remote control. Dangerous if open to the internet.", "VLAN":"A separate section of a network, kept apart from the others.", "VLANs":"Separate sections of a network, kept apart from each other.",
 "WPA2":"Wi-Fi encryption standard. WPA3 is newer and stronger.", "WPA3":"The newest Wi-Fi encryption standard.", "BYOD":"Bring your own device: staff using personal phones or laptops for work.",
 "BitLocker":"Windows' built-in disk encryption.", "FileVault":"Apple's built-in disk encryption.", "encrypted":"Scrambled so that only someone with the key can read it.", "encryption":"Scrambling data so that only someone with the key can read it.",
 "endpoint":"Any device people use: laptops, desktops, phones.", "least privilege":"Giving each person only the access they need, nothing more.", "patches":"Updates that fix security weaknesses.",
 "logs":"Automatic records of who did what and when on a system.", "tabletop exercise":"A meeting where the team talks through a pretend incident to test the plan.",
 "UPS":"Uninterruptible power supply: a battery that keeps equipment running during a power cut.", "end-of-life":"No longer supported by the maker, so no more security fixes.",
 "social engineering":"Manipulating people, rather than computers, to get access or money.", "inventory":"A list of the equipment, software and data you have.", "Acceptable Use":"Rules for how staff may use company computers, email and data."};
const GL_RE = new RegExp("\\b(" + Object.keys(GLOSS).sort((x, y) => y.length - x.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b", "gi");
const glossify = text => { const seen = new Set(); return esc(text).replace(GL_RE, m => { const k = Object.keys(GLOSS).find(x => x.toLowerCase() === m.toLowerCase()); if (!k || seen.has(k.toLowerCase())) return m; seen.add(k.toLowerCase()); return `<span class="glo" tabindex="0" data-tip="${esc(GLOSS[k])}">${m}</span>`; }); };

/* ---------- remediation status, timeframe and cost class ---------- */
const statusOf = x => x.status === "Resolved" ? "Completed" : x.due && x.due < todayD() ? "Overdue" : x.status === "In Progress" ? "In Progress" : "Pending";
const STATUS_TO = {Pending:"Open", "In Progress":"In Progress", Completed:"Resolved"};
const BUCKETS = [["Immediate", "0 to 14 days", 14], ["Short term", "15 to 30 days", 30], ["Medium term", "31 to 60 days", 60], ["Longer term", "61 to 90 days or more", 90]];
const bucketOf = x => { const d = daysFor(x); return BUCKETS.find(b => d <= b[2]) || BUCKETS[3]; };
function costOf(x) { const k = numIn(x.cost);
  if (k > 0) return k < 20000 ? ["Low cost", kes(k)] : k < 100000 ? ["Moderate cost", kes(k)] : ["Investment", kes(k)];
  const e = HELP[x.qid]?.[0] || "M"; return e === "L" ? ["Low cost", "estimated from effort"] : e === "M" ? ["Moderate cost", "estimated from effort"] : ["Investment", "estimated from effort"]; }

/* ---------- explainable priority score (0 to 100) ----------
   40% weakness severity (how far the answer is from fully in place), 20% domain weight,
   25% business impact (largest scenario impact the control feeds, using the risk register's 1 to 5 impact),
   15% urgency (essential control, or part of an attack path stage that currently lets attackers through). */
function priorityScore(a, q) {
  const v = a.effective[q], maxW = Math.max(...CK.map(k => a.weights[k])) || 1, k = QS[q].category;
  const sev = (4 - v) / 4, dom = a.weights[k] / maxW, R = window.RLcore.riskList(a);
  const imp = SCEN.filter(s => s.w[q]).map(s => (R.find(r => r.id === s.id)?.I || 3) / 5), bi = imp.length ? Math.max(...imp) : .4;
  const essential = KEYGAPS.includes(q), broken = CHAINS.some(c => c.stages.some(st => st[1].includes(q) && stageVal(a, st[1]) < 40)), urg = essential || broken ? 1 : .5;
  const s = Math.round(100 * (.4 * sev + .2 * dom + .25 * bi + .15 * urg));
  const reasons = [`answer ${v} of 4 (${STATE[v].toLowerCase()})`, `${SHORT[k]} weight ${a.weights[k]}`];
  if (imp.length) reasons.push(`feeds ${plural(imp.length, "attack scenario")}, highest impact ${Math.round(bi * 5)} of 5`);
  if (essential) reasons.push("one of the five essential controls"); if (broken) reasons.push("part of an attack path stage that currently lets attackers through");
  return {s, reasons, parts:{sev, dom, bi, urg}};
}
const plural = (n, w) => `${n} ${n === 1 ? w : w + "s"}`;
function findings(a) {
  return a.actions.map((x, n) => ({x, n})).filter(o => o.x.qid).map(({x, n}) => { const q = x.qid, p = priorityScore(a, q), b = bucketOf(x);
    return {q, x, n, answer:a.effective[q], plain:PLAIN[q], why:HELP[q][1], conseq:CONSEQ[q], fix:QS[q].recommendation, priority:x.priority, ps:p.s, reasons:p.reasons,
      gain:gain(a, q), bucket:b, cost:costOf(x), iso:QS[q].iso, nist:QS[q].nist, sub:NIST_SUB[q] || [], status:statusOf(x), evidence:HELP[q][2], scen:SCEN.filter(s => s.w[q]).map(s => s.name)}; })
    .sort((m, n2) => PORDER[m.priority] - PORDER[n2.priority] || n2.ps - m.ps);
}
const isoRef = c => `<span class="ref" data-tip="${esc(ISO_T[c] || "")}">ISO ${esc(c)}</span>`;
const nistRef = c => `<span class="ref" data-tip="${esc((FUNC[c.slice(0, 2)] || "") + ": " + (NIST_T[c.slice(0, 5)] || ""))}">NIST ${esc(c)}</span>`;
const refs = q => QS[q].iso.map(isoRef).join("") + QS[q].nist.map(nistRef).join("") + (NIST_SUB[q] || []).map(nistRef).join("");
window.RLkb = {ISO_T, ISO_THEME, NIST_T, NIST_SUB, FUNC, PLAIN, CONSEQ, GLOSS, glossify, statusOf, STATUS_TO, BUCKETS, bucketOf, costOf, priorityScore, findings, refs, isoRef, nistRef};
})();
