
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { generatePronunciationWords, analyzePronunciation } from '../../services/geminiService';
import { PronunciationAnalysisResult } from '../../types';
import { Button } from '../Button';
import { MicrophoneIcon } from '../icons/MicrophoneIcon';
import { StopIcon } from '../icons/StopIcon';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { CheckCircleIcon } from '../icons/CheckCircleIcon';
import { XCircleIcon } from '../icons/XCircleIcon';
import { VolumeVisualizer } from '../VolumeVisualizer';
import { addHistoryItem } from '../../services/storageService';

type DrillState = 'FETCHING_WORDS' | 'INSTRUCTIONS' | 'RECORDING' | 'ANALYZING' | 'RESULTS';
const DRILL_TIMER_SECONDS = 30;

export const PronunciationDrill: React.FC<{ onExit: () => void }> = ({ onExit }) => {
    const [drillState, setDrillState] = useState<DrillState>('FETCHING_WORDS');
    const [practiceWords, setPracticeWords] = useState<string[]>([]);
    const [analysis, setAnalysis] = useState<PronunciationAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [timeLeft, setTimeLeft] = useState(DRILL_TIMER_SECONDS);
    
    const { isRecording, transcription, startRecording, stopRecording, error: speechError, volume } = useSpeechToText();
    const timerRef = useRef<number | null>(null);

    const fetchWords = useCallback(async () => {
        setDrillState('FETCHING_WORDS');
        setError(null);
        try {
            const words = await generatePronunciationWords();
            setPracticeWords(words);
            setDrillState('INSTRUCTIONS');
        } catch (err) {
            const message = err instanceof Error ? err.message : 'An unknown error occurred while fetching practice words.';
            setError(message);
            console.error(err);
        }
    }, []);

    useEffect(() => {
        fetchWords();
    }, [fetchWords]);

    const handleStartDrill = () => {
        setError(null);
        setAnalysis(null);
        startRecording();
        setDrillState('RECORDING');
        setTimeLeft(DRILL_TIMER_SECONDS);
    };
    
    const handleStopDrill = useCallback(() => {
        if (!isRecording) return;
        stopRecording();
        setDrillState('ANALYZING');
    }, [isRecording, stopRecording]);

    useEffect(() => {
      if (drillState === 'RECORDING') {
        timerRef.current = window.setInterval(() => {
          setTimeLeft(prevTime => {
            if (prevTime <= 1) {
              handleStopDrill();
              return 0;
            }
            return prevTime - 1;
          });
        }, 1000);
      } else if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }, [drillState, handleStopDrill]);

    useEffect(() => {
        if (speechError) {
          setError(speechError);
          setDrillState('INSTRUCTIONS');
        }
    }, [speechError]);
    
    useEffect(() => {
        const performAnalysis = async () => {
            if (drillState === 'ANALYZING' && transcription) {
                try {
                    const result = await analyzePronunciation(practiceWords, transcription);
                    addHistoryItem({
                        id: Date.now(),
                        type: 'pronunciation',
                        date: new Date().toISOString(),
                        transcription,
                        words: practiceWords,
                        data: result,
                    });
                    setAnalysis(result);
                    setDrillState('RESULTS');
                } catch(err) {
                    const message = err instanceof Error ? err.message : 'An unknown error occurred while analyzing pronunciation.';
                    setError(message);
                    setDrillState('INSTRUCTIONS');
                    console.error(err);
                }
            } else if(drillState === 'ANALYZING' && !transcription) {
                const result = practiceWords.map(word => ({ word, correct: false, feedback: "No speech was detected for this word." }));
                addHistoryItem({
                    id: Date.now(),
                    type: 'pronunciation',
                    date: new Date().toISOString(),
                    transcription: "No speech detected.",
                    words: practiceWords,
                    data: result,
                });
                setAnalysis(result);
                setDrillState('RESULTS');
            }
        };
        performAnalysis();
    }, [drillState, transcription, practiceWords]);

    const renderHeader = (title: string) => (
        <div className="relative mb-8 text-center">
            <button onClick={onExit} className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors p-2 rounded-full -ml-2">
                <ChevronLeftIcon />
                <span className="sr-only">Back to Drills</span>
            </button>
            <h2 className="text-3xl md:text-4xl font-bold">{title}</h2>
        </div>
    );

    if (error) {
        return (
             <div className="w-full max-w-4xl text-center">
                {renderHeader("An Error Occurred")}
                <div className="bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 dark:border-red-500/50 rounded-lg p-6 max-w-lg mx-auto">
                    <XCircleIcon className="h-10 w-10 text-red-500 dark:text-red-400 mx-auto mb-3" />
                    <p className="text-red-500 dark:text-red-300 mb-6">{error}</p>
                    <Button onClick={() => { setError(null); fetchWords(); }} variant="danger">
                        Try Again
                    </Button>
                </div>
            </div>
        )
    }

    switch (drillState) {
        case 'FETCHING_WORDS':
            return (
                <div className="text-center">
                    {renderHeader("Pronunciation Practice")}
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500 dark:border-sky-400 mx-auto"></div>
                    <p className="mt-4 text-lg">Generating challenging words...</p>
                </div>
            );
        case 'INSTRUCTIONS':
            return (
                <div className="w-full max-w-4xl animate-fade-in space-y-6 text-center">
                    {renderHeader("Pronunciation Practice")}
                    <p className="text-slate-600 dark:text-slate-300 text-lg">Your goal is to pronounce each word on this list clearly and correctly. Take a moment to review them.</p>
                    
                    <div className="bg-slate-100 dark:bg-slate-800 p-8 rounded-lg border border-slate-300 dark:border-slate-700">
                        <div className="flex flex-wrap gap-4 justify-center">
                            {practiceWords.map(word => <span key={word} className="bg-slate-200 dark:bg-slate-700 text-sky-700 dark:text-sky-300 px-4 py-2 rounded-full text-xl font-mono">{word}</span>)}
                        </div>
                    </div>
                    
                    <p className="text-slate-500 dark:text-slate-400">You'll have {DRILL_TIMER_SECONDS} seconds to read the words aloud. Don't worry about rushing, focus on clarity.</p>

                    <div className="!mt-8">
                        <Button onClick={handleStartDrill} size="lg" variant="primary">
                            <MicrophoneIcon /> Start {DRILL_TIMER_SECONDS}-Second Practice
                        </Button>
                    </div>
                </div>
            );
        case 'RECORDING':
            return (
                 <div className="w-full max-w-3xl text-center">
                    {renderHeader("Recording...")}
                    <div className="relative w-24 h-24 mx-auto mb-2">
                        <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 100 100">
                            <circle className="text-slate-300 dark:text-slate-700" strokeWidth="5" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" />
                            <circle
                            className="text-sky-500 dark:text-sky-400"
                            strokeWidth="5"
                            strokeDasharray={2 * Math.PI * 45}
                            strokeDashoffset={2 * Math.PI * 45 * (1 - timeLeft / DRILL_TIMER_SECONDS)}
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="transparent"
                            r="45"
                            cx="50"
                            cy="50"
                            style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
                            />
                        </svg>
                        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-3xl font-bold">{timeLeft}</span>
                    </div>
                    <VolumeVisualizer volume={volume} />
                    <div className="bg-slate-100 dark:bg-slate-800/50 rounded-lg p-4 mb-4 text-center">
                        <p className="text-slate-500 dark:text-slate-400">Read these words:</p>
                        <p className="text-sky-600 dark:text-sky-300 font-semibold text-lg">{practiceWords.join(', ')}</p>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-800/50 rounded-lg p-4 min-h-[80px] text-left text-slate-600 dark:text-slate-300 mb-6 border border-slate-300 dark:border-slate-700">
                        {transcription || <span className="italic text-slate-400 dark:text-slate-500">Your transcribed speech will appear here...</span>}
                    </div>
                    <Button onClick={handleStopDrill} size="lg" variant="danger">
                        <StopIcon /> Stop & Analyze
                    </Button>
                </div>
            );
        case 'ANALYZING':
            return (
                <div className="text-center">
                    {renderHeader("Analyzing")}
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500 dark:border-sky-400 mx-auto"></div>
                    <p className="mt-4 text-lg">Analyzing your pronunciation...</p>
                </div>
            );
        case 'RESULTS':
            const correctCount = analysis?.filter(a => a.correct).length || 0;
            const totalCount = analysis?.length || 0;
            return (
                <div className="w-full max-w-4xl space-y-6 animate-fade-in">
                    {renderHeader("Drill Results")}
                    
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700 text-center">
                        <p className="text-lg text-slate-500 dark:text-slate-400">You pronounced</p>
                        <p className="text-4xl font-bold text-sky-600 dark:text-sky-300 my-2">
                            {correctCount} <span className="text-2xl font-normal text-slate-500 dark:text-slate-400">/ {totalCount}</span>
                        </p>
                        <p className="text-lg text-slate-500 dark:text-slate-400">words correctly.</p>
                    </div>

                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-4 text-sky-600 dark:text-sky-300">Detailed Feedback</h3>
                        <div className="space-y-4">
                            {analysis?.map(({ word, correct, feedback }) => (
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
                        <p className="text-slate-500 dark:text-slate-400 italic">"{transcription || 'No speech was detected.'}"</p>
                    </div>

                    <div className="text-center pt-4 flex gap-4 justify-center">
                        <Button onClick={fetchWords} size="lg" variant="secondary">Try New Words</Button>
                        <Button onClick={onExit} size="lg" variant="primary">Finish Drill</Button>
                    </div>
                </div>
            );
    }
    
    return null;
};
