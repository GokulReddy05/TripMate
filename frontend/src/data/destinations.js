const monthNames = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

// bestMonths are in season order, so a season can run past December.
// bestMonths and stay (in days) are general guidance.
export const destinations = [
  {
    id: 'switzerland',
    name: 'Switzerland',
    country: 'Switzerland',
    region: 'Europe',
    style: 'Mountains',
    description: 'Alpine peaks, lakes and scenic train rides.',
    image:
      'https://images.unsplash.com/photo-1673018646756-16767d4904da?w=600&auto=format&fit=crop&q=60',
    coordinates: [8.23, 46.8],
    bestMonths: [6, 7, 8, 9],
    stay: '5-7',
    highlights: [
      'Jungfraujoch',
      'Lucerne Old Town',
      'Bernina Express',
    ],
  },
  {
    id: 'kyoto',
    name: 'Kyoto',
    country: 'Japan',
    region: 'Asia',
    style: 'Culture',
    description: 'Temples, tea houses and lantern-lit old streets.',
    image:
      'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=600&auto=format&fit=crop&q=60',
    coordinates: [135.77, 35.01],
    bestMonths: [3, 4, 5, 10, 11],
    stay: '3-4',
    highlights: [
      'Fushimi Inari Shrine',
      'Kinkaku-ji',
      'Gion district',
    ],
  },
  {
    id: 'paris',
    name: 'Paris',
    country: 'France',
    region: 'Europe',
    style: 'City',
    description: 'Grand boulevards, museums and corner cafes.',
    image:
      'https://plus.unsplash.com/premium_photo-1661919210043-fd847a58522d?w=600&auto=format&fit=crop&q=60',
    coordinates: [2.35, 48.86],
    bestMonths: [4, 5, 6, 9, 10],
    stay: '3-5',
    highlights: [
      'Eiffel Tower',
      'The Louvre',
      'Montmartre',
    ],
  },
  {
    id: 'bali',
    name: 'Bali',
    country: 'Indonesia',
    region: 'Asia',
    style: 'Beach',
    description: 'Lake temples, rice terraces and surf beaches.',
    image:
      'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&auto=format&fit=crop&q=60',
    coordinates: [115.19, -8.41],
    bestMonths: [4, 5, 6, 7, 8, 9, 10],
    stay: '5-7',
    highlights: [
      'Ubud rice terraces',
      'Uluwatu Temple',
      'Ulun Danu Beratan Temple',
    ],
  },
  {
    id: 'iceland',
    name: 'Iceland',
    country: 'Iceland',
    region: 'Europe',
    style: 'Nature',
    description: 'Black sand beaches, waterfalls and glaciers.',
    image:
      'https://images.unsplash.com/photo-1504829857797-ddff29c27927?w=600&auto=format&fit=crop&q=60',
    coordinates: [-19.02, 64.96],
    bestMonths: [6, 7, 8, 9],
    stay: '5-8',
    highlights: [
      'Golden Circle',
      'Reynisfjara beach',
      'Jokulsarlon glacier lagoon',
    ],
  },
  {
    id: 'kerala',
    name: 'Kerala',
    country: 'India',
    region: 'Asia',
    style: 'Nature',
    description: 'Houseboats on palm-lined backwaters.',
    image:
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&auto=format&fit=crop&q=60',
    coordinates: [76.27, 10.16],
    bestMonths: [11, 12, 1, 2],
    stay: '5-7',
    highlights: [
      'Alleppey backwaters',
      'Munnar tea hills',
      'Fort Kochi',
    ],
  },
  {
    id: 'agra',
    name: 'Agra',
    country: 'India',
    region: 'Asia',
    style: 'Culture',
    description: 'Home of the Taj Mahal and Agra Fort.',
    image:
      'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=600&auto=format&fit=crop&q=60',
    coordinates: [78.01, 27.18],
    bestMonths: [10, 11, 2, 3],
    stay: '1-2',
    highlights: [
      'Taj Mahal',
      'Agra Fort',
      'Fatehpur Sikri',
    ],
  },
  {
    id: 'santorini',
    name: 'Santorini',
    country: 'Greece',
    region: 'Europe',
    style: 'Beach',
    description: 'Whitewashed villages above a volcanic bay.',
    image:
      'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=600&auto=format&fit=crop&q=60',
    coordinates: [25.43, 36.39],
    bestMonths: [5, 6, 9, 10],
    stay: '3-4',
    highlights: [
      'Sunset in Oia',
      'Ancient Akrotiri',
      'Fira to Oia walk',
    ],
  },
  {
    id: 'maldives',
    name: 'Maldives',
    country: 'Maldives',
    region: 'Asia',
    style: 'Beach',
    description: 'Clear lagoons, coral reefs and island stays.',
    image:
      'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=600&auto=format&fit=crop&q=60',
    coordinates: [73.51, 4.18],
    bestMonths: [12, 1, 2, 3, 4],
    stay: '4-6',
    highlights: [
      'Reef snorkelling',
      'Sandbank visits',
      'Male fish market',
    ],
  },
  {
    id: 'machu-picchu',
    name: 'Machu Picchu',
    country: 'Peru',
    region: 'Americas',
    style: 'Mountains',
    description: 'An Inca city high in the Andes.',
    image:
      'https://images.unsplash.com/photo-1526392060635-9d6019884377?w=600&auto=format&fit=crop&q=60',
    coordinates: [-72.55, -13.16],
    bestMonths: [5, 6, 7, 8, 9],
    stay: '2-3',
    highlights: [
      'Inca citadel',
      'Sun Gate',
      'Huayna Picchu',
    ],
  },
  {
    id: 'rome',
    name: 'Rome',
    country: 'Italy',
    region: 'Europe',
    style: 'Culture',
    description: 'Ancient ruins, piazzas and great food.',
    image:
      'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&auto=format&fit=crop&q=60',
    coordinates: [12.5, 41.9],
    bestMonths: [4, 5, 9, 10],
    stay: '3-4',
    highlights: [
      'Colosseum',
      'Vatican Museums',
      'Trevi Fountain',
    ],
  },
  {
    id: 'new-york',
    name: 'New York',
    country: 'United States',
    region: 'Americas',
    style: 'City',
    description: 'Broadway, skyline views and famous museums.',
    image:
      'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=600&auto=format&fit=crop&q=60',
    coordinates: [-74.01, 40.71],
    bestMonths: [4, 5, 6, 9, 10, 12],
    stay: '4-5',
    highlights: [
      'Central Park',
      'Statue of Liberty',
      'The Met',
    ],
  },
  {
    id: 'cape-town',
    name: 'Cape Town',
    country: 'South Africa',
    region: 'Africa',
    style: 'Nature',
    description: 'Table Mountain, beaches and coastal drives.',
    image:
      'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=600&auto=format&fit=crop&q=60',
    coordinates: [18.42, -33.92],
    bestMonths: [11, 12, 1, 2, 3],
    stay: '4-6',
    highlights: [
      'Table Mountain',
      'Cape Point',
      'Boulders Beach penguins',
    ],
  },
  {
    id: 'dubai',
    name: 'Dubai',
    country: 'United Arab Emirates',
    region: 'Middle East',
    style: 'City',
    description: 'Bold architecture beside the desert.',
    image:
      'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&auto=format&fit=crop&q=60',
    coordinates: [55.27, 25.2],
    bestMonths: [11, 12, 1, 2, 3],
    stay: '3-4',
    highlights: [
      'Burj Khalifa',
      'Al Fahidi old quarter',
      'Desert trip',
    ],
  },
  {
    id: 'sydney',
    name: 'Sydney',
    country: 'Australia',
    region: 'Oceania',
    style: 'City',
    description: 'A harbour city with beaches close by.',
    image:
      'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&auto=format&fit=crop&q=60',
    coordinates: [151.21, -33.87],
    bestMonths: [9, 10, 11, 3, 4],
    stay: '4-5',
    highlights: [
      'Sydney Opera House',
      'Harbour Bridge',
      'Bondi to Coogee walk',
    ],
  },
  {
    id: 'venice',
    name: 'Venice',
    country: 'Italy',
    region: 'Europe',
    style: 'Culture',
    description: 'Canals, bridges and historic palaces.',
    image:
      'https://images.unsplash.com/photo-1619547582883-a0d38be66a9e?w=600&auto=format&fit=crop&q=60',
    coordinates: [12.32, 45.44],
    bestMonths: [4, 5, 9, 10],
    stay: '2-3',
    highlights: [
      "St Mark's Basilica",
      'Grand Canal',
      'Burano island',
    ],
  },
  {
    id: 'singapore',
    name: 'Singapore',
    country: 'Singapore',
    region: 'Asia',
    style: 'City',
    description: 'Gardens, hawker food and a striking skyline.',
    image:
      'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=600&auto=format&fit=crop&q=60',
    coordinates: [103.82, 1.35],
    bestMonths: [2, 3, 4],
    stay: '3-4',
    highlights: [
      'Gardens by the Bay',
      'Maxwell Food Centre',
      'Botanic Gardens',
    ],
  },
  {
    id: 'marrakech',
    name: 'Marrakech',
    country: 'Morocco',
    region: 'Africa',
    style: 'Culture',
    description: 'Busy souks with the Atlas Mountains beyond.',
    image:
      'https://images.unsplash.com/photo-1597212618440-806262de4f6b?w=600&auto=format&fit=crop&q=60',
    coordinates: [-7.98, 31.63],
    bestMonths: [3, 4, 5, 10, 11],
    stay: '3-4',
    highlights: [
      'Jemaa el-Fnaa',
      'Majorelle Garden',
      'Bahia Palace',
    ],
  },
  {
    id: 'amsterdam',
    name: 'Amsterdam',
    country: 'Netherlands',
    region: 'Europe',
    style: 'City',
    description: 'Canal houses, bikes and art museums.',
    image:
      'https://images.unsplash.com/photo-1534351590666-13e3e96b5017?w=600&auto=format&fit=crop&q=60',
    coordinates: [4.9, 52.37],
    bestMonths: [4, 5, 6, 9],
    stay: '3-4',
    highlights: [
      'Canal ring',
      'Rijksmuseum',
      'Anne Frank House',
    ],
  },
  {
    id: 'barcelona',
    name: 'Barcelona',
    country: 'Spain',
    region: 'Europe',
    style: 'City',
    description: 'Gaudi landmarks, tapas and city beaches.',
    image:
      'https://images.unsplash.com/photo-1583422409516-2895a77efded?w=600&auto=format&fit=crop&q=60',
    coordinates: [2.17, 41.39],
    bestMonths: [5, 6, 9, 10],
    stay: '3-5',
    highlights: [
      'Sagrada Familia',
      'Park Guell',
      'Gothic Quarter',
    ],
  },
  {
    id: 'london',
    name: 'London',
    country: 'United Kingdom',
    region: 'Europe',
    style: 'City',
    description: 'Royal landmarks, theatre and riverside walks.',
    image:
      'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&auto=format&fit=crop&q=60',
    coordinates: [-0.13, 51.51],
    bestMonths: [5, 6, 7, 8, 9],
    stay: '4-5',
    highlights: [
      'Tower of London',
      'British Museum',
      'Westminster',
    ],
  },
]

// Same shape as a destination search result, so the planner treats both alike
export function toTripDestination(destination) {
  return {
    type: 'Feature',
    properties: {
      name: destination.name,
      country: destination.country,
    },
    geometry: { type: 'Point', coordinates: destination.coordinates },
  }
}

// 'Bali, Indonesia', or just 'Iceland' when name and country match
export function getFullName({ name, country }) {
  return name === country ? name : `${name}, ${country}`
}

// [11, 12, 1, 2] as 'Nov - Feb', and [4, 5, 9] as 'Apr - May, Sep'
export function formatMonths(months) {
  const ranges = []

  months.forEach((month) => {
    const range = ranges.at(-1)

    if (range && month === (range.end % 12) + 1) {
      range.end = month
    } else {
      ranges.push({ start: month, end: month })
    }
  })

  return ranges
    .map(({ start, end }) =>
      start === end
        ? monthNames[start - 1]
        : `${monthNames[start - 1]} - ${monthNames[end - 1]}`
    )
    .join(', ')
}
