// Shared bits for car requests: the lists, the status badges, the money text.
import { Badge } from '@chakra-ui/react';
import { CAR_BRANDS } from '../../components/forms';
import { TRANSPORT_STATES } from '../../utils/transport';

export const MAKES = Array.from(new Set([...CAR_BRANDS, 'Changan', 'Chery', 'GAC', 'Geely', 'JAC', 'Haval', 'Deepal', 'Maxus']))
  .sort((a, b) => a.localeCompare(b));
export const STATES = TRANSPORT_STATES;
export const CONDITIONS = [
  { value: 'any', label: 'Any condition' },
  { value: 'new', label: 'New' },
  { value: 'used-foreign', label: 'Foreign used (tokunbo)' },
  { value: 'used-local', label: 'Nigerian used' },
];
export const TRANSMISSIONS = [
  { value: 'any', label: 'Any' },
  { value: 'auto', label: 'Automatic' },
  { value: 'manual', label: 'Manual' },
];

export function naira(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `₦${n.toLocaleString('en-NG', { maximumFractionDigits: n % 1 ? 2 : 0 })}`;
}

export function ago(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

const REQUEST_TONE = { open: 'green', matched: 'blue', sold: 'purple', closed: 'gray', expired: 'gray' };
const REQUEST_LABEL = { open: 'Open', matched: 'Dealer chosen', sold: 'Sold', closed: 'Closed', expired: 'Expired' };
const DEAL_TONE = { awaiting_payment: 'orange', paid: 'blue', awaiting_sale: 'orange', disputed: 'red', completed: 'green', cancelled: 'gray' };

export function RequestBadge({ status }) {
  return <Badge colorScheme={REQUEST_TONE[status] || 'gray'} borderRadius="full" px={2} textTransform="none">{REQUEST_LABEL[status] || status}</Badge>;
}

export function DealBadge({ deal }) {
  return <Badge colorScheme={DEAL_TONE[deal.status] || 'gray'} borderRadius="full" px={2} textTransform="none">{deal.status_display}</Badge>;
}

export function wantedText(r) {
  const bits = [r.condition_display && r.condition !== 'any' ? r.condition_display : null,
    r.transmission && r.transmission !== 'any' ? r.transmission_display : null, r.color || null];
  return bits.filter(Boolean).join(' · ');
}
