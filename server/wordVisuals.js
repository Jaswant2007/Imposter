const WORD_ICONS = {
  // Food
  Pizza: '🍕', Apple: '🍎', Cake: '🎂', Bread: '🍞', Milk: '🥛',
  Banana: '🍌', Burger: '🍔', 'Ice Cream': '🍦', Egg: '🥚', Rice: '🍚',
  Sushi: '🍣', Croissant: '🥐', Avocado: '🥑', Ramen: '🍜', Tacos: '🌮',
  Pancakes: '🥞', Dumplings: '🥟', Gelato: '🍨', Waffles: '🧇', Popcorn: '🍿',

  // Animals
  Dog: '🐶', Cat: '🐱', Fish: '🐟', Bird: '🐦', Cow: '🐮',
  Lion: '🦁', Duck: '🦆', Frog: '🐸', Horse: '🐴', Monkey: '🐵',
  Elephant: '🐘', Penguin: '🐧', Chameleon: '🦎', Octopus: '🐙', Flamingo: '🦩',
  Kangaroo: '🦘', Dolphin: '🐬', Hedgehog: '🦔', Peacock: '🦚', Raccoon: '🦝',

  // Places
  School: '🏫', Home: '🏠', Park: '🏞️', Beach: '🏖️', Hospital: '🏥',
  Zoo: '🦁', Market: '🛒', Church: '⛪', Bridge: '🌉', Farm: '🚜',
  Library: '📚', Airport: '🛫', Museum: '🏛️', Lighthouse: '🗼', Aquarium: '🐠',
  Bakery: '🥐', Pyramid: '🏜️', Observatory: '🔭', Greenhouse: '🌿', Stadium: '🏟️',

  // Objects
  Chair: '🪑', Bed: '🛏️', Cup: '☕', Book: '📖', Pen: '🖊️',
  Phone: '📱', Clock: '🕰️', Key: '🔑', Spoon: '🥄', Mirror: '🪞',
  Umbrella: '☂️', Telescope: '🔭', Compass: '🧭', Lantern: '🏮', Hourglass: '⏳',
  Microscope: '🔬', Scissors: '✂️', Thermos: '🥤', Binoculars: '🔭', Flashlight: '🔦',

  // Sports
  Soccer: '⚽', Cricket: '🏏', Tennis: '🎾', Swimming: '🏊', Running: '🏃',
  Cycling: '🚴', Boxing: '🥊', Golf: '⛳', Chess: '♟️', Skating: '⛸️',
  Basketball: '🏀', Archery: '🏹', Surfing: '🏄', Fencing: '🤺', Badminton: '🏸',
  Kayaking: '🛶', Gymnastics: '🤸', Snowboarding: '🏂', Volleyball: '🏐', Bowling: '🎳',

  // Movies & Tech
  Camera: '📷', Laptop: '💻', TV: '📺', Robot: '🤖', Game: '🎮',
  Movie: '🎬', Radio: '📻', Watch: '⌚', Email: '📧', Password: '🔐',
  Smartphone: '📱', Algorithm: '🧩', Satellite: '🛰️', Firewall: '🛡️', Hologram: '✨',
  Keyboard: '⌨️', Database: '🗄️', Bluetooth: '📶', Compiler: '⚙️', Podcast: '🎙️',

  // Nature
  Sun: '☀️', Moon: '🌙', Rain: '🌧️', Tree: '🌳', River: '🏞️',
  Snow: '❄️', Cloud: '☁️', Flower: '🌸', Mountain: '⛰️', Star: '⭐',
  Rainbow: '🌈', Waterfall: '💦', Volcano: '🌋', Glacier: '🧊', Desert: '🏜️',
  Island: '🏝️', Forest: '🌲', Tornado: '🌪️', Canyon: '🏜️', 'Coral Reef': '🪸',

  // Professions
  Doctor: '🩺', Teacher: '👩‍🏫', Chef: '👨‍🍳', Police: '👮', Farmer: '👨‍🌾',
  Driver: '🚌', Nurse: '💉', Singer: '🎤', Painter: '🎨', Tailor: '🧵',
  Pilot: '👨‍✈️', Firefighter: '🚒', Astronaut: '👨‍🚀', Detective: '🕵️', Photographer: '📸',
  Architect: '📐', Baker: '🥖', Dentist: '🦷', Mechanic: '🔧', Magician: '🎩',

  // Clothing
  Hat: '👒', Shirt: '👕', Shoes: '👟', Socks: '🧦', Jeans: '👖',
  Coat: '🧥', Belt: '🥋', Dress: '👗', Cap: '🧢', Shorts: '🩳',
  Jacket: '🧥', Sneakers: '👟', Sunglasses: '🕶️', Sweater: '🧶', Hoodie: '🧥',
  Scarf: '🧣', Raincoat: '☔', Boots: '🥾', Gloves: '🧤',

  // Music
  Song: '🎵', Guitar: '🎸', Piano: '🎹', Drums: '🥁', Flute: '🎶',
  Bell: '🔔', Dance: '💃', Stage: '🎭', Speaker: '🔊', Whistle: '📣',
  Violin: '🎻', Microphone: '🎤', Trumpet: '🎺', Headphones: '🎧', Saxophone: '🎷',
  Concert: '🎸', Karaoke: '🎤', Choir: '🎼', Metronome: '⏱️', Accordion: '🪗',

  // Vehicles
  Bus: '🚌', Train: '🚂', Car: '🚗', Bike: '🚲', Boat: '⛵',
  Truck: '🚚', Plane: '✈️', Taxi: '🚕', Ship: '🚢', Van: '🚐',
  Subway: '🚇', Bicycle: '🚲', Helicopter: '🚁', Scooter: '🛴', Sailboat: '⛵',
  Ambulance: '🚑', Rocket: '🚀', Ferry: '⛴️', Motorcycle: '🏍️', Tractor: '🚜',

  // Holidays
  Christmas: '🎄', Birthday: '🎂', Halloween: '🎃', Easter: '🥚', 'New Year': '🎆',
  Wedding: '💍', Picnic: '🧺', Party: '🥳', Vacation: '🏖️', Gift: '🎁',
  Fireworks: '🎆', Carnival: '🎡', Thanksgiving: '🦃', Camping: '⛺', Graduation: '🎓',
  'Road Trip': '🛣️', Valentine: '💝', Festival: '🏮', Anniversary: '🥂', Bonfire: '🔥'
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getWordIcon(word) {
  if (!word || typeof word !== 'string') return '🎴';
  const trimmed = word.trim();
  if (WORD_ICONS[trimmed]) return WORD_ICONS[trimmed];
  const lower = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(WORD_ICONS)) {
    if (k.toLowerCase() === lower) return v;
  }
  return '🎴';
}

export function renderWordImageSvg(word) {
  const icon = getWordIcon(word);
  const safeWord = escapeXml(word || '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" role="img" aria-label="${safeWord}">
  <defs>
    <linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff8ec"/>
      <stop offset="100%" stop-color="#efe5d4"/>
    </linearGradient>
  </defs>
  <rect width="240" height="180" rx="22" fill="url(#cardBg)" stroke="#d6cab6" stroke-width="3"/>
  <circle cx="120" cy="84" r="56" fill="#ffffff" stroke="#e2d7c5" stroke-width="2.5"/>
  <text x="120" y="106" text-anchor="middle" font-size="68" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${icon}</text>
  <text x="120" y="160" text-anchor="middle" font-size="15" font-weight="700" fill="#4a4238" font-family="system-ui, sans-serif">${safeWord}</text>
</svg>`;
}

export { WORD_ICONS };
