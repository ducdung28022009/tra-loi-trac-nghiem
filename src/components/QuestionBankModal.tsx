import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_QUESTIONS } from '../shared/defaultQuestions';
import { parseQuestionsFromText } from '../shared/questionParser';
import type { QuizQuestion } from '../shared/quizTypes';

interface QuestionBankModalProps {
  isOpen: boolean;
  questions: QuizQuestion[];
  defaultDurationSec: number;
  onClose: () => void;
  onSaveQuestions: (nextQuestions: QuizQuestion[], nextDefaultDurationSec: number) => void;
}

const TIME_PRESETS = [10, 15, 20, 30, 45, 60] as const;
const PER_QUESTION_PRESETS = [5, 10, 15, 20, 30, 45, 60, 90, 120] as const;

const SAMPLE_TXT = `Câu 1: Thủ đô của Việt Nam là thành phố nào?
A. TP. Hồ Chí Minh
B. Hà Nội
C. Đà Nẵng
D. Hải Phòng
Đáp án: B
Thời gian: 15s

Câu 2: Nước sôi ở bao nhiêu độ C (ở áp suất tiêu chuẩn)?
A. 50 độ C
B. 80 độ C
C. 100 độ C
D. 120 độ C
Đáp án: C
Thời gian: 20s`;

function clampDuration(val: number): number {
  if (!Number.isFinite(val) || val <= 0) return 15;
  return Math.max(5, Math.min(300, Math.round(val)));
}

export const QuestionBankModal: React.FC<QuestionBankModalProps> = ({
  isOpen,
  questions,
  defaultDurationSec,
  onClose,
  onSaveQuestions,
}) => {
  const [draft, setDraft] = useState<QuizQuestion[]>(questions);
  const [draftDefaultSec, setDraftDefaultSec] = useState<number>(defaultDurationSec);
  const [customAllInput, setCustomAllInput] = useState<string>(String(defaultDurationSec));
  const [customTimeOpenIds, setCustomTimeOpenIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<'list' | 'import'>('list');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const listBottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(
        questions.map((q) => ({
          ...q,
          options: [...q.options] as [string, string, string, string],
        }))
      );
      setDraftDefaultSec(defaultDurationSec);
      setCustomAllInput(String(defaultDurationSec));
      setCustomTimeOpenIds({});
      setSearchQuery('');
      setWarnings([]);
      setAppliedNotice(null);
    }
  }, [isOpen, questions, defaultDurationSec]);

  const filteredEntries = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return draft
      .map((item, idx) => ({ item, idx }))
      .filter(({ item, idx }) => {
        if (!qLower) return true;
        return (
          `câu ${idx + 1}`.includes(qLower) ||
          item.question.toLowerCase().includes(qLower) ||
          item.options.some((opt) => opt.toLowerCase().includes(qLower))
        );
      });
  }, [draft, searchQuery]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = parseQuestionsFromText(text);
    setWarnings(result.warnings);
    if (result.questions.length > 0) {
      setDraft(result.questions);
      setTab('list');
    } else {
      setPasteText(text);
      setTab('import');
    }
    e.target.value = '';
  };

  const handleParsePaste = () => {
    const result = parseQuestionsFromText(pasteText);
    setWarnings(result.warnings);
    if (result.questions.length > 0) {
      setDraft(result.questions);
      setPasteText('');
      setTab('list');
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_TXT], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau-cau-hoi-trac-nghiem.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddEmpty = () => {
    setSearchQuery('');
    setDraft((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        question: 'Nhập nội dung câu hỏi mới...',
        options: ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'],
        correctIndex: 0,
      },
    ]);
    setTimeout(() => {
      listBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 50);
  };

  const updateQuestion = (index: number, patch: Partial<QuizQuestion>) => {
    setDraft((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  };

  const updateOption = (qIndex: number, optIndex: 0 | 1 | 2 | 3, value: string) => {
    setDraft((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOpts = [...q.options] as [string, string, string, string];
        nextOpts[optIndex] = value;
        return { ...q, options: nextOpts };
      })
    );
  };

  const removeQuestion = (index: number) => {
    setDraft((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDefaultDurationSelect = (sec: number) => {
    const clean = clampDuration(sec);
    setDraftDefaultSec(clean);
    setCustomAllInput(String(clean));
  };

  const handleApplyTimeToAll = () => {
    const clean = clampDuration(Number(customAllInput) || draftDefaultSec);
    setDraftDefaultSec(clean);
    setCustomAllInput(String(clean));
    setDraft((prev) =>
      prev.map((q) => {
        const copy = { ...q };
        delete copy.timeLimitSec;
        return copy;
      })
    );
    setCustomTimeOpenIds({});
    setAppliedNotice(`Đã áp dụng ${clean} giây cho tất cả ${draft.length} câu hỏi.`);
    setTimeout(() => setAppliedNotice(null), 2500);
  };

  const handleSave = () => {
    const cleanDefault = clampDuration(Number(customAllInput) || draftDefaultSec);
    const valid = draft
      .map((q) => ({
        ...q,
        question: q.question.trim(),
        options: [
          q.options[0].trim(),
          q.options[1].trim(),
          q.options[2].trim(),
          q.options[3].trim(),
        ] as [string, string, string, string],
        ...(q.timeLimitSec !== undefined
          ? { timeLimitSec: clampDuration(q.timeLimitSec) }
          : {}),
      }))
      .filter((q) => q.question && q.options.every((o) => o.length > 0));

    if (valid.length === 0) {
      setWarnings(['Cần ít nhất 1 câu hỏi đầy đủ nội dung và 4 đáp án.']);
      return;
    }
    onSaveQuestions(valid, cleanDefault);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-bank-title"
    >
      <div className="bg-[#111A2E] border border-indigo-500/30 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-800 shrink-0">
          <div>
            <h2 id="question-bank-title" className="font-display text-xl font-bold text-white">
              Chỉnh sửa câu hỏi, đáp án & thời gian
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {draft.length} câu hỏi · Mặc định {draftDefaultSec} giây/câu · Có thể chỉnh riêng từng câu
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-10 h-10 rounded-xl border border-slate-700 bg-[#16213A] flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-3 bg-[#0D1426] border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-1.5 bg-[#16213A] p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'list' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Danh sách ({draft.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('import')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'import' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Nhập từ tệp / Văn bản
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.json,.tsv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Chọn tệp câu hỏi
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(
                  DEFAULT_QUESTIONS.map((q) => ({
                    ...q,
                    options: [...q.options] as [string, string, string, string],
                  }))
                );
                setDraftDefaultSec(15);
                setCustomAllInput('15');
                setWarnings([]);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-700 bg-[#16213A] hover:bg-slate-800 text-slate-200 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Khôi phục 25 câu mặc định
            </button>
          </div>
        </div>

        {/* Global Time Selector Bar */}
        {tab === 'list' && (
          <div className="px-5 sm:px-6 py-3 bg-[#121D36] border-b border-indigo-500/20 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 mr-1">
                <Clock className="w-4 h-4" />
                Thời gian mặc định:
              </span>
              {TIME_PRESETS.map((sec) => {
                const active = draftDefaultSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleDefaultDurationSelect(sec)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-[#19274A] text-slate-200 hover:bg-[#233563] border border-indigo-400/25'
                    }`}
                  >
                    {sec}s
                  </button>
                );
              })}

              <div className="inline-flex items-center gap-1 bg-[#0B1224] border border-indigo-400/30 rounded-lg px-2 py-1">
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={customAllInput}
                  onChange={(e) => {
                    setCustomAllInput(e.target.value);
                    const n = Number(e.target.value);
                    if (Number.isFinite(n) && n >= 5 && n <= 300) {
                      setDraftDefaultSec(Math.round(n));
                    }
                  }}
                  aria-label="Nhập số giây mặc định"
                  className="w-12 bg-transparent font-mono text-xs font-bold text-white text-center focus:outline-none"
                />
                <span className="text-[11px] text-slate-400">giây</span>
              </div>

              <button
                type="button"
                onClick={handleApplyTimeToAll}
                className="px-3 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Áp dụng cho tất cả câu
              </button>
            </div>

            <div className="relative flex-1 min-w-[190px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm câu hỏi hoặc đáp án..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0B1224] border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
          </div>
        )}

        {/* Warnings / Notices */}
        {warnings.length > 0 && (
          <div className="mx-5 sm:mx-6 mt-3 p-3.5 rounded-xl bg-amber-950/60 border border-amber-700/60 text-amber-200 text-sm shrink-0">
            {warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}

        {appliedNotice && (
          <div className="mx-5 sm:mx-6 mt-3 px-3.5 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold shrink-0">
            {appliedNotice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'import' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#16213A] border border-slate-800 rounded-2xl p-4">
                <div className="text-sm text-slate-300 space-y-1">
                  <p className="font-semibold text-white">Định dạng tệp hỗ trợ</p>
                  <p>
                    1. Văn bản (.txt): Mỗi câu gồm <span className="font-mono text-xs text-blue-300">Câu 1: ...</span>, các dòng{' '}
                    <span className="font-mono text-xs text-blue-300">A. / B. / C. / D.</span>,{' '}
                    <span className="font-mono text-xs text-blue-300">Đáp án: B</span> và (tùy chọn){' '}
                    <span className="font-mono text-xs text-blue-300">Thời gian: 20s</span>.
                  </p>
                  <p>
                    2. Bảng (.csv): 6 hoặc 7 cột <span className="font-mono text-xs text-blue-300">Câu hỏi, A, B, C, D, Đáp án đúng, [Thời gian]</span>.
                  </p>
                  <p>
                    3. Tệp JSON: Mảng <span className="font-mono text-xs text-blue-300">{`[{ question, options: [...], correctIndex, timeLimitSec }]`}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSample}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-700 bg-[#111A2E] hover:bg-slate-800 text-slate-200 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Tải tệp mẫu (.txt)
                </button>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-200 mb-2">
                  Hoặc dán trực tiếp nội dung câu hỏi vào đây
                </label>
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={10}
                  placeholder={SAMPLE_TXT}
                  className="w-full rounded-2xl border border-slate-700 bg-[#0D1426] p-4 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleParsePaste}
                  disabled={!pasteText.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-semibold cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  Phân tích & Nạp câu hỏi
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEntries.map(({ item: q, idx }) => {
                const effectiveTime = q.timeLimitSec ?? draftDefaultSec;
                const isCustomPreset =
                  q.timeLimitSec !== undefined &&
                  !PER_QUESTION_PRESETS.includes(
                    q.timeLimitSec as (typeof PER_QUESTION_PRESETS)[number]
                  );
                const showCustomInput = Boolean(customTimeOpenIds[q.id]) || isCustomPreset;

                return (
                  <div
                    key={q.id}
                    className="border border-slate-800 rounded-2xl p-4 bg-[#16213A] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-[#0D1426] border border-indigo-400/30 font-mono text-xs font-bold text-cyan-300 tabular-nums">
                          Câu {idx + 1}
                        </span>
                        {q.timeLimitSec !== undefined && (
                          <span className="text-[11px] font-semibold text-amber-300">
                            Thời gian riêng: {effectiveTime}s
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1426] px-2.5 py-1.5">
                          <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <select
                            value={
                              showCustomInput
                                ? 'custom'
                                : q.timeLimitSec !== undefined
                                  ? String(q.timeLimitSec)
                                  : ''
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '') {
                                setCustomTimeOpenIds((prev) => ({ ...prev, [q.id]: false }));
                                updateQuestion(idx, { timeLimitSec: undefined });
                              } else if (val === 'custom') {
                                setCustomTimeOpenIds((prev) => ({ ...prev, [q.id]: true }));
                                if (q.timeLimitSec === undefined) {
                                  updateQuestion(idx, { timeLimitSec: draftDefaultSec });
                                }
                              } else {
                                setCustomTimeOpenIds((prev) => ({ ...prev, [q.id]: false }));
                                updateQuestion(idx, { timeLimitSec: Number(val) });
                              }
                            }}
                            aria-label={`Thời gian câu ${idx + 1}`}
                            className="bg-transparent text-xs font-semibold text-slate-100 focus:outline-none cursor-pointer"
                          >
                            <option value="" className="bg-[#0D1426] text-slate-200">
                              Mặc định ({draftDefaultSec}s)
                            </option>
                            {PER_QUESTION_PRESETS.map((sec) => (
                              <option key={sec} value={String(sec)} className="bg-[#0D1426] text-white">
                                {sec} giây
                              </option>
                            ))}
                            <option value="custom" className="bg-[#0D1426] text-amber-300">
                              Tùy chỉnh...
                            </option>
                          </select>

                          {showCustomInput && (
                            <input
                              type="number"
                              min={5}
                              max={300}
                              value={q.timeLimitSec ?? draftDefaultSec}
                              onChange={(e) => {
                                const n = Number(e.target.value);
                                if (Number.isFinite(n)) {
                                  updateQuestion(idx, {
                                    timeLimitSec: Math.max(5, Math.min(300, Math.round(n))),
                                  });
                                }
                              }}
                              aria-label={`Nhập số giây cho câu ${idx + 1}`}
                              className="w-14 ml-1 px-1.5 py-0.5 rounded bg-[#16213A] border border-cyan-500/40 font-mono text-xs font-bold text-white text-center focus:outline-none"
                            />
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeQuestion(idx)}
                          aria-label={`Xóa câu ${idx + 1}`}
                          title="Xóa câu này"
                          className="w-9 h-9 rounded-xl border border-slate-700 bg-[#0D1426] flex items-center justify-center text-slate-400 hover:text-rose-400 hover:border-rose-500/50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={q.question}
                      onChange={(e) => updateQuestion(idx, { question: e.target.value })}
                      placeholder="Nhập nội dung câu hỏi..."
                      className="w-full rounded-xl border border-slate-700 bg-[#0D1426] px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-y"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {([0, 1, 2, 3] as const).map((optIdx) => {
                        const isCorrect = q.correctIndex === optIdx;
                        const letter = ['A', 'B', 'C', 'D'][optIdx];
                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center gap-2 rounded-xl border p-1.5 transition-colors ${
                              isCorrect
                                ? 'border-emerald-500/70 bg-emerald-950/40'
                                : 'border-slate-700/80 bg-[#0D1426] focus-within:border-cyan-400/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => updateQuestion(idx, { correctIndex: optIdx })}
                              title="Chọn làm đáp án đúng"
                              className={`w-9 h-9 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {isCorrect ? <Check className="w-4 h-4" /> : letter}
                            </button>
                            <input
                              type="text"
                              value={q.options[optIdx]}
                              onChange={(e) => updateOption(idx, optIdx, e.target.value)}
                              placeholder={`Nhập đáp án ${letter}...`}
                              className="flex-1 min-w-0 bg-transparent px-2 py-1 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                            />
                            {isCorrect && (
                              <span className="text-[10px] font-bold text-emerald-300 pr-1.5 shrink-0">
                                Đúng
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {filteredEntries.length === 0 && (
                <div className="py-10 text-center text-sm text-slate-400">
                  Không tìm thấy câu hỏi nào khớp với "{searchQuery}".
                </div>
              )}

              <button
                type="button"
                onClick={handleAddEmpty}
                className="w-full min-h-[48px] rounded-2xl border border-dashed border-slate-700 hover:border-cyan-400 hover:bg-cyan-950/20 text-slate-300 hover:text-cyan-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Thêm câu hỏi mới
              </button>
              <div ref={listBottomRef} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-slate-800 bg-[#0D1426] shrink-0">
          <p className="text-xs text-slate-400">
            Mẹo: Nhấn vào chữ cái A/B/C/D để chọn đáp án đúng · Chỉnh trực tiếp ô câu hỏi, đáp án và thời gian từng câu.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-700 bg-[#16213A] hover:bg-slate-800 text-slate-200 text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-sm font-semibold cursor-pointer shadow-lg shadow-blue-600/20"
            >
              Lưu thay đổi ({draft.length} câu)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
