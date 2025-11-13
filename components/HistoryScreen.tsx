
import React, { useState, useEffect, useMemo } from 'react';
import { getHistory } from '../services/storageService';
import { HistoryItem, SpeechHistoryItem, FillerWordHistoryItem, PronunciationHistoryItem } from '../types';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import { BrainIcon } from './icons/BrainIcon';
import { ClockIcon } from './icons/ClockIcon';
import { SpeechBubbleIcon } from './icons/SpeechBubbleIcon';
import { PauseIcon } from './icons/PauseIcon';
import { SoundWaveIcon } from './icons/SoundWaveIcon';
import { SparklesIcon } from './icons/SparklesIcon';
import { MarkdownRenderer } from './MarkdownRenderer';
import { TargetIcon } from './icons/TargetIcon';
import { CheckCircleIcon } from './icons/CheckCircleIcon';
import { XCircleIcon } from './icons/XCircleIcon';

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const DetailView: React.FC<{ item: HistoryItem; onExit: () => void }> = ({ item, onExit }) => {
    return (
        <div className="w-full max-w-4xl animate-fade-in">
            <div className="relative mb-8 text-center">
                 <button onClick={onExit} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-2 rounded-full -ml-2">
                    <ChevronLeftIcon />
                    <span className="sr-only">Back to History</span>
                </button>
                <h2 className="text-3xl md:text-4xl font-bold">Session Details</h2>
                <p className="text-slate-500 dark:text-slate-400">{formatDate(item.date)}</p>
            </div>

            {item.type === 'speech' && (
                <div className="space-y-6">
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-sky-600 dark:text-sky-300">
                            Speech Analysis: <span className="text-slate-700 dark:text-slate-200 font-semibold italic">"{item.topic}"</span>
                        </h3>
                        <div className="space-y-6">
                            <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                                <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-1"><ClockIcon className="h-4 w-4" /> Pacing</h4>
                                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{item.data.pacing} <span className="text-base font-normal">WPM</span></p>
                            </div>
                            <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                                <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-1"><SpeechBubbleIcon className="h-4 w-4" /> Tone</h4>
                                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 capitalize">{item.data.tone}</p>
                            </div>
                            <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                                <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-1"><PauseIcon className="h-4 w-4" /> Pauses</h4>
                                <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 capitalize">{item.data.pauses}</p>
                            </div>
                            <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                                <h4 className="font-semibold mb-2 text-slate-700 dark:text-slate-200">Detailed Feedback</h4>
                                <div className="text-slate-600 dark:text-slate-300 space-y-4">
                                    <MarkdownRenderer content={item.data.analysis} />
                                </div>
                            </div>
                            <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                                <h4 className="font-semibold mb-2 text-slate-700 dark:text-slate-200 flex items-center gap-2">
                                    <SoundWaveIcon className="h-5 w-5" /> Vocal Variety
                                </h4>
                                <div className="text-slate-600 dark:text-slate-300 space-y-4">
                                    <MarkdownRenderer content={item.data.vocalVariety} />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-bold mb-3 flex items-center gap-2 text-green-600 dark:text-green-400"><SparklesIcon /> Improved Speech</h3>
                        <blockquote className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap font-light italic border-l-4 border-green-600/50 dark:border-green-500/50 pl-4">
                            {item.data.improvedSpeech}
                        </blockquote>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-bold mb-3">Original Transcription</h3>
                        <p className="text-slate-500 dark:text-slate-400 italic">"{item.transcription}"</p>
                    </div>
                </div>
            )}

            {item.type === 'filler-word' && (
                <div className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center">
                            <p className="text-slate-500 dark:text-slate-400 text-lg">Filler Words Used</p>
                            <p className={`text-6xl font-bold ${item.data.fillerWordCount > 0 ? 'text-amber-500 dark:text-amber-400' : 'text-green-600 dark:text-green-400'}`}>{item.data.fillerWordCount}</p>
                        </div>
                        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                             <h3 className="text-xl font-semibold mb-3 text-sky-600 dark:text-sky-300">Words Identified</h3>
                             {item.data.identifiedWords.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {item.data.identifiedWords.map((word, i) => <span key={i} className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-full">{word}</span>)}
                                </div>
                             ) : (
                                <p className="text-slate-500 dark:text-slate-400">Great job! No common filler words detected.</p>
                             )}
                        </div>
                    </div>
                     <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-3 text-sky-600 dark:text-sky-300">Feedback</h3>
                        <div className="text-slate-600 dark:text-slate-300 space-y-4">
                            <MarkdownRenderer content={item.data.feedback} />
                        </div>
                    </div>
                     <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-bold mb-3">Your Transcription</h3>
                        <p className="text-slate-500 dark:text-slate-400 italic">"{item.transcription}"</p>
                    </div>
                </div>
            )}

             {item.type === 'pronunciation' && (
                <div className="space-y-6">
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700 text-center">
                        <p className="text-lg text-slate-500 dark:text-slate-400">You pronounced</p>
                        <p className="text-4xl font-bold text-sky-600 dark:text-sky-300 my-2">
                            {item.data.filter(d => d.correct).length} <span className="text-2xl font-normal text-slate-500 dark:text-slate-400">/ {item.data.length}</span>
                        </p>
                        <p className="text-lg text-slate-500 dark:text-slate-400">words correctly.</p>
                    </div>
                     <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-4 text-sky-600 dark:text-sky-300">Detailed Feedback</h3>
                        <div className="space-y-4">
                            {item.data?.map(({ word, correct, feedback }) => (
                                <div key={word} className={`p-4 rounded-md ${correct ? 'bg-green-500/10 border-l-4 border-green-500' : 'bg-amber-500/10 border-l-4 border-amber-500'}`}>
                                    <div className="flex items-center gap-3">
                                        {correct ? <CheckCircleIcon className="h-6 w-6 text-green-500 dark:text-green-400" /> : <XCircleIcon className="h-6 w-6 text-amber-500 dark:text-amber-400" />}
                                        <p className="text-xl font-mono text-slate-700 dark:text-slate-200">{word}</p>
                                        <span className={`text-sm font-bold ${correct ? 'text-green-500 dark:text-green-400' : 'text-amber-500 dark:text-amber-400'}`}>{correct ? 'Correct' : 'Needs Improvement'}</span>
                                    </div>
                                    {!correct && feedback && (
                                        <p className="mt-2 pl-9 text-slate-600 dark:text-slate-300">{feedback}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                     <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-bold mb-3">Your Transcription</h3>
                        <p className="text-slate-500 dark:text-slate-400 italic">"{item.transcription}"</p>
                    </div>
                </div>
            )}
        </div>
    );
};

const HistoryList: React.FC<{ history: HistoryItem[], onSelectItem: (item: HistoryItem) => void }> = ({ history, onSelectItem }) => {
    
    const getIcon = (type: HistoryItem['type']) => {
        switch (type) {
            case 'speech': return <SpeechBubbleIcon className="h-6 w-6 text-sky-500 dark:text-sky-400" />;
            case 'filler-word': return <TargetIcon className="h-6 w-6 text-amber-500 dark:text-amber-400" />;
            case 'pronunciation': return <SoundWaveIcon className="h-6 w-6 text-green-500 dark:text-green-400" />;
        }
    };
    
    const getTitle = (item: HistoryItem) => {
        switch (item.type) {
            case 'speech': return `Speech on "${item.topic}"`;
            case 'filler-word': return 'Filler Word Drill';
            case 'pronunciation': return 'Pronunciation Drill';
        }
    }

    return (
        <div className="space-y-4">
            {history.map(item => (
                 <button 
                    key={item.id} 
                    onClick={() => onSelectItem(item)}
                    className="w-full text-left p-4 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 hover:border-sky-500 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-900"
                >
                    <div className="flex items-center gap-4">
                        {getIcon(item.type)}
                        <div className="flex-grow">
                            <p className="font-semibold text-slate-800 dark:text-slate-100">{getTitle(item)}</p>
                            <p className="text-sm text-slate-500 dark:text-slate-400">{formatDate(item.date)}</p>
                        </div>
                        <ChevronLeftIcon className="h-5 w-5 text-slate-400 dark:text-slate-500 -rotate-180" />
                    </div>
                </button>
            ))}
        </div>
    );
};


export const HistoryScreen: React.FC<{ onExit: () => void }> = ({ onExit }) => {
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);

    useEffect(() => {
        setHistory(getHistory());
    }, []);

    const summaryStats = useMemo(() => {
        const speechSessions = history.filter(item => item.type === 'speech') as SpeechHistoryItem[];
        const totalWpm = speechSessions.reduce((sum, item) => sum + item.data.pacing, 0);
        const averageWpm = speechSessions.length > 0 ? Math.round(totalWpm / speechSessions.length) : 0;
        return {
            totalSessions: history.length,
            averageWpm,
        };
    }, [history]);
    
    if (selectedItem) {
        return <DetailView item={selectedItem} onExit={() => setSelectedItem(null)} />;
    }

    return (
        <div className="w-full max-w-4xl text-center animate-fade-in">
            <div className="relative mb-8">
                <button onClick={onExit} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-2 rounded-full -ml-2">
                    <ChevronLeftIcon />
                    <span className="sr-only">Back</span>
                </button>
                <h2 className="text-3xl md:text-4xl font-bold">Your History</h2>
            </div>
            
            <div className="bg-slate-100 dark:bg-slate-800/50 p-6 rounded-lg border border-slate-300 dark:border-slate-700 mb-8">
                <h3 className="text-xl font-semibold mb-4 text-sky-600 dark:text-sky-300">Progress Summary</h3>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 dark:text-slate-400">Total Sessions</p>
                        <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{summaryStats.totalSessions}</p>
                    </div>
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <p className="text-sm text-slate-500 dark:text-slate-400">Average Speech Pace</p>
                        <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">{summaryStats.averageWpm > 0 ? `${summaryStats.averageWpm} WPM` : 'N/A'}</p>
                    </div>
                </div>
            </div>

            {history.length > 0 ? (
                <HistoryList history={history} onSelectItem={setSelectedItem} />
            ) : (
                <p className="text-slate-500 dark:text-slate-400 mt-12">You have no practice sessions yet. Complete a speech or a drill to see your history here!</p>
            )}
        </div>
    );
};
