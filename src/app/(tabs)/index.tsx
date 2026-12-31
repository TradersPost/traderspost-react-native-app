import type { AccountBook } from '@traderspost/accounts'
import { messageOf } from '@traderspost/accounts'
import { amountIn } from '@traderspost/accounts/text'
import {
    BrokerLogo,
    C,
    Card,
    Choice,
    Empty,
    Heading,
    Hero,
    Icon,
    Page,
    Profit,
    Row,
    shareColor,
    themed,
    useStore,
    useWide,
    Waiting,
    Words,
} from '@traderspost/react-native'
import type { TradingMode } from '@traderspost/sdk'
import { useIsFocused } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Positions } from '../../trade/Books'
import { useDesk } from '../../trade/DeskProvider'

const MODES: [TradingMode, string][] = [
    ['paper', 'Paper'],
    ['live', 'Live'],
]

/** What all accounts are worth together, and what is held in them. */
export default function PortfolioScreen() {
    const desk = useDesk()
    const isWide = useWide()
    const { portfolio } = desk
    useStore(portfolio, 250)
    const modes = MODES.filter(([mode]) => portfolio.of(mode).length > 0)
    const [chosen, choose] = useState<TradingMode>(modes[0]?.[0] ?? 'paper')
    const books = portfolio.of(chosen)
    const totals = portfolio.totals(books)
    const isReading = books.some(({ balance }) => balance.state === 'loading')
    const held = books.filter(({ positions }) => positions.size > 0)

    return (
        <Page isOpen={useIsFocused()}>
            <View style={styles.top}>
                <Words look="title" role="heading" style={styles.grow}>
                    Portfolio
                </Words>
                {!isWide && (
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Settings"
                        hitSlop={12}
                        onPress={() => desk.show({ kind: 'settings' })}
                    >
                        <Icon name="settings" color={C.muted} />
                    </Pressable>
                )}
            </View>
            {books.length === 0 && (
                <Empty>
                    Connect a broker or a paper account in TradersPost, and it
                    is here.
                </Empty>
            )}
            {books.length > 0 && (
                <Hero totals={totals} books={books} isReading={isReading}>
                    {/* Paper is no money, so the two are never one sum. */}
                    {modes.length > 1 && (
                        <Choice
                            label="Accounts"
                            value={chosen}
                            options={modes}
                            onChoose={choose}
                        />
                    )}
                </Hero>
            )}
            {books.length > 0 && (
                <>
                    <Heading>Accounts</Heading>
                    <Card>
                        {books.map((book, index) => (
                            <AccountRow
                                color={
                                    books.length > 1 ? shareColor(index) : null
                                }
                                key={book.account.key}
                                book={book}
                                onPress={() =>
                                    desk.show({ kind: 'balance', book })
                                }
                            />
                        ))}
                    </Card>
                    <Heading>Positions</Heading>
                </>
            )}
            {books.length > 0 &&
                held.length === 0 &&
                !books.some(({ read }) => read === 'loading') && (
                    <Empty>Nothing is held in these accounts.</Empty>
                )}
            {held.map(book => (
                <Positions key={book.account.key} desk={desk} book={book} />
            ))}
        </Page>
    )
}

function AccountRow({
    book,
    color,
    onPress,
}: {
    book: AccountBook
    /** Its color in the sum above. */
    color: string | null
    onPress: () => void
}) {
    const { account, balance, read, error } = book
    const { now, state } = balance

    return (
        <Row
            icon={
                <View>
                    <BrokerLogo name={account.broker} />
                    {color !== null && (
                        <View
                            style={[styles.dot, { backgroundColor: color }]}
                        />
                    )}
                </View>
            }
            title={account.label}
            about={
                read === 'failed'
                    ? messageOf(error)
                    : account.enabled
                      ? account.broker
                      : `${account.broker}, turned off`
            }
            right={
                now === null ? (
                    state === 'loading' ? (
                        <Waiting width={78} height={16} />
                    ) : (
                        'Not known'
                    )
                ) : (
                    amountIn(now.value, now.currency)
                )
            }
            rightAbout={
                now === null || now.day === null ? undefined : (
                    <Profit look="small" amount={now.day} />
                )
            }
            onPress={onPress}
        />
    )
}

const styles = themed(() =>
    StyleSheet.create({
        top: { flexDirection: 'row', alignItems: 'center' },
        grow: { flex: 1 },
        dot: {
            position: 'absolute',
            right: -4,
            bottom: -4,
            width: 13,
            height: 13,
            borderRadius: 7,
            borderWidth: 2,
            borderColor: C.raised,
        },
    }),
)
