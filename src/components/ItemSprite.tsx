import React from 'react';

export type McItemId =
  | 'paper'
  | 'dirt'
  | 'cobblestone'
  | 'stick'
  | 'netherite_sword'
  | 'netherite_chestplate'
  | 'netherite_helmet'
  | 'netherite_leggings'
  | 'netherite_boots'
  | 'totem'
  | 'elytra'
  | 'golden_apple'
  | 'enchanted_book'
  | 'beacon'
  | 'ender_pearl'
  | 'diamond';

interface ItemSpriteProps {
  id: McItemId;
  size?: number;
}

export const ITEM_LABELS_AR: Record<McItemId, string> = {
  paper: 'ورقة',
  dirt: 'تراب',
  cobblestone: 'حصى',
  stick: 'عصا',
  netherite_sword: 'سيف نذرايت',
  netherite_chestplate: 'درع صدر نذرايت',
  netherite_helmet: 'خوذة نذرايت',
  netherite_leggings: 'بنطال نذرايت',
  netherite_boots: 'حذاء نذرايت',
  totem: 'توتم الخلود',
  elytra: 'إيليترا',
  golden_apple: 'تفاحة ذهبية',
  enchanted_book: 'كتاب مطوّر',
  beacon: 'بيكون',
  ender_pearl: 'لؤلؤة إندر',
  diamond: 'دايموند',
};

export const ShulkerIcon: React.FC<{ color: string; size?: number }> = ({ color, size = 34 }) => {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className="pixelated drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]" style={{ shapeRendering: 'crispEdges' }}>
      <rect x="2" y="2" width="12" height="12" fill={color} />
      <rect x="2" y="2" width="12" height="3" fill="#FFFFFF" fillOpacity="0.22" />
      <rect x="2" y="12" width="12" height="2" fill="#000000" fillOpacity="0.28" />
      <rect x="2" y="8" width="12" height="1" fill="#000000" fillOpacity="0.38" />
      <rect x="2" y="9" width="12" height="1" fill="#FFFFFF" fillOpacity="0.14" />
      <rect x="6" y="6" width="4" height="4" fill="#FDE68A" fillOpacity="0.18" />
      <rect x="1" y="2" width="1" height="12" fill="#000000" fillOpacity="0.45" />
      <rect x="14" y="2" width="1" height="12" fill="#000000" fillOpacity="0.45" />
      <rect x="2" y="1" width="12" height="1" fill="#000000" fillOpacity="0.45" />
      <rect x="2" y="14" width="12" height="1" fill="#000000" fillOpacity="0.55" />
    </svg>
  );
};

export const ItemSprite: React.FC<ItemSpriteProps> = ({ id, size = 24 }) => {
  const s = { shapeRendering: 'crispEdges' as const };
  switch (id) {
    case 'paper':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="3" y="2" width="10" height="12" fill="#E5E7EB" />
          <rect x="3" y="2" width="10" height="2" fill="#F9FAFB" />
          <rect x="3" y="12" width="10" height="2" fill="#9CA3AF" />
          <rect x="5" y="6" width="6" height="1" fill="#9CA3AF" />
          <rect x="5" y="8" width="5" height="1" fill="#9CA3AF" />
          <rect x="5" y="10" width="4" height="1" fill="#CBD5E1" />
        </svg>
      );
    case 'dirt':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="2" y="2" width="12" height="12" fill="#7C5133" />
          <rect x="4" y="4" width="2" height="2" fill="#5D3A22" />
          <rect x="9" y="3" width="2" height="2" fill="#9A6844" />
          <rect x="7" y="8" width="3" height="2" fill="#5D3A22" />
          <rect x="3" y="10" width="2" height="2" fill="#9A6844" />
          <rect x="11" y="11" width="2" height="2" fill="#4A2E1A" />
        </svg>
      );
    case 'cobblestone':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="2" y="2" width="12" height="12" fill="#6B7280" />
          <rect x="3" y="3" width="4" height="4" fill="#9CA3AF" />
          <rect x="8" y="3" width="5" height="3" fill="#4B5563" />
          <rect x="3" y="8" width="5" height="5" fill="#4B5563" />
          <rect x="9" y="7" width="4" height="6" fill="#9CA3AF" />
        </svg>
      );
    case 'stick':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="11" y="2" width="2" height="2" fill="#8B5A2B" />
          <rect x="9" y="4" width="2" height="2" fill="#A06B38" />
          <rect x="7" y="6" width="2" height="2" fill="#8B5A2B" />
          <rect x="5" y="8" width="2" height="2" fill="#A06B38" />
          <rect x="3" y="10" width="2" height="2" fill="#6B4423" />
        </svg>
      );
    case 'netherite_sword':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="11" y="2" width="3" height="3" fill="#7C6D78" />
          <rect x="9" y="4" width="3" height="3" fill="#5D515A" />
          <rect x="7" y="6" width="3" height="3" fill="#7C6D78" />
          <rect x="5" y="8" width="3" height="3" fill="#433840" />
          <rect x="3" y="7" width="2" height="2" fill="#2A2429" />
          <rect x="7" y="11" width="2" height="2" fill="#2A2429" />
          <rect x="4" y="10" width="2" height="2" fill="#6B4423" />
          <rect x="2" y="12" width="2" height="2" fill="#433840" />
        </svg>
      );
    case 'netherite_chestplate':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="2" y="3" width="4" height="4" fill="#5D515A" />
          <rect x="10" y="3" width="4" height="4" fill="#5D515A" />
          <rect x="4" y="5" width="8" height="9" fill="#433840" />
          <rect x="5" y="6" width="6" height="4" fill="#6F626B" />
          <rect x="6" y="3" width="4" height="3" fill="#0D0E14" />
        </svg>
      );
    case 'netherite_helmet':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="3" y="4" width="10" height="8" fill="#433840" />
          <rect x="4" y="4" width="8" height="3" fill="#6F626B" />
          <rect x="4" y="8" width="8" height="4" fill="#1E1A1E" />
          <rect x="7" y="7" width="2" height="3" fill="#5D515A" />
        </svg>
      );
    case 'netherite_leggings':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="4" y="3" width="8" height="4" fill="#5D515A" />
          <rect x="4" y="7" width="3" height="6" fill="#433840" />
          <rect x="9" y="7" width="3" height="6" fill="#433840" />
        </svg>
      );
    case 'netherite_boots':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="3" y="7" width="4" height="5" fill="#5D515A" />
          <rect x="2" y="10" width="5" height="3" fill="#433840" />
          <rect x="9" y="7" width="4" height="5" fill="#5D515A" />
          <rect x="9" y="10" width="5" height="3" fill="#433840" />
        </svg>
      );
    case 'totem':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="5" y="2" width="6" height="5" fill="#FBBF24" />
          <rect x="6" y="4" width="1" height="1" fill="#10B981" />
          <rect x="9" y="4" width="1" height="1" fill="#10B981" />
          <rect x="3" y="7" width="10" height="3" fill="#F59E0B" />
          <rect x="5" y="7" width="6" height="7" fill="#FDE047" />
          <rect x="6" y="12" width="4" height="2" fill="#B45309" />
        </svg>
      );
    case 'elytra':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="3" y="3" width="4" height="9" fill="#94A3B8" />
          <rect x="9" y="3" width="4" height="9" fill="#94A3B8" />
          <rect x="2" y="6" width="3" height="7" fill="#64748B" />
          <rect x="11" y="6" width="3" height="7" fill="#64748B" />
          <rect x="7" y="4" width="2" height="3" fill="#CBD5E1" />
        </svg>
      );
    case 'golden_apple':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="7" y="2" width="2" height="2" fill="#78350F" />
          <rect x="4" y="4" width="8" height="9" fill="#FACC15" />
          <rect x="3" y="6" width="10" height="5" fill="#EAB308" />
          <rect x="5" y="5" width="3" height="3" fill="#FEF08A" />
        </svg>
      );
    case 'enchanted_book':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="3" y="2" width="10" height="12" fill="#92400E" />
          <rect x="4" y="3" width="8" height="10" fill="#B45309" />
          <rect x="5" y="10" width="7" height="2" fill="#FEF3C7" />
          <rect x="6" y="5" width="4" height="2" fill="#C084FC" />
          <rect x="7" y="7" width="2" height="3" fill="#EF4444" />
        </svg>
      );
    case 'beacon':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="2" y="2" width="12" height="12" fill="#67E8F9" fillOpacity="0.65" />
          <rect x="4" y="11" width="8" height="2" fill="#1E1B4B" />
          <rect x="5" y="5" width="6" height="5" fill="#FFFFFF" />
          <rect x="6" y="6" width="4" height="3" fill="#A5F3FC" />
        </svg>
      );
    case 'ender_pearl':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="4" y="3" width="8" height="10" fill="#0F766E" />
          <rect x="3" y="4" width="10" height="8" fill="#14B8A6" />
          <rect x="5" y="5" width="3" height="3" fill="#5EEAD4" />
          <rect x="7" y="8" width="4" height="3" fill="#115E59" />
        </svg>
      );
    case 'diamond':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" style={s}>
          <rect x="5" y="3" width="6" height="10" fill="#06B6D4" />
          <rect x="3" y="5" width="10" height="6" fill="#22D3EE" />
          <rect x="5" y="5" width="3" height="3" fill="#CFFAFE" />
        </svg>
      );
  }
};
