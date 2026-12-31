// What can be chosen about the chart, and what can be done at a price of it.
import { tradesWithStocks } from '@traderspost/accounts'
import { priceText, TYPE_NAMES } from '@traderspost/accounts/text'
import {
    Button,
    Card,
    Row,
    Sheet,
    Toggle,
    useStore,
} from '@traderspost/react-native'
import type { Desk } from './desk'

export function MoreSheet({ desk }: { desk: Desk }) {
    const { instrument, view, hasOptions, alerts } = desk
    useStore(alerts)
    const waiting = alerts.of(instrument).length

    return (
        <Sheet title={instrument.symbol} onClose={() => desk.show(null)}>
            <Card>
                <Row
                    title={`About ${instrument.symbol}`}
                    about="Its price, its year and what it is"
                    onPress={() => desk.showSymbol()}
                />
                {hasOptions && (
                    <Row
                        title="Options"
                        about="Choose a contract to trade"
                        onPress={() => desk.showChain()}
                    />
                )}
                <Row
                    title="Price alerts"
                    about="Hear when a price is reached"
                    right={waiting === 0 ? '' : String(waiting)}
                    onPress={() => desk.show({ kind: 'alerts' })}
                />
            </Card>
            <Toggle
                label="My trades on the chart"
                about="Positions, orders and fills"
                isOn={view.hasTrades}
                onChange={hasTrades => desk.look({ hasTrades })}
            />
            {tradesWithStocks(desk.instrument.assetClass) && (
                <Toggle
                    label="Extended hours"
                    about="Bars before and after the market"
                    isOn={view.isExtended}
                    onChange={isExtended => desk.look({ isExtended })}
                />
            )}
        </Sheet>
    )
}

export function PriceSheet({ desk, price }: { desk: Desk; price: number }) {
    const { instrument, quote } = desk
    const orders = desk.startable(price)

    return (
        <Sheet
            title={`${instrument.symbol} at ${priceText(price)}`}
            onClose={() => desk.show(null)}
        >
            {orders.map(one => (
                <Button
                    key={`${one.side} ${one.type}`}
                    label={`${one.side === 'buy' ? 'Buy' : 'Sell'} ${TYPE_NAMES[one.type]?.toLowerCase()} order`}
                    look={one.side}
                    onPress={() => desk.start(one, price)}
                />
            ))}
            {quote.price !== null && quote.price !== price && (
                <Button
                    label="Price alert"
                    look="plain"
                    onPress={() => {
                        desk.alertAt(price)
                        desk.say(
                            `You hear when ${instrument.symbol} reaches ${priceText(price)}`,
                        )
                        desk.show(null)
                    }}
                />
            )}
        </Sheet>
    )
}
