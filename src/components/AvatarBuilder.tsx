import React, { useState } from 'react';
import { Shuffle } from 'lucide-react';
import {
  ACCESSORIES,
  AVATAR_BACKGROUNDS,
  BEARD_STYLES,
  EXPRESSIONS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  SKIN_TONES,
  createRandomAvatar,
} from '../shared/avatarPresets';
import type { AvatarConfig } from '../shared/quizTypes';
import { CartoonAvatar } from './CartoonAvatar';

interface AvatarBuilderProps {
  value: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
}

type BuilderTab = 'skin' | 'hair' | 'beard' | 'outfit' | 'accessory' | 'expression';

const TABS: Array<{ id: BuilderTab; label: string }> = [
  { id: 'skin', label: 'Màu da' },
  { id: 'hair', label: 'Kiểu tóc' },
  { id: 'beard', label: 'Râu' },
  { id: 'outfit', label: 'Trang phục' },
  { id: 'accessory', label: 'Phụ kiện' },
  { id: 'expression', label: 'Biểu cảm' },
];

export const AvatarBuilder: React.FC<AvatarBuilderProps> = ({ value, onChange }) => {
  const [activeTab, setActiveTab] = useState<BuilderTab>('skin');

  return (
    <div className="bg-gradient-to-b from-[#131D36] to-[#0E1629] border border-slate-700/60 rounded-3xl p-4 sm:p-6">
      {/* Preview + Randomize Header */}
      <div className="flex flex-col sm:flex-row items-center gap-5 pb-5 border-b border-slate-800">
        <div className="relative p-1.5 rounded-[44px] bg-[#16213A] border border-slate-700/80">
          <CartoonAvatar avatar={value} size={116} />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <h3 className="font-display text-lg font-bold text-white tracking-wide">
            Thiết kế nhân vật hoạt hình
          </h3>
          <p className="text-sm text-slate-400 mt-0.5">
            Chọn màu da, kiểu tóc, râu, trang phục và phụ kiện riêng cho đội của bạn.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              onClick={() => onChange(createRandomAvatar())}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-4 h-4 text-blue-400" />
              Ngẫu nhiên
            </button>
            <div className="flex items-center gap-2 pl-1">
              {AVATAR_BACKGROUNDS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => onChange({ ...value, bgColor: bg })}
                  aria-label={`Chọn màu nền ${bg}`}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    value.bgColor === bg
                      ? 'border-white scale-110 ring-2 ring-blue-500/60'
                      : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: bg }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-2">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#16213A] text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Options Grid */}
      <div className="mt-4 space-y-4">
        {activeTab === 'skin' && (
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-2.5">Chọn màu da nhân vật</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SKIN_TONES.map((tone) => {
                const selected = value.skinTone === tone.color;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => onChange({ ...value, skinTone: tone.color })}
                    className={`flex items-center gap-2.5 min-h-[48px] px-3 py-2 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-600/20 text-white'
                        : 'border-slate-800 bg-[#16213A] hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-white/25 shrink-0"
                      style={{ backgroundColor: tone.color }}
                    />
                    <span className="truncate">{tone.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'hair' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2.5">Màu tóc</p>
              <div className="flex flex-wrap gap-2.5">
                {HAIR_COLORS.map((hc) => {
                  const selected = value.hairColor === hc.color;
                  return (
                    <button
                      key={hc.color}
                      type="button"
                      onClick={() => onChange({ ...value, hairColor: hc.color })}
                      aria-label={hc.label}
                      title={hc.label}
                      className={`w-10 h-10 rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'border-white scale-110 ring-2 ring-blue-500'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hc.color }}
                    />
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2.5">Kiểu tóc</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {HAIR_STYLES.map((hs) => {
                  const selected = value.hairStyle === hs.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => onChange({ ...value, hairStyle: hs.id })}
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-600/20 text-white'
                          : 'border-slate-800 bg-[#16213A] hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      {hs.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'beard' && (
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-2.5">Kiểu râu & ria mép</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {BEARD_STYLES.map((b) => {
                const selected = value.beardStyle === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onChange({ ...value, beardStyle: b.id })}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-600/20 text-white'
                        : 'border-slate-800 bg-[#16213A] hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'outfit' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2.5">Màu trang phục</p>
              <div className="flex flex-wrap gap-2.5">
                {OUTFIT_COLORS.map((oc) => {
                  const selected = value.outfitColor === oc.color;
                  return (
                    <button
                      key={oc.color}
                      type="button"
                      onClick={() => onChange({ ...value, outfitColor: oc.color })}
                      aria-label={oc.label}
                      title={oc.label}
                      className={`w-10 h-10 rounded-full border-2 transition-transform cursor-pointer ${
                        selected
                          ? 'border-white scale-110 ring-2 ring-blue-500'
                          : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: oc.color }}
                    />
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-2.5">Kiểu trang phục</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {OUTFIT_STYLES.map((os) => {
                  const selected = value.outfitStyle === os.id;
                  return (
                    <button
                      key={os.id}
                      type="button"
                      onClick={() => onChange({ ...value, outfitStyle: os.id })}
                      className={`min-h-[46px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-600/20 text-white'
                          : 'border-slate-800 bg-[#16213A] hover:border-slate-600 text-slate-200'
                      }`}
                    >
                      {os.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'accessory' && (
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-2.5">Phụ kiện đi kèm</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ACCESSORIES.map((acc) => {
                const selected = value.accessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => onChange({ ...value, accessory: acc.id })}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-600/20 text-white'
                        : 'border-slate-800 bg-[#16213A] hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    {acc.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'expression' && (
          <div>
            <p className="text-xs font-semibold text-slate-400 mb-2.5">Biểu cảm khuôn mặt</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {EXPRESSIONS.map((exp) => {
                const selected = value.expression === exp.id;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => onChange({ ...value, expression: exp.id })}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-500 bg-blue-600/20 text-white'
                        : 'border-slate-800 bg-[#16213A] hover:border-slate-600 text-slate-200'
                    }`}
                  >
                    {exp.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
