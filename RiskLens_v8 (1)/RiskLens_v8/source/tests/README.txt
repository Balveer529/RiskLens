RiskLens v8 tests
=================
Engine and device checks (plain Python):
  python test_live_engine.py        live protection watcher: risky files, ransomware bursts, tripwires
  python test_device_checks.py      device checks, suspicious-file finder, folder watch, local server security
Browser tests (need:  pip install playwright  and  python -m playwright install chromium):
  python test_ui_core.py            dashboard, risk register, simulator, suppliers, backups, Excel, lock screen
  python test_ui_dashboard.py       customisable dashboard, Copilot, threat radar, drift, journey
  python test_ui_assessment.py      guided assessment, profile weighting, confidence range, themes, rail menu
  python test_ui_workspace.py       command palette, Control 360, workspaces, timeline, shortcuts
  python test_ui_live.py            live protection end to end (starts the local server itself)
  python test_enhancements.py       recalculates 214 scores independently and compares them with the app,
                                    validates every ISO/NIST reference, recommendations, remediation
                                    tracker, risk register, gap, comparison, framework coverage, report
                                    PDF (page numbers), Excel sheets, insights, data health, backup/restore, server
                                    security headers and logging, and layout at 1024 and 768 pixels
Each prints PASS/FAIL lines and a total. Screenshots go to tests/screenshots.
Set CHROME=<path to chrome> to use an installed Chrome instead of the Playwright download.
