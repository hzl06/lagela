'use client';
import { QuiltBoard, Patch } from '@/lib/patchwork/types';
import { getTransformedShape } from '@/lib/patchwork/gameEngine';
import { BOARD_SIZE } from '@/lib/patchwork/patches';

interface Props {
  board: QuiltBoard;
  pendingPatch?: Patch | null;
  pendingRow?: number;
  pendingCol?: number;
  pendingRotation?: number;
  pendingFlipped?: boolean;
  onCellClick?: (row: number, col: number) => void;
  onCellHover?: (row: number, col: number) => void;
  isPlacing?: boolean;
  label?: string;
  compact?: boolean;
}

export default function QuiltBoardDisplay({
  board, pendingPatch, pendingRow, pendingCol,
  pendingRotation = 0, pendingFlipped = false,
  onCellClick, onCellHover, isPlacing, label, compact = false
}: Props) {
  const cellSize = compact ? 24 : 40;

  // Compute overlay cells
  const overlayValid = new Set<string>();
  const overlayInvalid = new Set<string>();

  if (isPlacing && pendingPatch && pendingRow !== undefined && pendingCol !== undefined) {
    const shape = getTransformedShape(pendingPatch.shape, pendingRotation, pendingFlipped);
    let valid = true;
    for (const [dr, dc] of shape) {
      const r = pendingRow + dr;
      const c = pendingCol + dc;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE || board[r][c]) {
        valid = false;
        break;
      }
    }
    for (const [dr, dc] of shape) {
      const r = pendingRow + dr;
      const c = pendingCol + dc;
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
        (valid ? overlayValid : overlayInvalid).add(`${r},${c}`);
      }
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      {label && <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">{label}</div>}
      <div
        className="border-2 border-gray-400 dark:border-gray-600 rounded"
        style={{ display: 'grid', gridTemplateColumns: `repeat(${BOARD_SIZE}, ${cellSize}px)`, gap: 1, padding: 2, background: '#d4c5a9' }}
      >
        {board.map((row, r) =>
          row.map((filled, c) => {
            const key = `${r},${c}`;
            const isOverlayValid = overlayValid.has(key);
            const isOverlayInvalid = overlayInvalid.has(key);
            let bg = filled ? '#8B6914' : '#f5efe0';
            if (isOverlayValid) bg = pendingPatch?.color || '#90EE90';
            if (isOverlayInvalid) bg = '#FF6B6B';

            return (
              <div
                key={key}
                onClick={() => onCellClick?.(r, c)}
                onMouseEnter={() => onCellHover?.(r, c)}
                style={{
                  width: cellSize,
                  height: cellSize,
                  background: bg,
                  cursor: isPlacing ? 'pointer' : 'default',
                  border: filled ? '1px solid rgba(0,0,0,0.3)' : '1px solid rgba(0,0,0,0.1)',
                  transition: 'background 0.1s',
                  borderRadius: 2,
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
