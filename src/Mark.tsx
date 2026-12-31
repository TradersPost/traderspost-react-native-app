import { Image } from 'react-native'

/** The logo of the app: put your own at `assets/icon.png`. */
export const Mark = ({ size }: { size: number }) => (
    <Image
        source={require('../assets/icon.png')}
        accessible={false}
        style={{ width: size, height: size, borderRadius: size / 4 }}
    />
)
