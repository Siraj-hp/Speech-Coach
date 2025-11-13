import { LiveServerMessage } from '@google/genai';

export enum AppState {
  IDLE,
  TOPIC_SELECTION,
  FETCHING_TOPIC,
  TOPIC_READY,
  RECORDING,
  ANALYZING,
  RESULTS,
  DRILL_SELECTION,
  HISTORY,
}

export interface AnalysisResult {
  analysis: string;
  improvedSpeech: string;
  pacing: number;
  tone: string;
  pauses: string;
  vocalVariety: string;
}

export interface TopicAndExamples {
  topic: string;
  exampleSentences: string[];
}

export interface FillerWordAnalysisResult {
  fillerWordCount: number;
  feedback: string;
  identifiedWords: string[];
}

export interface PronunciationFeedback {
  word: string;
  correct: boolean;
  feedback: string | null;
}

export type PronunciationAnalysisResult = PronunciationFeedback[];

// History Types
interface HistoryItemBase {
  id: number;
  date: string;
  transcription: string;
}

export interface SpeechHistoryItem extends HistoryItemBase {
  type: 'speech';
  topic: string;
  data: AnalysisResult;
}

export interface FillerWordHistoryItem extends HistoryItemBase {
  type: 'filler-word';
  data: FillerWordAnalysisResult;
}

export interface PronunciationHistoryItem extends HistoryItemBase {
  type: 'pronunciation';
  words: string[];
  data: PronunciationAnalysisResult;
}

export type HistoryItem = SpeechHistoryItem | FillerWordHistoryItem | PronunciationHistoryItem;