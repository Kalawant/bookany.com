
export enum SeatStatus {
  AVAILABLE = 'AVAILABLE',
  SELECTED = 'SELECTED',
  OCCUPIED = 'OCCUPIED'
}

export interface Movie {
  id: string;
  title: string;
  description: string;
  genre: string[];
  rating: number;
  duration: string;
  posterUrl: string;
  backdropUrl: string;
  releaseDate: string;
  isNowPlaying: boolean;
}

export interface CineEvent {
  id: string;
  title: string;
  description: string;
  category: 'Festival' | 'Standup' | 'Theater' | 'Music';
  rating: number;
  date: string;
  location: string;
  price: number;
  imageUrl: string;
  city: string;
}

export interface Showtime {
  id: string;
  time: string;
  format: '2D' | '3D' | 'IMAX';
  price: number;
}

export interface Cinema {
  id: string;
  name: string;
  location: string;
  showtimes: Showtime[];
}

export interface Booking {
  id: string;
  itemTitle: string;
  venueName: string;
  timeSlot: string;
  seats: string[];
  totalPrice: number;
  date: string;
  type: 'movie' | 'event';
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
