import os, sys, tempfile, time, shutil
H = tempfile.mkdtemp(); os.environ["HOME"] = H
for d in ("Downloads", "Desktop"): os.makedirs(os.path.join(H, d))
sys.path.insert(0, sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'run_with_device_protection'))
import devicecheck as dc
dc.DATA = tempfile.mkdtemp(); dc.FILE_EVERY = 1
res = []
def ok(c, m): res.append(bool(c)); print(("PASS " if c else "FAIL ") + m)
S = dc.Sentinel()
open(os.path.join(H, "Downloads", "old.exe"), "w").write("x")          # existing before start: not alerted
W = tempfile.mkdtemp(); [open(os.path.join(W, f"f{i}.docx"), "w").write("data") for i in range(40)]
dc.fim_baseline(W)
S.start(); ok(S.running, "starts"); time.sleep(.3)
ok(not [e for e in S.events if e["kind"] == "file"], "files present at start are not alerted")
open(os.path.join(H, "Downloads", "invoice.pdf.exe"), "w").write("MZ"); open(os.path.join(H, "Desktop", "budget.xlsm"), "w").write("x")
time.sleep(2.5)
f = [e for e in S.events if e["kind"] == "file"]
ok(any(e["sev"] == "high" and "invoice.pdf.exe" in e["path"] and len(e["sha256"]) == 64 for e in f), "disguised download caught live with fingerprint")
ok(any(e["sev"] == "medium" and "budget.xlsm" in e["path"] for e in f), "macro file on desktop caught")
open(os.path.join(W, "f1.docx"), "w").write("edited!"); time.sleep(2.2)
ok(any(e["kind"] == "folder" and e["sev"] == "info" for e in S.events), "single change reported as info")
for i in range(5, 30):
    os.rename(os.path.join(W, f"f{i}.docx"), os.path.join(W, f"f{i}.docx.locked"))
time.sleep(2.2)
r = [e for e in S.events if e["kind"] == "ransomware"]; ok(r and r[0]["sev"] == "critical" and "renamed" in r[0]["detail"], "ransomware-style burst detected: " + (r[0]["detail"][:60] if r else ""))
C = tempfile.mkdtemp(); out = S.canary("place", C); ok(out["ok"] and len(out["placed"]) == 2, "tripwires placed")
time.sleep(1.5); ok(not [e for e in S.events if e["kind"] == "tripwire" and e["sev"] == "critical"], "untouched tripwire is quiet")
open(os.path.join(C, dc.CANARY_NAMES[0]), "a").write("ENCRYPTED"); time.sleep(2.2)
t = [e for e in S.events if e["kind"] == "tripwire" and e["sev"] == "critical"]; ok(len(t) == 1, "tripwire change raises one critical alert")
time.sleep(1.5); ok(len([e for e in S.events if e["kind"] == "tripwire" and e["sev"] == "critical"]) == 1, "no repeated alerts for the same trip")
st = S.status(0); ok(st["running"] and st["hour"]["critical"] >= 2 and any(w["id"] == "tripwire" and w["state"] == "alert" for w in st["watchers"]), "status summarises")
ok(len(S.status(st["next"])["events"]) == 0, "since= returns only new events")
r2 = S.canary("remove", C); ok(r2["removed"] == 2 and os.path.exists(os.path.join(C, dc.CANARY_NAMES[0])) and not os.path.exists(os.path.join(C, dc.CANARY_NAMES[1])), "remove deletes only unchanged tripwires it wrote")
ok(os.path.isfile(os.path.join(dc.DATA, "live_events.jsonl")), "events kept on disk")
S.stop(); time.sleep(1.2); ok(not S.running, "stops")
ok(dc.live_auto(True) is True and dc.live_auto() is True and dc.live_auto(False) is False, "auto-start setting saved")
ok(dc.classify("photo.jpg") == (None, None) and dc.classify("cv‮gpj.exe")[0] == "high", "classifier")
print(sum(res), "/", len(res))
