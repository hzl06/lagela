import { Patch } from './types';

// Time track: 53 spaces (0-53). Button income spaces every ~6 steps.
export const BOARD_SIZE = 9;
export const TIME_TRACK_LENGTH = 53;
export const STARTING_BUTTONS = 5;
export const LEATHER_PATCH_SPACES = [26, 32, 38, 44, 50];

// Spaces where players earn button income when passing through or landing on
export const BUTTON_INCOME_SPACES: number[] = [];
for (let i = 6; i <= TIME_TRACK_LENGTH; i += 6) {
  BUTTON_INCOME_SPACES.push(i);
}

// The 33 patches in Patchwork (approximated shapes, costs, times, buttons)
export const ALL_PATCHES: Patch[] = [
  // --- Simple/cheap patches ---
  {
    id: 0,
    shape: [[0,0],[0,1]],
    cost: 2, time: 3, buttons: 0,
    color: '#E8A87C',
  },
  {
    id: 1,
    shape: [[0,0],[1,0],[2,0]],
    cost: 2, time: 2, buttons: 0,
    color: '#7EC8E3',
  },
  {
    id: 2,
    shape: [[0,0],[0,1],[0,2]],
    cost: 1, time: 3, buttons: 0,
    color: '#A8D8A8',
  },
  {
    id: 3,
    shape: [[0,0],[0,1],[1,1]],
    cost: 3, time: 2, buttons: 1,
    color: '#F7C59F',
  },
  {
    id: 4,
    shape: [[0,0],[1,0],[1,1]],
    cost: 3, time: 2, buttons: 1,
    color: '#C3B1E1',
  },
  {
    id: 5,
    shape: [[0,0],[0,1],[1,0],[1,1]],
    cost: 6, time: 5, buttons: 2,
    color: '#FF9AA2',
  },
  {
    id: 6,
    shape: [[0,0],[0,1],[0,2],[1,2]],
    cost: 4, time: 2, buttons: 0,
    color: '#B5EAD7',
  },
  {
    id: 7,
    shape: [[0,0],[1,0],[1,1],[1,2]],
    cost: 4, time: 2, buttons: 0,
    color: '#FFDAC1',
  },
  {
    id: 8,
    shape: [[0,0],[0,1],[0,2],[1,1]],
    cost: 5, time: 4, buttons: 1,
    color: '#E2F0CB',
  },
  {
    id: 9,
    shape: [[0,1],[1,0],[1,1],[2,1]],
    cost: 5, time: 4, buttons: 1,
    color: '#C7CEEA',
  },
  {
    id: 10,
    shape: [[0,0],[0,1],[1,1],[1,2]],
    cost: 4, time: 3, buttons: 1,
    color: '#FFD700',
  },
  {
    id: 11,
    shape: [[0,1],[1,0],[1,1],[1,2]],
    cost: 5, time: 5, buttons: 2,
    color: '#98D8C8',
  },
  {
    id: 12,
    shape: [[0,0],[0,1],[0,2],[0,3]],
    cost: 3, time: 3, buttons: 0,
    color: '#F0A500',
  },
  {
    id: 13,
    shape: [[0,0],[1,0],[2,0],[3,0]],
    cost: 3, time: 3, buttons: 0,
    color: '#82B3D4',
  },
  {
    id: 14,
    shape: [[0,0],[0,1],[0,2],[1,0],[2,0]],
    cost: 7, time: 5, buttons: 1,
    color: '#D4A5A5',
  },
  {
    id: 15,
    shape: [[0,0],[0,1],[0,2],[0,3],[1,0]],
    cost: 3, time: 6, buttons: 1,
    color: '#9BC4CB',
  },
  {
    id: 16,
    shape: [[0,0],[1,0],[2,0],[2,1],[2,2]],
    cost: 1, time: 5, buttons: 1,
    color: '#F9C784',
  },
  {
    id: 17,
    shape: [[0,0],[0,1],[1,0],[2,0],[2,1]],
    cost: 5, time: 5, buttons: 2,
    color: '#B8D8BA',
  },
  {
    id: 18,
    shape: [[0,0],[0,1],[0,2],[1,2],[2,2]],
    cost: 4, time: 6, buttons: 2,
    color: '#DDA0DD',
  },
  {
    id: 19,
    shape: [[0,0],[1,0],[1,1],[2,1],[3,1]],
    cost: 2, time: 3, buttons: 0,
    color: '#87CEEB',
  },
  {
    id: 20,
    shape: [[0,0],[0,1],[0,2],[1,1],[2,1]],
    cost: 5, time: 4, buttons: 2,
    color: '#FFA07A',
  },
  {
    id: 21,
    shape: [[0,0],[1,0],[1,1],[1,2],[2,2]],
    cost: 2, time: 2, buttons: 0,
    color: '#98FB98',
  },
  {
    id: 22,
    shape: [[0,0],[0,1],[1,1],[2,1],[2,0]],
    cost: 6, time: 5, buttons: 2,
    color: '#DEB887',
  },
  {
    id: 23,
    shape: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],
    cost: 10, time: 5, buttons: 3,
    color: '#FF6B9D',
  },
  {
    id: 24,
    shape: [[0,0],[0,1],[0,2],[0,3],[1,1],[1,2]],
    cost: 7, time: 6, buttons: 3,
    color: '#9370DB',
  },
  {
    id: 25,
    shape: [[0,0],[1,0],[2,0],[2,1],[3,1],[4,1]],
    cost: 0, time: 3, buttons: 1,
    color: '#20B2AA',
  },
  {
    id: 26,
    shape: [[0,1],[0,2],[1,0],[1,1],[2,1]],
    cost: 4, time: 6, buttons: 2,
    color: '#CD853F',
  },
  {
    id: 27,
    shape: [[0,0],[1,0],[1,1],[2,1]],
    cost: 1, time: 4, buttons: 0,
    color: '#6495ED',
  },
  {
    id: 28,
    shape: [[0,0],[0,1],[1,0],[1,1],[2,0],[2,1]],
    cost: 8, time: 6, buttons: 3,
    color: '#FF4500',
  },
  {
    id: 29,
    shape: [[0,0],[0,1],[0,2],[0,3],[1,3]],
    cost: 1, time: 2, buttons: 0,
    color: '#32CD32',
  },
  {
    id: 30,
    shape: [[0,0],[1,0],[2,0],[3,0],[4,0]],
    cost: 2, time: 1, buttons: 0,
    color: '#FF69B4',
  },
  {
    id: 31,
    shape: [[0,0],[0,1],[0,2],[1,0],[1,2]],
    cost: 3, time: 4, buttons: 1,
    color: '#708090',
  },
  {
    id: 32,
    shape: [[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]],
    cost: 6, time: 5, buttons: 3,
    color: '#DAA520',
  },
];

// The special 1x1 leather patch
export const LEATHER_PATCH: Patch = {
  id: 99,
  shape: [[0,0]],
  cost: 0, time: 0, buttons: 0,
  color: '#8B4513',
};

export function createEmptyBoard(): boolean[][] {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(false));
}

export function shufflePatches(patches: Patch[]): Patch[] {
  const arr = [...patches];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
