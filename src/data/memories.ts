export type MemoryId =
  | 'miata'
  | 'coffee'
  | 'daisies'
  | 'champy'
  | 'rubiks'
  | 'cards'
  | 'pingpong'
  | 'takoyaki'
  | 'photo';

export type InspectMemoryId = 'coffee' | 'rubiks' | 'cards' | 'pingpong' | 'takoyaki';
export type PhotoMemoryId = 'miata' | 'champy' | 'photo';
export type PropId = MemoryId | 'vinyl' | 'cake';
export type LightingMode = 'day' | 'twilight';
export type FinaleStage = 'locked' | 'ready' | 'wishing' | 'extinguished' | 'letter';

export interface MemoryItem {
  id: MemoryId;
  navLabel: string;
  title: string;
  interactionType: 'photo-letter' | 'inspect-3d' | 'bouquet-stage';
  image?: string;
  photoClassName?: string;
  placeholderTint: string;
  message: string;
  cardBack: string;
  position: [number, number, number];
  target: [number, number, number];
  cameraPos: [number, number, number];
  inspectTarget?: [number, number, number];
  inspectDistance?: number;
}

export interface PropCameraSpec {
  id: PropId;
  navLabel: string;
  position: [number, number, number];
  target: [number, number, number];
  cameraPos: [number, number, number];
}

export const TOTAL_MEMORIES = 9;

export const MEMORIES: MemoryItem[] = [
  {
    id: 'miata',
    navLabel: 'Miata',
    title: 'The 1990 Red Miata',
    interactionType: 'photo-letter',
    image: '/assets/aistudio/image_1ee8b9f6.png',
    placeholderTint: '#EAD6D1',
    message:
      "You've loved this car ever since I met you. Specifically the 1990 red one, to the point that you even put Miata in your CODM IGN. Whenever I see one with the headlights that pop up, you're always the first person I think of. Hopefully someday we get to see one in real life, or even drive one together.",
    cardBack: 'Our future dream car.',
    position: [2.24, 0, 0.68],
    target: [2.24, 0.25, 0.68],
    cameraPos: [1.3, 0.92, 2.28],
  },
  {
    id: 'coffee',
    navLabel: 'Coffee',
    title: 'Caramel Macchiato & Salted Caramel',
    interactionType: 'inspect-3d',
    placeholderTint: '#E8DDD0',
    message:
      "Before I met you, I didn't even drink iced coffee. Then we started going out for coffee all the time, and it was always your favorite iced caramel macchiato or salted caramel. Somehow I ended up loving iced coffee too, and honestly, those coffee dates are where I realized how much I love you.",
    cardBack: 'My favorite coffee date, always.',
    position: [-2.52, 0, -0.74],
    target: [-2.22, 0.25, -0.5],
    cameraPos: [-1.32, 0.92, 0.95],
    inspectTarget: [-2.12, 0.23, -0.6],
    inspectDistance: 1.05,
  },
  {
    id: 'daisies',
    navLabel: 'Daisies',
    title: 'Daisies',
    interactionType: 'bouquet-stage',
    placeholderTint: '#ECEAD8',
    message:
      "I know there's no complicated reason behind it, you just love daisies because they're cute. Honestly that fits you so well because they're simple, bright, and always make you smile. Here's a little bouquet that will never wilt.",
    cardBack: 'Simple and cute, just like you.',
    position: [-2.52, 0, 0.92],
    target: [-2.52, 0.48, 0.92],
    cameraPos: [-1.55, 1.12, 2.38],
  },
  {
    id: 'champy',
    navLabel: 'Champy',
    title: 'Champy',
    interactionType: 'photo-letter',
    image: '/assets/aistudio/image_e1282860.png',
    photoClassName: 'object-[50%_62%]',
    placeholderTint: '#D8E3E8',
    message:
      "Giving you Champy is still one of my favorite things I've ever done. Seeing how much you adore him and treat him like your own baby always makes me smile. He's really lucky to have you as his mom.",
    cardBack: 'Our little boss in his jelly blue collar.',
    position: [2.34, 0, -0.8],
    target: [2.34, 0.4, -0.8],
    cameraPos: [1.4, 0.96, 0.92],
  },
  {
    id: 'rubiks',
    navLabel: "Rubik's",
    title: "Rubik's Cube",
    interactionType: 'inspect-3d',
    placeholderTint: '#E6DFD5',
    message:
      "You love solving Rubik's cubes, and you even took the time to teach me how to solve one. Honestly, sitting down and learning it from you is still one of my favorite memories with you.",
    cardBack: 'My favorite teacher.',
    position: [-1.02, 0, 1.08],
    target: [-1.02, 0.19, 1.08],
    cameraPos: [-0.42, 0.86, 2.32],
    inspectTarget: [-1.02, 0.18, 1.08],
    inspectDistance: 0.98,
  },
  {
    id: 'cards',
    navLabel: 'Cards',
    title: 'Uno, Monopoly Deal & Pusoy Dos',
    interactionType: 'inspect-3d',
    placeholderTint: '#E8DCD6',
    message:
      "I really wasn't into playing card games back then, whether it was Uno, Monopoly Deal, or Pusoy Dos. You patiently taught me how to play all of them, and now our card games together are some of the best moments I have with you.",
    cardBack: 'Always ready for one more round.',
    position: [1.22, 0, -0.96],
    target: [1.22, 0.16, -0.96],
    cameraPos: [0.68, 0.9, 0.52],
    inspectTarget: [1.22, 0.14, -0.96],
    inspectDistance: 1.08,
  },
  {
    id: 'pingpong',
    navLabel: 'Ping Pong',
    title: 'Table Tennis',
    interactionType: 'inspect-3d',
    placeholderTint: '#EEDBD4',
    message:
      'Table tennis is your favorite sport, and you are always so good at it. I love cheering for you and supporting you in every game you play. I am always so proud of you, beb.',
    cardBack: 'Always your number one fan.',
    position: [1.06, 0, 1.02],
    target: [1.06, 0.24, 1.02],
    cameraPos: [0.46, 0.96, 2.34],
    inspectTarget: [1.06, 0.24, 1.02],
    inspectDistance: 1.02,
  },
  {
    id: 'takoyaki',
    navLabel: 'Takoyaki',
    title: 'Takoyaki',
    interactionType: 'inspect-3d',
    placeholderTint: '#EFE2CE',
    message:
      'You always love eating takoyaki, especially a 4 piece order. We always try every takoyaki shop around Sipocot whenever we get the chance. You were also the one who introduced it to me, and I ended up loving it too. You really love takoyaki, and eating it together with you is always the best part.',
    cardBack: 'Next takoyaki date is on me.',
    position: [-1.74, 0, 0.22],
    target: [-1.74, 0.16, 0.22],
    cameraPos: [-0.95, 0.88, 1.54],
    inspectTarget: [-1.74, 0.14, 0.22],
    inspectDistance: 0.96,
  },
  {
    id: 'photo',
    navLabel: 'Us',
    title: 'Us',
    interactionType: 'photo-letter',
    image: '/assets/aistudio/image_ea3be78b.png',
    placeholderTint: '#EFE3DC',
    message:
      "Happy 22nd birthday, beb. Out of everything on this table, you're still my favorite part of every single day. Thank you for all the laughs, the little moments, and just being you. I'm so lucky to have you.",
    cardBack: 'December 15. Happy 22nd, beb. I love you always.',
    position: [0.0, 0, -1.24],
    target: [0.0, 0.55, -1.24],
    cameraPos: [0.0, 0.85, 0.62],
  },
];

export const MEMORY_MAP: Record<MemoryId, MemoryItem> = MEMORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MemoryId, MemoryItem>,
);

export const VINYL_SPEC: PropCameraSpec = {
  id: 'vinyl',
  navLabel: 'Music',
  position: [-1.28, 0, -1.06],
  target: [-1.28, 0.34, -1.06],
  cameraPos: [-0.62, 1.15, 0.66],
};

export const CAKE_SPEC: PropCameraSpec = {
  id: 'cake',
  navLabel: 'Cake',
  position: [0.0, 0, 0.48],
  target: [0.0, 0.45, 0.48],
  cameraPos: [0.0, 1.08, 2.34],
};

export const OVERVIEW_CAMERA = {
  target: [0, 0.24, 0] as [number, number, number],
  desktopPos: [0, 4.15, 6.72] as [number, number, number],
  mobilePos: [0, 6.65, 10.65] as [number, number, number],
  introDesktopPos: [0, 5.45, 8.15] as [number, number, number],
  introMobilePos: [0, 8.0, 12.15] as [number, number, number],
};

export const PROP_FOCUS_MAP: Record<PropId, { target: [number, number, number]; cameraPos: [number, number, number] }> = {
  miata: { target: MEMORY_MAP.miata.target, cameraPos: MEMORY_MAP.miata.cameraPos },
  coffee: { target: MEMORY_MAP.coffee.target, cameraPos: MEMORY_MAP.coffee.cameraPos },
  daisies: { target: MEMORY_MAP.daisies.target, cameraPos: MEMORY_MAP.daisies.cameraPos },
  champy: { target: MEMORY_MAP.champy.target, cameraPos: MEMORY_MAP.champy.cameraPos },
  rubiks: { target: MEMORY_MAP.rubiks.target, cameraPos: MEMORY_MAP.rubiks.cameraPos },
  cards: { target: MEMORY_MAP.cards.target, cameraPos: MEMORY_MAP.cards.cameraPos },
  pingpong: { target: MEMORY_MAP.pingpong.target, cameraPos: MEMORY_MAP.pingpong.cameraPos },
  takoyaki: { target: MEMORY_MAP.takoyaki.target, cameraPos: MEMORY_MAP.takoyaki.cameraPos },
  photo: { target: MEMORY_MAP.photo.target, cameraPos: MEMORY_MAP.photo.cameraPos },
  vinyl: { target: VINYL_SPEC.target, cameraPos: VINYL_SPEC.cameraPos },
  cake: { target: CAKE_SPEC.target, cameraPos: CAKE_SPEC.cameraPos },
};

export const FINALE_LETTER = {
  title: 'Happy 22nd Birthday, Beb',
  paragraphs: [
    'Make a wish, beb.',
    'I wanted to make this little space for you because I love paying attention to all the things that make you happy.',
    "I'm so proud of you and everything you've achieved so far. I'm really grateful that I met you. You're genuinely the best person I know.",
    "I love you so much, beb. I love all of you, including every single thing you love. Happy 22nd birthday, and here's to many more together.",
  ],
  postscript: 'December 15 · Always yours.',
};

export function isMemoryId(id: PropId): id is MemoryId {
  return (
    id === 'miata' ||
    id === 'coffee' ||
    id === 'daisies' ||
    id === 'champy' ||
    id === 'rubiks' ||
    id === 'cards' ||
    id === 'pingpong' ||
    id === 'takoyaki' ||
    id === 'photo'
  );
}

export function isInspectMemoryId(id: PropId): id is InspectMemoryId {
  return id === 'coffee' || id === 'rubiks' || id === 'cards' || id === 'pingpong' || id === 'takoyaki';
}
