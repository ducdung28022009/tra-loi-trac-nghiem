import type { QuizQuestion } from './quizTypes';

export interface ParseResult {
  questions: QuizQuestion[];
  warnings: string[];
}

function normalizeAnswerLetter(raw: string): 0 | 1 | 2 | 3 | null {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'A' || cleaned === '1' || cleaned === '0') return 0;
  if (cleaned === 'B' || cleaned === '2') return 1;
  if (cleaned === 'C' || cleaned === '3') return 2;
  if (cleaned === 'D' || cleaned === '4') return 3;
  const firstLetter = cleaned.match(/^([ABCD])[\.\)\:\s]?/);
  if (firstLetter) {
    if (firstLetter[1] === 'A') return 0;
    if (firstLetter[1] === 'B') return 1;
    if (firstLetter[1] === 'C') return 2;
    if (firstLetter[1] === 'D') return 3;
  }
  return null;
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseTimeLimitSec(raw: unknown): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const str = String(raw).trim().replace(/giây|sec|s$/i, '').trim();
  const num = Number(str);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Math.max(5, Math.min(300, Math.round(num)));
}

export function parseQuestionsFromText(rawText: string): ParseResult {
  const trimmed = rawText.trim();
  const warnings: string[] = [];

  if (!trimmed) {
    return { questions: [], warnings: ['Nội dung tệp đang trống.'] };
  }

  // 1. Try JSON
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.questions)
          ? parsed.questions
          : [];
      const questions: QuizQuestion[] = [];
      list.forEach((item: Record<string, unknown>, idx: number) => {
        const qText = String(item.question ?? item.cauHoi ?? item.q ?? '').trim();
        let opts: string[] = [];
        if (Array.isArray(item.options)) {
          opts = item.options.map((o) => String(o).trim());
        } else if (Array.isArray(item.dapAn)) {
          opts = item.dapAn.map((o) => String(o).trim());
        } else if (item.A !== undefined || item.a !== undefined) {
          opts = [
            String(item.A ?? item.a ?? '').trim(),
            String(item.B ?? item.b ?? '').trim(),
            String(item.C ?? item.c ?? '').trim(),
            String(item.D ?? item.d ?? '').trim(),
          ];
        }
        let correctIdx: 0 | 1 | 2 | 3 | null = null;
        if (typeof item.correctIndex === 'number' && item.correctIndex >= 0 && item.correctIndex <= 3) {
          correctIdx = item.correctIndex as 0 | 1 | 2 | 3;
        } else if (item.answer !== undefined) {
          correctIdx = normalizeAnswerLetter(String(item.answer));
        } else if (item.correct !== undefined) {
          correctIdx = normalizeAnswerLetter(String(item.correct));
        } else if (item.dapAnDung !== undefined) {
          correctIdx = normalizeAnswerLetter(String(item.dapAnDung));
        }

        const timeLimitSec = parseTimeLimitSec(
          item.timeLimitSec ?? item.time ?? item.thoiGian ?? item.duration
        );

        if (qText && opts.length >= 4 && correctIdx !== null) {
          questions.push({
            id: `imported-${idx + 1}-${Date.now()}`,
            question: qText,
            options: [opts[0], opts[1], opts[2], opts[3]],
            correctIndex: correctIdx,
            ...(timeLimitSec !== undefined ? { timeLimitSec } : {}),
          });
        } else {
          warnings.push(`Dòng JSON #${idx + 1} thiếu câu hỏi, 4 đáp án hoặc đáp án đúng.`);
        }
      });
      if (questions.length > 0) {
        return { questions, warnings };
      }
    } catch {
      // Fallback to text/CSV parsing
    }
  }

  // 2. Try CSV / Pipe / Tab delimited (6 or 7 columns: Question | A | B | C | D | Correct | [TimeSec])
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const firstLine = lines[0] ?? '';
  const detectedDelimiter = firstLine.includes('|')
    ? '|'
    : firstLine.includes('\t')
      ? '\t'
      : firstLine.includes(';')
        ? ';'
        : firstLine.includes(',')
          ? ','
          : null;

  if (detectedDelimiter && parseCsvLine(firstLine, detectedDelimiter).length >= 6) {
    const csvQuestions: QuizQuestion[] = [];
    lines.forEach((line, idx) => {
      const cols = parseCsvLine(line, detectedDelimiter);
      if (cols.length < 6) return;
      // Skip header row
      if (
        idx === 0 &&
        /câu hỏi|question/i.test(cols[0]) &&
        /đáp án|answer|correct/i.test(cols[5])
      ) {
        return;
      }
      const correctIdx = normalizeAnswerLetter(cols[5]);
      const timeLimitSec = parseTimeLimitSec(cols[6]);
      if (cols[0] && cols[1] && cols[2] && cols[3] && cols[4] && correctIdx !== null) {
        csvQuestions.push({
          id: `csv-${idx + 1}-${Date.now()}`,
          question: cols[0],
          options: [cols[1], cols[2], cols[3], cols[4]],
          correctIndex: correctIdx,
          ...(timeLimitSec !== undefined ? { timeLimitSec } : {}),
        });
      } else {
        warnings.push(`Dòng ${idx + 1} không hợp lệ (cần: Câu hỏi, A, B, C, D, Đáp án đúng).`);
      }
    });
    if (csvQuestions.length > 0) {
      return { questions: csvQuestions, warnings };
    }
  }

  // 3. Structured Vietnamese TXT block parser
  // Supports:
  // Câu 1: ...
  // A. ...
  // B. ... (or *B. ... for correct)
  // C. ...
  // D. ...
  // Đáp án: B
  // Thời gian: 20s (tùy chọn)
  const txtQuestions: QuizQuestion[] = [];
  let currentQ = '';
  let opts: Array<string | null> = [null, null, null, null];
  let currentCorrect: 0 | 1 | 2 | 3 | null = null;
  let currentTime: number | undefined = undefined;

  const flushBlock = () => {
    if (currentQ && opts[0] && opts[1] && opts[2] && opts[3]) {
      txtQuestions.push({
        id: `txt-${txtQuestions.length + 1}-${Date.now()}`,
        question: currentQ.trim(),
        options: [opts[0], opts[1], opts[2], opts[3]],
        correctIndex: currentCorrect ?? 0,
        ...(currentTime !== undefined ? { timeLimitSec: currentTime } : {}),
      });
      if (currentCorrect === null) {
        warnings.push(`Câu "${currentQ.slice(0, 40)}..." chưa ghi đáp án đúng, tạm chọn A.`);
      }
    }
    currentQ = '';
    opts = [null, null, null, null];
    currentCorrect = null;
    currentTime = undefined;
  };

  for (const rawLine of lines) {
    // Time line: "Thời gian: 20s" / "Time: 30"
    const timeMatch = rawLine.match(/^(?:thời gian|time(?:\s*limit)?|duration)\s*[:\-]\s*(.+)$/i);
    if (timeMatch) {
      const parsedTime = parseTimeLimitSec(timeMatch[1]);
      if (parsedTime !== undefined) currentTime = parsedTime;
      continue;
    }

    // Answer line: "Đáp án: B" / "Đáp án đúng: C" / "Answer: A"
    const ansMatch = rawLine.match(/^(?:đáp án(?: đúng)?|answer|correct|key)\s*[:\-]\s*(.+)$/i);
    if (ansMatch) {
      const idx = normalizeAnswerLetter(ansMatch[1]);
      if (idx !== null) currentCorrect = idx;
      continue;
    }

    // Option line: "*A. text" or "A. text" or "B) text"
    const optMatch = rawLine.match(/^(\*)?\s*([ABCDabcd])\s*[\.\)\:\-]\s+(.+)$/);
    if (optMatch) {
      const isStarred = Boolean(optMatch[1]);
      const letterIdx = normalizeAnswerLetter(optMatch[2]);
      let text = optMatch[3].trim();
      if (/\(\s*(?:đúng|correct|\*)\s*\)$/i.test(text)) {
        text = text.replace(/\(\s*(?:đúng|correct|\*)\s*\)$/i, '').trim();
        if (letterIdx !== null) currentCorrect = letterIdx;
      }
      if (letterIdx !== null) {
        opts[letterIdx] = text;
        if (isStarred) currentCorrect = letterIdx;
      }
      continue;
    }

    // New question start: "Câu 1: ..." or "1. ..." or plain line after options started
    if (opts.some((o) => o !== null)) {
      flushBlock();
    }
    const qPrefixMatch = rawLine.match(/^(?:câu\s*\d+|question\s*\d+|\d+)\s*[\.\:\)\-]\s*(.+)$/i);
    if (qPrefixMatch) {
      currentQ = currentQ ? `${currentQ} ${qPrefixMatch[1].trim()}` : qPrefixMatch[1].trim();
    } else {
      currentQ = currentQ ? `${currentQ} ${rawLine}` : rawLine;
    }
  }
  flushBlock();

  if (txtQuestions.length === 0) {
    warnings.push(
      'Không nhận diện được câu hỏi. Vui lòng dùng định dạng TXT (Câu 1 / A. / B. / C. / D. / Đáp án: A), CSV hoặc JSON.'
    );
  }

  return { questions: txtQuestions, warnings };
}
