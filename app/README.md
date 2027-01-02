# Buckswood app (iOS + Android)

A [Capacitor](https://capacitorjs.com) app with its own screens (not a wrapped website):
home with rows, series pages, a full-screen vertical player you swipe through like
Shorts/Reels, "continue watching", native share sheet, and sign-in for members.

- App ID: `art.buckswood.app` · name on the home screen: **Buckswood**
- Content: the live catalog from `https://www.buckswood.art/catalog.json` (written by
  `scripts/build-seo.mjs`), so new episodes appear without an app update. A copy is
  bundled as fallback.
- Episodes 1–3 of every series stream for everyone. Paid episodes come from
  `/api/play` for members only: Premium or episodes unlocked with coins.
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

## Help & contact

"Help & contact" (account screen, end of the home screen, locked episodes) shows quick answers
and a form. `POST /api/support` mails the message to `SUPPORT_TO` (default: the owner) through
Resend, with the viewer's address as reply-to. Nothing is stored. Deploy the API before an app
version that uses it goes out.

## Ratings (from Android 1.6)

The app shows Google's rating card (`@capacitor-community/in-app-review`) after a finished series,
or when someone leaves the player with 6 finished episodes, at most every 90 days and never when
leaving a locked episode. Google limits how often the card appears and does not report the result.
To test it, install from Play (internal test): outside Play the card does not show. On iOS the app
does not ask yet (`ANDROID` check in `askForReview`).

## Store rules and in-app purchase

Apple (guideline 3.1.1) requires its own in-app purchase for digital content sold in an
app. So on **iOS** Premium is sold only through Apple:

- Product `art.buckswood.premium.monthly` (auto-renewable subscription, group
  "Buckswood Premium"), created in App Store Connect.
- The app buys it with StoreKit 2 (`@capgo/native-purchases`) and sends the signed
  transaction (JWS) to `POST /api/apple`. The server checks the certificate chain up to
  Apple Root CA - G3, the signature, bundle ID, product, expiry and revocation, and returns
  a session token that `/api/play` accepts until the subscription ends. No Apple key or
  extra service is needed. The app re-sends the newest transaction on every start.
- The offer shows price, length, auto-renewal, Terms of Use (Apple's standard EULA),
  Privacy Policy and "Restore purchases"; "Manage subscription" opens Apple's page.
- Members from buckswood.art can still sign in (multiplatform service, 3.1.3(b)).

**Android (from 1.1):** Premium is the Google Play subscription
`art.buckswood.premium.monthly` with base plans `monthly` (4,99 €) and `yearly` (39,99 €)
(Play Console → Monetize →
Subscriptions). The app buys it through Google Play Billing (same plugin, which
acknowledges the purchase) and sends the purchase token to `POST /api/google`. The server
asks the Android Publisher API (`purchases.subscriptionsv2`) and returns a session token
with the expiry, like `/api/apple`. Needs env `GOOGLE_PLAY_SERVICE_ACCOUNT` (JSON key of
a service account invited in Play Console → Users and permissions with "View financial
data"). Members from buckswood.art can still sign in. 

**Coins (from Android 1.2 / iOS 1.1):** consumable products `art.buckswood.coins.300`,
`.800` and `.1950` in App Store Connect and Play Console (same packs as the website,
`api/_wallet.js`). The app shows coins only when the store returns these products. It sends
the purchase to `POST /api/app-coins`, which checks it (Apple signature / Android Publisher
`purchases.productsv2`), credits the shared wallet once (`api/_appcoins.js`) and only then
does the app finish or consume it. Buying needs no account (guest wallet); signing in with an
email moves the coins into that profile, so they also work on buckswood.art. Refunds by Apple
or Google do not take coins back automatically, same as Stripe refunds.

**Deleting an account (from Android 1.4 / iOS 1.1):** Google Play and Apple (5.1.1(v)) require
it because the app can create accounts. Account → "Delete account" calls
`POST /api/delete-account`, which deletes the Stripe customer at once. The web page for the
Play Console field is `https://www.buckswood.art/delete-account` (works without the app).
