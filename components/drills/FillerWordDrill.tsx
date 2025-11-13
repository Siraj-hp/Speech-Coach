
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import { analyzeFillerWords } from '../../services/geminiService';
import { FillerWordAnalysisResult } from '../../types';
import { Button } from '../Button';
import { MicrophoneIcon } from '../icons/MicrophoneIcon';
import { StopIcon } from '../icons/StopIcon';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { PauseIcon } from '../icons/PauseIcon';
import { XCircleIcon } from '../icons/XCircleIcon';
import { CheckCircleIcon } from '../icons/CheckCircleIcon';
import { VolumeVisualizer } from '../VolumeVisualizer';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { addHistoryItem } from '../../services/storageService';


type DrillState = 'INSTRUCTIONS' | 'RECORDING' | 'ANALYZING' | 'RESULTS';
const DRILL_TIMER_SECONDS = 30;
const FILLER_WORDS = ["um", "uh", "er", "ah", "like", "okay", "right", "so", "you know", "I mean", "basically", "actually"];
const PRACTICE_SENTENCES = [
    "The most interesting place I've ever visited is...",
    "If I could have any superpower, it would be...",
    "My favorite hobby is... because it helps me relax.",
    "A skill I would love to learn is...",
];

export const FillerWordDrill: React.FC<{ onExit: () => void }> = ({ onExit }) => {
    const [drillState, setDrillState] = useState<DrillState>('INSTRUCTIONS');
    const [analysis, setAnalysis] = useState<FillerWordAnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [timeLeft, setTimeLeft] = useState(DRILL_TIMER_SECONDS);
    
    const { isRecording, transcription, startRecording, stopRecording, error: speechError, volume } = useSpeechToText();
    const timerRef = useRef<number | null>(null);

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
                    const result = await analyzeFillerWords(transcription);
                    addHistoryItem({
                        id: Date.now(),
                        type: 'filler-word',
                        date: new Date().toISOString(),
                        transcription,
                        data: result,
                    });
                    setAnalysis(result);
                    setDrillState('RESULTS');
                } catch(err) {
                    const message = err instanceof Error ? err.message : 'An unknown error occurred while analyzing drill results.';
                    setError(message);
                    setDrillState('INSTRUCTIONS');
                    console.error(err);
                }
            } else if(drillState === 'ANALYZING' && !transcription) {
                const result = { fillerWordCount: 0, identifiedWords: [], feedback: "No speech was detected. Try speaking a bit louder next time!" };
                addHistoryItem({
                    id: Date.now(),
                    type: 'filler-word',
                    date: new Date().toISOString(),
                    transcription: "No speech detected.",
                    data: result,
                });
                setAnalysis(result);
                setDrillState('RESULTS');
            }
        };
        performAnalysis();
    }, [drillState, transcription]);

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
                    <Button onClick={() => { setError(null); setDrillState('INSTRUCTIONS'); }} variant="danger">
                        Try Again
                    </Button>
                </div>
            </div>
        )
    }

    switch (drillState) {
        case 'INSTRUCTIONS':
            return (
                <div className="w-full max-w-4xl animate-fade-in space-y-6">
                    {renderHeader("Filler Word Elimination")}
                    <p className="text-slate-600 dark:text-slate-300 text-lg text-center">This drill helps you speak more clearly and confidently. The goal is to replace filler words with thoughtful pauses.</p>
                    
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-3 flex items-center gap-2 text-sky-600 dark:text-sky-300"><PauseIcon /> The Power of the Pause</h3>
                        <p className="text-slate-500 dark:text-slate-400">When you feel an "um" or "like" coming, simply pause instead. Taking a silent moment to gather your thoughts sounds much more confident than using a filler word.</p>
                    </div>

                     <div className="grid md:grid-cols-2 gap-6 text-left">
                        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-red-500/30">
                            <h4 className="text-lg font-semibold mb-3 flex items-center gap-2 text-red-500 dark:text-red-400"><XCircleIcon /> Instead of this...</h4>
                            <p className="text-slate-500 dark:text-slate-400 italic">"My favorite hobby is, <span className="text-red-500 dark:text-red-400 font-bold">like</span>, hiking because, <span className="text-red-500 dark:text-red-400 font-bold">um</span>, it helps me, <span className="text-red-500 dark:text-red-400 font-bold">you know</span>, relax."</p>
                        </div>
                         <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-green-500/30">
                            <h4 className="text-lg font-semibold mb-3 flex items-center gap-2 text-green-600 dark:text-green-400"><CheckCircleIcon /> Try this...</h4>
                            <p className="text-slate-500 dark:text-slate-400 italic">"My favorite hobby is hiking... [brief pause] ...because it helps me relax."</p>
                        </div>
                    </div>

                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-3 text-sky-600 dark:text-sky-300">Words to Avoid</h3>
                        <div className="flex flex-wrap gap-2">
                            {FILLER_WORDS.map(word => <span key={word} className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-full text-sm">{word}</span>)}
                        </div>
                    </div>
                    
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-3 text-sky-600 dark:text-sky-300">Practice Sentences</h3>
                        <ul className="list-disc list-inside text-slate-500 dark:text-slate-400 space-y-2">
                            {PRACTICE_SENTENCES.map((sentence, i) => <li key={i}>{sentence}</li>)}
                        </ul>
                        <p className="text-sm text-slate-400 dark:text-slate-500 mt-4">You can read these or speak freely on any topic.</p>
                    </div>

                    <div className="text-center !mt-8">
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
                    <div className="bg-slate-100 dark:bg-slate-800/50 rounded-lg p-4 min-h-[120px] text-left text-slate-600 dark:text-slate-300 mb-6 border border-slate-300 dark:border-slate-700">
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
                    <p className="mt-4 text-lg">Checking for filler words...</p>
                </div>
            );
        case 'RESULTS':
            return (
                <div className="w-full max-w-4xl space-y-6 animate-fade-in">
                    {renderHeader("Drill Results")}
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center">
                            <p className="text-slate-500 dark:text-slate-400 text-lg">Filler Words Used</p>
                            <p className={`text-6xl font-bold ${analysis && analysis.fillerWordCount > 0 ? 'text-amber-500 dark:text-amber-400' : 'text-green-600 dark:text-green-400'}`}>{analysis?.fillerWordCount}</p>
                        </div>
                        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                             <h3 className="text-xl font-semibold mb-3 text-sky-600 dark:text-sky-300">Words Identified</h3>
                             {analysis && analysis.identifiedWords.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {analysis.identifiedWords.map((word, i) => <span key={i} className="bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-full">{word}</span>)}
                                </div>
                             ) : (
                                <p className="text-slate-500 dark:text-slate-400">Great job! No common filler words detected.</p>
                             )}
                        </div>
                    </div>
                    <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-semibold mb-3 text-sky-600 dark:text-sky-300">Feedback</h3>
                        <div className="text-slate-600 dark:text-slate-300 space-y-4">
                            <MarkdownRenderer content={analysis?.feedback} />
                        </div>
                    </div>
                     <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                        <h3 className="text-xl font-bold mb-3">Your Transcription</h3>
                        <p className="text-slate-500 dark:text-slate-400 italic">"{transcription}"</p>
                    </div>
                    <div className="text-center pt-4 flex gap-4 justify-center">
                        <Button onClick={() => setDrillState('INSTRUCTIONS')} size="lg" variant="secondary">Try Again</Button>
                        <Button onClick={onExit} size="lg" variant="primary">Finish Drill</Button>
                    </div>
                </div>
            );
    }
    
    return null;
};
