// Dealers: the car request board. Free dealers can open the newest few requests; the rest are locked until they
// subscribe to Dealer Pro (paid from the wallet each month). Make an offer, follow your offers and close your deals.
import {
  Alert, AlertDescription, AlertIcon, Badge, Box, Button, Flex, FormControl, FormHelperText, FormLabel, Heading, HStack, Icon,
  Input, InputGroup, InputLeftAddon, Modal, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay,
  Select, SimpleGrid, Skeleton, Stack, Switch, Tab, TabList, TabPanel, TabPanels, Tabs, Text, Textarea,
} from '@chakra-ui/react';
import { CarFront, Crown, Lock, MessageCircle, Search, Send, Sparkles } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { Link as RLink, useSearchParams } from 'react-router-dom';
import { GlobalStore } from '../../App';
import { EmptyState, ErrorState } from '../../components/states';
import { isPinCancelled, useWalletPin } from '../../components/walletPin';
import { useApiQuery } from '../../hooks/useApi';
import { asList } from '../../utils';
import { DealBadge, STATES, ago, naira, wantedText } from './shared';

function useAct() {
  const { api, notify } = useContext(GlobalStore);
  const { withPin } = useWalletPin();
  const [busy, setBusy] = useState(false);
  async function run(fn, { pin, pinOptions } = {}) {
    setBusy(true);
    try {
      const res = pin ? await withPin((p) => fn(api, p), pinOptions) : await fn(api);
      if (res?.message) notify({ title: 'Done', body: res.message });
      return res || true;
    } catch (err) {
      if (!isPinCancelled(err)) notify({ title: 'That didn’t work', body: err?.message || 'Please try again.', color: 'red' });
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy };
}

function ProCard({ pro, onChanged }) {
  const { run, busy } = useAct();
  if (!pro) return null;
  const subscribe = () => run((api, pin) => api.post('/car-requests/dealer/pro/', { action: 'subscribe', pin }), {
    pin: true, pinOptions: { title: 'Subscribe to Dealer Pro', amount: pro.price, balance: pro.wallet_balance, submitLabel: `Pay ${naira(pro.price)}` },
  }).then((res) => res && onChanged());
  const enough = Number(pro.wallet_balance) >= Number(pro.price);
  if (pro.active) {
    return (
      <Flex bg="linear-gradient(120deg,#0b3d91,#0065B5)" color="white" borderRadius="xl" p={{ base: 4, md: 5 }} gap={4} align="center" wrap="wrap">
        <Icon as={Crown} boxSize={7} color="yellow.300" aria-hidden="true" />
        <Box flex={1} minW="220px">
          <Text fontWeight="700">Dealer Pro is on</Text>
          <Text fontSize="sm" opacity={0.9}>Every request is open to you. {pro.auto_renew ? 'Renews' : 'Ends'} on {new Date(pro.current_period_end).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}{pro.auto_renew ? ` for ${naira(pro.price)} from your wallet` : ''}.</Text>
        </Box>
        <HStack as="label" spacing={2} fontSize="sm">
          <Text>Auto-renew</Text>
          <Switch isChecked={pro.auto_renew} isDisabled={busy} colorScheme="yellow"
            onChange={(e) => run((api) => api.post('/car-requests/dealer/pro/', { action: 'auto_renew', on: e.target.checked })).then((r) => r && onChanged())} />
        </HStack>
      </Flex>
    );
  }
  return (
    <Flex bg="white" borderWidth="2px" borderColor="yellow.300" borderRadius="xl" p={{ base: 4, md: 5 }} gap={4} align={{ md: 'center' }} direction={{ base: 'column', md: 'row' }}>
      <Flex w={12} h={12} borderRadius="full" bg="yellow.100" align="center" justify="center" flexShrink={0}><Icon as={Crown} color="yellow.600" boxSize={6} /></Flex>
      <Box flex={1}>
        <Text fontWeight="700">Unlock every car request with Dealer Pro</Text>
        <Text fontSize="sm" color="gray.600">You can open the {pro.free_visible} newest requests for free. Dealer Pro opens them all for {naira(pro.price)} every {pro.days} days, paid from your wallet. Cancel any time.</Text>
        {pro.last_error && <Text fontSize="sm" color="red.600" mt={1}>Your last renewal failed: {pro.last_error}</Text>}
      </Box>
      <Stack spacing={1} align={{ base: 'stretch', md: 'flex-end' }}>
        <Button colorScheme="yellow" bg="tertiary" color="secondary" leftIcon={<Sparkles size={16} />} onClick={subscribe} isLoading={busy} isDisabled={!enough}>
          Subscribe for {naira(pro.price)}
        </Button>
        <Text fontSize="xs" color="gray.500">Wallet: {naira(pro.wallet_balance)}{!enough && <> · <Text as={RLink} to="/wallet/deposit" color="primary">Top up</Text></>}</Text>
      </Stack>
    </Flex>
  );
}

function RequestCard({ item, onOpen }) {
  if (item.locked) {
    return (
      <Box position="relative" bg="white" borderWidth="1px" borderColor="gray.100" borderRadius="xl" p={4} overflow="hidden">
        <Box filter="blur(5px)" aria-hidden="true" userSelect="none">
          <Text fontWeight="600">{item.make} ••••• (20••–20••)</Text>
          <Text fontSize="sm" color="gray.500">Budget ₦••,•••,••• · {item.state}</Text>
          <Text fontSize="sm" mt={2}>•••••••••••••••••••••••••••••</Text>
        </Box>
        <Flex position="absolute" inset={0} bg="whiteAlpha.700" align="center" justify="center" direction="column" gap={1}>
          <HStack><Icon as={Lock} boxSize={4} /><Text fontWeight="600">{item.make} · {item.state}</Text></HStack>
          <Text fontSize="xs" color="gray.600">{ago(item.date_created)} · Dealer Pro to open</Text>
        </Flex>
      </Box>
    );
  }
  const wanted = wantedText(item);
  return (
    <Box as="button" type="button" onClick={() => onOpen(item)} textAlign="left" bg="white" borderWidth="1px" borderColor={item.my_offer ? 'green.200' : 'gray.100'}
      borderRadius="xl" p={4} _hover={{ borderColor: 'blue.200', boxShadow: 'sm' }} transition="all .15s">
      <Flex justify="space-between" gap={2} align="flex-start">
        <Text fontWeight="600" noOfLines={1}>{item.title}</Text>
        {item.my_offer ? <Badge colorScheme="green" borderRadius="full" textTransform="none">Offer sent</Badge> : <Text fontSize="xs" color="gray.500" flexShrink={0}>{ago(item.date_created)}</Text>}
      </Flex>
      <Text fontSize="sm" color="gray.600" mt={1}>{item.budget_text} · {item.city ? `${item.city}, ` : ''}{item.state}</Text>
      {wanted && <Text fontSize="sm" color="gray.500">{wanted}</Text>}
      {item.notes && <Text fontSize="sm" color="gray.700" mt={2} noOfLines={2}>{item.notes}</Text>}
      <Text fontSize="xs" color="gray.500" mt={3}>{item.offers ? `${item.offers} dealer offer${item.offers === 1 ? '' : 's'} so far` : 'No offers yet. Be the first'}</Text>
    </Box>
  );
}

function OfferModal({ item, onClose, onSent }) {
  const { run, busy } = useAct();
  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [listing, setListing] = useState('');
  const detail = useApiQuery((api, signal) => api.get(`/car-requests/dealer/board/${item?.id}/`, { signal }), [item?.id],
    { enabled: !!item, select: (body) => body?.data });
  useEffect(() => { setPrice(''); setMessage(''); setListing(''); }, [item?.id]);
  const d = detail.data;
  const r = d?.request || item;
  const fee = d ? Math.round(Number(price || 0) * Number(d.fee_percent) / 100) : 0;

  async function send() {
    const res = await run((api) => api.post(`/car-requests/dealer/board/${item.id}/interest/`, { price, message, listing }));
    if (res) { onSent(); onClose(); }
  }

  if (!item) return null;

  return (
    <Modal isOpen={!!item} onClose={onClose} size={{ base: 'full', md: 'lg' }} scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent borderRadius={{ base: 0, md: 'lg' }}>
        <ModalHeader pr={12}>{r?.title}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {detail.loading && !d ? <Stack><Skeleton h="80px" /><Skeleton h="120px" /></Stack>
            : detail.error && !d ? <ErrorState error={detail.error} onRetry={detail.reload} minH="140px" /> : !d ? null : (
              <Stack spacing={4}>
                <Box bg="gray.50" borderRadius="lg" p={4}>
                  <Text fontSize="sm"><b>Budget:</b> {r.budget_text}</Text>
                  <Text fontSize="sm"><b>Where:</b> {r.city ? `${r.city}, ` : ''}{r.state}</Text>
                  {wantedText(r) && <Text fontSize="sm"><b>Wants:</b> {wantedText(r)}</Text>}
                  {r.notes && <Text fontSize="sm" mt={2} whiteSpace="pre-wrap">{r.notes}</Text>}
                  <Text fontSize="xs" color="gray.500" mt={2}>Posted by {r.customer_first_name} {ago(r.date_created)}</Text>
                </Box>
                {d.my_offer ? (
                  <Alert status="success" borderRadius="md"><AlertIcon /><AlertDescription>
                    You offered {naira(d.my_offer.price)} ({d.my_offer.status_display}).{' '}
                    {d.my_offer.room && <Text as={RLink} to={`/chat/${d.my_offer.room}`} color="primary" fontWeight="600">Open the chat</Text>}
                  </AlertDescription></Alert>
                ) : !d.verified ? (
                  <Alert status="warning" borderRadius="md"><AlertIcon /><AlertDescription>Complete your business verification to make offers. <Text as={RLink} to="/settings" color="primary">Verify now</Text></AlertDescription></Alert>
                ) : Number(d.fees_owed) > 0 ? (
                  <Alert status="warning" borderRadius="md"><AlertIcon /><AlertDescription>You owe Motaa {naira(d.fees_owed)} in request fees. Pay it in the Deals tab to make new offers.</AlertDescription></Alert>
                ) : (
                  <>
                    <FormControl>
                      <FormLabel>Offer one of your cars (optional)</FormLabel>
                      <Select value={listing} onChange={(e) => {
                        setListing(e.target.value);
                        const car = d.my_cars.find((c) => c.id === e.target.value);
                        if (car?.price && !price) setPrice(String(Math.round(Number(car.price))));
                      }} placeholder={d.my_cars.length ? 'Choose a listed car' : 'You have no live listings'}>
                        {d.my_cars.map((c) => <option key={c.id} value={c.id}>{c.title}{c.price ? ` · ${naira(c.price)}` : ''}</option>)}
                      </Select>
                    </FormControl>
                    <FormControl isRequired>
                      <FormLabel>Your price</FormLabel>
                      <InputGroup><InputLeftAddon>₦</InputLeftAddon>
                        <Input inputMode="numeric" value={price ? Number(price).toLocaleString('en-NG') : ''} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ''))} placeholder="e.g. 17,500,000" />
                      </InputGroup>
                      {price && <FormHelperText>If the customer buys, Motaa’s {d.fee_percent}% fee is {naira(fee)}. You receive {naira(Number(price) - fee)}.</FormHelperText>}
                    </FormControl>
                    <FormControl>
                      <FormLabel>Message to the customer</FormLabel>
                      <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000}
                        placeholder="e.g. 2019 Camry XLE, Lagos cleared, 45,000 km, accident-free. Inspection welcome at our showroom." />
                    </FormControl>
                  </>
                )}
              </Stack>
            )}
        </ModalBody>
        {d && !d.my_offer && d.verified && !(Number(d.fees_owed) > 0) && (
          <ModalFooter gap={2}>
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button colorScheme="blue" bg="primary" leftIcon={<Send size={16} />} onClick={send} isLoading={busy} isDisabled={!price}>Send offer</Button>
          </ModalFooter>
        )}
      </ModalContent>
    </Modal>
  );
}

function BoardTab() {
  const [q, setQ] = useState('');
  const [state, setState] = useState('');
  const [open, setOpen] = useState(null);
  const board = useApiQuery((api, signal) => api.get('/car-requests/dealer/board/', { signal, params: { q, state } }), [q, state],
    { select: (body) => body?.data });
  const data = board.data;
  const items = asList(data?.items);

  return (
    <Stack spacing={5}>
      <ProCard pro={data?.pro} onChanged={board.reload} />
      <Flex gap={3} direction={{ base: 'column', sm: 'row' }}>
        <InputGroup maxW={{ sm: '320px' }}>
          <InputLeftAddon bg="white"><Search size={16} /></InputLeftAddon>
          <Input bg="white" placeholder="Search make or model" value={q} onChange={(e) => setQ(e.target.value)} />
        </InputGroup>
        <Select bg="white" maxW={{ sm: '220px' }} value={state} onChange={(e) => setState(e.target.value)} placeholder="All states">
          {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </Flex>
      {board.loading && !data ? (
        <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>{[0, 1, 2].map((i) => <Skeleton key={i} h="140px" borderRadius="xl" />)}</SimpleGrid>
      ) : board.error && !data ? (
        <ErrorState error={board.error} onRetry={board.reload} />
      ) : items.length ? (
        <>
          {data.locked_count > 0 && <Text fontSize="sm" color="gray.600">{data.locked_count} more request{data.locked_count === 1 ? ' is' : 's are'} locked. Dealer Pro opens them all.</Text>}
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={4}>
            {items.map((item) => <RequestCard key={item.id} item={item} onOpen={setOpen} />)}
          </SimpleGrid>
        </>
      ) : (
        <EmptyState icon={CarFront} title="No open requests right now" description="We’ll notify and email you the moment a customer posts one." />
      )}
      <OfferModal item={open} onClose={() => setOpen(null)} onSent={board.reload} />
    </Stack>
  );
}

function OffersTab() {
  const { run, busy } = useAct();
  const offers = useApiQuery((api, signal) => api.get('/car-requests/dealer/offers/', { signal }), [], { select: (b) => asList(b?.data) });
  if (offers.loading && !offers.data) return <Skeleton h="120px" borderRadius="xl" />;
  if (offers.error && !offers.data) return <ErrorState error={offers.error} onRetry={offers.reload} />;
  const items = asList(offers.data);
  if (!items.length) return <EmptyState icon={Send} title="No offers yet" description="Offers you send on car requests show up here." />;
  return (
    <Stack spacing={3}>
      {items.map((o) => (
        <Flex key={o.id} bg="white" borderWidth="1px" borderColor="gray.100" borderRadius="xl" p={4} gap={3} align={{ md: 'center' }} direction={{ base: 'column', md: 'row' }}>
          <Box flex={1} minW={0}>
            <Text fontWeight="600" noOfLines={1}>{o.request.title || o.request.make}</Text>
            <Text fontSize="sm" color="gray.600">You offered {naira(o.price)} · {ago(o.date_created)}</Text>
          </Box>
          <Badge alignSelf={{ base: 'flex-start', md: 'center' }} colorScheme={{ pending: 'blue', accepted: 'green', declined: 'gray', withdrawn: 'gray' }[o.status]} borderRadius="full" textTransform="none">{o.status_display}</Badge>
          <HStack>
            {o.room && <Button as={RLink} to={`/chat/${o.room}`} size="sm" variant="outline" leftIcon={<MessageCircle size={14} />}>Chat</Button>}
            {o.status === 'pending' && <Button size="sm" variant="ghost" isDisabled={busy}
              onClick={() => run((api) => api.post(`/car-requests/dealer/offers/${o.id}/withdraw/`, {})).then((r) => r && offers.reload())}>Withdraw</Button>}
          </HStack>
        </Flex>
      ))}
    </Stack>
  );
}

function DealsTab() {
  const { run, busy } = useAct();
  const [selling, setSelling] = useState(null);
  const [finalPrice, setFinalPrice] = useState('');
  const deals = useApiQuery((api, signal) => api.get('/car-requests/dealer/deals/', { signal }), [], { select: (b) => b?.data });
  const data = deals.data;
  if (deals.loading && !data) return <Skeleton h="120px" borderRadius="xl" />;
  if (deals.error && !data) return <ErrorState error={deals.error} onRetry={deals.reload} />;
  const items = asList(data?.items);
  const owed = Number(data?.fees_owed || 0);

  const markSold = () => run((api, pin) => api.post(`/car-requests/dealer/deals/${selling.id}/`, { action: 'sold', final_price: finalPrice || selling.price, pin }), {
    pin: true, pinOptions: { title: 'Mark as sold', submitLabel: 'Confirm sale',
      rows: [{ label: 'Sale price', value: naira(finalPrice || selling.price) }, { label: `Motaa fee (${selling.fee_percent}%)`, value: naira(Number(finalPrice || selling.price) * Number(selling.fee_percent) / 100) }] },
  }).then((r) => { if (r) { setSelling(null); deals.reload(); } });

  return (
    <Stack spacing={4}>
      {owed > 0 && (
        <Alert status="warning" borderRadius="lg" alignItems={{ base: 'flex-start', md: 'center' }} flexDirection={{ base: 'column', md: 'row' }} gap={3}>
          <Flex gap={2}><AlertIcon /><AlertDescription>You owe Motaa {naira(owed)} in request fees. You can’t send new offers until it’s paid.</AlertDescription></Flex>
          <Button size="sm" ml={{ md: 'auto' }} colorScheme="orange" isLoading={busy}
            onClick={() => run((api, pin) => api.post('/car-requests/dealer/deals/pay-fees/', { pin }), { pin: true, pinOptions: { title: 'Pay request fees', amount: owed, submitLabel: `Pay ${naira(owed)}` } }).then((r) => r && deals.reload())}>
            Pay {naira(owed)} from wallet
          </Button>
        </Alert>
      )}
      {!items.length ? <EmptyState icon={CarFront} title="No deals yet" description="When a customer accepts your offer, the deal shows up here." /> : items.map((deal) => (
        <Box key={deal.id} bg="white" borderWidth="1px" borderColor="gray.100" borderRadius="xl" p={4}>
          <Flex justify="space-between" gap={3} wrap="wrap">
            <Box>
              <Text fontWeight="600">{deal.title}</Text>
              <Text fontSize="sm" color="gray.600">{deal.customer_first_name} · {naira(deal.price)} · {deal.settlement_display}</Text>
            </Box>
            <DealBadge deal={deal} />
          </Flex>
          <Text fontSize="sm" color="gray.600" mt={2}>
            {deal.settlement === 'motaa'
              ? `You receive ${naira(deal.dealer_receives)} when the customer confirms they have the car (Motaa’s ${deal.fee_percent}% fee: ${naira(deal.fee_amount)}).`
              : `Motaa’s ${deal.fee_percent}% fee (${naira(deal.fee_amount)}) is taken from your wallet when you mark it sold. Fee: ${deal.fee_status_display}.`}
          </Text>
          <HStack mt={3} spacing={2} flexWrap="wrap">
            {deal.room && <Button as={RLink} to={`/chat/${deal.room}`} size="sm" variant="outline" leftIcon={<MessageCircle size={14} />}>Chat</Button>}
            {deal.status === 'awaiting_sale' && <Button size="sm" colorScheme="green" onClick={() => { setSelling(deal); setFinalPrice(''); }}>Mark as sold</Button>}
            {['awaiting_payment', 'awaiting_sale'].includes(deal.status) && <Button size="sm" variant="ghost" isDisabled={busy}
              onClick={() => { if (window.confirm('Cancel this deal? The customer’s request opens again.')) run((api) => api.post(`/car-requests/dealer/deals/${deal.id}/`, { action: 'cancel' })).then((r) => r && deals.reload()); }}>Cancel deal</Button>}
          </HStack>
        </Box>
      ))}
      <Modal isOpen={!!selling} onClose={() => setSelling(null)} isCentered>
        <ModalOverlay />
        <ModalContent mx={4}>
          <ModalHeader>Mark as sold</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl>
              <FormLabel>Final sale price</FormLabel>
              <InputGroup><InputLeftAddon>₦</InputLeftAddon>
                <Input inputMode="numeric" value={finalPrice ? Number(finalPrice).toLocaleString('en-NG') : ''} placeholder={selling ? Number(selling.price).toLocaleString('en-NG') : ''}
                  onChange={(e) => setFinalPrice(e.target.value.replace(/[^\d]/g, ''))} />
              </InputGroup>
              <FormHelperText>Leave empty if it sold at the agreed price. Motaa’s {selling?.fee_percent}% fee is taken from your wallet (or recorded as owed if your balance is short).</FormHelperText>
            </FormControl>
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="ghost" onClick={() => setSelling(null)}>Back</Button>
            <Button colorScheme="green" onClick={markSold} isLoading={busy}>Continue</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Stack>
  );
}

const TABS = ['board', 'offers', 'deals'];

export default function DealerRequests() {
  const [params, setParams] = useSearchParams();
  const index = Math.max(0, TABS.indexOf(params.get('tab') || 'board'));
  useEffect(() => { document.title = 'Car requests | Motaa'; }, []);
  return (
    <Box>
      <Heading as="h1" size="lg" mb={1}>Car requests</Heading>
      <Text color="gray.600" mb={5}>Customers tell us the car they want. If you have it, make an offer, chat and close the sale.</Text>
      <Tabs index={index} onChange={(i) => setParams(i ? { tab: TABS[i] } : {}, { replace: true })} colorScheme="blue" isLazy>
        <TabList overflowX="auto" overflowY="hidden">
          <Tab>Requests</Tab><Tab>My offers</Tab><Tab>Deals</Tab>
        </TabList>
        <TabPanels>
          <TabPanel px={0}><BoardTab /></TabPanel>
          <TabPanel px={0}><OffersTab /></TabPanel>
          <TabPanel px={0}><DealsTab /></TabPanel>
        </TabPanels>
      </Tabs>
    </Box>
  );
}
