import React from 'react';
import type { AvatarConfig } from '../shared/quizTypes';

interface CartoonAvatarProps {
  avatar: AvatarConfig;
  size?: number;
  className?: string;
}

const OUTLINE = '#1E293B';

function shadeColor(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + Math.round(2.55 * percent)));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + Math.round(2.55 * percent)));
  const b = Math.min(255, Math.max(0, (num & 0xff) + Math.round(2.55 * percent)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const CartoonAvatar: React.FC<CartoonAvatarProps> = ({
  avatar,
  size = 96,
  className = '',
}) => {
  const skinShadow = shadeColor(avatar.skinTone, -12);
  const outfitShadow = shadeColor(avatar.outfitColor, -16);
  const outfitLight = shadeColor(avatar.outfitColor, 18);
  const hairHighlight = shadeColor(avatar.hairColor, 16);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label="Ảnh đại diện nhân vật hoạt hình"
    >
      <defs>
        <clipPath id="avatar-circle-clip">
          <rect x="4" y="4" width="152" height="152" rx="40" />
        </clipPath>
      </defs>

      <g clipPath="url(#avatar-circle-clip)">
        {/* Background */}
        <rect x="0" y="0" width="160" height="160" fill={avatar.bgColor || '#DBEAFE'} />
        <circle cx="132" cy="28" r="36" fill="#FFFFFF" fillOpacity="0.35" />
        <circle cx="24" cy="138" r="28" fill="#FFFFFF" fillOpacity="0.25" />

        {/* Back Hair Layer */}
        {avatar.hairStyle === 'longwavy' && (
          <path
            d="M36 62 C30 92, 28 122, 40 144 L120 144 C132 122, 130 92, 124 62 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'bob' && (
          <path
            d="M38 64 C34 86, 36 105, 48 112 L112 112 C124 105, 126 86, 122 64 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'ponytail' && (
          <path
            d="M112 58 C134 56, 144 82, 134 114 C128 106, 124 94, 118 88 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'twinbuns' && (
          <>
            <circle cx="38" cy="48" r="16" fill={avatar.hairColor} stroke={OUTLINE} strokeWidth="3" />
            <circle cx="122" cy="48" r="16" fill={avatar.hairColor} stroke={OUTLINE} strokeWidth="3" />
          </>
        )}
        {avatar.hairStyle === 'afro' && (
          <circle cx="80" cy="62" r="48" fill={avatar.hairColor} stroke={OUTLINE} strokeWidth="3" />
        )}

        {/* Outfit Layer */}
        <g>
          {/* Base torso */}
          <path
            d="M28 160 C30 124, 52 114, 80 114 C108 114, 130 124, 132 160 Z"
            fill={avatar.outfitStyle === 'astronaut' ? '#F8FAFC' : avatar.outfitStyle === 'knight' ? '#94A3B8' : avatar.outfitColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {avatar.outfitStyle === 'tshirt' && (
            <path
              d="M62 116 C68 128, 92 128, 98 116"
              fill={outfitShadow}
              stroke={OUTLINE}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {avatar.outfitStyle === 'hoodie' && (
            <>
              <path
                d="M52 116 C56 132, 104 132, 108 116 C100 124, 60 124, 52 116 Z"
                fill={outfitShadow}
                stroke={OUTLINE}
                strokeWidth="2.5"
              />
              <line x1="70" y1="126" x2="68" y2="148" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
              <line x1="90" y1="126" x2="92" y2="148" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            </>
          )}

          {avatar.outfitStyle === 'suit' && (
            <>
              <polygon points="64,116 96,116 80,152" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
              <polygon points="76,120 84,120 86,144 80,152 74,144" fill="#DC2626" stroke={OUTLINE} strokeWidth="2" />
              <path d="M54 118 L66 136 L60 140 L68 158" stroke={OUTLINE} strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M106 118 L94 136 L100 140 L92 158" stroke={OUTLINE} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </>
          )}

          {avatar.outfitStyle === 'aodai' && (
            <>
              <rect x="65" y="109" width="30" height="11" rx="4" fill={outfitShadow} stroke={OUTLINE} strokeWidth="2.5" />
              <path d="M80 120 L102 134 L102 160" stroke="#FBBF24" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <circle cx="95" cy="130" r="2.2" fill="#FBBF24" />
              <circle cx="100" cy="138" r="2.2" fill="#FBBF24" />
            </>
          )}

          {avatar.outfitStyle === 'bomber' && (
            <>
              <path d="M28 160 C30 126, 48 118, 56 118 L52 160 Z" fill={outfitLight} stroke={OUTLINE} strokeWidth="2.5" />
              <path d="M132 160 C130 126, 112 118, 104 118 L108 160 Z" fill={outfitLight} stroke={OUTLINE} strokeWidth="2.5" />
              <line x1="80" y1="120" x2="80" y2="160" stroke="#FFFFFF" strokeWidth="3" />
            </>
          )}

          {avatar.outfitStyle === 'sailor' && (
            <>
              <path d="M50 118 L80 142 L110 118 L104 115 L80 132 L56 115 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2.5" />
              <polygon points="75,134 85,134 82,150 78,150" fill="#DC2626" stroke={OUTLINE} strokeWidth="2" />
            </>
          )}

          {avatar.outfitStyle === 'knight' && (
            <>
              <path d="M32 142 C34 122, 50 116, 62 118 C52 132, 46 142, 32 142 Z" fill="#CBD5E1" stroke={OUTLINE} strokeWidth="2.5" />
              <path d="M128 142 C126 122, 110 116, 98 118 C108 132, 114 142, 128 142 Z" fill="#CBD5E1" stroke={OUTLINE} strokeWidth="2.5" />
              <polygon points="80,126 90,136 80,150 70,136" fill="#F59E0B" stroke={OUTLINE} strokeWidth="2" />
            </>
          )}

          {avatar.outfitStyle === 'astronaut' && (
            <>
              <rect x="58" y="110" width="44" height="12" rx="6" fill={avatar.outfitColor} stroke={OUTLINE} strokeWidth="2.5" />
              <rect x="66" y="130" width="28" height="18" rx="4" fill="#E2E8F0" stroke={OUTLINE} strokeWidth="2" />
              <circle cx="74" cy="139" r="3" fill="#EF4444" />
              <circle cx="84" cy="139" r="3" fill="#2563EB" />
            </>
          )}
        </g>

        {/* Neck */}
        <rect x="69" y="96" width="22" height="24" rx="8" fill={skinShadow} stroke={OUTLINE} strokeWidth="3" />

        {/* Ears */}
        <circle cx="44" cy="74" r="9" fill={avatar.skinTone} stroke={OUTLINE} strokeWidth="3" />
        <circle cx="116" cy="74" r="9" fill={avatar.skinTone} stroke={OUTLINE} strokeWidth="3" />

        {/* Face / Head */}
        <rect
          x="45"
          y="36"
          width="70"
          height="74"
          rx="34"
          fill={avatar.skinTone}
          stroke={OUTLINE}
          strokeWidth="3"
        />

        {/* Rosy Cheeks */}
        <ellipse cx="58" cy="82" rx="6" ry="3.5" fill="#FB7185" fillOpacity="0.45" />
        <ellipse cx="102" cy="82" rx="6" ry="3.5" fill="#FB7185" fillOpacity="0.45" />

        {/* Beard / Facial Hair (under mouth/chin) */}
        {avatar.beardStyle === 'stubble' && (
          <path
            d="M52 84 C52 104, 108 104, 108 84"
            stroke={avatar.hairColor}
            strokeWidth="7"
            strokeDasharray="2 4"
            strokeLinecap="round"
            opacity="0.55"
          />
        )}
        {avatar.beardStyle === 'full' && (
          <path
            d="M46 76 C46 106, 64 114, 80 114 C96 114, 114 106, 114 76 C108 82, 102 88, 94 88 L66 88 C58 88, 52 82, 46 76 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        {avatar.beardStyle === 'bushy' && (
          <path
            d="M44 74 C40 104, 58 122, 80 122 C102 122, 120 104, 116 74 C106 82, 98 86, 80 86 C62 86, 54 82, 44 74 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.beardStyle === 'goatee' && (
          <path
            d="M70 96 C70 110, 90 110, 90 96 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}

        {/* Eyes & Eyebrows */}
        <g>
          {/* Eyebrows */}
          <path d="M58 61 Q64 57 70 60" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
          <path
            d={avatar.expression === 'cool' ? 'M90 61 Q96 59 102 60' : 'M90 60 Q96 57 102 61'}
            stroke={OUTLINE}
            strokeWidth="2.8"
            strokeLinecap="round"
          />

          {/* Left Eye */}
          <circle cx="64" cy="70" r="4.5" fill={OUTLINE} />
          <circle cx="65.5" cy="68.5" r="1.5" fill="#FFFFFF" />

          {/* Right Eye */}
          {avatar.expression === 'wink' ? (
            <path d="M90 70 Q96 65 102 70" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <circle cx="96" cy="70" r="4.5" fill={OUTLINE} />
              <circle cx="97.5" cy="68.5" r="1.5" fill="#FFFFFF" />
            </>
          )}
        </g>

        {/* Nose */}
        <path d="M78 74 Q82 79 78 81" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" fill="none" />

        {/* Mouth */}
        {avatar.expression === 'smile' && (
          <path d="M68 88 Q80 98 92 88" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {avatar.expression === 'wink' && (
          <path d="M70 88 Q80 96 91 87" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" fill="none" />
        )}
        {avatar.expression === 'excited' && (
          <>
            <path d="M67 87 Q80 102 93 87 Z" fill="#991B1B" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M73 94 Q80 91 87 94 Q80 98 73 94 Z" fill="#FB7185" />
          </>
        )}
        {avatar.expression === 'cool' && (
          <path d="M72 90 Q82 92 90 87" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        )}
        {avatar.expression === 'calm' && (
          <path d="M72 89 Q80 93 88 89" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        )}

        {/* Mustache overlay */}
        {(avatar.beardStyle === 'mustache' || avatar.beardStyle === 'full' || avatar.beardStyle === 'bushy') && (
          <path
            d="M64 87 C70 80, 77 83, 80 86 C83 83, 90 80, 96 87 C90 90, 84 89, 80 87 C76 89, 70 90, 64 87 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}

        {/* Front Hair Layer */}
        {avatar.hairStyle === 'spiky' && (
          <path
            d="M44 58 C42 40, 56 26, 68 32 L74 18 L86 30 L98 20 L102 34 C114 34, 118 46, 116 58 C108 46, 94 42, 80 42 C66 42, 52 46, 44 58 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'sidepart' && (
          <path
            d="M44 60 C42 36, 62 26, 84 26 C104 26, 118 40, 116 60 C108 48, 92 42, 74 48 C62 52, 52 50, 44 60 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'messy' && (
          <path
            d="M42 62 C40 36, 58 24, 80 24 C102 24, 120 36, 118 62 C110 48, 102 46, 94 52 C88 44, 78 44, 72 52 C64 46, 52 48, 42 62 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'bob' && (
          <path
            d="M43 60 C44 34, 62 26, 80 26 C98 26, 116 34, 117 60 C106 46, 94 42, 80 42 C66 42, 54 46, 43 60 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'longwavy' && (
          <path
            d="M43 62 C43 34, 62 24, 80 24 C98 24, 117 34, 117 62 C108 46, 94 40, 80 46 C66 40, 52 46, 43 62 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {(avatar.hairStyle === 'ponytail' || avatar.hairStyle === 'twinbuns') && (
          <path
            d="M44 58 C46 34, 64 26, 80 26 C96 26, 114 34, 116 58 C106 44, 92 42, 80 46 C68 42, 54 44, 44 58 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'mohawk' && (
          <path
            d="M70 46 L68 18 L80 24 L92 16 L90 46 C84 42, 76 42, 70 46 Z"
            fill={avatar.hairColor}
            stroke={OUTLINE}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {avatar.hairStyle === 'afro' && (
          <path
            d="M45 58 C54 44, 106 44, 115 58"
            stroke={hairHighlight}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Accessories Layer */}
        {avatar.accessory === 'round_glasses' && (
          <g>
            <circle cx="64" cy="70" r="11" fill="#FFFFFF" fillOpacity="0.22" stroke={OUTLINE} strokeWidth="2.8" />
            <circle cx="96" cy="70" r="11" fill="#FFFFFF" fillOpacity="0.22" stroke={OUTLINE} strokeWidth="2.8" />
            <path d="M75 70 Q80 67 85 70" stroke={OUTLINE} strokeWidth="2.8" fill="none" />
            <line x1="45" y1="69" x2="53" y2="70" stroke={OUTLINE} strokeWidth="2.5" />
            <line x1="107" y1="70" x2="115" y2="69" stroke={OUTLINE} strokeWidth="2.5" />
          </g>
        )}

        {avatar.accessory === 'sunglasses' && (
          <g>
            <rect x="50" y="61" width="26" height="16" rx="5" fill="#0F172A" stroke={OUTLINE} strokeWidth="2.5" />
            <rect x="84" y="61" width="26" height="16" rx="5" fill="#0F172A" stroke={OUTLINE} strokeWidth="2.5" />
            <line x1="76" y1="67" x2="84" y2="67" stroke={OUTLINE} strokeWidth="3" />
            <line x1="55" y1="65" x2="62" y2="73" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
            <line x1="89" y1="65" x2="96" y2="73" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {avatar.accessory === 'cap' && (
          <g>
            <path
              d="M42 50 C44 28, 62 20, 82 20 C102 20, 116 30, 118 50 Z"
              fill="#EF4444"
              stroke={OUTLINE}
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M40 50 C62 42, 108 42, 130 52 C112 56, 66 56, 40 50 Z"
              fill="#DC2626"
              stroke={OUTLINE}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
        )}

        {avatar.accessory === 'crown' && (
          <path
            d="M56 36 L52 14 L68 25 L80 10 L92 25 L108 14 L104 36 Z"
            fill="#FBBF24"
            stroke={OUTLINE}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        )}

        {avatar.accessory === 'headphones' && (
          <g>
            <path
              d="M39 70 C39 36, 56 20, 80 20 C104 20, 121 36, 121 70"
              stroke="#334155"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
            />
            <rect x="33" y="60" width="12" height="26" rx="6" fill="#2563EB" stroke={OUTLINE} strokeWidth="2.5" />
            <rect x="115" y="60" width="12" height="26" rx="6" fill="#2563EB" stroke={OUTLINE} strokeWidth="2.5" />
          </g>
        )}

        {avatar.accessory === 'bowtie' && (
          <g>
            <polygon points="65,112 80,119 65,126" fill="#E11D48" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
            <polygon points="95,112 80,119 95,126" fill="#E11D48" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="80" cy="119" r="3.5" fill="#FB7185" stroke={OUTLINE} strokeWidth="2" />
          </g>
        )}

        {avatar.accessory === 'headband' && (
          <path
            d="M44 52 C62 44, 98 44, 116 52 L116 59 C98 51, 62 51, 44 59 Z"
            fill="#F97316"
            stroke={OUTLINE}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
      </g>

      {/* Outer crisp frame */}
      <rect
        x="4"
        y="4"
        width="152"
        height="152"
        rx="40"
        stroke={OUTLINE}
        strokeOpacity="0.12"
        strokeWidth="2"
      />
    </svg>
  );
};
