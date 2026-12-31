// What opens over the screens, one at a time, and the question over all of it.

import { isSameInstrument } from '@traderspost/accounts'
import {
    AccountSheet,
    BalanceSheet,
    SettingsSheet,
    SignalToasts,
    SymbolSheet,
} from '@traderspost/react-native'
import { AboutSheet, AlertsSheet } from '@traderspost/react-native/chart'
import {
    ChainSheet,
    DetailsSheet,
    EditSheet,
    OrderSheet,
    PositionSheet,
    ReviewSheet,
} from '@traderspost/react-native/orders'
import { useRouter } from 'expo-router'
import { signIn } from '../sign-in'
import { MoreSheet, PriceSheet } from './ChartSheets'
import { useDesk } from './DeskProvider'
import type { Desk, Open } from './desk'

export function Sheets() {
    const desk = useDesk()
    const { open, question } = desk

    return (
        <>
            {open !== null && <OpenSheet desk={desk} open={open} />}
            {question !== null && (
                <ReviewSheet
                    asked={question.asked}
                    confirmation={question.trader.confirmation}
                />
            )}
            <SignalToasts signals={desk.signals} said={desk.said} />
        </>
    )
}

function OpenSheet({ desk, open }: { desk: Desk; open: Open }) {
    const router = useRouter()
    const onClose = () => desk.show(null)
    const chart = (what: Parameters<Desk['choose']>[0]) => {
        desk.choose(what)
        router.navigate('/trade')
    }
    const { capabilities, instrument, account, watchlist } = desk

    switch (open.kind) {
        case 'order':
            return (
                desk.ticket !== null &&
                desk.book !== null && (
                    <OrderSheet
                        ticket={desk.ticket}
                        book={desk.book}
                        quote={desk.quote}
                        onAllow={() => signIn.start(true)}
                        onClose={onClose}
                    />
                )
            )
        case 'symbol':
            return (
                <SymbolSheet
                    search={desk.search}
                    account={account}
                    title="Choose a symbol"
                    onPick={instrument => desk.choose({ instrument })}
                    onClose={onClose}
                />
            )
        case 'watch':
            return (
                <SymbolSheet
                    search={desk.search}
                    account={account}
                    title="Add to the watchlist"
                    onPick={instrument => {
                        watchlist.add(instrument)
                        onClose()
                    }}
                    onClose={onClose}
                />
            )
        case 'account':
            return (
                <AccountSheet
                    portfolio={desk.portfolio}
                    chosen={desk.book}
                    onChoose={book => desk.choose({ book })}
                    onClose={onClose}
                />
            )
        case 'balance': {
            const { book } = open

            return (
                <BalanceSheet
                    book={book}
                    onChart={() => chart({ book })}
                    onCancelAll={() => desk.traderOf(book).cancelAll()}
                    onCloseAll={() => desk.traderOf(book).closeAll()}
                    onClose={onClose}
                />
            )
        }
        case 'position': {
            const { book, position } = open
            const { symbol, assetClass } = position

            return (
                <PositionSheet
                    book={book}
                    position={position}
                    trader={desk.traderOf(book)}
                    actionsOf={position => desk.actionsOf(book, position)}
                    onChart={() =>
                        chart({
                            book,
                            instrument: { symbol, assetClass, about: '' },
                        })
                    }
                    onSymbol={() => desk.showSymbol(position, book.account)}
                    onClose={onClose}
                />
            )
        }
        case 'details': {
            const { book, order } = open

            return (
                <DetailsSheet
                    key={order.id}
                    book={book}
                    order={order}
                    trader={desk.traderOf(book)}
                    capabilities={capabilities}
                    onOrder={order => desk.showOrder(book, order)}
                    onSymbol={order => desk.showSymbol(order, book.account)}
                    onEdit={order => desk.show({ kind: 'edit', book, order })}
                    onClose={onClose}
                />
            )
        }
        case 'edit': {
            const { book, order } = open

            return (
                <EditSheet
                    book={book}
                    order={order}
                    trader={desk.traderOf(book)}
                    capabilities={capabilities}
                    onClose={() => desk.show({ kind: 'details', book, order })}
                />
            )
        }
        case 'about': {
            const { details } = open
            const book =
                desk.portfolio.books.find(
                    one => one.account === details.account,
                ) ?? null
            const isCharted =
                isSameInstrument(details, instrument) &&
                account === details.account

            return (
                <AboutSheet
                    details={details}
                    watchlist={watchlist}
                    book={book}
                    nameOf={order =>
                        book === null ? '' : desk.nameOf(book, order)
                    }
                    onChart={
                        isCharted
                            ? undefined
                            : instrument =>
                                  chart(
                                      book === null
                                          ? { instrument }
                                          : { book, instrument },
                                  )
                    }
                    onPosition={position =>
                        book !== null &&
                        desk.show({ kind: 'position', book, position })
                    }
                    onOrder={order =>
                        book !== null && desk.showOrder(book, order)
                    }
                    onClose={onClose}
                />
            )
        }
        case 'chain':
            return (
                <ChainSheet
                    chain={open.chain}
                    quote={desk.quote}
                    onPick={(contract, side, price) =>
                        desk.pick(contract, side, price)
                    }
                    onClose={onClose}
                />
            )
        case 'more':
            return <MoreSheet desk={desk} />
        case 'price':
            return <PriceSheet desk={desk} price={open.price} />
        case 'alerts':
            return (
                <AlertsSheet
                    alerts={desk.alerts}
                    instrument={instrument}
                    quote={desk.quote}
                    onClose={onClose}
                />
            )
        case 'settings':
            return (
                <SettingsSheet
                    signals={desk.signals}
                    onSignOut={signIn.end}
                    onClose={onClose}
                />
            )
    }
}
