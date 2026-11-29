export type CrowdLevel = 'green' | 'yellow' | 'red';
export type NoiseLevel = 'Quiet' | 'Moderate' | 'Lively';
export type OrderStatus = 'queued' | 'brewing' | 'ready';
export type DwellStatus = 'active' | 'nudged' | 'completed';
export type UpiAppOption = 'GPay (Simulated)' | 'PhonePe (Simulated)' | 'BHIM UPI (Simulated)';
export type ReviewPillar = 'Coffee' | 'Speed' | 'Ambience' | 'Amenities' | 'Staff';
export type MenuCategory = 'Signature Brews' | 'Filter & Pour-Over' | 'Cold Craft' | 'Artisanal Bakes';

export interface CrowdStatus {
  cafeId: 'kilpauk-roastery';
  level: CrowdLevel;
  occupancyPct: number;
  estimatedWaitMins: number;
  openPlugPoints: number;
  totalPlugPoints: number;
  wifiMbps: number;
  noiseLevel: NoiseLevel;
  noiseDb: number;
  updatedAt?: Date | null;
}

export interface CafeTable {
  id: number;
  label: string;
  zone: 'Window Bar' | 'Focus Nook' | 'Courtyard' | 'Communal';
  seats: number;
  hasPlugPoint: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  priceInr: number;
  description: string;
  originNote: string;
  servingSize: string;
  flavorTags: string[];
  dietary: string[];
  customizable: boolean;
  imageUrl?: string;
}

export interface BrewCustomization {
  milk: 'Whole Milk' | 'Toned Milk' | 'Oat Milk' | 'Almond Milk' | 'Black / No Milk';
  roast: 'Estate Medium' | 'Dark South Roast' | 'Light Floral';
  sugar: 'Unsweetened' | 'Light Jaggery' | 'Regular' | 'Extra Sweet';
  addons: string[];
}

export interface CartItem {
  cartKey: string;
  itemId: string;
  name: string;
  qty: number;
  basePriceInr: number;
  unitPriceInr: number;
  customizable: boolean;
  customization?: BrewCustomization;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  qty: number;
  unitPriceInr: number;
  customizationSummary: string;
}

export interface CafeOrder {
  id: string;
  cafeId: 'kilpauk-roastery';
  tokenNumber: string;
  tableId: number;
  items: OrderLineItem[];
  notes: string;
  subtotalInr: number;
  discountAppliedPct: number;
  voucherCode: string;
  totalInr: number;
  upiApp: UpiAppOption;
  paymentMethod: 'Simulated UPI';
  status: OrderStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DwellSession {
  id: string;
  cafeId: 'kilpauk-roastery';
  tableId: number;
  startedAtMs: number;
  elapsedOverrideMins: number;
  status: DwellStatus;
  voucherIssued: boolean;
  voucherRedeemed: boolean;
  voucherCode: string;
  waterRefillPrompted: boolean;
  waterRefillServed: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CafeReview {
  id: string;
  cafeId: 'kilpauk-roastery';
  author: string;
  rating: number;
  source: string;
  text: string;
  pillars: ReviewPillar[];
  sentiment: 'pending' | 'positive' | 'mixed' | 'negative';
  recurringFlag: string;
  suggestedReply: string;
  publishedReply: string;
  createdAtMs: number;
  updatedAtMs: number;
}
