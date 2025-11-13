
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, FillerWordAnalysisResult, PronunciationAnalysisResult, TopicAndExamples } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateTopic(category?: string): Promise<TopicAndExamples> {
  if (!process.env.API_KEY) {
    throw new Error("API key is not configured. Please set the API_KEY environment variable.");
  }
  
  const categoryInstruction = category 
    ? `Generate one simple and engaging topic in the "${category}" category`
    : 'Generate one simple and engaging random topic';

  const prompt = `
    ${categoryInstruction} for a one-minute impromptu speech, suitable for a beginner.
    The topic should be very simple and universally understood.
    Also, provide 3 short, distinct example sentences a user could use to start their speech on this topic.
    The topic must be safe for work.
    Return the response as a JSON object with two keys: "topic" (a string) and "exampleSentences" (an array of strings).
  `;
  
  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
              topic: { 
                  type: Type.STRING,
                  description: "A simple and engaging topic for a one-minute speech."
              },
              exampleSentences: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "An array of 3 example sentences to start the speech."
              }
          },
          required: ["topic", "exampleSentences"]
        }
      }
    });
    
    responseText = response.text;
    const result = JSON.parse(responseText);
    // Clean up potential markdown
    result.topic = result.topic.trim().replace(/["*]/g, '');
    return result as TopicAndExamples;
  } catch (e) {
    if (e instanceof SyntaxError) { // JSON parsing error
      console.error("Failed to parse Gemini topic generation response:", responseText, e);
      throw new Error("Failed to generate topic: The response from the AI was not in the expected format.");
    }
    console.error("Gemini API error in generateTopic:", e);
    throw new Error("Failed to generate topic: Could not connect to the AI service. This might be a network issue or an invalid API key.");
  }
}


export async function analyzeSpeech(transcription: string): Promise<AnalysisResult> {
    if (!process.env.API_KEY) {
        throw new Error("API key is not configured. Please set the API_KEY environment variable.");
    }

    const prompt = `
    You are an expert English speech coach. The user has just spoken for one minute on a given topic. Below is the full transcription of their speech.

    IMPORTANT: The transcription is from a speech-to-text service and may contain errors or be in a language other than English. If the transcription is clearly not in English, is nonsensical, or too short to analyze (e.g. less than 10 words), your response must reflect this. Set "pacing" to 0, and for all other string fields, return a helpful message like 'Cannot analyze non-English or very short speech.'

    Otherwise, provide a comprehensive analysis:
    1.  **Pacing**: Calculate the words per minute (WPM). A conversational pace is typically between 140-160 WPM. Return this as an integer.
    2.  **Tone**: Describe the overall tone of the speech in one or two words (e.g., 'Confident', 'Engaging', 'Hesitant', 'Monotone').
    3.  **Pauses**: Analyze the use of pauses. Describe the pause usage in one or two words (e.g., 'Effective', 'Frequent', 'Lengthy', 'Good').
    4.  **Vocal Variety**: Analyze the speech for vocal variety, considering pitch and intonation from the transcription's content and flow. Is the delivery engaging or monotone? Provide specific, actionable tips to improve. For example, suggest emphasizing certain words, varying pitch to convey emotion, or using intonation to highlight key points. This should be a separate paragraph of feedback formatted with markdown.
    5.  **Constructive Analysis**: Provide a detailed analysis of their speech, focusing on clarity, coherence, and confidence. Use markdown for formatting (e.g., bullet points for specific suggestions like '* Suggestion 1...'). The analysis should be encouraging and around 150-200 words.
    6.  **Improved Speech**: Rewrite and improve the sentences from their speech. Correct any grammatical errors, improve vocabulary, and enhance sentence structure to make it sound more natural and fluent. Present the improved version as a clean block of text.

    Format your response as a JSON object with six keys: "pacing", "tone", "pauses", "vocalVariety", "analysis", and "improvedSpeech".

    Transcription:
    ---
    ${transcription}
    ---
  `;

  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
              pacing: {
                  type: Type.INTEGER,
                  description: "The user's speaking pace in words per minute (WPM)."
              },
              tone: {
                  type: Type.STRING,
                  description: "A one or two-word description of the user's vocal tone (e.g., 'Confident', 'Hesitant')."
              },
              pauses: {
                  type: Type.STRING,
                  description: "A one or two-word analysis of the user's use of pauses (e.g., 'Effective', 'Frequent')."
              },
              vocalVariety: {
                  type: Type.STRING,
                  description: "Analysis of vocal variety with actionable tips to avoid monotone delivery, based on the transcription's content and flow. Formatted with markdown."
              },
              analysis: {
                  type: Type.STRING,
                  description: "Constructive analysis of the user's speech, around 150-200 words. Formatted with markdown."
              },
              improvedSpeech: {
                  type: Type.STRING,
                  description: "The user's speech, rewritten and improved for clarity, grammar, and fluency."
              }
          },
          required: ["pacing", "tone", "pauses", "vocalVariety", "analysis", "improvedSpeech"]
        }
      },
    });

    responseText = response.text;
    const result = JSON.parse(responseText);
    return result as AnalysisResult;
  } catch (e) {
    if (e instanceof SyntaxError) {
      console.error("Failed to parse Gemini analysis response:", responseText, e);
      throw new Error("Failed to analyze speech: The analysis from the AI was not in the expected format.");
    }
    console.error("Gemini API error in analyzeSpeech:", e);
    throw new Error("Failed to analyze speech: Could not connect to the AI service. This might be a network issue or an invalid API key.");
  }
}


export async function analyzeFillerWords(transcription: string): Promise<FillerWordAnalysisResult> {
    if (!process.env.API_KEY) {
        throw new Error("API key is not configured. Please set the API_KEY environment variable.");
    }
    const fillerWords = ["um", "uh", "er", "ah", "like", "okay", "right", "so", "you know", "I mean", "basically", "actually"];
    
    const prompt = `
    You are an expert speech coach focusing on filler words. The user has just completed a practice drill.
    Your task is to analyze the provided transcription for the use of common filler words.

    The list of filler words to check for is: ${fillerWords.join(', ')}.

    Your analysis should be strict.
    1.  Count the total number of filler words used from the list.
    2.  List the specific filler words that were identified.
    3.  Provide brief, constructive, and encouraging feedback to help the user reduce their use of filler words in the future. Use markdown for formatting, such as bullet points for tips (e.g., '* Tip 1...').

    Format your response as a JSON object with three keys: "fillerWordCount", "identifiedWords", and "feedback".

    Transcription:
    ---
    ${transcription}
    ---
  `;

  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
              fillerWordCount: {
                  type: Type.INTEGER,
                  description: "The total count of filler words found in the transcription."
              },
              identifiedWords: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "A list of the specific filler words identified in the speech."
              },
              feedback: {
                  type: Type.STRING,
                  description: "Constructive feedback on filler word usage, formatted with markdown."
              }
          },
          required: ["fillerWordCount", "identifiedWords", "feedback"]
        }
      },
    });

    responseText = response.text;
    const result = JSON.parse(responseText);
    return result as FillerWordAnalysisResult;
  } catch (e) {
    if (e instanceof SyntaxError) {
        console.error("Failed to parse Gemini filler word analysis response:", responseText, e);
        throw new Error("Failed to analyze filler words: The analysis from the AI was not in the expected format.");
    }
    console.error("Gemini API error in analyzeFillerWords:", e);
    throw new Error("Failed to analyze filler words: Could not connect to the AI service. This might be a network issue or an invalid API key.");
  }
}

export async function generatePronunciationWords(): Promise<string[]> {
  if (!process.env.API_KEY) {
    throw new Error("API key is not configured. Please set the API_KEY environment variable.");
  }
  
  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Generate a list of 10 commonly mispronounced English words appropriate for a non-native speaker looking to improve their pronunciation. Return the list as a JSON array of strings.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING,
            description: "A commonly mispronounced English word.",
          }
        }
      }
    });

    responseText = response.text;
    const result = JSON.parse(responseText);
    return result as string[];
  } catch (e) {
    if (e instanceof SyntaxError) {
      console.error("Failed to parse Gemini word generation response:", responseText, e);
      throw new Error("Failed to generate pronunciation words: The words from the AI were not in the expected format.");
    }
    console.error("Gemini API error in generatePronunciationWords:", e);
    throw new Error("Failed to generate pronunciation words: Could not connect to the AI service. This might be a network issue or an invalid API key.");
  }
}

export async function analyzePronunciation(targetWords: string[], transcription: string): Promise<PronunciationAnalysisResult> {
  if (!process.env.API_KEY) {
    throw new Error("API key is not configured. Please set the API_KEY environment variable.");
  }

  const prompt = `
    You are an expert English pronunciation coach. The user was given a list of words to pronounce.
    Your task is to analyze the provided transcription and determine if the user pronounced each target word correctly.

    The list of target words is: ${targetWords.join(', ')}.

    Analyze the transcription very carefully. For each word in the target list:
    1. Determine if it was pronounced correctly. The transcription may have recognition errors, so be lenient if the transcribed word is phonetically very close to the target word (e.g., 'col-on-el' for 'colonel').
    2. If a word was mispronounced, provide brief, specific, and helpful feedback. For example, if the target was 'espresso' and the user said 'expresso', your feedback should be "It sounds like you said 'expresso'. Remember, there is no 'x' sound in this word."
    3. If the word was pronounced correctly, set feedback to null.

    Format your response as a JSON array of objects. Each object should have three keys: "word" (the target word), "correct" (a boolean), and "feedback" (a string or null).

    Target Words:
    ---
    ${JSON.stringify(targetWords)}
    ---

    User's Transcription:
    ---
    ${transcription}
    ---
  `;

  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              word: {
                type: Type.STRING,
                description: "The target word being analyzed."
              },
              correct: {
                type: Type.BOOLEAN,
                description: "Whether the user's pronunciation was deemed correct."
              },
              feedback: {
                type: Type.STRING,
                description: "Helpful feedback if mispronounced, otherwise null."
              }
            },
            required: ["word", "correct", "feedback"],
          }
        }
      },
    });

    responseText = response.text;
    const result = JSON.parse(responseText);
    return result as PronunciationAnalysisResult;
  } catch (e) {
    if (e instanceof SyntaxError) {
      console.error("Failed to parse Gemini pronunciation analysis response:", responseText, e);
      throw new Error("Failed to analyze pronunciation: The analysis from the AI was not in the expected format.");
    }
    console.error("Gemini API error in analyzePronunciation:", e);
    throw new Error("Failed to analyze pronunciation: Could not connect to the AI service. This might be a network issue or an invalid API key.");
  }
}
