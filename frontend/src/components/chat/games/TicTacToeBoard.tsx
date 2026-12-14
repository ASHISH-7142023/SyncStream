import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useSocket } from '../../../context/SocketContext';

interface TicTacToeBoardProps {
  roomId: string;
  messageId: string;
  gameData: {
    gameType: string;
    board: (string | null)[];
    player1Id?: string;
    player1Name?: string;
    player2Id?: string;
    player2Name?: string;
    currentTurnId?: string;
    winnerId?: string;
    isGameOver?: boolean;
    gameOver?: boolean;
  };
}

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

/**
 * Interactive real-time TicTacToe board synced via WebSockets.
 */
export const TicTacToeBoard: React.FC<TicTacToeBoardProps> = ({ roomId, messageId, gameData }) => {
  const { user } = useAuth();
  const { sendGameMove, sendMessage } = useSocket();
  const [vsBot, setVsBot] = useState(false);

  const isPlayer1 = user?.id === gameData.player1Id;
  const isPlayer2 = user?.id === gameData.player2Id;
  const isPlaying = isPlayer1 || isPlayer2;
  const isBotGame = gameData.player2Id === 'SYNCBOT' || vsBot;
  const isGameOver = Boolean(gameData.isGameOver ?? gameData.gameOver ?? gameData.winnerId);
  const canJoinAsPlayer2 = !gameData.player2Id && Boolean(gameData.player1Id) && !isPlayer1;
  const isMyTurn =
    !isGameOver &&
    (gameData.currentTurnId === user?.id ||
      canJoinAsPlayer2 ||
      (isPlayer1 && !gameData.currentTurnId && (!gameData.player2Id || isBotGame)) ||
      (!gameData.player1Id && !gameData.player2Id));

  const winningLine = React.useMemo(() => {
    for (const [a, b, c] of WIN_LINES) {
      if (gameData.board[a] && gameData.board[a] === gameData.board[b] && gameData.board[a] === gameData.board[c]) {
        return [a, b, c];
      }
    }
    return [];
  }, [gameData.board]);

  const handleCellClick = (index: number) => {
    if (isGameOver || gameData.board[index] !== null || !user?.id) return;
    if (!messageId || messageId === '-1') return;

    if (canJoinAsPlayer2 || isMyTurn) {
      sendGameMove(roomId, messageId, index, isBotGame);
    }
  };

  const handlePlayAgain = () => {
    if (!user) return;
    sendMessage(
      roomId,
      '🎮 Started a rematch of Tic-Tac-Toe!',
      Math.random().toString(36).substring(2, 15),
      undefined,
      undefined,
      false,
      {
        gameType: 'TICTACTOE',
        board: Array(9).fill(null),
        player1Id: user.id,
        player1Name: user.username,
        ...(isBotGame ? { player2Id: 'SYNCBOT', player2Name: 'SyncBot 🤖' } : {}),
        currentTurnId: user.id,
        isGameOver: false,
      }
    );
  };

  const renderStatus = () => {
    if (isGameOver) {
      if (gameData.winnerId === 'DRAW') return "It's a Draw! 🤝";
      if (gameData.winnerId === 'SYNCBOT') return 'SyncBot 🤖 Won!';
      if (!gameData.winnerId && winningLine.length > 0) {
        return gameData.board[winningLine[0]] === 'O' && isBotGame ? 'SyncBot 🤖 Won!' : 'Game Over!';
      }
      return gameData.winnerId === user?.id
        ? 'You Won! 🎉'
        : `${gameData.winnerId === gameData.player1Id ? gameData.player1Name : gameData.player2Name} Won!`;
    }

    if (!gameData.player1Id) return 'Waiting for Player 1...';
    if (!gameData.player2Id) {
      if (vsBot) return 'Your turn vs SyncBot 🤖';
      return isPlayer1 ? 'Waiting for opponent...' : 'Click a square to join!';
    }

    if (isMyTurn) return 'Your turn!';
    return `Waiting for ${gameData.currentTurnId === gameData.player1Id ? gameData.player1Name : gameData.player2Name}...`;
  };

  const isCellDisabled = (cell: string | null) => {
    if (isGameOver || cell !== null || !messageId || messageId === '-1') return true;
    if (canJoinAsPlayer2) return false;
    if (isPlayer1 && !gameData.player2Id && !isMyTurn) return true;
    if (isPlaying && !isMyTurn) return true;
    if (!isPlaying && Boolean(gameData.player1Id && gameData.player2Id)) return true;
    return false;
  };

  return (
    <div className="bg-[#1f2233] border border-white/10 rounded-2xl p-5 mt-1 min-w-[300px] max-w-sm w-full relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2 text-[#a78bfa] text-xs font-semibold uppercase tracking-wider">
          <i className="fa-solid fa-gamepad"></i>
          Tic-Tac-Toe
        </div>
        <div className={`text-xs font-medium px-2.5 py-1 rounded-md ${isMyTurn && !isGameOver ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-gray-300'}`}>
          {renderStatus()}
        </div>
      </div>

      {/* Solo / Bot toggle when waiting for a second player */}
      {isPlayer1 && !gameData.player2Id && !isGameOver && (
        <div className="mb-3 flex items-center justify-between gap-2 bg-black/25 border border-white/10 rounded-xl px-3 py-2">
          <span className="text-[11px] text-gray-300">No opponent nearby?</span>
          <button
            type="button"
            onClick={() => setVsBot((prev) => !prev)}
            className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
              vsBot ? 'bg-[#8b5cf6] text-white' : 'bg-white/10 hover:bg-white/20 text-[#a78bfa]'
            }`}
          >
            {vsBot ? '🤖 SyncBot Active' : 'Play vs SyncBot 🤖'}
          </button>
        </div>
      )}

      {/* Players */}
      <div className="flex justify-between items-center mb-4 text-sm px-2">
        <div className={`flex flex-col items-center ${isPlayer1 ? 'text-[#a78bfa] font-bold' : 'text-gray-400'}`}>
          <span className="text-xl mb-1">❌</span>
          {gameData.player1Name || 'Waiting...'}
        </div>
        <div className="text-gray-600 font-bold text-lg">VS</div>
        <div className={`flex flex-col items-center ${isPlayer2 || isBotGame ? 'text-blue-400 font-bold' : 'text-gray-400'}`}>
          <span className="text-xl mb-1">⭕</span>
          {gameData.player2Name || (vsBot ? 'SyncBot 🤖' : 'Open Spot')}
        </div>
      </div>

      {/* Board */}
      <div className="grid grid-cols-3 gap-2 w-full aspect-square bg-black/30 p-2 rounded-xl">
        {gameData.board.map((cell, idx) => {
          const isWinCell = winningLine.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCellClick(idx)}
              disabled={isCellDisabled(cell)}
              className={`flex items-center justify-center text-4xl rounded-lg transition-all duration-200 active:scale-95 disabled:active:scale-100 disabled:cursor-not-allowed
                ${isWinCell ? 'bg-green-500/20 ring-2 ring-green-400/60' : 'bg-white/5 hover:bg-white/10 disabled:hover:bg-white/5'}
                ${cell === 'X' ? 'text-[#8b5cf6]' : cell === 'O' ? 'text-blue-400' : ''}
                ${!isCellDisabled(cell) ? 'cursor-pointer hover:shadow-[inset_0_0_15px_rgba(139,92,246,0.2)]' : ''}
              `}
            >
              {cell === 'X' ? '❌' : cell === 'O' ? '⭕' : ''}
            </button>
          );
        })}
      </div>

      {isGameOver && (
        <button
          type="button"
          onClick={handlePlayAgain}
          className="mt-4 w-full py-2 rounded-xl bg-[#8b5cf6] hover:bg-[#7c3aed] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
        >
          <i className="fa-solid fa-rotate-right"></i>
          Play Again
        </button>
      )}
    </div>
  );
};

