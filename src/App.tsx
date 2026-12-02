import { useEffect, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import {
  INTERVIEW_QUESTIONS,
  InterviewQuestion,
} from './data/interviewQuestions';
import type { PracticeHistoryEntry } from './types/speechAnalysis';
import { SpeechInterviewStudio } from './components/SpeechInterviewStudio';
import { QuestionBankSelector } from './components/QuestionBankSelector';
import { PracticeHistoryView } from './components/PracticeHistoryView';

type ActiveTab = 'practice' | 'questions' | 'history';

const STORAGE_KEYS = {
  memorized: 'youth_instructor_memorized_v1',
  history: 'youth_instructor_voice_history_v1',
};

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getInitialQuestion(): InterviewQuestion {
  try {
    const params = new URLSearchParams(window.location.search);
    const qParam = Number(params.get('q'));
    if (Number.isInteger(qParam)) {
      const matched = INTERVIEW_QUESTIONS.find((item) => item.id === qParam);
      if (matched) return matched;
    }
  } catch {
    // Ignore URL parse errors
  }
  return INTERVIEW_QUESTIONS[0];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion>(() =>
    getInitialQuestion()
  );
  const [memorizedIds, setMemorizedIds] = useState<number[]>(() =>
    loadJsonStorage<number[]>(STORAGE_KEYS.memorized, [])
  );
  const [history, setHistory] = useState<PracticeHistoryEntry[]>(() =>
    loadJsonStorage<PracticeHistoryEntry[]>(STORAGE_KEYS.history, [])
  );
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.memorized,
        JSON.stringify(memorizedIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [memorizedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.history,
        JSON.stringify(history)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const handleSelectQuestion = (question: InterviewQuestion) => {
    setCurrentQuestion(question);
    setActiveTab('practice');
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('q', String(question.id));
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history API errors
    }
  };

  const handleToggleMemorized = (id: number) => {
    setMemorizedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveHistory = (entry: PracticeHistoryEntry) => {
    setHistory((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleCopyShareLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('q');
      await navigator.clipboard.writeText(url.toString());
      setCopiedShareLink(true);
      window.setTimeout(() => setCopiedShareLink(false), 3000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap truncate max-w-[220px] sm:max-w-none shrink-0 text-left"
          >
            청소년지도사 2급 면접대비 실전연급 _ 서울지역동문회
          </button>

          <nav
            aria-label="주요 메뉴"
            className="flex items-center gap-5 sm:gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'practice'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              실전 음성 면접
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('questions')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'questions'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              질문 50선 선택
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'history'
                  ? 'text-blue-700 font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              내 연습 기록 ({history.length})
            </button>
          </nav>

          <div className="shrink-0 hidden sm:block">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedShareLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>공유 링크 복사됨</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span>면접자 공유 링크 복사</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Focused Stage */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'practice' && (
          <SpeechInterviewStudio
            questions={INTERVIEW_QUESTIONS}
            currentQuestion={currentQuestion}
            memorizedIds={memorizedIds}
            onSelectQuestion={handleSelectQuestion}
            onToggleMemorized={handleToggleMemorized}
            onSaveHistory={handleSaveHistory}
          />
        )}

        {activeTab === 'questions' && (
          <QuestionBankSelector
            questions={INTERVIEW_QUESTIONS}
            currentQuestionId={currentQuestion.id}
            memorizedIds={memorizedIds}
            onPickQuestion={handleSelectQuestion}
          />
        )}

        {activeTab === 'history' && (
          <PracticeHistoryView
            history={history}
            onPracticeAgain={(qId) => {
              const found = INTERVIEW_QUESTIONS.find((q) => q.id === qId);
              if (found) handleSelectQuestion(found);
            }}
            onClearHistory={() => setHistory([])}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            청소년지도사 2급 면접대비 실전연급 _ 서울지역동문회 · 엄선 기출 50선 및 음성 분석
          </span>
          <span>
            연습 기록 및 암기 체크는 현재 브라우저에 저장되며 음성은 분석 후 즉시 파기됩니다.
          </span>
        </div>
      </footer>
    </div>
  );
}
