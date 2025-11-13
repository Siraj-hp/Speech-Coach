import { useState, useCallback, useRef, useEffect } from 'react';
// FIX: 'LiveSession' is not an exported member of '@google/genai'. It has been removed.
// 'LiveServerMessage' is imported to type the 'onmessage' callback parameter.
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";

// Helper function to encode raw audio data to base64
function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// FIX: Define a local interface for the session object since 'LiveSession' is not exported from the library.
interface LiveSession {
  sendRealtimeInput(input: { media: { data: string; mimeType: string; } }): void;
  close(): void;
}

export function useSpeechToText() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const finalTranscriptionRef = useRef('');
  const fullTranscriptionRef = useRef('');

  const stopRecording = useCallback(async () => {
    if (!isRecording) return;
    
    setVolume(0);
    setIsRecording(false);

    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      await audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }
    
    if (sessionPromiseRef.current) {
        try {
            const session = await sessionPromiseRef.current;
            session.close();
        } catch (e) {
            console.error('Error closing session:', e);
        } finally {
            sessionPromiseRef.current = null;
        }
    }
    setTranscription(fullTranscriptionRef.current);
  }, [isRecording]);

  const startRecording = useCallback(async () => {
    if (isRecording) return;

    setError(null);
    setTranscription('');
    fullTranscriptionRef.current = '';
    finalTranscriptionRef.current = '';


    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

        sessionPromiseRef.current = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            config: {
                responseModalities: [Modality.AUDIO],
                inputAudioTranscription: {},
                speechConfig: {
                    // FIX: Corrected property from `languageCodes` to `languageCode` and changed value to a string.
                    languageCode: 'en-US',
                },
            },
            callbacks: {
                onopen: () => {
                    setIsRecording(true);
                    // Fix: Cast window to `any` to support `webkitAudioContext` for cross-browser compatibility.
                    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                    mediaStreamSourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
                    processorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                    
                    processorRef.current.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);

                        let sum = 0.0;
                        for (let i = 0; i < inputData.length; i++) {
                            sum += inputData[i] * inputData[i];
                        }
                        const rms = Math.sqrt(sum / inputData.length);
                        const volumeLevel = Math.min(1, rms * 7);
                        setVolume(volumeLevel);

                        const l = inputData.length;
                        const int16 = new Int16Array(l);
                        for (let i = 0; i < l; i++) {
                            int16[i] = inputData[i] * 32768;
                        }
                        const pcmBlob = {
                            data: encode(new Uint8Array(int16.buffer)),
                            mimeType: 'audio/pcm;rate=16000',
                        };
                        if (sessionPromiseRef.current) {
                           sessionPromiseRef.current.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                           });
                        }
                    };

                    mediaStreamSourceRef.current.connect(processorRef.current);
                    processorRef.current.connect(audioContextRef.current.destination);
                },
                // FIX: Property 'isFinal' does not exist on type 'Transcription'. The logic has been updated to follow the
                // Gemini API documentation by appending transcription chunks and using `turnComplete` to delineate utterances.
                onmessage: (message: LiveServerMessage) => {
                    if (message.serverContent?.inputTranscription) {
                        const text = message.serverContent.inputTranscription.text;
                        fullTranscriptionRef.current += text;
                        setTranscription(fullTranscriptionRef.current);
                    }
                    if (message.serverContent?.turnComplete) {
                        // A turn is complete, which means an utterance has finished.
                        // Add a space for readability before the next utterance begins.
                        fullTranscriptionRef.current += ' ';
                        finalTranscriptionRef.current = fullTranscriptionRef.current;
                        setTranscription(finalTranscriptionRef.current);
                    }
                },
                onerror: (e) => {
                    console.error('Session error:', e);
                    setError('A connection error occurred.');
                    stopRecording();
                },
                onclose: () => {
                    console.log('Session closed.');
                },
            },
        });

    } catch (err) {
      console.error('Failed to start recording:', err);
      setError('Could not access microphone. Please check permissions.');
      setIsRecording(false);
    }
  }, [isRecording, stopRecording]);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      stopRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isRecording, transcription, startRecording, stopRecording, error, volume };
}
