import type { CafeTable, CrowdStatus, MenuItem } from '../types/cafe';

export const CAFE_ID = 'kilpauk-roastery' as const;
export const CAFE_NAME = 'Kilpauk Roastery';
export const CAFE_BRAND = 'The Cafe Companion';
export const CAFE_LOCATION = 'Halls Road, Kilpauk, Chennai';

export const HERO_IMAGE_URL = '/src/assets/images/kilpauk_roastery_hero_1795944546890.jpg';
export const BREW_IMAGE_URL = '/src/assets/images/filter_kaapi_cortado_1795944547260.jpg';
export const COLD_BREW_IMAGE_URL = '/src/assets/images/cold_brew_tonic_1795944548298.jpg';
export const PASTRY_IMAGE_URL = '/src/assets/images/cardamom_pastry_plate_1795944548641.jpg';

export const INITIAL_CROWD_STATUS: Omit<CrowdStatus, 'updatedAt'> = {
  cafeId: CAFE_ID,
  level: 'yellow',
  occupancyPct: 62,
  estimatedWaitMins: 9,
  openPlugPoints: 7,
  totalPlugPoints: 14,
  wifiMbps: 148,
  noiseLevel: 'Moderate',
  noiseDb: 56,
};

export const CAFE_TABLES: CafeTable[] = [
  { id: 1, label: 'Table 1', zone: 'Window Bar', seats: 1, hasPlugPoint: true },
  { id: 2, label: 'Table 2', zone: 'Window Bar', seats: 1, hasPlugPoint: true },
  { id: 3, label: 'Table 3', zone: 'Window Bar', seats: 2, hasPlugPoint: true },
  { id: 4, label: 'Table 4', zone: 'Window Bar', seats: 2, hasPlugPoint: true },
  { id: 5, label: 'Table 5', zone: 'Focus Nook', seats: 2, hasPlugPoint: true },
  { id: 6, label: 'Table 6', zone: 'Focus Nook', seats: 2, hasPlugPoint: true },
  { id: 7, label: 'Table 7', zone: 'Focus Nook', seats: 4, hasPlugPoint: true },
  { id: 8, label: 'Table 8', zone: 'Communal', seats: 6, hasPlugPoint: true },
  { id: 9, label: 'Table 9', zone: 'Communal', seats: 4, hasPlugPoint: true },
  { id: 10, label: 'Table 10', zone: 'Courtyard', seats: 2, hasPlugPoint: false },
  { id: 11, label: 'Table 11', zone: 'Courtyard', seats: 2, hasPlugPoint: false },
  { id: 12, label: 'Table 12', zone: 'Courtyard', seats: 4, hasPlugPoint: false },
];

export const MILK_OPTIONS: { label: 'Whole Milk' | 'Toned Milk' | 'Oat Milk' | 'Almond Milk' | 'Black / No Milk'; extraInr: number }[] = [
  { label: 'Whole Milk', extraInr: 0 },
  { label: 'Toned Milk', extraInr: 0 },
  { label: 'Oat Milk', extraInr: 45 },
  { label: 'Almond Milk', extraInr: 45 },
  { label: 'Black / No Milk', extraInr: 0 },
];

export const ROAST_OPTIONS: ('Estate Medium' | 'Dark South Roast' | 'Light Floral')[] = [
  'Estate Medium',
  'Dark South Roast',
  'Light Floral',
];

export const SUGAR_OPTIONS: ('Unsweetened' | 'Light Jaggery' | 'Regular' | 'Extra Sweet')[] = [
  'Unsweetened',
  'Light Jaggery',
  'Regular',
  'Extra Sweet',
];

export const ADDON_OPTIONS: { label: string; extraInr: number }[] = [
  { label: 'Extra Espresso Shot', extraInr: 60 },
  { label: 'Ceylon Cinnamon Dust', extraInr: 20 },
  { label: 'Roasted Hazelnut Drop', extraInr: 40 },
  { label: 'Vanilla Bean Syrup', extraInr: 35 },
];

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'madras-filter-cortado',
    name: 'Madras Estate Filter Cortado',
    category: 'Signature Brews',
    priceInr: 210,
    description: 'Velvety Chikmagalur espresso layered with micro-foamed milk and a whisper of roasted chicory warmth.',
    originNote: 'Chikmagalur Arabica',
    servingSize: '180 ml',
    flavorTags: ['bold', 'low-acidity', 'nutty'],
    dietary: ['Vegetarian', 'Vegan option'],
    customizable: true,
    imageUrl: BREW_IMAGE_URL,
  },
  {
    id: 'jaggery-sea-salt-latte',
    name: 'Karupatti & Sea-Salt Latte',
    category: 'Signature Brews',
    priceInr: 245,
    description: 'Double ristretto sweetened gently with Tirunelveli palm jaggery and finished with flaky coastal salt.',
    originNote: 'Ratnagiri Estate',
    servingSize: '250 ml',
    flavorTags: ['sweet', 'caramel', 'creamy'],
    dietary: ['Vegetarian', 'Vegan option'],
    customizable: true,
    imageUrl: BREW_IMAGE_URL,
  },
  {
    id: 'kilpauk-flat-white',
    name: 'Kilpauk House Flat White',
    category: 'Signature Brews',
    priceInr: 225,
    description: 'Balanced double espresso with glossy microfoam, dark cocoa finish, and zero bitterness.',
    originNote: 'Bababudangiri Blend',
    servingSize: '220 ml',
    flavorTags: ['bold', 'chocolatey', 'low-acidity'],
    dietary: ['Vegetarian', 'Vegan option'],
    customizable: true,
  },
  {
    id: 'chikmagalur-v60',
    name: 'Single-Origin V60 Pour-Over',
    category: 'Filter & Pour-Over',
    priceInr: 230,
    description: 'Hand-poured light-roast washed Arabica highlighting jasmine aroma, stone fruit, and crisp citrus finish.',
    originNote: 'Kalledevarapura Lot 14',
    servingSize: '240 ml',
    flavorTags: ['fruity', 'floral', 'clean'],
    dietary: ['Vegan', 'Dairy-free', 'Zero sugar'],
    customizable: true,
  },
  {
    id: 'aeropress-monsoon',
    name: 'Monsoon Malabar AeroPress',
    category: 'Filter & Pour-Over',
    priceInr: 220,
    description: 'Full-bodied, ultra-low-acidity brew with warm toasted spice and sweet cedar notes.',
    originNote: 'Malabar Coast',
    servingSize: '220 ml',
    flavorTags: ['low-acidity', 'bold', 'spiced'],
    dietary: ['Vegan', 'Dairy-free'],
    customizable: true,
  },
  {
    id: 'blood-orange-cold-brew-tonic',
    name: 'Blood Orange Cold Brew Tonic',
    category: 'Cold Craft',
    priceInr: 260,
    description: 'Slow-steeped cold brew floated over botanical tonic water, blood orange reduction, and fresh rosemary.',
    originNote: 'Coorg Honey Process',
    servingSize: '300 ml',
    flavorTags: ['fruity', 'refreshing', 'citrus'],
    dietary: ['Vegan', 'Dairy-free'],
    customizable: true,
    imageUrl: COLD_BREW_IMAGE_URL,
  },
  {
    id: 'viet-iced-kaapi',
    name: 'Iced Condensed Kaapi',
    category: 'Cold Craft',
    priceInr: 240,
    description: 'Slow-dripped dark roast poured over cracked ice and chilled sweetened milk for humid Chennai afternoons.',
    originNote: 'Yercaud Dark Roast',
    servingSize: '280 ml',
    flavorTags: ['sweet', 'bold', 'creamy'],
    dietary: ['Vegetarian'],
    customizable: true,
    imageUrl: COLD_BREW_IMAGE_URL,
  },
  {
    id: '18h-cold-brew',
    name: '18-Hour Black Cold Brew',
    category: 'Cold Craft',
    priceInr: 215,
    description: 'Smooth, syrupy cold extraction steeped 18 hours for natural dark-berry sweetness and steady focus.',
    originNote: 'Nilgiris High-Grown',
    servingSize: '280 ml',
    flavorTags: ['low-acidity', 'clean', 'bold'],
    dietary: ['Vegan', 'Dairy-free', 'Zero sugar'],
    customizable: true,
  },
  {
    id: 'cardamom-croissant',
    name: 'Caramelized Cardamom Croissant',
    category: 'Artisanal Bakes',
    priceInr: 195,
    description: '27-layer cultured-butter lamination glazed with green Idukki cardamom sugar, baked fresh at 7 AM.',
    originNote: 'House Bakery',
    servingSize: '1 pastry',
    flavorTags: ['sweet', 'spiced', 'flaky'],
    dietary: ['Vegetarian'],
    customizable: false,
    imageUrl: PASTRY_IMAGE_URL,
  },
  {
    id: 'almond-espresso-bostock',
    name: 'Almond & Espresso Bostock',
    category: 'Artisanal Bakes',
    priceInr: 220,
    description: 'Brioche soaked in espresso syrup, topped with roasted almond frangipane and toasted almond flakes.',
    originNote: 'House Bakery',
    servingSize: '1 slice',
    flavorTags: ['nutty', 'sweet', 'rich'],
    dietary: ['Vegetarian'],
    customizable: false,
    imageUrl: PASTRY_IMAGE_URL,
  },
  {
    id: 'sourdough-podi-avocado-toast',
    name: 'Sourdough Avocado & Milagai Podi Toast',
    category: 'Artisanal Bakes',
    priceInr: 310,
    description: 'Country sourdough layered with smashed avocado, house roasted sesame podi, lime zest, and microgreens.',
    originNote: 'All-Day Kitchen',
    servingSize: '2 slices',
    flavorTags: ['savory', 'zesty', 'wholesome'],
    dietary: ['Vegan', 'Dairy-free'],
    customizable: false,
  },
];

export interface SeedReviewInput {
  id: string;
  author: string;
  rating: number;
  source: string;
  text: string;
}

export const INITIAL_REVIEWS: SeedReviewInput[] = [
  {
    id: 'rev_seed_1',
    author: 'Karthik Subramanian',
    rating: 3,
    source: 'Google Maps',
    text: 'The Madras Filter Cortado and cardamom croissant are easily the best in Kilpauk, but Saturday morning counter lines took almost 18 minutes and every window plug point was taken by folks sitting for 4 hours with empty cups.',
  },
  {
    id: 'rev_seed_2',
    author: 'Ananya Krishnan',
    rating: 5,
    source: 'Google Maps',
    text: 'Scanned the Table 4 QR code, customized my Karupatti Latte with oat milk, and the barista brought it over in 5 minutes. Wi-Fi held steady through two client video calls and the acoustic vibe was calm.',
  },
  {
    id: 'rev_seed_3',
    author: 'Praveen Rajendran',
    rating: 4,
    source: 'Google Maps',
    text: 'Love the Monsoon Malabar AeroPress and warm staff—Prakash remembered my low-acidity preference. Only wish there were a couple more power sockets near the Courtyard tables.',
  },
  {
    id: 'rev_seed_4',
    author: 'Meera Venkat',
    rating: 2,
    source: 'Google Maps',
    text: 'Drove 25 minutes from Anna Nagar expecting a quiet seat to work, only to find the cafe packed with zero plug points and a 15-minute wait just to place an order at the register.',
  },
];

