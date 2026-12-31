// Beside the chart on a Mac or a tablet: the order form, the watchlist, and what is in the account.

import type { AccountBook } from '@traderspost/accounts'
import { balanceFacts, wayOf } from '@traderspost/accounts/text'
import type { Ticket } from '@traderspost/orders'
import {
    Button,
    Choice,
    colorOf,
    Empty,
    Fact,
    useStore,
    WatchlistCard,
    Words,
} from '@traderspost/react-native'
import { OrderForm, ReviewButton } from '@traderspost/react-native/orders'
import { useState } from 'react'
import { signIn } from '../sign-in'
import { Orders, Positions } from './Books'
import type { Desk } from './desk'

type Part = 'order' | 'watchlist' | 'account'
const PARTS: [Part, string][] = [
    ['order', 'Order'],
    ['watchlist', 'Watchlist'],
    ['account', 'Account'],
]

export function SidePanel({ desk }: { desk: Desk }) {
    const [part, setPart] = useState<Part>('order')
    const { ticket, book } = desk

    return (
        <>
            <Choice
                label="Beside the chart"
                value={part}
                options={PARTS}
                onChoose={setPart}
            />
            {part === 'watchlist' ? (
                <>
                    <WatchlistCard
                        watchlist={desk.watchlist}
                        chosen={desk.instrument}
                        onSymbol={instrument => desk.choose({ instrument })}
                    />
                    <Button
                        label="Add a symbol"
                        look="plain"
                        onPress={() => desk.show({ kind: 'watch' })}
                    />
                </>
            ) : ticket === null || book === null ? (
                <Empty>Connect an account in TradersPost to trade.</Empty>
            ) : part === 'order' ? (
                <Order ticket={ticket} book={book} />
            ) : (
                <InAccount desk={desk} book={book} />
            )}
        </>
    )
}

function Order({ ticket, book }: { ticket: Ticket; book: AccountBook }) {
    useStore(ticket)
    const { symbol, about, assetClass } = ticket.instrument

    return (
        <>
            <Words look="title">
                {assetClass.includes('option') ? about : symbol}
            </Words>
            <OrderForm
                ticket={ticket}
                book={book}
                onAllow={() => signIn.start(true)}
            />
            <ReviewButton ticket={ticket} />
        </>
    )
}

function InAccount({ desk, book }: { desk: Desk; book: AccountBook }) {
    useStore(book, 250)
    const { balance, positions, working } = book

    return (
        <>
            {balance.now !== null &&
                balanceFacts(balance.now).map(({ name, value, profit }) => (
                    <Fact
                        key={name}
                        name={name}
                        value={value ?? '–'}
                        color={colorOf(wayOf(profit))}
                    />
                ))}
            {positions.size > 0 && <Positions desk={desk} book={book} />}
            {working.length > 0 && (
                <Orders desk={desk} book={book} orders={working} canCancel />
            )}
            {positions.size + working.length === 0 && (
                <Empty>Nothing is held and no order waits.</Empty>
            )}
        </>
    )
}
