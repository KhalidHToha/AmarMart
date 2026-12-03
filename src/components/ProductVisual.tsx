import React from 'react';
import { VisualType } from '../types/store';

export const IMAGE_PLACEHOLDER_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" fill="none">
    <rect width="300" height="300" rx="16" fill="#FAF8F9"/>
    <rect x="86" y="82" width="128" height="112" rx="12" fill="#FFFFFF" stroke="#E4E4E7" stroke-width="4"/>
    <circle cx="122" cy="118" r="12" fill="#F9A8D4"/>
    <path d="M98 176L134 140L160 164L178 148L202 176H98Z" fill="#BE185D" fill-opacity="0.88"/>
    <text x="150" y="228" text-anchor="middle" fill="#52525B" font-family="sans-serif" font-size="14" font-weight="700">AmarMart Studio</text>
  </svg>`
)}`;

export const handleImageFallbackError = (
  e: React.SyntheticEvent<HTMLImageElement, Event>
): void => {
  const img = e.currentTarget;
  if (img.dataset.fallbackApplied === 'true') return;
  img.dataset.fallbackApplied = 'true';
  img.src = IMAGE_PLACEHOLDER_DATA_URI;
};

interface ProductVisualProps {
  type: VisualType;
  accentColor: string;
  secondaryColor: string;
  brand?: string;
  imageUrl?: string;
  name?: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  type,
  accentColor,
  secondaryColor,
  brand,
  imageUrl,
  name,
  className = 'w-full h-36',
}) => {
  if (imageUrl && imageUrl.trim() !== '') {
    return (
      <div className={`relative flex items-center justify-center select-none overflow-hidden ${className}`}>
        <img
          src={imageUrl}
          alt={name || brand || 'AmarMart Product'}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={handleImageFallbackError}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Soft studio shadow underneath */}
      <div className="absolute bottom-1.5 w-24 h-3 rounded-full bg-black/8 blur-[4px]" />

      {type.startsWith('phone-') && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <rect x="26" y="10" width="54" height="106" rx="9" fill={accentColor} stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="33" y="17" width="22" height="24" rx="5" fill="#0F172A" opacity="0.88" />
          <circle cx="39" cy="24" r="3.5" fill="#334155" stroke="#94A3B8" strokeWidth="1" />
          <circle cx="39" cy="34" r="3.5" fill="#334155" stroke="#94A3B8" strokeWidth="1" />
          <circle cx="49" cy="29" r="2.2" fill="#FDE047" />
          <text x="53" y="96" textAnchor="middle" fill="#FFFFFF" opacity="0.45" fontSize="6" fontWeight="700">
            {brand?.toUpperCase() || '5G'}
          </text>

          <rect x="60" y="14" width="56" height="108" rx="9" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
          <defs>
            <linearGradient id={`scr-${type}-${accentColor.replace('#', '')}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={secondaryColor} />
              <stop offset="60%" stopColor={accentColor} />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <rect
            x="64"
            y="18"
            width="48"
            height="100"
            rx="6.5"
            fill={`url(#scr-${type}-${accentColor.replace('#', '')})`}
          />
          <circle cx="88" cy="23" r="1.8" fill="#0F172A" />
          <path d="M68 48 C82 36, 98 70, 110 54 L110 112 L68 112 Z" fill="#FFFFFF" opacity="0.16" />
          <rect x="78" y="112" width="20" height="2" rx="1" fill="#FFFFFF" opacity="0.7" />
        </svg>
      )}

      {type === 'panjabi' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Sleeves & Body */}
          <path
            d="M44 22 L20 44 L31 58 L44 46 L44 114 L96 114 L96 46 L109 58 L120 44 L96 22 L82 18 H58 Z"
            fill={accentColor}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          {/* Mandarin Collar */}
          <path d="M58 18 L70 28 L82 18 Z" fill="#0F172A" opacity="0.2" />
          <rect x="57" y="15" width="26" height="7" rx="3" fill={secondaryColor} />
          {/* Embroidered Placket */}
          <rect x="66" y="22" width="8" height="36" rx="2" fill={secondaryColor} opacity="0.85" />
          <circle cx="70" cy="30" r="1.5" fill="#FFFFFF" />
          <circle cx="70" cy="38" r="1.5" fill="#FFFFFF" />
          <circle cx="70" cy="46" r="1.5" fill="#FFFFFF" />
          {/* Hem slit & pocket */}
          <rect x="76" y="42" width="12" height="14" rx="2" stroke={secondaryColor} strokeWidth="1.2" opacity="0.7" />
        </svg>
      )}

      {type === 'saree' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Folded Jamdani / Silk Saree */}
          <rect x="34" y="20" width="72" height="90" rx="10" fill={accentColor} />
          {/* Golden Zari Border */}
          <rect x="34" y="26" width="72" height="10" fill={secondaryColor} opacity="0.9" />
          <rect x="34" y="92" width="72" height="12" fill={secondaryColor} opacity="0.9" />
          {/* Pleats / Drape Diagonal */}
          <path d="M34 36 L106 82 V92 L34 46 Z" fill="#FFFFFF" opacity="0.16" />
          <path d="M34 52 L106 96" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.25" />
          {/* Jamdani diamond motifs */}
          <polygon points="56,56 60,60 56,64 52,60" fill={secondaryColor} opacity="0.85" />
          <polygon points="74,48 78,52 74,56 70,52" fill={secondaryColor} opacity="0.85" />
          <polygon points="84,66 88,70 84,74 80,70" fill={secondaryColor} opacity="0.85" />
        </svg>
      )}

      {type === 'polo-tee' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <path
            d="M46 22 L20 42 L32 58 L45 48 L45 108 H95 L95 48 L108 58 L120 42 L94 22 L80 18 H60 Z"
            fill={accentColor}
          />
          <path d="M58 18 L70 30 L82 18" stroke={secondaryColor} strokeWidth="4" strokeLinejoin="round" />
          <rect x="68" y="29" width="4" height="18" rx="1.5" fill={secondaryColor} />
          <circle cx="82" cy="48" r="3" fill="#FFFFFF" opacity="0.85" />
        </svg>
      )}

      {type === 'handbag' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <path d="M50 42 C50 20, 90 20, 90 42" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
          <rect x="28" y="42" width="84" height="68" rx="12" fill={accentColor} />
          <path d="M28 54 C52 68, 88 68, 112 54" stroke={secondaryColor} strokeWidth="2.5" />
          <rect x="64" y="59" width="12" height="10" rx="2" fill={secondaryColor} />
          <rect x="44" y="42" width="52" height="4" rx="2" fill="#0F172A" opacity="0.2" />
        </svg>
      )}

      {type === 'laptop-gear' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Mechanical Keyboard */}
          <rect x="18" y="34" width="104" height="50" rx="8" fill={accentColor} stroke="#475569" strokeWidth="1.5" />
          <rect x="24" y="40" width="92" height="38" rx="4" fill="#1E293B" />
          {/* Keycaps */}
          <g fill="#E2E8F0" opacity="0.85">
            <rect x="28" y="44" width="10" height="7" rx="1.5" />
            <rect x="40" y="44" width="10" height="7" rx="1.5" />
            <rect x="52" y="44" width="10" height="7" rx="1.5" />
            <rect x="64" y="44" width="10" height="7" rx="1.5" />
            <rect x="76" y="44" width="10" height="7" rx="1.5" />
            <rect x="88" y="44" width="10" height="7" rx="1.5" />
            <rect x="100" y="44" width="12" height="7" rx="1.5" fill={secondaryColor} />
            <rect x="28" y="54" width="14" height="7" rx="1.5" />
            <rect x="44" y="54" width="10" height="7" rx="1.5" />
            <rect x="56" y="54" width="10" height="7" rx="1.5" />
            <rect x="68" y="54" width="10" height="7" rx="1.5" />
            <rect x="80" y="54" width="10" height="7" rx="1.5" />
            <rect x="92" y="54" width="20" height="7" rx="1.5" />
            <rect x="28" y="64" width="14" height="7" rx="1.5" fill={secondaryColor} />
            <rect x="44" y="64" width="46" height="7" rx="1.5" />
            <rect x="92" y="64" width="20" height="7" rx="1.5" />
          </g>
          {/* Mouse */}
          <rect x="58" y="92" width="24" height="20" rx="10" fill={accentColor} stroke={secondaryColor} strokeWidth="1.5" />
          <rect x="68" y="96" width="4" height="6" rx="2" fill={secondaryColor} />
        </svg>
      )}

      {type === 'study-table' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Desktop Top */}
          <rect x="16" y="44" width="108" height="10" rx="3" fill={accentColor} />
          {/* Steel Legs */}
          <rect x="22" y="54" width="6" height="54" rx="2" fill={secondaryColor} />
          <rect x="112" y="54" width="6" height="54" rx="2" fill={secondaryColor} />
          {/* Side Drawer Shelf */}
          <rect x="80" y="54" width="32" height="30" rx="2" fill={accentColor} opacity="0.85" />
          <rect x="88" y="65" width="16" height="3" rx="1.5" fill="#FDE68A" />
          {/* Monitor on desk */}
          <rect x="42" y="20" width="42" height="20" rx="3" fill="#0F172A" />
          <rect x="60" y="40" width="6" height="4" fill="#64748B" />
        </svg>
      )}

      {type === 'table-lamp' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <path d="M48 26 H92 L104 64 H36 Z" fill={secondaryColor} stroke={accentColor} strokeWidth="2" />
          <rect x="66" y="64" width="8" height="34" fill={accentColor} />
          <ellipse cx="70" cy="102" rx="24" ry="7" fill={accentColor} />
          <circle cx="70" cy="48" r="10" fill="#F59E0B" opacity="0.35" />
        </svg>
      )}

      {type === 'kids-toy' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Handlebar */}
          <path d="M84 22 H102 M93 22 L84 86" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
          {/* Deck */}
          <rect x="34" y="84" width="62" height="10" rx="5" fill={accentColor} />
          {/* Glowing Wheels */}
          <circle cx="38" cy="96" r="12" fill="#0F172A" stroke={secondaryColor} strokeWidth="4" />
          <circle cx="90" cy="96" r="12" fill="#0F172A" stroke={secondaryColor} strokeWidth="4" />
          <circle cx="38" cy="96" r="3.5" fill="#FDE047" />
          <circle cx="90" cy="96" r="3.5" fill="#FDE047" />
        </svg>
      )}

      {type === 'skincare' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Serum Dropper Bottle */}
          <rect x="34" y="42" width="38" height="66" rx="10" fill={accentColor} />
          <rect x="44" y="24" width="18" height="18" rx="4" fill="#1E293B" />
          <rect x="48" y="14" width="10" height="12" rx="5" fill={secondaryColor} />
          <rect x="40" y="60" width="26" height="30" rx="4" fill="#FFFFFF" opacity="0.9" />
          <text x="53" y="77" textAnchor="middle" fill={accentColor} fontSize="8" fontWeight="800">
            VIT-C
          </text>
          {/* Cream Jar */}
          <rect x="76" y="72" width="38" height="36" rx="8" fill="#FFFFFF" stroke={accentColor} strokeWidth="2" />
          <rect x="74" y="64" width="42" height="10" rx="4" fill={secondaryColor} />
        </svg>
      )}

      {type === 'honey-jar' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          {/* Jar */}
          <rect x="40" y="34" width="60" height="76" rx="16" fill={accentColor} stroke="#78350F" strokeWidth="1.5" />
          {/* Lid */}
          <rect x="44" y="20" width="52" height="14" rx="5" fill="#18181B" />
          {/* Golden Highlight */}
          <rect x="48" y="46" width="8" height="46" rx="4" fill={secondaryColor} opacity="0.45" />
          {/* Label */}
          <rect x="48" y="54" width="44" height="34" rx="6" fill="#FFFBEB" />
          <text x="70" y="70" textAnchor="middle" fill="#92400E" fontSize="8" fontWeight="900">
            PURE
          </text>
          <text x="70" y="81" textAnchor="middle" fill="#D97706" fontSize="7" fontWeight="800">
            ORGANIC
          </text>
        </svg>
      )}

      {type === 'grocery-bottle' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <path d="M56 18 H84 L88 38 L96 48 V108 H44 V48 L52 38 Z" fill={accentColor} rx="8" />
          <rect x="54" y="12" width="32" height="8" rx="3" fill={secondaryColor} />
          <rect x="50" y="58" width="40" height="34" rx="5" fill="#FFFFFF" opacity="0.95" />
          <circle cx="70" cy="75" r="8" fill={secondaryColor} opacity="0.85" />
        </svg>
      )}

      {type === 'charger-gan' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <rect x="40" y="34" width="58" height="64" rx="10" fill={accentColor} />
          <rect x="44" y="38" width="50" height="56" rx="8" fill="#27272A" opacity="0.5" />
          <rect x="65" y="14" width="8" height="20" rx="2" fill="#CBD5E1" />
          <rect x="48" y="20" width="7" height="14" rx="1.5" fill="#94A3B8" />
          <rect x="83" y="20" width="7" height="14" rx="1.5" fill="#94A3B8" />
          <rect x="57" y="76" width="24" height="6" rx="3" fill="#09090B" stroke={secondaryColor} strokeWidth="1.2" />
          <text x="69" y="58" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
            GaN
          </text>
          <text x="69" y="68" textAnchor="middle" fill={secondaryColor} fontSize="7" fontWeight="700">
            FAST PD
          </text>
        </svg>
      )}

      {type === 'charger-adapter' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <rect x="44" y="26" width="52" height="72" rx="12" fill={accentColor} />
          <rect x="50" y="32" width="40" height="60" rx="8" fill="#1E293B" />
          <rect x="56" y="98" width="7" height="16" rx="2" fill="#CBD5E1" />
          <rect x="77" y="98" width="7" height="16" rx="2" fill="#CBD5E1" />
          <rect x="59" y="42" width="22" height="5" rx="2.5" fill={secondaryColor} />
          <text x="70" y="68" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">
            45W
          </text>
          <text x="70" y="80" textAnchor="middle" fill="#94A3B8" fontSize="7" fontWeight="600">
            PPS SUPER
          </text>
        </svg>
      )}

      {type === 'cable-usb' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <ellipse cx="70" cy="68" rx="34" ry="30" stroke={accentColor} strokeWidth="7" />
          <ellipse cx="70" cy="68" rx="26" ry="22" stroke="#18181B" strokeWidth="5" />
          <rect x="34" y="22" width="16" height="24" rx="4" fill="#18181B" />
          <rect x="38" y="12" width="8" height="10" rx="1.5" fill="#CBD5E1" />
          <rect x="90" y="22" width="16" height="24" rx="4" fill={accentColor} />
          <rect x="94" y="12" width="8" height="10" rx="1.5" fill="#CBD5E1" />
          <rect x="52" y="90" width="36" height="12" rx="4" fill="#111827" />
          <text x="70" y="99" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="700">
            60W PD
          </text>
        </svg>
      )}

      {type === 'powerbank' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <rect x="42" y="16" width="56" height="98" rx="10" fill={accentColor} />
          <rect x="48" y="22" width="44" height="32" rx="6" fill="#09090B" />
          <text x="70" y="42" textAnchor="middle" fill={secondaryColor} fontSize="14" fontWeight="800" fontFamily="monospace">
            100%
          </text>
          <text x="70" y="74" textAnchor="middle" fill="#FFFFFF" opacity="0.8" fontSize="9" fontWeight="700">
            10000mAh
          </text>
          <text x="70" y="88" textAnchor="middle" fill="#94A3B8" fontSize="7" fontWeight="600">
            22.5W FAST
          </text>
          <rect x="56" y="102" width="28" height="4" rx="2" fill={secondaryColor} opacity="0.8" />
        </svg>
      )}

      {type === 'wireless-pad' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <ellipse cx="70" cy="74" rx="48" ry="26" fill={accentColor} />
          <ellipse cx="70" cy="68" rx="46" ry="24" fill="#27272A" stroke="#3F3F46" strokeWidth="1.5" />
          <ellipse cx="70" cy="68" rx="24" ry="12" stroke={secondaryColor} strokeWidth="2" strokeDasharray="4 3" />
          <path d="M72 58 L64 69 H71 L68 79 L76 68 H69 L72 58 Z" fill={secondaryColor} />
        </svg>
      )}

      {(type === 'sneaker' || type === 'mule-shoe') && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          {type === 'sneaker' ? (
            <>
              <path
                d="M20 82 C20 72, 34 52, 50 48 L66 56 C78 62, 95 66, 118 70 C124 72, 126 84, 120 90 L22 90 C18 90, 18 85, 20 82 Z"
                fill={accentColor}
              />
              <path d="M18 88 L122 88 C124 94, 120 98, 114 98 L24 98 C18 98, 16 93, 18 88 Z" fill={secondaryColor} />
              <path d="M56 54 L76 64 M62 51 L82 61 M68 48 L86 58" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M44 72 L78 72 L68 82 L38 82 Z" fill="#FFFFFF" opacity="0.25" />
            </>
          ) : (
            <>
              <path
                d="M26 78 C26 60, 48 48, 76 50 C96 52, 116 64, 118 82 L24 84 Z"
                fill={accentColor}
              />
              <path d="M22 82 L120 82 C122 92, 116 96, 108 96 L30 96 C22 96, 20 90, 22 82 Z" fill="#3F3F46" />
              <circle cx="52" cy="64" r="2.5" fill="#71717A" />
              <circle cx="64" cy="62" r="2.5" fill="#71717A" />
              <circle cx="76" cy="63" r="2.5" fill="#71717A" />
            </>
          )}
        </svg>
      )}

      {type === 'smartwatch' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <rect x="54" y="10" width="32" height="26" rx="6" fill="#27272A" />
          <rect x="54" y="94" width="32" height="26" rx="6" fill="#27272A" />
          <circle cx="70" cy="65" r="34" fill={accentColor} stroke="#94A3B8" strokeWidth="2.5" />
          <circle cx="70" cy="65" r="28" fill="#09090B" />
          <rect x="104" y="59" width="6" height="12" rx="2" fill="#64748B" />
          <text x="70" y="63" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="monospace">
            10:48
          </text>
          <text x="70" y="77" textAnchor="middle" fill={secondaryColor} fontSize="7" fontWeight="700">
            98 BPM · 8.4K
          </text>
        </svg>
      )}

      {type === 'backpack' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <path d="M56 22 C56 14, 84 14, 84 22" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
          <rect x="38" y="24" width="64" height="88" rx="18" fill={accentColor} />
          <rect x="44" y="64" width="52" height="40" rx="10" fill={secondaryColor} opacity="0.35" />
          <line x1="46" y1="62" x2="94" y2="62" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="62" y="40" width="16" height="5" rx="2" fill="#E11D48" />
        </svg>
      )}

      {type === 'trimmer' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <rect x="52" y="24" width="36" height="14" rx="2" fill="#CBD5E1" />
          <path d="M54 24 V18 M60 24 V18 M66 24 V18 M72 24 V18 M78 24 V18 M84 24 V18" stroke="#94A3B8" strokeWidth="2" />
          <path d="M54 38 H86 L82 110 C82 114, 58 114, 58 110 Z" fill={accentColor} />
          <circle cx="70" cy="62" r="6" fill="#27272A" stroke={secondaryColor} strokeWidth="2" />
          <rect x="66" y="84" width="8" height="14" rx="4" fill={secondaryColor} opacity="0.8" />
        </svg>
      )}

      {type === 'air-fryer' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <rect x="38" y="20" width="64" height="92" rx="18" fill={accentColor} />
          <rect x="46" y="28" width="48" height="20" rx="6" fill="#09090B" />
          <text x="70" y="42" textAnchor="middle" fill={secondaryColor} fontSize="11" fontWeight="800" fontFamily="monospace">
            180°C
          </text>
          <rect x="44" y="58" width="52" height="46" rx="10" fill="#27272A" stroke="#3F3F46" strokeWidth="1.5" />
          <rect x="64" y="66" width="12" height="28" rx="4" fill="#CBD5E1" />
        </svg>
      )}

      {type === 'steam-iron' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <path d="M24 88 L112 88 C118 88, 120 82, 114 76 L72 44 C56 32, 32 42, 26 68 Z" fill={accentColor} />
          <path d="M44 46 C58 32, 86 36, 94 52" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
          <path d="M22 88 H116 L112 96 H24 Z" fill="#CBD5E1" />
          <circle cx="52" cy="70" r="6" fill={secondaryColor} />
        </svg>
      )}

      {type === 'blender' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <path d="M50 22 H90 L84 74 H56 Z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" opacity="0.85" />
          <rect x="48" y="16" width="44" height="8" rx="3" fill={accentColor} />
          <path d="M90 32 H98 C102 32, 102 60, 96 64 H85" stroke="#475569" strokeWidth="4" fill="none" />
          <path d="M46 74 H94 L98 110 H42 Z" fill={accentColor} />
          <circle cx="70" cy="94" r="8" fill={secondaryColor} />
        </svg>
      )}

      {type === 'vacuum' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <path d="M36 92 L98 34 C104 28, 114 38, 108 44 L46 102 Z" fill={accentColor} />
          <path d="M36 92 L24 104 L36 112 L46 102 Z" fill={secondaryColor} />
          <rect x="76" y="42" width="22" height="14" rx="4" transform="rotate(-45 76 42)" fill="#E11D48" />
        </svg>
      )}

      {type === 'kettle' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain" fill="none">
          <path d="M46 32 H88 L94 102 H40 Z" fill={accentColor} stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M46 32 L34 40 L44 50" fill={accentColor} stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M88 42 H102 C106 42, 106 82, 92 86" stroke={secondaryColor} strokeWidth="6" strokeLinecap="round" fill="none" />
          <rect x="38" y="102" width="58" height="8" rx="3" fill="#1E293B" />
          <rect x="46" y="24" width="42" height="8" rx="3" fill={secondaryColor} />
        </svg>
      )}

      {type === 'feature-phone' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <rect x="44" y="14" width="52" height="102" rx="14" fill={accentColor} stroke="#475569" strokeWidth="1.5" />
          <rect x="52" y="24" width="36" height="32" rx="4" fill="#0F172A" />
          <rect x="55" y="27" width="30" height="26" rx="2" fill={secondaryColor} opacity="0.85" />
          <rect x="61" y="62" width="18" height="10" rx="4" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.2" />
          <g fill="#E2E8F0" opacity="0.85">
            <rect x="52" y="77" width="10" height="6" rx="2" />
            <rect x="65" y="77" width="10" height="6" rx="2" />
            <rect x="78" y="77" width="10" height="6" rx="2" />
            <rect x="52" y="86" width="10" height="6" rx="2" />
            <rect x="65" y="86" width="10" height="6" rx="2" />
            <rect x="78" y="86" width="10" height="6" rx="2" />
            <rect x="52" y="95" width="10" height="6" rx="2" />
            <rect x="65" y="95" width="10" height="6" rx="2" />
            <rect x="78" y="95" width="10" height="6" rx="2" />
          </g>
        </svg>
      )}

      {type === 'earbuds' && (
        <svg viewBox="0 0 140 130" className="w-full h-full max-h-full object-contain drop-shadow-sm" fill="none">
          <rect x="34" y="40" width="72" height="68" rx="22" fill={accentColor} stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M34 64 H106" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="70" cy="76" r="2.5" fill={secondaryColor} />
          <rect x="46" y="22" width="16" height="26" rx="8" fill={accentColor} stroke={secondaryColor} strokeWidth="2" />
          <rect x="51" y="42" width="6" height="16" rx="3" fill="#94A3B8" />
          <rect x="78" y="22" width="16" height="26" rx="8" fill={accentColor} stroke={secondaryColor} strokeWidth="2" />
          <rect x="83" y="42" width="6" height="16" rx="3" fill="#94A3B8" />
        </svg>
      )}
    </div>
  );
};
