// "Download on the App Store" / "Get it on Google Play" buttons linking to the Motaa apps.
// Used in the landing page hero and the footer. Each opens the store in a new tab.
import { Box, Flex, Text } from '@chakra-ui/react';
import { RiAppleFill, RiGooglePlayFill } from 'react-icons/ri';

export const APP_STORE_URL = 'https://apps.apple.com/us/app/motaa/id6821890276';
export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.Motaaltd.Motaa';

const STORES = [
  { key: 'ios', href: APP_STORE_URL, icon: RiAppleFill, small: 'Download on the', big: 'App Store', label: 'Download Motaa on the App Store' },
  { key: 'android', href: PLAY_STORE_URL, icon: RiGooglePlayFill, small: 'Get it on', big: 'Google Play', label: 'Get Motaa on Google Play' },
];

/**
 * @param {'dark'|'light'} tone dark: black buttons (on light or photo backgrounds); light: white outline (on the blue footer)
 * @param {'start'|'center'} justify
 */
export default function AppStoreBadges({ tone = 'dark', justify = 'center', size = 'md', ...props }) {
  const dark = tone === 'dark';
  const h = size === 'sm' ? '44px' : { base: '48px', md: '52px' };
  return (
    <Flex gap={3} wrap="wrap" justify={justify === 'start' ? 'flex-start' : 'center'} {...props}>
      {STORES.map((s) => (
        <Flex
          key={s.key}
          as="a"
          href={s.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={s.label}
          align="center"
          gap={2.5}
          h={h}
          minW={size === 'sm' ? '148px' : '164px'}
          px={4}
          borderRadius="12px"
          bg={dark ? 'black' : 'transparent'}
          color="white"
          borderWidth="1px"
          borderColor={dark ? 'whiteAlpha.300' : 'whiteAlpha.700'}
          transition="transform .15s, background .15s"
          _hover={{ transform: 'translateY(-2px)', bg: dark ? '#1a1a1a' : 'whiteAlpha.200', textDecoration: 'none' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'tertiary', outlineOffset: '2px' }}
        >
          <Box as={s.icon} boxSize={size === 'sm' ? '24px' : '28px'} flexShrink={0} aria-hidden="true" />
          <Box textAlign="left" lineHeight="1.1">
            <Text fontSize="10px" letterSpacing="0.02em" opacity={0.9}>{s.small}</Text>
            <Text fontSize={size === 'sm' ? '16px' : '18px'} fontWeight={600} letterSpacing="-0.01em">{s.big}</Text>
          </Box>
        </Flex>
      ))}
    </Flex>
  );
}
