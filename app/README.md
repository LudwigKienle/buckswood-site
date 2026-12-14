# Buckswood app (iOS + Android)

A [Capacitor](https://capacitorjs.com) app with its own screens (not a wrapped website):
home with rows, series pages, a full-screen vertical player you swipe through like
Shorts/Reels, "continue watching", native share sheet, and sign-in for members.

- App ID: `art.buckswood.app` · name on the home screen: **Buckswood**
- Content: the live catalog from `https://www.buckswood.art/catalog.json` (written by
  `scripts/build-seo.mjs`), so new episodes appear without an app update. A copy is
  bundled as fallback.
- Episodes 1–3 of every series stream for everyone. Paid episodes come from
  `/api/play` for members only: Premium or episodes unlocked with coins on the website.
- Sign-in: `/api/app-login` emails a 6-character code (links would open the browser, not
  the app). The app keeps the signed session and sends it as `Authorization: Bearer …`
  to `/api/me` and `/api/play`.
- No prices, buy buttons, purchase links, ads or tracking in this version. See "Store
  rules" below for why.
- This folder is not deployed to the website (`/.vercelignore`).

## Build

Needs Node 24+, Xcode 26+ (Mac) for iOS, Android Studio for Android.

```sh
cd app
npm install
npm run sync        # copies catalog/fonts/logo into www/, then cap sync
npm run ios         # opens Xcode
npm run android     # opens Android Studio
npm run icons       # regenerates icons + splash from resources/ (only after changing them)
```

**iOS release:** Xcode → target App → Signing & Capabilities → Team = your Apple
Developer team. Bump *Version* (1.0, 1.1 …) and *Build* (1, 2, 3 …) for every upload.
Product → Archive → Distribute App → App Store Connect.

**Android release:** Android Studio → Build → Generate Signed App Bundle → create an
upload key (keep the `.jks` file and its passwords safe, outside this repo) → upload the
`.aab` in Play Console. Bump `versionCode`/`versionName` in `android/app/build.gradle`.

Only `www/` changed? `npm run sync`, then archive again. Changes to `www/` need a new store
release; changes to the catalog or the API do not.

## Server settings for the app (Vercel env)

| Variable | What |
|---|---|
| `APP_REVIEW_EMAIL` | demo account for Apple/Google review, e.g. `review@buckswood.art`. Also add it to `PREMIUM_EMAILS` so it has Premium. |
| `APP_REVIEW_CODE` | 6 characters (A–Z, 2–9) the reviewers type instead of an emailed code |

`RESEND_API_KEY` and `SESSION_SECRET` are already set for the website.

## Store rules (why there is no buy button)

Apple (guideline 3.1.1) and Google Play require their own in-app purchase for digital
content bought inside an app. This first version is a **reader app** (Apple 3.1.3(a)
covers video; Google calls it a consumption-only app): people can watch the free
episodes and use a membership they already have, but the app does not sell anything and
does not tell people where to buy. Selling Premium in the app later means adding in-app
purchase (e.g. RevenueCat) and letting `/api/play` accept those entitlements.
