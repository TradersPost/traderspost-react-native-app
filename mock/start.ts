// Runs the app against invented accounts and prices: `npm run demo` in a browser, `npm run demo ios` or `npm run demo android` on a phone, and `npm run demo mac` on this Mac.

import { spawn, spawnSync } from 'node:child_process'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { startMock } from '@traderspost/mock'
import { ACCOUNTS, placeOrders } from './accounts.ts'

const PORT = Number(process.env.MOCK_PORT ?? 8911)
const [where = 'web', ...more] = process.argv.slice(2)
const RUN: Record<string, string[]> = {
    web: ['npx', 'expo', 'start', '--web'],
    ios: ['npx', 'expo', 'run:ios'],
    android: ['npx', 'expo', 'run:android'],
    mac: ['node', 'scripts/mac.ts'],
}
const [command, ...args] = RUN[where] ?? []
if (command === undefined) {
    throw new Error(`Say web, ios, android or mac, not "${where}".`)
}

const mock = await startMock({ port: PORT, accounts: ACCOUNTS })
await placeOrders(mock)
console.log(
    'The app runs on invented accounts and prices. Nothing in it is real.',
)
if (where === 'android') {
    // An Android phone has a localhost of its own. This has to be done again when the emulator was started after it.
    const sdk =
        process.env.ANDROID_HOME ?? join(homedir(), 'Library/Android/sdk')
    spawnSync(
        join(sdk, 'platform-tools/adb'),
        ['reverse', `tcp:${PORT}`, `tcp:${PORT}`],
        { stdio: 'inherit' },
    )
}
const app = spawn(command, [...args, ...more], {
    stdio: 'inherit',
    env: { ...process.env, EXPO_PUBLIC_TRADERSPOST_API: mock.url },
})
app.on('exit', code => process.exit(code ?? 0))
