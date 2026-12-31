// Who the app is tried with: somebody with accounts at several brokers. All of it is invented.

import type { Mock, MockAccount } from '@traderspost/mock'
import { type CreateOrderInput, createClient } from '@traderspost/sdk'

export const ACCOUNTS: MockAccount[] = [
    {
        broker: 'ts',
        mode: 'live',
        name: 'Long term',
        cash: 38_400,
        positions: [
            { symbol: 'AAPL', quantity: 120, daysAgo: 9 },
            { symbol: 'MSFT', quantity: 60, daysAgo: 21 },
            { symbol: 'NVDA', quantity: 150, daysAgo: 4 },
        ],
    },
    {
        broker: 'tradovate',
        mode: 'live',
        name: 'Index futures',
        cash: 52_000,
        positions: [
            { symbol: 'MNQ', quantity: 3, daysAgo: 0.12 },
            { symbol: 'CL', quantity: -1, daysAgo: 0.3 },
        ],
    },
    {
        broker: 'tradovate',
        mode: 'live',
        name: 'Opening range',
        cash: 25_000,
        positions: [{ symbol: 'MNQ', quantity: -1, daysAgo: 0.02 }],
    },
    {
        broker: 'coinbase',
        mode: 'live',
        name: 'Coins',
        cash: 4_100,
        positions: [
            { symbol: 'BTC-USD', quantity: 0.42, daysAgo: 30 },
            { symbol: 'SOL-USD', quantity: 55, daysAgo: 12 },
        ],
    },
    {
        broker: 'alpaca',
        mode: 'paper',
        name: 'New strategy',
        positions: [
            { symbol: 'TSLA', quantity: -40, daysAgo: 2 },
            { symbol: 'AAPL', quantity: 25, daysAgo: 1 },
        ],
    },
    { broker: 'traderspost', mode: 'paper' },
]

/** Orders that wait, far from the price so that they stay. */
export async function placeOrders({ url, token, accounts }: Mock) {
    const client = createClient({ baseUrl: url, token })
    const orders: [
        index: number,
        away: number,
        body: Omit<CreateOrderInput, 'orderType' | 'limitPrice'>,
    ][] = [
        [0, 0.9, { symbol: 'AAPL', side: 'buy', quantity: '30' }],
        [3, 1.2, { symbol: 'BTC-USD', side: 'sell', quantity: '0.2' }],
        [4, 0.85, { symbol: 'AAPL', side: 'buy', quantity: '10' }],
    ]
    for (const [index, away, body] of orders) {
        const id = accounts[index]?.id ?? ''
        const { data } = await client.positions.list({ id })
        const price = data.find(({ symbol }) => symbol === body.symbol)
        await client.orders.create({
            id,
            body: {
                ...body,
                orderType: 'limit',
                limitPrice: (Number(price?.averageEntryPrice) * away).toFixed(
                    0,
                ),
            },
        })
    }
}
