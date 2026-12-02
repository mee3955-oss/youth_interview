import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Printer,
} from 'lucide-react';
import {
  CATEGORIES,
  CategoryId,
  CategoryInfo,
  InterviewQuestion,
} from '../data/interviewQuestions';
import {
  executeBatchExport,
  ExportFormat,
  exportSingleCategory,
  ExportPackageMode,
} from '../utils/exportMaterials';

export type ExportScope = 'all' | 'filtered' | 'bookmarked';

interface BatchExportPanelProps {
  allQuestions: InterviewQuestion[];
  filteredQuestions: InterviewQuestion[];
  bookmarkedIds: number[];
  customNotes: Record<number, string>;
  activeCategory: CategoryId | 'all';
  onPrintRequest: (includeAnswers: boolean) => void;
}

const FORMAT_OPTIONS: Array<{
  id: ExportFormat;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'doc',
    label: 'Word / 한글 (.doc)',
    desc: 'MS Word·한글(HWP) 바로 열림, 영역별 페이지 나눔',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: 'txt',
    label: '텍스트 (.txt)',
    desc: '스마트폰·메모장 가독성 최적화',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: 'md',
    label: '마크다운 (.md)',
    desc: '노션·옵시디언 복붙 및 편집용',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    id: 'csv',
    label: '엑셀 시트 (.csv)',
    desc: '표 형태 분류 및 나만의 암기장 관리',
    icon: <FileSpreadsheet className="w-4 h-4" />,
  },
];

export const BatchExportPanel: React.FC<BatchExportPanelProps> = ({
  allQuestions,
  filteredQuestions,
  bookmarkedIds,
  customNotes,
  activeCategory,
  onPrintRequest,
}) => {
  const [format, setFormat] = useState<ExportFormat>('doc');
  const [packageMode, setPackageMode] = useState<ExportPackageMode>('zip-by-category');
  const [scope, setScope] = useState<ExportScope>('all');
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(true);
  const [includeUpdates, setIncludeUpdates] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const bookmarkedQuestions = useMemo(
    () => allQuestions.filter((q) => bookmarkedIds.includes(q.id)),
    [allQuestions, bookmarkedIds]
  );

  const targetQuestions = useMemo(() => {
    if (scope === 'bookmarked') return bookmarkedQuestions;
    if (scope === 'filtered') return filteredQuestions;
    return allQuestions;
  }, [scope, bookmarkedQuestions, filteredQuestions, allQuestions]);

  const previewFileList = useMemo(() => {
    const ext = format;
    const answerTag = includeAnswers ? '답안포함' : '질문지전용';
    const activeGroups = CATEGORIES.filter((cat) =>
      targetQuestions.some((q) => q.categoryId === cat.id)
    );

    if (packageMode === 'single-merged') {
      return [
        `청소년지도사_면접기출_${targetQuestions.length}선_${answerTag}.${ext}`,
      ];
    }

    const list = activeGroups.map(
      (cat) => `${cat.fileSlug}_${answerTag}.${ext}`
    );
    list.push(`00_전체통합본_${targetQuestions.length}선_${answerTag}.${ext}`);
    if (includeUpdates && format !== 'csv') {
      list.push(`99_필독_최신개정사항_요약.${ext}`);
    }
    return list;
  }, [format, includeAnswers, includeUpdates, packageMode, targetQuestions]);

  const handleBatchDownload = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (targetQuestions.length === 0) {
      setErrorMessage('선택한 범위에 해당하는 문항이 없습니다. 범위를 조정해 주세요.');
      return;
    }

    setIsExporting(true);
    try {
      const suffix =
        scope === 'bookmarked'
          ? '중요체크'
          : scope === 'filtered' && activeCategory !== 'all'
          ? CATEGORIES.find((c) => c.id === activeCategory)?.shortTitle
          : undefined;

      const result = await executeBatchExport({
        format,
        packageMode,
        includeAnswers,
        includeUpdates,
        questions: targetQuestions,
        customNotes,
        labelSuffix: suffix,
      });

      setStatusMessage(
        `다운로드가 시작되었습니다: ${result.filename} (총 ${result.fileCount}개 파일 구성)`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : '파일 생성 중 오류가 발생했습니다.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleSingleCategoryDownload = (category: CategoryInfo) => {
    setErrorMessage(null);
    const filename = exportSingleCategory(
      category,
      allQuestions,
      format,
      includeAnswers,
      customNotes
    );
    setStatusMessage(`개별 영역 파일을 내려받았습니다: ${filename}`);
  };

  return (
    <section
      id="batch-export"
      aria-labelledby="batch-export-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
    >
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1.5">
            영역별 구분 일괄 다운로드 · 5대 영역 50선
          </p>
          <h2
            id="batch-export-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            면접 자료 한 번에 구분해서 내려받기
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            5개 출제 영역별 개별 파일이 모두 담긴 ZIP 묶음이나, 영역별 페이지가 구분된 통합 문서 중 원하는 형식을 선택해 바로 저장할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onPrintRequest(includeAnswers)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            PDF 인쇄 / 저장
          </button>
          <button
            type="button"
            onClick={handleBatchDownload}
            disabled={isExporting || targetQuestions.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Download className="w-4 h-4" />
            {isExporting
              ? '파일 생성 중...'
              : packageMode === 'zip-by-category'
              ? `ZIP 일괄 다운로드 (${targetQuestions.length}문항)`
              : `통합 파일 다운로드 (${targetQuestions.length}문항)`}
          </button>
        </div>
      </div>

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6">
        {/* Left Controls: Format & Packaging */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Format Selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2.5">
              1. 파일 형식 선택
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FORMAT_OPTIONS.map((opt) => {
                const selected = format === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id)}
                    className={`flex items-start gap-3 p-3.5 text-left rounded-lg border transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`mt-0.5 shrink-0 ${
                        selected ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      {opt.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900 whitespace-nowrap">
                        {opt.label}
                      </span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {opt.desc}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Packaging & Scope */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                2. 파일 분할 방식
              </span>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setPackageMode('zip-by-category')}
                  className={`flex items-center justify-between px-3.5 py-2.5 text-left text-sm rounded-lg border transition-colors ${
                    packageMode === 'zip-by-category'
                      ? 'border-blue-600 bg-blue-50/60 font-semibold text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <FolderArchive className="w-4 h-4 text-blue-700 shrink-0" />
                    영역별 개별 파일 (ZIP 묶음)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPackageMode('single-merged')}
                  className={`flex items-center justify-between px-3.5 py-2.5 text-left text-sm rounded-lg border transition-colors ${
                    packageMode === 'single-merged'
                      ? 'border-blue-600 bg-blue-50/60 font-semibold text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                    구분 목차 포함 통합 1개 파일
                  </span>
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                3. 수록 문항 범위
              </span>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`flex items-center justify-between px-3.5 py-2 text-sm rounded-lg border transition-colors ${
                    scope === 'all'
                      ? 'border-blue-600 bg-blue-50/60 font-semibold text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="whitespace-nowrap">전체 핵심 기출</span>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {allQuestions.length}문항
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setScope('filtered')}
                  className={`flex items-center justify-between px-3.5 py-2 text-sm rounded-lg border transition-colors ${
                    scope === 'filtered'
                      ? 'border-blue-600 bg-blue-50/60 font-semibold text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="whitespace-nowrap">현재 선택된 목록만</span>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {filteredQuestions.length}문항
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setScope('bookmarked')}
                  className={`flex items-center justify-between px-3.5 py-2 text-sm rounded-lg border transition-colors ${
                    scope === 'bookmarked'
                      ? 'border-blue-600 bg-blue-50/60 font-semibold text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span className="whitespace-nowrap">중요 체크(북마크)만</span>
                  <span className="font-mono-tabular text-xs text-slate-500">
                    {bookmarkedQuestions.length}문항
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 4. Content Options */}
          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAnswers}
                onChange={(e) => setIncludeAnswers(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>핵심 키워드 · 30초 모범답안 · 내 메모 포함</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeUpdates}
                onChange={(e) => setIncludeUpdates(e.target.checked)}
                disabled={format === 'csv'}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600 disabled:opacity-50"
              />
              <span>2026 최신 개정사항 요약 부록 포함</span>
            </label>
          </div>
        </div>

        {/* Right Preview: Generated Files & Individual Downloads */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-700">
                생성될 파일 구성 미리보기
              </span>
              <span className="font-mono-tabular text-xs text-slate-500">
                {previewFileList.length}개 파일
              </span>
            </div>
            <ul className="space-y-1.5 text-xs font-mono-tabular text-slate-700">
              {previewFileList.map((fileName) => (
                <li
                  key={fileName}
                  className="flex items-center gap-2 py-1 px-2.5 bg-white border border-slate-200 rounded text-slate-800 truncate"
                  title={fileName}
                >
                  <span className="text-blue-700 shrink-0">·</span>
                  <span className="truncate">{fileName}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-200">
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              특정 영역 1개만 바로 내려받기 ({format.toUpperCase()})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSingleCategoryDownload(cat)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-blue-600 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>
                    {cat.code}. {cat.shortTitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2.5 px-4 py-3 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-5 px-4 py-3 text-sm text-red-900 bg-red-50 border border-red-200 rounded-lg"
        >
          {errorMessage}
        </div>
      )}
    </section>
  );
};
