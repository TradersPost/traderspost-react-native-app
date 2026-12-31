# TradersPost React Native demo

**A trading app for iPhone, Android and the Mac, for all your broker accounts.** Live positions and profit, charts you trade on, options, a watchlist and
price alerts, with any broker [TradersPost](https://traderspost.io) supports. One code for all of them, built with React Native, Expo and the
[TradersPost App Kit](https://github.com/TradersPost/traderspost-app-kit).

**Made to be changed by you and your AI coding agent:** take it as the start of [your own app](#build-your-own-app-from-it).

<p>
  <img src="docs/portfolio.png" width="24%" alt="The portfolio: what the paper accounts are worth, today's profit, the accounts and the positions. All data is invented">
  <img src="docs/trade.png" width="24%" alt="A chart of AAPL with a position and a waiting order on it, and the buttons to sell and to buy">
  <img src="docs/order.png" width="24%" alt="The order form over the chart, with the live price, the order type and the quantity">
  <img src="docs/review.png" width="24%" alt="The question before an order is sent, with its estimated value">
</p>

> **A demo, not trading advice.** It trades in paper accounts unless you allow real money when you sign in, and it asks you before each order.

## What it does

| Part             | What you can do                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Portfolio**    | All accounts and positions with their profit as prices move. Paper and real money are never one sum                                     |
| **Chart**        | Nine timeframes, indicators, drawings, comparing, replay and up to four charts at once, with [Vela](https://velacharts.dev)             |
| **On the chart** | Your positions, orders and fills. Move an order by its line, add a take profit or a stop loss, close or cancel, or start one at a price |
| **Orders**       | Every order type the broker takes, a size from what you risk, and exits with it. You see what it costs before you send it               |
| **Positions**    | Close all or a part, reverse it, or move the stop to break even                                                                         |
| **Options**      | The chain with live bids and asks: tap one to write the order                                                                           |
| **Watchlist**    | Prices and changes of the symbols you follow, and all about a symbol: its day, its year and what it is                                  |
| **Told at once** | A sound, and a voice if you like, when an order fills in any account or a price is reached                                              |
| **Its looks**    | A dark and a light theme, a menu below on a phone and beside on a Mac or a tablet                                                       |

## Build your own app from it

**This repository is a starting point for you and an AI coding agent,** such as [Claude Code](https://claude.com/claude-code), [Codex](https://openai.com/codex) or [Cursor](https://cursor.com). You say what
your app should do, and the agent changes the code. The parts that are hard to get right are here already: a sign-in that keeps its tokens in the
keychain, live positions and orders of every broker, a real chart, and orders that are checked, asked about and sent once.

1. **Get the code** and run it with invented accounts, as [below](#try-it).
2. **Open the folder in your agent** and tell it what you want to make:

    ```text
    Read README.md and AGENTS.md first. I want to turn this demo into my own app:
    one screen with a large button to close each of my positions.

    Ask me what you need to know, and show me a short plan before you change anything.
    Try it out with the invented accounts of `npm run demo ios`, never with a live account.
    When it works, run `npm run check`, and show me how it looks.
    ```

3. **Look at it, and ask for the next change.** There are more ideas under [Make it yours](#make-it-yours).

[AGENTS.md](AGENTS.md) is written for the agent: where things are, how to test a change, and what must never break, such as sending an order twice.
Most agents read it by themselves.

## Try it

You need [Node](https://nodejs.org) 24 or newer, and no account. The fastest look is in a browser:

```bash
git clone https://github.com/TradersPost/traderspost-react-native-demo.git
cd traderspost-react-native-demo
npm ci
npm run demo
```

For the real thing, on a phone that runs on your computer:

| On      | You need                                                                                                     | Then                   |
| ------- | ------------------------------------------------------------------------------------------------------------ | ---------------------- |
| iPhone  | A Mac with [Xcode](https://developer.apple.com/xcode/) and an iOS simulator                                  | `npm run demo ios`     |
| Android | [Android Studio](https://developer.android.com/studio), with an emulator that is running                     | `npm run demo android` |
| Mac     | A Mac with Apple silicon, [Xcode](https://developer.apple.com/xcode/) and [CocoaPods](https://cocoapods.org) | `npm run demo mac`     |

The first build takes some minutes. Expo has a [guide](https://docs.expo.dev/get-started/set-up-your-environment/) to set up either one. The app has a sign-in of its own, so it does
not run in Expo Go.

Choose "Sign in to TradersPost", then "Allow". The accounts and prices are invented and gone when you stop it. Then try this:

1. Watch the profit of the positions move with the prices, and choose one: you can close it, or a part of it.
2. Open **Trade**, choose **Buy** and send an order. It fills at once, and its position is on the chart.
3. Send a limit order below the price, then move its line on the chart to change it.
4. Switch to **Live** in the portfolio. Real money and paper are never added up, and the app may not trade in those accounts.

## Use it with your TradersPost account

```bash
npm run ios       # or npm run android, or npm run mac
```

Sign in on TradersPost, which opens in the browser of the phone. There is no key to create and nothing to configure: the app registers itself and never
sees your password. It asks for these permissions:

| Permission            | For                                            |
| --------------------- | ---------------------------------------------- |
| `read:account`        | Your broker accounts                           |
| `read:trading`        | Positions, orders and balances                 |
| `stream:market`       | Live prices                                    |
| `stream:trading`      | Live changes of positions and orders           |
| `write:trading:paper` | Orders in paper accounts                       |
| `write:trading:live`  | Orders with real money. Only if you turn it on |

**The public API is not open to everyone yet.** Until it is, use `npm run demo`. The [documentation](https://docs.traderspost.io) has the news.

## The heart of it

The packages of the App Kit do the same here as in a web page. This is all it takes to have every account live, and to send an order that is asked about first:

```ts
import { openAccounts, Portfolio } from '@traderspost/accounts'
import { Trader } from '@traderspost/orders'

const { stream, accounts } = await openAccounts(client, scopes)
const portfolio = new Portfolio(client, stream, accounts)
const trader = new Trader(client, portfolio.books[0])

portfolio.onChange(() => draw(portfolio.totals(portfolio.of('paper'))))
trader.confirmation.onChange(() => ask(trader.confirmation.asked))
trader.close(position)
```

The parts you see come from [`@traderspost/react-native`](https://github.com/TradersPost/traderspost-app-kit/tree/main/packages/react-native#readme): the
menu, the sheets, the lists, the order form and the chart. Each takes what it shows and says what was tapped, so you can put them together in another way,
or take only one:

```tsx
import { PositionsCard } from '@traderspost/react-native'

;<PositionsCard
    book={book}
    onPosition={position => open(position)}
    onCloseAll={() => trader.closeAll()}
/>
```

What is in this repository is how it all goes together: [the screens](src/app), and [the desk](src/trade/desk.ts), which knows what is chosen and what is
open.

- **The sign-in** opens the browser of the phone and comes back to the app. Its tokens are in the keychain.
- **The chart** needs a page, so it runs in a web view. It has no sign-in and no connection of its own: it asks the app, which only lets it read.

## On a Mac

`npm run mac` builds a real Mac app (Mac Catalyst) from the same code, with a window you can size as you like. Expo does not do that by itself, so
the plugin of the App Kit in [`app.json`](app.json) changes the Xcode project for it. The app is signed for your own Mac. To give it to others, open `ios/` in Xcode and
choose your team under "Signing & Capabilities".

## Good to know

- **The live connection ends when the app is in the background,** as iPhones and Android phones do with every app. It is back, and up to date, when you
  open the app again.
- **It cannot notify you of a filled order while it is closed.** That takes a server which sends the notification.
- **Prices are those of the last trade.** Amounts are worked out with the numbers of JavaScript: they are to look at, not for your books.
- **The App Kit is not on npm yet.** Its packages are installed from its GitHub release, which `.npmrc` allows.
- **There is no server.** [SECURITY.md](SECURITY.md) says where the tokens are.

## Make it yours

Some ideas to ask your agent for:

- "Ask for my face or fingerprint before an order is sent."
- "Show my three favorite symbols large at the top of the portfolio."
- "Add a button that closes everything in all paper accounts."
- "Give it my colors, with `setColors` of the App Kit."

Before it goes in a store, give it your own name, logo, `scheme`, `bundleIdentifier` and `package` in [`app.json`](app.json): the TradersPost logo and those of
the brokers are trademarks of their owners, and only show what TradersPost connects to. TradersPost sends people back to the app with the `scheme`, so it has to
be one that only your app has. Expo has [guides](https://docs.expo.dev/deploy/build-project/) to build and submit it.

| Command            | What it does                                                                   |
| ------------------ | ------------------------------------------------------------------------------ |
| `npm run demo`     | Runs the app with invented accounts, in a browser                              |
| `npm run demo ios` | The same in the iOS simulator. `npm run demo android` in the emulator          |
| `npm run demo mac` | The same as a Mac app                                                          |
| `npm run ios`      | Runs it with your TradersPost account. `npm run android` and `npm run mac` too |
| `npm run check`    | Lint, types, tests and the bundles for both                                    |

For a web app, see the [chart demo](https://github.com/TradersPost/traderspost-chart-demo) and the
[portfolio demo](https://github.com/TradersPost/traderspost-portfolio-demo).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md) for security problems.

## License

[Apache 2.0](LICENSE). The chart is [Vela](https://velacharts.dev): see [NOTICE](NOTICE).
