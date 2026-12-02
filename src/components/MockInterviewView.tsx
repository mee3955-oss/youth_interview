import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  InterviewQuestion,
} from '../data/interviewQuestions';

interface MockInterviewViewProps {
  questions: InterviewQuestion[];
  memorizedIds: number[];
  onToggleMemorized: (id: number) => void;
}

const DEFAULT_SECONDS = 40;

export const MockInterviewView: React.FC<MockInterviewViewProps> = ({
  questions,
  memorizedIds,
  onToggleMemorized,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [onlyUnmemorized, setOnlyUnmemorized] = useState<boolean>(false);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(
    questions[0] ?? null
  );
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);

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

  useEffect(() => {
    if (!isRunning) return;
    if (secondsLeft <= 0) {
      setIsRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, secondsLeft]);

  const pickRandomQuestion = () => {
    if (pool.length === 0) {
      setCurrentQuestion(null);
      return;
    }
    const candidates =
      pool.length > 1 && currentQuestion
        ? pool.filter((q) => q.id !== currentQuestion.id)
        : pool;
    const next = candidates[Math.floor(Math.random() * candidates.length)];
    setCurrentQuestion(next);
    setShowAnswer(false);
    setSecondsLeft(DEFAULT_SECONDS);
    setIsRunning(true);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(DEFAULT_SECONDS);
  };

  const currentCategory = currentQuestion
    ? CATEGORIES.find((c) => c.id === currentQuestion.categoryId)
    : null;
  const isCurrentMemorized = currentQuestion
    ? memorizedIds.includes(currentQuestion.id)
    : false;

  return (
    <section
      id="mock-interview"
      aria-labelledby="mock-interview-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            40초 두괄식 실전 말하기 연습
          </p>
          <h2
            id="mock-interview-heading"
            className="text-xl font-bold text-slate-900"
          >
            모의 면접 랜덤 질문 시뮬레이터
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            다대다 집단 면접 기준인 30~40초 이내 두괄식 답변을 입으로 소리 내어 연습해 보세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
            <span>미암기 문항만 ({pool.length}개)</span>
          </label>
        </div>
      </div>

      {currentQuestion ? (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div className="flex items-center gap-4">
              <div
                className={`font-mono-tabular text-2xl font-bold ${
                  secondsLeft <= 10 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                00:{String(secondsLeft).padStart(2, '0')}
              </div>
              <div className="text-xs text-slate-500">
                {secondsLeft === 0
                  ? '40초 종료 — 결론과 핵심을 정리해 마무리하세요'
                  : isRunning
                  ? '답변 진행 중 · 결론부터 간결하게 말하기'
                  : '타이머 대기 중'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRunning((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>일시정지</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>타이머 시작</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={resetTimer}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>초기화</span>
              </button>
              <button
                type="button"
                onClick={pickRandomQuestion}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>다음 랜덤 질문</span>
              </button>
            </div>
          </div>

          <div className="p-6 border border-slate-200 rounded-xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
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
              <span>출제빈도 {currentQuestion.frequency}</span>
            </div>

            <h3 className="text-xl font-bold text-slate-900 leading-snug">
              {currentQuestion.question}
            </h3>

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
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 p-8 text-center border border-slate-200 rounded-xl bg-slate-50">
          <p className="text-sm font-medium text-slate-700">
            선택한 조건에 해당하는 미암기 문항이 모두 완료되었습니다.
          </p>
          <button
            type="button"
            onClick={() => {
              setOnlyUnmemorized(false);
              setSelectedCategory('all');
            }}
            className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            전체 문항으로 다시 연습하기
          </button>
        </div>
      )}
    </section>
  );
};
