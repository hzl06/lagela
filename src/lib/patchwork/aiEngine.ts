import { GameState, Patch, AIMove, QuiltBoard, PlayerId } from './types';
const AI_PLAYER: PlayerId = 1;
import {
  getAvailablePatchIndices, findAllPlacements, getTransformedShape,
  tryPlacePatch,
} from './gameEngine';
import { BOARD_SIZE, TIME_TRACK_LENGTH } from './patches';

function countAdjacentFilled(board: QuiltBoard, rows: number[], cols: number[]): number {
  let count = 0;
  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
  const occupied = new Set(rows.map((r, i) => `${r},${cols[i]}`));
  for (let i = 0; i < rows.length; i++) {
    for (const [dr, dc] of dirs) {
      const nr = rows[i] + dr;
      const nc = cols[i] + dc;
      if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
        if (board[nr][nc] && !occupied.has(`${nr},${nc}`)) count++;
      }
    }
  }
  return count;
}

function scorePlacement(
  board: QuiltBoard,
  patch: Patch,
  row: number, col: number,
  rotation: number, flipped: boolean
): number {
  const transformed = getTransformedShape(patch.shape, rotation, flipped);
  const rows = transformed.map(([r]) => row + r);
  const cols = transformed.map(([, c]) => col + c);

  // Prefer placements that are adjacent to filled cells (compact packing)
  const adjacency = countAdjacentFilled(board, rows, cols);

  // Prefer corners / edges
  const edgeScore = rows.reduce((s, r) => s + (r === 0 || r === BOARD_SIZE - 1 ? 1 : 0), 0)
    + cols.reduce((s, c) => s + (c === 0 || c === BOARD_SIZE - 1 ? 1 : 0), 0);

  return adjacency * 3 + edgeScore;
}

function evaluatePatch(
  state: GameState,
  patch: Patch,
  pid: PlayerId
): { score: number; placement: { row: number; col: number; rotation: number; flipped: boolean } | null } {
  const player = state.players[pid];
  const opponent = state.players[1 - pid as PlayerId];

  // Check if we can afford it
  if (player.buttons < patch.cost) return { score: -Infinity, placement: null };

  const placements = findAllPlacements(player.quiltBoard, patch);
  if (placements.length === 0) return { score: -Infinity, placement: null };

  // Find best placement
  let bestPlacement = placements[0];
  let bestPlacementScore = -Infinity;
  for (const p of placements) {
    const s = scorePlacement(player.quiltBoard, patch, p.row, p.col, p.rotation, p.flipped);
    if (s > bestPlacementScore) {
      bestPlacementScore = s;
      bestPlacement = p;
    }
  }

  const remainingTime = TIME_TRACK_LENGTH - player.timePosition;
  const futureIncomeEvents = Math.floor(remainingTime / 6);

  // Score = future button income - net button cost + placement quality
  const netCost = patch.cost; // buttons paid
  const futureIncome = patch.buttons * futureIncomeEvents; // buttons gained
  const timeValue = patch.time * 0.5; // time cost is a penalty (opponent may advance)

  const score = futureIncome - netCost - timeValue + bestPlacementScore * 0.5;

  return { score, placement: bestPlacement };
}

export function computeAIMove(state: GameState): AIMove {
  const pid = state.currentPlayer;
  const availableIndices = getAvailablePatchIndices(state);
  const player = state.players[pid];
  const opponent = state.players[1 - pid as PlayerId];

  let bestScore = -Infinity;
  let bestMove: AIMove = {
    type: 'pass',
    reasoning: 'No good patches available — gaining buttons by passing.',
  };

  // Evaluate pass
  const passGain = (opponent.timePosition + 1) - player.timePosition; // buttons gained from passing
  const passScore = passGain * 0.8;
  if (passScore > bestScore) {
    bestScore = passScore;
    bestMove = {
      type: 'pass',
      reasoning: `Passing gains ${passGain} buttons and saves time for better opportunities.`,
    };
  }

  // Evaluate each available patch
  for (let i = 0; i < availableIndices.length; i++) {
    const patchIdx = availableIndices[i];
    const patch = state.patches[patchIdx];
    const { score, placement } = evaluatePatch(state, patch, pid);
    if (score > bestScore && placement !== null) {
      bestScore = score;
      bestMove = {
        type: 'buy',
        patchIndex: i,
        placement,
        reasoning: generateReasoning(patch, placement, player.buttons, score),
      };
    }
  }

  return bestMove;
}

function generateReasoning(
  patch: Patch,
  placement: { row: number; col: number; rotation: number; flipped: boolean },
  currentButtons: number,
  score: number
): string {
  const reasons = [];
  if (patch.buttons >= 2) reasons.push(`high income (+${patch.buttons} buttons/turn)`);
  if (patch.cost <= 3) reasons.push('affordable cost');
  if (patch.time <= 2) reasons.push('low time cost');
  if (score > 5) reasons.push('excellent value');
  return reasons.length > 0
    ? `Buying for ${reasons.join(', ')}.`
    : `This patch fits well on the board.`;
}

export function findBestAIPlacement(
  state: GameState
): { row: number; col: number; rotation: number; flipped: boolean } | null {
  if (!state.pendingPatch) return null;
  const pid = state.specialPatchAvailable !== null ? state.specialPatchAvailable : state.currentPlayer;
  // We need to find placement for the player who just bought (before currentPlayer updated)
  // Determine who placed: it's the player who just bought (before turn changed)
  const buyerPid: PlayerId = state.specialPatchAvailable !== null
    ? state.specialPatchAvailable
    : (state.placingPlayer !== null ? state.placingPlayer : AI_PLAYER);

  const placements = findAllPlacements(state.players[buyerPid].quiltBoard, state.pendingPatch);
  if (placements.length === 0) return null;

  let best = placements[0];
  let bestScore = -Infinity;
  for (const p of placements) {
    const s = scorePlacement(state.players[buyerPid].quiltBoard, state.pendingPatch, p.row, p.col, p.rotation, p.flipped);
    if (s > bestScore) {
      bestScore = s;
      best = p;
    }
  }
  return best;
}
