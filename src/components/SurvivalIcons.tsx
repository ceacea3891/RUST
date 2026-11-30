import React from 'react';
import type { BuildPieceType, ItemId, ResourceType } from '../shared/gameData.ts';

export function ResourceIcon({ kind, className = 'w-4 h-4' }: { kind: ResourceType; className?: string }) {
  switch (kind) {
    case 'wood':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <rect x="3" y="8" width="18" height="8" rx="3" fill="#92400E" stroke="#FDE68A" strokeWidth="1.4" />
          <circle cx="7" cy="12" r="2.2" fill="#D97706" />
          <path d="M11 10.5H18M11 13.5H16" stroke="#FDE68A" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'stone':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 16L8 7L15 5L20 11L18 18L7 19L5 16Z" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 10L14 9L16 14" stroke="#CBD5E1" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'metal':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M4 15L8 7H17L20 15L15 19H8L4 15Z" fill="#3B82F6" fillOpacity="0.35" stroke="#93C5FD" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M9 11H15M10 15H14" stroke="#DBEAFE" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'sulfur':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M6 17L9 6L15 5L19 13L15 19L6 17Z" fill="#CA8A04" stroke="#FEF08A" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2" fill="#FEF08A" />
        </svg>
      );
    case 'scrap':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="12" cy="12" r="6.5" fill="#9A3412" stroke="#FDBA74" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="2.3" fill="#0D1117" stroke="#FDBA74" strokeWidth="1.2" />
          <path d="M12 3V6M12 18V21M3 12H6M18 12H21" stroke="#FDBA74" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'cloth':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M5 7C9 5 15 9 19 7V17C15 19 9 15 5 17V7Z" fill="#4D7C0F" stroke="#BEF264" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'meat':
    case 'cookedMeat':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <ellipse cx="11" cy="13" rx="6.5" ry="5" fill={kind === 'cookedMeat' ? '#C2410C' : '#DC2626'} stroke="#FECACA" strokeWidth="1.5" />
          <path d="M16 9L20 5" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'berries':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <circle cx="9" cy="14" r="4" fill="#DB2777" stroke="#FBCFE8" strokeWidth="1.3" />
          <circle cx="15" cy="14" r="4" fill="#BE185D" stroke="#FBCFE8" strokeWidth="1.3" />
          <path d="M12 10L12 5L16 7" stroke="#84CC16" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'ammo':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none">
          <path d="M7 19V9L9.5 4L12 9V19H7Z" fill="#D97706" stroke="#FDE68A" strokeWidth="1.3" />
          <path d="M13 19V9L15.5 4L18 9V19H13Z" fill="#D97706" stroke="#FDE68A" strokeWidth="1.3" />
        </svg>
      );
  }
}

export function ItemSvg({ id, className = 'w-8 h-8' }: { id: ItemId; className?: string }) {
  switch (id) {
    case 'rock':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M7 22L10 9L19 6L26 14L23 25L9 26L7 22Z" fill="#64748B" stroke="#E2E8F0" strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 14L17 11L21 17" stroke="#CBD5E1" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M10 27L18 14" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          <path d="M19 14C15 10 18 4 21 3C22 7 26 8 24 14C23 16 20 16 19 14Z" fill="#F97316" stroke="#FEF08A" strokeWidth="1.6" />
        </svg>
      );
    case 'hatchet':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M8 26L21 10" stroke="#92400E" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M16 7L26 8L24 16L17 13L16 7Z" fill="#94A3B8" stroke="#F1F5F9" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'pickaxe':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M8 26L22 11" stroke="#92400E" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M12 7C18 6 24 10 26 17" stroke="#60A5FA" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'spear':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M6 26L21 11" stroke="#A16207" strokeWidth="3" strokeLinecap="round" />
          <path d="M19 9L27 5L23 13L19 9Z" fill="#CBD5E1" stroke="#F8FAFC" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M11 5C21 9 21 23 11 27" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
          <path d="M11 6V26" stroke="#CBD5E1" strokeWidth="1.2" />
          <path d="M7 16H25M22 13L25 16L22 19" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'smg':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="6" y="12" width="17" height="6" rx="1.5" fill="#475569" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M23 14H28M12 18L10 25M17 18V24" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'ak':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M4 17L9 14H22V18H11L6 22L4 17Z" fill="#92400E" stroke="#FDBA74" strokeWidth="1.4" />
          <path d="M13 13H28M16 18L18 25" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'c4':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="7" y="9" width="18" height="15" rx="3" fill="#B91C1C" stroke="#FCA5A5" strokeWidth="1.8" />
          <rect x="11" y="12" width="10" height="6" rx="1" fill="#0F172A" />
          <circle cx="16" cy="15" r="1.5" fill="#EF4444" />
          <path d="M14 9V6H18V9" stroke="#FACC15" strokeWidth="1.6" />
        </svg>
      );
    case 'bandage':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="7" y="10" width="18" height="12" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
          <path d="M16 13V19M13 16H19" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'medkit':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="9" width="22" height="16" rx="3" fill="#DC2626" stroke="#FECACA" strokeWidth="1.8" />
          <path d="M16 13V21M12 17H20" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'antirad':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M9 9L16 5L23 9L25 18L20 26H12L7 18L9 9Z" fill="#CA8A04" stroke="#FEF08A" strokeWidth="1.8" />
          <circle cx="16" cy="15" r="3" fill="#0F172A" stroke="#FEF08A" strokeWidth="1.3" />
        </svg>
      );
  }
}

export function BuildSvg({ type, className = 'w-7 h-7' }: { type: BuildPieceType; className?: string }) {
  switch (type) {
    case 'wood_wall':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="7" width="22" height="18" rx="2" fill="#92400E" stroke="#FDE68A" strokeWidth="1.8" />
          <path d="M5 13H27M5 19H27" stroke="#78350F" strokeWidth="2" />
        </svg>
      );
    case 'stone_wall':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="7" width="22" height="18" rx="2" fill="#64748B" stroke="#E2E8F0" strokeWidth="1.8" />
          <path d="M5 13H27M16 7V13M11 13V19M21 19V25" stroke="#334155" strokeWidth="1.8" />
        </svg>
      );
    case 'metal_wall':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="5" y="7" width="22" height="18" rx="2" fill="#334155" stroke="#93C5FD" strokeWidth="1.8" />
          <path d="M9 11L23 21M23 11L9 21" stroke="#60A5FA" strokeWidth="1.5" />
        </svg>
      );
    case 'door':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="8" y="5" width="16" height="22" rx="2" fill="#78350F" stroke="#FDBA74" strokeWidth="1.8" />
          <circle cx="20" cy="16" r="1.8" fill="#FACC15" />
        </svg>
      );
    case 'campfire':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <path d="M16 6C12 12 10 17 16 22C22 17 20 12 16 6Z" fill="#F97316" stroke="#FEF08A" strokeWidth="1.6" />
          <path d="M8 24L24 21M8 21L24 24" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'crate':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="6" y="8" width="20" height="16" rx="2" fill="#854D0E" stroke="#FDE68A" strokeWidth="1.8" />
          <path d="M6 14H26M14 14V18H18V14" stroke="#FDE68A" strokeWidth="1.5" />
        </svg>
      );
    case 'workbench':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none">
          <rect x="4" y="11" width="24" height="5" rx="1" fill="#B45309" stroke="#FDE68A" strokeWidth="1.5" />
          <path d="M7 16V25M25 16V25M7 21H25" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}
