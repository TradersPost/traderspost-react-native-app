import {
    BrokerLogo,
    Button,
    C,
    Choice,
    colorOf,
    Flash,
    Icon,
    type IconName,
    Press,
    themed,
    useBottom,
    useStore,
    useTop,
    useWide,
    Words,
} from '@traderspost/react-native'
import { ChartPane } from '@traderspost/react-native/chart'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { API } from '../../config'
import { signIn } from '../../sign-in'
import { useDesk } from '../../trade/DeskProvider'
import type { Desk } from '../../trade/desk'
import { SidePanel } from '../../trade/SidePanel'

/** By their names in the App Kit. */
const TIMEFRAMES: [string, string][] = [
    ['1', '1m'],
    ['5', '5m'],
    ['15', '15m'],
    ['30', '30m'],
    ['60', '1h'],
    ['240', '4h'],
    ['D', '1D'],
    ['W', '1W'],
    ['M', '1M'],
]

export default function TradeScreen() {
    const desk = useDesk()
    const { account, instrument, quote, ticket, view } = desk
    const top = useTop()
    const isWide = useWide()
    const bottom = useBottom()
    // A phone has little room, so the tools for drawing come when they are asked for.
    const [hasTools, setTools] = useState(isWide)
    useEffect(() => {
        desk.isWide = isWide
        desk.changed()
    }, [desk, isWide])

    return (
        <View
            style={[
                styles.page,
                { paddingTop: top + 6, paddingBottom: bottom },
            ]}
        >
            <View style={styles.main}>
                <View style={styles.bar}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Account, ${account.label}`}
                        style={styles.account}
                        onPress={() => desk.show({ kind: 'account' })}
                    >
                        <BrokerLogo name={account.broker} size={22} />
                        <Words
                            look="small"
                            numberOfLines={1}
                            style={styles.name}
                        >
                            {account.label}
                        </Words>
                        <Icon name="down" color={C.muted} size={16} />
                    </Pressable>
                    <View style={styles.grow} />
                    <Round
                        name="draw"
                        label="Chart tools"
                        isOn={hasTools}
                        onPress={() => setTools(!hasTools)}
                    />
                    <Round
                        name="more"
                        label="More about the chart"
                        onPress={() => desk.show({ kind: 'more' })}
                    />
                </View>
                <View style={styles.head}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Symbol, ${instrument.symbol}`}
                        style={styles.grow}
                        onPress={() => desk.show({ kind: 'symbol' })}
                    >
                        <Words look="title" numberOfLines={1}>
                            {instrument.symbol}
                        </Words>
                        <Words look="small" numberOfLines={1}>
                            {instrument.about}
                        </Words>
                    </Pressable>
                    <Price quote={quote} />
                </View>
                <View style={styles.times}>
                    <Choice
                        label="Timeframe"
                        value={view.timeframe}
                        options={TIMEFRAMES}
                        onChoose={timeframe => desk.look({ timeframe })}
                    />
                </View>
                <View style={styles.chart}>
                    <Chart desk={desk} hasTools={hasTools} />
                </View>
                {ticket !== null && !isWide && (
                    <View style={styles.buttons}>
                        <Button
                            label="Sell"
                            look="sell"
                            style={styles.grow}
                            onPress={() => desk.order('sell')}
                        />
                        <Button
                            label="Buy"
                            look="buy"
                            style={styles.grow}
                            onPress={() => desk.order('buy')}
                        />
                    </View>
                )}
            </View>
            {isWide && (
                <ScrollView
                    style={styles.side}
                    contentContainerStyle={styles.sideBody}
                >
                    <SidePanel desk={desk} />
                </ScrollView>
            )}
        </View>
    )
}

/** The chart of the App Kit, with what a tap on it does in this app. */
function Chart({ desk, hasTools }: { desk: Desk; hasTools: boolean }) {
    const { book, view } = desk

    return (
        <ChartPane
            api={API}
            token={signIn.token}
            stream={desk.stream}
            accounts={desk.accounts}
            book={book}
            account={desk.account}
            instrument={desk.instrument}
            {...view}
            hasTools={hasTools}
            alerts={desk.alerts}
            capabilities={desk.capabilities}
            trader={book === null ? null : desk.traderOf(book)}
            // On a phone the order form covers the chart, so its lines would not be seen.
            ticket={desk.isWide ? desk.ticket : null}
            onChart={({ instrument, ...view }) => {
                desk.look(view)
                desk.choose({ instrument })
            }}
            onPrice={price => desk.show({ kind: 'price', price })}
            onOrder={order => book !== null && desk.showOrder(book, order)}
            onPosition={position =>
                book !== null && desk.show({ kind: 'position', book, position })
            }
        />
    )
}

const Round = ({
    name,
    label,
    isOn = false,
    onPress,
}: {
    name: IconName
    label: string
    isOn?: boolean
    onPress: () => void
}) => (
    <Press
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: isOn }}
        onPress={onPress}
        style={[styles.round, isOn && styles.on]}
    >
        <Icon name={name} color={isOn ? C.accent : C.text} size={19} />
    </Press>
)

function Price({ quote }: { quote: Desk['quote'] }) {
    useStore(quote, 250)
    const { text } = quote

    return (
        <View style={styles.price}>
            <Flash value={quote.price}>
                <Words look="title">{text?.price ?? '–'}</Words>
            </Flash>
            <Words look="small" color={colorOf(text?.way, C.muted)}>
                {text?.change ?? ''}
            </Words>
        </View>
    )
}

const styles = themed(() =>
    StyleSheet.create({
        page: {
            flex: 1,
            flexDirection: 'row',
            backgroundColor: C.page,
        },
        main: { flex: 1 },
        side: {
            width: 360,
            flexGrow: 0,
            borderLeftWidth: 1,
            borderColor: C.line,
        },
        sideBody: { padding: 16, gap: 14 },
        account: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            minHeight: 38,
            paddingHorizontal: 12,
            borderRadius: 19,
            backgroundColor: C.raised,
            flexShrink: 1,
        },
        bar: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingBottom: 10,
        },
        round: {
            width: 38,
            height: 38,
            borderRadius: 19,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: C.raised,
        },
        on: { backgroundColor: C.glow },
        name: { flexShrink: 1 },
        head: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 16,
            paddingBottom: 8,
        },
        price: { alignItems: 'flex-end' },
        times: {
            paddingHorizontal: 12,
            paddingBottom: 8,
        },
        chart: { flex: 1 },
        buttons: {
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 16,
            paddingTop: 10,
        },
        grow: { flex: 1 },
    }),
)
