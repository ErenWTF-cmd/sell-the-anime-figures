import React, {useEffect, useMemo, useRef, useState} from 'react';
import {THEME} from './constants';
import {RoomSlotAssignments, RoomSlotConfig} from './types';
import {
  AnimeFigure,
  AVATAR_ITEMS,
  BOX_ASSETS_MANIFEST,
  BOX_META,
  BOX_ORDER,
  calcFigureSellPrice,
  calcLikesBonusChancePct,
  calcMaxDeskBoxes,
  calcMaxShelfSlots,
  calcPetAutoOpenInterval,
  calcTruckInterval,
  ChatMessage,
  CloudAccountState,
  DecorItem,
  DESK_STYLE_ITEMS,
  exportSaveBackupCode,
  FIGURE_ASSETS_MANIFEST,
  FIGURE_ERA_OPTIONS,
  FIGURE_SPECIES_OPTIONS,
  FIGURES_BY_ID,
  FIGURES_CATALOG,
  formatCloudSyncTime,
  formatCoins,
  FRAME_ITEMS,
  FriendEntry,
  getBoxCapacityCost,
  getCutterCost,
  getFigureCssFilter,
  getPetAssistantCost,
  getRarityLuckCost,
  getRarityValueCost,
  getStreakCost,
  getTableSizeCost,
  getTruckSpeedCost,
  hasSaveProgress,
  isMaestroOtaku,
  KAWAII_EMOTES,
  LAMP_ITEMS,
  LIGHTING_ITEMS,
  LocalPlayerSave,
  normalizeCloudHandle,
  PC_ITEMS,
  PET_ITEMS,
  PlayerRoomSnapshot,
  PlayerSettings,
  POSTER_ITEMS,
  RARITY_META,
  RARITY_ORDER,
  Rarity,
  RUG_ITEMS,
  TradeOffer,
  WALL_ITEMS,
} from './gameData';

export const PIXEL_BOX_STYLE: React.CSSProperties = {
  boxShadow: THEME.pixelBevelPanel,
  border: `3px solid ${THEME.outlineDark}`,
  fontFamily: THEME.bodyFontFamily,
};

export const PIXEL_BTN_STYLE: React.CSSProperties = {
  boxShadow: THEME.pixelBevelBtn,
  border: `2px solid ${THEME.outlineDark}`,
};

export function PixelAvatar({
  avatarId,
  frameId,
  customUrl,
  size = 44,
}: {
  avatarId: string;
  frameId: string;
  customUrl?: string | null;
  size?: number;
}) {
  const av = AVATAR_ITEMS.find((a) => a.id === avatarId) || AVATAR_ITEMS[0];
  const fr = FRAME_ITEMS.find((f) => f.id === frameId) || FRAME_ITEMS[0];
  return (
    <div
      style={{
        width: size,
        height: size,
        backgroundColor: av.primaryColor,
        border: `3px solid ${fr.primaryColor}`,
        boxShadow: `0 0 0 2px ${THEME.outlineDark}`,
      }}
      className="shrink-0 relative overflow-hidden flex items-center justify-center">
      {customUrl ? (
        <img
          src={customUrl}
          alt="Avatar"
          className="w-full h-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 16 16" className="w-full h-full" style={{imageRendering: 'pixelated'}}>
          <rect x="0" y="0" width="16" height="16" fill={fr.secondaryColor} />
          <rect x="3" y="2" width="10" height="8" fill={av.primaryColor} />
          <rect x="4" y="5" width="8" height="6" fill="#FFE4D6" />
          <rect x="5" y="7" width="2" height="2" fill={av.secondaryColor} />
          <rect x="9" y="7" width="2" height="2" fill={av.secondaryColor} />
          <rect x="4" y="11" width="8" height="5" fill={av.secondaryColor} />
          <rect x="3" y="1" width="3" height="2" fill={av.primaryColor} />
          <rect x="10" y="1" width="3" height="2" fill={av.primaryColor} />
        </svg>
      )}
    </div>
  );
}

// ==========================================
// 1. UNBOX REVEAL LOWER DOCK (Outside & Below Room Area)
// ==========================================

export interface UnboxRevealItem {
  figure: AnimeFigure;
  isNew: boolean;
  sellPrice: number;
  likesBonusApplied: boolean;
}

export function UnboxRevealModal({
  items,
  streakMultiplier,
  onSellOne,
  onSellAll,
  onKeepAll,
  onExhibitFirst,
}: {
  items: UnboxRevealItem[];
  streakMultiplier: number;
  onSellOne: (index: number) => void;
  onSellAll: () => void;
  onKeepAll: () => void;
  onExhibitFirst: () => void;
}) {
  if (items.length === 0) return null;
  const topRarity = items.reduce<Rarity>(
    (best, it) =>
      RARITY_META[it.figure.rarity].order > RARITY_META[best].order
        ? it.figure.rarity
        : best,
    items[0].figure.rarity,
  );
  const meta = RARITY_META[topRarity];
  const totalSell = items.reduce((s, it) => s + it.sellPrice, 0);

  return (
    <section
      aria-label="Figura descubierta"
      data-testid="unbox-reveal-dock"
      style={{
        paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
        paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
        animation: 'unboxSlideUp 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="w-full shrink-0 bg-[#2A1135] border-t-2 border-[#F472B6] py-2 [@media(max-height:450px)]:py-1.5 z-30 touch-auto">
      <div
        style={{
          ...PIXEL_BOX_STYLE,
          backgroundColor: THEME.panelBg,
          borderColor: THEME.outlineDark,
        }}
        className="w-full max-w-4xl mx-auto max-h-[38dvh] [@media(max-height:450px)]:max-h-[44dvh] overflow-y-auto p-2.5 [@media(max-height:450px)]:p-1.5 text-[#2A1135]">
        {/* Compact Header Strip */}
        <div
          style={{
            background: `linear-gradient(90deg, ${meta.bgTint} 0%, #FFF0F6 100%)`,
          }}
          className="pixel-header-stripes flex items-center justify-between gap-2 px-2 py-1 -mx-1 -mt-1 mb-1 border-b-2 border-[#2A1135]/20">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span
              style={{
                backgroundColor: meta.color,
                border: `2px solid ${THEME.outlineDark}`,
              }}
              className="px-2 py-0.5 text-[11px] font-black text-[#2A1135] whitespace-nowrap">
              {meta.symbol}{' '}
              {items.length > 1 ? '¡DOBLE FIGURA!' : meta.label.toUpperCase()}
            </span>
            {streakMultiplier > 1 && (
              <span className="px-1.5 py-0.5 text-[10px] font-black bg-amber-300 border-2 border-[#2A1135] whitespace-nowrap">
                🔥 RACHA x{streakMultiplier.toFixed(2)}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Cerrar revelación y guardar"
            onClick={onKeepAll}
            style={PIXEL_BTN_STYLE}
            className="min-w-[36px] min-h-[36px] bg-white hover:bg-pink-100 font-black text-xs shrink-0 cursor-pointer">
            ✕
          </button>
        </div>

        {/* Lower Dock Body: Tall vertical anime figurine stage + concise spec chips */}
        <div className="mt-2 [@media(max-height:450px)]:mt-1 flex flex-col md:flex-row md:items-center gap-2">
          <div
            className={`flex-1 min-w-0 grid gap-2 ${
              items.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}>
            {items.map((item, idx) => {
              const rm = RARITY_META[item.figure.rarity];
              const isHighRarity = rm.order >= 3;
              const figFilter = getFigureCssFilter(item.figure, true);
              return (
                <div
                  key={`${item.figure.id}-${idx}`}
                  style={{
                    background: `linear-gradient(135deg, ${rm.bgTint} 0%, #FFFFFF 100%)`,
                    border: `2px solid ${THEME.outlineDark}`,
                    boxShadow: isHighRarity
                      ? `inset 0 0 0 2px ${rm.color}88, 2px 2px 0px ${THEME.outlineDark}`
                      : THEME.pixelShadowSm,
                  }}
                  className={`p-2 [@media(max-height:450px)]:p-1.5 flex items-center gap-2.5 min-w-0 ${
                    isHighRarity ? 'pixel-holo-card' : ''
                  }`}>
                  {/* Tall Vertical Showcase Stage (Full head-to-boots silhouette, zero cropping) */}
                  <div
                    data-testid="unbox-figure-stage"
                    style={{
                      border: `2px solid ${rm.color}`,
                      background: `radial-gradient(ellipse at 50% 56%, ${rm.color}38 0%, #FFFFFF 78%)`,
                      boxShadow: `inset 0 -6px 0 ${item.figure.pedestalAccent}66`,
                    }}
                    className="w-20 h-32 sm:w-24 sm:h-36 [@media(max-height:450px)]:w-14 [@media(max-height:450px)]:h-24 shrink-0 flex items-center justify-center p-1 relative">
                    <img
                      src={FIGURE_ASSETS_MANIFEST[item.figure.assetKey]}
                      alt={item.figure.name}
                      style={{
                        imageRendering: 'pixelated',
                        filter: figFilter,
                      }}
                      className="max-w-full max-h-full w-auto h-full object-contain"
                    />
                    {item.isNew && (
                      <span className="absolute -top-2 -left-1.5 bg-pink-500 text-white text-[8px] font-black px-1 py-0.5 border border-[#2A1135] leading-none">
                        ¡NUEVA!
                      </span>
                    )}
                  </div>

                  {/* Concise Collector Spec Chips */}
                  <div className="flex-1 min-w-0 text-left space-y-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span
                        style={{backgroundColor: rm.color}}
                        className="text-[9px] font-black px-1.5 py-0.5 border border-[#2A1135] leading-none">
                        {rm.symbol} {rm.label}
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 bg-pink-100 border border-[#2A1135] leading-none">
                        {item.figure.species}
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 bg-purple-100 border border-[#2A1135] leading-none">
                        ⏳ {item.figure.era}
                      </span>
                      <span className="text-[10px] font-bold text-purple-800 ml-auto">
                        #{String(item.figure.id).padStart(3, '0')}
                      </span>
                    </div>

                    <div className="font-black text-xs sm:text-sm truncate leading-tight">
                      {item.figure.name}
                    </div>

                    <div
                      data-testid="unbox-figure-specs"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] font-bold text-purple-950/85 leading-tight">
                      <div className="truncate">
                        <span className="font-black text-pink-700">Peinado:</span>{' '}
                        {item.figure.hairstyle}
                      </div>
                      <div className="truncate">
                        <span className="font-black text-pink-700">Ojos:</span>{' '}
                        {item.figure.eyeColor}
                      </div>
                      <div className="truncate">
                        <span className="font-black text-pink-700">Vestimenta:</span>{' '}
                        {item.figure.outfit}
                      </div>
                      <div className="truncate [@media(max-height:450px)]:hidden">
                        <span className="font-black text-pink-700">Pose:</span>{' '}
                        {item.figure.pose}
                      </div>
                    </div>

                    <div className="pt-0.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-amber-700 whitespace-nowrap">
                        💰 {formatCoins(item.sellPrice)}
                        {item.likesBonusApplied && (
                          <span className="ml-1 text-[10px] text-pink-600">
                            (+15% ❤️)
                          </span>
                        )}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onSellOne(idx)}
                          style={PIXEL_BTN_STYLE}
                          className="px-2 py-0.5 min-h-[34px] bg-amber-300 hover:bg-amber-200 text-[10px] font-black cursor-pointer shrink-0">
                          Vender
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Crisp Action Buttons Dock */}
          <div className="grid grid-cols-3 md:w-[296px] shrink-0 gap-1.5 sm:gap-2">
            <button
              type="button"
              data-testid="unbox-sell-button"
              onClick={onSellAll}
              style={PIXEL_BTN_STYLE}
              className="min-h-[48px] [@media(max-height:450px)]:min-h-[42px] bg-amber-300 hover:bg-amber-200 text-[#2A1135] font-black text-[11px] sm:text-xs px-2 py-1 cursor-pointer active:translate-y-0.5 flex flex-col items-center justify-center leading-tight">
              <span>💰 Vender</span>
              <span className="text-[10px] text-amber-950">
                +{formatCoins(totalSell)}
              </span>
            </button>
            <button
              type="button"
              data-testid="unbox-keep-button"
              onClick={onKeepAll}
              style={PIXEL_BTN_STYLE}
              className="min-h-[48px] [@media(max-height:450px)]:min-h-[42px] bg-emerald-300 hover:bg-emerald-200 text-[#2A1135] font-black text-[11px] sm:text-xs px-2 py-1 cursor-pointer active:translate-y-0.5 flex items-center justify-center">
              📦 Guardar
            </button>
            <button
              type="button"
              data-testid="unbox-exhibit-button"
              onClick={onExhibitFirst}
              style={PIXEL_BTN_STYLE}
              className="min-h-[48px] [@media(max-height:450px)]:min-h-[42px] bg-pink-300 hover:bg-pink-200 text-[#2A1135] font-black text-[11px] sm:text-xs px-2 py-1 cursor-pointer active:translate-y-0.5 flex items-center justify-center">
              ✨ Exhibir
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// 2. SHOP ROOM PANEL (Mejoras, Habitación, Mascotas, Perfil)
// ==========================================

export function ShopPanel({
  save,
  onClose,
  onUnlockBox,
  onUpgradeLuck,
  onUpgradeCapacity,
  onUpgradeTruckSpeed,
  onUpgradeTableSize,
  onUpgradeRarityValue,
  onUpgradeCutter,
  onUpgradePetAssistant,
  onUpgradeStreak,
  onBuyOrEquipDecor,
}: {
  save: LocalPlayerSave;
  onClose: () => void;
  onUnlockBox: (r: Rarity) => void;
  onUpgradeLuck: () => void;
  onUpgradeCapacity: () => void;
  onUpgradeTruckSpeed: () => void;
  onUpgradeTableSize: () => void;
  onUpgradeRarityValue: (r: Rarity) => void;
  onUpgradeCutter: () => void;
  onUpgradePetAssistant: () => void;
  onUpgradeStreak: () => void;
  onBuyOrEquipDecor: (item: DecorItem) => void;
}) {
  const [subTab, setSubTab] = useState<
    'upgrades' | 'room' | 'pets' | 'profile' | 'odds'
  >('upgrades');

  const u = save.upgrades;
  const maxBoxes = calcMaxDeskBoxes(u.boxCapacityLevel, u.tableSizeLevel);
  const maxShelf = calcMaxShelfSlots(u.tableSizeLevel);

  const renderDecorSection = (title: string, items: DecorItem[], equippedId: string) => (
    <div className="mb-3">
      <div className="text-[11px] font-black uppercase text-pink-700 mb-1.5">
        {title}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {items.map((item) => {
          const owned = save.ownedDecorIds.includes(item.id);
          const equipped = equippedId === item.id;
          const canAfford = save.coins >= item.cost;
          return (
            <button
              key={item.id}
              onClick={() => onBuyOrEquipDecor(item)}
              style={PIXEL_BTN_STYLE}
              className={`min-h-[56px] p-2 text-left flex flex-col justify-between cursor-pointer transition-transform active:scale-95 ${
                equipped
                  ? 'bg-pink-300'
                  : owned
                    ? 'bg-white hover:bg-pink-50'
                    : canAfford
                      ? 'bg-amber-50 hover:bg-amber-100'
                      : 'bg-zinc-100 opacity-75'
              }`}>
              <div className="flex items-center gap-1.5">
                <span
                  style={{
                    backgroundColor: item.primaryColor,
                    border: `2px solid ${THEME.outlineDark}`,
                  }}
                  className="w-4 h-4 shrink-0 inline-block"
                />
                <span className="text-[11px] font-black truncate">{item.name}</span>
              </div>
              <div className="flex items-center justify-between mt-1">
                {item.badge && (
                  <span
                    className={`text-[9px] font-black px-1 border border-[#2A1135] ${
                      item.isMythical ? 'bg-fuchsia-200' : 'bg-sky-100'
                    }`}>
                    {item.badge}
                  </span>
                )}
                <span className="text-[10px] font-black ml-auto">
                  {equipped
                    ? '✓ En uso'
                    : owned
                      ? 'Equipar'
                      : `💰 ${formatCoins(item.cost)}`}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      style={{
        ...PIXEL_BOX_STYLE,
        backgroundColor: 'rgba(255, 240, 246, 0.96)',
      }}
      className="w-full max-w-3xl mx-auto h-[54vh] min-h-[220px] max-h-[420px] flex flex-col text-[#2A1135] overflow-hidden touch-auto">
      {/* Header & Subtabs */}
      <div
        style={{
          background: 'linear-gradient(180deg, #FBCFE8 0%, #F9A8D4 100%)',
        }}
        className="pixel-header-stripes flex items-center justify-between gap-2 px-2.5 py-1.5 border-b-2 border-[#2A1135] shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              ['upgrades', '⚡ Mejoras'],
              ['room', '🏠 Habitación'],
              ['pets', '🐱 Mascotas'],
              ['profile', '🎀 Perfil'],
              ['odds', '📊 % Cajas'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setSubTab(id)}
              style={PIXEL_BTN_STYLE}
              className={`min-h-[38px] px-2.5 py-1 text-[11px] font-black whitespace-nowrap cursor-pointer ${
                subTab === id ? 'bg-pink-500 text-white' : 'bg-white text-[#2A1135]'
              }`}>
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={onClose}
          style={PIXEL_BTN_STYLE}
          className="min-w-[40px] min-h-[38px] bg-white hover:bg-pink-100 font-black text-xs shrink-0 cursor-pointer">
          ✕
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
        {subTab === 'upgrades' && (
          <>
            {/* 1. Unlock Box Rarities */}
            <div>
              <div className="text-[11px] font-black uppercase text-pink-700 mb-1.5">
                1. Desbloquear Rarezas de Caja
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {RARITY_ORDER.map((r, idx) => {
                  const box = BOX_META[r];
                  const unlocked = u.unlockedBoxes.includes(r);
                  const prevUnlocked =
                    idx === 0 || u.unlockedBoxes.includes(RARITY_ORDER[idx - 1]);
                  const canAfford = save.coins >= box.unlockCost && prevUnlocked;
                  return (
                    <button
                      key={r}
                      disabled={unlocked || !prevUnlocked}
                      onClick={() => onUnlockBox(r)}
                      style={PIXEL_BTN_STYLE}
                      className={`min-h-[54px] p-2 text-left flex flex-col justify-between cursor-pointer ${
                        unlocked
                          ? 'bg-emerald-100'
                          : canAfford
                            ? 'bg-white hover:bg-pink-50'
                            : 'bg-zinc-100 opacity-70 cursor-not-allowed'
                      }`}>
                      <div className="flex items-center gap-2">
                        <div
                          style={{
                            border: `1.5px solid ${THEME.outlineDark}`,
                            backgroundColor: `${box.color}28`,
                          }}
                          className="w-9 h-8 shrink-0 flex items-center justify-center p-0.5 bg-white">
                          <img
                            src={BOX_ASSETS_MANIFEST[r]}
                            alt={box.label}
                            style={{imageRendering: 'pixelated'}}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-black truncate">
                            {box.label}
                          </div>
                          <div className="text-[10px] font-black text-purple-900">
                            {unlocked
                              ? '✓ Desbloqueada'
                              : !prevUnlocked
                                ? '🔒 Anterior'
                                : `💰 ${formatCoins(box.unlockCost)}`}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Core & Extra Upgrades Grid */}
            <div>
              <div className="text-[11px] font-black uppercase text-pink-700 mb-1.5">
                2. Mejoras de Escritorio, Camión y Extras
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* Probabilidad de Rareza */}
                <UpgradeCard
                  title={`🍀 Suerte de Caja (Nv ${u.rarityLuckLevel}/20)`}
                  desc={`+${u.rarityLuckLevel - 1}% suerte y mejor peso de cajas raras`}
                  cost={u.rarityLuckLevel >= 20 ? null : getRarityLuckCost(u.rarityLuckLevel)}
                  coins={save.coins}
                  onBuy={onUpgradeLuck}
                />
                {/* Cantidad de Cajas */}
                <UpgradeCard
                  title={`📦 Cajas en Mesa (Nv ${u.boxCapacityLevel}/9)`}
                  desc={`Activas máx: ${maxBoxes} (límite mesa: ${calcMaxDeskBoxes(9, u.tableSizeLevel)})`}
                  cost={u.boxCapacityLevel >= 9 ? null : getBoxCapacityCost(u.boxCapacityLevel)}
                  coins={save.coins}
                  onBuy={onUpgradeCapacity}
                />
                {/* Velocidad Camión */}
                <UpgradeCard
                  title={`🚚 Velocidad Camión (Nv ${u.truckSpeedLevel}/15)`}
                  desc={`Envío cada ${calcTruckInterval(u.truckSpeedLevel)}s`}
                  cost={u.truckSpeedLevel >= 15 ? null : getTruckSpeedCost(u.truckSpeedLevel)}
                  coins={save.coins}
                  onBuy={onUpgradeTruckSpeed}
                />
                {/* Tamaño de Mesa */}
                <UpgradeCard
                  title={`🪑 Tamaño de Mesa (Nv ${u.tableSizeLevel}/5)`}
                  desc={`Amplía mesa y estante (${maxShelf} figuras exhibidas)`}
                  cost={u.tableSizeLevel >= 5 ? null : getTableSizeCost(u.tableSizeLevel)}
                  coins={save.coins}
                  onBuy={onUpgradeTableSize}
                />
                {/* Cúter Kawaii */}
                <UpgradeCard
                  title={`✂️ Cúter Kawaii (Nv ${u.cutterLevel}/10)`}
                  desc={`${u.cutterLevel * 3}% prob. de doble figura por caja`}
                  cost={u.cutterLevel >= 10 ? null : getCutterCost(u.cutterLevel)}
                  coins={save.coins}
                  onBuy={onUpgradeCutter}
                />
                {/* Asistente Mascota */}
                <UpgradeCard
                  title={`🐾 Asistente Mascota (Nv ${u.petAssistantLevel}/10)`}
                  desc={
                    u.petAssistantLevel === 0
                      ? 'Tu mascota abrirá cajas automáticamente'
                      : `Abre 1 caja cada ${calcPetAutoOpenInterval(u.petAssistantLevel)}s`
                  }
                  cost={
                    u.petAssistantLevel >= 10
                      ? null
                      : getPetAssistantCost(u.petAssistantLevel)
                  }
                  coins={save.coins}
                  onBuy={onUpgradePetAssistant}
                />
                {/* Racha de Ventas Otaku */}
                <UpgradeCard
                  title={`🔥 Racha de Ventas (Nv ${u.streakLevel}/5)`}
                  desc={
                    u.streakLevel === 0
                      ? 'Ventas seguidas multiplican monedas por 5s'
                      : `Hasta x${(1 + (u.streakLevel / 5) * 0.5).toFixed(2)} monedas en ventas seguidas`
                  }
                  cost={u.streakLevel >= 5 ? null : getStreakCost(u.streakLevel)}
                  coins={save.coins}
                  onBuy={onUpgradeStreak}
                />
              </div>
            </div>

            {/* 3. Value per Rarity */}
            <div>
              <div className="text-[11px] font-black uppercase text-pink-700 mb-1.5">
                3. Valor de Figuras por Rareza (+25% por nivel)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {RARITY_ORDER.map((r) => {
                  const rm = RARITY_META[r];
                  const lvl = u.valueLevels[r] || 0;
                  const cost = lvl >= 20 ? null : getRarityValueCost(r, lvl);
                  const canAfford = cost !== null && save.coins >= cost;
                  return (
                    <button
                      key={r}
                      disabled={cost === null}
                      onClick={() => onUpgradeRarityValue(r)}
                      style={PIXEL_BTN_STYLE}
                      className={`min-h-[54px] p-2 text-left flex flex-col justify-between cursor-pointer ${
                        cost === null
                          ? 'bg-emerald-100'
                          : canAfford
                            ? 'bg-white hover:bg-pink-50'
                            : 'bg-zinc-100 opacity-75'
                      }`}>
                      <div className="flex items-center justify-between gap-1">
                        <span
                          style={{backgroundColor: rm.color}}
                          className="text-[10px] font-black px-1 border border-[#2A1135]">
                          {rm.symbol} {rm.label}
                        </span>
                        <span className="text-[10px] font-black">Nv {lvl}</span>
                      </div>
                      <div className="text-[10px] font-black text-right mt-1">
                        {cost === null ? 'MAX' : `💰 ${formatCoins(cost)}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {subTab === 'room' && (
          <>
            {renderDecorSection('🎨 Paredes', WALL_ITEMS, save.decor.wallId)}
            {renderDecorSection('💡 Iluminación', LIGHTING_ITEMS, save.decor.lightingId)}
            {renderDecorSection('🪑 Estilo de Mesa', DESK_STYLE_ITEMS, save.decor.deskId)}
            {renderDecorSection('🌙 Lámpara de Mesa', LAMP_ITEMS, save.decor.lampId)}
            {renderDecorSection('💻 Computador', PC_ITEMS, save.decor.pcId)}
            {renderDecorSection('🖼️ Pósters Anime', POSTER_ITEMS, save.decor.posterId)}
            {renderDecorSection('🧶 Alfombras', RUG_ITEMS, save.decor.rugId)}
          </>
        )}

        {subTab === 'pets' && (
          <>
            {renderDecorSection('🐾 Mascotas Normales y Míticas', PET_ITEMS, save.decor.petId)}
          </>
        )}

        {subTab === 'profile' && (
          <>
            {renderDecorSection('🖼️ Marcos de Tarjeta de Perfil', FRAME_ITEMS, save.decor.frameId)}
            {renderDecorSection('✨ Iconos Anime Pixel Art', AVATAR_ITEMS, save.decor.avatarId)}
          </>
        )}

        {subTab === 'odds' && (
          <div className="space-y-2">
            <div className="text-xs font-black text-pink-700">
              📊 Probabilidades Exactas por Tipo de Caja (Transparencia)
            </div>
            <div className="text-[11px] font-bold text-purple-900/80">
              Si tu mesa queda vacía y no tienes monedas, la Caja de Cartón Gratis siempre reaparece.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BOX_ORDER.map((bt) => {
                const box = BOX_META[bt];
                return (
                  <div
                    key={bt}
                    style={{
                      border: `2px solid ${THEME.outlineDark}`,
                      boxShadow: THEME.pixelShadowSm,
                    }}
                    className="bg-white p-2">
                    <div className="flex items-center gap-2 font-black text-xs mb-1.5">
                      <div
                        style={{
                          border: `1.5px solid ${THEME.outlineDark}`,
                          backgroundColor: `${box.color}26`,
                        }}
                        className="w-8 h-7 shrink-0 flex items-center justify-center p-0.5">
                        <img
                          src={BOX_ASSETS_MANIFEST[bt]}
                          alt={box.label}
                          style={{imageRendering: 'pixelated'}}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <span>{box.label}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(Object.entries(box.drops) as Array<[Rarity, number]>).map(
                        ([r, pct]) => (
                          <span
                            key={r}
                            style={{backgroundColor: RARITY_META[r].color}}
                            className="text-[10px] font-black px-1.5 py-0.5 border border-[#2A1135]">
                            {RARITY_META[r].symbol} {RARITY_META[r].label}: {pct}%
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function UpgradeCard({
  title,
  desc,
  cost,
  coins,
  onBuy,
}: {
  title: string;
  desc: string;
  cost: number | null;
  coins: number;
  onBuy: () => void;
}) {
  const canAfford = cost !== null && coins >= cost;
  return (
    <div
      style={{border: `2px solid ${THEME.outlineDark}`}}
      className="bg-white p-2 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="text-xs font-black truncate">{title}</div>
        <div className="text-[10px] font-bold text-purple-900/75 leading-tight">
          {desc}
        </div>
      </div>
      <button
        disabled={cost === null}
        onClick={onBuy}
        style={PIXEL_BTN_STYLE}
        className={`shrink-0 min-h-[42px] px-2.5 py-1 text-[11px] font-black cursor-pointer ${
          cost === null
            ? 'bg-emerald-200 cursor-default'
            : canAfford
              ? 'bg-amber-300 hover:bg-amber-200'
              : 'bg-zinc-200 opacity-70'
        }`}>
        {cost === null ? 'MAX' : `💰 ${formatCoins(cost)}`}
      </button>
    </div>
  );
}

// ==========================================
// 3. COLLECTION CATALOG (100 FIGURES)
// ==========================================

export function FigureDetailInspector({
  figure,
  count,
  isFav,
  onShelf,
  price,
  onClose,
  onToggleFavorite,
  onToggleShelf,
  onSellFigure,
}: {
  figure: AnimeFigure;
  count: number;
  isFav: boolean;
  onShelf: boolean;
  price: number;
  onClose: () => void;
  onToggleFavorite: (figId: number) => void;
  onToggleShelf: (figId: number) => void;
  onSellFigure: (figId: number) => void;
}) {
  const rm = RARITY_META[figure.rarity];
  const isHighRarity = rm.order >= 3;
  const figFilter = getFigureCssFilter(figure, true);

  return (
    <div
      data-testid="figure-detail-inspector"
      className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          data-testid="inspector-back-button"
          onClick={onClose}
          style={PIXEL_BTN_STYLE}
          className="min-h-[40px] px-3 bg-white hover:bg-pink-100 text-xs font-black cursor-pointer">
          ← Volver al Catálogo
        </button>
        <div className="flex items-center gap-1.5">
          <span
            style={{backgroundColor: rm.color}}
            className="px-2 py-0.5 text-[11px] font-black border-2 border-[#2A1135]">
            {rm.symbol} {rm.label}
          </span>
          <span className="px-2 py-0.5 text-[11px] font-black bg-white border-2 border-[#2A1135]">
            #{String(figure.id).padStart(3, '0')} · x{count}
          </span>
        </div>
      </div>

      <div
        style={{
          border: `2px solid ${THEME.outlineDark}`,
          background: `linear-gradient(135deg, ${rm.bgTint} 0%, #FFFFFF 100%)`,
          boxShadow: isHighRarity
            ? `inset 0 0 0 2px ${rm.color}88, 3px 3px 0px ${THEME.outlineDark}`
            : THEME.pixelShadowSm,
        }}
        className={`p-3 flex flex-col sm:flex-row items-center sm:items-stretch gap-3 ${
          isHighRarity ? 'pixel-holo-card' : ''
        }`}>
        {/* Full-Body Vertical Collector Figurine Stage */}
        <div
          style={{
            border: `2px solid ${rm.color}`,
            background: `radial-gradient(ellipse at 50% 56%, ${rm.color}42 0%, #FFFFFF 78%)`,
            boxShadow: `inset 0 -8px 0 ${figure.pedestalAccent}77`,
          }}
          className="w-36 h-56 sm:w-44 sm:h-64 shrink-0 flex items-center justify-center p-2">
          <img
            src={FIGURE_ASSETS_MANIFEST[figure.assetKey]}
            alt={figure.name}
            style={{
              imageRendering: 'pixelated',
              filter: figFilter,
            }}
            className="max-w-full max-h-full w-auto h-full object-contain"
          />
        </div>

        {/* Structured Collector Specification Sheet */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 text-left">
          <div className="space-y-2">
            <div>
              <h4
                style={{fontFamily: THEME.fontFamily}}
                className="text-base sm:text-lg font-black text-[#2A1135] leading-tight">
                {figure.name}
              </h4>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="px-2 py-0.5 text-[10px] font-black bg-pink-100 border border-[#2A1135]">
                  ✨ {figure.species}
                </span>
                <span className="px-2 py-0.5 text-[10px] font-black bg-purple-100 border border-[#2A1135]">
                  ⏳ {figure.era}
                </span>
                <span className="px-2 py-0.5 text-[10px] font-black bg-amber-100 border border-[#2A1135]">
                  💰 Valor: {formatCoins(price)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5 text-xs">
              <div className="bg-white/90 px-2.5 py-1.5 border border-[#2A1135]">
                <span className="font-black text-pink-700">👗 Vestimenta:</span>{' '}
                <span className="font-bold text-[#2A1135]">{figure.outfit}</span>
              </div>
              <div className="bg-white/90 px-2.5 py-1.5 border border-[#2A1135]">
                <span className="font-black text-pink-700">💇 Peinado:</span>{' '}
                <span className="font-bold text-[#2A1135]">{figure.hairstyle}</span>
              </div>
              <div className="bg-white/90 px-2.5 py-1.5 border border-[#2A1135]">
                <span className="font-black text-pink-700">👁️ Ojos:</span>{' '}
                <span className="font-bold text-[#2A1135]">{figure.eyeColor}</span>
              </div>
              <div className="bg-white/90 px-2.5 py-1.5 border border-[#2A1135]">
                <span className="font-black text-pink-700">💃 Pose:</span>{' '}
                <span className="font-bold text-[#2A1135]">{figure.pose}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => onToggleFavorite(figure.id)}
              style={PIXEL_BTN_STYLE}
              className={`min-h-[44px] px-2 text-xs font-black cursor-pointer ${
                isFav ? 'bg-amber-300' : 'bg-white hover:bg-pink-50'
              }`}>
              {isFav ? '★ Favorita' : '☆ Favorita'}
            </button>
            <button
              type="button"
              disabled={count <= 0 && !onShelf}
              onClick={() => onToggleShelf(figure.id)}
              style={PIXEL_BTN_STYLE}
              className={`min-h-[44px] px-2 text-xs font-black cursor-pointer ${
                onShelf
                  ? 'bg-pink-500 text-white'
                  : count > 0
                    ? 'bg-pink-200 hover:bg-pink-300'
                    : 'bg-zinc-200 opacity-50'
              }`}>
              {onShelf ? '✓ En Estante' : '✨ Exhibir'}
            </button>
            <button
              type="button"
              disabled={count <= 0 || isFav}
              title={isFav ? 'Quita favorito para vender' : 'Vender 1'}
              onClick={() => onSellFigure(figure.id)}
              style={PIXEL_BTN_STYLE}
              className={`min-h-[44px] px-2 text-xs font-black cursor-pointer ${
                count > 0 && !isFav
                  ? 'bg-amber-300 hover:bg-amber-200'
                  : 'bg-zinc-200 opacity-50'
              }`}>
              💰 {formatCoins(price)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CollectionPanel({
  save,
  onClose,
  onSellFigure,
  onSellAllDuplicates,
  onToggleFavorite,
  onToggleShelf,
  initialSelectedFigureId = null,
}: {
  save: LocalPlayerSave;
  onClose: () => void;
  onSellFigure: (figId: number) => void;
  onSellAllDuplicates: () => void;
  onToggleFavorite: (figId: number) => void;
  onToggleShelf: (figId: number) => void;
  initialSelectedFigureId?: number | null;
}) {
  const [filter, setFilter] = useState<'all' | Rarity>('all');
  const [speciesFilter, setSpeciesFilter] = useState<string>('all');
  const [eraFilter, setEraFilter] = useState<string>('all');
  const [selectedFigureId, setSelectedFigureId] = useState<number | null>(
    initialSelectedFigureId,
  );
  const maxShelf = calcMaxShelfSlots(save.upgrades.tableSizeLevel);

  const filtered = useMemo(() => {
    return FIGURES_CATALOG.filter((f) => {
      if (filter !== 'all' && f.rarity !== filter) return false;
      if (speciesFilter !== 'all' && f.species !== speciesFilter) return false;
      if (eraFilter !== 'all' && f.era !== eraFilter) return false;
      return true;
    });
  }, [filter, speciesFilter, eraFilter]);

  const discoveredCount = save.discoveredIds.length;
  const inspectedFigure =
    selectedFigureId && save.discoveredIds.includes(selectedFigureId)
      ? FIGURES_BY_ID[selectedFigureId] || null
      : null;

  return (
    <div
      style={{...PIXEL_BOX_STYLE, backgroundColor: THEME.panelBg}}
      className="w-full max-w-4xl mx-auto h-[76vh] max-h-[580px] flex flex-col text-[#2A1135] overflow-hidden touch-auto">
      <div
        style={{
          background: 'linear-gradient(180deg, #FBCFE8 0%, #F9A8D4 100%)',
        }}
        className="pixel-header-stripes flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b-2 border-[#2A1135] shrink-0">
        <div>
          <div className="font-black text-sm">
            📚 Catálogo Anime ({discoveredCount}/100)
          </div>
          <div className="text-[10px] font-bold text-purple-900">
            Estante: {save.shelfFigureIds.length}/{maxShelf} exhibidas · Toca una figura descubierta para ver su ficha completa
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onSellAllDuplicates}
            style={PIXEL_BTN_STYLE}
            className="min-h-[40px] px-2.5 bg-amber-300 hover:bg-amber-200 font-black text-[11px] cursor-pointer">
            💰 Vender repetidas
          </button>
          <button
            onClick={onClose}
            style={PIXEL_BTN_STYLE}
            className="min-w-[40px] min-h-[40px] bg-white hover:bg-pink-100 font-black text-xs cursor-pointer">
            ✕
          </button>
        </div>
      </div>

      {inspectedFigure ? (
        <FigureDetailInspector
          figure={inspectedFigure}
          count={save.inventory[inspectedFigure.id] || 0}
          isFav={save.favoriteIds.includes(inspectedFigure.id)}
          onShelf={save.shelfFigureIds.includes(inspectedFigure.id)}
          price={calcFigureSellPrice(inspectedFigure, save.upgrades.valueLevels)}
          onClose={() => setSelectedFigureId(null)}
          onToggleFavorite={onToggleFavorite}
          onToggleShelf={onToggleShelf}
          onSellFigure={onSellFigure}
        />
      ) : (
        <>
          {/* Filter Pills (Rarity) + Compact Species & Era Selectors */}
          <div className="px-3 py-1.5 bg-pink-100 border-b-2 border-[#2A1135] space-y-1.5 shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <button
                onClick={() => setFilter('all')}
                style={PIXEL_BTN_STYLE}
                className={`min-h-[34px] px-2 text-[10px] font-black whitespace-nowrap cursor-pointer ${
                  filter === 'all' ? 'bg-pink-500 text-white' : 'bg-white'
                }`}>
                Todas (100)
              </button>
              {RARITY_ORDER.map((r) => {
                const rm = RARITY_META[r];
                return (
                  <button
                    key={r}
                    onClick={() => setFilter(r)}
                    style={{
                      ...PIXEL_BTN_STYLE,
                      backgroundColor: filter === r ? rm.color : '#FFFFFF',
                    }}
                    className="min-h-[34px] px-2 text-[10px] font-black whitespace-nowrap cursor-pointer">
                    {rm.symbol} {rm.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Filtrar por especie"
                data-testid="collection-species-filter"
                value={speciesFilter}
                onChange={(e) => setSpeciesFilter(e.target.value)}
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="min-h-[32px] px-2 bg-white text-[10px] font-black text-[#2A1135] cursor-pointer">
                <option value="all">✨ Todas las Especies</option>
                {FIGURE_SPECIES_OPTIONS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por época"
                data-testid="collection-era-filter"
                value={eraFilter}
                onChange={(e) => setEraFilter(e.target.value)}
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="min-h-[32px] px-2 bg-white text-[10px] font-black text-[#2A1135] cursor-pointer">
                <option value="all">⏳ Todas las Épocas</option>
                {FIGURE_ERA_OPTIONS.map((era) => (
                  <option key={era} value={era}>
                    {era}
                  </option>
                ))}
              </select>

              {(speciesFilter !== 'all' || eraFilter !== 'all' || filter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('all');
                    setSpeciesFilter('all');
                    setEraFilter('all');
                  }}
                  style={PIXEL_BTN_STYLE}
                  className="min-h-[32px] px-2 bg-white hover:bg-pink-50 text-[10px] font-black cursor-pointer">
                  Limpiar ({filtered.length})
                </button>
              )}
            </div>
          </div>

          {/* Tall Vertical Collector-Card Grid */}
          <div className="flex-1 overflow-y-auto p-2.5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {filtered.length === 0 ? (
              <div className="col-span-full text-center py-8 text-xs font-black text-purple-900/75">
                No hay figuras con esa combinación de filtros. Prueba con &quot;Limpiar&quot;.
              </div>
            ) : (
              filtered.map((fig) => {
                const discovered = save.discoveredIds.includes(fig.id);
                const count = save.inventory[fig.id] || 0;
                const isFav = save.favoriteIds.includes(fig.id);
                const onShelf = save.shelfFigureIds.includes(fig.id);
                const rm = RARITY_META[fig.rarity];
                const price = calcFigureSellPrice(fig, save.upgrades.valueLevels);
                const isHighRarity = discovered && rm.order >= 3;
                const figFilter = getFigureCssFilter(fig, discovered);

                return (
                  <div
                    key={fig.id}
                    data-testid={`collection-card-${fig.id}`}
                    style={{
                      border: `2px solid ${THEME.outlineDark}`,
                      background: discovered
                        ? `linear-gradient(180deg, #FFFFFF 0%, ${rm.bgTint} 100%)`
                        : '#E2E8F0',
                      boxShadow: isHighRarity
                        ? `inset 0 0 0 2px ${rm.color}88, 2px 2px 0px ${THEME.outlineDark}`
                        : THEME.pixelShadowSm,
                    }}
                    className={`p-2 flex flex-col justify-between gap-1.5 ${
                      isHighRarity ? 'pixel-holo-card' : ''
                    }`}>
                    <div className="flex items-center justify-between text-[10px] font-black">
                      <span
                        style={{backgroundColor: rm.color}}
                        className="px-1 border border-[#2A1135]">
                        {rm.symbol} #{String(fig.id).padStart(3, '0')}
                      </span>
                      {count > 0 && (
                        <span className="bg-white px-1 border border-[#2A1135]">
                          x{count}
                        </span>
                      )}
                    </div>

                    {/* Tall Vertical Showcase Button (Click/Tap opens Collector Inspector) */}
                    <button
                      type="button"
                      disabled={!discovered}
                      data-testid={`inspect-figure-${fig.id}`}
                      onClick={() => discovered && setSelectedFigureId(fig.id)}
                      style={
                        discovered
                          ? {
                              background: `radial-gradient(ellipse at 50% 60%, ${rm.color}38 0%, transparent 74%)`,
                              borderBottom: `3px solid ${fig.pedestalAccent}`,
                            }
                          : undefined
                      }
                      className={`h-32 sm:h-36 w-full flex items-center justify-center p-1 relative ${
                        discovered ? 'cursor-pointer hover:brightness-105' : 'cursor-default'
                      }`}>
                      <img
                        src={FIGURE_ASSETS_MANIFEST[fig.assetKey]}
                        alt={discovered ? fig.name : 'Figura bloqueada'}
                        style={{
                          imageRendering: 'pixelated',
                          filter: figFilter,
                        }}
                        className="max-h-full max-w-full w-auto h-full object-contain"
                      />
                      {discovered && (
                        <span className="absolute bottom-1 right-1 bg-white/90 text-[8px] font-black px-1 border border-[#2A1135] leading-tight">
                          🔍 Ficha
                        </span>
                      )}
                    </button>

                    <div className="text-center space-y-0.5">
                      <div className="text-[11px] font-black truncate">
                        {discovered ? fig.name : '???'}
                      </div>
                      <div className="text-[9px] font-bold text-purple-900/80 truncate">
                        {discovered ? `${fig.species} · ${fig.era}` : 'Sin descubrir'}
                      </div>
                    </div>

                    {discovered && (
                      <div className="flex items-center gap-1 pt-1 border-t border-[#2A1135]/15">
                        <button
                          title="Marcar Favorita"
                          onClick={() => onToggleFavorite(fig.id)}
                          className={`min-h-[32px] px-1.5 text-xs font-black border border-[#2A1135] cursor-pointer ${
                            isFav ? 'bg-amber-300' : 'bg-white'
                          }`}>
                          {isFav ? '★' : '☆'}
                        </button>
                        <button
                          disabled={count <= 0 && !onShelf}
                          title="Exhibir en estantería"
                          onClick={() => onToggleShelf(fig.id)}
                          className={`min-h-[32px] flex-1 text-[10px] font-black border border-[#2A1135] cursor-pointer ${
                            onShelf
                              ? 'bg-pink-400 text-white'
                              : count > 0
                                ? 'bg-white hover:bg-pink-100'
                                : 'bg-zinc-200 opacity-50'
                          }`}>
                          {onShelf ? 'En Estante' : 'Exhibir'}
                        </button>
                        <button
                          disabled={count <= 0 || isFav}
                          title={isFav ? 'Quita favorito para vender' : 'Vender 1'}
                          onClick={() => onSellFigure(fig.id)}
                          className={`min-h-[32px] px-1.5 text-[10px] font-black border border-[#2A1135] cursor-pointer ${
                            count > 0 && !isFav
                              ? 'bg-amber-300 hover:bg-amber-200'
                              : 'bg-zinc-200 opacity-50'
                          }`}>
                          💰{formatCoins(price)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ==========================================
// 4. FRIENDS, ONLINE ROOM, LIVE PIXEL CHAT & TRADES
// ==========================================

export type SocialSection = 'friends' | 'add' | 'room' | 'chat' | 'trades';

export function FriendsPanel({
  save,
  initialSection = 'friends',
  myPlayerId,
  isHost,
  lobbyId,
  roomCode,
  isOnlineProduction,
  joinError,
  onJoinLobbyByCode,
  onCreateNewLobby,
  slotConfig,
  slotAssignments,
  hostPlayerId,
  getLobbyPlayerName,
  roomPlayers,
  roomChat,
  directChat,
  trades,
  onRemovePlayerSlot,
  onEnablePlayerSlot,
  onClose,
  onAddFriendByCode,
  onAddRoomPeerAsFriend,
  onRemoveFriend,
  onVisitPlayer,
  onGiveLike,
  onSendChat,
  onProposeTrade,
  onSelectTradeReturnFigure,
  onConfirmTrade,
  onCancelTrade,
}: {
  save: LocalPlayerSave;
  initialSection?: SocialSection;
  myPlayerId: string | null;
  isHost: boolean;
  lobbyId?: string | null;
  roomCode: string;
  isOnlineProduction?: boolean;
  joinError?: string | null;
  onJoinLobbyByCode?: (code: string) => Promise<boolean>;
  onCreateNewLobby?: () => void;
  slotConfig: RoomSlotConfig;
  slotAssignments: RoomSlotAssignments;
  hostPlayerId: string | null;
  getLobbyPlayerName: (id: string | null | undefined) => string;
  roomPlayers: PlayerRoomSnapshot[];
  roomChat: ChatMessage[];
  directChat: ChatMessage[];
  trades: TradeOffer[];
  onRemovePlayerSlot: (slotNumber: 2 | 3) => void;
  onEnablePlayerSlot: (slotNumber: 2 | 3) => void;
  onClose: () => void;
  onAddFriendByCode: (code: string) => void;
  onAddRoomPeerAsFriend: (snap: PlayerRoomSnapshot) => void;
  onRemoveFriend: (code: string) => void;
  onVisitPlayer: (playerId: string) => void;
  onGiveLike: (targetPlayerId: string, targetCode: string) => void;
  onSendChat: (channel: 'room' | string, text: string, emote?: string) => void;
  onProposeTrade: (targetPlayerId: string, offeredFigId: number) => void;
  onSelectTradeReturnFigure: (tradeId: string, requestedFigId: number) => void;
  onConfirmTrade: (tradeId: string) => void;
  onCancelTrade: (tradeId: string) => void;
}) {
  const resolveTab = (
    sec: SocialSection,
  ): 'friends' | 'room' | 'chat' | 'trades' =>
    sec === 'add' ? 'friends' : sec;

  const [tab, setTab] = useState<'friends' | 'room' | 'chat' | 'trades'>(() =>
    resolveTab(initialSection),
  );
  const [codeInput, setCodeInput] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [chatChannel, setChatChannel] = useState<'room' | string>('room');
  const [chatInput, setChatInput] = useState('');
  const [copiedRoom, setCopiedRoom] = useState(false);
  const [tradeTargetId, setTradeTargetId] = useState<string | null>(null);
  const [selectedOfferFigId, setSelectedOfferFigId] = useState<number | null>(
    null,
  );
  const addFriendInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(resolveTab(initialSection));
    if (initialSection === 'add') {
      const tid = window.setTimeout(() => {
        addFriendInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(tid);
    }
  }, [initialSection]);

  const otherRoomPlayers = roomPlayers.filter((p) => p.playerId !== myPlayerId);
  const ownedFigIds = Object.entries(save.inventory)
    .filter(([, count]) => count > 0)
    .map(([id]) => Number(id));

  const activeMessages = useMemo(() => {
    if (chatChannel === 'room') return roomChat;
    const merged = new Map<string, ChatMessage>();
    for (const m of save.directMessages) {
      if (m.channel === chatChannel) merged.set(m.id, m);
    }
    for (const m of directChat) {
      const relevant =
        (m.channel === chatChannel && m.senderCode === save.personalCode) ||
        (m.channel === save.personalCode && m.senderCode === chatChannel);
      if (relevant) merged.set(m.id, m);
    }
    return Array.from(merged.values()).sort((a, b) => a.ts - b.ts);
  }, [chatChannel, roomChat, save.directMessages, directChat, save.personalCode]);

  const handleCopyRoomCode = () => {
    try {
      let textToCopy = lobbyId || `#${roomCode}`;
      if (typeof window !== 'undefined' && lobbyId && isOnlineProduction) {
        const url = new URL(window.location.href);
        url.searchParams.set('room', lobbyId);
        textToCopy = url.toString();
      }
      navigator.clipboard?.writeText(textToCopy);
    } catch {}
    setCopiedRoom(true);
    setTimeout(() => setCopiedRoom(false), 1800);
  };

  const handleJoinSubmit = async () => {
    if (!onJoinLobbyByCode || !joinCodeInput.trim()) return;
    setJoiningRoom(true);
    const ok = await onJoinLobbyByCode(joinCodeInput.trim());
    setJoiningRoom(false);
    if (ok) setJoinCodeInput('');
  };

  const enabledSlotsCount =
    1 + (slotConfig.slot2Enabled ? 1 : 0) + (slotConfig.slot3Enabled ? 1 : 0);

  const handleSendText = () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    onSendChat(chatChannel, trimmed);
    setChatInput('');
  };

  return (
    <div
      data-testid="social-modal"
      style={{...PIXEL_BOX_STYLE, backgroundColor: THEME.panelBg}}
      className="w-full max-w-3xl mx-auto h-[72vh] max-h-[520px] flex flex-col text-[#2A1135] overflow-hidden touch-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-pink-200 border-b-2 border-[#2A1135]">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              ['friends', `👯 Amigos (${save.friends.length})`],
              ['room', `🌐 Sala Online (${roomPlayers.length}/${enabledSlotsCount})`],
              ['chat', '💬 Chat'],
              ['trades', `🔄 Trueques (${trades.filter((t) => t.status === 'PENDING').length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={PIXEL_BTN_STYLE}
              className={`min-h-[38px] px-2.5 text-[11px] font-black whitespace-nowrap cursor-pointer ${
                tab === id ? 'bg-pink-500 text-white' : 'bg-white'
              }`}>
              {label}
            </button>
          ))}
        </div>
        <button
          aria-label="Cerrar panel social"
          onClick={onClose}
          style={PIXEL_BTN_STYLE}
          className="min-w-[40px] min-h-[38px] bg-white hover:bg-pink-100 font-black text-xs shrink-0 cursor-pointer">
          ✕
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'friends' && (
          <>
            {/* Add Friend by #1234 Code */}
            <div
              style={{border: `2px solid ${THEME.outlineDark}`}}
              className="bg-white p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-black text-pink-700">
                <span>➕ Agregar Amigo por Código</span>
                <span className="text-[10px] text-purple-900">
                  Tu código: {save.personalCode}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={addFriendInputRef}
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && codeInput.trim()) {
                      onAddFriendByCode(codeInput.trim());
                      setCodeInput('');
                    }
                  }}
                  placeholder="Código amigo ej. #1234"
                  className="flex-1 min-w-[140px] min-h-[40px] px-2.5 border-2 border-[#2A1135] bg-pink-50 text-xs font-bold outline-none"
                />
                <button
                  onClick={() => {
                    if (codeInput.trim()) {
                      onAddFriendByCode(codeInput.trim());
                      setCodeInput('');
                    }
                  }}
                  style={PIXEL_BTN_STYLE}
                  className="min-h-[40px] px-3 bg-pink-400 hover:bg-pink-300 text-white font-black text-xs cursor-pointer">
                  + Agregar Amigo
                </button>
              </div>
            </div>

            {/* Persistent Friends List */}
            <div className="space-y-2">
              <div className="text-xs font-black text-pink-700">
                ★ Mi Lista de Amigos ({save.friends.length})
              </div>
              {save.friends.length === 0 ? (
                <div className="text-xs font-bold text-purple-900/70 bg-white/70 p-3 border-2 border-[#2A1135]">
                  Aún no tienes amigos guardados. Ingresa su código #1234 arriba o agrega jugadores desde la pestaña &quot;Sala Online&quot;.
                </div>
              ) : (
                save.friends.map((fr) => {
                  const livePeer = roomPlayers.find(
                    (p) => p.code === fr.code || p.playerId === fr.playerId,
                  );
                  const status = livePeer ? 'En sala' : fr.lastSeenStatus;
                  return (
                    <div
                      key={fr.code}
                      style={{border: `2px solid ${THEME.outlineDark}`}}
                      className="bg-white p-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <PixelAvatar
                          avatarId={livePeer?.decor.avatarId || fr.avatarId}
                          frameId={livePeer?.decor.frameId || fr.frameId}
                          size={38}
                        />
                        <div>
                          <div className="text-xs font-black">
                            {livePeer?.name || fr.name} {fr.code}
                          </div>
                          <div
                            className={`text-[10px] font-bold ${
                              status === 'En sala'
                                ? 'text-emerald-600'
                                : status === 'Conectado'
                                  ? 'text-sky-600'
                                  : 'text-zinc-500'
                            }`}>
                            ● {status}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {livePeer && (
                          <button
                            onClick={() => {
                              onVisitPlayer(livePeer.playerId);
                              onClose();
                            }}
                            style={PIXEL_BTN_STYLE}
                            className="min-h-[36px] px-2 bg-sky-200 text-[10px] font-black cursor-pointer">
                            🏠 Visitar
                          </button>
                        )}
                        <button
                          onClick={() =>
                            onGiveLike(livePeer?.playerId || fr.code, fr.code)
                          }
                          style={PIXEL_BTN_STYLE}
                          className="min-h-[36px] px-2 bg-pink-200 text-[10px] font-black cursor-pointer">
                          ❤️
                        </button>
                        {livePeer && (
                          <button
                            onClick={() => {
                              setTradeTargetId(livePeer.playerId);
                              setTab('trades');
                            }}
                            style={PIXEL_BTN_STYLE}
                            className="min-h-[36px] px-2 bg-amber-200 text-[10px] font-black cursor-pointer">
                            🔄
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setChatChannel(fr.code);
                            setTab('chat');
                          }}
                          style={PIXEL_BTN_STYLE}
                          className="min-h-[36px] px-2 bg-purple-200 text-[10px] font-black cursor-pointer">
                          💬
                        </button>
                        <button
                          onClick={() => onRemoveFriend(fr.code)}
                          style={PIXEL_BTN_STYLE}
                          className="min-h-[36px] px-2 bg-red-100 text-red-700 text-[10px] font-black cursor-pointer">
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {tab === 'room' && (
          <>
            {/* Explicit Single Persistent Save Notice for Solo + Optional Online Visits */}
            <div
              style={{
                border: `2px solid ${THEME.outlineDark}`,
                background: 'linear-gradient(90deg, #FFF5F9 0%, #F3E8FF 100%)',
              }}
              className="px-2.5 py-1.5 text-[10px] font-bold text-[#2A1135]">
              💾 Juega en <span className="font-black">solitario</span> cuando quieras con tu partida única. Cuando desees jugar con amigos (hasta 3 jugadores), comparte tu código o únete a una sala aquí.
            </div>

            {/* Join Friend's Online Room by Code (Cross-Device) */}
            {onJoinLobbyByCode && (
              <div
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="bg-sky-50 p-2.5 space-y-1.5">
                <div className="text-xs font-black text-sky-900">
                  🔗 Unirse a la Sala de un Amigo (Otro Dispositivo)
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleJoinSubmit();
                    }}
                    placeholder="Código o ID de sala de tu amigo..."
                    className="flex-1 min-w-[150px] min-h-[40px] px-2.5 border-2 border-[#2A1135] bg-white text-xs font-bold text-[#2A1135] outline-none"
                  />
                  <button
                    type="button"
                    disabled={joiningRoom || !joinCodeInput.trim()}
                    onClick={handleJoinSubmit}
                    style={PIXEL_BTN_STYLE}
                    className={`min-h-[40px] px-3 text-xs font-black cursor-pointer shrink-0 ${
                      joinCodeInput.trim()
                        ? 'bg-sky-300 hover:bg-sky-200 text-[#2A1135]'
                        : 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                    }`}>
                    {joiningRoom ? 'Conectando...' : 'Unirse'}
                  </button>
                  {onCreateNewLobby && !isHost && (
                    <button
                      type="button"
                      onClick={onCreateNewLobby}
                      style={PIXEL_BTN_STYLE}
                      className="min-h-[40px] px-2.5 bg-amber-200 hover:bg-amber-100 text-[#2A1135] text-xs font-black cursor-pointer shrink-0">
                      Abrir Sala Online
                    </button>
                  )}
                </div>
                {joinError && (
                  <div className="text-[11px] font-bold text-rose-700">
                    ⚠️ {joinError}
                  </div>
                )}
              </div>
            )}

            {/* Online Room Code & 3-Slot Management (Host can remove/kick or restore J2 & J3) */}
            <div
              style={{border: `2px solid ${THEME.outlineDark}`}}
              className="bg-white p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-black text-pink-700">
                    🌐 Mi Sala Online #{roomCode} ({roomPlayers.length}/{enabledSlotsCount} activos)
                  </div>
                  <div className="text-[10px] font-bold text-purple-900 truncate">
                    {lobbyId && lobbyId !== roomCode
                      ? `ID compartible: ${lobbyId}`
                      : `Tu perfil: ${save.playerName} ${save.personalCode}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyRoomCode}
                  style={PIXEL_BTN_STYLE}
                  className="min-h-[38px] px-2.5 bg-sky-100 hover:bg-sky-200 text-[11px] font-black cursor-pointer shrink-0">
                  {copiedRoom ? '✓ ¡Copiado!' : '📋 Copiar Código'}
                </button>
              </div>

              {/* 3 Explicit Room Slots */}
              <div className="space-y-1.5">
                {/* Slot 1: Host */}
                {(() => {
                  const hostSnap = roomPlayers.find(
                    (p) => p.playerId === hostPlayerId,
                  );
                  const isMeHost = hostPlayerId === myPlayerId;
                  return (
                    <div
                      style={{border: `2px solid ${THEME.outlineDark}`}}
                      className="bg-pink-100 p-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <PixelAvatar
                          avatarId={hostSnap?.decor.avatarId || save.decor.avatarId}
                          frameId={hostSnap?.decor.frameId || save.decor.frameId}
                          size={34}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate">
                            👑 Jugador 1: {hostSnap?.name || getLobbyPlayerName(hostPlayerId)}{' '}
                            {isMeHost ? '(Tú)' : hostSnap?.code || ''}
                          </div>
                          <div className="text-[10px] font-bold text-purple-900">
                            Anfitrión · {hostSnap ? `${hostSnap.uniqueCount}/100 figs · ❤️ ${hostSnap.likes}` : 'En sala'}
                          </div>
                        </div>
                      </div>
                      {!isMeHost && hostSnap && (
                        <div className="flex flex-wrap items-center gap-1">
                          {!save.friends.some(
                            (f) =>
                              f.code === hostSnap.code ||
                              f.playerId === hostSnap.playerId,
                          ) && (
                            <button
                              onClick={() => onAddRoomPeerAsFriend(hostSnap)}
                              style={PIXEL_BTN_STYLE}
                              className="min-h-[36px] px-2 bg-emerald-300 hover:bg-emerald-200 text-[10px] font-black cursor-pointer">
                              + Agregar
                            </button>
                          )}
                          <button
                            onClick={() => {
                              onVisitPlayer(hostSnap.playerId);
                              onClose();
                            }}
                            style={PIXEL_BTN_STYLE}
                            className="min-h-[36px] px-2 bg-sky-200 hover:bg-sky-100 text-[10px] font-black cursor-pointer">
                            🏠 Visitar
                          </button>
                          <button
                            onClick={() =>
                              onGiveLike(hostSnap.playerId, hostSnap.code)
                            }
                            style={PIXEL_BTN_STYLE}
                            className="min-h-[36px] px-2 bg-pink-300 hover:bg-pink-200 text-[10px] font-black cursor-pointer">
                            ❤️ Like
                          </button>
                          <button
                            onClick={() => {
                              setTradeTargetId(hostSnap.playerId);
                              setTab('trades');
                            }}
                            style={PIXEL_BTN_STYLE}
                            className="min-h-[36px] px-2 bg-amber-200 hover:bg-amber-100 text-[10px] font-black cursor-pointer">
                            🔄 Trueque
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Slot 2 & Slot 3 */}
                {([2, 3] as const).map((slotNum) => {
                  const enabled =
                    slotNum === 2
                      ? slotConfig.slot2Enabled
                      : slotConfig.slot3Enabled;
                  const occupantId =
                    slotNum === 2
                      ? slotAssignments.slot2
                      : slotAssignments.slot3;
                  const peer = occupantId
                    ? roomPlayers.find((p) => p.playerId === occupantId)
                    : undefined;
                  const isMe = !!occupantId && occupantId === myPlayerId;
                  const alreadyFriend = peer
                    ? save.friends.some(
                        (f) =>
                          f.code === peer.code || f.playerId === peer.playerId,
                      )
                    : false;

                  return (
                    <div
                      key={slotNum}
                      style={{border: `2px solid ${THEME.outlineDark}`}}
                      className={`p-2 flex flex-wrap items-center justify-between gap-2 ${
                        !enabled
                          ? 'bg-zinc-200/80 opacity-85'
                          : occupantId
                            ? 'bg-pink-50'
                            : 'bg-sky-50/70'
                      }`}>
                      <div className="flex items-center gap-2 min-w-0">
                        {peer ? (
                          <PixelAvatar
                            avatarId={peer.decor.avatarId}
                            frameId={peer.decor.frameId}
                            size={34}
                          />
                        ) : (
                          <div
                            style={{border: `2px solid ${THEME.outlineDark}`}}
                            className="w-[34px] h-[34px] shrink-0 bg-white flex items-center justify-center text-xs font-black">
                            {enabled ? `J${slotNum}` : '🚫'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate">
                            Jugador {slotNum}:{' '}
                            {!enabled
                              ? 'Quitado (Cerrado)'
                              : peer
                                ? `${peer.name} ${isMe ? '(Tú)' : peer.code}`
                                : occupantId
                                  ? getLobbyPlayerName(occupantId)
                                  : 'Hueco abierto'}
                          </div>
                          <div className="text-[10px] font-bold text-emerald-700">
                            {!enabled
                              ? 'Hueco desactivado por el anfitrión'
                              : peer
                                ? `● En sala · ${peer.uniqueCount}/100 figs · ❤️ ${peer.likes}`
                                : occupantId
                                  ? '● Sincronizando habitación...'
                                  : '🌐 Esperando amigo desde otro dispositivo'}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {peer && !isMe && (
                          <>
                            {!alreadyFriend && (
                              <button
                                onClick={() => onAddRoomPeerAsFriend(peer)}
                                style={PIXEL_BTN_STYLE}
                                className="min-h-[36px] px-2 bg-emerald-300 hover:bg-emerald-200 text-[10px] font-black cursor-pointer">
                                + Agregar
                              </button>
                            )}
                            <button
                              onClick={() => {
                                onVisitPlayer(peer.playerId);
                                onClose();
                              }}
                              style={PIXEL_BTN_STYLE}
                              className="min-h-[36px] px-2 bg-sky-200 hover:bg-sky-100 text-[10px] font-black cursor-pointer">
                              🏠 Visitar
                            </button>
                            <button
                              onClick={() =>
                                onGiveLike(peer.playerId, peer.code)
                              }
                              style={PIXEL_BTN_STYLE}
                              className="min-h-[36px] px-2 bg-pink-300 hover:bg-pink-200 text-[10px] font-black cursor-pointer">
                              ❤️ Like
                            </button>
                            <button
                              onClick={() => {
                                setTradeTargetId(peer.playerId);
                                setTab('trades');
                              }}
                              style={PIXEL_BTN_STYLE}
                              className="min-h-[36px] px-2 bg-amber-200 hover:bg-amber-100 text-[10px] font-black cursor-pointer">
                              🔄 Trueque
                            </button>
                          </>
                        )}

                        {isHost &&
                          (enabled ? (
                            <button
                              type="button"
                              aria-label={`Quitar Jugador ${slotNum}`}
                              onClick={() => onRemovePlayerSlot(slotNum)}
                              style={PIXEL_BTN_STYLE}
                              className="min-h-[36px] px-2 bg-rose-300 hover:bg-rose-200 text-[#2A1135] text-[10px] font-black cursor-pointer">
                              ✕ Quitar
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Habilitar Jugador ${slotNum}`}
                              onClick={() => onEnablePlayerSlot(slotNum)}
                              style={PIXEL_BTN_STYLE}
                              className="min-h-[36px] px-2 bg-emerald-300 hover:bg-emerald-200 text-[#2A1135] text-[10px] font-black cursor-pointer">
                              + Habilitar
                            </button>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'chat' && (
          <div className="flex flex-col h-full min-h-[280px] gap-2">
            {/* Channel Selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setChatChannel('room')}
                style={PIXEL_BTN_STYLE}
                className={`min-h-[34px] px-2.5 text-[11px] font-black whitespace-nowrap cursor-pointer ${
                  chatChannel === 'room' ? 'bg-pink-500 text-white' : 'bg-white'
                }`}>
                🌐 Chat de Sala
              </button>
              {save.friends.map((fr) => (
                <button
                  key={fr.code}
                  onClick={() => setChatChannel(fr.code)}
                  style={PIXEL_BTN_STYLE}
                  className={`min-h-[34px] px-2.5 text-[11px] font-black whitespace-nowrap cursor-pointer ${
                    chatChannel === fr.code ? 'bg-purple-500 text-white' : 'bg-white'
                  }`}>
                  💬 {fr.name}
                </button>
              ))}
            </div>

            {/* Message Feed */}
            <div
              style={{border: `2px solid ${THEME.outlineDark}`}}
              className="flex-1 bg-white p-2.5 overflow-y-auto space-y-2 min-h-[140px]">
              {activeMessages.length === 0 ? (
                <div className="text-xs font-bold text-purple-900/60 text-center py-6">
                  ¡Saluda a la sala o envía un emote kawaii! ✨
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine = msg.senderId === myPlayerId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <span className="text-[9px] font-black text-purple-800 mb-0.5">
                        {msg.senderName} {msg.senderCode}
                      </span>
                      <div
                        style={{border: `2px solid ${THEME.outlineDark}`}}
                        className={`px-2.5 py-1.5 text-xs font-bold max-w-[82%] ${
                          isMine ? 'bg-pink-200' : 'bg-sky-100'
                        }`}>
                        {msg.emote && <span className="mr-1 text-base">{msg.emote}</span>}
                        <span>{msg.text}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Emotes Bar */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {KAWAII_EMOTES.map((em) => (
                <button
                  key={em.id}
                  title={em.label}
                  onClick={() => onSendChat(chatChannel, em.label, em.icon)}
                  style={PIXEL_BTN_STYLE}
                  className="min-w-[40px] min-h-[36px] bg-pink-100 hover:bg-pink-200 text-base cursor-pointer">
                  {em.icon}
                </button>
              ))}
            </div>

            {/* Text Input + Send */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendText();
                }}
                maxLength={120}
                placeholder="Escribe un mensaje pixelado..."
                className="flex-1 min-h-[42px] px-2.5 border-2 border-[#2A1135] bg-white text-xs font-bold outline-none"
              />
              <button
                onClick={handleSendText}
                style={PIXEL_BTN_STYLE}
                className="min-h-[42px] px-3.5 bg-pink-500 hover:bg-pink-400 text-white font-black text-xs cursor-pointer">
                Enviar
              </button>
            </div>
          </div>
        )}

        {tab === 'trades' && (
          <div className="space-y-3">
            {/* Propose new trade */}
            <div
              style={{border: `2px solid ${THEME.outlineDark}`}}
              className="bg-white p-2.5 space-y-2">
              <div className="text-xs font-black text-pink-700">
                🔄 Proponer Intercambio Bilateral
              </div>
              {otherRoomPlayers.length === 0 ? (
                <div className="text-[11px] font-bold text-purple-900/70">
                  Necesitas al menos 1 amigo conectado en tu sala online para intercambiar figuras.
                </div>
              ) : ownedFigIds.length === 0 ? (
                <div className="text-[11px] font-bold text-purple-900/70">
                  Guarda al menos una figura en tu inventario para ofrecerla en intercambio.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {otherRoomPlayers.map((p) => (
                      <button
                        key={p.playerId}
                        onClick={() => setTradeTargetId(p.playerId)}
                        style={PIXEL_BTN_STYLE}
                        className={`min-h-[36px] px-2.5 text-[11px] font-black cursor-pointer ${
                          tradeTargetId === p.playerId
                            ? 'bg-pink-500 text-white'
                            : 'bg-pink-50'
                        }`}>
                        Con: {p.name}
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] font-bold">
                    Elige tu figura a ofrecer:
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {ownedFigIds.slice(0, 18).map((fid) => {
                      const fig = FIGURES_BY_ID[fid];
                      if (!fig) return null;
                      const rm = RARITY_META[fig.rarity];
                      return (
                        <button
                          key={fid}
                          onClick={() => setSelectedOfferFigId(fid)}
                          style={{
                            border: `2px solid ${THEME.outlineDark}`,
                            backgroundColor:
                              selectedOfferFigId === fid ? rm.color : rm.bgTint,
                          }}
                          className="shrink-0 p-1.5 flex items-center gap-1.5 text-left cursor-pointer">
                          <div className="w-7 h-11 shrink-0 bg-white/85 border border-[#2A1135] flex items-center justify-center p-0.5">
                            <img
                              src={FIGURE_ASSETS_MANIFEST[fig.assetKey]}
                              alt={fig.name}
                              style={{
                                imageRendering: 'pixelated',
                                filter: getFigureCssFilter(fig, true),
                              }}
                              className="max-w-full max-h-full w-auto h-full object-contain"
                            />
                          </div>
                          <div className="leading-tight">
                            <div className="text-[10px] font-black whitespace-nowrap">
                              {rm.symbol} {fig.name}
                            </div>
                            <div className="text-[9px] font-bold text-purple-900 whitespace-nowrap">
                              {fig.species} · 💰{formatCoins(fig.basePrice)}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    disabled={!tradeTargetId || !selectedOfferFigId}
                    onClick={() => {
                      if (tradeTargetId && selectedOfferFigId) {
                        onProposeTrade(tradeTargetId, selectedOfferFigId);
                        setSelectedOfferFigId(null);
                      }
                    }}
                    style={PIXEL_BTN_STYLE}
                    className={`min-h-[42px] px-3 text-xs font-black cursor-pointer ${
                      tradeTargetId && selectedOfferFigId
                        ? 'bg-emerald-300 hover:bg-emerald-200'
                        : 'bg-zinc-200 opacity-60'
                    }`}>
                    Enviar Oferta de Trueque
                  </button>
                </>
              )}
            </div>

            {/* Active Trade Offers (Double Confirmation) */}
            <div className="space-y-2">
              <div className="text-xs font-black text-pink-700">
                📜 Ofertas Activas (Confirmación Doble Segura)
              </div>
              {trades.filter((t) => t.status === 'PENDING').length === 0 ? (
                <div className="text-xs font-bold text-purple-900/60 bg-white/70 p-3 border-2 border-[#2A1135]">
                  No hay intercambios pendientes en este momento.
                </div>
              ) : (
                trades
                  .filter((t) => t.status === 'PENDING')
                  .map((tr) => {
                    const isSender = tr.fromPlayerId === myPlayerId;
                    const isReceiver = tr.toPlayerId === myPlayerId;
                    if (!isSender && !isReceiver) return null;
                    const offered = FIGURES_BY_ID[tr.offeredFigureId];
                    const requested = tr.requestedFigureId
                      ? FIGURES_BY_ID[tr.requestedFigureId]
                      : null;
                    const myConfirmed = isSender
                      ? tr.fromConfirmed
                      : tr.toConfirmed;

                    return (
                      <div
                        key={tr.id}
                        style={{border: `2px solid ${THEME.outlineDark}`}}
                        className="bg-white p-2.5 space-y-2">
                        <div className="text-xs font-black">
                          {tr.fromName} ⇄ {tr.toName}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="p-2 bg-pink-50 border border-[#2A1135] flex items-center gap-2 min-w-0">
                            {offered && (
                              <div className="w-9 h-14 shrink-0 bg-white border border-[#2A1135] flex items-center justify-center p-0.5">
                                <img
                                  src={FIGURE_ASSETS_MANIFEST[offered.assetKey]}
                                  alt={offered.name}
                                  style={{
                                    imageRendering: 'pixelated',
                                    filter: getFigureCssFilter(offered, true),
                                  }}
                                  className="max-w-full max-h-full w-auto h-full object-contain"
                                />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[10px] truncate">
                                Ofrece {tr.fromName}:
                              </div>
                              {offered && (
                                <div className="font-black leading-tight">
                                  {RARITY_META[offered.rarity].symbol} {offered.name} (
                                  {RARITY_META[offered.rarity].label}, 💰
                                  {formatCoins(offered.basePrice)})
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="p-2 bg-sky-50 border border-[#2A1135] flex items-center gap-2 min-w-0">
                            {requested && (
                              <div className="w-9 h-14 shrink-0 bg-white border border-[#2A1135] flex items-center justify-center p-0.5">
                                <img
                                  src={FIGURE_ASSETS_MANIFEST[requested.assetKey]}
                                  alt={requested.name}
                                  style={{
                                    imageRendering: 'pixelated',
                                    filter: getFigureCssFilter(requested, true),
                                  }}
                                  className="max-w-full max-h-full w-auto h-full object-contain"
                                />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[10px] truncate">
                                A cambio ({tr.toName}):
                              </div>
                              {requested ? (
                                <div className="font-black leading-tight">
                                  {RARITY_META[requested.rarity].symbol} {requested.name} (
                                  {RARITY_META[requested.rarity].label}, 💰
                                  {formatCoins(requested.basePrice)})
                                </div>
                              ) : (
                                <div className="text-amber-700 font-bold">
                                  Esperando selección...
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {isReceiver && !requested && (
                          <div className="flex gap-1.5 overflow-x-auto pb-1">
                            {ownedFigIds.slice(0, 12).map((fid) => {
                              const f = FIGURES_BY_ID[fid];
                              if (!f) return null;
                              return (
                                <button
                                  key={fid}
                                  onClick={() => onSelectTradeReturnFigure(tr.id, fid)}
                                  style={PIXEL_BTN_STYLE}
                                  className="shrink-0 px-2 py-1 bg-amber-100 flex items-center gap-1.5 text-[10px] font-black cursor-pointer">
                                  <span className="w-6 h-9 bg-white border border-[#2A1135] flex items-center justify-center p-0.5 shrink-0">
                                    <img
                                      src={FIGURE_ASSETS_MANIFEST[f.assetKey]}
                                      alt={f.name}
                                      style={{
                                        imageRendering: 'pixelated',
                                        filter: getFigureCssFilter(f, true),
                                      }}
                                      className="max-w-full max-h-full w-auto h-full object-contain"
                                    />
                                  </span>
                                  <span>Dar: {f.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          <button
                            disabled={!requested || myConfirmed}
                            onClick={() => onConfirmTrade(tr.id)}
                            style={PIXEL_BTN_STYLE}
                            className={`min-h-[40px] flex-1 text-xs font-black cursor-pointer ${
                              myConfirmed
                                ? 'bg-emerald-200'
                                : requested
                                  ? 'bg-emerald-400 hover:bg-emerald-300'
                                  : 'bg-zinc-200 opacity-60'
                            }`}>
                            {myConfirmed
                              ? '✓ Confirmado (esperando amigo)'
                              : '✓ Confirmar Intercambio'}
                          </button>
                          <button
                            onClick={() => onCancelTrade(tr.id)}
                            style={PIXEL_BTN_STYLE}
                            className="min-h-[40px] px-3 bg-red-200 hover:bg-red-100 text-xs font-black cursor-pointer">
                            Cancelar
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 5. PROFILE CARD & PHOTO UPLOAD
// ==========================================

export function ProfilePanel({
  save,
  onClose,
  onChangeName,
  onUploadAvatar,
  onClearCustomAvatar,
}: {
  save: LocalPlayerSave;
  onClose: () => void;
  onChangeName: (name: string) => void;
  onUploadAvatar: (dataUrl: string) => void;
  onClearCustomAvatar: () => void;
}) {
  const [nameInput, setNameInput] = useState(save.playerName);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const frame =
    FRAME_ITEMS.find((f) => f.id === save.decor.frameId) || FRAME_ITEMS[0];
  const likesBonus = calcLikesBonusChancePct(save.likesReceived);
  const maestro = isMaestroOtaku(save);
  const fullTag = `${save.playerName} ${save.personalCode}`;

  const handleCopy = () => {
    try {
      navigator.clipboard?.writeText(fullTag);
    } catch {
      // ignore clipboard errors in sandbox
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 96;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const cctx = c.getContext('2d');
        if (!cctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        cctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        onUploadAvatar(c.toDataURL('image/jpeg', 0.8));
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      style={{
        ...PIXEL_BOX_STYLE,
        backgroundColor: frame.secondaryColor,
        borderColor: THEME.outlineDark,
      }}
      className="w-full max-w-lg mx-auto max-h-[76vh] overflow-y-auto p-3.5 text-[#2A1135] space-y-3 touch-auto">
      <div className="flex items-center justify-between border-b-2 border-[#2A1135]/20 pb-2">
        <div className="font-black text-sm">🎀 Tarjeta de Perfil Otaku</div>
        <button
          onClick={onClose}
          style={PIXEL_BTN_STYLE}
          className="min-w-[40px] min-h-[38px] bg-white hover:bg-pink-100 font-black text-xs cursor-pointer">
          ✕
        </button>
      </div>

      {/* Player Card Header */}
      <div
        style={{
          border: `3px solid ${frame.primaryColor}`,
          boxShadow: `0 0 0 2px ${THEME.outlineDark}`,
        }}
        className="bg-white p-3 flex flex-wrap items-center gap-3">
        <PixelAvatar
          avatarId={save.decor.avatarId}
          frameId={save.decor.frameId}
          customUrl={save.customAvatarDataUrl}
          size={68}
        />
        <div className="flex-1 min-w-[160px] space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-black text-base">{fullTag}</span>
            <button
              onClick={handleCopy}
              style={PIXEL_BTN_STYLE}
              className="min-h-[34px] px-2 bg-pink-200 hover:bg-pink-300 text-[10px] font-black cursor-pointer">
              {copied ? '✓ Copiado' : '📋 Copiar'}
            </button>
          </div>
          <div className="text-[11px] font-bold text-purple-900">
            {maestro ? '👑 Rango: MAESTRO OTAKU' : '✨ Coleccionista Pixel Art'}
          </div>
          <div className="flex flex-wrap gap-1.5 text-[10px] font-black">
            <span className="bg-pink-100 px-1.5 py-0.5 border border-[#2A1135]">
              📚 {save.discoveredIds.length}/100 Figuras
            </span>
            <span className="bg-rose-100 px-1.5 py-0.5 border border-[#2A1135]">
              ❤️ {save.likesReceived} Likes (+{likesBonus}% bono)
            </span>
          </div>
        </div>
      </div>

      {/* Edit Display Name */}
      <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-1.5">
        <div className="text-[11px] font-black">✏️ Cambiar Nombre</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={nameInput}
            maxLength={16}
            onChange={(e) => setNameInput(e.target.value)}
            className="flex-1 min-h-[40px] px-2.5 border-2 border-[#2A1135] bg-pink-50 text-xs font-bold outline-none"
          />
          <button
            onClick={() => onChangeName(nameInput.trim() || 'Jugador')}
            style={PIXEL_BTN_STYLE}
            className="min-h-[40px] px-3 bg-emerald-300 hover:bg-emerald-200 text-xs font-black cursor-pointer">
            Guardar
          </button>
        </div>
      </div>

      {/* Upload Profile Photo from Device Gallery */}
      <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-2">
        <div className="text-[11px] font-black">📷 Foto de Perfil (Galería)</div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            style={PIXEL_BTN_STYLE}
            className="min-h-[42px] px-3 bg-sky-200 hover:bg-sky-100 text-xs font-black cursor-pointer">
            📷 Subir Foto
          </button>
          {save.customAvatarDataUrl && (
            <button
              onClick={onClearCustomAvatar}
              style={PIXEL_BTN_STYLE}
              className="min-h-[42px] px-3 bg-pink-100 hover:bg-pink-200 text-xs font-black cursor-pointer">
              Usar Icono Pixel Art
            </button>
          )}
        </div>
      </div>

      {/* Profile Showcase (Vertical Collector Pedestals) */}
      {(() => {
        const showcaseIds =
          save.shelfFigureIds.length > 0
            ? save.shelfFigureIds
            : save.discoveredIds.slice(-4).reverse();
        const showcaseFigs = showcaseIds
          .map((id) => FIGURES_BY_ID[id])
          .filter((f): f is AnimeFigure => Boolean(f))
          .slice(0, 5);
        return (
          <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-1.5">
            <div className="text-[11px] font-black text-pink-700">
              ✨ Vitrina Destacada ({showcaseFigs.length})
            </div>
            {showcaseFigs.length === 0 ? (
              <div className="text-[10px] font-bold text-purple-900/70">
                Abre cajas y exhibe tus figuras favoritas en la estantería para lucirlas aquí.
              </div>
            ) : (
              <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
                {showcaseFigs.map((fig) => {
                  const rm = RARITY_META[fig.rarity];
                  return (
                    <div
                      key={fig.id}
                      style={{
                        border: `2px solid ${THEME.outlineDark}`,
                        background: `linear-gradient(180deg, #FFFFFF 0%, ${rm.bgTint} 100%)`,
                      }}
                      className="w-20 shrink-0 p-1 flex flex-col items-center gap-1">
                      <div
                        style={{
                          borderBottom: `2px solid ${fig.pedestalAccent}`,
                        }}
                        className="w-14 h-20 flex items-center justify-center p-0.5">
                        <img
                          src={FIGURE_ASSETS_MANIFEST[fig.assetKey]}
                          alt={fig.name}
                          style={{
                            imageRendering: 'pixelated',
                            filter: getFigureCssFilter(fig, true),
                          }}
                          className="max-w-full max-h-full w-auto h-full object-contain"
                        />
                      </div>
                      <div className="w-full text-center text-[9px] font-black truncate">
                        {rm.symbol} {fig.name}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Mastery Progress */}
      <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-1.5 text-[11px] font-bold">
        <div className="font-black text-pink-700">🏆 Progreso de Victoria</div>
        <div>• Catálogo Único: {save.discoveredIds.length} / 100 figuras</div>
        <div>
          • Caja Mítica:{' '}
          {save.upgrades.unlockedBoxes.includes('mythic')
            ? '✓ Desbloqueada'
            : 'Bloqueada'}
        </div>
        <div>
          • Monedas Acumuladas: {formatCoins(save.totalEarned)} / 1.00M
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 6. SETTINGS MODAL (⚙️) + CLOUD SAVE ACCOUNT & RESET PROGRESS
// ==========================================

export function PixelCloudStarIcon({size = 24}: {size?: number}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.8)}
      viewBox="0 0 20 16"
      aria-hidden="true"
      style={{imageRendering: 'pixelated'}}
      className="shrink-0">
      {/* Pixel cloud outline (#2A1135) */}
      <rect x="6" y="2" width="6" height="1" fill="#2A1135" />
      <rect x="4" y="3" width="2" height="1" fill="#2A1135" />
      <rect x="12" y="3" width="2" height="1" fill="#2A1135" />
      <rect x="2" y="5" width="2" height="1" fill="#2A1135" />
      <rect x="14" y="5" width="3" height="1" fill="#2A1135" />
      <rect x="1" y="6" width="1" height="5" fill="#2A1135" />
      <rect x="17" y="6" width="1" height="5" fill="#2A1135" />
      <rect x="2" y="11" width="15" height="1" fill="#2A1135" />
      {/* Fluffy cloud body (#FFF5F9 + pastel sky shading #38BDF8 + lavender highlight #A78BFA) */}
      <rect x="6" y="3" width="6" height="2" fill="#FFF5F9" />
      <rect x="4" y="4" width="10" height="2" fill="#FFF5F9" />
      <rect x="2" y="6" width="15" height="3" fill="#FFF5F9" />
      <rect x="2" y="9" width="15" height="2" fill="#38BDF8" />
      <rect x="3" y="9" width="13" height="1" fill="#BAE6FD" />
      {/* Kawaii twinkling star on cloud (#F472B6 & #A78BFA) */}
      <rect x="14" y="1" width="2" height="2" fill="#F472B6" />
      <rect x="13" y="2" width="1" height="1" fill="#A78BFA" />
      <rect x="16" y="2" width="1" height="1" fill="#A78BFA" />
      <rect x="14" y="0" width="2" height="1" fill="#FDE68A" />
      {/* Tiny kawaii smile eyes on cloud */}
      <rect x="7" y="7" width="1" height="1" fill="#2A1135" />
      <rect x="11" y="7" width="1" height="1" fill="#2A1135" />
      <rect x="6" y="8" width="1" height="1" fill="#F472B6" />
      <rect x="12" y="8" width="1" height="1" fill="#F472B6" />
    </svg>
  );
}

function CloudBackupCodeDrawer({
  save,
  onImportBackupCode,
}: {
  save: LocalPlayerSave;
  onImportBackupCode?: (code: string) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCopyBackup = () => {
    const code = exportSaveBackupCode(save);
    try {
      navigator.clipboard?.writeText(code);
    } catch {
      // ignore clipboard errors in sandbox
    }
    setCopied(true);
    setFeedback('✓ Código de respaldo copiado al portapapeles.');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleImport = () => {
    if (!onImportBackupCode || !importInput.trim()) return;
    const ok = onImportBackupCode(importInput.trim());
    if (ok) {
      setImportInput('');
      setFeedback('✓ ¡Respaldo en la Nube restaurado!');
    } else {
      setFeedback('⚠️ Código de respaldo inválido. Verifica el texto NK1-.');
    }
  };

  return (
    <div className="pt-1 border-t border-[#2A1135]/15 space-y-1.5">
      <button
        type="button"
        data-testid="cloud-backup-toggle"
        onClick={() => setOpen((v) => !v)}
        style={PIXEL_BTN_STYLE}
        className="w-full min-h-[38px] px-2.5 py-1 bg-[#FFF5F9] hover:bg-purple-100 text-[#2A1135] text-[11px] font-black flex items-center justify-between gap-2 cursor-pointer">
        <span>🔑 Exportar / Importar Respaldo</span>
        <span>{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div
          style={{border: `2px solid ${THEME.outlineDark}`}}
          className="bg-white p-2 space-y-2">
          <button
            type="button"
            data-testid="cloud-export-button"
            onClick={handleCopyBackup}
            style={PIXEL_BTN_STYLE}
            className="w-full min-h-[40px] px-2.5 py-1 bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#2A1135] text-[11px] font-black cursor-pointer">
            {copied ? '✓ ¡Respaldo Copiado!' : '📋 Copiar Código de Respaldo'}
          </button>

          {onImportBackupCode && (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                aria-label="Código de Respaldo en la Nube"
                value={importInput}
                onChange={(e) => setImportInput(e.target.value)}
                placeholder="Pegar código NK1-..."
                className="flex-1 min-w-0 min-h-[40px] px-2 border-2 border-[#2A1135] bg-[#FFF5F9] text-[11px] font-bold text-[#2A1135] outline-none"
              />
              <button
                type="button"
                data-testid="cloud-import-button"
                disabled={!importInput.trim()}
                onClick={handleImport}
                style={PIXEL_BTN_STYLE}
                className={`min-h-[40px] px-2.5 text-[11px] font-black shrink-0 cursor-pointer ${
                  importInput.trim()
                    ? 'bg-[#38BDF8] hover:bg-sky-300 text-[#2A1135]'
                    : 'bg-zinc-200 text-zinc-500 cursor-not-allowed'
                }`}>
                Restaurar
              </button>
            </div>
          )}

          {feedback && (
            <div className="text-[10px] font-black text-purple-900">
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SettingsModal({
  settings,
  onChange,
  onClose,
  onReturnToMenu,
  save,
  cloudAccount,
  cloudHandleDraft,
  onCloudHandleDraftChange,
  onConnectCloud,
  onDisconnectCloud,
  onSyncCloudNow,
  onImportBackupCode,
  confirmResetOpen = false,
  onOpenResetConfirm,
  onCancelResetConfirm,
  onConfirmResetProgress,
}: {
  settings: PlayerSettings;
  onChange: (next: PlayerSettings) => void;
  onClose: () => void;
  onReturnToMenu?: () => void;
  save?: LocalPlayerSave;
  cloudAccount?: CloudAccountState;
  cloudHandleDraft?: string;
  onCloudHandleDraftChange?: (val: string) => void;
  onConnectCloud?: (handle: string) => void;
  onDisconnectCloud?: () => void;
  onSyncCloudNow?: () => void;
  onImportBackupCode?: (code: string) => boolean;
  confirmResetOpen?: boolean;
  onOpenResetConfirm?: () => void;
  onCancelResetConfirm?: () => void;
  onConfirmResetProgress?: () => void;
}) {
  const effectiveCloud: CloudAccountState = cloudAccount ||
    save?.cloudAccount || {
      connected: false,
      accountHandle: '',
      lastSyncedAt: null,
      syncCount: 0,
    };
  const defaultHandle = normalizeCloudHandle(
    effectiveCloud.accountHandle || '',
    save?.playerName || 'Jugador',
    save?.personalCode || '#1234',
  );
  const currentHandleInput =
    cloudHandleDraft !== undefined && cloudHandleDraft !== ''
      ? cloudHandleDraft
      : defaultHandle;

  return (
    <div
      data-testid="settings-modal"
      style={{
        paddingTop: 'max(18px, calc(env(safe-area-inset-top, 0px) + 14px))',
        paddingBottom: 'max(18px, calc(env(safe-area-inset-bottom, 0px) + 14px))',
        paddingLeft: 'max(18px, calc(env(safe-area-inset-left, 0px) + 14px))',
        paddingRight: 'max(18px, calc(env(safe-area-inset-right, 0px) + 14px))',
      }}
      className="fixed inset-0 z-50 bg-black/65 overflow-y-auto touch-auto">
      <div className="min-h-full w-full flex flex-col items-center">
        <div
          style={{...PIXEL_BOX_STYLE, backgroundColor: THEME.panelBg}}
          className="m-auto w-full max-w-md max-h-[calc(100dvh-36px)] overflow-y-auto p-3.5 sm:p-4 [@media(max-height:450px)]:p-2.5 text-[#2A1135] space-y-2.5 [@media(max-height:450px)]:space-y-2">
          <div className="flex items-center justify-between border-b-2 border-[#2A1135]/20 pb-2">
            <h3
              style={{fontFamily: THEME.fontFamily}}
              className="font-black text-sm text-pink-700">
              ⚙️ AJUSTES
            </h3>
            <button
              type="button"
              aria-label="Cerrar Ajustes"
              onClick={onClose}
              style={PIXEL_BTN_STYLE}
              className="min-w-[44px] min-h-[44px] bg-white hover:bg-pink-100 font-black text-xs cursor-pointer">
              ✕
            </button>
          </div>

          {/* Music Volume Slider */}
          <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-1">
            <div className="flex justify-between text-xs font-black">
              <span>🎵 Volumen de Música</span>
              <span>{Math.round(settings.musicVolume * 100)}%</span>
            </div>
            <input
              aria-label="Volumen de Música"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) =>
                onChange({...settings, musicVolume: Number(e.target.value)})
              }
              className="w-full accent-pink-500 cursor-pointer"
            />
          </div>

          {/* SFX / Environment Volume Slider */}
          <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-1">
            <div className="flex justify-between text-xs font-black">
              <span>🔊 Volumen de Entorno / SFX</span>
              <span>{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              aria-label="Volumen de Entorno / SFX"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) =>
                onChange({...settings, sfxVolume: Number(e.target.value)})
              }
              className="w-full accent-pink-500 cursor-pointer"
            />
          </div>

          {/* Graphics Quality */}
          <div className="bg-white p-2.5 border-2 border-[#2A1135] space-y-1.5">
            <div className="text-xs font-black">✨ Calidad Gráfica</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['low', 'Bajo'],
                  ['medium', 'Medio'],
                  ['high', 'Alto'],
                ] as const
              ).map(([q, label]) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChange({...settings, graphicsQuality: q})}
                  style={PIXEL_BTN_STYLE}
                  className={`min-h-[42px] text-xs font-black cursor-pointer ${
                    settings.graphicsQuality === q
                      ? 'bg-pink-500 text-white'
                      : 'bg-pink-50'
                  }`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Camera Shake Toggle */}
          <div className="bg-white p-2.5 border-2 border-[#2A1135] flex items-center justify-between gap-2">
            <span className="text-xs font-black">📷 Sacudidas de Cámara</span>
            <button
              type="button"
              onClick={() =>
                onChange({...settings, screenShake: !settings.screenShake})
              }
              style={PIXEL_BTN_STYLE}
              className={`min-h-[40px] px-3 text-xs font-black cursor-pointer ${
                settings.screenShake ? 'bg-emerald-300' : 'bg-zinc-200'
              }`}>
              {settings.screenShake ? 'Activadas' : 'Desactivadas'}
            </button>
          </div>

          {/* CLOUD SAVE ACCOUNT SECTION ("Guardado en la Nube" / Nube Kawaii) */}
          <div
            data-testid="cloud-save-section"
            style={{
              border: `2px solid ${THEME.outlineDark}`,
              boxShadow: THEME.pixelShadowSm,
              background:
                'linear-gradient(180deg, #FFF5F9 0%, #EDE9FE 55%, #E0F2FE 100%)',
            }}
            className="p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <PixelCloudStarIcon size={24} />
                <div className="min-w-0 leading-tight">
                  <div
                    style={{fontFamily: THEME.fontFamily}}
                    className="text-[11px] font-black uppercase text-[#2A1135] truncate">
                    ☁️ Guardado en la Nube
                  </div>
                  <div className="text-[10px] font-bold text-purple-900/80 truncate">
                    Respaldo en la Nube · Partida única
                  </div>
                </div>
              </div>
              <span
                data-testid="cloud-status-badge"
                style={{border: `1.5px solid ${THEME.outlineDark}`}}
                className={`px-1.5 py-0.5 text-[10px] font-black shrink-0 ${
                  effectiveCloud.connected
                    ? 'bg-[#38BDF8] text-[#2A1135]'
                    : 'bg-[#FFF5F9] text-purple-900'
                }`}>
                {effectiveCloud.connected ? '● Conectada' : '○ Sin conectar'}
              </span>
            </div>

            {effectiveCloud.connected ? (
              <div className="space-y-2">
                <div
                  style={{border: `1.5px solid ${THEME.outlineDark}`}}
                  className="bg-white/90 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                  <span className="font-black text-[#2A1135] truncate">
                    ☁️ {effectiveCloud.accountHandle}
                  </span>
                  <span className="text-[10px] font-bold text-purple-900 whitespace-nowrap">
                    Guardado: {formatCloudSyncTime(effectiveCloud.lastSyncedAt)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="cloud-sync-button"
                    onClick={() => onSyncCloudNow?.()}
                    style={{
                      ...PIXEL_BTN_STYLE,
                      background:
                        'linear-gradient(180deg, #7DD3FC 0%, #38BDF8 100%)',
                    }}
                    className="min-h-[44px] px-2 py-1 text-[#2A1135] text-[11px] font-black cursor-pointer active:translate-y-0.5">
                    ☁️ Sincronizar Ahora
                  </button>
                  <button
                    type="button"
                    data-testid="cloud-disconnect-button"
                    onClick={() => onDisconnectCloud?.()}
                    style={PIXEL_BTN_STYLE}
                    className="min-h-[44px] px-2 py-1 bg-[#FFF5F9] hover:bg-purple-100 text-[#2A1135] text-[11px] font-black cursor-pointer active:translate-y-0.5">
                    Desconectar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <input
                  type="text"
                  aria-label="Usuario de Cuenta en la Nube"
                  data-testid="cloud-handle-input"
                  value={currentHandleInput}
                  maxLength={28}
                  onChange={(e) => onCloudHandleDraftChange?.(e.target.value)}
                  placeholder="TuCuenta#1234"
                  className="w-full min-h-[40px] px-2.5 border-2 border-[#2A1135] bg-white text-xs font-bold text-[#2A1135] outline-none"
                />
                <button
                  type="button"
                  data-testid="cloud-connect-button"
                  onClick={() => onConnectCloud?.(currentHandleInput)}
                  style={{
                    ...PIXEL_BTN_STYLE,
                    background:
                      'linear-gradient(90deg, #A78BFA 0%, #38BDF8 55%, #F472B6 100%)',
                  }}
                  className="w-full min-h-[46px] px-3 py-1.5 text-[#2A1135] text-xs font-black cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-1.5">
                  <span>☁️</span>
                  <span>Conectar Cuenta en la Nube</span>
                </button>
              </div>
            )}

            {save && (
              <CloudBackupCodeDrawer
                save={save}
                onImportBackupCode={onImportBackupCode}
              />
            )}
          </div>

          {/* RESET SINGLE-SAVE PROGRESS ("Borrar Progreso" with Two-Step Confirmation) */}
          <div
            data-testid="reset-progress-section"
            style={{
              border: `2px solid ${THEME.outlineDark}`,
              boxShadow: THEME.pixelShadowSm,
            }}
            className="bg-rose-50 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-rose-800">
                🗑️ Reiniciar Partida
              </span>
              <span className="text-[10px] font-bold text-rose-900/75">
                Partida única
              </span>
            </div>

            {!confirmResetOpen ? (
              <button
                type="button"
                data-testid="reset-progress-button"
                onClick={() => onOpenResetConfirm?.()}
                style={PIXEL_BTN_STYLE}
                className="w-full min-h-[46px] px-3 py-2 bg-rose-500 hover:bg-rose-400 text-white text-xs font-black uppercase tracking-wide cursor-pointer active:translate-y-0.5 flex items-center justify-center gap-1.5">
                <span>🗑️</span>
                <span>Borrar Progreso</span>
              </button>
            ) : (
              <div
                data-testid="reset-confirm-dialog"
                style={{border: `2px solid ${THEME.outlineDark}`}}
                className="bg-white p-2.5 space-y-2">
                <div className="text-[11px] font-black text-rose-700">
                  ⚠️ ¿Borrar todo tu progreso?
                </div>
                <p className="text-[10px] font-bold text-[#2A1135] leading-snug">
                  Se eliminarán tus monedas, figuras coleccionadas (0/100),
                  mejoras, decoraciones, mascotas desbloqueadas y el respaldo de
                  tu Cuenta en la Nube. Tus ajustes de audio/gráficos y código{' '}
                  {save?.personalCode || '#1234'} se mantendrán.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="reset-cancel-button"
                    onClick={() => onCancelResetConfirm?.()}
                    style={PIXEL_BTN_STYLE}
                    className="min-h-[46px] px-2 py-1.5 bg-white hover:bg-pink-100 text-[#2A1135] text-xs font-black cursor-pointer">
                    Cancelar
                  </button>
                  <button
                    type="button"
                    data-testid="reset-confirm-button"
                    onClick={() => onConfirmResetProgress?.()}
                    style={PIXEL_BTN_STYLE}
                    className="min-h-[46px] px-2 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs font-black cursor-pointer">
                    Sí, Borrar Todo
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* In-Game Only: Return to Start Menu */}
          {onReturnToMenu && (
            <button
              type="button"
              data-testid="return-to-menu-button"
              onClick={onReturnToMenu}
              style={{
                ...PIXEL_BTN_STYLE,
                fontFamily: THEME.fontFamily,
              }}
              className="w-full min-h-[48px] px-3 py-2 bg-rose-300 hover:bg-rose-200 text-[#2A1135] text-xs font-black uppercase tracking-wide cursor-pointer transition-transform active:translate-y-0.5 flex items-center justify-center gap-2">
              <span>🏠</span>
              <span>Volver al Menú</span>
            </button>
          )}

          {/* Haptics Disabled Notice */}
          <div className="text-[10px] font-bold text-purple-900/75 text-center">
            Vibración háptica: Desactivada por defecto (0 vibraciones táctiles).
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 7. CLEAN KAWAII PIXEL-ART START MENU
// ==========================================

export function StartMenuOverlay({
  save,
  kickedNotice,
  onDismissKickedNotice,
  statusBanner,
  onDismissStatusBanner,
  onPlay,
  onPlayWithFriends,
  onOpenProfile,
  onOpenSettings,
}: {
  save: LocalPlayerSave;
  kickedNotice?: string | null;
  onDismissKickedNotice?: () => void;
  statusBanner?: string | null;
  onDismissStatusBanner?: () => void;
  onPlay: () => void;
  onPlayWithFriends?: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}) {
  const hasProgress = hasSaveProgress(save);

  return (
    <div
      data-testid="start-menu"
      style={{
        paddingTop: 'max(22px, calc(env(safe-area-inset-top, 0px) + 18px))',
        paddingBottom: 'max(28px, calc(env(safe-area-inset-bottom, 0px) + 22px))',
        paddingLeft: 'max(24px, calc(env(safe-area-inset-left, 0px) + 20px))',
        paddingRight: 'max(24px, calc(env(safe-area-inset-right, 0px) + 20px))',
      }}
      className="absolute inset-0 z-30 flex flex-col justify-between pointer-events-none select-none">
      {/* Top Bar: Separate Profile Button (Top-Left) + Settings Button (Top-Right) */}
      <div className="w-full max-w-5xl mx-auto flex items-start justify-between gap-3 pointer-events-auto">
        <button
          type="button"
          data-testid="start-profile-button"
          aria-label="Abrir Perfil"
          onClick={onOpenProfile}
          style={{
            ...PIXEL_BOX_STYLE,
            backgroundColor: THEME.panelBg,
          }}
          className="min-h-[48px] px-3 py-1.5 flex items-center gap-2 hover:bg-pink-100 cursor-pointer transition-transform active:translate-y-0.5 max-w-[64vw]">
          <PixelAvatar
            avatarId={save.decor.avatarId}
            frameId={save.decor.frameId}
            customUrl={save.customAvatarDataUrl}
            size={34}
          />
          <div className="text-left min-w-0 leading-tight">
            <div className="text-[10px] font-black uppercase text-pink-600">
              🎀 Perfil
            </div>
            <div className="text-xs font-black text-[#2A1135] truncate">
              {save.playerName}{' '}
              <span className="font-mono text-purple-800">
                {save.personalCode}
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          data-testid="start-settings-button"
          aria-label="Ajustes"
          onClick={onOpenSettings}
          style={{
            ...PIXEL_BOX_STYLE,
            backgroundColor: THEME.panelBg,
          }}
          className="min-w-[48px] min-h-[48px] px-3.5 py-1.5 flex items-center justify-center gap-1.5 hover:bg-pink-100 text-[#2A1135] text-xs font-black cursor-pointer transition-transform active:translate-y-0.5 shrink-0">
          <span className="text-base leading-none">⚙️</span>
          <span className="max-[420px]:hidden">Ajustes</span>
        </button>
      </div>

      {/* Upper-Center Rich 16-bit Anime Boutique Title Plaque */}
      <div className="flex flex-col items-center text-center mt-1 [@media(max-height:450px)]:mt-0 px-2">
        <div
          style={{
            border: `3px solid ${THEME.outlineDark}`,
            boxShadow:
              'inset 3px 3px 0px rgba(255,255,255,0.95), inset -3px -3px 0px rgba(219,39,119,0.28), 5px 5px 0px #2A1135',
            background:
              'linear-gradient(180deg, rgba(255,250,253,0.96) 0%, rgba(253,228,242,0.95) 100%)',
          }}
          className="relative px-4 py-2 sm:px-6 sm:py-3 [@media(max-height:450px)]:px-4 [@media(max-height:450px)]:py-1.5 max-w-[90vw]">
          {/* Decorative pixel gold corner studs */}
          <span
            aria-hidden="true"
            className="absolute top-1 left-1 w-2 h-2 bg-amber-300 border border-[#2A1135]"
          />
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 w-2 h-2 bg-amber-300 border border-[#2A1135]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-1 left-1 w-2 h-2 bg-amber-300 border border-[#2A1135]"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-1 right-1 w-2 h-2 bg-amber-300 border border-[#2A1135]"
          />

          <div className="flex items-center justify-center gap-2 sm:gap-3">
            <img
              src={BOX_ASSETS_MANIFEST.mythic}
              alt=""
              aria-hidden="true"
              style={{
                imageRendering: 'pixelated',
                animation: 'kawaiiFloat 2.4s ease-in-out infinite',
              }}
              className="w-7 h-7 sm:w-9 sm:h-9 object-contain shrink-0 max-[420px]:hidden [@media(max-height:450px)]:hidden"
            />
            <h1
              style={{
                fontFamily: THEME.fontFamily,
                textShadow: '2px 2px 0px #FBCFE8, 3px 3px 0px rgba(42,17,53,0.2)',
              }}
              className="text-lg sm:text-3xl [@media(max-height:450px)]:text-base font-black uppercase tracking-tight text-pink-600 leading-tight">
              ✦ Sell the Anime Figures ✦
            </h1>
            <img
              src={BOX_ASSETS_MANIFEST.legendary}
              alt=""
              aria-hidden="true"
              style={{
                imageRendering: 'pixelated',
                animation: 'kawaiiFloat 2.4s ease-in-out 0.6s infinite',
              }}
              className="w-10 h-6 sm:w-12 sm:h-7 object-contain shrink-0 max-[420px]:hidden [@media(max-height:450px)]:hidden"
            />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-[10px] sm:text-xs font-black text-purple-900 [@media(max-height:450px)]:hidden">
            <span
              style={PIXEL_BTN_STYLE}
              className="px-2 py-0.5 bg-pink-200">
              📚 {save.discoveredIds.length}/100 Figuras
            </span>
            <span
              style={PIXEL_BTN_STYLE}
              className="px-2 py-0.5 bg-amber-200">
              💰 {formatCoins(save.coins)}
            </span>
            {save.cloudAccount?.connected && (
              <span
                data-testid="start-cloud-badge"
                style={PIXEL_BTN_STYLE}
                className="px-2 py-0.5 bg-[#E0F2FE] text-[#2A1135]">
                ☁️ Nube
              </span>
            )}
          </div>
        </div>

        {/* Crisp confirmation banner (e.g., after "Borrar Progreso") */}
        {statusBanner && (
          <div
            data-testid="start-status-banner"
            style={PIXEL_BTN_STYLE}
            className="mt-2 max-w-md bg-[#E0F2FE] px-3 py-1.5 text-xs font-black text-[#2A1135] flex items-center gap-2 pointer-events-auto">
            <span>✨ {statusBanner}</span>
            {onDismissStatusBanner && (
              <button
                type="button"
                aria-label="Cerrar aviso"
                onClick={onDismissStatusBanner}
                style={PIXEL_BTN_STYLE}
                className="min-w-[28px] min-h-[28px] bg-white text-xs font-black shrink-0 cursor-pointer">
                ✕
              </button>
            )}
          </div>
        )}

        {/* Polite notice if returned after host closed a friend's room slot */}
        {kickedNotice && (
          <div
            style={PIXEL_BTN_STYLE}
            className="mt-2 max-w-md bg-rose-100 px-3 py-1.5 text-[11px] font-bold text-rose-950 flex items-center gap-2 pointer-events-auto">
            <span>💌 {kickedNotice}</span>
            {onDismissKickedNotice && (
              <button
                type="button"
                onClick={onDismissKickedNotice}
                style={PIXEL_BTN_STYLE}
                className="min-w-[28px] min-h-[28px] bg-white text-xs font-black shrink-0 cursor-pointer">
                ✕
              </button>
            )}
          </div>
        )}
      </div>

      {/* Center Open Spacer: unobstructed view of the cozy pink otaku bedroom */}
      <div className="flex-1 min-h-[16px]" />

      {/* Bottom-Center: Big Chunky Kawaii Pixel-Art "PLAY" Button (Solo Instant) + Optional Friends Shortcut */}
      <div className="w-full flex flex-col sm:flex-row [@media(max-height:450px)]:flex-row items-center justify-center gap-2.5 pointer-events-auto pb-1">
        <button
          type="button"
          data-testid="start-button"
          onClick={onPlay}
          style={{
            fontFamily: THEME.fontFamily,
            border: `4px solid ${THEME.outlineDark}`,
            boxShadow:
              'inset 3px 3px 0px rgba(255,255,255,0.55), inset -3px -4px 0px rgba(131,24,67,0.55), 5px 5px 0px #2A1135',
            background:
              'linear-gradient(180deg, #F9A8D4 0%, #EC4899 35%, #DB2777 100%)',
            textShadow: '2px 2px 0px #2A1135',
          }}
          className="relative min-w-[220px] sm:min-w-[252px] min-h-[58px] sm:min-h-[66px] px-7 py-2 text-white cursor-pointer transition-transform hover:brightness-105 active:translate-y-1 flex flex-col items-center justify-center leading-none">
          <span
            aria-hidden="true"
            className="absolute inset-x-2 top-1 h-1.5 bg-white/45 pointer-events-none"
          />
          <span className="text-xl sm:text-2xl font-black uppercase tracking-widest flex items-center gap-3">
            <span>▶</span>
            <span>PLAY</span>
          </span>
          <span
            data-testid="play-mode-label"
            style={{
              fontFamily: THEME.bodyFontFamily,
              textShadow: 'none',
            }}
            className="mt-1 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider bg-[#2A1135]/40 border border-white/60 text-[#FFF5F9]">
            {hasProgress ? 'Continuar' : 'Nueva Partida'}
          </span>
        </button>

        {onPlayWithFriends && (
          <button
            type="button"
            data-testid="start-friends-button"
            onClick={onPlayWithFriends}
            style={{
              ...PIXEL_BOX_STYLE,
              background:
                'linear-gradient(180deg, #FFF5F9 0%, #E0F2FE 65%, #BAE6FD 100%)',
            }}
            className="min-h-[48px] px-4 py-2 text-[#2A1135] text-xs font-black uppercase tracking-wide cursor-pointer transition-transform hover:brightness-105 active:translate-y-0.5 flex items-center justify-center gap-1.5 whitespace-nowrap">
            <span>🌐</span>
            <span>Jugar con Amigos</span>
          </button>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 8. IN-GAME FIXED EXPANDABLE LEFT SOCIAL / ONLINE DOCK
// ==========================================

export function InGameSocialDock({
  expanded,
  onToggle,
  onSelectSection,
  friendsCount,
  roomCode,
  activePlayersCount,
  enabledSlotsCount,
  unreadChatCount,
  pendingTradesCount,
}: {
  expanded: boolean;
  onToggle: () => void;
  onSelectSection: (section: SocialSection) => void;
  friendsCount: number;
  roomCode: string;
  activePlayersCount: number;
  enabledSlotsCount: number;
  unreadChatCount: number;
  pendingTradesCount: number;
}) {
  const totalBadge = unreadChatCount + pendingTradesCount;

  return (
    <div
      data-testid="in-game-social-dock"
      style={{
        left: 'max(18px, calc(env(safe-area-inset-left, 0px) + 16px))',
        top: '14px',
      }}
      className="absolute z-[35] flex flex-col items-start gap-2 pointer-events-auto max-h-[calc(100%-28px)]">
      {/* Single Fixed Expandable / Collapsible Pixel-Art Side Button */}
      <button
        type="button"
        data-testid="social-dock-toggle"
        aria-expanded={expanded}
        aria-label={expanded ? 'Contraer menú de Amigos y Sala Online' : 'Abrir menú de Amigos y Sala Online'}
        onClick={onToggle}
        style={{
          ...PIXEL_BTN_STYLE,
          fontFamily: THEME.bodyFontFamily,
        }}
        className={`relative min-w-[48px] min-h-[48px] px-3 py-1.5 flex items-center gap-1.5 text-xs font-black cursor-pointer transition-transform active:scale-95 ${
          expanded
            ? 'bg-pink-500 text-white'
            : 'bg-[#FFF0F6]/95 hover:bg-pink-100 text-[#2A1135]'
        }`}>
        <span className="text-base leading-none">👯</span>
        <div className="flex flex-col items-start leading-none max-[420px]:hidden">
          <span className="text-[10px] font-black uppercase">Social</span>
          <span
            className={`text-[9px] font-bold mt-0.5 ${
              expanded ? 'text-pink-100' : 'text-emerald-700'
            }`}>
            ● {activePlayersCount}/{enabledSlotsCount}
          </span>
        </div>
        <span className="text-[11px] font-black leading-none">
          {expanded ? '◂' : '▸'}
        </span>

        {totalBadge > 0 && (
          <span
            data-testid="social-unread-badge"
            className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.5 border-2 border-[#2A1135] leading-none">
            {totalBadge}
          </span>
        )}
      </button>

      {/* Expandable Pixel-Art Quick Drawer */}
      {expanded && (
        <div
          data-testid="social-dock-menu"
          style={{
            ...PIXEL_BOX_STYLE,
            backgroundColor: 'rgba(255, 240, 246, 0.97)',
          }}
          className="w-[216px] max-w-[calc(100vw-44px)] p-2 space-y-1.5 overflow-y-auto touch-auto">
          <div className="flex items-center justify-between px-1 pb-1 border-b-2 border-[#2A1135]/15">
            <span
              style={{fontFamily: THEME.fontFamily}}
              className="text-[10px] font-black uppercase text-pink-700">
              🌐 Social · #{roomCode}
            </span>
            <span className="text-[10px] font-black text-emerald-700">
              {activePlayersCount}/{enabledSlotsCount}
            </span>
          </div>

          <button
            type="button"
            data-testid="social-btn-friends"
            onClick={() => onSelectSection('friends')}
            style={PIXEL_BTN_STYLE}
            className="w-full min-h-[42px] px-2.5 py-1.5 bg-white hover:bg-pink-100 text-[#2A1135] text-xs font-black flex items-center justify-between gap-2 cursor-pointer active:translate-y-0.5">
            <span>👯 Lista de Amigos</span>
            <span className="px-1.5 py-0.5 bg-pink-200 border border-[#2A1135] text-[10px]">
              {friendsCount}
            </span>
          </button>

          <button
            type="button"
            data-testid="social-btn-add"
            onClick={() => onSelectSection('add')}
            style={PIXEL_BTN_STYLE}
            className="w-full min-h-[42px] px-2.5 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-[#2A1135] text-xs font-black flex items-center justify-between gap-2 cursor-pointer active:translate-y-0.5">
            <span>➕ Agregar Amigo</span>
            <span className="text-[10px] text-emerald-800">#1234</span>
          </button>

          <button
            type="button"
            data-testid="social-btn-room"
            onClick={() => onSelectSection('room')}
            style={PIXEL_BTN_STYLE}
            className="w-full min-h-[42px] px-2.5 py-1.5 bg-sky-100 hover:bg-sky-200 text-[#2A1135] text-xs font-black flex items-center justify-between gap-2 cursor-pointer active:translate-y-0.5">
            <span>🌐 Sala Online / Unirse</span>
            <span className="text-[10px] text-sky-900">J1-J3</span>
          </button>

          <button
            type="button"
            data-testid="social-btn-chat"
            onClick={() => onSelectSection('chat')}
            style={PIXEL_BTN_STYLE}
            className="w-full min-h-[42px] px-2.5 py-1.5 bg-purple-100 hover:bg-purple-200 text-[#2A1135] text-xs font-black flex items-center justify-between gap-2 cursor-pointer active:translate-y-0.5">
            <span>💬 Chat Pixelado</span>
            {unreadChatCount > 0 ? (
              <span className="px-1.5 py-0.5 bg-rose-500 text-white border border-[#2A1135] text-[10px]">
                {unreadChatCount}
              </span>
            ) : (
              <span className="text-[10px] text-purple-900">Emotes</span>
            )}
          </button>

          {pendingTradesCount > 0 && (
            <button
              type="button"
              data-testid="social-btn-trades"
              onClick={() => onSelectSection('trades')}
              style={PIXEL_BTN_STYLE}
              className="w-full min-h-[40px] px-2.5 py-1 bg-amber-200 hover:bg-amber-100 text-[#2A1135] text-xs font-black flex items-center justify-between gap-2 cursor-pointer animate-pulse">
              <span>🔄 Trueques Activos</span>
              <span className="px-1.5 py-0.5 bg-white border border-[#2A1135] text-[10px]">
                {pendingTradesCount}
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
