'use client';
import { Patch } from '@/lib/patchwork/types';
import { getTransformedShape } from '@/lib/patchwork/gameEngine';

interface Props {
  patch: Patch;
  rotation?: number;
  flipped?: boolean;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  cellSize?: number;
}

export default function PatchDisplay({
  patch, rotation = 0, flipped = false,
  selected, onClick, disabled, cellSize = 18,
}: Props) {
  const shape = getTransformedShape(patch.shape, rotation, flipped);
  const maxR = Math.max(...shape.map(([r]) => r));
  const maxC = Math.max(...shape.map(([, c]) => c));
  const rows = maxR + 1;
  const cols = maxC + 1;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(false));
  shape.forEach(([r, c]) => { grid[r][c] = true; });

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all
        ${selected ? 'border-blue-500 shadow-lg shadow-blue-200 scale-105' : 'border-gray-300 dark:border-gray-600'}
        ${disabled ? 'opacity-40 cursor-not-allowed' : 'hover:border-blue-400 hover:shadow-md cursor-pointer'}
        bg-white dark:bg-gray-800
      `}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gap: 1,
        }}
      >
        {grid.map((row, r) =>
          row.map((filled: boolean, c: number) => (
            <div
              key={`${r}-${c}`}
              style={{
                width: cellSize, height: cellSize,
                background: filled ? patch.color : 'transparent',
                borderRadius: 2,
                border: filled ? '1px solid rgba(0,0,0,0.2)' : 'none',
              }}
            />
          ))
        )}
      </div>
      <div className="text-xs text-center text-gray-600 dark:text-gray-400 leading-tight">
        <span className="font-semibold text-yellow-600">💰{patch.cost}</span>
        {' · '}
        <span className="text-blue-600">⏱{patch.time}</span>
        {patch.buttons > 0 && (
          <span className="text-green-600"> · 🔘{patch.buttons}</span>
        )}
      </div>
    </button>
  );
}
