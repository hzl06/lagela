export type Cell = boolean;
export type QuiltBoard = Cell[][];
export type Shape = [number, number][]; // [row, col] offsets

export interface Patch {
  id: number;
  shape: Shape;
  cost: number;      // button cost to buy
  time: number;      // spaces to advance on time track
  buttons: number;   // button income per income event
  color: string;     // display color
}

export type PlayerId = 0 | 1;

export interface PlayerState {
  quiltBoard: QuiltBoard;
  buttons: number;
  timePosition: number;
  buttonIncome: number;
  specialPatchTaken: boolean;
}

export interface GameState {
  patches: Patch[];           // circle of patches
  neutralTokenIndex: number;  // index in patches array where neutral token is
  players: [PlayerState, PlayerState];
  currentPlayer: PlayerId;    // whose turn (furthest back on time track)
  gamePhase: 'playing' | 'placing' | 'gameover';
  selectedPatchIndex: number | null; // index in patches[] of selected patch (0,1,2 relative to neutral)
  pendingPatch: Patch | null;        // patch being placed on board
  pendingRotation: number;           // 0,1,2,3 * 90deg
  pendingFlipped: boolean;
  placementValid: boolean;
  winner: PlayerId | 'tie' | null;
  specialPatchAvailable: PlayerId | null; // who gets to place a 1x1 leather patch
  placingPlayer: PlayerId | null;         // who needs to place pendingPatch
  aiThinking: boolean;
  aiMessage: string;
  log: string[];
}

export interface PlacementResult {
  valid: boolean;
  board?: QuiltBoard;
}

export interface AIMove {
  type: 'buy' | 'pass';
  patchIndex?: number; // 0,1,2 - which of the 3 available patches
  placement?: { row: number; col: number; rotation: number; flipped: boolean };
  reasoning: string;
}
