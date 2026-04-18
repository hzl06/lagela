import {
  GameState, PlayerState, Patch, PlayerId, QuiltBoard, Shape, PlacementResult,
} from './types';
import {
  ALL_PATCHES, LEATHER_PATCH, BOARD_SIZE, TIME_TRACK_LENGTH, STARTING_BUTTONS,
  BUTTON_INCOME_SPACES, LEATHER_PATCH_SPACES, createEmptyBoard, shufflePatches,
} from './patches';

export function initGame(): GameState {
  const patches = shufflePatches(ALL_PATCHES);
  // Find the smallest patch (by time cost, then cost) and place neutral token after it
  let minIdx = 0;
  for (let i = 1; i < patches.length; i++) {
    if (patches[i].time < patches[minIdx].time ||
        (patches[i].time === patches[minIdx].time && patches[i].cost < patches[minIdx].cost)) {
      minIdx = i;
    }
  }
  const neutralTokenIndex = (minIdx + 1) % patches.length;

  const makePlayer = (): PlayerState => ({
    quiltBoard: createEmptyBoard(),
    buttons: STARTING_BUTTONS,
    timePosition: 0,
    buttonIncome: 0,
    specialPatchTaken: false,
  });

  return {
    patches,
    neutralTokenIndex,
    players: [makePlayer(), makePlayer()],
    currentPlayer: 0,
    gamePhase: 'playing',
    selectedPatchIndex: null,
    pendingPatch: null,
    pendingRotation: 0,
    pendingFlipped: false,
    placementValid: false,
    winner: null,
    specialPatchAvailable: null,
    placingPlayer: null,
    aiThinking: false,
    aiMessage: '',
    log: ['Game started! Player 1 goes first.'],
  };
}

export function getCurrentPlayer(state: GameState): PlayerId {
  const [p0, p1] = state.players;
  if (p0.timePosition < p1.timePosition) return 0;
  if (p1.timePosition < p0.timePosition) return 1;
  return state.currentPlayer; // tie: same as current
}

/** The 3 patches available to buy (indices into state.patches) */
export function getAvailablePatchIndices(state: GameState): number[] {
  const indices: number[] = [];
  for (let i = 0; i < 3 && i < state.patches.length; i++) {
    indices.push((state.neutralTokenIndex + i) % state.patches.length);
  }
  return indices;
}

/** Rotate a shape 90 degrees clockwise */
export function rotateShape(shape: Shape): Shape {
  return shape.map(([r, c]) => [c, -r] as [number, number]);
}

/** Flip shape horizontally */
export function flipShape(shape: Shape): Shape {
  return shape.map(([r, c]) => [r, -c] as [number, number]);
}

/** Normalize shape so top-left is at (0,0) */
export function normalizeShape(shape: Shape): Shape {
  const minR = Math.min(...shape.map(([r]) => r));
  const minC = Math.min(...shape.map(([, c]) => c));
  return shape.map(([r, c]) => [r - minR, c - minC] as [number, number]);
}

export function getTransformedShape(
  shape: Shape,
  rotation: number,
  flipped: boolean
): Shape {
  let s = [...shape] as Shape;
  if (flipped) s = flipShape(s);
  for (let i = 0; i < rotation; i++) s = rotateShape(s);
  return normalizeShape(s);
}

export function tryPlacePatch(
  board: QuiltBoard,
  shape: Shape,
  row: number,
  col: number,
  rotation: number,
  flipped: boolean
): PlacementResult {
  const transformed = getTransformedShape(shape, rotation, flipped);
  const newBoard = board.map(r => [...r]);
  for (const [dr, dc] of transformed) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return { valid: false };
    if (newBoard[r][c]) return { valid: false };
    newBoard[r][c] = true;
  }
  return { valid: true, board: newBoard };
}

function countButtonsEarned(from: number, to: number): number {
  return BUTTON_INCOME_SPACES.filter(s => s > from && s <= to).length;
}

function checkLeatherPatch(from: number, to: number, taken: boolean): number | null {
  if (taken) return null;
  for (const space of LEATHER_PATCH_SPACES) {
    if (space > from && space <= to) return space;
  }
  return null;
}

export function applyPass(state: GameState): GameState {
  const pid = state.currentPlayer;
  const opponent = (1 - pid) as PlayerId;
  const newPos = state.players[opponent].timePosition + 1;
  const spacesAdvanced = newPos - state.players[pid].timePosition;
  const buttonsEarned = spacesAdvanced + // 1 per space passed when passing
    countButtonsEarned(state.players[pid].timePosition, newPos) * state.players[pid].buttonIncome;

  const newPlayers = state.players.map(p => ({ ...p, quiltBoard: [...p.quiltBoard] })) as [PlayerState, PlayerState];
  newPlayers[pid] = {
    ...newPlayers[pid],
    timePosition: newPos,
    buttons: newPlayers[pid].buttons + buttonsEarned,
  };

  const leatherSpace = checkLeatherPatch(
    state.players[pid].timePosition,
    newPos,
    newPlayers[pid].specialPatchTaken
  );

  const newState: GameState = {
    ...state,
    players: newPlayers,
    currentPlayer: getCurrentPlayerAfterMove(newPlayers, opponent),
    placingPlayer: null,
    log: [...state.log, `Player ${pid + 1} passes, gains ${spacesAdvanced} + ${buttonsEarned - spacesAdvanced} buttons (total +${buttonsEarned})`],
  };

  if (leatherSpace !== null) {
    return {
      ...newState,
      specialPatchAvailable: pid,
      gamePhase: 'placing',
      pendingPatch: LEATHER_PATCH,
      pendingRotation: 0,
      pendingFlipped: false,
      log: [...newState.log, `Player ${pid + 1} reached leather patch space! Place the 1×1 patch.`],
    };
  }

  return checkGameOver(newState);
}

export function applyBuyPatch(
  state: GameState,
  patchIndexInCircle: number
): GameState | null {
  const pid = state.currentPlayer;
  const patch = state.patches[patchIndexInCircle];
  if (state.players[pid].buttons < patch.cost) return null; // can't afford

  const newPlayers = state.players.map(p => ({ ...p })) as [PlayerState, PlayerState];
  const from = newPlayers[pid].timePosition;
  const to = Math.min(from + patch.time, TIME_TRACK_LENGTH);
  const incomeEvents = countButtonsEarned(from, to);
  const buttonsEarned = incomeEvents * newPlayers[pid].buttonIncome;

  newPlayers[pid] = {
    ...newPlayers[pid],
    buttons: newPlayers[pid].buttons - patch.cost + buttonsEarned,
    timePosition: to,
  };

  // Remove patch from circle
  const newPatches = [...state.patches];
  newPatches.splice(patchIndexInCircle, 1);
  let newNeutralIndex = state.neutralTokenIndex;
  if (patchIndexInCircle < newNeutralIndex) {
    newNeutralIndex = (newNeutralIndex - 1 + newPatches.length) % newPatches.length;
  }
  if (newPatches.length > 0) {
    newNeutralIndex = newNeutralIndex % newPatches.length;
  }

  const leatherSpace = checkLeatherPatch(from, to, newPlayers[pid].specialPatchTaken);

  const newState: GameState = {
    ...state,
    patches: newPatches,
    neutralTokenIndex: newNeutralIndex,
    players: newPlayers,
    currentPlayer: getCurrentPlayerAfterMove(newPlayers, (1 - pid) as PlayerId),
    gamePhase: 'placing',
    placingPlayer: pid,
    pendingPatch: patch,
    pendingRotation: 0,
    pendingFlipped: false,
    placementValid: false,
    selectedPatchIndex: null,
    log: [...state.log, `Player ${pid + 1} buys patch (cost ${patch.cost}, time ${patch.time}, +${patch.buttons} income)`],
  };

  if (leatherSpace !== null) {
    return {
      ...newState,
      specialPatchAvailable: pid,
      log: [...newState.log, `Player ${pid + 1} also gets a leather patch!`],
    };
  }

  return newState;
}

export function applyPlacement(
  state: GameState,
  row: number,
  col: number
): GameState | null {
  if (!state.pendingPatch) return null;
  const pid = state.specialPatchAvailable !== null
    ? state.specialPatchAvailable
    : (state.placingPlayer !== null ? state.placingPlayer : (1 - state.currentPlayer) as PlayerId);
  const result = tryPlacePatch(
    state.players[pid].quiltBoard,
    state.pendingPatch.shape,
    row,
    col,
    state.pendingRotation,
    state.pendingFlipped
  );
  if (!result.valid || !result.board) return null;

  const newPlayers = state.players.map(p => ({ ...p })) as [PlayerState, PlayerState];
  const isLeather = state.pendingPatch.id === 99;
  newPlayers[pid] = {
    ...newPlayers[pid],
    quiltBoard: result.board,
    buttonIncome: isLeather ? newPlayers[pid].buttonIncome : newPlayers[pid].buttonIncome + state.pendingPatch.buttons,
    specialPatchTaken: isLeather ? true : newPlayers[pid].specialPatchTaken,
  };

  const afterPlacement: GameState = {
    ...state,
    players: newPlayers,
    gamePhase: 'playing',
    pendingPatch: null,
    pendingRotation: 0,
    pendingFlipped: false,
    placingPlayer: null,
    specialPatchAvailable: null,
    log: [...state.log, `Player ${pid + 1} placed patch on board`],
  };

  return checkGameOver(afterPlacement);
}

function getCurrentPlayerAfterMove(
  players: [PlayerState, PlayerState],
  fallback: PlayerId
): PlayerId {
  if (players[0].timePosition < players[1].timePosition) return 0;
  if (players[1].timePosition < players[0].timePosition) return 1;
  return fallback;
}

function countEmptySquares(board: QuiltBoard): number {
  return board.flat().filter(c => !c).length;
}

function isFullBoard(board: QuiltBoard): boolean {
  return board.flat().every(c => c);
}

function calculateScore(player: PlayerState): number {
  return player.buttons - 2 * countEmptySquares(player.quiltBoard);
}

export function checkGameOver(state: GameState): GameState {
  const [p0, p1] = state.players;
  if (p0.timePosition >= TIME_TRACK_LENGTH && p1.timePosition >= TIME_TRACK_LENGTH) {
    const s0 = calculateScore(p0);
    const s1 = calculateScore(p1);
    // Bonus 7 points for filling the board
    const bonus0 = isFullBoard(p0.quiltBoard) ? 7 : 0;
    const bonus1 = isFullBoard(p1.quiltBoard) ? 7 : 0;
    const final0 = s0 + bonus0;
    const final1 = s1 + bonus1;
    const winner = final0 > final1 ? 0 : final1 > final0 ? 1 : 'tie';
    return {
      ...state,
      gamePhase: 'gameover',
      winner,
      log: [
        ...state.log,
        `Game over! P1: ${final0} pts (${p0.buttons} buttons, ${countEmptySquares(p0.quiltBoard)} empty)`,
        `P2: ${final1} pts (${p1.buttons} buttons, ${countEmptySquares(p1.quiltBoard)} empty)`,
        winner === 'tie' ? "It's a tie!" : `Player ${(winner as number) + 1} wins!`,
      ],
    };
  }
  return state;
}

export function getScore(player: PlayerState): number {
  const bonus = isFullBoard(player.quiltBoard) ? 7 : 0;
  return player.buttons - 2 * countEmptySquares(player.quiltBoard) + bonus;
}

export function getEmptySquares(player: PlayerState): number {
  return countEmptySquares(player.quiltBoard);
}

/** Find all valid placements for a patch on a board */
export function findAllPlacements(
  board: QuiltBoard,
  patch: Patch
): Array<{ row: number; col: number; rotation: number; flipped: boolean }> {
  const placements: Array<{ row: number; col: number; rotation: number; flipped: boolean }> = [];
  for (const flipped of [false, true]) {
    for (let rotation = 0; rotation < 4; rotation++) {
      for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
          const result = tryPlacePatch(board, patch.shape, row, col, rotation, flipped);
          if (result.valid) {
            placements.push({ row, col, rotation, flipped });
          }
        }
      }
    }
  }
  return placements;
}
