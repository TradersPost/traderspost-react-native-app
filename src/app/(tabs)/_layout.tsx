import {
    type IconName,
    MenuFrame,
    MenuItem,
    theme,
    useStore,
    useWide,
    Words,
} from '@traderspost/react-native'
import { usePathname } from 'expo-router'
import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui'
import { StyleSheet } from 'react-native'
import { Mark } from '../../Mark'
import { useDesk } from '../../trade/DeskProvider'

const ITEMS = [
    { name: 'index', href: '/', label: 'Portfolio', icon: 'portfolio' },
    { name: 'trade', href: '/trade', label: 'Trade', icon: 'trade' },
    {
        name: 'watchlist',
        href: '/watchlist',
        label: 'Watchlist',
        icon: 'watchlist',
    },
    { name: 'orders', href: '/orders', label: 'Orders', icon: 'orders' },
] as const satisfies {
    name: string
    href: string
    label: string
    icon: IconName
}[]

/** The screens and the menu. A screen that was open stays as it was left, the chart too. */
export default function Screens() {
    useStore(theme)
    const desk = useDesk()
    const isWide = useWide()
    const path = usePathname()

    return (
        <Tabs style={[styles.all, isWide && styles.wide]}>
            <TabSlot style={styles.screen} />
            {/* The router looks for the triggers right here, so they are not in a component. */}
            <TabList asChild>
                <MenuFrame
                    open={ITEMS.findIndex(({ href }) => href === path)}
                    count={ITEMS.length}
                    brand={isRoomy => (
                        <>
                            <Mark size={30} />
                            {isRoomy && (
                                <Words look="strong">TradersPost</Words>
                            )}
                        </>
                    )}
                    onSettings={() => desk.show({ kind: 'settings' })}
                >
                    {ITEMS.map(({ name, href, label, icon }) => (
                        <TabTrigger key={name} name={name} href={href} asChild>
                            <MenuItem
                                isOpen={href === path}
                                label={label}
                                icon={icon}
                            />
                        </TabTrigger>
                    ))}
                </MenuFrame>
            </TabList>
        </Tabs>
    )
}

const styles = StyleSheet.create({
    all: { flex: 1 },
    // The menu comes second and is on the left.
    wide: { flexDirection: 'row-reverse' },
    screen: { flex: 1 },
})
