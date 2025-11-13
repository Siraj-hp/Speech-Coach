import React from 'react';

export const VolumeVisualizer: React.FC<{ volume: number }> = ({ volume }) => {
  const barCount = 20;
  const activeBars = Math.round(volume * barCount);

  return (
    <div className="flex items-center justify-center gap-1 h-8 my-4">
      {Array.from({ length: barCount }).map((_, i) => (
        <div
          key={i}
          className={`w-1 rounded-full transition-all duration-100 ${
            i < activeBars ? 'bg-sky-500 dark:bg-sky-400' : 'bg-slate-300 dark:bg-slate-700'
          }`}
          style={{ height: `${4 + (i < activeBars ? Math.random() * 16 : 0)}px` }}
        ></div>
      ))}
    </div>
  );
};