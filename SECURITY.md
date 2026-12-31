# Security

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use **Report a vulnerability** on the Security tab of this repository (private
vulnerability reporting), or write to support@traderspost.io. We will reply within a few business days.

Never send a real API token, a broker credential or an account number in a report.

## If you build on this app

- **The tokens are in the keychain** of the iPhone or the keystore of Android, for this app and this phone only, and only while it is unlocked.
  Do not move them to AsyncStorage or a log.
- **The chart never has them.** It runs in a web view and asks the app for its data. The app only lets it read, and only from the TradersPost API.
- **Give your app a scheme of its own.** TradersPost sends the person back to it after the sign-in. On Android another app can claim the same
  one. It would get a code it cannot use, as only the app that started the sign-in can finish it, but your customer could not sign in.
- **It trades on paper unless the person says otherwise.** Real money needs the switch on the first screen, which is off, and their yes on TradersPost.
  To leave real money out for good, take out `asksForLive` in `src/app/_layout.tsx` and `onAllow` where the order form is.
- **Nothing secret goes in `.env`.** Everything named `EXPO_PUBLIC_` ends up in the app.
- **In a browser** there is no keychain. The tokens are then in the `sessionStorage` of the tab, where every script of the page can read them. That
  version is for looking at the app while you work on it.
