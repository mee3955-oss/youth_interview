import React from 'react';
import { Trash2 } from 'lucide-react';
import type { PracticeHistoryEntry } from '../types/speechAnalysis';

interface PracticeHistoryViewProps {
  history: PracticeHistoryEntry[];
  onPracticeAgain: (questionId: number) => void;
  onClearHistory: () => void;
}

export const PracticeHistoryView: React.FC<PracticeHistoryViewProps> = ({
  history,
  onPracticeAgain,
  onClearHistory,
}) => {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            마이크 음성 분석 누적 기록
          </p>
          <h2 className="text-xl font-bold text-slate-900">
            내 모의 면접 연습 기록 ({history.length}회)
          </h2>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>기록 전체 비우기</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="p-10 text-center bg-slate-50 border border-slate-200 rounded-xl">
          <p className="text-sm font-medium text-slate-700">
            아직 마이크 음성 분석을 완료한 연습 기록이 없습니다.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            실전 음성 면접 화면에서 마이크로 답변하고 분석을 완료하면 이곳에 자동 저장됩니다.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((entry) => {
            const dateText = new Date(entry.createdAt).toLocaleString('ko-KR', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <article
                key={entry.id}
                className="border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-700">
                      Q{String(entry.questionId).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.categoryTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{dateText}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {entry.durationSeconds}초
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onPracticeAgain(entry.questionId)}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap self-start sm:self-auto"
                  >
                    이 문항 다시 연습 →
                  </button>
                </div>

                <h3 className="text-base font-bold text-slate-900">
                  {entry.questionText}
                </h3>

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular pt-1">
                  <span>
                    종합{' '}
                    <strong className="text-blue-700">
                      {entry.analysis.overallScore}점
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    |
                  </span>
                  <span>
                    발음 <strong>{entry.analysis.pronunciation.score}점</strong>{' '}
                    ({entry.analysis.pronunciation.grade})
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    |
                  </span>
                  <span>
                    빠르기 <strong>{entry.analysis.speed.score}점</strong> (분당{' '}
                    {entry.analysis.speed.syllablesPerMinute}음절 ·{' '}
                    {entry.analysis.speed.paceLabel})
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    |
                  </span>
                  <span>
                    정확성 <strong>{entry.analysis.accuracy.score}점</strong>
                  </span>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900 mr-1.5">
                    내 답변 원문:
                  </span>
                  <span>{entry.analysis.transcript}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
