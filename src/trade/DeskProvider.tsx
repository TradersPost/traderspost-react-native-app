import { messageOf } from '@traderspost/accounts'
import {
    Button,
    C,
    theme,
    themed,
    useStore,
    Words,
} from '@traderspost/react-native'
import { player } from '@traderspost/react-native/sounds'
import {
    createContext,
    type ReactNode,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react'
import { ActivityIndicator, AppState, StyleSheet, View } from 'react-native'
import { signIn } from '../sign-in'
import { Desk } from './desk'

const Context = createContext<Desk | null>(null)

/** What all screens share. A screen draws again when something is chosen, opened or closed. */
export function useDesk(): Desk {
    const desk = useContext(Context)
    if (desk === null) {
        throw new Error('It is only there inside of a DeskProvider.')
    }
    useStore(desk)
    useStore(theme)

    return desk
}

/** Reads the accounts first. The screens are there once they are known. */
export function DeskProvider({ children }: { children: ReactNode }) {
    const [desk, setDesk] = useState<Desk | null>(null)
    const [error, setError] = useState<unknown>(null)
    const [tries, setTries] = useState(0)
    const open = useRef<Desk | null>(null)

    // biome-ignore lint/correctness/useExhaustiveDependencies: another try reads them again
    useEffect(() => {
        let isOver = false
        setError(null)
        Desk.read(signIn.client, signIn.scopes, player).then(
            read => {
                if (isOver) {
                    read.end()
                } else {
                    open.current = read
                    setDesk(read)
                }
            },
            failed => isOver || setError(failed),
        )

        return () => {
            isOver = true
            open.current?.end()
            open.current = null
        }
    }, [tries])

    useEffect(() => {
        // A phone cuts the connection of an app that is not in front, and another device may have taken the stream.
        const listening = AppState.addEventListener('change', state => {
            if (state === 'active') {
                open.current?.stream.takeBack()
            }
        })

        return () => listening.remove()
    }, [])
    const retry = useCallback(() => setTries(count => count + 1), [])

    if (desk !== null) {
        return <Context.Provider value={desk}>{children}</Context.Provider>
    }

    return (
        <View style={styles.page}>
            {error === null ? (
                <>
                    <ActivityIndicator color={C.accent} />
                    <Words color={C.muted}>Reading your accounts</Words>
                </>
            ) : (
                <>
                    <Words look="title">
                        Your accounts could not be loaded
                    </Words>
                    <Words color={C.muted} style={styles.why}>
                        {messageOf(error)}
                    </Words>
                    <Button label="Try again" onPress={retry} />
                    <Button
                        label="Sign out"
                        look="plain"
                        onPress={signIn.end}
                    />
                </>
            )}
        </View>
    )
}

const styles = themed(() =>
    StyleSheet.create({
        page: {
            flex: 1,
            gap: 14,
            padding: 24,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: C.page,
        },
        why: { textAlign: 'center' },
    }),
)
