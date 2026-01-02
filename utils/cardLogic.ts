import { Card, Rank, Suit, Play } from '@/types/game';

const SUITS: Suit[] = ['♠', '♥', '♣', '♦'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createDeck(): Card[] {
  const deck: Card[] = [];
  let id = 0;
  
  // Create two standard decks
  for (let deckNum = 0; deckNum < 2; deckNum++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({ suit, rank, id: `${id++}` });
      }
    }
    // Add jokers
    deck.push({ suit: 'joker', rank: 'small', id: `${id++}` });
    deck.push({ suit: 'joker', rank: 'big', id: `${id++}` });
  }
  
  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getCardValue(card: Card, gradeCard: Rank): number {
  if (card.suit === 'joker') {
    return card.rank === 'small' ? 14 : 15;
  }
  
  if (card.rank === gradeCard) {
    return 13;
  }
  
  const rankOrder: Rank[] = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
  const index = rankOrder.indexOf(card.rank);
  return index >= 0 ? index : 0;
}

export function sortHand(hand: Card[], gradeCard: Rank): Card[] {
  return [...hand].sort((a, b) => {
    const valueA = getCardValue(a, gradeCard);
    const valueB = getCardValue(b, gradeCard);
    if (valueA !== valueB) return valueA - valueB;
    
    const suitOrder = ['♣', '♦', '♥', '♠', 'joker'];
    return suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit);
  });
}

export function analyzePlay(cards: Card[], gradeCard: Rank): Play {
  if (cards.length === 0) {
    return { cards: [], type: 'invalid', value: 0 };
  }

  const sortedCards = cards.sort((a, b) => getCardValue(a, gradeCard) - getCardValue(b, gradeCard));
  const values = sortedCards.map(c => getCardValue(c, gradeCard));

  // Check for joker bomb (all 4 jokers)
  if (cards.length === 4 && cards.every(c => c.suit === 'joker')) {
    return { cards, type: 'joker_bomb', value: 1000 };
  }

  // Check for bomb (4 or more of same rank)
  const rankCounts = new Map<number, number>();
  values.forEach(v => rankCounts.set(v, (rankCounts.get(v) || 0) + 1));
  
  for (const [value, count] of rankCounts) {
    if (count >= 4) {
      return { cards, type: 'bomb', value: 100 + value + count * 10 };
    }
  }

  // Single card
  if (cards.length === 1) {
    return { cards, type: 'single', value: values[0] };
  }

  // Pair
  if (cards.length === 2 && values[0] === values[1]) {
    return { cards, type: 'pair', value: values[0] };
  }

  // Triple
  if (cards.length === 3 && values[0] === values[1] && values[1] === values[2]) {
    return { cards, type: 'triple', value: values[0] };
  }

  // Triple with pair (3+2)
  if (cards.length === 5) {
    const counts = Array.from(rankCounts.values());
    if (counts.includes(3) && counts.includes(2)) {
      const tripleValue = Array.from(rankCounts.entries()).find(([, c]) => c === 3)?.[0] || 0;
      return { cards, type: 'triple_with_pair', value: tripleValue };
    }
  }

  // Straight (5+ consecutive cards)
  if (cards.length >= 5 && isConsecutive(values)) {
    const allSameSuit = cards.every(c => c.suit === cards[0].suit);
    return {
      cards,
      type: allSameSuit ? 'straight_flush' : 'straight',
      value: values[values.length - 1]
    };
  }

  return { cards, type: 'invalid', value: 0 };
}

function isConsecutive(values: number[]): boolean {
  if (values.length < 5) return false;
  for (let i = 1; i < values.length; i++) {
    if (values[i] !== values[i - 1] + 1) return false;
  }
  return true;
}

export function canBeat(newPlay: Play, lastPlay: Play | null): boolean {
  if (!lastPlay) return true;
  if (newPlay.type === 'invalid') return false;

  // Joker bomb beats everything
  if (newPlay.type === 'joker_bomb') return true;
  if (lastPlay.type === 'joker_bomb') return false;

  // Bomb beats non-bomb
  if (newPlay.type === 'bomb' && lastPlay.type !== 'bomb') return true;
  if (lastPlay.type === 'bomb' && newPlay.type !== 'bomb') return false;

  // Same type comparison
  if (newPlay.type === lastPlay.type) {
    if (newPlay.cards.length !== lastPlay.cards.length) return false;
    return newPlay.value > lastPlay.value;
  }

  // Straight flush beats straight
  if (newPlay.type === 'straight_flush' && lastPlay.type === 'straight') {
    if (newPlay.cards.length === lastPlay.cards.length) return true;
  }

  return false;
}

export function findAIPlay(hand: Card[], lastPlay: Play | null, gradeCard: Rank): Card[] {
  if (!lastPlay) {
    // Lead with smallest single card
    const sorted = sortHand(hand, gradeCard);
    return [sorted[0]];
  }

  // Try to find a valid play that beats the last play
  const sorted = sortHand(hand, gradeCard);

  // Try to match the play type
  switch (lastPlay.type) {
    case 'single':
      for (const card of sorted) {
        const play = analyzePlay([card], gradeCard);
        if (canBeat(play, lastPlay)) return [card];
      }
      break;

    case 'pair':
      for (let i = 0; i < sorted.length - 1; i++) {
        const cards = [sorted[i], sorted[i + 1]];
        const play = analyzePlay(cards, gradeCard);
        if (play.type === 'pair' && canBeat(play, lastPlay)) return cards;
      }
      break;

    case 'triple':
      for (let i = 0; i < sorted.length - 2; i++) {
        const cards = [sorted[i], sorted[i + 1], sorted[i + 2]];
        const play = analyzePlay(cards, gradeCard);
        if (play.type === 'triple' && canBeat(play, lastPlay)) return cards;
      }
      break;
  }

  // Try to use a bomb
  const rankGroups = new Map<number, Card[]>();
  sorted.forEach(card => {
    const value = getCardValue(card, gradeCard);
    if (!rankGroups.has(value)) rankGroups.set(value, []);
    rankGroups.get(value)!.push(card);
  });

  for (const cards of rankGroups.values()) {
    if (cards.length >= 4) {
      const play = analyzePlay(cards, gradeCard);
      if (canBeat(play, lastPlay)) return cards;
    }
  }

  // Can't beat, pass
  return [];
}
