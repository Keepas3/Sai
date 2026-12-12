export interface Track {
  rank: number;
  title: string;
  artist: string;
  embedSrc: string;
  cover?: string;
}

export interface Playlist {
  title: string;
  cover?: string;
  kind: string;
  embedSrc: string;
  height: number;
}

export interface Topic {
  name: string;
  description?: string;
  numeral: string;
  playlists: Playlist[];
}
