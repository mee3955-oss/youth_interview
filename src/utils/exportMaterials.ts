import JSZip from 'jszip';
import {
  CATEGORIES,
  CategoryInfo,
  InterviewQuestion,
  POLICY_UPDATES,
} from '../data/interviewQuestions';

export type ExportFormat = 'doc' | 'txt' | 'md' | 'csv';
export type ExportPackageMode = 'zip-by-category' | 'single-merged';

export interface ExportOptions {
  format: ExportFormat;
  packageMode: ExportPackageMode;
  includeAnswers: boolean;
  includeUpdates: boolean;
  questions: InterviewQuestion[];
  customNotes: Record<number, string>;
  labelSuffix?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${normalized}"`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function groupByCategory(questions: InterviewQuestion[]): Array<{
  category: CategoryInfo;
  items: InterviewQuestion[];
}> {
  return CATEGORIES.map((category) => ({
    category,
    items: questions.filter((q) => q.categoryId === category.id),
  })).filter((group) => group.items.length > 0);
}

function buildWordHtmlDocument(
  title: string,
  subtitle: string,
  groups: Array<{ category: CategoryInfo; items: InterviewQuestion[] }>,
  options: {
    includeAnswers: boolean;
    includeUpdates: boolean;
    customNotes: Record<number, string>;
  }
): string {
  const sectionsHtml = groups
    .map(({ category, items }, groupIdx) => {
      const pageBreak =
        groupIdx > 0 ? 'page-break-before: always;' : '';
      const rowsHtml = items
        .map((q) => {
          const userNote = options.customNotes[q.id]?.trim();
          const answerBlock = options.includeAnswers
            ? `
              <div style="margin-top:8px;font-size:10pt;color:#334155;">
                <strong>핵심 키워드:</strong> ${q.keywords.map(escapeHtml).join(' · ')}
              </div>
              <div style="margin-top:6px;padding:10px 12px;background:#f8fafc;border:1px solid #e2e8f0;font-size:10.5pt;line-height:1.6;color:#0f172a;">
                <strong>[30초 모범 답안]</strong><br/>
                ${escapeHtml(q.sampleAnswer)}
              </div>
              ${
                q.updateNote
                  ? `<div style="margin-top:6px;font-size:9.5pt;color:#1d4ed8;"><strong>※ 최신 개정 주의:</strong> ${escapeHtml(q.updateNote)}</div>`
                  : ''
              }
              ${
                userNote
                  ? `<div style="margin-top:6px;padding:8px 12px;background:#fffbeb;border:1px solid #fde68a;font-size:10pt;color:#78350f;"><strong>[내 답변 메모]</strong> ${escapeHtml(userNote)}</div>`
                  : ''
              }
            `
            : `
              <div style="margin-top:10px;border-bottom:1px dashed #cbd5e1;height:28px;"></div>
              <div style="border-bottom:1px dashed #cbd5e1;height:24px;"></div>
            `;

          return `
            <div style="margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #e2e8f0;page-break-inside:avoid;">
              <div style="font-size:9.5pt;color:#64748b;margin-bottom:3px;">
                문항 ${String(q.id).padStart(2, '0')} · 출제빈도 ${escapeHtml(q.frequency)}${q.isUpdated ? ' · 최신개정 반영' : ''}
              </div>
              <div style="font-size:11.5pt;font-weight:bold;color:#0f172a;line-height:1.5;">
                Q${String(q.id).padStart(2, '0')}. ${escapeHtml(q.question)}
              </div>
              ${answerBlock}
            </div>
          `;
        })
        .join('');

      return `
        <div style="${pageBreak}">
          <h2 style="font-size:14pt;color:#1e3a8a;border-bottom:2px solid #1e3a8a;padding-bottom:6px;margin-top:20px;margin-bottom:6px;">
            ${escapeHtml(category.code)}. ${escapeHtml(category.title)} (${items.length}문항)
          </h2>
          <p style="font-size:9.5pt;color:#475569;margin-top:0;margin-bottom:16px;">
            평가 초점: ${escapeHtml(category.evaluationFocus)} — ${escapeHtml(category.description)}
          </p>
          ${rowsHtml}
        </div>
      `;
    })
    .join('');

  const updatesHtml = options.includeUpdates
    ? `
      <div style="page-break-before: always;">
        <h2 style="font-size:14pt;color:#1e3a8a;border-bottom:2px solid #1e3a8a;padding-bottom:6px;margin-bottom:12px;">
          부록. 면접 전 반드시 최신화해야 할 4가지 핵심 개정사항
        </h2>
        <table style="width:100%;border-collapse:collapse;font-size:10pt;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;width:20%;">구분</th>
              <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;width:22%;">기존 (구식 표현)</th>
              <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;width:24%;">최신 (권장 답변)</th>
              <th style="border:1px solid #cbd5e1;padding:8px;text-align:left;">면접 주의 포인트</th>
            </tr>
          </thead>
          <tbody>
            ${POLICY_UPDATES.map(
              (u) => `
              <tr>
                <td style="border:1px solid #cbd5e1;padding:8px;font-weight:bold;">${escapeHtml(u.title)}</td>
                <td style="border:1px solid #cbd5e1;padding:8px;color:#64748b;">${escapeHtml(u.before)}</td>
                <td style="border:1px solid #cbd5e1;padding:8px;color:#1d4ed8;font-weight:bold;">${escapeHtml(u.after)}</td>
                <td style="border:1px solid #cbd5e1;padding:8px;">${escapeHtml(u.detail)}</td>
              </tr>
            `
            ).join('')}
          </tbody>
        </table>
      </div>
    `
    : '';

  return `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(title)}</title>
      <style>
        body { font-family: "Malgun Gothic", "맑은 고딕", "Noto Sans KR", sans-serif; color: #0f172a; line-height: 1.6; margin: 28px; }
      </style>
    </head>
    <body>
      <div style="border-bottom:1px solid #cbd5e1;padding-bottom:12px;margin-bottom:18px;">
        <h1 style="font-size:18pt;margin:0 0 6px 0;color:#0f172a;">${escapeHtml(title)}</h1>
        <p style="font-size:10pt;color:#475569;margin:0;">${escapeHtml(subtitle)}</p>
      </div>
      ${sectionsHtml}
      ${updatesHtml}
    </body>
    </html>
  `;
}

function buildTextDocument(
  title: string,
  subtitle: string,
  groups: Array<{ category: CategoryInfo; items: InterviewQuestion[] }>,
  options: {
    includeAnswers: boolean;
    includeUpdates: boolean;
    customNotes: Record<number, string>;
  }
): string {
  const lines: string[] = [
    '============================================================',
    title,
    subtitle,
    '============================================================',
    '',
  ];

  groups.forEach(({ category, items }) => {
    lines.push(`[${category.code}. ${category.title}] (${items.length}문항)`);
    lines.push(`- 평가 초점: ${category.evaluationFocus}`);
    lines.push('------------------------------------------------------------');
    lines.push('');

    items.forEach((q) => {
      const num = String(q.id).padStart(2, '0');
      lines.push(`Q${num}. ${q.question}`);
      lines.push(`    (출제빈도: ${q.frequency}${q.isUpdated ? ' / 최신개정 반영' : ''})`);
      if (options.includeAnswers) {
        lines.push(`    * 핵심 키워드: ${q.keywords.join(', ')}`);
        lines.push(`    * 30초 모범답안: ${q.sampleAnswer}`);
        if (q.updateNote) {
          lines.push(`    * 개정 주의: ${q.updateNote}`);
        }
        const userNote = options.customNotes[q.id]?.trim();
        if (userNote) {
          lines.push(`    * 내 답변 메모: ${userNote}`);
        }
      }
      lines.push('');
    });
    lines.push('');
  });

  if (options.includeUpdates) {
    lines.push('============================================================');
    lines.push('[부록] 면접 전 반드시 최신화해야 할 4가지 핵심 개정사항');
    lines.push('============================================================');
    POLICY_UPDATES.forEach((u, idx) => {
      lines.push(`${idx + 1}. ${u.title}`);
      lines.push(`   - 기존: ${u.before} -> 최신: ${u.after}`);
      lines.push(`   - 설명: ${u.detail}`);
      lines.push('');
    });
  }

  return lines.join('\r\n');
}

function buildMarkdownDocument(
  title: string,
  subtitle: string,
  groups: Array<{ category: CategoryInfo; items: InterviewQuestion[] }>,
  options: {
    includeAnswers: boolean;
    includeUpdates: boolean;
    customNotes: Record<number, string>;
  }
): string {
  const lines: string[] = [`# ${title}`, '', `> ${subtitle}`, ''];

  groups.forEach(({ category, items }) => {
    lines.push(`## ${category.code}. ${category.title} (${items.length}문항)`);
    lines.push(`- **평가 초점**: ${category.evaluationFocus}`);
    lines.push('');

    items.forEach((q) => {
      const num = String(q.id).padStart(2, '0');
      lines.push(`### Q${num}. ${q.question}`);
      lines.push(
        `- 출제빈도: **${q.frequency}**${q.isUpdated ? ' · 최신개정 반영' : ''}`
      );
      if (options.includeAnswers) {
        lines.push(`- **핵심 키워드**: ${q.keywords.join(' · ')}`);
        lines.push(`- **30초 모범답안**: ${q.sampleAnswer}`);
        if (q.updateNote) {
          lines.push(`- **개정 주의**: ${q.updateNote}`);
        }
        const userNote = options.customNotes[q.id]?.trim();
        if (userNote) {
          lines.push(`- **내 답변 메모**: ${userNote}`);
        }
      }
      lines.push('');
    });
  });

  if (options.includeUpdates) {
    lines.push('---');
    lines.push('## 부록. 면접 전 반드시 최신화해야 할 4가지 핵심 개정사항');
    lines.push('');
    lines.push('| 구분 | 기존 | 최신 | 주의 포인트 |');
    lines.push('| :--- | :--- | :--- | :--- |');
    POLICY_UPDATES.forEach((u) => {
      lines.push(`| ${u.title} | ${u.before} | **${u.after}** | ${u.detail} |`);
    });
  }

  return lines.join('\n');
}

function buildCsvDocument(
  groups: Array<{ category: CategoryInfo; items: InterviewQuestion[] }>,
  options: {
    includeAnswers: boolean;
    customNotes: Record<number, string>;
  }
): string {
  const headers = options.includeAnswers
    ? ['문항번호', '영역코드', '영역명', '출제빈도', '최신개정여부', '기출질문', '핵심키워드', '30초모범답안', '내메모']
    : ['문항번호', '영역코드', '영역명', '출제빈도', '최신개정여부', '기출질문'];

  const rows: string[] = [headers.map(escapeCsvCell).join(',')];

  groups.forEach(({ category, items }) => {
    items.forEach((q) => {
      const base = [
        String(q.id).padStart(2, '0'),
        category.code,
        category.title,
        q.frequency,
        q.isUpdated ? '최신개정' : '-',
        q.question,
      ];
      if (options.includeAnswers) {
        base.push(
          q.keywords.join(' / '),
          q.sampleAnswer,
          options.customNotes[q.id]?.trim() || ''
        );
      }
      rows.push(base.map(escapeCsvCell).join(','));
    });
  });

  return '\uFEFF' + rows.join('\r\n');
}

function generateContentForFormat(
  format: ExportFormat,
  title: string,
  subtitle: string,
  groups: Array<{ category: CategoryInfo; items: InterviewQuestion[] }>,
  options: {
    includeAnswers: boolean;
    includeUpdates: boolean;
    customNotes: Record<number, string>;
  }
): { content: string; mimeType: string; extension: string } {
  switch (format) {
    case 'doc':
      return {
        content: buildWordHtmlDocument(title, subtitle, groups, options),
        mimeType: 'application/msword;charset=utf-8',
        extension: 'doc',
      };
    case 'md':
      return {
        content: buildMarkdownDocument(title, subtitle, groups, options),
        mimeType: 'text/markdown;charset=utf-8',
        extension: 'md',
      };
    case 'csv':
      return {
        content: buildCsvDocument(groups, options),
        mimeType: 'text/csv;charset=utf-8',
        extension: 'csv',
      };
    case 'txt':
    default:
      return {
        content: buildTextDocument(title, subtitle, groups, options),
        mimeType: 'text/plain;charset=utf-8',
        extension: 'txt',
      };
  }
}

export async function executeBatchExport(options: ExportOptions): Promise<{
  fileCount: number;
  filename: string;
}> {
  const groups = groupByCategory(options.questions);
  if (groups.length === 0) {
    throw new Error('내보낼 문항이 없습니다.');
  }

  const dateStamp = new Date().toISOString().slice(0, 10);
  const answerTag = options.includeAnswers ? '답안포함' : '질문지전용';
  const suffix = options.labelSuffix ? `_${options.labelSuffix}` : '';

  if (options.packageMode === 'single-merged') {
    const title = '청소년지도사 면접 기출 50선 핵심 정리집';
    const subtitle = `총 ${options.questions.length}문항 · 영역별 구분 수록 · ${answerTag} (${dateStamp})`;
    const { content, mimeType, extension } = generateContentForFormat(
      options.format,
      title,
      subtitle,
      groups,
      options
    );
    const filename = `청소년지도사_면접기출_${options.questions.length}선_${answerTag}${suffix}_${dateStamp}.${extension}`;
    const blob = new Blob([content], { type: mimeType });
    triggerBlobDownload(blob, filename);
    return { fileCount: 1, filename };
  }

  // zip-by-category: Create separate files per category + optional updates file + full merged file inside one ZIP
  const zip = new JSZip();
  let fileCount = 0;

  groups.forEach(({ category, items }) => {
    const title = `청소년지도사 면접 [${category.code}. ${category.title}]`;
    const subtitle = `수록 문항 ${items.length}개 · ${category.evaluationFocus} · ${answerTag}`;
    const { content, extension } = generateContentForFormat(
      options.format,
      title,
      subtitle,
      [{ category, items }],
      {
        includeAnswers: options.includeAnswers,
        includeUpdates: false,
        customNotes: options.customNotes,
      }
    );
    zip.file(`${category.fileSlug}_${answerTag}.${extension}`, content);
    fileCount += 1;
  });

  // Also include full merged file inside the ZIP for convenience
  const fullTitle = '청소년지도사 면접 기출 전체 통합본';
  const fullSubtitle = `총 ${options.questions.length}문항 · 영역별 구분 수록 · ${answerTag} (${dateStamp})`;
  const fullMerged = generateContentForFormat(
    options.format,
    fullTitle,
    fullSubtitle,
    groups,
    options
  );
  zip.file(`00_전체통합본_${options.questions.length}선_${answerTag}.${fullMerged.extension}`, fullMerged.content);
  fileCount += 1;

  // Add separate policy update cheat sheet if enabled and not CSV
  if (options.includeUpdates && options.format !== 'csv') {
    const updateDoc = generateContentForFormat(
      options.format,
      '필독_최신개정사항_및_구식기출제외안내',
      `면접 전 필수 확인 4대 개정 포인트 (${dateStamp})`,
      [],
      {
        includeAnswers: options.includeAnswers,
        includeUpdates: true,
        customNotes: options.customNotes,
      }
    );
    zip.file(`99_필독_최신개정사항_요약.${updateDoc.extension}`, updateDoc.content);
    fileCount += 1;
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipFilename = `청소년지도사_면접자료_영역별구분(${options.format.toUpperCase()})_${answerTag}${suffix}_${dateStamp}.zip`;
  triggerBlobDownload(zipBlob, zipFilename);
  return { fileCount, filename: zipFilename };
}

export function exportSingleCategory(
  category: CategoryInfo,
  questions: InterviewQuestion[],
  format: ExportFormat,
  includeAnswers: boolean,
  customNotes: Record<number, string>
): string {
  const items = questions.filter((q) => q.categoryId === category.id);
  const title = `청소년지도사 면접 [${category.code}. ${category.title}]`;
  const answerTag = includeAnswers ? '답안포함' : '질문지전용';
  const subtitle = `총 ${items.length}문항 · ${category.evaluationFocus} · ${answerTag}`;
  const { content, mimeType, extension } = generateContentForFormat(
    format,
    title,
    subtitle,
    [{ category, items }],
    { includeAnswers, includeUpdates: false, customNotes }
  );
  const filename = `${category.fileSlug}_${answerTag}.${extension}`;
  triggerBlobDownload(new Blob([content], { type: mimeType }), filename);
  return filename;
}
