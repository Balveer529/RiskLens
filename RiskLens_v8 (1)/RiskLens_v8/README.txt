RiskLens v8 (release 8.2)
=========================
Cyber-security self-assessment and live protection for small businesses in Kenya.

  RiskLens_v8.html ............ the whole app in one file. Double-click to open.
                                (Live protection and device checks need the version below.)
  run_with_device_protection/ . the full app with live protection and Windows device checks.
                                Double-click run.bat. Start here; see its README.txt.
  source/ ..................... for changing RiskLens:
      modules/ ................ the v8 interface code in numbered parts (01_shell ... 13_pro)
      build.py ................ after editing a module, run  python build.py  to update both apps
      tests/ .................. automated tests (see tests/README.txt)
  CHANGELOG.txt ............... what changed in this release
  AUDIT.txt ................... what was checked, what was corrected and the known limitations

Your data never leaves the computer. RiskLens is a self-assessment and early-warning tool,
not a certification, an audit or an antivirus.

HOW TO START
  Windows ...... open run_with_device_protection and double-click run.bat.
                 Your browser opens http://127.0.0.1:5000. Keep the black window open while you work.
  Mac / Linux .. in a terminal:  cd run_with_device_protection  then  ./run.sh
  Needs Python 3.8 or newer. No other installs and no internet connection.
  Without Python: double-click RiskLens_v8.html (everything except live protection and device checks).
  Upgrading: start the new run.bat from the same place, in the same browser. Your encrypted data is kept
  and updated to the new format automatically; nothing is deleted. Download a backup first to be safe.
