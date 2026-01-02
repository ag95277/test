export type Suit = '♠' | '♥' | '♣' | '♦' | 'joker';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'small' | 'big';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

export type HandType = 
  | 'single' 
  | 'pair' 
  | 'triple' 
  | 'triple_with_pair'
  | 'straight' 
  | 'straight_flush'
  | 'bomb'
  | 'joker_bomb'
  | 'invalid';

export interface Play {
  cards: Card[];
  type: HandType;
  value: number;
}

export interface Player {
  id: number;
  name: string;
  hand: Card[];
  isAI: boolean;
  finished: boolean;
  team: number;
}

export interface GameState {
  players: Player[];
  currentPlayer: number;
  lastPlay: Play | null;
  consecutivePasses: number;
  gradeCard: Rank;
  selectedCards: Card[];
  gameStarted: boolean;
  gameOver: boolean;
  winner: number | null;
}
