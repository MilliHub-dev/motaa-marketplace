// /manufacturers/:slug — an official spare part manufacturer's brand page: banner, story, facts, featured parts,
// every part on sale, and the shops it has authorised to resell its brand.
import {
  Avatar, Box, Button, Container, Flex, Grid, Heading, HStack, Icon, Image, Link, SimpleGrid, Skeleton, Stack, Tag, Text, Wrap, WrapItem,
  useDisclosure,
} from '@chakra-ui/react';
import { BadgeCheck, ExternalLink, Globe, MapPin, MessageCircle, Package, ShieldCheck, Sparkles } from 'lucide-react';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link as RLink, useParams } from 'react-router-dom';
import { GlobalStore } from '../../../App';
import { ChatPopup } from '../../../components/chat';
import { BackButton } from '../../../components/nav';
import { PartCard } from '../../../components/parts';
import { EmptyState, ErrorState } from '../../../components/states';
import { useApiQuery } from '../../../hooks/useApi';

function Hero({ brand, partsCount, sellers, onChat, canChat }) {
  const color = brand.color || '#0065B5';
  return (
    <Box position="relative" color="white" overflow="hidden"
      bg={brand.banner ? undefined : `linear-gradient(120deg, ${color} 0%, #0B1220 110%)`}
      bgImage={brand.banner ? `linear-gradient(90deg, rgba(11,18,32,0.88) 0%, rgba(11,18,32,0.45) 60%, rgba(11,18,32,0.25) 100%), url(${brand.banner})` : undefined}
      bgSize="cover" bgPos="center">
      <Box position="absolute" w="480px" h="480px" borderRadius="full" bg={color} opacity={0.25} filter="blur(90px)" top="-200px" right="-120px" pointerEvents="none" />
      <Container maxW="container.xl" position="relative" pt={{ base: 6, md: 10 }} pb={{ base: 10, md: 16 }}>
        <BackButton to="/parts" mb={6} bg="whiteAlpha.200" color="white" borderColor="whiteAlpha.400" _hover={{ bg: 'whiteAlpha.300' }} />
        <Flex gap={{ base: 4, md: 6 }} align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }}>
          {brand.logo
            ? <Image src={brand.logo} alt={`${brand.name} logo`} boxSize={{ base: '84px', md: '112px' }} objectFit="contain" bg="white" borderRadius="24px" p={3} boxShadow="0 10px 30px rgba(0,0,0,0.25)" />
            : <Flex boxSize={{ base: '84px', md: '112px' }} bg="white" color={color} borderRadius="24px" align="center" justify="center" fontWeight={800} fontSize="4xl">{brand.name?.[0]}</Flex>}
          <Box flex={1} minW={0}>
            <HStack spacing={2} mb={2} flexWrap="wrap">
              <Tag size="md" borderRadius="full" bg="white" color={color} fontWeight={700}><Icon as={BadgeCheck} boxSize={4} mr={1} /> Official manufacturer</Tag>
              {brand.verified && <Tag size="md" borderRadius="full" bg="whiteAlpha.300" color="white" fontWeight={600}><Icon as={ShieldCheck} boxSize={4} mr={1} /> Verified by Motaa</Tag>}
            </HStack>
            <Heading as="h1" fontSize={{ base: '3xl', md: '5xl' }} lineHeight={1.05} fontWeight={700}>{brand.name}</Heading>
            {brand.tagline && <Text fontSize={{ base: 'md', md: 'xl' }} color="whiteAlpha.900" mt={2}>{brand.tagline}</Text>}
            <HStack spacing={5} mt={4} color="whiteAlpha.900" fontSize="sm" flexWrap="wrap">
              <HStack spacing={1}><Icon as={Package} boxSize={4} /><Text><b>{partsCount}</b> genuine part{partsCount === 1 ? '' : 's'}</Text></HStack>
              {sellers > 0 && <HStack spacing={1}><Icon as={ShieldCheck} boxSize={4} /><Text><b>{sellers}</b> authorised seller{sellers === 1 ? '' : 's'}</Text></HStack>}
              {brand.state && <HStack spacing={1}><Icon as={MapPin} boxSize={4} /><Text>{brand.state}</Text></HStack>}
            </HStack>
          </Box>
          <Stack spacing={2} w={{ base: '100%', md: 'auto' }}>
            {canChat && <Button size="lg" borderRadius="full" bg="white" color="secondary" leftIcon={<MessageCircle size={18} />} onClick={onChat} _hover={{ bg: 'whiteAlpha.900' }}>Message {brand.name}</Button>}
            {brand.website && (
              <Button as={Link} href={brand.website} isExternal size="lg" borderRadius="full" variant="outline" color="white" borderColor="whiteAlpha.600" _hover={{ bg: 'whiteAlpha.200', textDecoration: 'none' }}
                leftIcon={<Globe size={18} />} rightIcon={<ExternalLink size={14} />}>Website</Button>
            )}
          </Stack>
        </Flex>
      </Container>
    </Box>
  );
}

export default function ManufacturerPage() {
  const { slug } = useParams();
  const { authUser } = useContext(GlobalStore);
  const chat = useDisclosure();
  const [category, setCategory] = useState('');
  const query = useApiQuery((api, signal) => api.get(`/parts/manufacturers/${slug}/`, { signal }), [slug], { select: (b) => b?.data });
  const data = query.data;
  useEffect(() => { document.title = data?.brand?.name ? `${data.brand.name}: official spare parts | Motaa` : 'Spare part manufacturer | Motaa'; }, [data?.brand?.name]);
  const parts = useMemo(() => (data?.parts || []).filter((p) => !category || p.category?.name === category), [data, category]);

  if (query.loading && !data) return <Box><Skeleton h="320px" /><Container maxW="container.xl" py={8}><Skeleton h="300px" borderRadius="xl" /></Container></Box>;
  if (query.error && !data) return <Container maxW="container.md" py={12}><ErrorState error={query.error} onRetry={query.reload} /></Container>;
  const { brand } = data;
  const color = brand.color || '#0065B5';
  const isCustomer = authUser?.user_type === 'customer';

  return (
    <Box bg="gray.50" pb={{ base: 10, md: 16 }}>
      <Hero brand={brand} partsCount={data.parts_count} sellers={data.authorised_sellers.length} canChat={isCustomer} onChat={chat.onOpen} />

      <Container maxW="container.xl" mt={{ base: -6, md: -8 }} position="relative">
        <Grid templateColumns={{ base: 'minmax(0,1fr)', lg: 'minmax(0,2fr) minmax(0,1fr)' }} gap={6} alignItems="start">
          <Box bg="white" borderRadius="2xl" p={{ base: 5, md: 7 }} boxShadow="0 12px 40px rgba(16,24,40,0.08)">
            <Heading as="h2" size="md" mb={3}>About {brand.name}</Heading>
            {brand.paragraphs?.length
              ? <Stack spacing={3}>{brand.paragraphs.map((p, i) => <Text key={i} color="gray.700" lineHeight={1.7}>{p}</Text>)}</Stack>
              : <Text color="gray.500">{brand.name} is an official spare part manufacturer on Motaa. Every part here comes straight from the maker.</Text>}
          </Box>
          <Stack spacing={4}>
            <Box bg="white" borderRadius="2xl" p={5} boxShadow="0 12px 40px rgba(16,24,40,0.08)" borderTopWidth="4px" borderTopColor={color}>
              <HStack spacing={2} mb={3}><Icon as={Sparkles} color={color} boxSize={5} /><Text fontWeight={700}>Why buy genuine</Text></HStack>
              <Stack spacing={2} fontSize="sm" color="gray.700">
                <Text>✓ Sold by the manufacturer, not a reseller</Text>
                <Text>✓ Genuine part numbers you can check</Text>
                <Text>✓ Pay through Motaa: we hold the money until it arrives</Text>
              </Stack>
            </Box>
            {brand.facts?.length > 0 && (
              <Box bg="white" borderRadius="2xl" p={5}>
                <Stack spacing={3}>{brand.facts.map((f) => (
                  <Flex key={f.label} justify="space-between" gap={3} fontSize="sm"><Text color="gray.500">{f.label}</Text><Text fontWeight={600} textAlign="right">{f.value}</Text></Flex>
                ))}</Stack>
              </Box>
            )}
          </Stack>
        </Grid>

        {data.featured.length > 0 && (
          <Box mt={10}>
            <HStack mb={4} spacing={2}><Icon as={Sparkles} color={color} /><Heading as="h2" size="md">Featured parts</Heading></HStack>
            <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} spacing={{ base: 3, md: 5 }}>{data.featured.map((p) => <PartCard key={p.uuid} part={p} />)}</SimpleGrid>
          </Box>
        )}

        <Box mt={10}>
          <Flex justify="space-between" align={{ md: 'center' }} mb={4} gap={3} direction={{ base: 'column', md: 'row' }}>
            <Heading as="h2" size="md">All {brand.name} parts ({data.parts_count})</Heading>
            {data.categories.length > 1 && (
              <Wrap spacing={2}>
                {['', ...data.categories].map((c) => (
                  <WrapItem key={c || 'all'}>
                    <Button size="sm" borderRadius="full" variant="outline" bg={category === c ? 'blue.50' : 'white'} borderColor={category === c ? 'primary' : 'gray.200'}
                      color={category === c ? 'primary' : 'gray.700'} onClick={() => setCategory(c)}>{c || 'All'}</Button>
                  </WrapItem>
                ))}
              </Wrap>
            )}
          </Flex>
          {parts.length
            ? <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} spacing={{ base: 3, md: 5 }}>{parts.map((p) => <PartCard key={p.uuid} part={p} />)}</SimpleGrid>
            : <EmptyState icon={Package} title="No parts on sale yet" description="Check back soon." />}
        </Box>

        {data.authorised_sellers.length > 0 && (
          <Box mt={12}>
            <HStack mb={1} spacing={2}><Icon as={ShieldCheck} color={color} /><Heading as="h2" size="md">Authorised {brand.name} sellers</Heading></HStack>
            <Text color="gray.600" mb={4} fontSize="sm">Shops {brand.name} has approved to sell its genuine parts.</Text>
            <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} spacing={3}>
              {data.authorised_sellers.map((s) => (
                <Flex key={s.uuid} as={RLink} to={`/parts/stores/${s.uuid}`} bg="white" borderRadius="xl" borderWidth="1px" borderColor="gray.100" p={4} gap={3} align="center"
                  _hover={{ borderColor: color, boxShadow: 'sm' }}>
                  <Avatar size="sm" name={s.name} src={s.logo || undefined} />
                  <Box minW={0}>
                    <Text fontWeight={600} noOfLines={1}>{s.name}</Text>
                    <Text fontSize="xs" color="gray.500">{[s.city, s.state].filter(Boolean).join(', ') || 'Nigeria'}</Text>
                  </Box>
                </Flex>
              ))}
            </SimpleGrid>
          </Box>
        )}
      </Container>
      {isCustomer && <ChatPopup isOpen={chat.isOpen} onClose={chat.onClose} recipient={brand.chat_recipient} recipient_name={brand.name} placeholder="Hi, do you have this part in stock?" />}
    </Box>
  );
}
