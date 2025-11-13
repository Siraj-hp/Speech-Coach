import React, { useState } from 'react';
import { FillerWordDrill } from './drills/FillerWordDrill';
import { PronunciationDrill } from './drills/PronunciationDrill';
import { TargetIcon } from './icons/TargetIcon';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { SoundWaveIcon } from './icons/SoundWaveIcon';

type DrillId = 'filler-word' | 'pronunciation' | null;

export const DrillScreen: React.FC<{ onExit: () => void }> = ({ onExit }) => {
  const [selectedDrill, setSelectedDrill] = useState<DrillId>(null);

  if (selectedDrill === 'filler-word') {
    return <FillerWordDrill onExit={() => setSelectedDrill(null)} />;
  }
  if (selectedDrill === 'pronunciation') {
    return <PronunciationDrill onExit={() => setSelectedDrill(null)} />;
  }

  return (
    <div className="w-full max-w-4xl text-center animate-fade-in">
      <div className="relative mb-8">
        <button onClick={onExit} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-2 rounded-full -ml-2">
            <ChevronLeftIcon />
            <span className="sr-only">Back</span>
        </button>
        <h2 className="text-3xl md:text-4xl font-bold">Practice Drills</h2>
      </div>
      <p className="text-slate-500 dark:text-slate-400 mb-8">Select a drill to focus on a specific aspect of your speech.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <DrillCard
          title="Filler Word Elimination"
          description="Practice speaking without common filler words like 'um', 'uh', and 'like'."
          icon={<TargetIcon />}
          onClick={() => setSelectedDrill('filler-word')}
        />
        <DrillCard
          title="Pronunciation Practice"
          description="Hone your pronunciation with a list of commonly mispronounced words."
          icon={<SoundWaveIcon />}
          onClick={() => setSelectedDrill('pronunciation')}
        />
        {/* Future drills can be added here */}
        <div className="bg-slate-100/50 dark:bg-slate-800/50 border border-dashed border-slate-400 dark:border-slate-700 rounded-lg flex items-center justify-center p-6 text-slate-400 dark:text-slate-500">
            More drills coming soon...
        </div>
      </div>
    </div>
  );
};

interface DrillCardProps {
    title: string;
    description: string;
    // Fix: Changed icon prop from `React.ReactElement` to be more specific, ensuring that
    // any passed element accepts a `className`. This resolves the TypeScript error with React.cloneElement.
    icon: React.ReactElement<{ className?: string }>;
    onClick: () => void;
}

const DrillCard: React.FC<DrillCardProps> = ({ title, description, icon, onClick }) => {
    return (
        <button
            onClick={onClick}
            className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700 text-left hover:bg-slate-200 dark:hover:bg-slate-700 hover:border-sky-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-900"
        >
            <div className="flex items-center gap-4 mb-3 text-sky-600 dark:text-sky-400">
                {React.cloneElement(icon, { className: 'h-8 w-8' })}
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{title}</h3>
            </div>
            <p className="text-slate-500 dark:text-slate-400">{description}</p>
        </button>
    );
};