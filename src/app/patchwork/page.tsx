'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameState, PlayerId } from '@/lib/patchwork/types';
import {
  initGame, applyPass, applyBuyPatch, applyPlacement,
  getAvailablePatchIndices, getScore, getEmptySquares,
} from '@/lib/patchwork/gameEngine';
import { computeAIMove, findBestAIPlacement } from '@/lib/patchwork/aiEngine';
import QuiltBoardDisplay from './components/QuiltBoardDisplay';
import PatchDisplay from './components/PatchDisplay';
import TimeTrack from './components/TimeTrack';

const AI_PLAYER: PlayerId = 1;
const HUMAN_PLAYER: PlayerId = 0;

export default function PatchworkGame() {
  const [state, setState] = useState<GameState | null>(null);
  const [hoverRow, setHoverRow] = useState<number>(0);
  const [hoverCol, setHoverCol] = useState<number>(0);
  const [aiMessage, setAiMessage] = useState('');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  // Start game
  useEffect(() => { setState(initGame()); }, []);

  // Auto-scroll log
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [state?.log]);

  // AI turn logic
  const doAiTurn = useCallback(async (currentState: GameState) => {
    if (currentState.gamePhase === 'gameover') return;
    if (currentState.currentPlayer !== AI_PLAYER) return;
    const aiIsPlacing = currentState.gamePhase === 'placing' && (
      currentState.specialPatchAvailable === AI_PLAYER || currentState.placingPlayer === AI_PLAYER
    );
    if (aiIsPlacing) {
      // AI needs to place its patch
      const placement = findBestAIPlacement(currentState);
      if (placement) {
        await new Promise(r => setTimeout(r, 600));
        setState(prev => {
          if (!prev) return prev;
          const newState = { ...prev, pendingRotation: placement.rotation, pendingFlipped: placement.flipped };
          return applyPlacement(newState, placement.row, placement.col) || prev;
        });
      }
      return;
    }

    setIsAiThinking(true);
    await new Promise(r => setTimeout(r, 800));

    const move = computeAIMove(currentState);
    setAiMessage(move.reasoning);

    // Try to get Claude commentary
    try {
      const availableIndices = getAvailablePatchIndices(currentState);
      const availablePatches = availableIndices.map(idx => {
        const p = currentState.patches[idx];
        return { cost: p.cost, time: p.time, buttons: p.buttons, cells: p.shape.length };
      });
      const res = await fetch('/api/patchwork-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameState: { decision: move.type === 'pass' ? 'pass' : `buy patch option ${(move.patchIndex ?? 0) + 1}` },
          availablePatches,
          playerButtons: currentState.players[AI_PLAYER].buttons,
          opponentButtons: currentState.players[HUMAN_PLAYER].buttons,
          playerTime: currentState.players[AI_PLAYER].timePosition,
          opponentTime: currentState.players[HUMAN_PLAYER].timePosition,
          playerIncome: currentState.players[AI_PLAYER].buttonIncome,
          emptySquares: getEmptySquares(currentState.players[AI_PLAYER]),
        }),
      });
      const data = await res.json();
      if (data.commentary) setAiMessage(data.commentary);
    } catch {}

    setIsAiThinking(false);

    if (move.type === 'pass') {
      setState(prev => {
        if (!prev || prev.currentPlayer !== AI_PLAYER) return prev;
        return applyPass(prev);
      });
    } else if (move.type === 'buy' && move.patchIndex !== undefined && move.placement) {
      const availableIndices = getAvailablePatchIndices(currentState);
      const patchCircleIndex = availableIndices[move.patchIndex];
      setState(prev => {
        if (!prev || prev.currentPlayer !== AI_PLAYER) return prev;
        const afterBuy = applyBuyPatch(prev, patchCircleIndex);
        if (!afterBuy) return prev;
        // AI needs to place — trigger placement phase
        const p = move.placement!;
        const withRotation = { ...afterBuy, pendingRotation: p.rotation, pendingFlipped: p.flipped };
        return applyPlacement(withRotation, p.row, p.col) || afterBuy;
      });
    }
  }, []);

  // Trigger AI turn when it's AI's turn
  useEffect(() => {
    if (!state) return;
    if (state.gamePhase === 'gameover') return;
    if (state.currentPlayer === AI_PLAYER && !isAiThinking) {
      doAiTurn(state);
    }
    // If we're in placing phase and AI needs to place
    const aiNeedsToPlace = state.gamePhase === 'placing' && (
      state.specialPatchAvailable === AI_PLAYER || state.placingPlayer === AI_PLAYER
    );
    if (aiNeedsToPlace && !isAiThinking) {
      doAiTurn(state);
    }
  }, [state, isAiThinking, doAiTurn]);

  if (!state) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  const isHumanTurn = state.currentPlayer === HUMAN_PLAYER && state.gamePhase === 'playing';
  const isHumanPlacing = state.gamePhase === 'placing' && (
    state.specialPatchAvailable === HUMAN_PLAYER ||
    (state.specialPatchAvailable === null && state.currentPlayer === AI_PLAYER) // human just bought
  );

  const placingPlayer: PlayerId | null = state.specialPatchAvailable !== null
    ? state.specialPatchAvailable
    : state.placingPlayer;

  const humanIsPlacing = state.gamePhase === 'placing' && placingPlayer === HUMAN_PLAYER;

  const availableIndices = getAvailablePatchIndices(state);
  const humanPlayer = state.players[HUMAN_PLAYER];
  const aiPlayer = state.players[AI_PLAYER];

  const handlePatchSelect = (idx: number) => {
    if (!isHumanTurn) return;
    const circleIdx = availableIndices[idx];
    const patch = state.patches[circleIdx];
    if (humanPlayer.buttons < patch.cost) return;
    setState(prev => {
      if (!prev) return prev;
      return applyBuyPatch(prev, circleIdx);
    });
  };

  const handleCellClick = (row: number, col: number) => {
    if (!humanIsPlacing || !state.pendingPatch) return;
    setState(prev => {
      if (!prev) return prev;
      return applyPlacement(prev, row, col) || prev;
    });
  };

  const handlePass = () => {
    if (!isHumanTurn) return;
    setState(prev => prev ? applyPass(prev) : prev);
  };

  const handleRotate = () => {
    setState(prev => prev ? { ...prev, pendingRotation: (prev.pendingRotation + 1) % 4 } : prev);
  };

  const handleFlip = () => {
    setState(prev => prev ? { ...prev, pendingFlipped: !prev.pendingFlipped } : prev);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-amber-800 dark:text-amber-400 font-serif">
            🧵 Patchwork
          </h1>
          <button
            onClick={() => setState(initGame())}
            className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm font-medium transition-colors"
          >
            New Game
          </button>
        </div>

        {/* Time Track */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow mb-4">
          <div className="text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wide">Time Track</div>
          <TimeTrack positions={[humanPlayer.timePosition, aiPlayer.timePosition]} />
        </div>

        {/* Game Over Banner */}
        <AnimatePresence>
          {state.gamePhase === 'gameover' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-amber-100 dark:bg-amber-900 border-2 border-amber-500 rounded-xl p-6 text-center mb-4 shadow-lg"
            >
              <div className="text-4xl mb-2">
                {state.winner === HUMAN_PLAYER ? '🎉' : state.winner === AI_PLAYER ? '🤖' : '🤝'}
              </div>
              <h2 className="text-2xl font-bold text-amber-800 dark:text-amber-300">
                {state.winner === HUMAN_PLAYER ? 'You Win!' :
                 state.winner === AI_PLAYER ? 'AI Wins!' : "It's a Tie!"}
              </h2>
              <div className="flex justify-center gap-8 mt-3 text-sm text-gray-700 dark:text-gray-300">
                <div>You: <strong>{getScore(humanPlayer)}</strong> pts
                  <span className="text-gray-500 ml-1">({humanPlayer.buttons}🪙 -{2 * getEmptySquares(humanPlayer)}pts)</span>
                </div>
                <div>AI: <strong>{getScore(aiPlayer)}</strong> pts
                  <span className="text-gray-500 ml-1">({aiPlayer.buttons}🪙 -{2 * getEmptySquares(aiPlayer)}pts)</span>
                </div>
              </div>
              <button onClick={() => setState(initGame())} className="mt-4 px-6 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 font-medium">
                Play Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main game area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Left: Human board + info */}
          <div className="flex flex-col gap-3">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-bold text-blue-700 dark:text-blue-400 text-lg">👤 You</h2>
                <div className="flex gap-3 text-sm">
                  <span title="Buttons" className="text-yellow-600 font-semibold">🪙 {humanPlayer.buttons}</span>
                  <span title="Button income" className="text-green-600 font-semibold">🔘 +{humanPlayer.buttonIncome}</span>
                  <span title="Empty squares" className="text-red-500 font-semibold">⬜ {getEmptySquares(humanPlayer)}</span>
                </div>
              </div>
              <QuiltBoardDisplay
                board={humanPlayer.quiltBoard}
                pendingPatch={humanIsPlacing ? state.pendingPatch : null}
                pendingRow={hoverRow}
                pendingCol={hoverCol}
                pendingRotation={state.pendingRotation}
                pendingFlipped={state.pendingFlipped}
                isPlacing={humanIsPlacing}
                onCellClick={handleCellClick}
                onCellHover={(r, c) => { setHoverRow(r); setHoverCol(c); }}
              />
              <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Score: <strong className="text-gray-800 dark:text-gray-200">{getScore(humanPlayer)}</strong>
              </div>
            </div>

            {humanIsPlacing && state.pendingPatch && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-blue-50 dark:bg-blue-900/30 border border-blue-300 rounded-xl p-3 shadow"
              >
                <div className="text-sm font-semibold text-blue-700 dark:text-blue-400 mb-2">
                  📍 Place your patch
                  {state.pendingPatch.id === 99 && ' (leather patch)'}
                </div>
                <div className="flex gap-2 mb-2">
                  <PatchDisplay
                    patch={state.pendingPatch}
                    rotation={state.pendingRotation}
                    flipped={state.pendingFlipped}
                    cellSize={20}
                  />
                </div>
                <div className="flex gap-2">
                  <button onClick={handleRotate} className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600">↻ Rotate</button>
                  <button onClick={handleFlip} className="px-3 py-1 bg-purple-500 text-white rounded text-sm hover:bg-purple-600">⇔ Flip</button>
                </div>
                <div className="text-xs text-gray-500 mt-1">Click a cell on your board to place</div>
              </motion.div>
            )}
          </div>

          {/* Center: Patches & controls */}
          <div className="flex flex-col gap-3">

            {/* Status */}
            <div className={`rounded-xl p-3 shadow text-center ${
              state.gamePhase === 'gameover' ? 'bg-gray-100 dark:bg-gray-700' :
              isHumanTurn ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-300' :
              'bg-red-50 dark:bg-red-900/30 border border-red-300'
            }`}>
              {state.gamePhase === 'gameover' ? (
                <span className="text-gray-600 dark:text-gray-300 font-medium">Game Over</span>
              ) : humanIsPlacing ? (
                <span className="text-blue-700 dark:text-blue-300 font-medium">📍 Your turn — place your patch!</span>
              ) : isHumanTurn ? (
                <span className="text-blue-700 dark:text-blue-300 font-medium">🎯 Your turn — buy or pass</span>
              ) : isAiThinking ? (
                <span className="text-red-600 dark:text-red-400 font-medium">🤖 AI is thinking...</span>
              ) : (
                <span className="text-red-600 dark:text-red-400 font-medium">🤖 AI is playing...</span>
              )}
            </div>

            {/* AI message */}
            <AnimatePresence>
              {aiMessage && (
                <motion.div
                  key={aiMessage}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-gray-100 dark:bg-gray-700 rounded-xl p-3 shadow text-sm text-gray-700 dark:text-gray-300 italic"
                >
                  <span className="font-semibold not-italic text-red-600 dark:text-red-400">🤖 AI: </span>
                  {aiMessage}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Available patches */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Available Patches ({state.patches.length} remaining)
              </div>
              <div className="flex gap-2 flex-wrap justify-center">
                {availableIndices.map((circleIdx, i) => {
                  const patch = state.patches[circleIdx];
                  const canAfford = humanPlayer.buttons >= patch.cost;
                  return (
                    <div key={patch.id} className="flex flex-col items-center">
                      <div className="text-xs text-gray-400 mb-1">#{i + 1}</div>
                      <PatchDisplay
                        patch={patch}
                        selected={false}
                        onClick={() => handlePatchSelect(i)}
                        disabled={!isHumanTurn || !canAfford}
                        cellSize={18}
                      />
                      {!canAfford && isHumanTurn && (
                        <div className="text-xs text-red-500 mt-1">Can't afford</div>
                      )}
                    </div>
                  );
                })}
                {availableIndices.length === 0 && (
                  <div className="text-gray-400 text-sm">No patches left</div>
                )}
              </div>
              {isHumanTurn && (
                <button
                  onClick={handlePass}
                  className="mt-3 w-full px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 text-sm font-medium transition-colors"
                >
                  ⏩ Pass (move ahead of AI, gain buttons)
                </button>
              )}
            </div>

            {/* Game log */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Game Log</div>
              <div ref={logRef} className="h-40 overflow-y-auto text-xs text-gray-600 dark:text-gray-400 space-y-0.5 font-mono">
                {state.log.map((entry, i) => (
                  <div key={i} className={i === state.log.length - 1 ? 'text-gray-800 dark:text-gray-200 font-semibold' : ''}>
                    {entry}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: AI board + info */}
          <div className="flex flex-col gap-3">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-bold text-red-700 dark:text-red-400 text-lg">
                  🤖 AI {isAiThinking && <span className="text-sm animate-pulse">thinking...</span>}
                </h2>
                <div className="flex gap-3 text-sm">
                  <span title="Buttons" className="text-yellow-600 font-semibold">🪙 {aiPlayer.buttons}</span>
                  <span title="Button income" className="text-green-600 font-semibold">🔘 +{aiPlayer.buttonIncome}</span>
                  <span title="Empty squares" className="text-red-500 font-semibold">⬜ {getEmptySquares(aiPlayer)}</span>
                </div>
              </div>
              <QuiltBoardDisplay
                board={aiPlayer.quiltBoard}
                isPlacing={false}
                compact={false}
              />
              <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                Score: <strong className="text-gray-800 dark:text-gray-200">{getScore(aiPlayer)}</strong>
              </div>
            </div>

            {/* Rules reminder */}
            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-3 shadow text-xs text-amber-900 dark:text-amber-300 space-y-1">
              <div className="font-semibold text-sm mb-1">How to play</div>
              <div>💰 Buy one of the 3 patches closest to the token</div>
              <div>⏩ Or pass: move ahead of AI, gain 1 button per space</div>
              <div>🔘 Button income: earn buttons when passing ● spaces</div>
              <div>⬜ Scoring: buttons − 2 per empty square</div>
              <div>🏆 Fill the board for a +7 bonus!</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
