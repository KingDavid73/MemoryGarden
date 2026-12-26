# Memory Garden

Run `npm run standalone` with Node 18+ and open `builds/MemoryGarden.html` directly in Chrome. The file includes the artwork, styles, prompt library and application. It needs no server or network. The Android package also uses bundled files.

## Keeping a journal

Use the pencil for a **Quick note**. It reuses a Quick notes plant unless you choose another one. Press Ctrl+Enter or ⌘+Enter to save from a writing field. In **Journal**, search all seasons by title, tag or text. Edit a note from a search result, a day or a thread. Changes keep the original writing date and do not advance growth. Edits replace the saved text, including in past seasons.

Follow the butterfly for a small observation exercise or a note from a previous day. Discoveries are picked on this device and only shown when you open them.

**Daily check-in** offers three rotating questions. Answer any of them, then save to a shared Daily reflections plant or choose another plant. Unfinished check-ins stay in the current tab across reloads when session storage is available. Drafts are not included in journal backups. Opening an empty plot uses a separate free-writing editor and only plants the seed when you save.

Each local day with a saved note adds a leaf and a patch of wildflowers for seven days. Select a filled leaf to reread that day, including harvested and archived notes. This is a rolling week, not a streak. To start a new season, open **Tree rings → Archive garden**.

Entries live in IndexedDB in the browser profile or app, separately from the HTML file. Use the same browser and file location each time. Before changing devices, moving the file, clearing browser storage or uninstalling, open **Journal → Settings & backups → Save JSON backup**. Backups contain plain text. Loading one replaces the current journal after confirmation.

## Install the web app

Open the hosted site over HTTPS and choose **Journal → Settings & backups → Install Memory Garden**. If you have notes, save a backup before continuing. The browser may offer an install prompt or show manual steps. On iPhone or iPad, open the page in Safari, tap **Share → Add to Home Screen**, leave **Open as Web App** on if shown, then tap **Add**.

Open the new icon and check for your notes before writing. If the app starts empty, choose **Journal → Settings & backups → Load JSON backup** and select the saved file. Separate copies do not sync. The install option is hidden when running from the home-screen app, a native build or the standalone HTML file.

## Writing with Sprig

Tap the bird to cycle through 120 general questions and timely nudges. Daily check-ins draw from 51 questions. Use **Ask Sprig** in Quick note or in a plant, even on your first sentence. Tapping it checks your draft on this device, without saving or sending it. Switch questions or hide the prompt without changing your draft. After saving, **Keep writing** opens the same plant with just the question above the editor.

Sprig uses English word and phrase matches, with over 150 ready-written follow-ups. It can pick up on a plan becoming an attempt, a choice being made, or themes on separate writing days in the past two weeks. A brief reply like “not now” lets the conversation rest. Sprig considers the question you answered to make sense of short replies, but only your own words count toward tone. Outside daily check-ins, this question context clears on reload and isn't in your backup. No model download, stored mood labels or profile.

When Sprig notices difficult language, it avoids automatic reminders, harvest suggestions and butterfly excerpts for that whole plant, even in later seasons. Today and tomorrow, you get a quieter set of 24 prompts instead of reminders. You can still read the notes in your journal and ask for a question yourself. Matching can miss nuance or be overly cautious. Use **Keep out of suggestions** on any plant to exclude it yourself, including in Quick notes, Daily reflections and past seasons. This setting travels with JSON backups. It does not hide or encrypt the plant.

Sprig also checks for unfinished plants, weekly activity, full beds, a new season and older thoughts. Plants rest after 21 days. Harvest reviews start after 30 days or four notes and three days away. Season reviews start after 90 days or a completed harvest. You choose when to harvest or archive.

## Optional model

For a browser session with online features, copy `.env.example` to `.env`, configure OpenRouter, run `npm start`, and open <http://localhost:3000>. Use **Journal → Settings & backups → Online Sprig**. This resets on reload. Only run the API on a trusted network. It has no user authentication.

The online option sends new entry text for tags, and titles, tags and two short excerpts per thread from up to seven current and three past threads for personalized questions. Plants flagged by the matching rules or excluded by you are skipped for both automatic requests. A separate button explicitly requests a summary and follow-up using up to five recent excerpts from the open thread, including difficult notes. The button is unavailable on manually excluded plants. Failed model calls leave local prompts available. The standalone file blocks network connections.

## Mobile builds

The Android and iOS apps use Capacitor to package the same offline-first web app
inside a native WebView. Journal entries remain in the device's local storage.
A fresh installation starts with an empty garden.

### Android

Android Studio, its bundled Java runtime, and Android SDK 36 are used for local
builds. To refresh the native project and create a debug APK:

```powershell
npm.cmd run mobile:sync
Set-Location android
.\gradlew.bat assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

### iPhone and iPad

The generated Xcode project is in `ios/App`. It must be compiled and signed by
Xcode on macOS before it can run on a physical Apple device.

`codemagic.yaml` provides two cloud workflows:

- `ios-simulator` builds an unsigned `.app` for an iOS Simulator.
- `ios-device` builds a signed development `.ipa` after an Apple development
  certificate and matching provisioning profile have been added in Codemagic.

The bundle identifier used by both mobile projects is
`com.memorygarden.app`.
