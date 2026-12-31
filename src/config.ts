/** The API that is signed in to and called. `EXPO_PUBLIC_TRADERSPOST_API` in the environment or in `.env.local` changes it. */
export const API: string =
    process.env.EXPO_PUBLIC_TRADERSPOST_API ?? 'https://api.traderspost.io'

/** People see it when they allow the app. */
export const APP_NAME = 'TradersPost React Native demo'

/** The `scheme` of `app.json`: TradersPost sends the person back with it. It has to be one that only your app has. */
export const SCHEME = 'io.traderspost.reactnativedemo'
