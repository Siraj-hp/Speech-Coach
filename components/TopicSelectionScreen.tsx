import React from 'react';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { HomeIcon } from './icons/HomeIcon';
import { ChipIcon } from './icons/ChipIcon';
import { BrainIcon } from './icons/BrainIcon';
import { ChatBubbleIcon } from './icons/ChatBubbleIcon';
import { QuestionMarkIcon } from './icons/QuestionMarkIcon';
import { SparklesIcon } from './icons/SparklesIcon';


interface TopicSelectionScreenProps {
  onSelectCategory: (category: string) => void;
  onExit: () => void;
}

export const TopicSelectionScreen: React.FC<TopicSelectionScreenProps> = ({ onSelectCategory, onExit }) => {
  const categories = [
    { id: 'everyday life', title: 'Everyday Life', description: 'Simple topics about daily experiences and objects.', icon: <HomeIcon /> },
    { id: 'technology', title: 'Technology', description: 'Discuss the latest trends in tech and the internet.', icon: <ChipIcon /> },
    { id: 'creative', title: 'Creative', description: 'Imaginative prompts to spark your creativity.', icon: <BrainIcon /> },
    { id: 'persuasive', title: 'Persuasive', description: 'Argue for or against a specific point of view.', icon: <ChatBubbleIcon /> },
    { id: 'hypothetical', title: 'Hypothetical', description: 'Explore "what if" scenarios and possibilities.', icon: <QuestionMarkIcon /> },
    { id: 'random', title: 'Surprise Me!', description: 'Get a completely random topic from any category.', icon: <SparklesIcon /> },
  ];

  return (
    <div className="w-full max-w-4xl text-center animate-fade-in">
      <div className="relative mb-8">
        <button onClick={onExit} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-2 rounded-full -ml-2">
          <ChevronLeftIcon />
          <span className="sr-only">Back</span>
        </button>
        <h2 className="text-3xl md:text-4xl font-bold">Choose a Topic Category</h2>
      </div>
      <p className="text-slate-500 dark:text-slate-400 mb-8">Select a category to get a topic tailored to your interests.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map(category => (
          <CategoryCard
            key={category.id}
            title={category.title}
            description={category.description}
            icon={category.icon}
            onClick={() => onSelectCategory(category.id)}
          />
        ))}
      </div>
    </div>
  );
};

interface CategoryCardProps {
  title: string;
  description: string;
  // FIX: Updated the 'icon' prop type to be more specific, ensuring that
  // any passed element accepts a 'className'. This resolves the TypeScript error with React.cloneElement.
  icon: React.ReactElement<{ className?: string }>;
  onClick: () => void;
}

const CategoryCard: React.FC<CategoryCardProps> = ({ title, description, icon, onClick }) => {
  return (
    <button
      onClick={onClick}
      className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700 text-left hover:bg-slate-200 dark:hover:bg-slate-700 hover:border-sky-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-900 flex flex-col"
    >
      <div className="flex items-center gap-4 mb-3 text-sky-600 dark:text-sky-400">
        {React.cloneElement(icon, { className: 'h-8 w-8' })}
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">{title}</h3>
      </div>
      <p className="text-slate-500 dark:text-slate-400 flex-grow">{description}</p>
    </button>
  );
};