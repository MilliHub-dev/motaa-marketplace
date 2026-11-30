// Manufacturer dashboard: the product catalogue. Each part with its genuine part number, the cars it fits and its
// warranty, and how complete the entry is (a complete catalogue sells better and builds trust).
import {
  Box, Button, CircularProgress, CircularProgressLabel, Flex, HStack, Image, Input, InputGroup, InputLeftElement, Skeleton, Stack, Table,
  Tbody, Td, Text, Th, Thead, Tooltip, Tr,
} from '@chakra-ui/react';
import { Check, Package, Pencil, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { Link as RLink } from 'react-router-dom';
import { CardEmpty, DASH, DashCard, PageHeader, StatusPill, naira } from '../../../components/dashboard/ui';
import { ErrorState } from '../../../components/states';
import { useApiQuery } from '../../../hooks/useApi';

const CHECKS = [['part_number', 'Part number'], ['fitment', 'Fits'], ['warranty', 'Warranty'], ['photo', 'Photo'], ['description', 'Description']];

function Completeness({ value }) {
  const color = value >= 100 ? DASH.green : value >= 60 ? DASH.amber : '#DC2626';
  return <CircularProgress value={value} color={color} size="40px" thickness="10px" trackColor={DASH.page}><CircularProgressLabel fontSize="10px" fontWeight={700}>{value}%</CircularProgressLabel></CircularProgress>;
}

export default function Catalogue() {
  const [q, setQ] = useState('');
  const query = useApiQuery((api, signal) => api.get('/parts/seller/manufacturer/catalogue/', { signal, params: { q } }), [q], { select: (b) => b?.data });
  const data = query.data;
  const items = data?.items || [];
  if (query.error && !data) return <ErrorState error={query.error} onRetry={query.reload} minH="50vh" />;
  const incomplete = items.filter((i) => i.complete < 100).length;

  return (
    <Box>
      <PageHeader title="Catalogue" subtitle="Your parts with genuine part numbers, the cars they fit and their warranty."
        actions={<Button as={RLink} to="/parts-store/parts/add" borderRadius="full" bg={DASH.blue} color="white" _hover={{ bg: '#00539A' }} leftIcon={<Plus size={16} />}>Add a part</Button>} />

      <Flex gap={4} mb={5} direction={{ base: 'column', md: 'row' }}>
        <DashCard flex={1} p={{ base: 4, md: 5 }}>
          <HStack spacing={4}>
            <CircularProgress value={data?.complete || 0} color={DASH.blue} size="64px" thickness="10px" trackColor={DASH.page}>
              <CircularProgressLabel fontWeight={700}>{data?.complete ?? 0}%</CircularProgressLabel>
            </CircularProgress>
            <Box>
              <Text fontWeight={600}>Catalogue complete</Text>
              <Text fontSize="sm" color={DASH.muted}>{incomplete ? `${incomplete} part${incomplete === 1 ? '' : 's'} missing details. Complete them so customers trust they fit.` : 'Every part is fully described. Great work.'}</Text>
            </Box>
          </HStack>
        </DashCard>
        <DashCard p={{ base: 4, md: 5 }} minW={{ md: '320px' }}>
          <InputGroup>
            <InputLeftElement pointerEvents="none" color={DASH.muted}><Search size={16} /></InputLeftElement>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, part number or car" borderRadius="full" bg={DASH.page} border="none" />
          </InputGroup>
          <Text fontSize="xs" color={DASH.muted} mt={2}>{data ? `${data.count} part${data.count === 1 ? '' : 's'}` : ''}</Text>
        </DashCard>
      </Flex>

      <DashCard p={0} overflow="hidden">
        {query.loading && !data ? <Box p={5}><Skeleton h="240px" borderRadius="12px" /></Box> : !items.length ? (
          <CardEmpty icon={Package} title={q ? 'No parts match' : 'No parts yet'} body="Add your parts with their genuine part numbers and the cars they fit." action={{ to: '/parts-store/parts/add', label: 'Add a part' }} />
        ) : (
          <>
            <Box display={{ base: 'none', lg: 'block' }} overflowX="auto">
              <Table size="sm" sx={{ 'th, td': { borderColor: DASH.line, py: 3 } }}>
                <Thead><Tr>
                  <Th pl={6} textTransform="none" letterSpacing={0} fontWeight={600}>Part</Th>
                  <Th textTransform="none" letterSpacing={0} fontWeight={600}>Part number</Th>
                  <Th textTransform="none" letterSpacing={0} fontWeight={600}>Fits</Th>
                  <Th textTransform="none" letterSpacing={0} fontWeight={600}>Warranty</Th>
                  <Th textTransform="none" letterSpacing={0} fontWeight={600} isNumeric>Price</Th>
                  <Th textTransform="none" letterSpacing={0} fontWeight={600}>Complete</Th>
                  <Th />
                </Tr></Thead>
                <Tbody>
                  {items.map((p) => (
                    <Tr key={p.id} _hover={{ bg: DASH.page }}>
                      <Td pl={6}>
                        <HStack spacing={3}>
                          {p.image ? <Image src={p.image} alt="" boxSize="40px" objectFit="contain" borderRadius="8px" bg={DASH.page} />
                            : <Flex boxSize="40px" borderRadius="8px" bg={DASH.page} align="center" justify="center" color={DASH.muted}><Package size={16} /></Flex>}
                          <Box minW={0}>
                            <Text fontWeight={600} noOfLines={1} maxW="260px">{p.name}</Text>
                            <HStack spacing={2}>
                              <Text fontSize="xs" color={DASH.muted}>{p.category || 'No category'} · {p.stock} in stock</Text>
                              {!p.active && <StatusPill tone="grey">Hidden</StatusPill>}
                            </HStack>
                          </Box>
                        </HStack>
                      </Td>
                      <Td>{p.part_number ? <Text fontFamily="mono" fontSize="sm">{p.part_number}</Text> : <Text color="red.500" fontSize="sm">Missing</Text>}</Td>
                      <Td maxW="220px">
                        {p.universal ? <StatusPill tone="blue">Universal</StatusPill> : p.fits_count
                          ? <Tooltip label={p.fits.join(', ')}><Text fontSize="sm" noOfLines={1}>{p.fits[0]}{p.fits_count > 1 ? ` +${p.fits_count - 1}` : ''}</Text></Tooltip>
                          : <Text color="red.500" fontSize="sm">Missing</Text>}
                      </Td>
                      <Td>{p.warranty ? <Text fontSize="sm">{p.warranty}</Text> : <Text color={DASH.muted} fontSize="sm">None</Text>}</Td>
                      <Td isNumeric fontWeight={600}>{naira(p.price)}</Td>
                      <Td>
                        <Tooltip label={CHECKS.map(([k, l]) => `${p.checks[k] ? '✓' : '✗'} ${l}`).join('  ')}>
                          <Box display="inline-block"><Completeness value={p.complete} /></Box>
                        </Tooltip>
                      </Td>
                      <Td pr={6}><Button as={RLink} to={`/parts-store/parts/${p.id}`} size="sm" variant="ghost" borderRadius="full" leftIcon={<Pencil size={14} />}>Edit</Button></Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
            <Stack display={{ base: 'flex', lg: 'none' }} spacing={0} divider={<Box borderBottomWidth="1px" borderColor={DASH.line} />}>
              {items.map((p) => (
                <Flex key={p.id} as={RLink} to={`/parts-store/parts/${p.id}`} p={4} gap={3} align="center">
                  <Completeness value={p.complete} />
                  <Box flex={1} minW={0}>
                    <Text fontWeight={600} noOfLines={1}>{p.name}</Text>
                    <Text fontSize="xs" color={DASH.muted} noOfLines={1}>{p.part_number || 'No part number'} · {p.universal ? 'Universal' : p.fits[0] || 'No fitment'}</Text>
                    <HStack spacing={2} mt={1} flexWrap="wrap">
                      {CHECKS.map(([k, l]) => (
                        <HStack key={k} spacing={0.5} fontSize="10px" color={p.checks[k] ? DASH.green : '#DC2626'}>{p.checks[k] ? <Check size={10} /> : <X size={10} />}<Text>{l}</Text></HStack>
                      ))}
                    </HStack>
                  </Box>
                  <Text fontWeight={600} fontSize="sm">{naira(p.price, { short: true })}</Text>
                </Flex>
              ))}
            </Stack>
          </>
        )}
      </DashCard>
    </Box>
  );
}
