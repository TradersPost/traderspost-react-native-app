import { Choice, Empty, Page, useStore, Words } from '@traderspost/react-native'
import { useIsFocused } from 'expo-router'
import { useState } from 'react'
import { Orders } from '../../trade/Books'
import { useDesk } from '../../trade/DeskProvider'

type Kind = 'open' | 'closed'
const KINDS: [Kind, string][] = [
    ['open', 'Open'],
    ['closed', 'Closed'],
]
/** How many of the closed ones an account shows. */
const MOST = 20

/** The orders in all accounts: those that wait, and those that are over. */
export default function OrdersScreen() {
    const desk = useDesk()
    const { portfolio } = desk
    useStore(portfolio, 250)
    const [kind, setKind] = useState<Kind>('open')
    const isOpen = kind === 'open'
    const shown = portfolio.books
        .map(book => ({
            book,
            orders: isOpen ? book.working : book.past.slice(0, MOST),
        }))
        .filter(({ orders }) => orders.length > 0)
    const isReading = portfolio.books.some(({ read }) => read === 'loading')

    return (
        <Page isOpen={useIsFocused()}>
            <Words look="title" role="heading">
                Orders
            </Words>
            <Choice
                label="Which orders"
                value={kind}
                options={KINDS}
                onChoose={setKind}
            />
            {shown.length === 0 && (
                <Empty>
                    {isReading
                        ? 'Reading your orders'
                        : isOpen
                          ? 'No order waits in any account.'
                          : 'No order is over yet.'}
                </Empty>
            )}
            {shown.map(({ book, orders }) => (
                <Orders
                    key={book.account.key}
                    desk={desk}
                    book={book}
                    orders={orders}
                    canCancel={isOpen}
                />
            ))}
        </Page>
    )
}
