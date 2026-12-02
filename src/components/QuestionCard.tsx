import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  PencilLine,
} from 'lucide-react';
import { CategoryInfo, InterviewQuestion } from '../data/interviewQuestions';

interface QuestionCardProps {
  question: InterviewQuestion;
  category: CategoryInfo;
  isExpanded: boolean;
  isMemorized: boolean;
  isBookmarked: boolean;
  customNote: string;
  onToggleExpand: () => void;
  onToggleMemorized: () => void;
  onToggleBookmarked: () => void;
  onSaveNote: (note: string) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  category,
  isExpanded,
  isMemorized,
  isBookmarked,
  customNote,
  onToggleExpand,
  onToggleMemorized,
  onToggleBookmarked,
  onSaveNote,
}) => {
  const [editingNote, setEditingNote] = useState(false);
  const [draftNote, setDraftNote] = useState(customNote);

  const formattedIndex = String(question.id).padStart(2, '0');

  const handleSave = () => {
    onSaveNote(draftNote);
    setEditingNote(false);
  };

  return (
    <article
      className={`bg-white border rounded-xl transition-colors print-avoid-break ${
        isMemorized ? 'border-emerald-300/80' : 'border-slate-200'
      }`}
    >
      <div className="p-5 sm:p-6">
        {/* Quiet Unboxed Metadata Row (Zero-Pill Rule) */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-mono-tabular font-semibold text-slate-700">
              Q{formattedIndex}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {category.code}. {category.shortTitle}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                question.frequency === '최상'
                  ? 'font-semibold text-blue-700'
                  : 'text-slate-600'
              }
            >
              출제빈도 {question.frequency}
            </span>
            {question.isUpdated && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-amber-700">
                  최신 개정 반영
                </span>
              </>
            )}
            {isMemorized && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700">
                  암기 완료
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 no-print">
            <button
              type="button"
              onClick={onToggleBookmarked}
              aria-pressed={isBookmarked}
              title="중요 문항 체크 (선택 다운로드 가능)"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                isBookmarked
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  isBookmarked ? 'fill-amber-500 text-amber-600' : ''
                }`}
              />
              <span>{isBookmarked ? '체크됨' : '체크'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleMemorized}
              aria-pressed={isMemorized}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                isMemorized
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isMemorized ? '암기완료' : '암기체크'}</span>
            </button>
          </div>
        </div>

        {/* Question Title */}
        <button
          type="button"
          onClick={onToggleExpand}
          className="w-full text-left flex items-start justify-between gap-4 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
        >
          <h3 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug group-hover:text-blue-800 transition-colors">
            {question.question}
          </h3>
          <span className="mt-1 text-slate-400 group-hover:text-slate-700 shrink-0 no-print">
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </span>
        </button>

        {/* Expanded Answer & Notes */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-3.5">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800 mr-2">
                핵심 키워드
              </span>
              <span>{question.keywords.join(' · ')}</span>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-lg">
              <div className="text-xs font-semibold text-blue-800 mb-1.5">
                30초 두괄식 모범 답안
              </div>
              <p className="text-sm text-slate-800 leading-relaxed">
                {question.sampleAnswer}
              </p>
            </div>

            {question.updateNote && (
              <div className="px-3.5 py-2.5 bg-amber-50/70 border border-amber-200 rounded-lg text-xs text-amber-900">
                <span className="font-semibold mr-1.5">최신 개정 주의:</span>
                <span>{question.updateNote}</span>
              </div>
            )}

            {/* Personal Memo Editor */}
            <div className="pt-1 no-print">
              {!editingNote ? (
                <div className="flex items-start justify-between gap-3">
                  {customNote.trim() ? (
                    <div className="flex-1 px-3.5 py-2.5 bg-blue-50/50 border border-blue-200 rounded-lg text-xs text-slate-800">
                      <span className="font-semibold text-blue-800 block mb-1">
                        내 답변 메모 (다운로드 파일에 함께 포함됨)
                      </span>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {customNote}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">
                      나만의 경험이나 예시를 메모해 두면 다운로드 파일에도 함께 저장됩니다.
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setDraftNote(customNote);
                      setEditingNote(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <PencilLine className="w-3.5 h-3.5" />
                    <span>{customNote.trim() ? '메모 수정' : '내 메모 추가'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    rows={3}
                    placeholder="면접에서 말할 나만의 실제 사례나 핵심 키워드를 적어보세요."
                    className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingNote(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 whitespace-nowrap"
                    >
                      메모 저장
                    </button>
                  </div>
                </div>
              )}
            </div>

            {customNote.trim() && (
              <div className="hidden print-only p-3 border border-slate-300 rounded text-xs">
                <strong>[내 답변 메모]</strong> {customNote}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
