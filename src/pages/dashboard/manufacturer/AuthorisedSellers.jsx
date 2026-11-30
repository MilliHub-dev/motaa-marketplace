// Manufacturer dashboard: shops officially reselling the brand. Search verified parts shops on Motaa and authorise
// them; their shop and parts then show an "Authorised seller" badge.
import { Avatar, Box, Button, Flex, Grid, HStack, Input, InputGroup, InputLeftElement, Skeleton, Stack, Text } from '@chakra-ui/react';
import { BadgeCheck, MapPin, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { Link as RLink } from 'react-router-dom';
import { GlobalStore } from '../../../App';
import { CardEmpty, DASH, DashCard, PageHeader } from '../../../components/dashboard/ui';
import { ErrorState } from '../../../components/states';
import { useApiQuery } from '../../../hooks/useApi';

function ShopRow({ shop, action }) {
  return (
    <Flex py={3} align="center" gap={3}>
      <Avatar size="sm" name={shop.name} src={shop.logo || undefined} />
      <Box flex={1} minW={0}>
        <HStack spacing={1}><Text fontWeight={600} noOfLines={1}>{shop.name}</Text>{shop.verified && <BadgeCheck size={14} color={DASH.blue} aria-label="Verified" />}</HStack>
        <HStack spacing={1} fontSize="xs" color={DASH.muted}><MapPin size={12} /><Text>{[shop.city, shop.state].filter(Boolean).join(', ') || 'Nigeria'}</Text>
          {shop.since && <Text>· authorised {new Date(shop.since).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}</Text>}</HStack>
      </Box>
      {action}
    </Flex>
  );
}

export default function AuthorisedSellers() {
  const { api, notify } = useContext(GlobalStore);
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [busy, setBusy] = useState(null);
  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 300); return () => clearTimeout(t); }, [q]);
  const query = useApiQuery((client, signal) => client.get('/parts/seller/manufacturer/sellers/', { signal, params: { q: debounced } }), [debounced],
    { select: (b) => b?.data });
  const data = query.data;

  async function run(fn, id) {
    setBusy(id);
    try {
      const res = await fn();
      if (res?.data) query.setData(res.data); else query.reload();
      if (res?.message) notify({ title: 'Done', body: res.message });
    } catch (err) {
      notify({ title: 'That didn’t work', body: err?.message || 'Please try again.', color: 'red' });
    } finally {
      setBusy(null);
    }
  }

  if (query.error && !data) return <ErrorState error={query.error} onRetry={query.reload} minH="50vh" />;
  const authorised = data?.authorised || [];

  return (
    <Box>
      <PageHeader title="Authorised sellers" subtitle="Shops on Motaa you approve to resell your brand. Customers see an “Authorised seller” badge on them." />
      <Grid templateColumns={{ base: '1fr', xl: '1fr 1fr' }} gap={4} alignItems="start">
        <DashCard title="Add a shop" subtitle="Search verified parts shops by name or email">
          <InputGroup mb={2}>
            <InputLeftElement pointerEvents="none" color={DASH.muted}><Search size={16} /></InputLeftElement>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. Ladipo Spares" borderRadius="full" bg={DASH.page} border="none" autoFocus />
          </InputGroup>
          {!debounced ? (
            <Text fontSize="sm" color={DASH.muted} py={6} textAlign="center">Start typing to find a shop.</Text>
          ) : query.loading ? <Skeleton h="120px" borderRadius="12px" /> : data?.results?.length ? (
            <Stack spacing={0} divider={<Box borderBottomWidth="1px" borderColor={DASH.line} />}>
              {data.results.map((shop) => (
                <ShopRow key={shop.uuid} shop={shop} action={(
                  <Button size="sm" borderRadius="full" bg={DASH.blue} color="white" _hover={{ bg: '#00539A' }} leftIcon={<UserPlus size={14} />}
                    isLoading={busy === shop.uuid} onClick={() => run(() => api.post('/parts/seller/manufacturer/sellers/', { store: shop.uuid }), shop.uuid)}>Authorise</Button>
                )} />
              ))}
            </Stack>
          ) : <Text fontSize="sm" color={DASH.muted} py={6} textAlign="center">No verified shops match “{debounced}”.</Text>}
        </DashCard>

        <DashCard title={`Your authorised sellers (${authorised.length})`} subtitle="They show on your brand page too">
          {query.loading && !data ? <Skeleton h="160px" borderRadius="12px" /> : authorised.length ? (
            <Stack spacing={0} divider={<Box borderBottomWidth="1px" borderColor={DASH.line} />}>
              {authorised.map((shop) => (
                <ShopRow key={shop.uuid} shop={shop} action={(
                  <HStack spacing={1}>
                    <Button as={RLink} to={`/parts/stores/${shop.uuid}`} size="sm" variant="ghost" borderRadius="full">View</Button>
                    <Button size="sm" variant="ghost" colorScheme="red" borderRadius="full" leftIcon={<Trash2 size={14} />} isLoading={busy === shop.uuid}
                      onClick={() => { if (window.confirm(`Remove ${shop.name} as an authorised seller?`)) run(() => api.delete(`/parts/seller/manufacturer/sellers/${shop.uuid}/`), shop.uuid); }}>Remove</Button>
                  </HStack>
                )} />
              ))}
            </Stack>
          ) : <CardEmpty icon={ShieldCheck} title="No authorised sellers yet" body="Authorise shops that sell your genuine parts so customers can buy with confidence." />}
        </DashCard>
      </Grid>
    </Box>
  );
}
