# Privacy Policy — Family Laundry (Laundry Loop)

**Last updated:** November 30, 2026

Family Laundry ("Laundry Loop") is designed for simple, private household coordination without user accounts.

## 1. No Personal Accounts or Credentials Collected
- This app does **not** require or collect email addresses, passwords, phone numbers, SSO logins, or personal identity profiles.
- Authentication uses **Firebase Anonymous Authentication**, which automatically assigns a temporary, non-identifying session token solely to authorize communication with the sync database.

## 2. How Household Data Is Synced
- Your anonymous Firebase session ID and the **Household Code** you enter (or generate) are used exclusively to store and sync your household's weekly laundry schedule, load statuses, optional guest profiles, and notes in **Google Cloud Firestore**.
- **Shared-Code Access Notice:** Anyone who knows your Household Code can view and edit the laundry schedule under that code. Choose a unique Household Code (for example, using the built-in random code generator) and do **not** enter sensitive personal, financial, or private information in load notes.

## 3. Local-Only Device Preferences
- Phone reminder settings (notifications enabled/disabled, selected household member for that device, reminder time, bedding reminder toggle, and already-notified load history) are stored **only locally on your device** via `localStorage`.
- The active Household Code is also saved locally on your device (`localStorage`) so you do not have to re-enter it each time you open the app.
- These local preferences are never uploaded to Firestore or shared with other devices.

## 4. Third-Party Infrastructure
- Real-time data syncing and web hosting run on **Google Firebase** (Cloud Firestore, Anonymous Authentication, and Firebase Hosting). No third-party ad networks, trackers, or analytics SDKs are included.

## 5. Switching or Clearing Data
- You can leave or switch households at any time from **Household Settings → Switch Household**, which clears the Household Code saved on your device.
- For questions or code inspection, visit the public repository: https://github.com/AndheraYoddha/LaundryLoopPub
