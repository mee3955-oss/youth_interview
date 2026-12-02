import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Link2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Square,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  InterviewQuestion,
} from '../data/interviewQuestions';
import type {
  PracticeHistoryEntry,
  SpeechAnalysisResult,
} from '../types/speechAnalysis';
import { MicrophoneWavRecorder } from '../utils/audioRecorder';
import { AnalysisReport } from './AnalysisReport';

interface SpeechInterviewStudioProps {
  questions: InterviewQuestion[];
  currentQuestion: InterviewQuestion;
  memorizedIds: number[];
  onSelectQuestion: (question: InterviewQuestion) => void;
  onToggleMemorized: (id: number) => void;
  onSaveHistory: (entry: PracticeHistoryEntry) => void;
}

const DEFAULT_SECONDS = 40;
const IDLE_BARS = Array.from({ length: 16 }, () => 0.14);

export const SpeechInterviewStudio: React.FC<SpeechInterviewStudioProps> = ({
  questions,
  currentQuestion,
  memorizedIds,
  onSelectQuestion,
  onToggleMemorized,
  onSaveHistory,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>(
    'all'
  );
  const [onlyUnmemorized, setOnlyUnmemorized] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Microphone recording & analysis state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingElapsed, setRecordingElapsed] = useState<number>(0);
  const [waveformBars, setWaveformBars] = useState<number[]>(IDLE_BARS);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<SpeechAnalysisResult | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedQuestionLink, setCopiedQuestionLink] = useState<boolean>(false);

  const recorderRef = useRef<MicrophoneWavRecorder | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const pool = useMemo(() => {
    return questions.filter((q) => {
      if (selectedCategory !== 'all' && q.categoryId !== selectedCategory) {
        return false;
      }
      if (onlyUnmemorized && memorizedIds.includes(q.id)) {
        return false;
      }
      return true;
    });
  }, [questions, selectedCategory, onlyUnmemorized, memorizedIds]);

  // Countdown timer
  useEffect(() => {
    if (!isTimerRunning) return;
    if (secondsLeft <= 0) {
      setIsTimerRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTimerRunning, secondsLeft]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) return;
    const interval = window.setInterval(() => {
      setRecordingElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRecording]);

  // Cleanup recorder and audio URL on unmount
  useEffect(() => {
    return () => {
      recorderRef.current?.abort();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  // Reset per-question transient analysis when question changes
  useEffect(() => {
    setShowAnswer(false);
    setAnalysis(null);
    setErrorMessage(null);
    setSecondsLeft(DEFAULT_SECONDS);
    setIsTimerRunning(false);
    setRecordingElapsed(0);
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setRecordedAudioUrl(null);
  }, [currentQuestion.id]);

  const currentCategory = useMemo(
    () => CATEGORIES.find((c) => c.id === currentQuestion.categoryId),
    [currentQuestion.categoryId]
  );

  const isCurrentMemorized = memorizedIds.includes(currentQuestion.id);

  const handleStartMicRecording = async () => {
    if (isRecording || isAnalyzing) return;
    setErrorMessage(null);
    setAnalysis(null);

    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setRecordedAudioUrl(null);

    const recorder = new MicrophoneWavRecorder();
    recorderRef.current = recorder;

    try {
      await recorder.start((bars) => {
        setWaveformBars(bars);
      });
      setIsRecording(true);
      setRecordingElapsed(0);
      setSecondsLeft(DEFAULT_SECONDS);
      setIsTimerRunning(true);
    } catch (err) {
      recorder.abort();
      recorderRef.current = null;
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '마이크를 시작할 수 없습니다. 권한 설정을 확인해 주세요.'
      );
    }
  };

  const handleStopAndAnalyze = async () => {
    if (!isRecording || !recorderRef.current) return;
    setIsRecording(false);
    setIsTimerRunning(false);
    setWaveformBars(IDLE_BARS);
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const recorded = await recorderRef.current.stop();
      recorderRef.current = null;

      audioUrlRef.current = recorded.audioUrl;
      setRecordedAudioUrl(recorded.audioUrl);

      if (recorded.durationSeconds < 1.0) {
        setIsAnalyzing(false);
        setErrorMessage(
          '녹음 시간이 1초 미만입니다. 마이크에 대고 한 문장 이상 말씀한 뒤 종료해 주세요.'
        );
        return;
      }

      const response = await fetch('/api/analyze-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: recorded.base64,
          mimeType: recorded.mimeType,
          question: currentQuestion.question,
          keywords: currentQuestion.keywords,
          sampleAnswer: currentQuestion.sampleAnswer,
          updateNote: currentQuestion.updateNote ?? '',
          durationSeconds: recorded.durationSeconds,
          speakingRatio: recorded.speakingRatio,
        }),
      });

      const payload = (await response.json()) as
        | SpeechAnalysisResult
        | { error?: string };

      if (!response.ok) {
        throw new Error(
          'error' in payload && payload.error
            ? payload.error
            : '음성 분석 서버 응답에 문제가 발생했습니다.'
        );
      }

      const result = payload as SpeechAnalysisResult;
      setAnalysis(result);

      if (result.hasSpeech) {
        onSaveHistory({
          id: `${Date.now()}-${currentQuestion.id}`,
          questionId: currentQuestion.id,
          questionText: currentQuestion.question,
          categoryTitle: currentCategory
            ? `${currentCategory.code}. ${currentCategory.shortTitle}`
            : '',
          createdAt: new Date().toISOString(),
          durationSeconds: Math.round(recorded.durationSeconds * 10) / 10,
          analysis: result,
        });
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : '음성 분석 처리 중 오류가 발생했습니다.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const pickRandomQuestion = () => {
    if (isRecording) {
      recorderRef.current?.abort();
      recorderRef.current = null;
      setIsRecording(false);
      setWaveformBars(IDLE_BARS);
    }
    const effectivePool = pool.length > 0 ? pool : questions;
    const candidates =
      effectivePool.length > 1
        ? effectivePool.filter((q) => q.id !== currentQuestion.id)
        : effectivePool;
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    if (next) {
      onSelectQuestion(next);
    }
  };

  const resetTimer = () => {
    if (isRecording) {
      recorderRef.current?.abort();
      recorderRef.current = null;
      setIsRecording(false);
      setWaveformBars(IDLE_BARS);
    }
    setIsTimerRunning(false);
    setSecondsLeft(DEFAULT_SECONDS);
    setRecordingElapsed(0);
  };

  const handleCopyQuestionLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('q', String(currentQuestion.id));
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedQuestionLink(true);
      window.setTimeout(() => setCopiedQuestionLink(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="studio-heading"
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
      >
        {/* Header Row (matches screenshot clean editorial layout) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700 mb-1.5">
              40초 두괄식 실전 말하기 연습 · 마이크 음성 분석
            </p>
            <h1
              id="studio-heading"
              className="text-2xl font-bold tracking-tight text-slate-900"
            >
              모의 면접 랜덤 질문 시뮬레이터
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              다대다 집단 면접 기준인 30~40초 이내로 마이크에 직접 답변하면 발음, 빠르기, 내용의 정확성을 분석해 드립니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <select
              aria-label="연습 영역 선택"
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value as CategoryId | 'all')
              }
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
            >
              <option value="all">전체 5대 영역</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.code}. {cat.shortTitle}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyUnmemorized}
                onChange={(e) => setOnlyUnmemorized(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span className="whitespace-nowrap">
                미암기 문항만 ({pool.length}개)
              </span>
            </label>
          </div>
        </div>

        {/* Timer + Microphone Recorder Control Strip */}
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-5 bg-slate-50 border border-slate-200 rounded-xl">
          <div className="flex flex-wrap items-center gap-4">
            <div
              className={`font-mono-tabular text-3xl font-bold tracking-tight ${
                isRecording
                  ? secondsLeft <= 10
                    ? 'text-red-700'
                    : 'text-blue-700'
                  : secondsLeft <= 10
                  ? 'text-red-700'
                  : 'text-slate-900'
              }`}
            >
              00:{String(secondsLeft).padStart(2, '0')}
            </div>

            {/* Live Audio Waveform Bars */}
            <div
              aria-label="마이크 입력 파형"
              className="flex items-center gap-1 h-8 px-2"
            >
              {waveformBars.map((level, idx) => (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-all duration-75 ${
                    isRecording ? 'bg-blue-700' : 'bg-slate-300'
                  }`}
                  style={{
                    height: `${Math.round(level * 28)}px`,
                  }}
                />
              ))}
            </div>

            <div className="text-xs text-slate-600">
              {isRecording ? (
                <span className="font-semibold text-red-700">
                  녹음 중 ({recordingElapsed}초 경과) · 말씀이 끝나면 분석 버튼을 눌러주세요
                </span>
              ) : isAnalyzing ? (
                <span className="font-semibold text-blue-700">
                  음성 분석 중입니다...
                </span>
              ) : secondsLeft === 0 ? (
                '40초 종료 — 결론과 핵심을 정리해 마무리하세요'
              ) : isTimerRunning ? (
                '무음 타이머 진행 중'
              ) : (
                '마이크로 답변 시작 버튼을 눌러 바로 말씀하세요'
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isRecording ? (
              <button
                type="button"
                onClick={handleStartMicRecording}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:bg-slate-300 transition-colors whitespace-nowrap shrink-0"
              >
                <Mic className="w-4 h-4" />
                <span>마이크로 답변 시작</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopAndAnalyze}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>답변 종료 및 분석</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsTimerRunning((prev) => !prev)}
              disabled={isRecording || isAnalyzing}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isTimerRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>일시정지</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>타이머만</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetTimer}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>초기화</span>
            </button>

            <button
              type="button"
              onClick={pickRandomQuestion}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>다음 랜덤 질문</span>
            </button>
          </div>
        </div>

        {/* Active Question Card */}
        <div className="mt-5 p-6 border border-slate-200 rounded-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono-tabular font-semibold text-slate-700">
                Q{String(currentQuestion.id).padStart(2, '0')}
              </span>
              {currentCategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {currentCategory.code}. {currentCategory.title}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-medium text-blue-700">
                출제빈도 {currentQuestion.frequency}
              </span>
              {currentQuestion.isUpdated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-700">
                    최신 개정 반영
                  </span>
                </>
              )}
            </div>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            {currentQuestion.question}
          </h2>

          <div className="flex flex-wrap items-center gap-2.5 mt-5">
            <button
              type="button"
              onClick={() => setShowAnswer((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {showAnswer ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>모범답안 숨기기</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>키워드 · 모범답안 확인</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleMemorized(currentQuestion.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border whitespace-nowrap ${
                isCurrentMemorized
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>
                {isCurrentMemorized ? '암기 완료됨' : '이 문항 암기 완료 체크'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyQuestionLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>
                {copiedQuestionLink ? '질문 링크 복사됨' : '이 질문 링크 공유'}
              </span>
            </button>
          </div>

          {showAnswer && (
            <div className="mt-5 pt-5 border-t border-slate-200 space-y-3">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800 mr-2">
                  핵심 키워드
                </span>
                <span>{currentQuestion.keywords.join(' · ')}</span>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 leading-relaxed">
                {currentQuestion.sampleAnswer}
              </div>
              {currentQuestion.updateNote && (
                <div className="px-3.5 py-2.5 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-amber-900">
                  <span className="font-semibold mr-1.5">최신 개정 주의:</span>
                  <span>{currentQuestion.updateNote}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Speech Analysis Results */}
      <AnalysisReport
        analysis={analysis}
        audioUrl={recordedAudioUrl}
        isAnalyzing={isAnalyzing}
        errorMessage={errorMessage}
        onRetryRecord={handleStartMicRecording}
      />
    </div>
  );
};
