/**
 * Hand-picked demo catalogue: invented coffee-table titles, authors and publishers (none of them
 * real books), so a demo looks like Bookz's shelves without borrowing anyone's work.
 */

export const DEMO_CATEGORIES = [
  'Art & Design',
  'Architecture',
  'Photography',
  'Travel',
  'Food & Drink',
  'Nature & Wildlife',
  'History & Heritage',
  'Fashion & Textiles',
] as const;

export const DEMO_TAGS = [
  'Bestseller',
  'New arrival',
  'Signed copy',
  'Limited edition',
  'Oversized',
  'Hardcover',
  'India',
  'Award winner',
  'Gift pick',
  'Staff favourite',
  'Monochrome',
  'Rare',
] as const;

export const DEMO_PUBLISHERS = [
  'Marigold Press',
  'Indigo House',
  'Sandstone Editions',
  'Peacock Lane Books',
  'Banyan & Co.',
  'Monsoon Folio',
] as const;

export interface DemoTitleSeed {
  name: string;
  subtitle?: string;
  authors: string[];
  /** Indexes into DEMO_CATEGORIES. */
  categories: number[];
  year: number;
  pages: number;
  /** Cover background, from the design's book-cover palette. */
  colour: string;
}

export const DEMO_TITLES: readonly DemoTitleSeed[] = [
  { name: 'Monsoon Palaces', subtitle: 'The Water Architecture of Rajasthan', authors: ['Aditi Rathore'], categories: [1, 6], year: 2021, pages: 312, colour: '#1f3d33' },
  { name: 'The Indigo Coast', authors: ['Rohan Mascarenhas'], categories: [3, 2], year: 2022, pages: 248, colour: '#22345c' },
  { name: 'Himalayan Light', subtitle: 'Fifty Years of Mountain Photography', authors: ['Tenzing Norbu Sherpa'], categories: [2, 5], year: 2019, pages: 296, colour: '#3b4a5a' },
  { name: 'Spice Routes', subtitle: 'Kitchens from Kochi to Kashgar', authors: ['Meera Pillai', 'Farhan Qureshi'], categories: [4, 3], year: 2023, pages: 288, colour: '#8a3b1e' },
  { name: 'Stepwells of Gujarat', authors: ['Kavya Desai'], categories: [1, 6], year: 2020, pages: 224, colour: '#6b5a3e' },
  { name: 'Silk & Zari', subtitle: 'Weaving Traditions of Banaras', authors: ['Nandini Varma'], categories: [7, 6], year: 2022, pages: 260, colour: '#7a1f3d' },
  { name: 'The Tiger’s Hour', authors: ['Vikram Singh Rawat'], categories: [5, 2], year: 2018, pages: 232, colour: '#9a5b13' },
  { name: 'Modernist Chandigarh', authors: ['Arjun Bhalla'], categories: [1], year: 2021, pages: 276, colour: '#3d3d3d' },
  { name: 'Temple Bronzes of the Chola Country', authors: ['S. Venkataraman'], categories: [0, 6], year: 2017, pages: 344, colour: '#5c4319' },
  { name: 'Backwaters', subtitle: 'A Year on the Kerala Canals', authors: ['Anjali Menon Thomas'], categories: [3, 2], year: 2023, pages: 208, colour: '#2f5d50' },
  { name: 'Mughal Gardens', authors: ['Zoya Mirza'], categories: [6, 1], year: 2020, pages: 256, colour: '#3f5f2a' },
  { name: 'Block, Print, Repeat', subtitle: 'Hand-Printed Textiles of Bagru', authors: ['Ritu Agarwal'], categories: [7, 0], year: 2024, pages: 192, colour: '#a2452a' },
  { name: 'Street Food Atlas', subtitle: 'Mumbai, Kolkata, Delhi, Chennai', authors: ['Karan Malhotra'], categories: [4, 3], year: 2022, pages: 272, colour: '#c0611b' },
  { name: 'The Ghats', authors: ['Sahil Kulkarni'], categories: [5, 3], year: 2021, pages: 240, colour: '#29473a' },
  { name: 'Portraits of the Thar', authors: ['Imran Sheikh'], categories: [2, 3], year: 2019, pages: 216, colour: '#b08442' },
  { name: 'Art Deco Bombay', authors: ['Perzen Daruwalla'], categories: [1, 6], year: 2020, pages: 304, colour: '#2b2b48' },
  { name: 'The Chai Book', authors: ['Ishaan Bose'], categories: [4], year: 2023, pages: 176, colour: '#6e3b2a' },
  { name: 'Birds of the Western Ghats', authors: ['Lakshmi Narayanan'], categories: [5], year: 2018, pages: 288, colour: '#4a6b3a' },
  { name: 'Kalamkari', subtitle: 'Stories Drawn in Dye', authors: ['Padma Reddy'], categories: [0, 7], year: 2021, pages: 200, colour: '#5e2a1e' },
  { name: 'Forts of the Deccan', authors: ['Aniruddha Joshi'], categories: [6, 1], year: 2019, pages: 320, colour: '#4d4436' },
  { name: 'Salt', subtitle: 'The Rann of Kutch in Black and White', authors: ['Devika Shah'], categories: [2], year: 2024, pages: 184, colour: '#262626' },
  { name: 'Ladakh Diaries', authors: ['Stanzin Dolma'], categories: [3, 2], year: 2022, pages: 232, colour: '#3a5675' },
  { name: 'A Table in Lucknow', authors: ['Saba Naqvi', 'Raza Abbas'], categories: [4, 6], year: 2020, pages: 248, colour: '#7d4b2a' },
  { name: 'Contemporary Indian Painting', subtitle: '1947 to Now', authors: ['Meher Contractor'], categories: [0], year: 2023, pages: 368, colour: '#1c1a17' },
  { name: 'Island Time', subtitle: 'The Andamans Underwater', authors: ['Neil D’Souza'], categories: [5, 2], year: 2021, pages: 220, colour: '#155d6b' },
  { name: 'Houses of the Konkan', authors: ['Gauri Naik'], categories: [1], year: 2022, pages: 256, colour: '#6b3e2e' },
  { name: 'Hampi', subtitle: 'City of Victory', authors: ['Raghav Hegde'], categories: [6, 3], year: 2018, pages: 280, colour: '#8a6a3b' },
  { name: 'Sarees of India', authors: ['Leela Iyer'], categories: [7], year: 2019, pages: 336, colour: '#8b1e3f' },
  { name: 'Northeast Kitchens', authors: ['Bijoy Gogoi', 'Ruth Lalremsiami'], categories: [4, 3], year: 2024, pages: 240, colour: '#40583a' },
  { name: 'The Living Root Bridges', authors: ['Daniel Kharkongor'], categories: [5, 1], year: 2023, pages: 168, colour: '#2d4b32' },
  { name: 'Miniatures', subtitle: 'Painting at the Rajput Courts', authors: ['Kanika Shekhawat'], categories: [0, 6], year: 2020, pages: 296, colour: '#6d2c2c' },
  { name: 'Brutal Delhi', subtitle: 'Concrete Landmarks of the Capital', authors: ['Siddharth Kapoor'], categories: [1, 2], year: 2022, pages: 224, colour: '#4a4a4a' },
  { name: 'Mango Season', authors: ['Ayesha Fernandes'], categories: [4], year: 2021, pages: 160, colour: '#d18b1f' },
  { name: 'Elephant Country', authors: ['Arun Thampi'], categories: [5, 2], year: 2017, pages: 264, colour: '#4b4f45' },
  { name: 'Varanasi at Dawn', authors: ['Prakash Mishra'], categories: [2, 3], year: 2019, pages: 196, colour: '#6a4c2a' },
  { name: 'Bauhaus to Bengaluru', authors: ['Tara Krishnan'], categories: [0, 1], year: 2024, pages: 240, colour: '#2a3f66' },
  { name: 'The Pashmina Trail', authors: ['Adil Wani'], categories: [7, 3], year: 2022, pages: 208, colour: '#5b5147' },
  { name: 'Coastal Konkan Cooking', authors: ['Sunita Kamat'], categories: [4], year: 2020, pages: 232, colour: '#9c4a26' },
  { name: 'Railways of the Raj', authors: ['Edward Pinto'], categories: [6, 3], year: 2018, pages: 312, colour: '#3c3a33' },
  { name: 'Desert Blooms', authors: ['Manvi Chaudhary'], categories: [5, 2], year: 2023, pages: 176, colour: '#a86a3c' },
  { name: 'Pondicherry Blue', authors: ['Claire Rangaswamy'], categories: [3, 1], year: 2021, pages: 200, colour: '#2c5c8a' },
  { name: 'The Kantha Quilt', authors: ['Rupa Sengupta'], categories: [7, 0], year: 2019, pages: 184, colour: '#6f2f4f' },
  { name: 'Light on Water', subtitle: 'Indian Ports and Harbours', authors: ['Nikhil Rao'], categories: [2, 6], year: 2020, pages: 248, colour: '#21485e' },
  { name: 'Thali', subtitle: 'A Meal in Every State', authors: ['Pooja Dhingra Shetty'], categories: [4, 3], year: 2024, pages: 352, colour: '#a0521a' },
  { name: 'Sacred Groves', authors: ['Vandana Kurup'], categories: [5, 6], year: 2022, pages: 216, colour: '#33502e' },
  { name: 'Cinema Halls of India', authors: ['Rahul Dutta'], categories: [1, 2], year: 2023, pages: 240, colour: '#5a1f2a' },
  { name: 'Ajanta', subtitle: 'The Painted Caves', authors: ['Shreya Patil'], categories: [0, 6], year: 2017, pages: 328, colour: '#7b5a35' },
  { name: 'Wild Sundarbans', authors: ['Arnab Chatterjee'], categories: [5, 2], year: 2021, pages: 232, colour: '#2f4a3d' },
  { name: 'Khadi', subtitle: 'Fabric of a Nation', authors: ['Gopal Krishna Iyer'], categories: [7, 6], year: 2020, pages: 200, colour: '#7a6e58' },
  { name: 'Hill Station Summers', authors: ['Maya Sood'], categories: [3, 6], year: 2022, pages: 224, colour: '#3e5b4f' },
];
