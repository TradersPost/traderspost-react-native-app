import { type Mock, startMock } from '@traderspost/mock'
import { createClient } from '@traderspost/sdk'
import { afterEach, expect, test, vi } from 'vitest'
import { Desk } from '../src/trade/desk.ts'

let mock: Mock
let desk: Desk

afterEach(async () => {
    desk.end()
    await mock.close()
})

async function open(accounts: Parameters<typeof startMock>[0]) {
    mock = await startMock(accounts)
    desk = await Desk.read(
        createClient({ baseUrl: mock.url, token: mock.token }),
        [
            'read:account',
            'read:trading',
            'stream:market',
            'stream:trading',
            'write:trading:paper',
        ],
    )
    await vi.waitFor(() =>
        expect(desk.portfolio.books.every(book => book.read === 'ready')).toBe(
            true,
        ),
    )
}

const PAPER = { broker: 'alpaca', mode: 'paper', name: 'Paper' } as const

test('starts in an account that can trade, and asks before it sends', async () => {
    await open({
        accounts: [{ broker: 'ts', mode: 'live', name: 'Real' }, PAPER],
    })
    await vi.waitFor(() => expect(desk.ticket?.isReady).toBe(true))
    const { ticket } = desk
    ticket?.set({ quantity: '5' })
    ticket?.review()

    expect(desk.account.mode).toBe('paper')
    expect(mock.at('alpaca').broker.orders()).toHaveLength(0)
    await vi.waitFor(() => expect(desk.question?.asked.step).toBe('ready'))
    await desk.question?.trader.confirmation.send()
    await vi.waitFor(() => expect(desk.said).toMatch(/AAPL/))
    expect(mock.at('alpaca').broker.orders()).toHaveLength(1)
    expect(desk.question).toBeNull()
    expect(desk.open).toBeNull()
})

test('an account that does not trade what is charted charts what it holds', async () => {
    await open({
        accounts: [
            PAPER,
            {
                broker: 'tradovate',
                mode: 'paper',
                positions: [{ symbol: 'MNQ', quantity: 1 }],
            },
        ],
    })
    const futures = desk.portfolio.books.find(
        ({ account }) =>
            account.mode === 'paper' && account.classes.includes('futures'),
    )
    desk.choose({ book: futures ?? null })

    expect(desk.instrument).toMatchObject({
        symbol: expect.stringMatching(/^MNQ/),
        assetClass: 'futures',
    })
})

test('a price of the chart offers the orders that wait there, and starts one', async () => {
    await open({ accounts: [PAPER] })
    await vi.waitFor(() => expect(desk.quote.price).not.toBeNull())
    const price = desk.quote.price ?? 0
    const below = Math.floor(price * 0.9)
    const kinds = (at: number) =>
        desk.startable(at).map(({ side, type }) => `${side} ${type}`)
    await vi.waitFor(() =>
        expect(kinds(below)).toEqual(['buy limit', 'sell stop']),
    )
    expect(kinds(Math.ceil(price * 1.1))).toEqual(['sell limit', 'buy stop'])

    await vi.waitFor(() => expect(desk.ticket?.isReady).toBe(true))
    await desk.start({ side: 'buy', type: 'limit' }, below)
    expect(desk.open).toEqual({ kind: 'order' })
    expect(desk.ticket?.fields).toMatchObject({
        side: 'buy',
        type: 'limit',
        limit: String(below),
    })
})

test('a contract of the option chain is written at its price, and beside the chart nothing opens', async () => {
    await open({ accounts: [PAPER] })
    await vi.waitFor(() => expect(desk.ticket?.isReady).toBe(true))
    desk.isWide = true
    const contract = {
        symbol: 'AAPL270115C00350000',
        assetClass: 'option',
        about: 'AAPL Jan 15 350 call',
    } as const
    await desk.pick(contract, 'buy', '4.20')

    expect(desk.open).toBeNull()
    expect(desk.ticket?.instrument).toEqual(contract)
    expect(desk.ticket?.fields).toMatchObject({ side: 'buy', limit: '4.20' })
})

test('tells when an order fills in any account', async () => {
    await open({ accounts: [PAPER, { ...PAPER, name: 'Second' }] })
    await vi.waitFor(() => expect(desk.ticket?.isReady).toBe(true))
    desk.ticket?.set({ quantity: '5' })
    desk.ticket?.review()
    await vi.waitFor(() => expect(desk.question?.asked.step).toBe('ready'))
    // What is charted next does not matter for it.
    desk.choose({ book: desk.portfolio.books[1] ?? null })
    await desk.question?.trader.confirmation.send()

    await vi.waitFor(() =>
        expect(desk.signals.all[0]).toMatchObject({
            kind: 'fill',
            title: expect.stringMatching(/^Bought 5 AAPL/),
        }),
    )
})
