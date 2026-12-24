import json, os, subprocess, sys, time, urllib.request, urllib.error, tempfile, shutil
RUNDIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "run_with_device_protection")); sys.path.insert(0, RUNDIR)
import devicecheck as dc
res = []
def ok(c, m): res.append(bool(c)); print(("PASS " if c else "FAIL ") + m)
from datetime import datetime, timedelta
d = lambda n: (datetime.now() - timedelta(days=n)).strftime("%Y-%m-%d")
good = {"defender":{"rt":True,"av":True,"sigAge":1,"tamper":True},"firewall":[{"n":"Domain","e":True},{"n":"Private","e":True},{"n":"Public","e":True}],"bitlocker":1,"lastUpdate":d(10),"uac":1,"rdpDeny":1,"autologon":"0","guest":False,"admins":["PC\\me"],"secureBoot":True,"listen":[80,8080],"startup":[{"name":"OneDrive","cmd":"C:\\Program Files\\OneDrive\\od.exe"}],"os":"Windows 11"}
st = lambda raw: {c["id"]: c["state"] for c in dc.analyze(raw)}
s = st(good); ok(all(v == "ok" for v in s.values()), f"healthy PC all ok {s}")
bad = json.loads(json.dumps(good)); bad.update(defender={"rt":False,"av":True,"sigAge":1,"tamper":False}, firewall=[{"n":"Public","e":False}], bitlocker=0, lastUpdate=d(200), uac=0, rdpDeny=0, autologon="1", guest=True, admins=["a","b","c","d"], secureBoot=False, listen=[445,3389,80], startup=[{"name":"x","cmd":"C:\\Users\\me\\AppData\\Local\\Temp\\evil.exe"}])
s = st(bad); ok(s["av"]=="bad" and s["fw"]=="bad" and s["bitlocker"]=="bad" and s["updates"]=="bad" and s["uac"]=="bad" and s["rdp"]=="warn" and s["autologon"]=="bad" and s["guest"]=="warn" and s["admins"]=="warn" and s["secureboot"]=="warn" and s["ports"]=="warn" and s["startup"]=="warn" and s["tamper"]=="warn", f"bad PC flagged {s}")
ok(st({})["av"]=="unknown" and st({})["fw"]=="unknown" and st({})["bitlocker"]=="unknown", "missing data reported as unknown, not ok")
ok(st(dict(good, defender={"rt":True,"av":True,"sigAge":12,"tamper":True}))["av"]=="warn", "stale signatures warn")
ok(st(dict(good, bitlocker=2))["bitlocker"]=="warn", "partial encryption warns")
ok(st(dict(good, listen=[3389]))["ports"]=="warn" and "Remote Desktop" in [c for c in dc.analyze(dict(good, listen=[3389])) if c["id"]=="ports"][0]["detail"], "risky port named")
ok(dc.collect()["supported"] is False, "non-Windows reports unsupported")
# files
T = tempfile.mkdtemp()
for n in ["invoice.pdf.exe","photo.jpg","budget.xlsm","setup.exe","notes.txt","cv\u202egpj.exe","disk.iso"]: open(os.path.join(T,n),"w").write("x")
os.makedirs(os.path.join(T,"sub")); open(os.path.join(T,"sub","report.docx.scr"),"w").write("y")
r = dc.scan_files(T); names = {os.path.basename(f["path"]):f["sev"] for f in r["findings"]}
ok(r["ok"] and names.get("invoice.pdf.exe")=="high" and names.get("report.docx.scr")=="high" and names.get("budget.xlsm")=="medium" and names.get("setup.exe")=="medium" and "photo.jpg" not in names and "notes.txt" not in names, f"file heuristics {names}")
ok(any(f["sev"]=="high" and "right-to-left" in f["why"] for f in r["findings"]), "RTL-override name caught")
ok(all(f["sha256"] and len(f["sha256"])==64 for f in r["findings"] if f["sev"]=="high"), "hashes for high-risk files")
ok(dc.scan_files("/no/such/dir")["ok"] is False, "missing folder handled")
# FIM
W = tempfile.mkdtemp(); [open(os.path.join(W,n),"w").write(n) for n in ["a.txt","b.txt","c.txt"]]
dc.DATA = tempfile.mkdtemp()
ok(dc.fim_baseline(W)["files"]==3, "baseline of 3 files")
c = dc.fim_check(W)["counts"]; ok(c=={"added":0,"removed":0,"changed":0}, "no change detected when nothing changed")
open(os.path.join(W,"a.txt"),"w").write("CHANGED"); os.remove(os.path.join(W,"b.txt")); open(os.path.join(W,"new.txt"),"w").write("n")
r = dc.fim_check(W); ok(r["counts"]=={"added":1,"removed":1,"changed":1} and r["changed"]==["a.txt"] and r["removed"]==["b.txt"] and r["added"]==["new.txt"], f"changes found {r['counts']}")
ok(len(dc.fim_list()["items"])==1, "list shows watched folder"); dc.fim_delete(W); ok(dc.fim_list()["items"]==[], "stop watching removes baseline")
ok(dc.fim_check(W)["ok"] is False, "check without baseline handled")
ok(os.path.exists(os.path.join(W,"c.txt")), "monitor never touches your files")
# API security
env = dict(os.environ, RISKLENS_PORT="5077")
srv = subprocess.Popen([sys.executable, "serve.py"], cwd=RUNDIR, env=env, stdout=subprocess.DEVNULL); time.sleep(1.5)
def call(path, method="GET", headers=None, body=None, host="127.0.0.1:5077"):
    h = {"Host": host}; h.update(headers or {})
    rq = urllib.request.Request("http://127.0.0.1:5077"+path, data=body, headers=h, method=method)
    try:
        r = urllib.request.urlopen(rq); return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
try:
    code, page = call("/"); import re; tok = re.search(rb'name="rl-token" content="([^"]+)"', page).group(1).decode()
    ok(code==200 and len(tok)>20, "page serves with a token")
    J = {"Content-Type":"application/json"}
    ok(call("/api/ping")[0]==403, "no token refused")
    ok(call("/api/ping", headers={"X-RL-Token":"wrong"})[0]==403, "wrong token refused")
    ok(call("/api/ping", headers={"X-RL-Token":tok})[0]==200, "right token accepted")
    ok(call("/api/ping", headers={"X-RL-Token":tok}, host="evil.com")[0]==403, "wrong Host refused (DNS rebinding)")
    ok(call("/", host="evil.com")[0]==403, "page refuses wrong Host")
    ok(call("/api/device/scan","POST",{**J,"X-RL-Token":tok,"Origin":"http://evil.com"},b"{}")[0]==403, "foreign Origin refused")
    ok(call("/api/device/scan","POST",{"X-RL-Token":tok,"Content-Type":"text/plain"},b"{}")[0]==415, "non-JSON refused")
    ok(call("/api/device/scan","POST",{**J,"X-RL-Token":tok},b"{}")[0]==200, "scan call works with token")
    ok(call("/api/files/scan","POST",{**J,"X-RL-Token":tok},json.dumps({"where":"../../etc"}).encode())[0]==400, "bad folder keyword refused")
    ok(call("/api/fim/baseline","POST",{**J,"X-RL-Token":tok},b"[1,2]")[0]==400, "bad JSON shape refused")
    ok(call("/api/fim/baseline","POST",{**J,"X-RL-Token":tok},b"x"*20000)[0] in (400,413), "oversized body refused")
    ok(call("/serve.py")[0]==404 and call("/devicecheck.py")[0]==404 and call("/data/")[0]==404, "source files and data are not served")
finally:
    srv.terminate()
print(f"{sum(res)}/{len(res)} passed")
