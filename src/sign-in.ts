import { AppSignIn } from '@traderspost/react-native/sign-in'
import { API, APP_NAME, SCHEME } from './config'

/** Who is signed in, and the client of the SDK for them. */
export const signIn = new AppSignIn({
    api: API,
    appName: APP_NAME,
    scheme: SCHEME,
})
