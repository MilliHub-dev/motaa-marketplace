// Customers: "Request a car". A sectioned form (quick make chips, budget presets, tap-to-pick condition and gearbox)
// with a live preview of what dealers will see, and your requests (active / past) with their offers.
import {
  Alert, AlertDescription, AlertIcon, Box, Button, Container, Flex, FormControl, FormErrorMessage, FormLabel, Grid, Heading,
  HStack, Icon, Input, InputGroup, InputLeftElement, Select, SimpleGrid, Skeleton, Stack, Tab, TabList, TabPanel, TabPanels, Tabs,
  Tag, Text, Textarea, Wrap, WrapItem,
} from '@chakra-ui/react';
import { BellRing, CarFront, Check, ChevronRight, Handshake, Lock, MapPin, Megaphone, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link as RLink, useNavigate } from 'react-router-dom';
import { ErrorState } from '../../components/states';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { asList } from '../../utils';
import { CONDITIONS, MAKES, RequestBadge, STATES, TRANSMISSIONS, ago, naira } from './shared';

const NOW = new Date().getFullYear();
const YEARS = Array.from({ length: NOW - 1989 }, (_, i) => NOW + 1 - i);
const POPULAR = ['Toyota', 'Lexus', 'Honda', 'Mercedes-Benz', 'Hyundai', 'Kia', 'Ford', 'Changan'];
const BUDGETS = [
  { label: 'Under ₦5m', min: '', max: '5000000' },
  { label: '₦5m – ₦10m', min: '5000000', max: '10000000' },
  { label: '₦10m – ₦20m', min: '10000000', max: '20000000' },
  { label: '₦20m – ₦40m', min: '20000000', max: '40000000' },
  { label: '₦40m – ₦80m', min: '40000000', max: '80000000' },
];
const EMPTY = { make: '', model: '', year_from: '', year_to: '', budget_min: '', budget_max: '', condition: 'any', transmission: 'any', color: '', state: '', city: '', notes: '' };
const ACTIVE = ['open', 'matched'];

const digits = (value) => String(value || '').replace(/[^\d]/g, '');
const shown = (n) => (n ? Number(n).toLocaleString('en-NG') : '');
const short = (n) => {
  const v = Number(n);
  if (!v) return '';
  return v >= 1e6 ? `₦${(v / 1e6).toLocaleString('en-NG', { maximumFractionDigits: 1 })}m` : naira(v);
};

/** A pill that behaves like a radio button. */
function Chip({ active, children, ...props }) {
  return (
    <Button size="sm" borderRadius="full" fontWeight={600} variant="outline" h="36px" px={4}
      borderColor={active ? 'primary' : 'gray.200'} bg={active ? 'blue.50' : 'white'} color={active ? 'primary' : 'gray.700'}
      _hover={{ borderColor: 'primary' }} leftIcon={active ? <Check size={14} /> : undefined} aria-pressed={active} {...props}>
      {children}
    </Button>
  );
}

function Section({ number, title, hint, children }) {
  return (
    <Box role="group" aria-labelledby={`cr-section-${number}`} pt={6} pb={6} borderTopWidth={number === 1 ? 0 : '1px'} borderColor="gray.100">
      <Flex id={`cr-section-${number}`} align="center" gap={3} mb={4}>
        <Flex w={7} h={7} borderRadius="full" bg="primary" color="white" fontSize="sm" fontWeight={700} align="center" justify="center" flexShrink={0}>{number}</Flex>
        <Box>
          <Text fontWeight={700} fontSize="lg" lineHeight="short">{title}</Text>
          {hint && <Text fontSize="sm" color="gray.500">{hint}</Text>}
        </Box>
      </Flex>
      {children}
    </Box>
  );
}

function Preview({ form }) {
  const name = `${form.make} ${form.model}`.trim();
  const years = form.year_from && form.year_to && form.year_from !== form.year_to ? `${Math.min(form.year_from, form.year_to)}–${Math.max(form.year_from, form.year_to)}`
    : form.year_from || form.year_to || '';
  const budget = form.budget_max ? (form.budget_min ? `${short(form.budget_min)} – ${short(form.budget_max)}` : `Up to ${short(form.budget_max)}`) : '';
  const condition = CONDITIONS.find((c) => c.value === form.condition);
  const gearbox = TRANSMISSIONS.find((c) => c.value === form.transmission);
  const tags = [form.condition !== 'any' && condition?.label, form.transmission !== 'any' && gearbox?.label, form.color].filter(Boolean);
  const where = [form.city, form.state].filter(Boolean).join(', ');
  return (
    <Box bg="white" borderRadius="2xl" borderWidth="1px" borderColor="gray.100" overflow="hidden" boxShadow="0 10px 30px rgba(16,24,40,0.06)">
      <Flex bg="gray.50" px={5} py={3} align="center" gap={2} borderBottomWidth="1px" borderColor="gray.100">
        <Icon as={Sparkles} boxSize={4} color="primary" />
        <Text fontSize="sm" fontWeight={600} color="gray.700">What dealers will see</Text>
      </Flex>
      <Box p={5}>
        <Text fontSize="xl" fontWeight={700} color={name ? 'secondary' : 'gray.300'} noOfLines={2}>
          {name || 'Make and model'}{years && <Text as="span" color="gray.500" fontWeight={500}> ({years})</Text>}
        </Text>
        <HStack mt={2} spacing={4} color="gray.600" fontSize="sm" flexWrap="wrap">
          <HStack spacing={1}><Icon as={Wallet} boxSize={4} /><Text color={budget ? 'gray.700' : 'gray.300'}>{budget || 'Your budget'}</Text></HStack>
          <HStack spacing={1}><Icon as={MapPin} boxSize={4} /><Text color={where ? 'gray.700' : 'gray.300'}>{where || 'Your location'}</Text></HStack>
        </HStack>
        {tags.length > 0 && <Wrap mt={3} spacing={2}>{tags.map((t) => <WrapItem key={t}><Tag size="sm" borderRadius="full" colorScheme="blue" variant="subtle">{t}</Tag></WrapItem>)}</Wrap>}
        {form.notes && <Text mt={3} fontSize="sm" color="gray.700" noOfLines={3}>“{form.notes}”</Text>}
        <Flex mt={4} pt={4} borderTopWidth="1px" borderColor="gray.100" align="center" gap={2} color="gray.500" fontSize="xs">
          <Icon as={Lock} boxSize={3.5} />
          <Text>Your name, phone and email stay private. Dealers reply through Motaa chat.</Text>
        </Flex>
      </Box>
    </Box>
  );
}

function RequestForm({ form, setForm, onPosted }) {
  const [errors, setErrors] = useState({});
  const set = (key, value) => { setForm((f) => ({ ...f, [key]: value })); setErrors((x) => ({ ...x, [key]: undefined })); };
  const post = useApiMutation((api, body) => api.post('/car-requests/', body), {
    errorTitle: "Couldn't post your request",
    onSuccess: (body) => { setForm(EMPTY); onPosted?.(body?.data, body?.message); },
    onError: (error) => setErrors(error.fieldErrors || {}),
  });
  const budgetPreset = BUDGETS.find((b) => b.min === form.budget_min && b.max === form.budget_max);

  function submit(e) {
    e.preventDefault();
    const missing = {};
    if (!form.make.trim()) missing.make = 'Choose the make, e.g. Toyota.';
    if (!form.budget_max) missing.budget_max = 'What’s the most you can pay?';
    if (!form.state) missing.state = 'Choose your state.';
    if (Object.keys(missing).length) {
      setErrors(missing);
      document.getElementById(`cr-${Object.keys(missing)[0]}`)?.focus();
      return;
    }
    post.mutate(form);
  }

  return (
    <Box as="form" onSubmit={submit} noValidate>
      <Section number={1} title="The car" hint="Pick a popular make or type your own.">
        <Wrap spacing={2} mb={4}>
          {POPULAR.map((m) => <WrapItem key={m}><Chip active={form.make === m} onClick={() => set('make', form.make === m ? '' : m)}>{m}</Chip></WrapItem>)}
        </Wrap>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
          <FormControl isRequired isInvalid={!!errors.make}>
            <FormLabel>Make</FormLabel>
            <Input id="cr-make" list="car-request-makes" value={form.make} onChange={(e) => set('make', e.target.value)} placeholder="e.g. Toyota" autoComplete="off" size="lg" />
            <datalist id="car-request-makes">{MAKES.map((m) => <option key={m} value={m} />)}</datalist>
            <FormErrorMessage>{errors.make}</FormErrorMessage>
          </FormControl>
          <FormControl>
            <FormLabel>Model</FormLabel>
            <Input value={form.model} onChange={(e) => set('model', e.target.value)} placeholder="e.g. Camry, Highlander" size="lg" />
          </FormControl>
          <FormControl isInvalid={!!errors.year_from}>
            <FormLabel>Year from</FormLabel>
            <Select size="lg" value={form.year_from} onChange={(e) => set('year_from', e.target.value)} placeholder="Any year">{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</Select>
            <FormErrorMessage>{errors.year_from}</FormErrorMessage>
          </FormControl>
          <FormControl isInvalid={!!errors.year_to}>
            <FormLabel>Year to</FormLabel>
            <Select size="lg" value={form.year_to} onChange={(e) => set('year_to', e.target.value)} placeholder="Any year">{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</Select>
            <FormErrorMessage>{errors.year_to}</FormErrorMessage>
          </FormControl>
        </SimpleGrid>
      </Section>

      <Section number={2} title="Your budget" hint="Choose a range or type exact amounts.">
        <Wrap spacing={2} mb={4}>
          {BUDGETS.map((b) => (
            <WrapItem key={b.label}>
              <Chip active={budgetPreset === b} onClick={() => { set('budget_min', b.min); set('budget_max', b.max); }}>{b.label}</Chip>
            </WrapItem>
          ))}
        </Wrap>
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
          <FormControl isInvalid={!!errors.budget_min}>
            <FormLabel>From</FormLabel>
            <InputGroup size="lg"><InputLeftElement color="gray.500" pointerEvents="none">₦</InputLeftElement>
              <Input inputMode="numeric" value={shown(form.budget_min)} onChange={(e) => set('budget_min', digits(e.target.value))} placeholder="Optional" />
            </InputGroup>
            <FormErrorMessage>{errors.budget_min}</FormErrorMessage>
          </FormControl>
          <FormControl isRequired isInvalid={!!errors.budget_max}>
            <FormLabel>Up to</FormLabel>
            <InputGroup size="lg"><InputLeftElement color="gray.500" pointerEvents="none">₦</InputLeftElement>
              <Input id="cr-budget_max" inputMode="numeric" value={shown(form.budget_max)} onChange={(e) => set('budget_max', digits(e.target.value))} placeholder="18,000,000" />
            </InputGroup>
            <FormErrorMessage>{errors.budget_max}</FormErrorMessage>
          </FormControl>
        </SimpleGrid>
      </Section>

      <Section number={3} title="Preferences" hint="Leave these on “Any” to hear from more dealers.">
        <Text fontWeight={600} fontSize="sm" mb={2}>Condition</Text>
        <Wrap spacing={2} mb={5}>{CONDITIONS.map((c) => <WrapItem key={c.value}><Chip active={form.condition === c.value} onClick={() => set('condition', c.value)}>{c.label}</Chip></WrapItem>)}</Wrap>
        <Text fontWeight={600} fontSize="sm" mb={2}>Gearbox</Text>
        <Wrap spacing={2} mb={5}>{TRANSMISSIONS.map((c) => <WrapItem key={c.value}><Chip active={form.transmission === c.value} onClick={() => set('transmission', c.value)}>{c.label}</Chip></WrapItem>)}</Wrap>
        <FormControl maxW={{ md: '50%' }}>
          <FormLabel>Colour</FormLabel>
          <Input size="lg" value={form.color} onChange={(e) => set('color', e.target.value)} placeholder="Optional, e.g. black or grey" />
        </FormControl>
      </Section>

      <Section number={4} title="Where you are" hint="Dealers near you can arrange an inspection sooner.">
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
          <FormControl isRequired isInvalid={!!errors.state}>
            <FormLabel>State</FormLabel>
            <Select id="cr-state" size="lg" value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="Choose a state">{STATES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
            <FormErrorMessage>{errors.state}</FormErrorMessage>
          </FormControl>
          <FormControl>
            <FormLabel>City or area</FormLabel>
            <Input size="lg" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="e.g. Wuse, Lekki" />
          </FormControl>
        </SimpleGrid>
      </Section>

      <Section number={5} title="Anything else?" hint="Optional. The more detail, the better the offers.">
        <Textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={1000} rows={4}
          placeholder="e.g. low mileage, accident-free, must have a reverse camera, need it before December" />
        <Text fontSize="xs" color="gray.400" textAlign="right" mt={1}>{form.notes.length}/1000</Text>
      </Section>

      <Flex pt={6} borderTopWidth="1px" borderColor="gray.100" align={{ md: 'center' }} gap={4} direction={{ base: 'column', md: 'row' }}>
        <HStack spacing={2} color="gray.600" fontSize="sm" flex={1}>
          <Icon as={BellRing} boxSize={4} color="primary" />
          <Text>Every verified dealer is notified straight away. It’s free.</Text>
        </HStack>
        <Button type="submit" size="lg" px={10} colorScheme="blue" bg="primary" borderRadius="full" isLoading={post.loading} loadingText="Posting"
          rightIcon={<Megaphone size={18} />}>
          Post my request
        </Button>
      </Flex>
    </Box>
  );
}

function RequestRow({ item }) {
  const hasOffers = item.offers > 0;
  return (
    <Flex as={RLink} to={`/car-requests/${item.id}`} p={4} bg="white" borderWidth="1px" borderColor={hasOffers && item.status === 'open' ? 'blue.200' : 'gray.100'}
      borderRadius="xl" gap={3} align="center" _hover={{ borderColor: 'blue.300', transform: 'translateY(-1px)', boxShadow: 'sm' }} transition="all .15s">
      <Box position="relative" flexShrink={0}>
        <Flex w="44px" h="44px" borderRadius="xl" bg={hasOffers ? 'blue.50' : 'gray.50'} color={hasOffers ? 'primary' : 'gray.400'} align="center" justify="center">
          <Icon as={CarFront} boxSize={5} aria-hidden="true" />
        </Flex>
        {hasOffers && item.status === 'open' && (
          <Flex position="absolute" top="-6px" right="-6px" minW="20px" h="20px" px={1} borderRadius="full" bg="primary" color="white" fontSize="11px" fontWeight={700}
            align="center" justify="center" borderWidth="2px" borderColor="white">{item.offers}</Flex>
        )}
      </Box>
      <Box flex={1} minW={0}>
        <Flex gap={2} align="center" justify="space-between">
          <Text fontWeight="700" noOfLines={1}>{item.title}</Text>
          <RequestBadge status={item.status} />
        </Flex>
        <Text fontSize="sm" color="gray.500" noOfLines={1}>{item.budget_text} · {item.state} · {ago(item.date_created)}</Text>
        <Text fontSize="sm" mt={0.5} color={hasOffers || item.deal_status ? 'primary' : 'gray.400'} fontWeight={hasOffers || item.deal_status ? 600 : 400}>
          {item.deal_status_display || (hasOffers ? `${item.offers} dealer offer${item.offers === 1 ? '' : 's'} · compare now` : 'Waiting for dealers')}
        </Text>
      </Box>
      <Icon as={ChevronRight} color="gray.300" aria-hidden="true" />
    </Flex>
  );
}

function YourRequests({ query }) {
  const items = asList(query.data);
  const active = items.filter((i) => ACTIVE.includes(i.status));
  const past = items.filter((i) => !ACTIVE.includes(i.status));
  if (query.loading && query.data === undefined) return <Stack spacing={3}>{[0, 1].map((i) => <Skeleton key={i} h="84px" borderRadius="xl" />)}</Stack>;
  if (query.error && query.data === undefined) return <ErrorState error={query.error} onRetry={query.reload} minH="160px" />;
  if (!items.length) {
    return (
      <Box textAlign="center" py={8} px={4} bg="white" borderRadius="xl" borderWidth="1px" borderStyle="dashed" borderColor="gray.200">
        <Icon as={CarFront} boxSize={8} color="gray.300" />
        <Text fontWeight={600} mt={2}>No requests yet</Text>
        <Text fontSize="sm" color="gray.500">Post one and dealer offers will show up here.</Text>
      </Box>
    );
  }
  const list = (rows, empty) => (rows.length ? <Stack spacing={3}>{rows.map((item) => <RequestRow key={item.id} item={item} />)}</Stack>
    : <Text fontSize="sm" color="gray.500" py={4} textAlign="center">{empty}</Text>);
  return (
    <Tabs variant="soft-rounded" colorScheme="blue" size="sm" isLazy>
      <TabList mb={3} gap={1}>
        <Tab>Active ({active.length})</Tab>
        <Tab>Past ({past.length})</Tab>
      </TabList>
      <TabPanels>
        <TabPanel p={0}>{list(active, 'No active requests.')}</TabPanel>
        <TabPanel p={0}>{list(past, 'Closed, sold and expired requests show here.')}</TabPanel>
      </TabPanels>
    </Tabs>
  );
}

const STEPS = [
  { icon: Megaphone, title: 'Post once', body: 'Tell us the car and your budget. Every verified dealer is notified.' },
  { icon: Handshake, title: 'Compare offers', body: 'See each dealer’s car, price and message, and chat before you decide.' },
  { icon: ShieldCheck, title: 'Pay safely', body: 'Pay through Motaa and we hold the money until you have the car.' },
];

export default function MyRequests() {
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [notice, setNotice] = useState('');
  useEffect(() => { document.title = 'Request a car | Motaa'; }, []);
  const mine = useApiQuery((api, signal) => api.get('/car-requests/', { signal }), [], { select: (body) => asList(body?.data) });
  const offersWaiting = useMemo(() => asList(mine.data).filter((i) => i.status === 'open').reduce((n, i) => n + (i.offers || 0), 0), [mine.data]);

  return (
    <Box bg="gray.50" minH="70vh" pb={{ base: 10, md: 16 }}>
      {/* hero */}
      <Box bg="linear-gradient(135deg, #0B2E6B 0%, #0065B5 60%, #1C8BE0 100%)" color="white" pt={{ base: 8, md: 14 }} pb={{ base: 20, md: 28 }} position="relative" overflow="hidden">
        <Box position="absolute" w="420px" h="420px" borderRadius="full" bg="whiteAlpha.100" top="-160px" right="-120px" pointerEvents="none" />
        <Box position="absolute" w="260px" h="260px" borderRadius="full" bg="whiteAlpha.100" bottom="-140px" left="-80px" pointerEvents="none" />
        <Container maxW="container.xl" position="relative">
          <Grid templateColumns={{ base: '1fr', lg: '1.15fr 1fr' }} gap={{ base: 8, lg: 12 }} alignItems="center">
            <Box>
              <Tag size="lg" borderRadius="full" bg="whiteAlpha.200" color="white" mb={4} fontWeight={600}>
                <Icon as={Sparkles} boxSize={4} mr={2} /> New on Motaa
              </Tag>
              <Heading as="h1" fontSize={{ base: '3xl', md: '5xl' }} lineHeight={1.1} fontWeight={700}>
                Can’t find the car you want?<br />
                <Text as="span" color="tertiary">Let dealers find it for you.</Text>
              </Heading>
              <Text fontSize={{ base: 'md', md: 'lg' }} mt={4} color="whiteAlpha.900" maxW="560px">
                Post what you’re looking for. Dealers who have it send you offers, and you pick the best one. It’s free.
              </Text>
              <HStack mt={6} spacing={3} flexWrap="wrap">
                <Button size="lg" borderRadius="full" bg="tertiary" color="secondary" _hover={{ bg: 'yellow.300' }} rightIcon={<ChevronRight size={18} />}
                  onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  Request a car
                </Button>
                {offersWaiting > 0 && (
                  <Button size="lg" borderRadius="full" variant="outline" color="white" borderColor="whiteAlpha.600" _hover={{ bg: 'whiteAlpha.200' }}
                    onClick={() => document.getElementById('your-requests')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                    {offersWaiting} offer{offersWaiting === 1 ? '' : 's'} waiting
                  </Button>
                )}
              </HStack>
            </Box>
            <Stack spacing={3}>
              {STEPS.map((s, i) => (
                <Flex key={s.title} gap={4} p={4} borderRadius="xl" backdropFilter="blur(6px)" borderWidth="1px" borderColor="whiteAlpha.300"
                  style={{ background: 'rgba(255,255,255,0.10)' }}>
                  <Flex w="44px" h="44px" borderRadius="lg" bg="white" color="primary" align="center" justify="center" flexShrink={0}><Icon as={s.icon} boxSize={5} /></Flex>
                  <Box>
                    <Text fontWeight={700}><Text as="span" color="tertiary" mr={2}>{i + 1}.</Text>{s.title}</Text>
                    <Text fontSize="sm" color="whiteAlpha.900">{s.body}</Text>
                  </Box>
                </Flex>
              ))}
            </Stack>
          </Grid>
        </Container>
      </Box>

      {/* form + side column, overlapping the hero */}
      <Container maxW="container.xl" mt={{ base: -12, md: -16 }} position="relative">
        <Grid templateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(0, 1.6fr) minmax(0, 1fr)' }} gap={{ base: 6, lg: 8 }} alignItems="start">
          <Box ref={formRef} bg="white" borderRadius="2xl" boxShadow="0 20px 50px rgba(16,24,40,0.10)" px={{ base: 5, md: 8 }} pt={{ base: 5, md: 7 }} pb={{ base: 6, md: 8 }}
            style={{ scrollMarginTop: 90 }}>
            <Heading as="h2" fontSize={{ base: 'xl', md: '2xl' }}>Request a car</Heading>
            <Text color="gray.500" mt={1}>Takes about a minute. Only the fields marked * are required.</Text>
            {notice && <Alert status="success" borderRadius="lg" mt={4}><AlertIcon /><AlertDescription>{notice}</AlertDescription></Alert>}
            <RequestForm form={form} setForm={setForm} onPosted={(data, message) => {
              setNotice(message || 'Posted.');
              mine.reload();
              if (data?.id) navigate(`/car-requests/${data.id}`);
            }} />
          </Box>

          <Stack spacing={6} position={{ lg: 'sticky' }} top={{ lg: '90px' }}>
            <Box display={{ base: 'none', lg: 'block' }}><Preview form={form} /></Box>
            <Box id="your-requests" style={{ scrollMarginTop: 90 }}>
              <Heading as="h2" size="md" mb={3}>Your requests</Heading>
              <YourRequests query={mine} />
            </Box>
          </Stack>
        </Grid>
      </Container>
    </Box>
  );
}
