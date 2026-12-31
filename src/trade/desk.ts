// Everything the screens share: the accounts, what is charted, the order that is written, and the question before anything is sent.
import {
    type Account,
    type AccountBook,
    Capabilities,
    FillWatch,
    type HeldPosition,
    type Instrument,
    isSameInstrument,
    isWorking,
    type LiveStream,
    OptionChain,
    openAccounts,
    Portfolio,
    PriceAlerts,
    priceIn,
    readStored,
    SharedQuotes,
    type SignalPlayer,
    Signals,
    Store,
    SymbolSearch,
    Watchlist,
    writeStored,
} from '@traderspost/accounts'
import { alertSignal, fillSignal } from '@traderspost/accounts/text'
import { pointValueOf, Quote, SymbolDetails } from '@traderspost/chart/prices'
import {
    type Asked,
    PositionActions,
    Ticket,
    Trader,
} from '@traderspost/orders'
import { nameOf, sentText } from '@traderspost/orders/text'
import type {
    Order,
    OrderSide,
    Scope,
    TradersPostClient,
} from '@traderspost/sdk'

/** What is charted before anything was chosen, in the order to try them. */
const FIRST: Instrument[] = [
    { symbol: 'AAPL', assetClass: 'us_equity', about: 'Apple' },
    { symbol: 'BTC-USD', assetClass: 'crypto', about: 'Bitcoin' },
]

/** What the watchlist of somebody new has. */
const FIRST_WATCHED: Instrument[] = [
    { symbol: 'AAPL', assetClass: 'us_equity', about: 'Apple Inc.' },
    { symbol: 'NVDA', assetClass: 'us_equity', about: 'NVIDIA Corporation' },
    { symbol: 'BTC-USD', assetClass: 'crypto', about: 'Bitcoin' },
    { symbol: 'ETH-USD', assetClass: 'crypto', about: 'Ethereum' },
]

/** What is open over the screens. */
export type Open =
    | {
          kind:
              | 'order'
              | 'symbol'
              | 'account'
              | 'watch'
              | 'more'
              | 'alerts'
              | 'settings'
      }
    | { kind: 'position'; book: AccountBook; position: HeldPosition }
    | { kind: 'details' | 'edit'; book: AccountBook; order: Order }
    | { kind: 'balance'; book: AccountBook }
    | { kind: 'about'; details: SymbolDetails }
    | { kind: 'chain'; chain: OptionChain }
    | { kind: 'price'; price: number }

/** What is chosen about the chart, besides the symbol. It is remembered. */
export interface View {
    /** One of `TIMEFRAMES` of the App Kit. */
    timeframe: string
    /** Whether stocks have their bars before and after the market too. */
    isExtended: boolean
    hasTrades: boolean
}
const VIEW = 'traderspost-view'

/** An order that can be started at a price of the chart. */
export interface Startable {
    side: OrderSide
    type: 'limit' | 'stop'
}

/** How long a message stays. */
const SAID_MS = 5_000

export class Desk extends Store {
    readonly accounts: Account[]
    readonly stream: LiveStream
    readonly portfolio: Portfolio
    readonly search: SymbolSearch
    /** The price of what is charted. */
    readonly quote: Quote
    readonly watchlist: Watchlist
    readonly alerts: PriceAlerts
    /** Tells what happened: an order that filled in any account, or a price that was reached. */
    readonly signals: Signals
    readonly capabilities: Capabilities
    /** The book of the account that is traded in, or null for a customer without one. */
    book: AccountBook | null
    instrument: Instrument
    ticket: Ticket | null = null
    open: Open | null = null
    /** What was just sent, or empty. */
    said = ''
    view: View = {
        timeframe: '5',
        isExtended: false,
        hasTrades: true,
        ...(readStored(VIEW) as Partial<View> | null),
    }
    /** Whether the charted symbol has options that can be traded in this account. */
    hasOptions = false
    /** On a Mac or a tablet the order form is beside the chart, and opens nothing over it. */
    isWide = false
    #client: TradersPostClient
    #quotes: SharedQuotes
    #traders = new Map<AccountBook, Trader>()
    #tickets = new Map<AccountBook, Ticket>()
    #stopQuote = () => {}
    #stopBook = () => {}
    #fills: FillWatch[]
    #silence: ReturnType<typeof setTimeout> | undefined

    static async read(
        client: TradersPostClient,
        scopes: Scope[],
        player?: SignalPlayer,
    ): Promise<Desk> {
        const { stream, accounts } = await openAccounts(client, scopes)

        return new Desk(client, stream, accounts, player)
    }

    constructor(
        client: TradersPostClient,
        stream: LiveStream,
        accounts: Account[],
        /** What makes the sounds. In a browser there is one already. */
        player?: SignalPlayer,
    ) {
        super()
        this.#client = client
        this.stream = stream
        this.accounts = accounts
        this.search = new SymbolSearch(client)
        this.quote = new Quote(client)
        this.capabilities = new Capabilities(client, () => this.changed())
        this.portfolio = new Portfolio(client, stream, accounts, {
            history: false,
        })
        this.#quotes = new SharedQuotes(stream)
        this.signals = new Signals({ player })
        this.alerts = new PriceAlerts(this.#quotes, {
            onReached: reached => this.signals.tell(alertSignal(reached)),
        })
        this.watchlist = new Watchlist(client, this.#quotes, {
            start: FIRST_WATCHED,
        })
        const { books } = this.portfolio
        this.#fills = books.map(
            book =>
                new FillWatch(book, (order, quantity, account) =>
                    this.signals.tell(fillSignal(order, quantity, account)),
                ),
        )
        // One that can be traded in comes first.
        this.book =
            books.find(({ account }) => account.canTrade && account.enabled) ??
            books[0] ??
            null
        this.instrument = FIRST[0] as Instrument
        this.choose({})
    }

    get account(): Account {
        return this.book?.account ?? (this.accounts[0] as Account)
    }

    /** The question that is open, or null. */
    get question(): { asked: Asked; trader: Trader } | null {
        for (const trader of this.#traders.values()) {
            const { asked } = trader.confirmation
            if (asked !== null) {
                return { asked, trader }
            }
        }

        return null
    }

    traderOf(book: AccountBook): Trader {
        let trader = this.#traders.get(book)
        if (trader === undefined) {
            trader = new Trader(this.#client, book, {
                onSent: (what, sent) => {
                    this.open = null
                    this.say(sentText(what, sent))
                },
            })
            trader.confirmation.onChange(() => this.changed())
            this.#traders.set(book, trader)
        }

        return trader
    }

    /** What can be done with a position besides closing it. */
    actionsOf(book: AccountBook, position: HeldPosition) {
        const { instrument, quote } = this
        // The step of its prices is only known of what is charted, and a broker refuses a stop between two of them.
        const step = isSameInstrument(position, instrument)
            ? quote.minMove
            : undefined

        return new PositionActions({
            book,
            trader: this.traderOf(book),
            capabilities: this.capabilities,
            minMoveOf: () => Number(step),
        })
            .of(position)
            .filter(({ kind }) => kind !== 'breakeven' || step !== undefined)
    }

    /** Charts and trades something else, in this account or in another one. */
    choose({
        book = this.book,
        instrument = this.instrument,
    }: {
        book?: AccountBook | null
        instrument?: Instrument
    }): void {
        this.book = book
        this.instrument = this.#offered(instrument)
        this.open = null
        this.#follow()
    }

    show(open: Open | null): void {
        this.open = open
        this.changed()
    }

    look(change: Partial<View>): void {
        this.view = { ...this.view, ...change }
        writeStored(VIEW, this.view)
        this.changed()
    }

    /** What an order does, as "Stop loss". */
    nameOf(book: AccountBook, order: Order): string {
        return nameOf({ order, exit: this.traderOf(book).exitOf(order) })
    }

    showOrder(book: AccountBook, order: Order): void {
        this.#readCapabilities(book)
        this.show({ kind: 'details', book, order })
    }

    /** All about what is charted, or about something else. */
    showSymbol(
        { symbol, assetClass }: Pick<Instrument, 'symbol' | 'assetClass'> = this
            .instrument,
        account = this.account,
    ): void {
        this.show({
            kind: 'about',
            details: new SymbolDetails(
                this.#client,
                this.#quotes,
                { account, ticker: this.instrument },
                { symbol, assetClass },
            ),
        })
    }

    showChain(): void {
        this.show({
            kind: 'chain',
            chain: new OptionChain(
                this.#client,
                this.#quotes,
                this.account,
                this.instrument,
            ),
        })
    }

    /** Writes an order for what is charted. */
    async order(side: OrderSide): Promise<void> {
        const { ticket, instrument } = this
        if (ticket !== null) {
            this.show(this.isWide ? null : { kind: 'order' })
            if (!isSameInstrument(ticket.instrument, instrument)) {
                await ticket.trade(instrument)
            }
            ticket.set({ side })
        }
    }

    /** An option, at the price that was picked from its chain. */
    async pick(
        contract: Instrument,
        side: OrderSide,
        price: string,
    ): Promise<void> {
        const { ticket } = this
        if (ticket === null) {
            return
        }
        this.show(this.isWide ? null : { kind: 'order' })
        await ticket.trade(contract)
        if (ticket.instrument === contract && ticket.isReady) {
            const isLimit =
                price !== '' &&
                ticket.can?.supportedOrderTypes.includes('limit') === true
            ticket.set({
                side,
                ...(isLimit ? { type: 'limit', limit: price } : {}),
            })
        }
    }

    /** The orders that wait at a price of the chart. One on the other side of the market would fill at once or be refused, and is not offered. */
    startable(price: number): Startable[] {
        const { account, instrument, quote } = this
        if (
            account.id === undefined ||
            !account.enabled ||
            !account.canTrade ||
            account.isLocked ||
            instrument.assetClass === 'index'
        ) {
            return []
        }
        const can = this.capabilities.known(account, instrument.assetClass)
        const all: (Startable & { isAbove: boolean })[] = [
            { side: 'buy', type: 'limit', isAbove: false },
            { side: 'sell', type: 'stop', isAbove: false },
            { side: 'sell', type: 'limit', isAbove: true },
            { side: 'buy', type: 'stop', isAbove: true },
        ]

        return all.filter(
            ({ type, isAbove }) =>
                can?.supportedOrderTypes.includes(type) === true &&
                (quote.price === null || price > quote.price === isAbove),
        )
    }

    /** Writes one of those. */
    async start({ side, type }: Startable, price: number): Promise<void> {
        await this.order(side)
        const { ticket } = this
        if (
            ticket?.isReady === true &&
            isSameInstrument(ticket.instrument, this.instrument)
        ) {
            ticket.set({
                type,
                limit: type === 'limit' ? String(price) : '',
                stop: type === 'stop' ? String(price) : '',
                // Those of another price can be on the wrong side of this one.
                profit: '',
                loss: '',
            })
        }
    }

    /** Tells when what is charted trades at `price`. */
    alertAt(price: number): void {
        if (this.quote.price !== null) {
            this.alerts.add(this.instrument, price, this.quote.price)
        }
    }

    say(text: string): void {
        clearTimeout(this.#silence)
        this.said = text
        this.#silence = setTimeout(() => {
            this.said = ''
            this.changed()
        }, SAID_MS)
        this.changed()
    }

    /** Stops everything, for somebody who signs out. */
    end(): void {
        clearTimeout(this.#silence)
        this.#stopQuote()
        this.#stopBook()
        this.watchlist.close()
        this.alerts.close()
        for (const watch of this.#fills) {
            watch.close()
        }
        for (const book of this.portfolio.books) {
            book.close()
        }
    }

    /** An account may not trade what was charted in the one before. */
    #offered(instrument: Instrument): Instrument {
        const { classes } = this.account
        const isOffered = ({ assetClass }: Pick<Instrument, 'assetClass'>) =>
            classes.includes(assetClass)
        if (isOffered(instrument)) {
            return instrument
        }
        const [held] = this.book?.positions.values() ?? []

        return held === undefined
            ? (FIRST.find(isOffered) ?? instrument)
            : { symbol: held.symbol, assetClass: held.assetClass, about: '' }
    }

    #follow(): void {
        const { account, book, instrument, quote } = this
        this.#stopQuote()
        quote.load(account, account.feeds[0], instrument)
        this.#stopQuote = this.#quotes.quotes(
            account.id,
            [instrument.symbol],
            quoted => {
                const close = priceIn(quoted)
                if (close !== null) {
                    quote.traded({
                        time: Date.now(),
                        open: close,
                        high: close,
                        low: close,
                        close,
                    })
                }
            },
        )
        this.ticket = book === null ? null : this.#ticketOf(book)
        this.ticket?.trade(instrument)
        this.watchlist.follow(account)
        this.alerts.follow(account)
        this.#stopBook()
        if (book !== null) {
            this.#stopBook = book.onChange(() => this.#readCapabilities(book))
            this.#readCapabilities(book)
        }
        this.#findOptions()
        this.changed()
    }

    /** What the broker takes for all that waits in the account, as an order shows what can be changed of it. */
    #readCapabilities({ account, working }: AccountBook): void {
        for (const assetClass of new Set(
            working.filter(isWorking).map(({ assetClass }) => assetClass),
        )) {
            if (this.capabilities.known(account, assetClass) === null) {
                this.capabilities.of(account, assetClass).catch(console.warn)
            }
        }
    }

    /** The chain of a stock or an index, when the broker trades its options. */
    async #findOptions(): Promise<void> {
        const { account, instrument } = this
        const isIndex = instrument.assetClass === 'index'
        this.hasOptions = false
        if (
            account.id === undefined ||
            !(isIndex || instrument.assetClass === 'us_equity')
        ) {
            return
        }
        try {
            const can = await this.capabilities.of(
                account,
                isIndex ? 'index_options' : 'option',
            )
            if (this.account === account && this.instrument === instrument) {
                this.hasOptions = isIndex
                    ? can.indexOptionsSupport
                    : can.optionsSupport
                this.changed()
            }
        } catch (error) {
            console.warn(error)
        }
    }

    #ticketOf(book: AccountBook): Ticket {
        const known = this.#tickets.get(book)
        if (known !== undefined) {
            return known
        }
        const ofCharted =
            (value: () => number | null) =>
            (one: Instrument): number | null =>
                isSameInstrument(one, this.instrument) ? value() : null
        const ticket = new Ticket({
            book,
            trader: this.traderOf(book),
            capabilities: this.capabilities,
            priceOf: ofCharted(() => this.quote.price),
            pointValueOf: ofCharted(() =>
                pointValueOf({ ticker: this.instrument }, this.quote),
            ),
        })
        this.#tickets.set(book, ticket)

        return ticket
    }
}
