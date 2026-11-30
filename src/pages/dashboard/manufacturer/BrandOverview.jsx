// Manufacturer dashboard: how the brand is doing. Revenue, orders and views over time, top parts, where customers are.
import { Box, Button, Flex, Grid, HStack, Image, Progress, Skeleton, Stack, Text } from '@chakra-ui/react';
import { BarElement, CategoryScale, Chart as ChartJS, Filler, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js';
import { BadgeCheck, Banknote, Eye, Package, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Link as RLink } from 'react-router-dom';
import { CardEmpty, DASH, DashCard, LegendDot, PageHeader, RangePicker, StatTile, chartOptions, compactNumber, naira } from '../../../components/dashboard/ui';
import { ErrorState } from '../../../components/states';
import { useApiQuery } from '../../../hooks/useApi';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Filler, Tooltip);
const DAYS = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };

export function useManufacturer(range = '30d') {
  return useApiQuery((api, signal) => api.get('/parts/seller/manufacturer/', { signal, params: { days: DAYS[range] || 30 } }), [range],
    { select: (body) => body?.data });
}

export function BrandBanner({ brand, compact }) {
  if (!brand) return null;
  return (
    <Box position="relative" borderRadius={DASH.radius} overflow="hidden" mb={5}
      bg={brand.banner ? undefined : `linear-gradient(120deg, ${brand.color || DASH.blue} 0%, #0B1220 120%)`}
      bgImage={brand.banner ? `linear-gradient(90deg, rgba(11,18,32,0.85), rgba(11,18,32,0.35)), url(${brand.banner})` : undefined}
      bgSize="cover" bgPos="center" color="white" px={{ base: 5, md: 8 }} py={compact ? 5 : { base: 6, md: 8 }}>
      <Flex align="center" gap={4} wrap="wrap">
        {brand.logo
          ? <Image src={brand.logo} alt="" boxSize={{ base: '56px', md: '68px' }} objectFit="contain" bg="white" borderRadius="16px" p={2} />
          : <Flex boxSize={{ base: '56px', md: '68px' }} bg="white" color={brand.color} borderRadius="16px" align="center" justify="center" fontWeight={800} fontSize="2xl">{brand.name?.[0]}</Flex>}
        <Box flex={1} minW="200px">
          <HStack spacing={2}>
            <Text fontSize={{ base: 'xl', md: '2xl' }} fontWeight={700}>{brand.name}</Text>
            <HStack spacing={1} bg="whiteAlpha.300" borderRadius="full" px={2} py={0.5} fontSize="xs" fontWeight={700}><BadgeCheck size={14} /><Text>Official manufacturer</Text></HStack>
          </HStack>
          {brand.tagline && <Text color="whiteAlpha.900" mt={1}>{brand.tagline}</Text>}
        </Box>
        <HStack spacing={2}>
          <Button as={RLink} to={`/manufacturers/${brand.slug}`} size="sm" borderRadius="full" bg="white" color={DASH.ink} _hover={{ bg: 'whiteAlpha.900' }}>View brand page</Button>
          <Button as={RLink} to="/parts-store/brand-page" size="sm" borderRadius="full" variant="outline" color="white" borderColor="whiteAlpha.600" _hover={{ bg: 'whiteAlpha.200' }}>Edit</Button>
        </HStack>
      </Flex>
    </Box>
  );
}

export default function BrandOverview() {
  const [range, setRange] = useState('30d');
  const [metric, setMetric] = useState('revenue');
  const query = useManufacturer(range);
  const data = query.data;
  const o = data?.overview;
  const t = o?.totals || {};
  const loading = query.loading && !data;

  if (query.error && !data) return <ErrorState error={query.error} onRetry={query.reload} minH="50vh" />;
  const labels = (o?.series || []).map((p) => p.label);
  const values = (o?.series || []).map((p) => p[metric]);
  const maxState = Math.max(1, ...(o?.states || []).map((s) => s.orders));

  return (
    <Box>
      <PageHeader title="Brand overview" subtitle="How your brand is doing on Motaa." actions={<RangePicker value={range} onChange={setRange} />} />
      {loading ? <Skeleton h="120px" borderRadius={DASH.radius} mb={5} /> : <BrandBanner brand={data?.brand} compact />}

      <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr', xl: 'repeat(4, 1fr)' }} gap={4} mb={5}>
        <StatTile loading={loading} icon={Banknote} label="Revenue" value={naira(t.revenue, { short: true })} change={t.revenue_change} footnote="After Motaa's fee" />
        <StatTile loading={loading} icon={ShoppingBag} color={DASH.green} label="Orders" value={compactNumber(t.orders)} change={t.orders_change} footnote="Paid orders" />
        <StatTile loading={loading} icon={Eye} color="#7C5CFA" label="Views" value={compactNumber((t.page_views || 0) + (t.part_views || 0))} change={t.views_change}
          footnote={`${compactNumber(t.page_views)} brand page · ${compactNumber(t.part_views)} parts`} />
        <StatTile loading={loading} icon={Package} color={DASH.amber} label="Parts live" value={`${t.parts_live ?? 0}/${t.parts_total ?? 0}`}
          progress={t.parts_total ? Math.round((t.parts_live / t.parts_total) * 100) : null} progressLabel="On sale" />
      </Grid>

      <Grid templateColumns={{ base: '1fr', xl: '2fr 1fr' }} gap={4} mb={5}>
        <DashCard title="Performance" subtitle={metric === 'revenue' ? 'Revenue after Motaa’s fee' : metric === 'orders' ? 'Paid orders' : 'Brand page and part views'}
          action={(
            <HStack spacing={1} bg={DASH.page} borderRadius="full" p={1}>
              {[['revenue', 'Revenue'], ['orders', 'Orders'], ['views', 'Views']].map(([key, label]) => (
                <Button key={key} size="xs" borderRadius="full" h="28px" px={3} variant="ghost" bg={metric === key ? 'white' : 'transparent'}
                  boxShadow={metric === key ? 'sm' : 'none'} onClick={() => setMetric(key)}>{label}</Button>
              ))}
            </HStack>
          )}>
          <Box h={{ base: '220px', md: '280px' }}>
            {loading ? <Skeleton h="100%" borderRadius="12px" /> : metric === 'revenue' ? (
              <Line data={{ labels, datasets: [{ label: 'Revenue', data: values, borderColor: DASH.blue, backgroundColor: 'rgba(0,101,181,0.10)', fill: true, tension: 0.35, pointRadius: 0 }] }}
                options={chartOptions({ money: true })} />
            ) : (
              <Bar data={{ labels, datasets: [{ label: metric === 'orders' ? 'Orders' : 'Views', data: values, backgroundColor: metric === 'orders' ? DASH.green : '#7C5CFA', borderRadius: 6, maxBarThickness: 26 }] }}
                options={chartOptions()} />
            )}
          </Box>
        </DashCard>

        <DashCard title="Where customers are" subtitle="Orders by delivery state">
          {loading ? <Skeleton h="200px" borderRadius="12px" /> : o?.states?.length ? (
            <Stack spacing={3}>
              {o.states.map((s) => (
                <Box key={s.state}>
                  <Flex justify="space-between" fontSize="sm" mb={1}><Text>{s.state}</Text><Text fontWeight={700}>{s.orders}</Text></Flex>
                  <Progress value={(s.orders / maxState) * 100} size="sm" borderRadius="full" bg={DASH.page} sx={{ '& > div': { background: DASH.blue, borderRadius: '999px' } }} />
                </Box>
              ))}
            </Stack>
          ) : <CardEmpty icon={ShoppingBag} title="No orders yet" body="When customers order your parts, you’ll see where they are." />}
        </DashCard>
      </Grid>

      <Grid templateColumns={{ base: '1fr', xl: '2fr 1fr' }} gap={4}>
        <DashCard title="Top parts" subtitle="Best sellers in this period" action={<Button as={RLink} to="/parts-store/catalogue" size="sm" variant="ghost" borderRadius="full">Catalogue</Button>}>
          {loading ? <Skeleton h="160px" borderRadius="12px" /> : o?.top_parts?.length ? (
            <Stack spacing={0} divider={<Box borderBottomWidth="1px" borderColor={DASH.line} />}>
              {o.top_parts.map((p, i) => (
                <Flex key={p.id} py={3} align="center" gap={3}>
                  <Flex w="28px" h="28px" borderRadius="full" bg={i === 0 ? DASH.yellow : DASH.page} align="center" justify="center" fontSize="sm" fontWeight={700} flexShrink={0}>{i + 1}</Flex>
                  <Text flex={1} noOfLines={1} fontWeight={500}>{p.name}</Text>
                  <Text fontSize="sm" color={DASH.muted}>{p.qty} sold</Text>
                  <Text fontWeight={700} minW="90px" textAlign="right">{naira(p.revenue, { short: true })}</Text>
                </Flex>
              ))}
            </Stack>
          ) : <CardEmpty icon={Package} title="No sales in this period" body="Feature your best parts on your brand page to get them seen." action={{ to: '/parts-store/brand-page', label: 'Edit brand page' }} />}
        </DashCard>

        <DashCard dark title="Authorised sellers" subtitle="Shops officially reselling your brand">
          <Text fontSize="5xl" fontWeight={700} lineHeight={1}>{loading ? '—' : t.authorised_sellers ?? 0}</Text>
          <Text color="whiteAlpha.700" mt={2} fontSize="sm">Their shops and parts show an “Authorised seller” badge, so customers know they sell the real thing.</Text>
          <HStack mt={5} spacing={4}>
            <LegendDot color={DASH.yellow}>Build trust</LegendDot><LegendDot color={DASH.blueSoft}>Reach more states</LegendDot>
          </HStack>
          <Button as={RLink} to="/parts-store/sellers" mt={5} borderRadius="full" bg="white" color={DASH.ink} leftIcon={<ShieldCheck size={16} />} _hover={{ bg: 'whiteAlpha.900' }}>Manage sellers</Button>
        </DashCard>
      </Grid>
    </Box>
  );
}
