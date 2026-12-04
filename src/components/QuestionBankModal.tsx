import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, FileText, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { DEFAULT_QUESTIONS } from '../shared/defaultQuestions';
import { parseQuestionsFromText } from '../shared/questionParser';
import type { QuizQuestion } from '../shared/quizTypes';

interface QuestionBankModalProps {
  isOpen: boolean;
  questions: QuizQuestion[];
  onClose: () => void;
  onSaveQuestions: (next: QuizQuestion[]) => void;
}

const SAMPLE_TXT = `Câu 1: Thủ đô của Việt Nam là thành phố nào?
A. TP. Hồ Chí Minh
B. Hà Nội
C. Đà Nẵng
D. Hải Phòng
Đáp án: B

Câu 2: Nước sôi ở bao nhiêu độ C (ở áp suất tiêu chuẩn)?
A. 50 độ C
B. 80 độ C
C. 100 độ C
D. 120 độ C
Đáp án: C`;

export const QuestionBankModal: React.FC<QuestionBankModalProps> = ({
  isOpen,
  questions,
  onClose,
  onSaveQuestions,
}) => {
  const [draft, setDraft] = useState<QuizQuestion[]>(questions);
  const [pasteText, setPasteText] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [tab, setTab] = useState<'list' | 'import'>('list');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(questions);
      setWarnings([]);
    }
  }, [isOpen, questions]);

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
    setDraft((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        question: 'Nhập nội dung câu hỏi mới...',
        options: ['Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D'],
        correctIndex: 0,
      },
    ]);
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

  const handleSave = () => {
    const valid = draft.filter(
      (q) => q.question.trim() && q.options.every((o) => o.trim().length > 0)
    );
    if (valid.length === 0) {
      setWarnings(['Cần ít nhất 1 câu hỏi đầy đủ nội dung và 4 đáp án.']);
      return;
    }
    onSaveQuestions(valid);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-bank-title"
    >
      <div className="bg-[#111A2E] border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800">
          <div>
            <h2 id="question-bank-title" className="font-display text-xl font-bold text-white">
              Bộ câu hỏi trắc nghiệm
            </h2>
            <p className="text-sm text-slate-400">
              {draft.length} câu hỏi · Hỗ trợ tải lên tệp .TXT, .CSV hoặc .JSON
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-11 h-11 rounded-xl border border-slate-700 bg-[#16213A] flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-[#0D1426] border-b border-slate-800">
          <div className="flex items-center gap-1.5 bg-[#16213A] p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTab('list')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'list' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Danh sách ({draft.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('import')}
              className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Chọn tệp câu hỏi
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(DEFAULT_QUESTIONS);
                setWarnings([]);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-700 bg-[#16213A] hover:bg-slate-800 text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Khôi phục 25 câu mặc định
            </button>
          </div>
        </div>

        {/* Warnings */}
        {warnings.length > 0 && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-amber-950/60 border border-amber-700/60 text-amber-200 text-sm">
            {warnings.map((w, i) => (
              <p key={i}>{w}</p>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'import' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#16213A] border border-slate-800 rounded-2xl p-4">
                <div className="text-sm text-slate-300 space-y-1">
                  <p className="font-semibold text-white">Định dạng tệp hỗ trợ</p>
                  <p>
                    1. Văn bản (.txt): Mỗi câu gồm <span className="font-mono text-xs text-blue-300">Câu 1: ...</span>, các dòng{' '}
                    <span className="font-mono text-xs text-blue-300">A. / B. / C. / D.</span> và dòng{' '}
                    <span className="font-mono text-xs text-blue-300">Đáp án: B</span>.
                  </p>
                  <p>
                    2. Bảng (.csv): 6 cột <span className="font-mono text-xs text-blue-300">Câu hỏi, A, B, C, D, Đáp án đúng</span>.
                  </p>
                  <p>
                    3. Tệp JSON: Mảng <span className="font-mono text-xs text-blue-300">{`[{ question, options: [...], correctIndex }]`}</span>.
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
              {draft.map((q, idx) => (
                <div
                  key={q.id}
                  className="border border-slate-800 rounded-2xl p-4 bg-[#16213A] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-mono text-xs font-bold text-slate-400 pt-2.5 tabular-nums shrink-0">
                      Câu {idx + 1}
                    </span>
                    <input
                      type="text"
                      value={q.question}
                      onChange={(e) => updateQuestion(idx, { question: e.target.value })}
                      className="flex-1 rounded-xl border border-slate-700 bg-[#0D1426] px-3.5 py-2 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeQuestion(idx)}
                      aria-label={`Xóa câu ${idx + 1}`}
                      className="w-10 h-10 rounded-xl border border-slate-700 bg-[#0D1426] flex items-center justify-center text-slate-400 hover:text-rose-400 hover:border-rose-500/50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-0 sm:pl-12">
                    {([0, 1, 2, 3] as const).map((optIdx) => {
                      const isCorrect = q.correctIndex === optIdx;
                      const letter = ['A', 'B', 'C', 'D'][optIdx];
                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center gap-2 rounded-xl border p-1.5 ${
                            isCorrect
                              ? 'border-emerald-500/70 bg-emerald-950/40'
                              : 'border-slate-700/80 bg-[#0D1426]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => updateQuestion(idx, { correctIndex: optIdx })}
                            title="Chọn làm đáp án đúng"
                            className={`w-9 h-9 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer ${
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
                            className="flex-1 bg-transparent px-2 py-1 text-sm text-slate-100 focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddEmpty}
                className="w-full min-h-[48px] rounded-2xl border border-dashed border-slate-700 hover:border-blue-500 hover:bg-blue-950/30 text-slate-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Thêm câu hỏi mới
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-slate-800 bg-[#0D1426]">
          <p className="text-xs text-slate-400">
            Mẹo: Nhấn vào chữ cái A/B/C/D bên cạnh đáp án để đánh dấu đáp án đúng.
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
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Lưu bộ câu hỏi ({draft.length} câu)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
