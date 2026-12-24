RiskLens v8 - just press run
============================
Windows:   double-click  run.bat   (a black window opens, then your browser opens the app)
Mac/Linux: run  ./run.sh

Keep the black window open while you use RiskLens. Closing it (or Ctrl+C) stops the app.
Needs Python 3. Nothing else to install and no internet needed.
Address: http://127.0.0.1:5000  (only this computer can reach it)

First time: create a passphrase, save the recovery code, then optionally set up face unlock
under Resources > Security and Access. Always start with run.bat, use the same browser and keep port 5000
free: your encrypted data is kept in that browser at that address. Download a backup regularly
(Resources > Backup and Restore).

WHAT IS IN RISKLENS v8
  Command Centre ...... score and ranking, Posture Index (grade A-E), live protection status, six pillars,
                        "Do this next", risk heat map, attack paths, drift forecast, threat radar and more.
                        Press Customise to drag, resize, hide cards or pick a preset layout.
  Copilot (Ctrl J) .... ask in plain English ("What should I fix first?", "What if I had KES 150,000?").
                        Answers come from your own data with fixed rules: no AI service, no internet.
  Assess .............. guided 32-question assessment (see below), Security History, Compare Assessments,
                        Recommendations, Remediation Tracker, Maturity and Gap Analysis, What-if Planner,
                        Framework Coverage (ISO/IEC 27001:2022 and NIST CSF 2.0). See "DECISION SUPPORT" below.
  Report Studio ....... a professional assessment report you choose the sections of; print or save as PDF
                        (numbered pages, cover, contents, charts) or export to Excel.
  Protect ............. Live Protection, Device Protection, Incident Response (with the 72-hour clock),
                        Routine Tasks, Supplier Risk.
  Resilience .......... Attack Simulator, Kenya Threat Radar, Attack Scenarios and Paths, Evidence and
                        Assurance, Risk Exposure in KES, Budget Optimiser, Insurance Readiness,
                        Risk Register, Security Roadmap, Drift Forecast, Maturity Journey.
  Compliance .......... Kenya Data Protection Act readiness checklist.
  Security ............ encrypted vault (AES-256), recovery code, face unlock with liveness check,
                        auto-lock, panic lock (Ctrl Shift L), privacy shield, access history,
                        tamper-evident activity log.

WORKING FASTER
  Command palette (Ctrl K) .. search and act on everything: pages, commands (start live protection, report an
                              incident, run the device check, export, back up, lock, change theme), the 32
                              controls, risks, actions, threats, suppliers, incidents, assessments and live alerts.
                              Type > to see commands only.
  Control 360 ............... click any control anywhere: its answer history, confidence, ISO 27001 and NIST
                              tags, evidence (confirm it in one click), the action (status, owner, due date,
                              cost) and every scenario, attack path, Kenya threat and risk it protects against.
  Workspaces ................ the Command Centre has four views: Overview (with a setup checklist),
                              Risk and threats, Operations and Compliance and assurance. Each keeps its own
                              customised layout.
  Security Timeline ......... assessments, actions, evidence, incidents, live alerts and access events from
                              the tamper-evident log, day by day, with filters.
  Shortcuts ................. press ? for the list. G then D, A, L, R, T or S jumps to a page.

GUIDED ASSESSMENT (Assess > New Assessment)
  10 short steps: a business profile, one step per domain, then a review. Answers save as you go.
   - Business profile: sector, size, personal data, payments, remote work, website and IT support set how
     much each domain counts (context-aware weighting). The reasons are shown; you can set weights yourself.
   - For every answer, say how sure you are: Guess, Fairly sure or Have proof. "Have proof" records the
     evidence as seen today. The report then shows a certainty figure and a likely score range, and lists
     the guesses worth checking. The official score itself is calculated exactly as before.
   - Live score preview with ranking and domain bars while you answer; each question shows how many
     points one step is worth, and your previous answer when you re-assess.
   - Contradicting answers are flagged as soon as they appear.
   - Keyboard: 0-4 to answer, then G, F or P for confidence.

DECISION SUPPORT (new in this release)
  Recommendations ..... every weakness as a card: the weakness in plain words, why it matters, possible
                        consequences, what to do (and the proof that shows it is done), priority with a
                        0-100 priority score and its reasons, expected score improvement, ISO/NIST
                        references, and the timeframe and likely cost. Filter by roadmap stage
                        (Immediate 0-14 days, Short 15-30, Medium 31-60, Longer 61-90+), cost or domain.
  Remediation Tracker . every action with status (Pending, In Progress, Completed, shown as Overdue when the
                        target date passes), progress, owner, target date, notes and a change history.
                        Linked to the risks each action reduces.
  Risk Register ....... every risk with reference, description, affected domains, weakest controls,
                        likelihood x impact now and after treatment, treatment, owner, target date, status,
                        mitigation, ISO/NIST references and history. Search, filter and sort. Add your own.
  Maturity and Gap .... your score per domain against a target you set (default 75%), a 1-5 maturity tier,
                        the gap, its weight in points, missing and weak controls.
  Compare Assessments . any two assessments: score and domain changes, weaknesses resolved, new, still open
                        or worse, and remediation progress.
  Framework Coverage .. Annex A by theme with control titles, NIST CSF 2.0 by function and category, and
                        which ISO 27001 clauses (4-10) your answers give evidence for.
  Security Insights ... the five findings to understand first, with real-world examples, plus a glossary.
                        Technical words in questions show an explanation when you point at them.
  Data Health ......... recalculates every stored score from its answers and confirms it matches, checks
                        dates and statuses, shows storage use and last backup, and repairs gaps safely.
  RiskLens is a self-assessment and decision-support tool. The ISO and NIST references show where a
  question relates to a framework; they are not an audit, certification or proof of compliance.

THEMES AND MENU
  Three themes at the bottom of the menu: Midnight HUD (default), Savannah (warm Kenyan sunset) and Daylight.
  The arrow next to the logo collapses the menu to an icon rail. Both choices are remembered.

LIVE PROTECTION (Protect > Live Protection, or the Live button at the top)
  While RiskLens runs from run.bat it watches this computer every 5 seconds:
   - disguised programs (invoice.pdf.exe), new programs and macro files in Downloads, Desktop and Temp
   - ransomware-like bursts: 20+ files changed, or files renamed to new extensions, in a watched folder
     (add folders under Device Protection > Folder watch)
   - ransomware tripwires: two decoy files you place in a folder; any change raises a critical alert
   - new USB or removable drives
   - Windows, every 60 seconds: Defender real-time protection off, firewall off, new open ports,
     new start-up programs, new administrator accounts, new Defender detections
  Alerts appear on screen (and as desktop alerts if you allow them). Any alert can become an incident
  in one click. Alerts raised while RiskLens was locked are shown when you unlock. Tick "Start
  automatically with RiskLens" to have it running whenever run.bat starts. Events are also written
  to data/live_events.jsonl.
  Try it: start live protection, then rename any text file in Downloads to test.pdf.exe.

DEVICE PROTECTION (Protect > Device Protection)
  1. Check this computer: Defender, firewall, disk encryption, updates, UAC, remote desktop, automatic
     sign-in, guest account, administrators, Secure Boot, risky open ports, start-up programs, SMBv1,
     unwanted-app blocking, screen lock and password length.
  2. Windows Defender quick scan (may need run.bat started as administrator).
  3. Suspicious files in Downloads, Desktop, Temp or a folder you choose, with SHA-256 fingerprints.
  4. Folder watch: fingerprints every file in a folder and reports what was added, changed or removed.

  Everything is read-only: nothing is changed, deleted, quarantined or uploaded, except the tripwire
  files you choose to place (and remove) on the Live Protection page. RiskLens is not an antivirus:
  keep Windows Defender or your antivirus on. Some Windows checks need administrator rights or are not
  available on Home editions and will say "Could not check".

FILES
  index.html ...... the app          serve.py ...... local server (127.0.0.1 only)
  devicecheck.py .. device checks and live protection engine
  run.bat / run.sh  start RiskLens   data/ ......... created when needed: folder fingerprints,
                                                     tripwire list, live events and logs/risklens.log
                                                     (server errors; no assessment data is written there)

IF SOMETHING GOES WRONG
  "The local RiskLens server is not answering": the black window was closed. Start run.bat again.
  Port 5000 busy: close the other program using it (RiskLens must use the same address to find your data).
  Server errors are written to data/logs/risklens.log. The app shows a short message, never technical detail.
  Resources > Data Health checks your records and can repair missing dates or statuses without deleting anything.
