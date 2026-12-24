"""RiskLens v8 - tests for the complete-enhancement release.

Covers: independent recalculation of scores, framework reference validation,
recommendations, remediation tracker, risk register, gap analysis, comparison,
framework coverage, report studio (PDF), insights, data health, backup/restore
round-trip, server hardening (CSP, favicon, logging) and responsive layout.

Usage: python test_enhancements.py [run_folder]
"""
import json, os, random, re, subprocess, sys, time, urllib.request
from fractions import Fraction
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
RUN = sys.argv[1] if len(sys.argv) > 1 else os.path.abspath(os.path.join(HERE, "..", "..", "run_with_device_protection"))
PORT = "5131"; PASS = "Maasai-river-lantern-4471"; OUT = os.environ.get("OUT") or os.path.join(HERE, "screenshots"); os.makedirs(OUT, exist_ok=True)
res = []
def ok(c, m): res.append(bool(c)); print(("PASS " if c else "FAIL ") + m)

# ---------- independent reference implementation of the published method ----------
html = open(os.path.join(RUN, "index.html"), encoding="utf-8").read()
RULES = json.JSONDecoder().raw_decode(html[html.index("const RULES = ") + 14:])[0]
CK = list(RULES["categories"]); QIDS = [q["id"] for k in CK for q in RULES["categories"][k]["questions"]]
def half_up_1(fr):  # round a Fraction to 1 decimal, halves up
    v = fr * 10; n = v.numerator // v.denominator
    if v - n >= Fraction(1, 2): n += 1
    return n / 10
import math
def ref_score(ans, weights, breach):
    num = Fraction(0); den = 0; cats = {}
    for k in CK:
        tot = sum(ans[q["id"]] for q in RULES["categories"][k]["questions"]); w = math.floor(weights[k] * 100 + 0.5)   # JavaScript Math.round: halves go up
        cats[k] = half_up_1(Fraction(tot * 100, 16)); num += tot * 100 * w; den += w
    over = half_up_1(num / (16 * den))
    if breach: over = min(over, RULES["cap"])
    band = next(b[1] for b in RULES["bands"] if over >= b[0])
    return over, band, cats

srv = subprocess.Popen([sys.executable, "serve.py"], cwd=RUN, env=dict(os.environ, RISKLENS_PORT=PORT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
    # ---------- server hardening ----------
    r = urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}/"), timeout=10)
    csp = r.headers.get("Content-Security-Policy", "")
    ok("object-src 'none'" in csp and "frame-ancestors 'none'" in csp, "HTML is served with a Content-Security-Policy")
    ok(r.headers.get("X-Content-Type-Options") == "nosniff", "nosniff header present")
    ok(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/favicon.ico", timeout=10).status == 204, "favicon answers 204 (no console noise)")
    body = ""
    try: urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}/api/check", data=b"{}", headers={"Content-Type": "application/json"}), timeout=10); bad = False
    except urllib.error.HTTPError as e: bad = e.code in (401, 403); body = e.read().decode()
    ok(bad and "Traceback" not in body, "API refuses changes without the session token, no stack trace")
    try: urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{PORT}/api/ping", headers={"Host": "evil.example"}), timeout=10); bad = False
    except urllib.error.HTTPError as e: bad = e.code in (400, 403)
    ok(bad, "requests with a foreign Host header are refused (DNS rebinding guard)")

    with sync_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = p.chromium.launch(args=["--no-proxy-server"], **kw); ctx = b.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True)
        pg = ctx.new_page(); errs = []; csp_v = []
        pg.on("pageerror", lambda x: errs.append(str(x))); pg.on("dialog", lambda d: d.accept())
        pg.on("console", lambda m: m.type == "error" and "Content Security Policy" in m.text and csp_v.append(m.text))
        pg.goto(f"http://127.0.0.1:{PORT}/"); pg.fill("#p1", PASS); pg.fill("#p2", PASS); pg.check("#ack"); pg.click("#setup .btn")
        pg.wait_for_selector("#rc"); pg.check("#saved"); pg.click("#go"); pg.wait_for_selector(".side")
        pg.click("text=Load sample data"); pg.wait_for_selector("#wgrid"); time.sleep(.8)
        go = lambda h: (pg.evaluate(f"location.hash='{h}'"), time.sleep(.6))

        # ---------- calculation verification ----------
        random.seed(7); mism = []
        for i in range(150):
            ans = {q: random.randint(0, 4) for q in QIDS}
            cut = sorted(random.sample(range(1, 100), len(CK) - 1)); pc = [b2 - a2 for a2, b2 in zip([0] + cut, cut + [100])]
            w = {k: pc[i] / 100 for i, k in enumerate(CK)}   # whole percentages, as entered in the app
            breach = random.random() < .2
            app = pg.evaluate("([a,w,b])=>{const r=score(a,w,b);return [r.overall,r.ranking,Object.fromEntries(CK.map(k=>[k,r.cats[k].percent]))]}", [ans, w, breach])
            ref = ref_score(ans, w, breach)
            if abs(app[0] - ref[0]) > 1e-9 or app[1] != ref[1] or any(abs(app[2][k] - ref[2][k]) > 1e-9 for k in CK): mism.append((ans, w, app, ref))
        ok(not mism, f"150 random answer sets: app scores match an independent calculation ({len(mism)} mismatches)")
        mism2 = 0
        for prof in [{"sector": sc, "staff": st, "data": d, "pay": py, "remote": rm, "web": wb, "it": it} for sc in ("retail", "health", "finance", "other") for st in ("s", "m") for d in ("sens", "basic") for py in ("y", "n") for rm in ("y",) for wb in ("y", "n") for it in ("out",)]:
            w = {k: v / 100 for k, v in pg.evaluate("p=>RLassess.suggest(p).w", prof).items()}; ans = {q: random.randint(0, 4) for q in QIDS}
            app = pg.evaluate("([a,w])=>{const r=score(a,w,false);return [r.overall,r.ranking]}", [ans, w])
            mism2 += app != list(ref_score(ans, w, False)[:2])
        ok(mism2 == 0, f"profile-weighted scores (64 profiles) match the independent calculation ({mism2} mismatches)")
        ok(pg.evaluate("(()=>{try{score({},{},false);return false}catch(e){return true}})()"), "incomplete answers are refused, not scored")
        V = pg.evaluate("RLdata.verify().map(v=>v.ok)")
        ok(V and all(V), f"every stored assessment recalculates to its stored result ({len(V)})")

        # ---------- framework references ----------
        kb = pg.evaluate("({iso:RLkb.ISO_T,nist:RLkb.NIST_T,sub:RLkb.NIST_SUB,theme:RLkb.ISO_THEME})")
        qs = [q for k in CK for q in RULES["categories"][k]["questions"]]
        def iso_valid(c):
            m = re.fullmatch(r"A\.(5|6|7|8)\.(\d+)", c); return bool(m) and 1 <= int(m[2]) <= kb["theme"][m[1]][1]
        iso = {c for q in qs for c in q["iso"]}; nist = {c for q in qs for c in q["nist"]}
        ok(all(iso_valid(c) for c in iso), f"all {len(iso)} ISO references are real ISO/IEC 27001:2022 Annex A numbers")
        ok(all(kb["iso"].get(c) for c in iso), "every referenced Annex A control has a title")
        CSF = {"GV.OC","GV.RM","GV.RR","GV.PO","GV.OV","GV.SC","ID.AM","ID.RA","ID.IM","PR.AA","PR.AT","PR.DS","PR.PS","PR.IR","DE.CM","DE.AE","RS.MA","RS.AN","RS.CO","RS.MI","RC.RP","RC.CO"}
        ok(nist <= CSF and all(kb["nist"].get(c) for c in nist), f"all {len(nist)} NIST references are NIST CSF 2.0 categories with names")
        subs = [s for q in qs for s in kb["sub"].get(q["id"], [])]
        ok(subs and all(re.fullmatch(r"[A-Z]{2}\.[A-Z]{2}-\d{2}", s) and s[:5] in CSF for s in subs), f"all {len(subs)} supplementary NIST subcategories are well-formed CSF 2.0 ids")

        # ---------- recommendations ----------
        go("recommendations"); t = pg.inner_text("main").lower()
        cards = pg.locator(".rec").count()
        ok(cards > 0 and all(s in t for s in ["weakness", "why it matters", "possible consequences", "what to do", "priority", "expected improvement", "framework references", "timeframe and cost"]), f"recommendation cards show the required fields ({cards})")
        ok(all(s in t for s in ["immediate", "short term", "medium term"]), "roadmap buckets offered")
        F = pg.evaluate("RLkb.findings(store.items.at(-1)).map(f=>[f.priority,f.ps])")
        order = {"Critical": 0, "High": 1, "Medium": 2}
        ok(all((order[F[i][0]], -F[i][1]) <= (order[F[i+1][0]], -F[i+1][1]) for i in range(len(F)-1)), "findings ordered by priority then priority score")
        pg.screenshot(path=OUT + "/t9_recs.png")

        # ---------- remediation tracker ----------
        go("actions"); ok(pg.locator(".trkt tr").count() > 1, "remediation tracker lists actions")
        a_id = pg.evaluate("store.items.at(-1).id")
        sel = pg.locator(f".trkt select[data-t=status][data-a='{a_id}']").first; n = sel.get_attribute("data-n")
        sel.select_option("In Progress"); time.sleep(.4)
        x = pg.evaluate(f"store.items.at(-1).actions[{n}]")
        ok(x["status"] == "In Progress" and x.get("updated") and any(h["f"] == "status" for h in x.get("hist", [])), "status change is saved with last-update time and history")
        ok(pg.evaluate(f"RLrem.setAction(store.items.at(-1),{n},'progress',100)") and pg.evaluate(f"store.items.at(-1).actions[{n}].status") == "Resolved", "progress 100% completes the action")
        ok(not pg.evaluate(f"RLrem.setAction(store.items.at(-1),{n},'due','next week')"), "invalid target date rejected")
        ok(not pg.evaluate(f"RLrem.setAction(store.items.at(-1),{n},'status','Done-ish')"), "unknown status rejected")
        pg.evaluate(f"(()=>{{const a=store.items.at(-1);RLrem.setAction(a,{n},'status','Pending');RLrem.setAction(a,{n},'due','2020-01-01')}})()")
        ok(pg.evaluate(f"RLkb.statusOf(store.items.at(-1).actions[{n}])") == "Overdue", "open action past its target date shows as Overdue")
        pg.evaluate(f"RLrem.setAction(store.items.at(-1),{n},'owner','<img src=x onerror=alert(1)>IT lead')"); go("risks"); go("actions")
        ok(pg.locator(".trkt img").count() == 0, "owner text is escaped (no HTML injection)")

        # ---------- risk register ----------
        go("risks"); t = pg.inner_text("main").lower()
        ok(pg.locator("tr[data-risk]").count() > 0 and all(s in t for s in ["weakness", "residual", "owner", "target", "frameworks"]), "risk register table with required columns")
        pg.locator("tr[data-risk]").first.click(); pg.wait_for_selector("#rsave")
        dt = pg.inner_text(".drawer, #drawer, body")
        ok("Mitigation" in dt or "mitigation" in dt, "risk details show mitigation")
        pg.fill("#rown", "Operations manager") if pg.locator("#rown").count() else None
        pg.click("#rsave"); time.sleep(.4)
        ok(pg.evaluate("Object.values(store.risks?.auto||{}).some(r=>(r.hist||[]).length>0)"), "risk changes recorded in history")
        n0 = pg.locator("tr[data-risk]").count()
        if pg.locator("#rq").count(): pg.fill("#rq", "zzzz-no-match"); time.sleep(.4); ok(pg.locator("tr[data-risk]").count() < n0, "register search filters")

        # ---------- gap, compare, frameworks ----------
        go("gap"); t = pg.inner_text("main")
        ok("Target" in t and pg.evaluate("RLanalysis.gaps(store.items.at(-1)).length") == len(CK), "gap analysis covers every domain against an explicit target")
        g = pg.evaluate("RLanalysis.gaps(store.items.at(-1))")
        ok(all(abs(r["g"] - max(0, r["t"] - r["v"])) < 1e-9 for r in g), "gap = target minus current, never negative")
        go("compare"); t = pg.inner_text("main")
        ok("Resolved" in t or "resolved" in t, "comparison lists resolved / unresolved weaknesses")
        go("frameworks"); t = pg.inner_text("main")
        ok("Annex A" in t and "not" in t.lower() and "certif" in t.lower(), "framework coverage shows Annex A and the no-certification disclaimer")

        # ---------- insights ----------
        go("insights"); t = pg.inner_text("main")
        ok(pg.locator(".gloss, [data-gl], .glo").count() > 0 or "Glossary" in t, "security insights page has a glossary")

        # ---------- data health ----------
        go("datahealth"); t = pg.inner_text("main")
        ok("verified" in t.lower(), "data health page reports verification")

        # ---------- report studio + PDF ----------
        go("studio"); ok(pg.locator(".doc").count() == 1, "report studio renders a report preview")
        t = pg.inner_text(".doc").lower()
        ok(all(s in t for s in ["executive summary", "prioritised recommendations", "risk register summary", "not an audit"]), "report contains executive summary and recommendations")
        pg.emulate_media(media="print"); pdf = os.path.join(OUT, "t9_report.pdf"); pg.pdf(path=pdf, format="A4", display_header_footer=False, prefer_css_page_size=True); pg.emulate_media(media="screen")
        try:
            from pypdf import PdfReader; R = PdfReader(pdf); txt = R.pages[min(2, len(R.pages)-1)].extract_text()
            ok(len(R.pages) >= 4 and re.search(r"Page \d+ of \d+", txt), f"PDF has {len(R.pages)} pages with 'Page X of Y' footer")
        except ImportError: print("SKIP pypdf not installed")

        # ---------- Excel export ----------
        with pg.expect_download() as dl: pg.evaluate("exportExcel()")
        xp = os.path.join(OUT, "t9_export.xlsx"); dl.value.save_as(xp)
        try:
            import openpyxl; wb = openpyxl.load_workbook(xp, read_only=True); names = wb.sheetnames
            need = ["Recommendations", "Remediation Tracker", "Gap Analysis", "Risk Register"]
            ok(all(n in names for n in need) and wb["Recommendations"].max_row > 5 and wb["Gap Analysis"].max_row == len(CK) + 1, f"Excel workbook includes recommendations, tracker, gap and risk register sheets ({len(names)} sheets)")
        except ImportError: print("SKIP openpyxl not installed")

        # ---------- backup / restore keeps everything ----------
        pg.evaluate("(()=>{const a=store.items.at(-1);a.actions[0].cost='15000';RLrem.setAction(a,0,'progress',40);RLrem.setAction(a,0,'notes','Quote requested');a.evidence[a.actions[0].qid]={has:true,note:'Invoice on file',date:'2026-11-01'};save()})()")
        snap = pg.evaluate("JSON.stringify(store)")
        n = pg.evaluate("restore(JSON.stringify(store))") if True else 0
        x = pg.evaluate("store.items.at(-1).actions[0]"); ev = pg.evaluate("(()=>{const a=store.items.at(-1);return (a.evidence[a.actions[0].qid]||{}).date})()")
        ok(x.get("cost") == "15000" and x.get("progress") == 40 and x.get("notes") == "Quote requested" and ev == "2026-11-01", "restore keeps action cost, progress, notes and evidence dates")
        ok(len(json.loads(snap)["items"]) == pg.evaluate("store.items.length"), "restore keeps every assessment")
        ok(pg.evaluate("store.schema") == pg.evaluate("RLdata.SCHEMA"), "data format version recorded")
        try: pg.evaluate("restore('{\"items\":[{\"raw\":{}}]}')"); bad = False
        except Exception: bad = True
        ok(bad and pg.evaluate("store.items.length") == len(json.loads(snap)["items"]), "invalid backup refused without touching current data")

        # ---------- responsive ----------
        for wd in (1024, 768):
            pg.set_viewport_size({"width": wd, "height": 900})
            over = []
            for h in ("dash", "assess", "recommendations", "actions", "risks", "gap", "studio"):
                go(h); sw = pg.evaluate("document.documentElement.scrollWidth")
                if sw > wd + 1: over.append((h, sw - wd))
            ok(not over, f"no horizontal overflow at {wd}px {over}")
        pg.set_viewport_size({"width": 1440, "height": 1000})

        ok(not errs, f"no page errors {errs[:3]}")
        ok(not csp_v, f"no Content-Security-Policy violations {csp_v[:2]}")
        b.close()
    logf = os.path.join(RUN, "data", "logs", "risklens.log")
    ok(os.path.exists(logf), "server writes a local log file")
finally:
    srv.terminate()
print(f"{sum(res)} / {len(res)}")
sys.exit(0 if all(res) else 1)
