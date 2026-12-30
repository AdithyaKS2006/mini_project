# CyberNyaya — Demo Script (5 minutes)
## "Did our fix actually work?"

### BEFORE YOU START
Run: bash start_cybernyaya_demo.sh
Login as: admin@cybernyaya.demo / DemoSecure2026!

---

### MINUTE 1: The Problem Statement

Say this:
"In India, 15 million cybercrimes are reported annually.
Every police officer investigates the SAME UPI fraud pattern 
for the 500th time with no memory of what worked before.
Evidence gets challenged in court because there is no 
tamper-proof chain of custody.
CyberNyaya solves both problems."

Action: Show the Command Center dashboard.
Point to: "₹85,000 recovered" and "54-minute response time"

Say: "This cyber cell resolved a UPI fraud and got the money 
back in 54 minutes. Industry average is 4+ hours — if ever."

---

### MINUTE 2: A New Complaint Arrives

Action: Click "Log Complaint" (was Submit IoC)
Fill in:
  - Offence Type: Phishing/Vishing
  - Value: hdfc-reward-point.net (a new phishing domain)
  - Case Number: CC/HBL/2026/007
  - Amount Lost: ₹28,000

Click Submit.

Say: "Our ML ensemble — XGBoost, Random Forest, SVM — 
just classified this as phishing with 91% confidence.
But watch what happens next."

---

### MINUTE 3: Institutional Memory Fires

Action: Click "History" button on the new complaint row.

What they see: HistoricalMatchesModal opens.
It shows: "7 similar phishing domain cases. 
Domain takedown + DNS blacklist worked in 6/7 cases 
with 88% effectiveness score. IP blocking alone FAILED 
in 1 case — attacker rotated C2."

Say: "This is the difference. CrowdStrike says 
'Phishing detected.' We say: 'This exact attack type 
was seen 7 times. Here is what worked, here is what 
FAILED and why, and here are the IPC sections to file 
under. Do you want to apply the proven sequence?'"

Action: Click "Apply Proven Fix"
Show: Status changes to "Resolved". Timer shows response time.

---

### MINUTE 4: The Evidence Vault

Action: Navigate to Evidence Vault.
Drag any file (a screenshot) to the upload zone.

What they see: SHA-256 computed instantly in browser.

Say: "Every piece of evidence is fingerprinted 
the moment it is collected — before anyone can tamper with it. 
This hash is written to the Polygon blockchain."

Action: Click "Download Certificate"
Show: PDF certificate opens with QR code.

Say: "The officer prints this certificate and 
attaches it to the physical case file. 
When a defense lawyer challenges the evidence in court 
2 years later, the judge scans this QR code and sees 
'Verified: this exact file, unchanged, collected on [date].' 
That is Section 65B compliance without any technical expertise."

---

### MINUTE 5: The Learning Loop

Action: Navigate to Playbook Memory.
Show: The list of past resolutions with effectiveness scores.

Point to the FAILED case: "IP block alone: 25% effectiveness"
Point to the successful case: "Domain takedown: 88% effectiveness"

Say: "Every resolution teaches the system. 
The more cases your cyber cell handles, 
the smarter the recommendations become. 
This is what no other platform offers — 
institutional memory that actually learns 
whether the fix worked."

Final statement:
"CyberNyaya is not another Splunk clone.
It is purpose-built for Indian cyber cells.
It speaks IPC sections, not MITRE ATT&CK.
It generates court-admissible certificates, not dashboards.
And it learns from every case your team closes."
