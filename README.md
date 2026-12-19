# Memory Garden

Run `npm run standalone` with Node 18+ and open `builds/MemoryGarden.html` directly in Chrome. The file includes the artwork, styles, prompt library and application. It needs no server or network. The Android package also uses bundled files.

## Keeping a journal

Entries live in IndexedDB in the browser profile or app, separately from the HTML file. Use the same browser and file location each time. Before changing devices, moving the file, clearing browser storage or uninstalling, open the growing thoughts count → Journal backups & privacy → Save JSON backup. Backups contain plain text. Loading one replaces the current journal after confirmation.

Tap Sprig to cycle through 72 questions with a daily starting point. The first two slots can feature timely nudges. Later reminders are spaced among fresh questions. Only dates, counts, titles and garden state are used locally. Sprig checks for recent writing, unfinished plants, weekly activity, full beds, a new season and older thoughts. Revisits start after seven calendar days. Plants rest after 21. Harvest reviews start after 30 days or four notes and three days away. Season reviews start after 90 days or a completed harvest. You choose when to harvest or archive. Tree rings includes harvested threads and writing counts for archived gardens.

## Optional model

For a browser session with online features, copy `.env.example` to `.env`, configure OpenRouter, run `npm start`, and open <http://localhost:3000>. Use the growing thoughts count → Journal backups & privacy → Online Sprig. This resets on reload. Only run the API on a trusted network. It has no user authentication.

The online option sends new entry text for tags, and titles, tags and two short excerpts per thread from up to seven current and three past threads for personalized questions. A separate button requests a summary and follow-up using up to five recent excerpts from the open thread. Failed model calls leave local prompts available. The standalone file blocks network connections.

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
