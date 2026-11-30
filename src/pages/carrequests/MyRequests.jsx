// Customers: "Request a car" form and the list of your requests. Dealers who have the car answer with offers.
import {
  Alert, AlertDescription, AlertIcon, Box, Button, Container, Flex, FormControl, FormErrorMessage, FormHelperText, FormLabel,
  Heading, Icon, Input, InputGroup, InputLeftAddon, Select, SimpleGrid, Skeleton, Stack, Text, Textarea,
} from '@chakra-ui/react';
import { CarFront, ChevronRight, Megaphone, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link as RLink, useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState } from '../../components/states';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { asList } from '../../utils';
import { CONDITIONS, MAKES, RequestBadge, STATES, TRANSMISSIONS, ago } from './shared';

const YEARS = Array.from({ length: new Date().getFullYear() - 1989 }, (_, i) => new Date().getFullYear() + 1 - i);
const EMPTY = { make: '', model: '', year_from: '', year_to: '', budget_min: '', budget_max: '', condition: 'any', transmission: 'any', color: '', state: '', city: '', notes: '' };

function digits(value) {
  return String(value || '').replace(/[^\d]/g, '');
}

function RequestForm({ onPosted }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const set = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setErrors((x) => ({ ...x, [key]: undefined })); };
  const money = (key) => (e) => { setForm((f) => ({ ...f, [key]: digits(e.target.value) })); setErrors((x) => ({ ...x, [key]: undefined })); };
  const post = useApiMutation((api, body) => api.post('/car-requests/', body), {
    errorTitle: "Couldn't post your request",
    onSuccess: (body) => { setForm(EMPTY); onPosted?.(body?.data, body?.message); },
    onError: (error) => setErrors(error.fieldErrors || error.data?.errors || {}),
  });

  function submit(e) {
    e.preventDefault();
    const missing = {};
    if (!form.make.trim()) missing.make = 'Choose the make, e.g. Toyota.';
    if (!form.budget_max) missing.budget_max = 'What is the most you can pay?';
    if (!form.state) missing.state = 'Where are you?';
    if (Object.keys(missing).length) return setErrors(missing);
    post.mutate(form);
  }

  const shown = (n) => (n ? Number(n).toLocaleString('en-NG') : '');

  return (
    <Box as="form" onSubmit={submit} noValidate>
      <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
        <FormControl isRequired isInvalid={!!errors.make}>
          <FormLabel>Make</FormLabel>
          <Input list="car-request-makes" value={form.make} onChange={set('make')} placeholder="e.g. Toyota" autoComplete="off" />
          <datalist id="car-request-makes">{MAKES.map((m) => <option key={m} value={m} />)}</datalist>
          <FormErrorMessage>{errors.make}</FormErrorMessage>
        </FormControl>
        <FormControl>
          <FormLabel>Model</FormLabel>
          <Input value={form.model} onChange={set('model')} placeholder="e.g. Camry, Highlander" />
        </FormControl>
        <FormControl isInvalid={!!errors.year_from}>
          <FormLabel>Year from</FormLabel>
          <Select value={form.year_from} onChange={set('year_from')} placeholder="Any year">{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</Select>
          <FormErrorMessage>{errors.year_from}</FormErrorMessage>
        </FormControl>
        <FormControl isInvalid={!!errors.year_to}>
          <FormLabel>Year to</FormLabel>
          <Select value={form.year_to} onChange={set('year_to')} placeholder="Any year">{YEARS.map((y) => <option key={y} value={y}>{y}</option>)}</Select>
          <FormErrorMessage>{errors.year_to}</FormErrorMessage>
        </FormControl>
        <FormControl isInvalid={!!errors.budget_min}>
          <FormLabel>Lowest budget</FormLabel>
          <InputGroup><InputLeftAddon>₦</InputLeftAddon><Input inputMode="numeric" value={shown(form.budget_min)} onChange={money('budget_min')} placeholder="Optional" /></InputGroup>
          <FormErrorMessage>{errors.budget_min}</FormErrorMessage>
        </FormControl>
        <FormControl isRequired isInvalid={!!errors.budget_max}>
          <FormLabel>Highest budget</FormLabel>
          <InputGroup><InputLeftAddon>₦</InputLeftAddon><Input inputMode="numeric" value={shown(form.budget_max)} onChange={money('budget_max')} placeholder="e.g. 18,000,000" /></InputGroup>
          <FormErrorMessage>{errors.budget_max}</FormErrorMessage>
        </FormControl>
        <FormControl>
          <FormLabel>Condition</FormLabel>
          <Select value={form.condition} onChange={set('condition')}>{CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>
        </FormControl>
        <FormControl>
          <FormLabel>Gearbox</FormLabel>
          <Select value={form.transmission} onChange={set('transmission')}>{TRANSMISSIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>
        </FormControl>
        <FormControl isRequired isInvalid={!!errors.state}>
          <FormLabel>Your state</FormLabel>
          <Select value={form.state} onChange={set('state')} placeholder="Choose a state">{STATES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
          <FormErrorMessage>{errors.state}</FormErrorMessage>
        </FormControl>
        <FormControl>
          <FormLabel>City or area</FormLabel>
          <Input value={form.city} onChange={set('city')} placeholder="e.g. Wuse, Lekki" />
        </FormControl>
        <FormControl gridColumn={{ md: 'span 2' }}>
          <FormLabel>Colour</FormLabel>
          <Input value={form.color} onChange={set('color')} placeholder="Optional, e.g. black or grey" />
        </FormControl>
        <FormControl gridColumn={{ md: 'span 2' }}>
          <FormLabel>Anything else dealers should know?</FormLabel>
          <Textarea value={form.notes} onChange={set('notes')} maxLength={1000} rows={3} placeholder="e.g. low mileage, accident-free, must have a reverse camera" />
          <FormHelperText>Dealers never see your phone number or email. They reply through Motaa chat.</FormHelperText>
        </FormControl>
      </SimpleGrid>
      <Button type="submit" mt={6} size="lg" w={{ base: '100%', md: 'auto' }} colorScheme="blue" bg="primary" isLoading={post.loading} loadingText="Posting">
        Post my request
      </Button>
    </Box>
  );
}

function RequestRow({ item }) {
  return (
    <Flex as={RLink} to={`/car-requests/${item.id}`} p={4} bg="white" borderWidth="1px" borderColor="gray.100" borderRadius="lg" gap={3}
      align="center" _hover={{ borderColor: 'blue.200', boxShadow: 'sm' }} transition="all .15s">
      <Flex w={11} h={11} borderRadius="full" bg="blue.50" color="primary" align="center" justify="center" flexShrink={0}>
        <Icon as={CarFront} boxSize={5} aria-hidden="true" />
      </Flex>
      <Box flex={1} minW={0}>
        <Flex gap={2} align="center" wrap="wrap">
          <Text fontWeight="600" noOfLines={1}>{item.title}</Text>
          <RequestBadge status={item.status} />
        </Flex>
        <Text fontSize="sm" color="gray.500">{item.budget_text} · {item.state} · {ago(item.date_created)}</Text>
        <Text fontSize="sm" mt={1} color={item.offers ? 'primary' : 'gray.500'} fontWeight={item.offers ? 600 : 400}>
          {item.deal_status_display || (item.offers ? `${item.offers} dealer offer${item.offers === 1 ? '' : 's'}` : 'Waiting for dealers')}
        </Text>
      </Box>
      <Icon as={ChevronRight} color="gray.400" aria-hidden="true" />
    </Flex>
  );
}

export default function MyRequests() {
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  useEffect(() => { document.title = 'Request a car | Motaa'; }, []);
  const mine = useApiQuery((api, signal) => api.get('/car-requests/', { signal }), [], { select: (body) => asList(body?.data) });
  const items = asList(mine.data);

  return (
    <Box bg="gray.50" py={{ base: 6, md: 10 }} minH="70vh">
      <Container maxW="container.lg">
        <Box mb={6}>
          <Heading as="h1" fontSize={{ base: '2xl', md: '3xl' }} color="secondary">Can’t find the car you want?</Heading>
          <Text color="gray.600" mt={2} maxW="640px">Tell dealers what you’re looking for. Dealers who have it send you offers, and you choose the best one.</Text>
        </Box>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3} mb={8}>
          {[
            { icon: Megaphone, title: 'Post once', body: 'Every verified dealer on Motaa is notified.' },
            { icon: Users, title: 'Compare offers', body: 'See each dealer’s car, price and message, and chat with them.' },
            { icon: ShieldCheck, title: 'Pay safely', body: 'Pay through Motaa and we hold the money until you have the car.' },
          ].map((s) => (
            <Flex key={s.title} gap={3} p={4} bg="white" borderRadius="lg" borderWidth="1px" borderColor="gray.100">
              <Icon as={s.icon} color="primary" boxSize={5} mt={0.5} aria-hidden="true" />
              <Box><Text fontWeight="600">{s.title}</Text><Text fontSize="sm" color="gray.600">{s.body}</Text></Box>
            </Flex>
          ))}
        </SimpleGrid>

        <SimpleGrid columns={{ base: 1, lg: 5 }} spacing={{ base: 8, lg: 8 }}>
          <Box gridColumn={{ lg: 'span 3' }} bg="white" p={{ base: 5, md: 7 }} borderRadius="xl" borderWidth="1px" borderColor="gray.100">
            <Heading as="h2" size="md" mb={5}>Request a car</Heading>
            {notice && <Alert status="success" borderRadius="md" mb={5}><AlertIcon /><AlertDescription>{notice}</AlertDescription></Alert>}
            <RequestForm onPosted={(data, message) => {
              setNotice(message || 'Posted.');
              mine.reload();
              if (data?.id) navigate(`/car-requests/${data.id}`);
            }} />
          </Box>
          <Box gridColumn={{ lg: 'span 2' }}>
            <Heading as="h2" size="md" mb={4}>Your requests</Heading>
            {mine.loading && mine.data === undefined ? (
              <Stack spacing={3}>{[0, 1].map((i) => <Skeleton key={i} h="84px" borderRadius="lg" />)}</Stack>
            ) : mine.error && mine.data === undefined ? (
              <ErrorState error={mine.error} onRetry={mine.reload} minH="160px" />
            ) : items.length ? (
              <Stack spacing={3}>{items.map((item) => <RequestRow key={item.id} item={item} />)}</Stack>
            ) : (
              <EmptyState icon={CarFront} title="No requests yet" description="Post what you’re looking for and dealer offers will show up here." minH="160px" />
            )}
            <Text fontSize="xs" color="gray.500" mt={4}>Posting a request is free.</Text>
          </Box>
        </SimpleGrid>
      </Container>
    </Box>
  );
}
