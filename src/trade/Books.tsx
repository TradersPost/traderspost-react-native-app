// The lists of the App Kit, with what a tap does in this app.
import type { AccountBook } from '@traderspost/accounts'
import { OrdersCard, PositionsCard } from '@traderspost/react-native'
import type { Order } from '@traderspost/sdk'
import type { Desk } from './desk'

export const Orders = ({
    desk,
    book,
    orders,
    canCancel = false,
}: {
    desk: Desk
    book: AccountBook
    orders: Order[]
    canCancel?: boolean
}) => (
    <OrdersCard
        book={book}
        orders={orders}
        nameOf={order => desk.nameOf(book, order)}
        onOrder={order => desk.showOrder(book, order)}
        onCancelAll={canCancel ? () => desk.traderOf(book).cancelAll() : null}
    />
)

export const Positions = ({
    desk,
    book,
}: {
    desk: Desk
    book: AccountBook
}) => (
    <PositionsCard
        book={book}
        onPosition={position => desk.show({ kind: 'position', book, position })}
        onCloseAll={() => desk.traderOf(book).closeAll()}
    />
)
