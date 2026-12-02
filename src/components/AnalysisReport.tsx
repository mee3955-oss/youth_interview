import React from 'react';
import { CheckCircle2, AlertCircle, Volume2, Sparkles } from 'lucide-react';
import type { SpeechAnalysisResult } from '../types/speechAnalysis';

interface AnalysisReportProps {
  analysis: SpeechAnalysisResult | null;
  audioUrl: string | null;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onRetryRecord: () => void;
}

export const AnalysisReport: React.FC<AnalysisReportProps> = ({
  analysis,
  audioUrl,
  isAnalyzing,
  errorMessage,
  onRetryRecord,
}) => {
  if (isAnalyzing) {
    return (
      <section
        aria-live="polite"
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-blue-700 border-t-transparent rounded-full animate-spin shrink-0" />
          <div>
            <h3 className="text-base font-bold text-slate-900">
              음성 답변을 정밀 분석하고 있습니다
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              음성 받아쓰기 → 분당 음절 속도 계산 → 발음·전달력 및 내용 정확성 평가 진행 중
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-36 bg-slate-50 border border-slate-200 rounded-lg animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section
        role="alert"
        className="bg-white border border-red-200 rounded-xl p-6"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-700 mt-0.5 shrink-0" />
          <div className="flex-1">
            <h3 className="text-sm font-bold text-red-900">
              음성 분석을 완료하지 못했습니다
            </h3>
            <p className="text-sm text-red-800 mt-1">{errorMessage}</p>
            <button
              type="button"
              onClick={onRetryRecord}
              className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
            >
              다시 녹음하기
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!analysis) {
    return null;
  }

  if (!analysis.hasSpeech) {
    return (
      <section className="bg-white border border-amber-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              음성이 충분히 감지되지 않았습니다
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              {analysis.overallSummary}
            </p>
          </div>
          <button
            type="button"
            onClick={onRetryRecord}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            마이크로 다시 답변하기
          </button>
        </div>
      </section>
    );
  }

  const paceHealthy = analysis.speed.paceLabel === '적정 속도';

  return (
    <section
      aria-labelledby="analysis-report-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
    >
      {/* Top Summary Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            음성 답변 분석 리포트
          </p>
          <h3
            id="analysis-report-heading"
            className="text-xl font-bold text-slate-900"
          >
            {analysis.overallSummary}
          </h3>
        </div>

        <div className="flex items-baseline gap-2 shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
          <span className="text-xs font-medium text-slate-500">종합 평가</span>
          <span className="font-mono-tabular text-2xl font-bold text-blue-700">
            {analysis.overallScore}
          </span>
          <span className="text-xs text-slate-500">/ 100</span>
        </div>
      </div>

      {/* Audio Playback + Verbatim Transcript */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-slate-500" />
              내 녹음 음성 다시 듣기
            </span>
            <span className="font-mono-tabular text-slate-500">
              {analysis.speed.durationSeconds}초 · 발화율{' '}
              {Math.round(analysis.speed.speakingRatio * 100)}%
            </span>
          </div>
          {audioUrl ? (
            <audio
              controls
              src={audioUrl}
              className="w-full h-10"
              aria-label="내 면접 답변 녹음 재생"
            />
          ) : (
            <p className="text-xs text-slate-500">
              저장된 기록에서는 오디오 파일이 보관되지 않습니다.
            </p>
          )}
        </div>

        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-lg p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
            <span>내가 말한 내용 (음성 인식 원문)</span>
            <span className="font-mono-tabular text-slate-500">
              총 {analysis.speed.syllableCount}음절
            </span>
          </div>
          <p className="text-sm text-slate-800 leading-relaxed">
            {analysis.transcript}
          </p>
        </div>
      </div>

      {/* 3 Core Evaluation Pillars: 발음, 빠르기, 내용의 정확성 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. 발음 및 전달력 */}
        <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">
                1. 발음 및 전달력
              </h4>
              <span className="font-mono-tabular text-lg font-bold text-slate-900">
                {analysis.pronunciation.score}
                <span className="text-xs font-normal text-slate-500 ml-0.5">
                  점
                </span>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-blue-700">
                {analysis.pronunciation.grade}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                추임새 {analysis.pronunciation.fillerCount}회
              </span>
              {analysis.pronunciation.fillerWords.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500">
                    ({analysis.pronunciation.fillerWords.join(', ')})
                  </span>
                </>
              )}
            </div>

            <p className="mt-3 text-sm text-slate-700 leading-relaxed">
              {analysis.pronunciation.clarityFeedback}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="font-semibold text-slate-800 mr-1.5">보완 팁</span>
            <span>{analysis.pronunciation.tip}</span>
          </div>
        </div>

        {/* 2. 말하기 빠르기 */}
        <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">
                2. 말하기 빠르기
              </h4>
              <span className="font-mono-tabular text-lg font-bold text-slate-900">
                {analysis.speed.score}
                <span className="text-xs font-normal text-slate-500 ml-0.5">
                  점
                </span>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`font-semibold ${
                  paceHealthy ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {analysis.speed.paceLabel}
              </span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="font-mono-tabular text-slate-700">
                분당 {analysis.speed.syllablesPerMinute}음절
              </span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="font-mono-tabular text-slate-500">
                {analysis.speed.wordsPerMinute}어절/분
              </span>
            </div>

            <div className="mt-2 text-[11px] text-slate-500 font-mono-tabular">
              면접 권장 속도: 분당 240~340음절 (40초 기준 약 170~220음절)
            </div>

            <p className="mt-3 text-sm text-slate-700 leading-relaxed">
              {analysis.speed.feedback}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="font-semibold text-slate-800 mr-1.5">속도 팁</span>
            <span>{analysis.speed.tip}</span>
          </div>
        </div>

        {/* 3. 내용의 정확성 */}
        <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
              <h4 className="text-sm font-bold text-slate-900">
                3. 내용의 정확성
              </h4>
              <span className="font-mono-tabular text-lg font-bold text-slate-900">
                {analysis.accuracy.score}
                <span className="text-xs font-normal text-slate-500 ml-0.5">
                  점
                </span>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  analysis.accuracy.isHeadFirst
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {analysis.accuracy.isHeadFirst
                  ? '두괄식 구조 확인'
                  : '결론 먼저 말하기 권장'}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-700 leading-relaxed">
              {analysis.accuracy.feedback}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
            <div>
              <span className="font-semibold text-emerald-800 mr-1.5">
                포함된 핵심어:
              </span>
              <span className="text-slate-700">
                {analysis.accuracy.matchedKeywords.length > 0
                  ? analysis.accuracy.matchedKeywords.join(' · ')
                  : '감지된 핵심어 없음'}
              </span>
            </div>
            {analysis.accuracy.missingKeywords.length > 0 && (
              <div>
                <span className="font-semibold text-amber-800 mr-1.5">
                  추가 권장어:
                </span>
                <span className="text-slate-600">
                  {analysis.accuracy.missingKeywords.join(' · ')}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Personalized Improved 30-second Answer */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-800 mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>내 답변을 바탕으로 다듬은 30초 실전 개선 답안</span>
        </div>
        <p className="text-sm text-slate-800 leading-relaxed">
          {analysis.accuracy.improvedAnswer}
        </p>
      </div>
    </section>
  );
};
