export interface PronunciationAnalysis {
  score: number;
  grade: '매우 명료' | '양호' | '보완 필요';
  fillerCount: number;
  fillerWords: string[];
  clarityFeedback: string;
  tip: string;
}

export interface SpeedAnalysis {
  score: number;
  syllablesPerMinute: number;
  wordsPerMinute: number;
  syllableCount: number;
  durationSeconds: number;
  speakingRatio: number;
  paceLabel: '매우 빠름' | '약간 빠름' | '적정 속도' | '약간 느림' | '매우 느림';
  feedback: string;
  tip: string;
}

export interface AccuracyAnalysis {
  score: number;
  isHeadFirst: boolean;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
  improvedAnswer: string;
}

export interface SpeechAnalysisResult {
  hasSpeech: boolean;
  transcript: string;
  overallScore: number;
  overallSummary: string;
  pronunciation: PronunciationAnalysis;
  speed: SpeedAnalysis;
  accuracy: AccuracyAnalysis;
}

export interface PracticeHistoryEntry {
  id: string;
  questionId: number;
  questionText: string;
  categoryTitle: string;
  createdAt: string;
  durationSeconds: number;
  analysis: SpeechAnalysisResult;
}
