export interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  src: string;
  vinylColor: string;
}

export const PLAYLIST: PlaylistTrack[] = [
  {
    id: 'intertwine',
    title: 'Intertwine',
    artist: 'The Ridleys and Over October',
    src: '/assets/aistudio/intertwine_1e3408aa.mp3',
    vinylColor: '#C86D5C',
  },
  {
    id: 'milkyway',
    title: 'Milkyway',
    artist: 'The Ridleys',
    src: '/assets/aistudio/milkyway_ad09966c.mp3',
    vinylColor: '#5B6C8F',
  },
  {
    id: 'peppermint-mocha',
    title: 'Peppermint Mocha',
    artist: 'Loop',
    src: '/assets/aistudio/peppermintmocha_1d103560.mp3',
    vinylColor: '#7A9A7E',
  },
];
