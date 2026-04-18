'use client';
import { BUTTON_INCOME_SPACES, LEATHER_PATCH_SPACES, TIME_TRACK_LENGTH } from '@/lib/patchwork/patches';

interface Props {
  positions: [number, number]; // [p0, p1] time positions
}

export default function TimeTrack({ positions }: Props) {
  const spaces = Array.from({ length: TIME_TRACK_LENGTH + 1 }, (_, i) => i);

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex gap-0.5 min-w-max py-1">
        {spaces.map(i => {
          const isIncome = BUTTON_INCOME_SPACES.includes(i);
          const isLeather = LEATHER_PATCH_SPACES.includes(i);
          const p0here = positions[0] === i;
          const p1here = positions[1] === i;
          const bothHere = p0here && p1here;

          return (
            <div
              key={i}
              className="relative flex flex-col items-center"
              style={{ width: 18 }}
            >
              <div
                className={`
                  w-4 h-4 rounded-sm text-center flex items-center justify-center
                  text-xs border
                  ${isIncome ? 'bg-yellow-200 border-yellow-500' : ''}
                  ${isLeather ? 'bg-amber-700 border-amber-900' : ''}
                  ${!isIncome && !isLeather ? 'bg-gray-100 border-gray-300 dark:bg-gray-700 dark:border-gray-600' : ''}
                `}
                title={isIncome ? 'Button income' : isLeather ? 'Leather patch' : `Space ${i}`}
              >
                {isIncome && '●'}
                {isLeather && '■'}
              </div>
              {(p0here || p1here) && (
                <div className="absolute -top-4 flex gap-0.5">
                  {p0here && <div className="w-2 h-2 rounded-full bg-blue-500" title="Player 1" />}
                  {p1here && <div className="w-2 h-2 rounded-full bg-red-500" title="Player 2 (AI)" />}
                </div>
              )}
              {i % 5 === 0 && (
                <div className="text-xs text-gray-400 dark:text-gray-500" style={{ fontSize: 8 }}>{i}</div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-3 text-xs text-gray-600 dark:text-gray-400 mt-1">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block"/> You</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block"/> AI</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-yellow-200 border border-yellow-500 inline-block"/> Button income</span>
        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-amber-700 inline-block"/> Leather patch</span>
      </div>
    </div>
  );
}
