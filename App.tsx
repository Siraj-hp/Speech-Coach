
import React, { useState, useEffect, useCallback, useRef, useLayoutEffect } from 'react';
import { AppState, AnalysisResult } from './types';
// FIX: Import `analyzeSpeech` to be used in the analysis effect.
import { generateTopic, analyzeSpeech } from './services/geminiService';
import { useSpeechToText } from './hooks/useSpeechToText';
import { Button } from './components/Button';
import { MicrophoneIcon } from './components/icons/MicrophoneIcon';
import { StopIcon } from './components/icons/StopIcon';
import { SparklesIcon } from './components/icons/SparklesIcon';
import { BrainIcon } from './components/icons/BrainIcon';
import { DrillScreen } from './components/DrillScreen';
import { TargetIcon } from './components/icons/TargetIcon';
import { VolumeVisualizer } from './components/VolumeVisualizer';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { SunIcon } from './components/icons/SunIcon';
import { MoonIcon } from './components/icons/MoonIcon';
import { ClockIcon } from './components/icons/ClockIcon';
import { PauseIcon } from './components/icons/PauseIcon';
import { SoundWaveIcon } from './components/icons/SoundWaveIcon';
import { addHistoryItem } from './services/storageService';
import { HistoryScreen } from './components/HistoryScreen';
import { ArchiveIcon } from './components/icons/ArchiveIcon';
import { TopicSelectionScreen } from './components/TopicSelectionScreen';
import { SpeechBubbleIcon } from './components/icons/SpeechBubbleIcon';
import { XCircleIcon } from './components/icons/XCircleIcon';

const TIMER_SECONDS = 60;

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [topic, setTopic] = useState<string>('');
  const [exampleSentences, setExampleSentences] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');

  const { isRecording, transcription, startRecording, stopRecording, error: speechError, volume } = useSpeechToText();
  
  const timerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'dark' ? 'light' : 'dark');
  };

  const handleFetchTopic = useCallback(async (category: string) => {
    setError(null);
    setAppState(AppState.FETCHING_TOPIC);
    try {
      // Pass undefined for 'random' to get a completely random topic
      const { topic: newTopic, exampleSentences: newExamples } = await generateTopic(category === 'random' ? undefined : category);
      setTopic(newTopic);
      setExampleSentences(newExamples);
      setAppState(AppState.TOPIC_READY);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unknown error occurred while generating a topic.';
      setError(message);
      setAppState(AppState.IDLE);
      console.error("Error fetching topic:", err);
    }
  }, []);

  const handleStartRecording = useCallback(() => {
    setError(null);
    setAnalysis(null);
    startRecording();
    setAppState(AppState.RECORDING);
    setTimeLeft(TIMER_SECONDS);
  }, [startRecording]);

  const handleStopRecording = useCallback(() => {
    stopRecording();
    setAppState(AppState.ANALYZING);
  }, [stopRecording]);

  useEffect(() => {
    if (appState === AppState.RECORDING) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft(prevTime => {
          if (prevTime <= 1) {
            handleStopRecording();
            return 0;
          }
          return prevTime - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [appState, handleStopRecording]);
  
  useEffect(() => {
    if (speechError) {
      setError(speechError);
      setAppState(AppState.TOPIC_READY); // Go back to a safe state
    }
  }, [speechError]);

  useEffect(() => {
    const performAnalysis = async () => {
      if (appState === AppState.ANALYZING && transcription) {
        try {
          const result = await analyzeSpeech(transcription);
          setAnalysis(result);
          addHistoryItem({
            id: Date.now(),
            type: 'speech',
            date: new Date().toISOString(),
            topic: topic,
            transcription: transcription,
            data: result,
          });
          setAppState(AppState.RESULTS);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'An unknown error occurred while analyzing speech.';
          setError(message);
          setAppState(AppState.TOPIC_READY);
          console.error("Error analyzing speech:", err);
        }
      }
    };
    performAnalysis();
  }, [appState, transcription, topic]);

  const resetApp = () => {
    setAppState(AppState.IDLE);
    setTopic('');
    setExampleSentences([]);
    setAnalysis(null);
    setError(null);
    setTimeLeft(TIMER_SECONDS);
  };
  
  const renderContent = () => {
    switch (appState) {
      case AppState.IDLE:
        return (
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-2">Welcome to Speech Coach AI</h1>
            <p className="text-lg text-slate-500 dark:text-slate-400 mb-8">Hone your public speaking skills with instant AI feedback.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => setAppState(AppState.TOPIC_SELECTION)} size="lg" variant="primary">
                  <SpeechBubbleIcon />
                  Practice a Speech
                </Button>
                <Button onClick={() => setAppState(AppState.DRILL_SELECTION)} size="lg" variant="secondary">
                  <TargetIcon />
                  Practice Drills
                </Button>
                <Button onClick={() => setAppState(AppState.HISTORY)} size="lg" variant="secondary">
                  <ArchiveIcon />
                  View History
                </Button>
            </div>
          </div>
        );

      case AppState.TOPIC_SELECTION:
        return <TopicSelectionScreen onSelectCategory={handleFetchTopic} onExit={() => setAppState(AppState.IDLE)} />;

      case AppState.FETCHING_TOPIC:
        return <div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500 dark:border-sky-400 mx-auto"></div><p className="mt-4 text-lg">Generating a topic...</p></div>;
      
      case AppState.TOPIC_READY:
        return (
          <div className="text-center w-full max-w-2xl">
            <p className="text-slate-500 dark:text-slate-400 mb-2">Your topic is:</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-6 text-sky-600 dark:text-sky-300">"{topic}"</h2>
            
            {exampleSentences.length > 0 && (
              <div className="bg-slate-100 dark:bg-slate-800/50 p-6 rounded-lg border border-slate-300 dark:border-slate-700 mb-8 text-left animate-fade-in">
                <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <BrainIcon />
                  Stuck? Try one of these starters:
                </h3>
                <ul className="space-y-2">
                  {exampleSentences.map((sentence, index) => (
                    <li key={index} className="text-slate-500 dark:text-slate-400 pl-4 border-l-2 border-slate-300 dark:border-slate-600 italic">
                      "{sentence}"
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-slate-500 dark:text-slate-400 mb-6">You have 60 seconds to speak. Click below when you're ready.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button onClick={handleStartRecording} size="lg" variant="primary">
                <MicrophoneIcon />
                Start Speaking
              </Button>
              <Button onClick={() => setAppState(AppState.TOPIC_SELECTION)} size="lg" variant="secondary">
                <SparklesIcon />
                Get New Topic
              </Button>
            </div>
          </div>
        );

      case AppState.RECORDING:
        return (
          <div className="w-full max-w-3xl text-center">
             <div className="relative w-24 h-24 mx-auto mb-4">
              <svg className="absolute top-0 left-0 w-full h-full" viewBox="0 0 100 100">
                <circle className="text-slate-300 dark:text-slate-700" strokeWidth="5" stroke="currentColor" fill="transparent" r="45" cx="50" cy="50" />
                <circle
                  className="text-sky-500 dark:text-sky-400"
                  strokeWidth="5"
                  strokeDasharray={2 * Math.PI * 45}
                  strokeDashoffset={2 * Math.PI * 45 * (1 - timeLeft / TIMER_SECONDS)}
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
            <p className="text-slate-500 dark:text-slate-400 mb-4">Topic: <span className="text-sky-600 dark:text-sky-300 font-semibold">"{topic}"</span></p>
            <div className="bg-slate-100 dark:bg-slate-800/50 rounded-lg p-4 min-h-[120px] text-left text-slate-600 dark:text-slate-300 mb-6 border border-slate-300 dark:border-slate-700">
              {transcription ? (
                <>
                  <span>{transcription}</span>
                  <span className="inline-block w-0.5 h-5 bg-sky-500 animate-pulse ml-1 align-bottom"></span>
                </>
              ) : (
                <span className="italic text-slate-400 dark:text-slate-500">Your transcribed speech will appear here...</span>
              )}
            </div>
            <Button onClick={handleStopRecording} size="lg" variant="danger">
              <StopIcon />
              Stop & Analyze
            </Button>
          </div>
        );
        
      case AppState.ANALYZING:
         return <div className="text-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500 dark:border-sky-400 mx-auto"></div><p className="mt-4 text-lg">Analyzing your speech...</p></div>;

      case AppState.RESULTS:
        return (
          <div className="w-full max-w-4xl space-y-6 animate-fade-in">
            <h2 className="text-3xl md:text-4xl font-bold text-center">Your Feedback</h2>
            <div className="space-y-6">
              <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2 text-sky-600 dark:text-sky-300"><BrainIcon /> Analysis</h3>
                
                <div className="space-y-6">
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-1"><ClockIcon className="h-4 w-4" /> Pacing</h4>
                        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{analysis?.pacing} <span className="text-base font-normal">WPM</span></p>
                    </div>
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-1"><SpeechBubbleIcon className="h-4 w-4" /> Tone</h4>
                        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 capitalize">{analysis?.tone}</p>
                    </div>
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <h4 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2 mb-1"><PauseIcon className="h-4 w-4" /> Pauses</h4>
                        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 capitalize">{analysis?.pauses}</p>
                    </div>
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <h4 className="font-semibold mb-2 text-slate-700 dark:text-slate-200">Detailed Feedback</h4>
                        <div className="text-slate-600 dark:text-slate-300 space-y-4">
                            <MarkdownRenderer content={analysis?.analysis} />
                        </div>
                    </div>
                    <div className="p-4 bg-slate-200/50 dark:bg-slate-900/50 rounded-lg">
                        <h4 className="font-semibold mb-2 text-slate-700 dark:text-slate-200 flex items-center gap-2">
                            <SoundWaveIcon className="h-5 w-5" /> Vocal Variety
                        </h4>
                        <div className="text-slate-600 dark:text-slate-300 space-y-4">
                            <MarkdownRenderer content={analysis?.vocalVariety} />
                        </div>
                    </div>
                </div>
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                <h3 className="text-xl font-bold mb-3 flex items-center gap-2 text-green-600 dark:text-green-400"><SparklesIcon /> Improved Speech</h3>
                <blockquote className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap font-light italic border-l-4 border-green-600/50 dark:border-green-500/50 pl-4">
                    {analysis?.improvedSpeech}
                </blockquote>
              </div>
            </div>
            <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-lg border border-slate-300 dark:border-slate-700">
                <h3 className="text-xl font-bold mb-3">Original Transcription</h3>
                <p className="text-slate-500 dark:text-slate-400 italic">"{transcription}"</p>
            </div>
            <div className="text-center pt-4">
              <Button onClick={() => setAppState(AppState.TOPIC_SELECTION)} size="lg">Try Another Topic</Button>
            </div>
          </div>
        );
      
      case AppState.DRILL_SELECTION:
        return <DrillScreen onExit={() => setAppState(AppState.IDLE)} />;
      
      case AppState.HISTORY:
        return <HistoryScreen onExit={() => setAppState(AppState.IDLE)} />;
    }
  };

  return (
    <div className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white transition-colors duration-300">
      <main className="min-h-screen w-full flex flex-col items-center justify-center p-4 md:p-8">
        <div className="w-full max-w-5xl bg-white/50 dark:bg-slate-800/30 backdrop-blur-sm border border-slate-300 dark:border-slate-700 rounded-2xl flex items-center justify-center p-8 md:p-12 min-h-[500px]">
          {error ? (
            <div className="text-center w-full max-w-lg">
              <div className="bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 dark:border-red-500/50 rounded-lg p-6">
                <XCircleIcon className="h-12 w-12 text-red-500 dark:text-red-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">An Error Occurred</h3>
                <p className="text-red-500 dark:text-red-300 mb-6">{error}</p>
                <Button onClick={resetApp} variant="danger">
                  Start Over
                </Button>
              </div>
            </div>
          ) : (
            renderContent()
          )}
        </div>
      </main>
       <footer className="w-full max-w-5xl mx-auto px-8 pb-4 -mt-8 flex justify-between items-center text-slate-600 dark:text-slate-500 text-sm">
        <span>Powered by Google Gemini</span>
        <button
          onClick={toggleTheme}
          className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </footer>
    </div>
  );
}
