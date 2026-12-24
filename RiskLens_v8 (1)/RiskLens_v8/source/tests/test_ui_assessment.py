import os, subprocess, sys, time, json
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); RUN=sys.argv[1] if len(sys.argv)>1 else os.path.abspath(os.path.join(HERE,"..","..","run_with_device_protection")); PORT="5120"; PASS="Maasai-river-lantern-4471"; res=[]
OUT=os.path.join(HERE,"screenshots"); os.makedirs(OUT,exist_ok=True)
def ok(c,m): res.append(bool(c)); print(("PASS " if c else "FAIL ")+m)
srv=subprocess.Popen([sys.executable,"serve.py"],cwd=RUN,env=dict(os.environ,RISKLENS_PORT=PORT),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.5)
try:
  with sync_playwright() as p:
    kw={"executable_path":os.environ["CHROME"]} if os.environ.get("CHROME") else {}
    b=p.chromium.launch(args=["--no-proxy-server"],**kw); ctx=b.new_context(viewport={"width":1440,"height":1000},accept_downloads=True); pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda x:errs.append(str(x))); pg.on("dialog",lambda d:d.accept())
    pg.goto(f"http://127.0.0.1:{PORT}/"); pg.fill("#p1",PASS);pg.fill("#p2",PASS);pg.check("#ack");pg.click("#setup .btn");pg.wait_for_selector("#rc");pg.check("#saved");pg.click("#go");pg.wait_for_selector(".side")
    ok(pg.evaluate("document.documentElement.dataset.skin")=="hud","Midnight HUD is the default skin")
    pg.evaluate("location.hash='assess'"); pg.wait_for_selector(".azsteps")
    ok(pg.locator(".azsteps button").count()==10,"10 steps")
    pg.fill("[data-f=organisation]","Mama Mboga Traders"); pg.fill("[data-f=role]","Owner")
    for k,v in [("sector","retail"),("staff","s"),("data","sens"),("pay","y"),("remote","y"),("web","n"),("it","out")]: pg.click(f"[data-p={k}][data-pv={v}]")
    w=pg.evaluate("RLassess.suggest({sector:'retail',staff:'s',data:'sens',pay:'y',remote:'y',web:'n',it:'out'}).w")
    ok(abs(sum(w.values())-100)<0.05 and w["dp"]>w["pm"],"profile weights total 100 and favour data protection: "+str(w))
    ok("adjusted because" in pg.inner_text("#azmain"),"weighting explains why")
    pg.screenshot(path=OUT+"/az_profile.png")
    pg.click("#aznext"); pg.wait_for_selector("[data-qz]")
    # keyboard answering in domain 1
    pg.click("[data-qz] h3 >> nth=0"); 
    for key in ["3","g","2","4","p","1","f"]: pg.keyboard.press(key); time.sleep(.08)
    d=pg.evaluate("store.draft"); ok(d.get("ac_q1")=="3" and d.get("conf_ac_q1")=="guess" and d.get("conf_ac_q3")=="proof" and d.get("conf_ac_q4")=="fair" and d.get("ac_q2")=="2","keyboard answers and confidence: "+str({k:d[k] for k in d if k.startswith(('ac_','conf_ac'))}))
    ok(pg.locator(".azring b").inner_text().strip()!="–","live preview shows a score")
    # answer the rest via clicks, mostly 3, with a contradiction (dp_q2=4, dp_q1=0)
    for step in range(1,9):
        pg.click(f"#azsteps [data-step='{step}']")
        for q in pg.evaluate("[...document.querySelectorAll('[data-qz]')].map(e=>e.dataset.qz)"):
            if pg.evaluate(f"store.draft['{q}']") is None:
                v = "0" if q=="dp_q1" else "4" if q=="dp_q2" else "3" if q[-1] in "13" else "2"
                pg.click(f"[data-a='{q}'][data-v='{v}']")
        if step==4: ok("second look" in pg.inner_text("#azcontra"),"contradiction flagged while answering")
        if step==2: pg.click("[data-c='ns_q1'][data-cv='proof']"); pg.fill("[data-note='ns_q1']","Router admin page screenshot"); ok(pg.evaluate("store.draft.has_ns_q1")==True,"proof records evidence")
    pg.screenshot(path=OUT+"/az_domain.png")
    pg.click("#azsteps [data-step='9']"); t=pg.inner_text("#azmain"); ok("Certainty" in t and "likely between" in t,"review shows certainty and range")
    pg.screenshot(path=OUT+"/az_review.png")
    pg.click("#aznext"); pg.wait_for_selector("text=Answer confidence",timeout=10000)
    a=pg.evaluate("latest()"); ok(a["org"]=="Mama Mboga Traders" and a["confidence"]["ac_q1"]=="guess" and a["profile"]["sector"]=="retail" and a["evidence"]["ns_q1"]["has"] and a["evidence"]["ns_q1"]["date"],"saved with confidence, profile and dated evidence")
    ok(abs(sum(a["weights"].values())-100)<0.05 and a["actions"] and a["actions"][0].get("due"),"weights and actions with due dates")
    c=pg.evaluate("RLassess.conf(latest())"); ok(c["lo"]<=a["overall"]<=c["hi"],"official score inside the likely range %s"%c)
    ok(pg.evaluate("store.draft")==None,"draft cleared after scoring")
    # re-assess carries profile and previous answers
    pg.evaluate("location.hash='dashboard'"); pg.wait_for_selector("#again"); pg.click("#again"); pg.wait_for_selector(".azsteps"); pg.click("#aznext"); pg.wait_for_selector(".prevc")
    ok(pg.locator(".prevc").count()==4,"previous answers shown when re-assessing")
    # backup round trip keeps confidence and profile
    pg.evaluate("location.hash='backup'"); pg.wait_for_selector("#bk")
    with pg.expect_download() as dl: pg.click("#bk")
    pth=dl.value.path(); pg.set_input_files("#rs",pth); time.sleep(1.2)
    ok(pg.evaluate("latest().confidence.ac_q1")=="guess" and pg.evaluate("latest().profile.data")=="sens","restore keeps confidence and profile")
    pg.keyboard.press("Control+j"); pg.wait_for_selector("#cpin"); pg.fill("#cpin","how sure are we?"); pg.press("#cpin","Enter"); time.sleep(.5); ok("Certainty" in pg.locator("#cplog .msg.bot").last.inner_text(),"Copilot explains confidence"); pg.keyboard.press("Control+j")
    # skins and rail
    pg.click("text=Load sample data") if pg.locator("text=Load sample data").count() else None
    pg.evaluate("location.hash='dashboard'"); time.sleep(1.2); pg.screenshot(path=OUT+"/skin_hud.png")
    pg.click(".skinpick [data-skin=savannah]"); time.sleep(1.2); ok(pg.evaluate("document.documentElement.dataset.skin")=="savannah","Savannah skin"); pg.screenshot(path=OUT+"/skin_savannah.png")
    pg.click(".skinpick [data-skin=daylight]"); time.sleep(1.2); ok(not pg.evaluate("document.documentElement.classList.contains('dark')"),"Daylight is light"); pg.screenshot(path=OUT+"/skin_daylight.png")
    pg.click("#railbtn"); time.sleep(.4); ok(pg.evaluate("document.querySelector('.side').getBoundingClientRect().width")<90,"rail collapses sidebar"); pg.screenshot(path=OUT+"/rail.png")
    pg.reload(); pg.wait_for_selector("#login"); ok(pg.evaluate("document.documentElement.dataset.skin")=="daylight","skin remembered"); 
    pg.click(".skinpick [data-skin=hud]") if pg.locator(".skinpick").is_visible() else None
    ok(not errs,"no page errors "+str(errs[:2]))
    b.close()
finally: srv.terminate()
print(sum(res),"/",len(res))
