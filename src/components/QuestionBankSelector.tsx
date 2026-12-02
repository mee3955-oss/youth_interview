import React, { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  InterviewQuestion,
} from '../data/interviewQuestions';

interface QuestionBankSelectorProps {
  questions: InterviewQuestion[];
  currentQuestionId: number;
  memorizedIds: number[];
  onPickQuestion: (question: InterviewQuestion) => void;
}

export const QuestionBankSelector: React.FC<QuestionBankSelectorProps> = ({
  questions,
  currentQuestionId,
  memorizedIds,
  onPickQuestion,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>(
    'all'
  );
  const [query, setQuery] = useState<string>('');

  const categoryMap = useMemo(
    () => Object.fromEntries(CATEGORIES.map((c) => [c.id, c])),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((item) => {
      if (selectedCategory !== 'all' && item.categoryId !== selectedCategory) {
        return false;
      }
      if (q) {
        const text = [item.question, ...item.keywords].join(' ').toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [questions, selectedCategory, query]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            원하는 문항을 골라 바로 음성 면접 연습
          </p>
          <h2 className="text-xl font-bold text-slate-900">
            엄선 기출 50선 전체 목록
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="질문 또는 키워드 검색"
              className="pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
            selectedCategory === 'all'
              ? 'border-blue-600 bg-blue-50 text-blue-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          전체 50문항
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              selectedCategory === cat.id
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.code}. {cat.shortTitle}
          </button>
        ))}
      </div>

      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
        {filtered.map((q) => {
          const cat = categoryMap[q.categoryId];
          const isActive = q.id === currentQuestionId;
          const isDone = memorizedIds.includes(q.id);
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onPickQuestion(q)}
              className={`w-full text-left p-4 sm:p-5 flex items-center justify-between gap-4 transition-colors hover:bg-slate-50 ${
                isActive ? 'bg-blue-50/50' : 'bg-white'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    Q{String(q.id).padStart(2, '0')}
                  </span>
                  {cat && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {cat.code}. {cat.shortTitle}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>출제빈도 {q.frequency}</span>
                  {isDone && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
                        <Check className="w-3 h-3" />
                        암기완료
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm sm:text-base font-semibold text-slate-900">
                  {q.question}
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
                연습하기 →
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
