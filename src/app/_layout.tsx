import '@traderspost/react-native/setup'
import { C, theme, themed, useStore, Welcome } from '@traderspost/react-native'
import { Slot } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { LogBox, StyleSheet, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { Mark } from '../Mark'
import { signIn } from '../sign-in'
import { DeskProvider } from '../trade/DeskProvider'
import { Sheets } from '../trade/Sheets'

// The SDK says how large a message may be, which the WebSocket of Node takes and that of a phone does not.
// And some brokers have no prices of their own: those of TradersPost are used then.
LogBox.ignoreLogs([
    'Unrecognized WebSocket connection option',
    'This broker does not support quotes',
])

export default function Layout() {
    const [reason, setReason] = useState('')
    useEffect(() => {
        signIn.cameBack().then(setReason)
    }, [])
    useStore(signIn)
    useStore(theme)

    return (
        <SafeAreaProvider>
            <StatusBar style={theme.isLight ? 'dark' : 'light'} />
            <View style={styles.app}>
                {signIn.isSignedIn ? (
                    // Somebody else who signs in starts with accounts of their own.
                    <DeskProvider key={signIn.id}>
                        <Slot />
                        <Sheets />
                    </DeskProvider>
                ) : (
                    <Welcome
                        logo={<Mark size={56} />}
                        title={'All your brokers.\nIn your pocket.'}
                        lead="Live positions, charts and orders, with any broker TradersPost supports."
                        help="You sign in on TradersPost, and this app never sees your password. Without real money it places orders in paper accounts only. The brokers are what it connects to, not partners."
                        reason={reason}
                        asksForLive
                        onSignIn={signIn.start}
                    />
                )}
            </View>
        </SafeAreaProvider>
    )
}

const styles = themed(() =>
    StyleSheet.create({
        app: { flex: 1, backgroundColor: C.page },
    }),
)
