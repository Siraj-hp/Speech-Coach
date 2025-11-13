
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

    if (!process.env.API_KEY) {
        setError("API key is not configured. This feature requires a valid API key to connect to the speech service.");
        setIsRecording(false);
        return;
    }

    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;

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
                    setError('A network connection error occurred during speech recognition. Please check your internet and try again.');
                    stopRecording();
                },
                onclose: (e: CloseEvent) => {
                    console.log('Session closed.');
                    if (!e.wasClean) {
                        setError("The connection to the speech service was unexpectedly closed. Please try again.");
                        stopRecording();
                    }
                },
            },
        });

    } catch (err: unknown) {
        console.error('Failed to get user media:', err);
        if (err instanceof DOMException) {
            if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                setError('Microphone access was denied. Please allow microphone access in your browser settings to use this feature.');
            } else if (err.name === 'NotFoundError') {
                setError('No microphone was found. Please ensure a microphone is connected and enabled.');
            } else {
                setError(`Could not access microphone: ${err.message}. Please check your browser settings and hardware.`);
            }
        } else {
            setError('An unexpected error occurred while trying to access the microphone.');
        }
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
