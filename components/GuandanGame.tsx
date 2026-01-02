'use client';

import { useState, useEffect, useCallback } from 'react';
import { GameState, Player, Card as CardType } from '@/types/game';
import { createDeck, shuffleDeck, sortHand, analyzePlay, canBeat, findAIPlay } from '@/utils/cardLogic';
import Card from './Card';

export default function GuandanGame() {
  const [gameState, setGameState] = useState<GameState>({
    players: [
      { id: 0, name: '你', hand: [], isAI: false, finished: false, team: 0 },
      { id: 1, name: 'AI 左', hand: [], isAI: true, finished: false, team: 1 },
      { id: 2, name: 'AI 对家', hand: [], isAI: true, finished: false, team: 0 },
      { id: 3, name: 'AI 右', hand: [], isAI: true, finished: false, team: 1 },
    ],
    currentPlayer: 0,
    lastPlay: null,
    consecutivePasses: 0,
    gradeCard: 'A',
    selectedCards: [],
    gameStarted: false,
    gameOver: false,
    winner: null,
  });

  const [message, setMessage] = useState('点击"开始游戏"开始新一局');
  const [lastPlayedBy, setLastPlayedBy] = useState<number | null>(null);

  const getNextPlayer = useCallback((current: number, players: Player[]): number => {
    let next = (current + 1) % 4;
    while (players[next].finished) {
      next = (next + 1) % 4;
    }
    return next;
  }, []);

  const getPlayTypeName = useCallback((type: string): string => {
    const names: Record<string, string> = {
      single: '单张',
      pair: '对子',
      triple: '三张',
      triple_with_pair: '三带二',
      straight: '顺子',
      straight_flush: '同花顺',
      bomb: '炸弹',
      joker_bomb: '王炸',
    };
    return names[type] || type;
  }, []);

  const makeAIMove = useCallback(() => {
    const currentPlayer = gameState.players[gameState.currentPlayer];
    const aiPlay = findAIPlay(currentPlayer.hand, gameState.lastPlay, gameState.gradeCard);

    if (aiPlay.length === 0) {
      const nextPlayer = getNextPlayer(gameState.currentPlayer, gameState.players);
      const newConsecutivePasses = gameState.consecutivePasses + 1;

      if (newConsecutivePasses >= 3) {
        setMessage(`三家都过牌，轮到 ${gameState.players[nextPlayer].name} 自由出牌`);
        setGameState({
          ...gameState,
          currentPlayer: nextPlayer,
          lastPlay: null,
          consecutivePasses: 0,
        });
        setLastPlayedBy(null);
      } else {
        setMessage(`${currentPlayer.name} 过牌，轮到 ${gameState.players[nextPlayer].name}`);
        setGameState({
          ...gameState,
          currentPlayer: nextPlayer,
          consecutivePasses: newConsecutivePasses,
        });
      }
      return;
    }

    const play = analyzePlay(aiPlay, gameState.gradeCard);
    const newHand = currentPlayer.hand.filter(
      card => !aiPlay.some(played => played.id === card.id)
    );

    const newPlayers = [...gameState.players];
    newPlayers[gameState.currentPlayer] = { 
      ...currentPlayer, 
      hand: newHand,
      finished: newHand.length === 0
    };

    if (newHand.length === 0) {
      setMessage(`${currentPlayer.name} 获胜！`);
      setGameState({
        ...gameState,
        players: newPlayers,
        gameOver: true,
        winner: currentPlayer.id,
        lastPlay: play,
      });
      setLastPlayedBy(gameState.currentPlayer);
      return;
    }

    const nextPlayer = getNextPlayer(gameState.currentPlayer, newPlayers);
    const playTypeName = getPlayTypeName(play.type);
    
    setMessage(`${currentPlayer.name} 出了 ${playTypeName}，轮到 ${gameState.players[nextPlayer].name}`);
    setGameState({
      ...gameState,
      players: newPlayers,
      currentPlayer: nextPlayer,
      lastPlay: play,
      consecutivePasses: 0,
    });
    setLastPlayedBy(gameState.currentPlayer);
  }, [gameState, getNextPlayer, getPlayTypeName]);

  useEffect(() => {
    if (gameState.gameStarted && !gameState.gameOver) {
      const currentPlayer = gameState.players[gameState.currentPlayer];
      if (currentPlayer.isAI && !currentPlayer.finished) {
        const timer = setTimeout(() => {
          makeAIMove();
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [gameState, makeAIMove]);

  const startGame = () => {
    const deck = shuffleDeck(createDeck());
    const players = gameState.players.map((player, index) => ({
      ...player,
      hand: sortHand(deck.slice(index * 27, (index + 1) * 27), gameState.gradeCard),
      finished: false,
    }));

    setGameState({
      ...gameState,
      players,
      currentPlayer: 0,
      lastPlay: null,
      consecutivePasses: 0,
      selectedCards: [],
      gameStarted: true,
      gameOver: false,
      winner: null,
    });
    setMessage('游戏开始！轮到你出牌');
    setLastPlayedBy(null);
  };

  const toggleCardSelection = (card: CardType) => {
    const isSelected = gameState.selectedCards.some(c => c.id === card.id);
    const newSelected = isSelected
      ? gameState.selectedCards.filter(c => c.id !== card.id)
      : [...gameState.selectedCards, card];
    
    setGameState({ ...gameState, selectedCards: newSelected });
  };

  const playCards = () => {
    if (gameState.selectedCards.length === 0) {
      setMessage('请选择要出的牌');
      return;
    }

    const play = analyzePlay(gameState.selectedCards, gameState.gradeCard);
    
    if (play.type === 'invalid') {
      setMessage('无效的牌型，请重新选择');
      return;
    }

    if (!canBeat(play, gameState.lastPlay)) {
      setMessage('你的牌无法压过上家的牌');
      return;
    }

    const currentPlayer = gameState.players[gameState.currentPlayer];
    const newHand = currentPlayer.hand.filter(
      card => !gameState.selectedCards.some(selected => selected.id === card.id)
    );

    const newPlayers = [...gameState.players];
    newPlayers[gameState.currentPlayer] = { 
      ...currentPlayer, 
      hand: newHand,
      finished: newHand.length === 0
    };

    if (newHand.length === 0) {
      setMessage(`${currentPlayer.name} 获胜！`);
      setGameState({
        ...gameState,
        players: newPlayers,
        gameOver: true,
        winner: currentPlayer.id,
        selectedCards: [],
        lastPlay: play,
      });
      setLastPlayedBy(gameState.currentPlayer);
      return;
    }

    const nextPlayer = getNextPlayer(gameState.currentPlayer, newPlayers);
    const playTypeName = getPlayTypeName(play.type);
    
    setMessage(`你出了 ${playTypeName}，轮到 ${gameState.players[nextPlayer].name}`);
    setGameState({
      ...gameState,
      players: newPlayers,
      currentPlayer: nextPlayer,
      lastPlay: play,
      consecutivePasses: 0,
      selectedCards: [],
    });
    setLastPlayedBy(gameState.currentPlayer);
  };

  const pass = () => {
    const nextPlayer = getNextPlayer(gameState.currentPlayer, gameState.players);
    const newConsecutivePasses = gameState.consecutivePasses + 1;

    if (newConsecutivePasses >= 3) {
      setMessage(`三家都过牌，轮到 ${gameState.players[nextPlayer].name} 自由出牌`);
      setGameState({
        ...gameState,
        currentPlayer: nextPlayer,
        lastPlay: null,
        consecutivePasses: 0,
      });
      setLastPlayedBy(null);
    } else {
      setMessage(`你选择过牌，轮到 ${gameState.players[nextPlayer].name}`);
      setGameState({
        ...gameState,
        currentPlayer: nextPlayer,
        consecutivePasses: newConsecutivePasses,
      });
    }
  };

  const humanPlayer = gameState.players[0];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-6xl">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-white mb-2 drop-shadow-lg">掼蛋游戏</h1>
          <p className="text-white/90 text-lg">{message}</p>
        </div>

        {/* Game Board */}
        <div className="relative bg-gradient-to-br from-green-700 to-green-900 rounded-3xl shadow-2xl p-8 border-8 border-amber-700">
          
          {/* Top Player (AI对家) */}
          <div className="absolute top-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center">
            <div className={`
              px-4 py-2 rounded-lg mb-2 
              ${gameState.currentPlayer === 2 ? 'bg-yellow-400 text-gray-900' : 'bg-white/20 text-white'}
              font-bold
            `}>
              {gameState.players[2].name} ({gameState.players[2].hand.length}张)
            </div>
            <div className="flex gap-1">
              {gameState.players[2].hand.slice(0, 10).map((_, i) => (
                <Card key={i} card={{ suit: '♠', rank: 'A', id: `back-${i}` }} faceDown size="small" />
              ))}
            </div>
          </div>

          {/* Left Player (AI左) */}
          <div className="absolute left-8 top-1/2 transform -translate-y-1/2 flex flex-col items-center">
            <div className={`
              px-4 py-2 rounded-lg mb-2 
              ${gameState.currentPlayer === 1 ? 'bg-yellow-400 text-gray-900' : 'bg-white/20 text-white'}
              font-bold
            `}>
              {gameState.players[1].name}
            </div>
            <div className="text-white text-2xl font-bold mb-2">
              {gameState.players[1].hand.length}张
            </div>
            <div className="flex flex-col gap-1">
              {gameState.players[1].hand.slice(0, 8).map((_, i) => (
                <Card key={i} card={{ suit: '♠', rank: 'A', id: `back-${i}` }} faceDown size="small" />
              ))}
            </div>
          </div>

          {/* Right Player (AI右) */}
          <div className="absolute right-8 top-1/2 transform -translate-y-1/2 flex flex-col items-center">
            <div className={`
              px-4 py-2 rounded-lg mb-2 
              ${gameState.currentPlayer === 3 ? 'bg-yellow-400 text-gray-900' : 'bg-white/20 text-white'}
              font-bold
            `}>
              {gameState.players[3].name}
            </div>
            <div className="text-white text-2xl font-bold mb-2">
              {gameState.players[3].hand.length}张
            </div>
            <div className="flex flex-col gap-1">
              {gameState.players[3].hand.slice(0, 8).map((_, i) => (
                <Card key={i} card={{ suit: '♠', rank: 'A', id: `back-${i}` }} faceDown size="small" />
              ))}
            </div>
          </div>

          {/* Center - Last Play */}
          <div className="flex items-center justify-center h-64">
            {gameState.lastPlay && gameState.lastPlay.cards.length > 0 && (
              <div className="flex flex-col items-center">
                <div className="text-white font-bold mb-2">
                  {lastPlayedBy !== null && `${gameState.players[lastPlayedBy].name} 出的牌`}
                </div>
                <div className="flex gap-2">
                  {gameState.lastPlay.cards.map((card) => (
                    <Card key={card.id} card={card} size="medium" />
                  ))}
                </div>
                <div className="text-yellow-300 font-bold mt-2">
                  {getPlayTypeName(gameState.lastPlay.type)}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Player (Human) */}
          <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex flex-col items-center w-full max-w-4xl">
            <div className={`
              px-4 py-2 rounded-lg mb-4 
              ${gameState.currentPlayer === 0 ? 'bg-yellow-400 text-gray-900' : 'bg-white/20 text-white'}
              font-bold
            `}>
              {humanPlayer.name} ({humanPlayer.hand.length}张)
            </div>
            
            {/* Human Player's Hand */}
            <div className="flex gap-2 flex-wrap justify-center mb-4">
              {humanPlayer.hand.map((card) => (
                <Card
                  key={card.id}
                  card={card}
                  onClick={() => gameState.currentPlayer === 0 && !gameState.gameOver && toggleCardSelection(card)}
                  selected={gameState.selectedCards.some(c => c.id === card.id)}
                  size="medium"
                />
              ))}
            </div>

            {/* Control Buttons */}
            <div className="flex gap-4">
              {!gameState.gameStarted || gameState.gameOver ? (
                <button
                  onClick={startGame}
                  className="px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg font-bold text-lg shadow-lg hover:shadow-xl hover:from-green-600 hover:to-emerald-700 transition-all"
                >
                  {gameState.gameOver ? '再来一局' : '开始游戏'}
                </button>
              ) : gameState.currentPlayer === 0 ? (
                <>
                  <button
                    onClick={playCards}
                    disabled={gameState.selectedCards.length === 0}
                    className="px-8 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg font-bold text-lg shadow-lg hover:shadow-xl hover:from-blue-600 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    出牌
                  </button>
                  <button
                    onClick={pass}
                    disabled={!gameState.lastPlay}
                    className="px-8 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-lg font-bold text-lg shadow-lg hover:shadow-xl hover:from-gray-600 hover:to-gray-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    过牌
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Game Rules */}
        <div className="mt-8 bg-white/10 backdrop-blur-sm rounded-lg p-6 text-white">
          <h2 className="text-xl font-bold mb-3">游戏规则</h2>
          <ul className="space-y-2 text-sm">
            <li>• 使用两副扑克牌（108张），每人27张</li>
            <li>• 牌型：单张、对子、三张、三带二、顺子（5张起）、同花顺、炸弹（4张起）、王炸</li>
            <li>• 炸弹可以压任何非炸弹牌型，王炸最大</li>
            <li>• 三家都过牌后，最后出牌的玩家可以自由出牌</li>
            <li>• 最先出完手中所有牌的玩家获胜</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
