const WORD_ICONS = {
  // Food
  Pizza: '🍕', Apple: '🍎', Cake: '🎂', Bread: '🍞', Milk: '🥛',
  Banana: '🍌', Burger: '🍔', 'Ice Cream': '🍦', Egg: '🥚', Rice: '🍚',
  Sushi: '🍣', Croissant: '🥐', Avocado: '🥑', Ramen: '🍜', Tacos: '🌮',
  Pancakes: '🥞',

  // Drinks
  Water: '💧', Coffee: '☕', Tea: '🍵', Juice: '🧃', Soda: '🥤',
  Milkshake: '🥤', Lemonade: '🍋', 'Hot Cocoa': '🍫', Smoothie: '🍓',
  Espresso: '☕', Matcha: '🍵', 'Coconut Water': '🥥',

  // Animals
  Dog: '🐶', Cat: '🐱', Fish: '🐟', Bird: '🐦', Cow: '🐮',
  Lion: '🦁', Duck: '🦆', Frog: '🐸', Horse: '🐴', Monkey: '🐵',
  Elephant: '🐘', Penguin: '🐧', Chameleon: '🦎', Octopus: '🐙',
  Flamingo: '🦩', Dolphin: '🐬',

  // Places
  School: '🏫', Home: '🏠', Park: '🏞️', Beach: '🏖️', Hospital: '🏥',
  Zoo: '🦁', Market: '🛒', Bridge: '🌉', Library: '📚', Airport: '🛫',
  Museum: '🏛️', Lighthouse: '🗼', Aquarium: '🐠', Bakery: '🥐',
  Pyramid: '🏜️', Stadium: '🏟️',

  // Countries
  India: '🇮🇳', Japan: '🇯🇵', France: '🇫🇷', Brazil: '🇧🇷', Egypt: '🇪🇬',
  Italy: '🇮🇹', Canada: '🇨🇦', Australia: '🇦🇺', Mexico: '🇲🇽', USA: '🇺🇸',
  Greece: '🇬🇷', Spain: '🇪🇸',

  // Objects
  Chair: '🪑', Bed: '🛏️', Cup: '☕', Book: '📖', Pen: '🖊️',
  Phone: '📱', Clock: '🕰️', Key: '🔑', Spoon: '🥄', Mirror: '🪞',
  Umbrella: '☂️', Telescope: '🔭', Compass: '🧭', Lantern: '🏮',
  Hourglass: '⏳', Flashlight: '🔦',

  // Sports
  Soccer: '⚽', Cricket: '🏏', Tennis: '🎾', Swimming: '🏊', Running: '🏃',
  Cycling: '🚴', Boxing: '🥊', Golf: '⛳', Chess: '♟️', Basketball: '🏀',
  Archery: '🏹', Surfing: '🏄', Badminton: '🏸', Volleyball: '🏐',
  Bowling: '🎳', Skating: '⛸️',

  // Movies & Tech
  Camera: '📷', Laptop: '💻', TV: '📺', Robot: '🤖', Game: '🎮',
  Movie: '🎬', Email: '📧', Password: '🔐', Smartphone: '📱',
  Algorithm: '🧩', Satellite: '🛰️', Firewall: '🛡️', Hologram: '✨',
  Keyboard: '⌨️', Database: '🗄️', Podcast: '🎙️',

  // Superheroes
  Batman: '🦇', 'Spider-Man': '🕷️', Superman: '🦸', 'Iron Man': '🦾',
  Thor: '⚡', Hulk: '💚', 'Wonder Woman': '⭐', Flash: '⚡',
  'Black Panther': '🐾', 'Captain America': '🛡️', 'Doctor Strange': '🔮',
  Aquaman: '🔱',

  // Nature
  Sun: '☀️', Moon: '🌙', Rain: '🌧️', Tree: '🌳', River: '🏞️',
  Snow: '❄️', Cloud: '☁️', Flower: '🌸', Mountain: '⛰️', Rainbow: '🌈',
  Waterfall: '💦', Volcano: '🌋', Glacier: '🧊', Desert: '🏜️',
  Island: '🏝️', Tornado: '🌪️',

  // Space
  Mars: '🪐', Saturn: '🪐', Rocket: '🚀', Astronaut: '👨‍🚀', Comet: '☄️',
  Galaxy: '🌌', 'Black Hole': '🕳️', Eclipse: '🌑', Meteor: '🌠',
  Asteroid: '🪨', Nebula: '✨', Gravity: '🍎',

  // Professions
  Doctor: '🩺', Teacher: '👩‍🏫', Chef: '👨‍🍳', Police: '👮', Farmer: '👨‍🌾',
  Driver: '🚌', Nurse: '💉', Singer: '🎤', Painter: '🎨', Pilot: '👨‍✈️',
  Firefighter: '🚒', Detective: '🕵️', Photographer: '📸', Architect: '📐',
  Dentist: '🦷', Magician: '🎩',

  // Clothing
  Hat: '👒', Shirt: '👕', Shoes: '👟', Socks: '🧦', Jeans: '👖',
  Coat: '🧥', Belt: '🥋', Dress: '👗', Cap: '🧢', Jacket: '🧥',
  Sneakers: '👟', Sunglasses: '🕶️', Hoodie: '🧥', Scarf: '🧣',
  Boots: '🥾', Gloves: '🧤',

  // Music
  Song: '🎵', Guitar: '🎸', Piano: '🎹', Drums: '🥁', Flute: '🎶',
  Bell: '🔔', Dance: '💃', Stage: '🎭', Speaker: '🔊', Violin: '🎻',
  Microphone: '🎤', Trumpet: '🎺', Headphones: '🎧', Saxophone: '🎷',
  Concert: '🎸', Karaoke: '🎤',

  // Vehicles
  Bus: '🚌', Train: '🚂', Car: '🚗', Bike: '🚲', Boat: '⛵',
  Truck: '🚚', Plane: '✈️', Taxi: '🚕', Ship: '🚢', Subway: '🚇',
  Helicopter: '🚁', Scooter: '🛴', Ambulance: '🚑', Ferry: '⛴️',
  Motorcycle: '🏍️', Tractor: '🚜',

  // Holidays
  Christmas: '🎄', Birthday: '🎂', Halloween: '🎃', Easter: '🥚',
  'New Year': '🎆', Wedding: '💍', Picnic: '🧺', Party: '🥳',
  Vacation: '🏖️', Gift: '🎁', Fireworks: '🎆', Carnival: '🎡',
  Thanksgiving: '🦃', Camping: '⛺', Graduation: '🎓', Valentine: '💝',

  // School
  Homework: '📝', Backpack: '🎒', Chalkboard: '🖍️', Exam: '📄',
  Recess: '🛝', Notebook: '📓', Ruler: '📏', Eraser: '🧽',
  Locker: '🗄️', Principal: '🏫', Cafeteria: '🍽️', 'Science Lab': '🔬',

  // Mythology
  Dragon: '🐉', Unicorn: '🦄', Mermaid: '🧜‍♀️', Phoenix: '🔥',
  Vampire: '🧛', Werewolf: '🐺', Ghost: '👻', Genie: '🧞',
  Wizard: '🧙', Giant: '🦶', Pirate: '🏴‍☠️', Ninja: '🥷'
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150" role="img" aria-label="${safeWord}">
  <rect width="220" height="150" rx="20" fill="#1b2244" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>
  <circle cx="110" cy="75" r="48" fill="rgba(255,255,255,0.06)"/>
  <text x="110" y="96" text-anchor="middle" font-size="64" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${icon}</text>
</svg>`;
}

export { WORD_ICONS };
