// A customer's car request: the dealers' offers (car, price, message, chat), accepting one and settling the deal
// either through Motaa (we hold the money until you have the car) or directly with the dealer.
import {
  Alert, AlertDescription, AlertIcon, Avatar, Box, Button, Container, Flex, Heading, HStack, Icon, Image, Modal, ModalBody,
  ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay, Radio, RadioGroup, Skeleton, Stack, Text, Textarea,
  useDisclosure,
} from '@chakra-ui/react';
import { BadgeCheck, CarFront, Handshake, MessageCircle, ShieldCheck, Wallet } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { Link as RLink, useParams } from 'react-router-dom';
import { GlobalStore } from '../../App';
import { BackButton } from '../../components/nav';
import { EmptyState, ErrorState } from '../../components/states';
import { PaymentRecoveryNotice, newReference, usePaystack } from '../../components/wallet';
import { isPinCancelled, useWalletPin } from '../../components/walletPin';
import { useApiQuery } from '../../hooks/useApi';
import { DealBadge, RequestBadge, ago, naira, wantedText } from './shared';

function OfferCard({ offer, canAccept, onAccept, onDecline, busy }) {
  const d = offer.dealer || {};
  return (
    <Box bg="white" borderWidth="1px" borderColor={offer.status === 'accepted' ? 'green.300' : 'gray.100'} borderRadius="xl" p={{ base: 4, md: 5 }}>
      <Flex gap={3} align="center">
        <Avatar size="sm" name={d.name} src={d.logo || undefined} />
        <Box flex={1} minW={0}>
          <HStack spacing={1}>
            <Text fontWeight="600" noOfLines={1}>{d.name}</Text>
            {d.verified && <Icon as={BadgeCheck} color="primary" boxSize={4} aria-label="Verified dealer" />}
          </HStack>
          <Text fontSize="xs" color="gray.500">{ago(offer.date_created)}</Text>
        </Box>
        <Box textAlign="right">
          <Text fontSize="xs" color="gray.500">Offer</Text>
          <Text fontWeight="700" fontSize="lg">{naira(offer.price)}</Text>
        </Box>
      </Flex>
      {offer.listing && (
        <Flex as={RLink} to={`/buy/${offer.listing.id}`} mt={4} gap={3} p={2} borderRadius="lg" bg="gray.50" align="center" _hover={{ bg: 'gray.100' }}>
          {offer.listing.image
            ? <Image src={offer.listing.image} alt="" w="84px" h="60px" objectFit="cover" borderRadius="md" />
            : <Flex w="84px" h="60px" bg="gray.200" borderRadius="md" align="center" justify="center"><Icon as={CarFront} color="gray.500" /></Flex>}
          <Box minW={0}>
            <Text fontWeight="600" fontSize="sm" noOfLines={1}>{offer.listing.title}</Text>
            <Text fontSize="xs" color="gray.500">{offer.listing.condition} · View the car</Text>
          </Box>
        </Flex>
      )}
      {offer.message && <Text mt={3} fontSize="sm" color="gray.700" whiteSpace="pre-wrap">{offer.message}</Text>}
      <Flex mt={4} gap={2} wrap="wrap">
        {offer.room && <Button as={RLink} to={`/chat/${offer.room}`} size="sm" variant="outline" leftIcon={<MessageCircle size={16} />}>Chat</Button>}
        {canAccept && offer.status === 'pending' && (
          <>
            <Button size="sm" colorScheme="blue" bg="primary" leftIcon={<Handshake size={16} />} onClick={() => onAccept(offer)} isDisabled={busy}>Accept offer</Button>
            <Button size="sm" variant="ghost" onClick={() => onDecline(offer)} isDisabled={busy}>Not interested</Button>
          </>
        )}
        {offer.status !== 'pending' && <Text fontSize="sm" color="gray.500" alignSelf="center">{offer.status_display}</Text>}
      </Flex>
    </Box>
  );
}

function AcceptModal({ offer, feePercent, isOpen, onClose, onConfirm, busy }) {
  const [settlement, setSettlement] = useState('motaa');
  if (!offer) return null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size={{ base: 'full', sm: 'md' }}>
      <ModalOverlay />
      <ModalContent borderRadius={{ base: 0, sm: 'lg' }}>
        <ModalHeader pr={12}>Accept {offer.dealer?.name}’s offer?</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Text mb={4}>You’re agreeing to buy for <b>{naira(offer.price)}</b>. How will you pay?</Text>
          <RadioGroup value={settlement} onChange={setSettlement}>
            <Stack spacing={3}>
              <Box as="label" borderWidth="1px" borderColor={settlement === 'motaa' ? 'primary' : 'gray.200'} borderRadius="md" p={3} cursor="pointer">
                <Radio value="motaa"><Text fontWeight="600">Pay through Motaa (safest)</Text></Radio>
                <Text fontSize="sm" color="gray.600" pl={6}>Pay in the app. Motaa holds your money and only pays the dealer when you confirm you have the car.</Text>
              </Box>
              <Box as="label" borderWidth="1px" borderColor={settlement === 'direct' ? 'primary' : 'gray.200'} borderRadius="md" p={3} cursor="pointer">
                <Radio value="direct"><Text fontWeight="600">Settle directly with the dealer</Text></Radio>
                <Text fontSize="sm" color="gray.600" pl={6}>You pay the dealer yourself. Motaa can’t protect or refund a payment made outside the app.</Text>
              </Box>
            </Stack>
          </RadioGroup>
          <Text fontSize="xs" color="gray.500" mt={4}>
            No extra fees for you. The dealer pays Motaa a {feePercent}% fee when the car is sold.
          </Text>
        </ModalBody>
        <ModalFooter gap={2}>
          <Button variant="ghost" onClick={onClose}>Back</Button>
          <Button colorScheme="blue" bg="primary" isLoading={busy} onClick={() => onConfirm(settlement)}>Accept offer</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

function DealPanel({ data, act, busy }) {
  const deal = data.deal;
  const { notify } = useContext(GlobalStore);
  const pay = usePaystack();
  const { withPin } = useWalletPin();
  const report = useDisclosure();
  const [details, setDetails] = useState('');
  const [pending, setPending] = useState(null);
  const balance = Number(data.wallet_balance || 0);

  async function payWith(method) {
    if (method === 'wallet') {
      try {
        await withPin((pin) => act({ action: 'pay', payment_option: 'wallet', pin }, true), {
          title: 'Pay from your wallet', amount: deal.price, balance, submitLabel: `Pay ${naira(deal.price)}`,
        });
      } catch (err) {
        if (!isPinCancelled(err)) notify({ title: 'Payment didn’t go through', body: err?.message || 'Please try again.', color: 'red' });
      }
      return;
    }
    const reference = newReference('mtcr');
    const response = await pay({ amount: deal.price, reference, metadata: { purpose: 'car_request', deal: deal.id } });
    if (!response) return;
    const ref = response.reference || reference;
    const ok = await act({ action: 'pay', payment_option: 'card', reference: ref });
    if (!ok) setPending({ reference: ref, message: 'We couldn’t record your payment yet.' });
  }

  return (
    <Box bg="white" borderWidth="2px" borderColor="blue.100" borderRadius="xl" p={{ base: 4, md: 6 }} mb={6}>
      <Flex justify="space-between" align="flex-start" gap={3} wrap="wrap">
        <Box>
          <Text fontSize="sm" color="gray.500">Your deal with {deal.dealer_name}</Text>
          <Text fontSize="2xl" fontWeight="700">{naira(deal.price)}</Text>
          <Text fontSize="sm" color="gray.600">{deal.settlement_display}</Text>
        </Box>
        <DealBadge deal={deal} />
      </Flex>

      {pending && <Box mt={4}><PaymentRecoveryNotice reference={pending.reference} message={pending.message} retrying={busy}
        onRetry={async () => { if (await act({ action: 'pay', payment_option: 'card', reference: pending.reference })) setPending(null); }} /></Box>}

      {deal.status === 'awaiting_payment' && (
        <Box mt={5}>
          <Alert status="info" borderRadius="md" fontSize="sm" mb={4}><AlertIcon /><AlertDescription>
            Motaa holds your payment and only pays the dealer after you confirm you have the car. If something goes wrong, report it and we’ll step in.
          </AlertDescription></Alert>
          <Flex gap={3} direction={{ base: 'column', sm: 'row' }}>
            <Button colorScheme="blue" bg="primary" leftIcon={<ShieldCheck size={18} />} onClick={() => payWith('card')} isLoading={busy}>Pay {naira(deal.price)} by card / transfer</Button>
            <Button variant="outline" leftIcon={<Wallet size={18} />} onClick={() => payWith('wallet')} isDisabled={busy || balance < Number(deal.price)}>
              Pay from wallet ({naira(balance)})
            </Button>
          </Flex>
          {balance < Number(deal.price) && <Text fontSize="xs" color="gray.500" mt={2}>Your wallet balance is too low to pay from it. <Text as={RLink} to="/wallet/deposit" color="primary">Top up</Text></Text>}
        </Box>
      )}
      {deal.status === 'paid' && (
        <Box mt={5}>
          <Text mb={4} color="gray.700">Motaa is holding your {naira(deal.price)}. When you have the car and everything is right, confirm below and we’ll pay the dealer.</Text>
          <Flex gap={3} direction={{ base: 'column', sm: 'row' }}>
            <Button colorScheme="green" onClick={() => act({ action: 'confirm' })} isLoading={busy}>I have the car. Pay the dealer</Button>
            <Button variant="ghost" colorScheme="red" onClick={report.onOpen}>Report a problem</Button>
          </Flex>
        </Box>
      )}
      {deal.status === 'awaiting_sale' && (
        <Text mt={4} color="gray.700">Pay the dealer as you agreed. Once the car is yours, the dealer marks the deal sold. Motaa can’t refund payments made outside the app.</Text>
      )}
      {deal.status === 'disputed' && <Alert status="warning" mt={4} borderRadius="md"><AlertIcon /><AlertDescription>You reported a problem. Your payment stays held while Motaa looks into it.</AlertDescription></Alert>}
      {deal.status === 'completed' && <Alert status="success" mt={4} borderRadius="md"><AlertIcon /><AlertDescription>Deal complete. Enjoy your car!</AlertDescription></Alert>}

      <Flex mt={4} gap={2} wrap="wrap">
        {deal.room && <Button as={RLink} to={`/chat/${deal.room}`} size="sm" variant="outline" leftIcon={<MessageCircle size={16} />}>Chat with the dealer</Button>}
        {['awaiting_payment', 'awaiting_sale'].includes(deal.status) && (
          <Button size="sm" variant="ghost" onClick={() => { if (window.confirm('Cancel this deal? Your request opens again for other dealers.')) act({ action: 'cancel_deal' }); }}>Cancel deal</Button>
        )}
      </Flex>

      <Modal isOpen={report.isOpen} onClose={report.onClose} isCentered>
        <ModalOverlay />
        <ModalContent mx={4}>
          <ModalHeader>Report a problem</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text fontSize="sm" color="gray.600" mb={3}>Your payment stays held while Motaa looks into it.</Text>
            <Textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={4} placeholder="What went wrong?" />
          </ModalBody>
          <ModalFooter gap={2}>
            <Button variant="ghost" onClick={report.onClose}>Back</Button>
            <Button colorScheme="red" isLoading={busy} isDisabled={details.trim().length < 10}
              onClick={async () => { if (await act({ action: 'report', details })) report.onClose(); }}>Send report</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}

export default function RequestDetail() {
  const { requestId } = useParams();
  const { api, notify } = useContext(GlobalStore);
  const [busy, setBusy] = useState(false);
  const [accepting, setAccepting] = useState(null);
  const query = useApiQuery((client, signal) => client.get(`/car-requests/${encodeURIComponent(requestId)}/`, { signal }), [requestId],
    { select: (body) => body?.data });
  const data = query.data;
  useEffect(() => { if (data?.title) document.title = `${data.title} | Car request | Motaa`; }, [data?.title]);

  // returns true when it worked; `rethrow` lets the PIN prompt show its own errors
  async function act(body, rethrow = false) {
    setBusy(true);
    try {
      const res = await api.post(`/car-requests/${encodeURIComponent(requestId)}/`, body);
      query.setData(res?.data);
      if (res?.message) notify({ title: 'Done', body: res.message });
      return true;
    } catch (err) {
      if (rethrow) throw err;
      notify({ title: 'That didn’t work', body: err?.message || 'Please try again.', color: 'red' });
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (query.loading && !data) return <Container maxW="container.md" py={10}><Stack spacing={4}><Skeleton h="120px" /><Skeleton h="200px" /></Stack></Container>;
  if (query.error && !data) return <Container maxW="container.md" py={10}><ErrorState error={query.error} onRetry={query.reload} /></Container>;

  const offers = data.offers_list || [];
  const wanted = wantedText(data);
  return (
    <Box bg="gray.50" py={{ base: 6, md: 10 }} minH="70vh">
      <Container maxW="container.md">
        <BackButton to="/car-requests" mb={4} />
        <Box bg="white" borderRadius="xl" borderWidth="1px" borderColor="gray.100" p={{ base: 4, md: 6 }} mb={6}>
          <Flex justify="space-between" gap={3} align="flex-start" wrap="wrap">
            <Box>
              <Heading as="h1" fontSize={{ base: 'xl', md: '2xl' }}>{data.title}</Heading>
              <Text color="gray.600" mt={1}>{data.budget_text} · {data.city ? `${data.city}, ` : ''}{data.state}</Text>
              {wanted && <Text color="gray.500" fontSize="sm" mt={1}>{wanted}</Text>}
            </Box>
            <RequestBadge status={data.status} />
          </Flex>
          {data.notes && <Text mt={3} fontSize="sm" color="gray.700" whiteSpace="pre-wrap">{data.notes}</Text>}
          <Flex mt={4} justify="space-between" align="center" wrap="wrap" gap={2}>
            <Text fontSize="sm" color="gray.500">Posted {ago(data.date_created)}{data.status === 'open' && data.expires_at ? ` · open until ${new Date(data.expires_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}` : ''}</Text>
            {['open'].includes(data.status) && (
              <Button size="sm" variant="ghost" isDisabled={busy}
                onClick={() => { if (window.confirm('Close this request? Dealers will no longer see it.')) act({ action: 'close' }); }}>Close request</Button>
            )}
          </Flex>
        </Box>

        {data.deal && <DealPanel data={data} act={act} busy={busy} />}

        <Heading as="h2" size="md" mb={4}>{offers.length ? `Dealer offers (${offers.length})` : 'Dealer offers'}</Heading>
        {offers.length ? (
          <Stack spacing={4}>
            {offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} busy={busy} canAccept={data.status === 'open'}
                onAccept={setAccepting} onDecline={(o) => act({ action: 'decline', offer: o.id })} />
            ))}
          </Stack>
        ) : (
          <EmptyState icon={CarFront} title="No offers yet" minH="180px"
            description="We’ve told the dealers. You’ll get a notification and an email as soon as one sends an offer." />
        )}
      </Container>
      <AcceptModal offer={accepting} feePercent={data.fee_percent} isOpen={!!accepting} onClose={() => setAccepting(null)} busy={busy}
        onConfirm={async (settlement) => { if (await act({ action: 'accept', offer: accepting.id, settlement })) setAccepting(null); }} />
    </Box>
  );
}
