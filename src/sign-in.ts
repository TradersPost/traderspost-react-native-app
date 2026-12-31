import { AppSignIn } from '@traderspost/react-native/sign-in'
import app from '../app.json'
import { API, APP_NAME } from './config'

/** Who is signed in, and the client of the SDK for them. */
export const signIn = new AppSignIn({
    api: API,
    appName: APP_NAME,
    // TradersPost sends the person back to the app with it.
    scheme: app.expo.scheme,
})
