# Rules for working on this app

For AI coding tools and for people. It places orders, so a mistake costs money. Read "Never break these" first.

## What it is

An app for iPhone, iPad, Android and the Mac with all broker accounts of a person: their positions live, charts, a watchlist, options and orders. TypeScript, React Native
and Expo, with no server of its own. It is made with the [TradersPost App Kit](https://github.com/TradersPost/traderspost-app-kit):

| Package                     | What it does here                                                                                                      |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `@traderspost/accounts`     | All of the numbers: accounts, positions, orders, profit, balances, and the live connection                             |
| `@traderspost/orders`       | The order ticket, the check at the broker, the question before anything is sent, and exits                             |
| `@traderspost/chart`        | The chart, with positions and orders on it. It needs a page, so it runs in a web view                                  |
| `@traderspost/react-native` | What you see: the menu, sheets, lists, order form, chart, colors and how things move. Also the keychain and the sounds |
| `@traderspost/sign-in`      | The sign-in to TradersPost, its tokens and their renewal                                                               |
| `@traderspost/mock`         | The pretend API of `npm run demo` and the tests                                                                        |

A change of one of these is made in that repository, not in `node_modules`. What is here is how the parts go together: the screens, what opens when, and
what a tap does. To make a part look different, use its options and `setColors` first. If that is not enough, copy the part from
`node_modules/@traderspost/react-native/src/` into `src/` and change it there.

## Commands

| Command                | What it does                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run demo ios`     | Builds it for the iOS simulator, with invented accounts. **Use this or the next while you work** |
| `npm run demo android` | The same for an Android emulator that is running                                                 |
| `npm run demo mac`     | The same as a Mac app                                                                            |
| `npm run demo`         | The same in a browser: the fastest look, but not how a phone does it                             |
| `npm run ios`          | Runs it against TradersPost. `npm run android` and `npm run mac` too                             |
| `npm run check`        | Lint, types, tests and the bundles. Has to pass before a change is done                          |
| `npm run format`       | Formats the code                                                                                 |

## Never break these

1. **Nothing is sent without the question before it.** Every order, change and cancel goes through a `Trader` of `@traderspost/orders`, which asks and
   sends once. Never send one again by yourself: an order without an answer may have reached the broker.
2. **It asks for paper trading unless the person says otherwise.** Real money needs the switch on the first screen, which is off, or "Allow trading" in the
   order form. Never turn it on for them, and never trade in a live account to test something.
3. **The sign-in stays in the keychain.** Not in the settings of the app, not in a log, and never in the web view: `ChartPane` makes the calls of the chart,
   and only those that read from the API.
4. **Real money and paper are never added up,** and neither are two currencies.
5. **A refresh token is used once.** `@traderspost/sign-in` takes care of it. Do not read or store the tokens yourself.
6. **No secret in the code or in `.env`.** `EXPO_PUBLIC_` variables end up in the app, where anyone can read them.
7. **No polling.** Positions, orders and balances are read once, then the stream tells of changes.

## Where things are

| Where                     | What is in it                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`                | The screens, one file each (Expo Router): portfolio, trade, watchlist and orders. `_layout.tsx` has the sign-in and what comes before |
| `src/trade/desk.ts`       | What the screens share: the chosen account and symbol, what is open, and what a tap leads to                                          |
| `src/trade/Sheets.tsx`    | What opens over the screens, with the sheets of the App Kit. The two about the chart are in `ChartSheets.tsx`                         |
| `src/trade/SidePanel.tsx` | Beside the chart on a Mac or a tablet: the order form, the watchlist and the account                                                  |
| `src/sign-in.ts`          | The sign-in and the client of the API                                                                                                 |
| `src/config.ts`           | The address of the API and the name of the app                                                                                        |
| `mock/`                   | Runs the app on invented accounts. Not part of the app                                                                                |
| `scripts/mac.ts`          | Builds and opens the Mac app                                                                                                          |
| `test/`                   | Tests (Vitest), which run without a phone                                                                                             |

## How the code is written

- A `.ts` file knows nothing of React. What changes over time is a `Store` (of `@traderspost/accounts`), and a `.tsx` file draws it with `useStore`.
- `@traderspost/react-native/setup` is imported before anything else, in `src/app/_layout.tsx`.
- `ios/` and `android/` are made by Expo and not in git. Change `app.json` instead.
- **Expo changes a lot between versions.** Look things up before you use them: `npx @expo/agent-cli docs:search <words>`. Add a package with
  `npx expo install <package>`, which picks the version that fits.
- Types are strict. No `any`, no `!`: check, or throw with a message that says what is wrong.
- Do not write rules for one broker: the app has to work with each one TradersPost supports, and with the next.
- A broker is shown with `BrokerLogo` and its name beside it. Its logo is a trademark of its owner: do not change its colors or shape, and never say
  that a broker is a partner.
- Colors come from `C` and styles from `themed(...)`, so that they follow the light and the dark theme.
- Things move with `springTo` of the App Kit, which stands still for people who asked their device for less motion.
- Profit is green and loss is red, always with its sign too.
- What can be tapped is at least 44 points high, and says to a screen reader what it does.
- A change of behavior comes with a test.

## Where to look things up

- The API: https://docs.traderspost.io
- The App Kit: the `README.md` and `src/` of each package in `node_modules/@traderspost/`
- The SDK: `node_modules/@traderspost/sdk/README.md` and its types
- Expo: `npx @expo/agent-cli docs:search <words>`, or https://docs.expo.dev
