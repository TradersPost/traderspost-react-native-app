import { Button, Page, WatchlistCard, Words } from '@traderspost/react-native'
import { useIsFocused, useRouter } from 'expo-router'
import { useDesk } from '../../trade/DeskProvider'

export default function WatchlistScreen() {
    const desk = useDesk()
    const router = useRouter()

    return (
        <Page isOpen={useIsFocused()}>
            <Words look="title" role="heading">
                Watchlist
            </Words>
            <WatchlistCard
                watchlist={desk.watchlist}
                chosen={desk.instrument}
                onSymbol={instrument => {
                    desk.choose({ instrument })
                    router.navigate('/trade')
                }}
            />
            <Button
                label="Add a symbol"
                look="plain"
                onPress={() => desk.show({ kind: 'watch' })}
            />
            <Button
                label="Price alerts"
                look="plain"
                onPress={() => desk.show({ kind: 'alerts' })}
            />
        </Page>
    )
}
