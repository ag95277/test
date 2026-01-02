import { Card as CardType } from '@/types/game';

interface CardProps {
  card: CardType;
  onClick?: () => void;
  selected?: boolean;
  size?: 'small' | 'medium' | 'large';
  faceDown?: boolean;
}

export default function Card({ card, onClick, selected = false, size = 'medium', faceDown = false }: CardProps) {
  const sizeClasses = {
    small: 'w-12 h-16 text-xs',
    medium: 'w-16 h-24 text-sm',
    large: 'w-20 h-28 text-base'
  };

  const isRed = card.suit === '♥' || card.suit === '♦';
  const color = isRed ? 'text-red-600' : 'text-gray-900';

  if (faceDown) {
    return (
      <div
        className={`
          ${sizeClasses[size]}
          bg-gradient-to-br from-blue-600 to-blue-800
          rounded-lg border-2 border-blue-900
          flex items-center justify-center
          cursor-pointer
          shadow-lg
          hover:shadow-xl
          transition-all
          relative
        `}
        onClick={onClick}
      >
        <div className="absolute inset-0 flex items-center justify-center opacity-30">
          <div className="grid grid-cols-3 gap-1 p-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="w-1 h-1 bg-white rounded-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`
        ${sizeClasses[size]}
        ${selected ? 'transform -translate-y-4 shadow-2xl ring-4 ring-yellow-400' : 'shadow-lg'}
        bg-white
        rounded-lg
        border-2
        border-gray-300
        flex
        flex-col
        items-center
        justify-between
        cursor-pointer
        hover:shadow-xl
        transition-all
        duration-200
        relative
        p-1
      `}
      onClick={onClick}
    >
      <div className={`${color} font-bold flex items-center gap-0.5`}>
        <span>{card.rank}</span>
        {card.suit !== 'joker' && <span className="text-lg">{card.suit}</span>}
      </div>
      
      <div className={`${color} text-2xl`}>
        {card.suit === 'joker' ? (
          <span className={card.rank === 'big' ? 'text-red-600' : 'text-gray-900'}>
            🃏
          </span>
        ) : (
          <span>{card.suit}</span>
        )}
      </div>
      
      <div className={`${color} font-bold flex items-center gap-0.5 transform rotate-180`}>
        <span>{card.rank}</span>
        {card.suit !== 'joker' && <span className="text-lg">{card.suit}</span>}
      </div>
    </div>
  );
}
