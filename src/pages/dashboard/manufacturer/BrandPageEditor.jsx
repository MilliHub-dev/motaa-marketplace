// Manufacturer dashboard: edit the public brand page (banner, logo, colour, story, facts, featured parts) with a preview.
import {
  Box, Button, Checkbox, Flex, FormControl, FormHelperText, FormLabel, Grid, HStack, Image, Input, SimpleGrid, Skeleton, Stack, Text, Textarea,
} from '@chakra-ui/react';
import { ExternalLink, ImagePlus, Save } from 'lucide-react';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link as RLink } from 'react-router-dom';
import { GlobalStore } from '../../../App';
import { DASH, DashCard, PageHeader } from '../../../components/dashboard/ui';
import { ErrorState } from '../../../components/states';
import { useApiQuery } from '../../../hooks/useApi';
import { BrandBanner, useManufacturer } from './BrandOverview';

const COLORS = ['#0065B5', '#0B3D91', '#E20015', '#111827', '#047857', '#F59E0B', '#7C3AED', '#EA580C'];
const FIELDS = ['brand_name', 'tagline', 'story', 'website', 'founded', 'headquarters', 'brand_color'];

function ImagePicker({ label, hint, current, file, onFile, onRemove, wide }) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : current), [file, current]);
  return (
    <FormControl>
      <FormLabel>{label}</FormLabel>
      <Flex as="label" cursor="pointer" align="center" justify="center" borderWidth="2px" borderStyle="dashed" borderColor={DASH.line} borderRadius="16px"
        h={wide ? '120px' : '120px'} w={wide ? '100%' : '120px'} bg={DASH.page} overflow="hidden" position="relative" _hover={{ borderColor: DASH.blue }}>
        {preview ? <Image src={preview} alt="" w="100%" h="100%" objectFit={wide ? 'cover' : 'contain'} p={wide ? 0 : 2} />
          : <Stack align="center" spacing={1} color={DASH.muted}><ImagePlus size={22} /><Text fontSize="xs">Upload</Text></Stack>}
        <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      </Flex>
      <HStack mt={1} spacing={3}>
        <FormHelperText mt={0}>{hint}</FormHelperText>
        {(current || file) && <Button size="xs" variant="link" colorScheme="red" onClick={onRemove}>Remove</Button>}
      </HStack>
    </FormControl>
  );
}

export default function BrandPageEditor() {
  const { api, notify } = useContext(GlobalStore);
  const query = useManufacturer('30d');
  const parts = useApiQuery((client, signal) => client.get('/parts/seller/manufacturer/catalogue/', { signal }), [], { select: (b) => b?.data?.items || [] });
  const brand = query.data?.brand;
  const [form, setForm] = useState(null);
  const [files, setFiles] = useState({});
  const [remove, setRemove] = useState({});
  const [featured, setFeatured] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (brand && !form) {
      setForm(Object.fromEntries(FIELDS.map((k) => [k, brand[k] || ''])));
      setFeatured(brand.featured_parts || []);
    }
  }, [brand, form]);

  if (query.error && !query.data) return <ErrorState error={query.error} onRetry={query.reload} minH="50vh" />;
  if (!form) return <Skeleton h="60vh" borderRadius={DASH.radius} />;
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const preview = {
    ...brand, name: form.brand_name || brand.name, tagline: form.tagline, color: form.brand_color || DASH.blue,
    banner: remove.banner ? null : files.banner ? URL.createObjectURL(files.banner) : brand.banner,
    logo: remove.logo ? null : files.logo ? URL.createObjectURL(files.logo) : brand.logo,
  };

  async function save() {
    setSaving(true);
    const body = new FormData();
    FIELDS.forEach((k) => body.append(k, form[k] || ''));
    body.append('featured_parts', JSON.stringify(featured));
    ['banner', 'logo'].forEach((k) => { if (files[k]) body.append(k, files[k]); else if (remove[k]) body.append(`remove_${k}`, 'true'); });
    try {
      const res = await api.put('/parts/seller/manufacturer/', body);
      query.setData((d) => ({ ...d, brand: res?.data?.brand }));
      setFiles({}); setRemove({});
      notify({ title: 'Saved', body: res?.message || 'Brand page saved.' });
    } catch (err) {
      setErrors(err?.fieldErrors || {});
      notify({ title: 'Couldn’t save', body: err?.message || 'Please try again.', color: 'red' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box pb={24}>
      <PageHeader title="Brand page" subtitle="What customers see when they open your brand on Motaa."
        actions={<Button as={RLink} to={`/manufacturers/${brand.slug}`} target="_blank" borderRadius="full" bg="white" rightIcon={<ExternalLink size={14} />}>View live page</Button>} />
      <Text fontSize="sm" color={DASH.muted} mb={2}>Preview</Text>
      <BrandBanner brand={preview} />

      <Grid templateColumns={{ base: '1fr', xl: '1fr 1fr' }} gap={4} alignItems="start">
        <DashCard title="Look">
          <Stack spacing={5}>
            <ImagePicker wide label="Banner" hint="Wide photo, at least 1600 × 500." current={remove.banner ? null : brand.banner} file={files.banner}
              onFile={(f) => { setFiles((x) => ({ ...x, banner: f })); setRemove((x) => ({ ...x, banner: false })); }}
              onRemove={() => { setFiles((x) => ({ ...x, banner: null })); setRemove((x) => ({ ...x, banner: true })); }} />
            <HStack align="flex-start" spacing={6} flexWrap="wrap">
              <ImagePicker label="Logo" hint="Square, transparent PNG." current={remove.logo ? null : brand.logo} file={files.logo}
                onFile={(f) => { setFiles((x) => ({ ...x, logo: f })); setRemove((x) => ({ ...x, logo: false })); }}
                onRemove={() => { setFiles((x) => ({ ...x, logo: null })); setRemove((x) => ({ ...x, logo: true })); }} />
              <FormControl flex={1} minW="200px" isInvalid={!!errors.brand_color}>
                <FormLabel>Brand colour</FormLabel>
                <HStack spacing={2} flexWrap="wrap" mb={2}>
                  {COLORS.map((c) => (
                    <Box key={c} as="button" type="button" aria-label={c} w="32px" h="32px" borderRadius="full" bg={c} onClick={() => setForm((f) => ({ ...f, brand_color: c }))}
                      outline={form.brand_color === c ? `3px solid ${c}` : 'none'} outlineOffset="2px" />
                  ))}
                </HStack>
                <Input value={form.brand_color} onChange={set('brand_color')} placeholder="#0065B5" maxW="140px" fontFamily="mono" />
                {errors.brand_color && <Text fontSize="sm" color="red.500" mt={1}>{errors.brand_color}</Text>}
              </FormControl>
            </HStack>
          </Stack>
        </DashCard>

        <DashCard title="About the brand">
          <Stack spacing={4}>
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
              <FormControl><FormLabel>Brand name</FormLabel><Input value={form.brand_name} onChange={set('brand_name')} placeholder={brand.name} /></FormControl>
              <FormControl><FormLabel>Tagline</FormLabel><Input value={form.tagline} onChange={set('tagline')} maxLength={160} placeholder="e.g. Invented for life" /></FormControl>
            </SimpleGrid>
            <FormControl>
              <FormLabel>Story</FormLabel>
              <Textarea value={form.story} onChange={set('story')} rows={6} maxLength={6000} placeholder="Who you are, what you make, why customers can trust your parts." />
              <FormHelperText>Leave a blank line between paragraphs.</FormHelperText>
            </FormControl>
            <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
              <FormControl isInvalid={!!errors.website}><FormLabel>Website</FormLabel><Input value={form.website} onChange={set('website')} placeholder="bosch.com" />
                {errors.website && <Text fontSize="sm" color="red.500" mt={1}>{errors.website}</Text>}</FormControl>
              <FormControl><FormLabel>Founded</FormLabel><Input value={form.founded} onChange={set('founded')} placeholder="1886" /></FormControl>
              <FormControl><FormLabel>Headquarters</FormLabel><Input value={form.headquarters} onChange={set('headquarters')} placeholder="Stuttgart, Germany" /></FormControl>
            </SimpleGrid>
          </Stack>
        </DashCard>

        <DashCard title="Featured parts" subtitle={`Pick up to 8 to show first on your brand page (${featured.length}/8)`} gridColumn={{ xl: 'span 2' }}>
          {parts.loading && !parts.data ? <Skeleton h="120px" borderRadius="12px" /> : (parts.data || []).length ? (
            <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>
              {parts.data.map((p) => {
                const on = featured.includes(p.id);
                return (
                  <Flex key={p.id} as="label" cursor="pointer" p={3} gap={3} align="center" borderRadius="14px" borderWidth="1.5px" borderColor={on ? DASH.blue : DASH.line} bg={on ? DASH.blueWash : 'white'}>
                    <Checkbox isChecked={on} isDisabled={!on && featured.length >= 8}
                      onChange={() => setFeatured((f) => (on ? f.filter((x) => x !== p.id) : [...f, p.id]))} />
                    {p.image && <Image src={p.image} alt="" boxSize="40px" objectFit="contain" borderRadius="8px" bg={DASH.page} />}
                    <Box minW={0}><Text fontWeight={600} fontSize="sm" noOfLines={1}>{p.name}</Text><Text fontSize="xs" color={DASH.muted}>{p.part_number || 'No part number'}</Text></Box>
                  </Flex>
                );
              })}
            </SimpleGrid>
          ) : <Text fontSize="sm" color={DASH.muted}>Add parts first, then feature your best ones here.</Text>}
        </DashCard>
      </Grid>

      <Flex position="fixed" bottom={4} right={{ base: 3, md: 8 }} left={{ base: 3, lg: '300px' }} zIndex={20} bg="white" borderRadius="20px" boxShadow="0 12px 40px rgba(16,24,40,0.12)"
        px={4} py={3} align="center" gap={3}>
        <Text fontSize="sm" color={DASH.muted} flex={1}>Changes show on your brand page as soon as you save.</Text>
        <Button borderRadius="full" bg={DASH.ink} color="white" _hover={{ bg: '#1F2937' }} leftIcon={<Save size={16} />} isLoading={saving} onClick={save}>Save brand page</Button>
      </Flex>
    </Box>
  );
}
