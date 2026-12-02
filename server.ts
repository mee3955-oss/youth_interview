import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { SpeechAnalysisResult } from './src/types/speechAnalysis';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'audio/wav',
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/mpeg',
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY가 설정되어 있지 않습니다. AI Studio의 Settings > Secrets 패널에서 키를 확인해 주세요.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function countKoreanSpeechUnits(transcript: string): {
  syllableCount: number;
  wordCount: number;
} {
  const cleanedForSyllables = transcript.replace(/[\s.,!?'"()[\]·\-~…]/g, '');
  const words = transcript
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  return {
    syllableCount: cleanedForSyllables.length,
    wordCount: words.length,
  };
}

function computeSpeedLabel(
  spm: number
): '매우 빠름' | '약간 빠름' | '적정 속도' | '약간 느림' | '매우 느림' {
  if (spm >= 390) return '매우 빠름';
  if (spm >= 340) return '약간 빠름';
  if (spm >= 240) return '적정 속도';
  if (spm >= 180) return '약간 느림';
  return '매우 느림';
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        await new Promise((resolve) =>
          setTimeout(resolve, 600 * (attempt + 1))
        );
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze-speech', async (req, res) => {
    try {
      const body = req.body as {
        audioBase64?: unknown;
        mimeType?: unknown;
        question?: unknown;
        keywords?: unknown;
        sampleAnswer?: unknown;
        updateNote?: unknown;
        durationSeconds?: unknown;
        speakingRatio?: unknown;
      };

      if (
        typeof body.audioBase64 !== 'string' ||
        body.audioBase64.length < 100 ||
        body.audioBase64.length > 15_000_000
      ) {
        res.status(400).json({
          error: '유효한 음성 녹음 데이터가 전달되지 않았습니다.',
        });
        return;
      }

      const rawMime =
        typeof body.mimeType === 'string'
          ? body.mimeType.split(';')[0].trim().toLowerCase()
          : 'audio/wav';
      if (!ALLOWED_MIME_TYPES.has(rawMime)) {
        res.status(400).json({
          error: '지원되지 않는 오디오 형식입니다.',
        });
        return;
      }

      if (typeof body.question !== 'string' || !body.question.trim()) {
        res.status(400).json({ error: '면접 질문 정보가 누락되었습니다.' });
        return;
      }

      const durationSeconds = Number(body.durationSeconds);
      if (!Number.isFinite(durationSeconds) || durationSeconds < 0.5 || durationSeconds > 300) {
        res.status(400).json({
          error: '녹음 시간이 너무 짧거나 유효하지 않습니다. 최소 1초 이상 답변해 주세요.',
        });
        return;
      }

      const speakingRatio =
        typeof body.speakingRatio === 'number' &&
        Number.isFinite(body.speakingRatio)
          ? Math.min(1, Math.max(0, body.speakingRatio))
          : 0.75;

      const keywords = Array.isArray(body.keywords)
        ? body.keywords.filter((k): k is string => typeof k === 'string')
        : [];
      const sampleAnswer =
        typeof body.sampleAnswer === 'string' ? body.sampleAnswer : '';
      const updateNote =
        typeof body.updateNote === 'string' ? body.updateNote : '';

      const ai = getGeminiClient();

      // Step 1: Verbatim audio transcription preserving fillers and articulation clues
      const transcribeResponse = await callWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: rawMime,
                  data: body.audioBase64 as string,
                },
              },
              {
                text:
                  '이 한국어 청소년지도사 모의 면접 답변 음성을 들리는 그대로 정확하게 받아쓰기 해주세요. ' +
                  '"어", "음", "그", "저기" 같은 추임새나 말 더듬음, 어미가 흐려진 부분도 임의로 지우지 말고 그대로 적어주세요. ' +
                  '만약 사람 음성이 전혀 들리지 않거나 무음/잡음만 있다면 다른 말 없이 정확히 [무음] 이라고만 출력하세요.',
              },
            ],
          },
        })
      );

      const transcript = (transcribeResponse.text ?? '').trim();

      if (!transcript || transcript === '[무음]' || transcript.replace(/[\s[\].]/g, '').length < 2) {
        const emptyResult: SpeechAnalysisResult = {
          hasSpeech: false,
          transcript: '',
          overallScore: 0,
          overallSummary: '음성이 감지되지 않았습니다. 마이크 연결과 입력 볼륨을 확인한 뒤 다시 녹음해 주세요.',
          pronunciation: {
            score: 0,
            grade: '보완 필요',
            fillerCount: 0,
            fillerWords: [],
            clarityFeedback: '인식된 음성이 없어 발음을 분석하지 못했습니다.',
            tip: '마이크와 거리를 15~20cm 정도로 유지하고 또박또박 말씀해 보세요.',
          },
          speed: {
            score: 0,
            syllablesPerMinute: 0,
            wordsPerMinute: 0,
            syllableCount: 0,
            durationSeconds: Math.round(durationSeconds * 10) / 10,
            speakingRatio,
            paceLabel: '매우 느림',
            feedback: '음성이 인식되지 않아 말하기 속도를 산출할 수 없습니다.',
            tip: '답변 시작 버튼을 누른 뒤 바로 첫 문장을 시작해 주세요.',
          },
          accuracy: {
            score: 0,
            isHeadFirst: false,
            matchedKeywords: [],
            missingKeywords: keywords,
            feedback: '음성 답변이 비어 있어 내용 정확성을 평가할 수 없습니다.',
            improvedAnswer: sampleAnswer,
          },
        };
        res.json(emptyResult);
        return;
      }

      // Step 2: Real acoustic/linguistic speaking rate metrics
      const { syllableCount, wordCount } = countKoreanSpeechUnits(transcript);
      const effectiveSeconds = Math.max(durationSeconds, 1);
      const syllablesPerMinute = Math.round((syllableCount / effectiveSeconds) * 60);
      const wordsPerMinute = Math.round((wordCount / effectiveSeconds) * 60);
      const deterministicPaceLabel = computeSpeedLabel(syllablesPerMinute);

      // Step 3: Structured evaluation of pronunciation, speed, and content accuracy
      const evaluationPrompt = [
        `당신은 한국산업인력공단 주관 청소년지도사(2급·3급) 면접시험 전문 평가위원입니다.`,
        `응시자가 마이크에 직접 말한 음성 답변의 받아쓰기 원문과 실제 측정 지표를 분석하여,`,
        `1) 발음 및 전달력, 2) 말하기 빠르기, 3) 내용의 정확성을 냉정하면서도 실질적으로 도움이 되도록 평가해 주세요.`,
        ``,
        `[면접 질문]`,
        `${body.question}`,
        ``,
        `[질문 핵심 키워드]`,
        `${keywords.join(', ') || '없음'}`,
        ``,
        `[30초 두괄식 모범 답안 기준]`,
        `${sampleAnswer}`,
        updateNote ? `\n[최신 법령·정책 주의사항]\n${updateNote}` : '',
        ``,
        `[응시자 실제 측정 수치]`,
        `- 총 녹음 시간: ${durationSeconds.toFixed(1)}초 (권장 30~40초)`,
        `- 유효 발화 비율(침묵 제외): ${Math.round(speakingRatio * 100)}%`,
        `- 총 음절 수: ${syllableCount}음절 (${wordCount}어절)`,
        `- 분당 말하기 속도: 분당 ${syllablesPerMinute}음절 / 분당 ${wordsPerMinute}어절 (면접 적정 기준: 240~340음절/분, 판정: ${deterministicPaceLabel})`,
        ``,
        `[응시자 음성 받아쓰기 원문]`,
        `${transcript}`,
        ``,
        `평가 지침:`,
        `- pronunciation: 받아쓰기 원문에 나타난 추임새("어", "음", "그", "이제", "약간" 등), 반복어, 문장 중간 끊김, 조사·어미 불명확성, 전문 용어 발음 오류 가능성을 분석하세요. grade는 '매우 명료', '양호', '보완 필요' 중 하나를 선택하세요.`,
        `- speed: 위 분당 음절 수(${syllablesPerMinute}음절/분)와 총 시간(${durationSeconds.toFixed(1)}초), 유효 발화 비율(${Math.round(speakingRatio * 100)}%)을 바탕으로 40초 집단면접에서의 속도·호흡 조절을 평가하세요.`,
        `- accuracy: 질문 의도에 맞게 두괄식(결론 먼저)으로 답했는지, 핵심 키워드와 청소년기본법/청소년활동진흥법/성평등가족부·청소년안전망 등 최신 용어를 정확히 썼는지 검증하고, 응시자가 실제로 말한 내용을 살려서 30~40초 분량의 다듬어진 개선 답변(improvedAnswer)을 제시하세요.`,
      ].join('\n');

      const evalResponse = await callWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: evaluationPrompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: {
                  type: Type.INTEGER,
                  description: '종합 점수 (0~100)',
                },
                overallSummary: {
                  type: Type.STRING,
                  description: '면접관 관점의 핵심 1~2문장 총평',
                },
                pronunciation: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    grade: {
                      type: Type.STRING,
                      description: "'매우 명료', '양호', '보완 필요' 중 하나",
                    },
                    fillerCount: { type: Type.INTEGER },
                    fillerWords: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    clarityFeedback: { type: Type.STRING },
                    tip: { type: Type.STRING },
                  },
                  required: [
                    'score',
                    'grade',
                    'fillerCount',
                    'fillerWords',
                    'clarityFeedback',
                    'tip',
                  ],
                },
                speed: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    feedback: { type: Type.STRING },
                    tip: { type: Type.STRING },
                  },
                  required: ['score', 'feedback', 'tip'],
                },
                accuracy: {
                  type: Type.OBJECT,
                  properties: {
                    score: { type: Type.INTEGER },
                    isHeadFirst: { type: Type.BOOLEAN },
                    matchedKeywords: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    missingKeywords: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    feedback: { type: Type.STRING },
                    improvedAnswer: { type: Type.STRING },
                  },
                  required: [
                    'score',
                    'isHeadFirst',
                    'matchedKeywords',
                    'missingKeywords',
                    'feedback',
                    'improvedAnswer',
                  ],
                },
              },
              required: [
                'overallScore',
                'overallSummary',
                'pronunciation',
                'speed',
                'accuracy',
              ],
            },
          },
        })
      );

      const rawJson = (evalResponse.text ?? '').trim();
      const parsed = JSON.parse(rawJson) as {
        overallScore: number;
        overallSummary: string;
        pronunciation: {
          score: number;
          grade: string;
          fillerCount: number;
          fillerWords: string[];
          clarityFeedback: string;
          tip: string;
        };
        speed: {
          score: number;
          feedback: string;
          tip: string;
        };
        accuracy: {
          score: number;
          isHeadFirst: boolean;
          matchedKeywords: string[];
          missingKeywords: string[];
          feedback: string;
          improvedAnswer: string;
        };
      };

      const normalizedGrade: '매우 명료' | '양호' | '보완 필요' =
        parsed.pronunciation.grade === '매우 명료' ||
        parsed.pronunciation.grade === '양호' ||
        parsed.pronunciation.grade === '보완 필요'
          ? parsed.pronunciation.grade
          : parsed.pronunciation.score >= 85
          ? '매우 명료'
          : parsed.pronunciation.score >= 65
          ? '양호'
          : '보완 필요';

      const result: SpeechAnalysisResult = {
        hasSpeech: true,
        transcript,
        overallScore: Math.min(100, Math.max(0, Math.round(parsed.overallScore))),
        overallSummary: parsed.overallSummary,
        pronunciation: {
          score: Math.min(100, Math.max(0, Math.round(parsed.pronunciation.score))),
          grade: normalizedGrade,
          fillerCount: Math.max(0, Math.round(parsed.pronunciation.fillerCount)),
          fillerWords: parsed.pronunciation.fillerWords ?? [],
          clarityFeedback: parsed.pronunciation.clarityFeedback,
          tip: parsed.pronunciation.tip,
        },
        speed: {
          score: Math.min(100, Math.max(0, Math.round(parsed.speed.score))),
          syllablesPerMinute,
          wordsPerMinute,
          syllableCount,
          durationSeconds: Math.round(durationSeconds * 10) / 10,
          speakingRatio: Math.round(speakingRatio * 100) / 100,
          paceLabel: deterministicPaceLabel,
          feedback: parsed.speed.feedback,
          tip: parsed.speed.tip,
        },
        accuracy: {
          score: Math.min(100, Math.max(0, Math.round(parsed.accuracy.score))),
          isHeadFirst: Boolean(parsed.accuracy.isHeadFirst),
          matchedKeywords: parsed.accuracy.matchedKeywords ?? [],
          missingKeywords: parsed.accuracy.missingKeywords ?? [],
          feedback: parsed.accuracy.feedback,
          improvedAnswer: parsed.accuracy.improvedAnswer,
        },
      };

      res.json(result);
    } catch (error) {
      console.error('Speech analysis error:', error);
      const message =
        error instanceof Error
          ? error.message
          : '음성 분석 중 오류가 발생했습니다.';
      const status =
        message.includes('API_KEY') || message.includes('PERMISSION_DENIED')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
