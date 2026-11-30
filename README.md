# Family Laundry (Laundry Loop)

A simple, login-free weekly laundry scheduler for a shared household—with real-time multi-phone sync via Firebase Firestore, manual rain delay prioritization, optional guest loads, and per-device reminders.

---

## 📱 Download & Install

### Android App (Direct APK Download)
Download the latest Android APK directly—no GitHub login required:

👉 **[Download family-laundry.apk](https://github.com/AndheraYoddha/LaundryLoopPub/releases/latest/download/family-laundry.apk)**

**Quick Android Install Steps:**
1. Tap the download link above on your Android phone to download `family-laundry.apk`.
2. Open the downloaded file from your notifications or **Files / Downloads** app.
3. If prompted, tap **Settings** and enable **Install unknown apps** for your browser or file manager, then tap **Install**.

### iPhone / Web App (Safari)
Open the live web app on Safari:

👉 **https://gen-lang-client-0213981754.web.app**

To install on iPhone: tap **Share (`□↑`) → Add to Home Screen → Add**.

---

## 🔄 How Syncing Works (No Login Required)

1. Open the app on the first phone and tap **Generate Random Code** (e.g., `home-4k9x`) or enter your own 4–32 character Household Code, then tap **Join Household**.
2. On every other family phone, enter the **same Household Code**.
3. The app silently starts an anonymous Firebase session in the background—no email, password, or Google sign-in needed.
4. Any status update (`Start Wash`, `Start Drying`, `Mark Done`), note, rain delay, or guest load syncs across all devices in real time.

> You can view, copy, or switch your Household Code anytime in **Settings** (gear icon).

---

## ✨ Key Features
- **2-2-2-1 Weekly Rotation:** Fair recurring schedule (2 days each for Payal, Ashok, and Arman + Sunday Shared Bedding).
- **One-Tap Status Progression:** Clean load cards with single primary action (`Start Wash` → `Start Drying` → `Mark Done`) and dropdown menu for Rain Delay, Notes, and deletion of one-off loads.
- **Rain Delay Priority:** Postponed loads keep their earlier priority so skipped turns aren't forgotten.
- **Optional Guest Loads:** Schedule extra visitor laundry without disrupting the family rotation.
- **Per-Device Phone Reminders:** Each phone stores its own reminder time and person selection locally.

---

## 🛠️ Local Development

```bash
npm install --legacy-peer-deps
npm run dev
```

Build and test commands:
- `npm test` — Run schedule & notification unit tests
- `npm run lint` — TypeScript check (`tsc --noEmit`)
- `npm run build` — Production Vite bundle (`dist/`)
- `npm run snapshot` — Export active codebase into `CODEBASE_SNAPSHOT.md`

---

## 📄 Privacy & Terms
- [Privacy Policy (`PRIVACY.md`)](./PRIVACY.md)
- [Terms and Conditions (`TERMS.md`)](./TERMS.md)
