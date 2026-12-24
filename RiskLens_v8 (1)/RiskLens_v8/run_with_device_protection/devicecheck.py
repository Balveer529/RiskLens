"""RiskLens device protection checks.

Everything here is READ-ONLY. Nothing is changed, quarantined, deleted or sent anywhere.
This is not an antivirus. It reports the state of Windows' own protection, looks for risky files
by simple rules, and tells you when files in a folder you chose have changed.
"""
import base64, hashlib, json, os, re, subprocess, tempfile, threading, time
from datetime import datetime

IS_WIN = os.name == "nt"
NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
RISKY_PORTS = {21: "FTP", 23: "Telnet", 135: "Windows RPC", 139: "NetBIOS", 445: "File sharing (SMB)",
               3389: "Remote Desktop", 5900: "VNC remote screen", 5985: "Windows remote management",
               5986: "Windows remote management (TLS)"}


def _ps(script, timeout=90):
    full = "[Console]::OutputEncoding=[Text.Encoding]::UTF8;\n$ErrorActionPreference='SilentlyContinue';\n" + script
    enc = base64.b64encode(full.encode("utf-16-le")).decode()
    r = subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-EncodedCommand", enc],
                       capture_output=True, timeout=timeout, creationflags=NOWIN)
    return r.stdout.decode("utf-8", "replace").strip()


SCAN_PS = r"""
$o=@{}
$mp=Get-MpComputerStatus
if($mp){$o.defender=@{rt=[bool]$mp.RealTimeProtectionEnabled;av=[bool]$mp.AntivirusEnabled;sigAge=[int]$mp.AntivirusSignatureAge;tamper=[bool]$mp.IsTamperProtected;quick="$($mp.QuickScanEndTime)"}}
$fw=@(Get-NetFirewallProfile); if($fw.Count){$o.firewall=@($fw|ForEach-Object{@{n="$($_.Name)";e=[bool]$_.Enabled}})}
try{$v=(New-Object -ComObject Shell.Application).NameSpace($env:SystemDrive).Self.ExtendedProperty('System.Volume.BitLockerProtection'); if($v -ne $null){$o.bitlocker=[int]$v}}catch{}
try{$au=(New-Object -ComObject Microsoft.Update.AutoUpdate).Results.LastInstallationSuccessDate; if($au){$o.lastUpdate=$au.ToString('yyyy-MM-dd')}}catch{}
$hf=Get-HotFix|Where-Object{$_.InstalledOn}|Sort-Object InstalledOn -Descending|Select-Object -First 1; if($hf){$o.hotfix=$hf.InstalledOn.ToString('yyyy-MM-dd')}
$o.uac=(Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System').EnableLUA
$o.rdpDeny=(Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server').fDenyTSConnections
$o.autologon="$((Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Winlogon').AutoAdminLogon)"
$g=Get-LocalUser -Name Guest; if($g){$o.guest=[bool]$g.Enabled}
$ad=@(Get-LocalGroupMember -Group Administrators|ForEach-Object{"$($_.Name)"}); $o.admins=$ad
try{$o.secureBoot=[bool](Confirm-SecureBootUEFI)}catch{}
$sc=Get-SmbServerConfiguration; if($sc){$o.smb1=[bool]$sc.EnableSMB1Protocol}
$pf=Get-MpPreference; if($pf){$o.pua=[int]$pf.PUAProtection}
$it=(Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System').InactivityTimeoutSecs; if($it){$o.lockSecs=[int]$it}
$ss=Get-ItemProperty 'HKCU:\Control Panel\Desktop'; if($ss -and "$($ss.ScreenSaveIsSecure)" -eq '1' -and "$($ss.ScreenSaveActive)" -ne '0' -and $ss.ScreenSaveTimeOut){$s2=[int]$ss.ScreenSaveTimeOut; if(-not $o.lockSecs -or $s2 -lt $o.lockSecs){$o.lockSecs=$s2}}
if(-not $o.lockSecs){$o.lockSecs=0}
$na=(net accounts) -join "`n"; if($na -match 'Minimum password length\s+(\d+)'){$o.minPw=[int]$matches[1]}
$o.listen=@(Get-NetTCPConnection -State Listen|Where-Object{$_.LocalAddress -in '0.0.0.0','::'}|Select-Object -ExpandProperty LocalPort -Unique|Sort-Object)
$o.startup=@(Get-CimInstance Win32_StartupCommand|Select-Object -First 60|ForEach-Object{@{name="$($_.Name)";cmd="$($_.Command)"}})
$os=Get-CimInstance Win32_OperatingSystem; if($os){$o.os="$($os.Caption) (build $($os.BuildNumber))"}
$o|ConvertTo-Json -Depth 5 -Compress
"""


def _list(x):
    return x if isinstance(x, list) else ([] if x is None else [x])


def _days_ago(s):
    try:
        return (datetime.now() - datetime.strptime(s[:10], "%Y-%m-%d")).days
    except Exception:
        return None


def analyze(raw):
    """Turn raw facts into plain-language checks. Pure function, unit-tested."""
    out = []

    def add(id, title, state, detail, fix="", qid=None):
        out.append({"id": id, "title": title, "state": state, "detail": detail, "fix": fix, "qid": qid})

    d = raw.get("defender")
    if not d:
        add("av", "Antivirus", "unknown", "Windows Defender details were not available. If you use another antivirus, check its own console.",
            "Open your antivirus and confirm real-time protection is on and signatures are current.", "ep_q1")
    elif not d.get("rt") or not d.get("av"):
        add("av", "Antivirus real-time protection", "bad", "Windows Defender real-time protection is OFF.",
            "Windows Security > Virus & threat protection > turn on Real-time protection (unless another antivirus is active).", "ep_q1")
    elif d.get("sigAge", 0) > 7:
        add("av", "Antivirus signatures", "warn", f"Protection is on, but signatures are {d['sigAge']} days old.",
            "Windows Security > Virus & threat protection > Check for updates.", "ep_q1")
    else:
        add("av", "Antivirus", "ok", f"Windows Defender real-time protection is on; signatures are {d.get('sigAge', 0)} day(s) old.", "", "ep_q1")
    if d and not d.get("tamper"):
        add("tamper", "Tamper protection", "warn", "Defender tamper protection is off, so malware could switch protection off.",
            "Windows Security > Virus & threat protection > Manage settings > Tamper Protection.")
    fw = _list(raw.get("firewall"))
    if not fw:
        add("fw", "Firewall", "unknown", "Firewall status could not be read.", "Windows Security > Firewall & network protection.", "ns_q1")
    elif all(p.get("e") for p in fw):
        add("fw", "Firewall", "ok", "Windows Firewall is on for all network profiles.", "", "ns_q1")
    else:
        off = ", ".join(p.get("n", "?") for p in fw if not p.get("e"))
        add("fw", "Firewall", "bad", f"Windows Firewall is OFF for: {off}.", "Windows Security > Firewall & network protection > turn it on for each profile.", "ns_q1")
    b = raw.get("bitlocker")
    if b is None:
        add("bitlocker", "Disk encryption", "unknown", "Could not read BitLocker status (some Windows editions, such as Home, do not include it).",
            "Check Settings > Privacy & security > Device encryption, or BitLocker.", "ep_q3")
    elif b in (1, 3, 5):
        add("bitlocker", "Disk encryption", "ok", "The system drive is encrypted with BitLocker.", "", "ep_q3")
    elif b == 0:
        add("bitlocker", "Disk encryption", "bad", "The system drive is NOT encrypted. A lost or stolen laptop would expose its files.",
            "Turn on Device encryption or BitLocker, and save the recovery key somewhere safe.", "ep_q3")
    else:
        add("bitlocker", "Disk encryption", "warn", "Disk encryption is only partly active (for example suspended).", "Open BitLocker settings and resume protection.", "ep_q3")
    days = [x for x in (_days_ago(raw.get("lastUpdate") or ""), _days_ago(raw.get("hotfix") or "")) if x is not None]
    if not days:
        add("updates", "Windows updates", "unknown", "Could not find when updates were last installed.", "Settings > Windows Update > Check for updates.", "pm_q1")
    else:
        n = min(days)
        st = "ok" if n <= 45 else "warn" if n <= 90 else "bad"
        add("updates", "Windows updates", st, f"Updates were last installed about {n} day(s) ago.",
            "" if st == "ok" else "Settings > Windows Update > Check for updates, install them and restart.", "pm_q1")
    if raw.get("uac") == 0:
        add("uac", "User Account Control", "bad", "User Account Control is turned off, so programs can change the system without asking.",
            "Control Panel > User Accounts > Change User Account Control settings.")
    if raw.get("rdpDeny") == 0:
        add("rdp", "Remote Desktop", "warn", "Remote Desktop is enabled. It is a common way in for attackers when exposed to the internet.",
            "Turn it off unless you need it. If you do, use a VPN and strong passwords with MFA.", "ns_q4")
    elif raw.get("rdpDeny") == 1:
        add("rdp", "Remote Desktop", "ok", "Remote Desktop is switched off.", "", "ns_q4")
    if str(raw.get("autologon")) == "1":
        add("autologon", "Automatic sign-in", "bad", "Windows signs in automatically without a password.",
            "Turn off automatic sign-in so the computer asks for a password.")
    if raw.get("guest") is True:
        add("guest", "Guest account", "warn", "The built-in Guest account is enabled.", "Disable the Guest account in Computer Management.")
    ad = _list(raw.get("admins"))
    if ad:
        st = "ok" if len(ad) <= 2 else "warn"
        add("admins", "Administrator accounts", st, f"{len(ad)} account(s) are local administrators: " + ", ".join(map(str, ad[:6])) + ("..." if len(ad) > 6 else ""),
            "" if st == "ok" else "Remove administrator rights from accounts that do not need them. Use a normal account for daily work.", "ac_q3")
    if raw.get("secureBoot") is True:
        add("secureboot", "Secure Boot", "ok", "Secure Boot is on.", "")
    elif raw.get("secureBoot") is False:
        add("secureboot", "Secure Boot", "warn", "Secure Boot is off, which makes boot-level malware easier.", "Turn it on in the computer's firmware (UEFI) settings if it supports it.")
    ports = sorted({int(p) for p in _list(raw.get("listen")) if str(p).isdigit()})
    risky = [p for p in ports if p in RISKY_PORTS]
    if risky:
        add("ports", "Risky services listening", "warn", "These services accept connections from other machines: " + ", ".join(f"{p} ({RISKY_PORTS[p]})" for p in risky) + ".",
            "Turn off services you do not need and make sure your router does not forward these ports.", "ns_q1")
    else:
        add("ports", "Risky services listening", "ok", f"No commonly attacked services are listening ({len(ports)} other port(s) open).", "", "ns_q1")
    susp = [s for s in _list(raw.get("startup")) if isinstance(s, dict) and re.search(r"\\(temp|downloads)\\|\\users\\public\\|\\appdata\\local\\temp", str(s.get("cmd", "")).lower())]
    n = len(_list(raw.get("startup")))
    if susp:
        add("startup", "Start-up programs", "warn", f"{len(susp)} of {n} start-up programs run from a temporary or download folder: " + "; ".join(str(s.get("name")) for s in susp[:4]) + ".",
            "Check each in Task Manager > Startup apps. Programs that start from Temp or Downloads are unusual.")
    elif n:
        add("startup", "Start-up programs", "ok", f"{n} start-up program(s), none from temporary or download folders.", "")
    # ---- further checks (only reported when Windows returned the value) ----
    if raw.get("smb1") is True:
        add("smb1", "Old file-sharing protocol (SMBv1)", "bad", "SMBv1 is switched on. WannaCry and similar ransomware spread through it.",
            "Turn it off: Control Panel > Programs > Turn Windows features on or off > untick SMB 1.0/CIFS File Sharing Support.")
    elif raw.get("smb1") is False:
        add("smb1", "Old file-sharing protocol (SMBv1)", "ok", "SMBv1 is switched off.", "")
    if raw.get("pua") is not None:
        pua = raw.get("pua")
        add("pua", "Block unwanted apps", "ok" if pua == 1 else "warn",
            "Defender blocks potentially unwanted apps (adware, bundled installers)." if pua == 1 else "Defender does not block potentially unwanted apps (adware, bundled installers).",
            "" if pua == 1 else "Windows Security > App & browser control > Reputation-based protection > turn on Potentially unwanted app blocking.")
    if raw.get("lockSecs") is not None:
        s = int(raw.get("lockSecs") or 0)
        if s == 0:
            add("screenlock", "Automatic screen lock", "warn", "No automatic screen lock was found. An unattended computer stays open.",
                "Settings > Accounts > Sign-in options: require sign-in after sleep, and set the screen to turn off after 5 to 15 minutes.")
        else:
            m = round(s / 60)
            add("screenlock", "Automatic screen lock", "ok" if s <= 900 else "warn", f"The screen locks after about {m} minute(s) of inactivity.",
                "" if s <= 900 else "Shorten it to 15 minutes or less.")
    if raw.get("minPw") is not None:
        n = int(raw.get("minPw") or 0)
        add("pwlen", "Password length rule", "ok" if n >= 12 else "warn" if n >= 8 else "bad",
            f"Local accounts must have passwords of at least {n} characters." if n else "Local accounts have no minimum password length.",
            "" if n >= 12 else "Set a minimum of 12 characters (Local Security Policy > Account Policies > Password Policy), or use a Microsoft account or PIN with MFA.", "ac_q1")
    return out


def collect():
    if not IS_WIN:
        return {"supported": False, "os": "This computer is not running Windows. Device checks currently cover Windows only.", "checks": []}
    txt = _ps(SCAN_PS)
    try:
        raw = json.loads(txt)
    except Exception:
        return {"supported": True, "os": "", "checks": [], "error": "The check did not return results. Try again, or run RiskLens as administrator."}
    return {"supported": True, "os": raw.get("os", ""), "checks": analyze(raw), "when": datetime.now().strftime("%Y-%m-%d %H:%M")}


# ---------- Windows Defender (uses the antivirus already on the machine) ----------
_job = {"state": "idle", "started": None, "finished": None, "msg": ""}
_lock = threading.Lock()


def defender_start():
    if not IS_WIN:
        return {"ok": False, "error": "Windows Defender scans are only available on Windows."}
    with _lock:
        if _job["state"] == "running":
            return {"ok": False, "error": "A scan is already running."}
        _job.update(state="running", started=time.time(), finished=None, msg="")

    def run():
        try:
            out = _ps("Start-MpScan -ScanType QuickScan; if($?){'OK'}else{'FAIL'}", timeout=3600)
            ok = out.strip().endswith("OK")
            with _lock:
                _job.update(state="done" if ok else "failed", finished=time.time(),
                            msg="" if ok else "Windows would not start the scan. Try running RiskLens as administrator, or start a scan from Windows Security.")
        except Exception:
            with _lock:
                _job.update(state="failed", finished=time.time(), msg="The scan could not be started.")
    threading.Thread(target=run, daemon=True).start()
    return {"ok": True}


_threat_cache = {"t": 0, "v": []}


def defender_status():
    with _lock:
        j = dict(_job)
    threats = _threat_cache["v"]
    if IS_WIN and j["state"] != "running" and time.time() - _threat_cache["t"] > 15:
        txt = _ps(r"""$t=@(Get-MpThreat); $d=@(Get-MpThreatDetection|Sort-Object InitialDetectionTime -Descending|Select-Object -First 10)
$r=foreach($x in $d){$n=($t|Where-Object{$_.ThreatID -eq $x.ThreatID}|Select-Object -First 1).ThreatName; @{name="$n";when=$x.InitialDetectionTime.ToString('s');where=(@($x.Resources) -join '; ');proc="$($x.ProcessName)"}}
@($r)|ConvertTo-Json -Compress""")
        try:
            v = json.loads(txt) if txt and txt != "null" else []
            threats = _list(v)
        except Exception:
            threats = []
        _threat_cache.update(t=time.time(), v=threats)
    return {"state": j["state"], "msg": j["msg"], "seconds": int((j["finished"] or time.time()) - j["started"]) if j["started"] else 0, "threats": threats}


# ---------- risky-file finder (simple rules, not an antivirus) ----------
EXEC = {".exe", ".scr", ".bat", ".cmd", ".com", ".vbs", ".vbe", ".js", ".jse", ".wsf", ".ps1", ".msi", ".jar", ".hta", ".lnk", ".pif"}
DOC = {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".jpg", ".jpeg", ".png", ".gif", ".zip", ".rtf"}
MACRO = {".docm", ".xlsm", ".pptm"}
IMAGES = {".iso", ".img"}
MAX_FILES = 20000


def sha256_file(p, limit=300 * 1024 * 1024):
    try:
        if os.path.getsize(p) > limit:
            return None
        h = hashlib.sha256()
        with open(p, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        return h.hexdigest()
    except OSError:
        return None


def known_folder(where, custom=""):
    home = os.path.expanduser("~")
    if where == "downloads":
        return os.path.join(home, "Downloads")
    if where == "desktop":
        for p in (os.path.join(home, "Desktop"), os.path.join(home, "OneDrive", "Desktop")):
            if os.path.isdir(p):
                return p
        return os.path.join(home, "Desktop")
    if where == "temp":
        return tempfile.gettempdir()
    return custom


def _walk(path, depth=3):
    base = os.path.abspath(path).rstrip(os.sep).count(os.sep)
    n = 0
    for root, dirs, files in os.walk(path, followlinks=False):
        if root.count(os.sep) - base >= depth:
            dirs[:] = []
        for f in files:
            n += 1
            if n > MAX_FILES:
                return
            yield os.path.join(root, f)


def scan_files(path):
    if not path or not os.path.isdir(path):
        return {"ok": False, "error": "That folder was not found."}
    now = time.time(); found = []; seen = 0
    for p in _walk(path):
        seen += 1
        name = os.path.basename(p); low = name.lower(); ext = os.path.splitext(low)[1]
        why = sev = None
        if "‮" in name:
            sev, why = "high", "The name contains a hidden right-to-left character, a trick used to disguise the real file type."
        elif ext in EXEC and os.path.splitext(low[:-len(ext)])[1] in DOC:
            sev, why = "high", f"Double extension: looks like a {os.path.splitext(low[:-len(ext)])[1]} document but is really a {ext} program."
        elif ext in MACRO:
            sev, why = "medium", "Macro-enabled Office file. Macros are a common way to deliver malware. Only open if you expected it."
        elif ext in EXEC:
            sev, why = "medium" if ext not in (".lnk",) else "info", f"A {ext} program or script. Run only if you know where it came from."
        elif ext in IMAGES:
            sev, why = "info", "Disk image file. Sometimes used to deliver malware. Check it came from a trusted source."
        if why:
            try:
                st = os.stat(p)
            except OSError:
                continue
            found.append({"path": p, "sev": sev, "why": why, "size": st.st_size,
                          "modified": datetime.fromtimestamp(st.st_mtime).strftime("%Y-%m-%d"),
                          "recent": (now - st.st_mtime) < 7 * 86400,
                          "sha256": sha256_file(p) if sev in ("high", "medium") else None})
    order = {"high": 0, "medium": 1, "info": 2}
    found.sort(key=lambda x: (order[x["sev"]], not x["recent"], x["path"]))
    return {"ok": True, "scanned": seen, "truncated": seen >= MAX_FILES, "findings": found[:200], "total": len(found)}


# ---------- folder change monitor (file integrity) ----------
def _store(path):
    os.makedirs(DATA, exist_ok=True)
    return os.path.join(DATA, "fim_" + hashlib.sha256(os.path.realpath(path).lower().encode()).hexdigest()[:16] + ".json")


def _snapshot(path):
    files = {}
    for p in _walk(path, depth=12):
        try:
            st = os.stat(p)
        except OSError:
            continue
        files[os.path.relpath(p, path)] = [st.st_size, int(st.st_mtime), sha256_file(p)]
    return files


def fim_baseline(path):
    if not path or not os.path.isdir(path):
        return {"ok": False, "error": "That folder was not found."}
    snap = _snapshot(path)
    if len(snap) >= MAX_FILES:
        return {"ok": False, "error": f"That folder has more than {MAX_FILES} files. Choose a smaller folder."}
    rec = {"path": os.path.realpath(path), "created": datetime.now().strftime("%Y-%m-%d %H:%M"), "files": snap}
    with open(_store(path), "w", encoding="utf-8") as f:
        json.dump(rec, f)
    return {"ok": True, "files": len(snap), "created": rec["created"]}


def fim_check(path):
    fp = _store(path) if path else ""
    if not fp or not os.path.isfile(fp):
        return {"ok": False, "error": "No baseline for that folder yet. Create one first."}
    with open(fp, encoding="utf-8") as f:
        base = json.load(f)
    if not os.path.isdir(path):
        return {"ok": False, "error": "That folder no longer exists."}
    now = _snapshot(path); old = base["files"]
    added = sorted(k for k in now if k not in old); removed = sorted(k for k in old if k not in now)
    changed = sorted(k for k in now if k in old and (now[k][2] != old[k][2] if now[k][2] and old[k][2] else now[k][:2] != old[k][:2]))
    return {"ok": True, "baseline": base["created"], "files": len(now), "added": added[:200], "removed": removed[:200], "changed": changed[:200],
            "counts": {"added": len(added), "removed": len(removed), "changed": len(changed)}}


def fim_list():
    out = []
    if os.path.isdir(DATA):
        for n in sorted(os.listdir(DATA)):
            if n.startswith("fim_") and n.endswith(".json"):
                try:
                    with open(os.path.join(DATA, n), encoding="utf-8") as f:
                        r = json.load(f)
                    out.append({"path": r["path"], "created": r["created"], "files": len(r["files"])})
                except Exception:
                    pass
    return {"ok": True, "items": out}


def fim_delete(path):
    fp = _store(path) if path else ""
    if fp and os.path.isfile(fp):
        os.remove(fp)
    return {"ok": True}


# =====================================================================================
# LIVE PROTECTION (v8): a background watcher that reports changes as they happen.
# It only reads, except for tripwire files that you choose to place yourself.
# =====================================================================================
LIVE_PS = r"""
$o=@{}
$mp=Get-MpComputerStatus; if($mp){$o.rt=[bool]$mp.RealTimeProtectionEnabled}
$fw=@(Get-NetFirewallProfile); if($fw.Count){$o.fw=@($fw|ForEach-Object{@{n="$($_.Name)";e=[bool]$_.Enabled}})}
$o.listen=@(Get-NetTCPConnection -State Listen|Where-Object{$_.LocalAddress -in '0.0.0.0','::'}|Select-Object -ExpandProperty LocalPort -Unique|Sort-Object)
$o.startup=@(Get-CimInstance Win32_StartupCommand|Select-Object -First 80|ForEach-Object{@{name="$($_.Name)";cmd="$($_.Command)"}})
$o.admins=@(Get-LocalGroupMember -Group Administrators|ForEach-Object{"$($_.Name)"})
$o.usb=@(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2"|ForEach-Object{"$($_.DeviceID) $($_.VolumeName)"})
$d=Get-MpThreatDetection|Sort-Object InitialDetectionTime -Descending|Select-Object -First 1
if($d){$t=(Get-MpThreat|Where-Object{$_.ThreatID -eq $d.ThreatID}|Select-Object -First 1).ThreatName; $o.det=@{when=$d.InitialDetectionTime.ToString('s');name="$t";where=(@($d.Resources) -join '; ')}}
$o|ConvertTo-Json -Depth 4 -Compress
"""
CANARY_NAMES = ["!RiskLens-tripwire.docx", "zzz-RiskLens-tripwire.xlsx"]
CANARY_TEXT = ("RiskLens tripwire file. Please do not open, edit, move or delete it.\n"
               "If this file changes, RiskLens raises an alert because ransomware usually encrypts every file in a folder.\n")
BURST = 20          # this many file changes in one pass over a watched folder looks like ransomware
FILE_EVERY, WIN_EVERY = 5, 60


def classify(name):
    """Same rules as the suspicious-file finder, for one file name."""
    low = name.lower(); ext = os.path.splitext(low)[1]
    if "‮" in name:
        return "high", "The name hides its real type with a right-to-left character."
    inner = os.path.splitext(low[:-len(ext)])[1] if ext else ""
    if ext in EXEC and inner in DOC:
        return "high", f"Disguised program: looks like a {inner} file but is a {ext} program."
    if ext in MACRO:
        return "medium", "Macro-enabled Office file. Open only if you expected it."
    if ext in EXEC and ext != ".lnk":
        return "medium", f"New {ext} program or script."
    if ext in IMAGES:
        return "info", "New disk image file."
    return None, None


class Sentinel:
    def __init__(self):
        self.lock = threading.Lock(); self.events = []; self.next_id = 1; self.stop_evt = threading.Event(); self.thread = None
        self.started = None; self.cycles = 0; self.last_cycle = None; self.last_win = 0; self.win = None; self.win_note = ""
        self.spots = {}; self.quick = {}; self.tripped = set(); self.drives = None; self.errors = 0

    # ---- events ----
    def emit(self, sev, kind, title, detail="", path="", extra=None):
        e = {"id": 0, "t": datetime.now().strftime("%Y-%m-%dT%H:%M:%S"), "sev": sev, "kind": kind, "title": title[:200], "detail": str(detail)[:400], "path": str(path)[:400]}
        if extra:
            e.update(extra)
        with self.lock:
            e["id"] = self.next_id; self.next_id += 1
            self.events.append(e); self.events = self.events[-500:]
        try:
            os.makedirs(DATA, exist_ok=True)
            p = os.path.join(DATA, "live_events.jsonl")
            if os.path.isfile(p) and os.path.getsize(p) > 2_000_000:
                os.replace(p, p + ".old")
            with open(p, "a", encoding="utf-8") as f:
                f.write(json.dumps(e) + "\n")
        except OSError:
            pass
        return e

    # ---- control ----
    @property
    def running(self):
        return bool(self.thread and self.thread.is_alive() and not self.stop_evt.is_set())

    def start(self):
        if self.running:
            return
        self.stop_evt.clear(); self.started = time.time(); self.cycles = 0
        self.spots = {k: self._spot_snap(p) for k, p in self._spot_paths().items()}
        self.quick = {p: self._quick(p) for p in self._watched()}
        self.drives = self._drives_local()
        self.thread = threading.Thread(target=self._loop, daemon=True, name="risklens-live"); self.thread.start()
        self.emit("info", "system", "Live protection started", f"Watching {len(self.spots)} download and desktop locations, {len(self.quick)} watched folder(s) and {len(self._canaries())} tripwire file(s).")

    def stop(self):
        if self.running:
            self.stop_evt.set(); self.emit("info", "system", "Live protection stopped", "")

    def _loop(self):
        while not self.stop_evt.is_set():
            t0 = time.time()
            try:
                self.cycle()
            except Exception as ex:      # never let one bad pass stop the watcher
                self.errors += 1
                if self.errors in (1, 10, 100):
                    self.emit("info", "system", "A live check failed and was skipped", type(ex).__name__)
            self.stop_evt.wait(max(1, FILE_EVERY - (time.time() - t0)))

    def cycle(self):
        self.cycles += 1; self.last_cycle = time.time()
        self._check_spots(); self._check_watched(); self._check_canaries(); self._check_drives()
        if IS_WIN and time.time() - self.last_win >= WIN_EVERY and not getattr(self, "_winbusy", False):
            self.last_win = time.time(); self._winbusy = True
            def run():
                try:
                    self._check_windows()
                finally:
                    self._winbusy = False
            threading.Thread(target=run, daemon=True).start()

    # ---- 1. new risky files in Downloads, Desktop and Temp ----
    def _spot_paths(self):
        return {k: known_folder(k) for k in ("downloads", "desktop", "temp") if os.path.isdir(known_folder(k))}

    def _spot_snap(self, path):
        out = {}
        for p in _walk(path, depth=2):
            if len(out) >= 4000:
                break
            try:
                out[p] = os.stat(p).st_mtime
            except OSError:
                pass
        return out

    def _check_spots(self):
        for k, path in self._spot_paths().items():
            now = self._spot_snap(path); old = self.spots.get(k, {})
            for p, m in now.items():
                if p in old and old[p] == m:
                    continue
                sev, why = classify(os.path.basename(p))
                if sev and sev != "info":
                    self.emit("high" if sev == "high" else "medium", "file", ("Disguised program appeared" if sev == "high" else "New program or macro file") + f" in {k.capitalize()}",
                              why, p, {"sha256": sha256_file(p)})
            self.spots[k] = now

    # ---- 2. watched folders: tampering and ransomware-like bursts ----
    def _watched(self):
        return [i["path"] for i in fim_list()["items"] if os.path.isdir(i["path"])]

    def _quick(self, path):
        out = {}
        for p in _walk(path, depth=12):
            try:
                st = os.stat(p); out[os.path.relpath(p, path)] = (st.st_size, int(st.st_mtime))
            except OSError:
                pass
        return out

    def _check_watched(self):
        paths = self._watched()
        for path in paths:
            now = self._quick(path); old = self.quick.get(path)
            self.quick[path] = now
            if old is None:
                continue
            added = [k for k in now if k not in old]; removed = [k for k in old if k not in now]
            changed = [k for k in now if k in old and now[k] != old[k] and not os.path.basename(k).startswith(("!RiskLens-tripwire", "zzz-RiskLens-tripwire"))]
            n = len(added) + len(removed) + len(changed)
            if not n:
                continue
            renamed = sum(1 for r in removed if any(a.startswith(r + ".") for a in added))
            if n >= BURST or renamed >= 3:
                self.emit("critical", "ransomware", "Possible ransomware: many files changed at once",
                          f"{len(changed)} changed, {len(added)} added, {len(removed)} removed in {FILE_EVERY} seconds" + (f"; {renamed} renamed with a new extension" if renamed else "") +
                          ". Disconnect this computer from the network now and check the folder.", path, {"count": n})
            else:
                ex = (changed + added + removed)[:3]
                self.emit("info", "folder", f"{n} file change{'s' if n > 1 else ''} in a watched folder", ", ".join(ex) + ("…" if n > 3 else ""), path)
        for gone in [p for p in self.quick if p not in paths]:
            self.quick.pop(gone, None)

    # ---- 3. tripwire (canary) files ----
    def _canaries(self):
        try:
            with open(os.path.join(DATA, "canaries.json"), encoding="utf-8") as f:
                L = json.load(f)
            return L if isinstance(L, list) else []
        except (OSError, ValueError):
            return []

    def _save_canaries(self, L):
        os.makedirs(DATA, exist_ok=True)
        with open(os.path.join(DATA, "canaries.json"), "w", encoding="utf-8") as f:
            json.dump(L, f)

    def _check_canaries(self):
        for c in self._canaries():
            p = c.get("path", ""); key = p + "|" + c.get("sha", "")
            if key in self.tripped:
                continue
            state = "missing" if not os.path.exists(p) else ("changed" if sha256_file(p) != c.get("sha") else "")
            if state:
                self.tripped.add(key)
                self.emit("critical", "tripwire", f"Tripwire file {state}: possible ransomware or tampering",
                          "A file nobody should touch was " + ("deleted or renamed" if state == "missing" else "modified") + ". Disconnect from the network and check this folder.", p)

    def canary(self, action, folder):
        folder = os.path.realpath(folder or "")
        L = self._canaries()
        if action == "place":
            if not os.path.isdir(folder):
                return {"ok": False, "error": "That folder was not found."}
            made = []
            for n in CANARY_NAMES:
                p = os.path.join(folder, n)
                if not os.path.exists(p):
                    with open(p, "w", encoding="utf-8") as f:
                        f.write(CANARY_TEXT)
                if not any(c["path"] == p for c in L):
                    L.append({"path": p, "sha": sha256_file(p), "placed": datetime.now().strftime("%Y-%m-%d %H:%M")}); made.append(p)
            self._save_canaries(L)
            self.emit("info", "tripwire", "Tripwire files placed", folder, folder)
            return {"ok": True, "placed": made}
        if action == "remove":
            keep, n = [], 0
            for c in L:
                if os.path.dirname(c["path"]) == folder:
                    try:
                        if os.path.isfile(c["path"]) and sha256_file(c["path"]) == c["sha"]:
                            os.remove(c["path"])            # only a file RiskLens wrote and nobody changed
                    except OSError:
                        pass
                    n += 1
                else:
                    keep.append(c)
            self._save_canaries(keep)
            return {"ok": True, "removed": n}
        return {"ok": False, "error": "Unknown action."}

    # ---- 4. removable drives ----
    def _drives_local(self):
        if IS_WIN:
            return None
        found = set()
        for base in ("/media", "/run/media", "/Volumes", "/mnt"):
            try:
                for a in os.scandir(base):
                    if a.is_dir():
                        subs = [b.path for b in os.scandir(a.path) if b.is_dir()] if base in ("/media", "/run/media") else [a.path]
                        found.update(subs)
            except OSError:
                pass
        return found

    def _check_drives(self):
        if IS_WIN:
            return
        now = self._drives_local()
        for d in sorted(now - (self.drives or set())):
            self.emit("medium", "usb", "Removable or new drive connected", "Scan it before opening files from it.", d)
        self.drives = now

    # ---- 5. Windows protection state ----
    def _check_windows(self):
        try:
            raw = json.loads(_ps(LIVE_PS, timeout=45) or "null")
        except Exception:
            self.win_note = "Windows did not answer this time."; return
        if not isinstance(raw, dict):
            self.win_note = "Windows did not answer this time."; return
        old, self.win, self.win_note = self.win, raw, ""
        if old is None:
            if raw.get("rt") is False:
                self.emit("high", "defender", "Defender real-time protection is off", "Turn it on in Windows Security unless another antivirus is active.")
            return
        if old.get("rt") is True and raw.get("rt") is False:
            self.emit("critical", "defender", "Defender real-time protection was switched OFF", "Malware often does this first. If you did not, investigate now.")
        if old.get("rt") is False and raw.get("rt") is True:
            self.emit("info", "defender", "Defender real-time protection is back on", "")
        of = {p.get("n"): p.get("e") for p in _list(old.get("fw"))}
        for p in _list(raw.get("fw")):
            if of.get(p.get("n")) is True and p.get("e") is False:
                self.emit("high", "firewall", f"Firewall switched off for the {p.get('n')} profile", "Turn it back on in Windows Security.")
        newp = sorted(set(_list(raw.get("listen"))) - set(_list(old.get("listen"))))
        for port in newp:
            try:
                port = int(port)
            except (TypeError, ValueError):
                continue
            self.emit("high" if port in RISKY_PORTS else "info", "network", f"New service listening on port {port}" + (f" ({RISKY_PORTS[port]})" if port in RISKY_PORTS else ""),
                      "Other machines can now connect to this port.")
        oldn = {(s.get("name"), s.get("cmd")) for s in _list(old.get("startup")) if isinstance(s, dict)}
        for s in _list(raw.get("startup")):
            if isinstance(s, dict) and (s.get("name"), s.get("cmd")) not in oldn:
                odd = re.search(r"\\(temp|downloads)\\|\\users\\public\\|\\appdata\\local\\temp", str(s.get("cmd", "")).lower())
                self.emit("high" if odd else "medium", "startup", f"New start-up program: {s.get('name')}", str(s.get("cmd")), "")
        for a in sorted(set(_list(raw.get("admins"))) - set(_list(old.get("admins")))):
            self.emit("high", "accounts", f"New administrator account: {a}", "Check that this was intended.")
        for u in sorted(set(_list(raw.get("usb"))) - set(_list(old.get("usb")))):
            self.emit("medium", "usb", f"USB drive connected: {u}", "Scan it before opening files from it.")
        od, nd = old.get("det") or {}, raw.get("det") or {}
        if nd.get("when") and nd.get("when") != od.get("when"):
            self.emit("critical", "defender", f"Defender detected a threat: {nd.get('name') or 'unknown'}", nd.get("where", ""), "")

    # ---- status for the app ----
    def status(self, since=0):
        with self.lock:
            ev = [e for e in self.events if e["id"] > since][-200:]
            hour = [e for e in self.events if e["t"] >= datetime.fromtimestamp(time.time() - 3600).strftime("%Y-%m-%dT%H:%M:%S")]
        can = self._canaries()
        spots = self._spot_paths()
        w = [{"id": "files", "name": "New files", "detail": ", ".join(k.capitalize() for k in spots) or "No folders found", "state": "on" if self.running and spots else "off"},
             {"id": "folders", "name": "Watched folders", "detail": f"{len(self.quick)} folder(s) checked every {FILE_EVERY} s" if self.quick else "None yet: add one under Device Protection", "state": "on" if self.running and self.quick else "idle"},
             {"id": "tripwire", "name": "Ransomware tripwires", "detail": f"{len(can)} file(s), {len([c for c in can if c['path'] + '|' + c['sha'] in self.tripped])} tripped" if can else "None placed", "state": ("alert" if any(c['path'] + '|' + c['sha'] in self.tripped for c in can) else "on") if self.running and can else "idle"},
             {"id": "usb", "name": "Removable drives", "detail": "Watching for new drives", "state": "on" if self.running else "off"},
             {"id": "windows", "name": "Windows protection", "detail": (self.win_note or (f"Defender {'on' if (self.win or {}).get('rt') else 'OFF'} · checked every {WIN_EVERY} s" if self.win else "First check pending")) if IS_WIN else "Windows only", "state": ("on" if self.running else "off") if IS_WIN else "na"}]
        return {"ok": True, "running": self.running, "windows": IS_WIN, "started": self.started, "uptime": int(time.time() - self.started) if self.running and self.started else 0,
                "cycles": self.cycles, "last": self.last_cycle, "now": time.time(), "next": self.next_id - 1, "events": ev, "hour": {s: sum(1 for e in hour if e["sev"] == s) for s in ("critical", "high", "medium", "info")},
                "watchers": w, "canaries": [{"path": c["path"], "placed": c.get("placed", ""), "tripped": c["path"] + "|" + c["sha"] in self.tripped} for c in can], "auto": live_auto()}


def live_auto(value=None):
    p = os.path.join(DATA, "live.json")
    if value is not None:
        os.makedirs(DATA, exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            json.dump({"auto": bool(value)}, f)
        return bool(value)
    try:
        with open(p, encoding="utf-8") as f:
            return bool(json.load(f).get("auto"))
    except (OSError, ValueError):
        return False


SENTINEL = Sentinel()
