import {getConfig, THEME} from './constants';
import {
  BOX_ASSET_KEY_BY_TYPE,
  BOX_META,
  BoxType,
  DESK_STYLE_ITEMS,
  FIGURES_BY_ID,
  FigureAssetKey,
  getBoxAssetAspectRatio,
  getFigureAssetAspectRatio,
  getFigureCssFilter,
  LAMP_ITEMS,
  LIGHTING_ITEMS,
  PC_ITEMS,
  PET_ITEMS,
  POSTER_ITEMS,
  RARITY_META,
  RoomDecorState,
  RUG_ITEMS,
  TABLE_SIZE_SHELF_SLOTS,
  WALL_ITEMS,
} from './gameData';
import {
  SpriteActionConfig,
  SpriteAnimationState,
  SpriteRenderer,
} from './SpriteRenderer';
import {drawAsset} from './utils/helper';

export const PET_BLACK_CAT_ACTION_CONFIGS: Record<string, SpriteActionConfig> = {
  QUAD_IDLE: {
    imageUrl: 'pet_black_cat_hd_quad_idle',
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps: 8,
    loop: true,
  },
  QUAD_WALK: {
    imageUrl: 'pet_black_cat_hd_quad_walk',
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps: 8,
    loop: true,
  },
  QUAD_JUMP: {
    imageUrl: 'pet_black_cat_hd_quad_jump',
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps: 16,
    loop: true,
  },
};

export const SHOPKEEPER_ACTION_CONFIGS: Record<string, SpriteActionConfig> = {
  IDLE: {
    imageUrl: 'shopkeeper_hd_idle',
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps: 8,
    loop: true,
  },
  WALK: {
    imageUrl: 'shopkeeper_hd_walk',
    totalFrames: 16,
    frameWidth: 512,
    frameHeight: 512,
    fps: 8,
    loop: true,
  },
};

export interface DeskBoxEntity {
  id: string;
  boxType: BoxType;
  slotIndex: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
  flightProgress: number; // 0..1 (1 = landed)
  scaleX: number;
  scaleY: number;
  shakeTimer: number;
  pulsePhase: number;
  size: number;
}

export interface DeliveryTruckState {
  active: boolean;
  x: number;
  y: number;
  phase: 'IDLE' | 'ENTERING' | 'UNLOADING' | 'LEAVING';
  phaseTimer: number;
  honkBubbleTimer: number;
  wheelPhase: number;
}

export interface PetRenderState {
  x: number;
  y: number;
  mood: 'idle' | 'happy' | 'celebrate' | 'sleep' | 'assist';
  moodTimer: number;
  idleTimer: number;
  bouncePhase: number;
  targetX: number;
  facingRight?: boolean;
  wanderTimer?: number;
}

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
  shape: 'square' | 'star' | 'heart';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  ttl: number;
  maxTtl: number;
  size: number;
}

export interface DeskGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  topY: number;
}

/**
 * Full-bleed responsive room camera viewport.
 * Eliminates letterboxing dead space across portrait phones, landscape phones,
 * tablets, and desktop screens while preserving exact 1:1 pointer hit-testing.
 */
export interface RoomViewport {
  viewW: number;
  viewH: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function computeRoomViewport(
  viewW: number,
  viewH: number,
  baseW = 960,
  baseH = 540,
): RoomViewport {
  const safeW = Math.max(1, Number.isFinite(viewW) ? viewW : baseW);
  const safeH = Math.max(1, Number.isFinite(viewH) ? viewH : baseH);

  const coreW = baseW * 0.92;
  const coreH = baseH * 0.94;
  const scale = Math.max(0.1, Math.min(safeW / coreW, safeH / coreH));

  const offsetX = safeW / 2 - baseW * 0.5 * scale;
  const verticalSlack = safeH - baseH * scale;
  const offsetY =
    verticalSlack > 0
      ? verticalSlack * 0.58
      : safeH / 2 - baseH * 0.51 * scale;

  const minX = Math.floor(-offsetX / scale) - 8;
  const maxX = Math.ceil((safeW - offsetX) / scale) + 8;
  const minY = Math.floor(-offsetY / scale) - 8;
  const maxY = Math.ceil((safeH - offsetY) / scale) + 8;

  return {
    viewW: safeW,
    viewH: safeH,
    scale,
    offsetX,
    offsetY,
    minX,
    maxX,
    minY,
    maxY,
  };
}

export function screenToRoomCoords(
  localCssX: number,
  localCssY: number,
  viewport: RoomViewport,
): {x: number; y: number} {
  return {
    x: (localCssX - viewport.offsetX) / viewport.scale,
    y: (localCssY - viewport.offsetY) / viewport.scale,
  };
}

/**
 * Computes exact proportional desk geometry matching `desk_gamer_hd.png` (856x328).
 * Grows smoothly across all 5 Desk Size upgrade levels with zero distortion.
 */
export function getDeskGeometry(
  canvasW: number,
  canvasH: number,
  tableSizeLevel: number,
): DeskGeometry {
  const widthByLevel = [408, 452, 496, 540, 584];
  const w = widthByLevel[Math.max(0, Math.min(4, tableSizeLevel - 1))];
  const ratio = getConfig('assetDeskGamerHdAspectRatio');
  const h = Math.round(w / ratio);
  const x = Math.round((canvasW - w) / 2) + 22;
  const floorContactY = canvasH - 22;
  const y = Math.round(floorContactY - h);
  const topY = Math.round(y + h * 0.16);
  return {x, y, w, h, topY};
}

export function getDeskSlotPosition(
  desk: DeskGeometry,
  slotIndex: number,
  maxSlots: number,
): {x: number; y: number} {
  // Reserve clean left space for `pc_gamer_hd` and right space for `lamp_neko_hd`
  const usableLeft = desk.x + 114;
  const usableRight = desk.x + desk.w - 64;
  const usableW = Math.max(130, usableRight - usableLeft);
  const cols = maxSlots <= 5 ? maxSlots : Math.ceil(maxSlots / 2);
  const row = maxSlots <= 5 ? 0 : Math.floor(slotIndex / cols);
  const col = maxSlots <= 5 ? slotIndex : slotIndex % cols;
  const frac = cols <= 1 ? 0.5 : col / (cols - 1);
  const x = Math.round(usableLeft + frac * usableW);
  const y =
    maxSlots <= 5
      ? desk.topY - 12
      : row === 0
        ? desk.topY - 22
        : desk.topY + 10;
  return {x, y};
}

export function hitTestDeskBox(
  boxes: DeskBoxEntity[],
  lx: number,
  ly: number,
): DeskBoxEntity | null {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (b.flightProgress < 0.92) continue;
    const halfW =
      b.boxType === 'legendary' ? b.size * 0.95 : b.size * 0.68;
    const halfH = b.size * 0.68;
    if (
      lx >= b.x - halfW &&
      lx <= b.x + halfW &&
      ly >= b.y - halfH &&
      ly <= b.y + halfH
    ) {
      return b;
    }
  }
  return null;
}

export function hitTestPet(
  pet: PetRenderState,
  lx: number,
  ly: number,
): boolean {
  return Math.hypot(lx - pet.x, ly - (pet.y - 6)) <= 48;
}

export function hitTestShopkeeper(
  canvasW: number,
  canvasH: number,
  lx: number,
  ly: number,
): boolean {
  const sx = canvasW * 0.5;
  const sy = canvasH * 0.37;
  return Math.abs(lx - sx) <= 78 && Math.abs(ly - sy) <= 84;
}

// Helper: crisp 16-bit pixel-outlined rectangle with optional inner highlight bevel
function pxRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  stroke = THEME.outlineDark,
  lw = 2,
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
  if (lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeRect(rx + 0.5, ry + 0.5, Math.max(0, rw - 1), Math.max(0, rh - 1));
  }
}

function pxHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  color: string,
) {
  ctx.fillStyle = color;
  const r = Math.max(1, Math.round(s));
  ctx.fillRect(Math.round(cx - r), Math.round(cy - r), r, r);
  ctx.fillRect(Math.round(cx + 1), Math.round(cy - r), r, r);
  ctx.fillRect(Math.round(cx - r), Math.round(cy), r * 2 + 1, r);
  ctx.fillRect(Math.round(cx - r * 0.5), Math.round(cy + r), r, r);
}

/**
 * Draws a full-bleed background image preserving its exact natural aspect ratio
 * ("cover" fit) over the active RoomViewport with zero stretching or dead edges.
 */
function drawCoverBackground(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null | undefined,
  aspectRatio: number,
  vp: RoomViewport,
  verticalAnchor = 0.5,
  fallbackColor = '#FCE7F3',
) {
  const spanW = vp.maxX - vp.minX;
  const spanH = vp.maxY - vp.minY;
  if (!img || !img.complete || img.naturalWidth <= 0) {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(vp.minX, vp.minY, spanW, spanH);
    return null;
  }

  let drawW = spanW;
  let drawH = drawW / aspectRatio;
  if (drawH < spanH) {
    drawH = spanH;
    drawW = drawH * aspectRatio;
  }

  const drawX = vp.minX + (spanW - drawW) * 0.5;
  const drawY = vp.minY + (spanH - drawH) * verticalAnchor;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  return {x: drawX, y: drawY, w: drawW, h: drawH};
}

export interface RoomRenderParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  decor: RoomDecorState;
  tableSizeLevel: number;
  shelfFigureIds: number[];
  boxes: DeskBoxEntity[];
  truck: DeliveryTruckState;
  pet: PetRenderState;
  petSpriteRenderer?: SpriteRenderer | null;
  petAnimState?: SpriteAnimationState | null;
  particles: PixelParticle[];
  floatingTexts: FloatingText[];
  assets: Record<string, HTMLImageElement | null>;
  visitingName: string | null;
  shakeOffset: {x: number; y: number};
  dramaticFlash: {color: string; alpha: number};
  graphicsQuality?: 'low' | 'medium' | 'high';
  viewport?: RoomViewport;
}

export function renderRoomScene(params: RoomRenderParams): void {
  const {
    ctx,
    width,
    height,
    time,
    decor,
    tableSizeLevel,
    shelfFigureIds,
    boxes,
    truck,
    pet,
    petSpriteRenderer,
    petAnimState,
    particles,
    floatingTexts,
    assets,
    shakeOffset,
    dramaticFlash,
    graphicsQuality = 'high',
    viewport,
  } = params;

  const vp: RoomViewport = viewport ?? {
    viewW: width,
    viewH: height,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    minX: 0,
    maxX: width,
    minY: 0,
    maxY: height,
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(vp.offsetX + shakeOffset.x, vp.offsetY + shakeOffset.y);
  ctx.scale(vp.scale, vp.scale);

  const wallItem =
    WALL_ITEMS.find((w) => w.id === decor.wallId) || WALL_ITEMS[0];
  const lightItem =
    LIGHTING_ITEMS.find((l) => l.id === decor.lightingId) || LIGHTING_ITEMS[0];
  const deskItem =
    DESK_STYLE_ITEMS.find((d) => d.id === decor.deskId) || DESK_STYLE_ITEMS[0];
  const lampItem =
    LAMP_ITEMS.find((l) => l.id === decor.lampId) || LAMP_ITEMS[0];
  const pcItem = PC_ITEMS.find((p) => p.id === decor.pcId) || PC_ITEMS[0];
  const posterItem =
    POSTER_ITEMS.find((p) => p.id === decor.posterId) || POSTER_ITEMS[0];
  const rugItem = RUG_ITEMS.find((r) => r.id === decor.rugId) || RUG_ITEMS[0];

  const floorY = height - 146;
  const spanX = vp.maxX - vp.minX;
  const wallTopY = Math.min(0, vp.minY);
  const floorBottom = Math.max(height, vp.maxY);

  // 1. ULTRA-DETAILED OTAKU BEDROOM BACKDROP (`room_bg_otaku_hd`, 1376x768)
  const roomBgImg = assets['room_bg_otaku_hd'];
  const bgAspect = getConfig('assetRoomBgOtakuHdAspectRatio');
  drawCoverBackground(ctx, roomBgImg, bgAspect, vp, 0.5, wallItem.secondaryColor);

  // 2. NON-DESTRUCTIVE WALL COLOR GRADE (when player equips custom Wall Themes!)
  if (wallItem.id !== 'wall_pink') {
    ctx.save();
    if (wallItem.id === 'wall_tokyo') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(112, 62, 168, 0.52)';
      ctx.fillRect(vp.minX, wallTopY, spanX, floorBottom - wallTopY);
      ctx.globalCompositeOperation = 'screen';
      const neonGrad = ctx.createLinearGradient(0, 0, width, floorY);
      neonGrad.addColorStop(0, 'rgba(244, 114, 182, 0.24)');
      neonGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.16)');
      neonGrad.addColorStop(1, 'rgba(192, 132, 252, 0.22)');
      ctx.fillStyle = neonGrad;
      ctx.fillRect(vp.minX, wallTopY, spanX, floorY - wallTopY + 30);
    } else {
      ctx.globalCompositeOperation = 'color';
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = wallItem.primaryColor;
      ctx.fillRect(vp.minX, wallTopY, spanX, floorY - wallTopY + 8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = wallItem.secondaryColor;
      ctx.fillRect(vp.minX, wallTopY, spanX, floorY - wallTopY + 8);
    }
    ctx.restore();
  }

  // 3. DYNAMIC LIGHTING, COVE LED STRIPS, TWINKLING FAIRY LIGHTS & SUNBEAMS
  drawDynamicLightingOverlay(
    ctx,
    vp,
    floorY,
    time,
    lightItem.id,
    lightItem.primaryColor,
    lightItem.secondaryColor,
    graphicsQuality,
  );

  // 4. OPTIONAL PURCHASED POSTER ACCENT FRAME (only overlays a custom badge if player bought one)
  if (posterItem.id !== 'poster_idol') {
    drawCustomPosterBadge(ctx, 294, 174, posterItem, time);
  }

  // 5. HIGH-DETAIL PIXEL SHOWCASE DISPLAY SHELF (Shows player's up to 5 real collected figures!)
  const maxShelf =
    TABLE_SIZE_SHELF_SLOTS[Math.max(0, Math.min(4, tableSizeLevel - 1))];
  drawHdDisplayShelf(
    ctx,
    316,
    254,
    336,
    maxShelf,
    shelfFigureIds,
    assets,
    time,
  );

  // 6. CUSTOMIZABLE WOVEN PIXEL RUG ON FLOOR UNDER DESK
  drawHdRug(
    ctx,
    width * 0.5 + 22,
    height - 46,
    520,
    66,
    rugItem.primaryColor,
    rugItem.secondaryColor,
    rugItem.id,
    time,
  );

  // 7. HIGH-DETAIL DELIVERY VAN (`truck_delivery_hd`, enters left -> right)
  if (truck.active) {
    drawHdDeliveryTruck(ctx, truck, assets['truck_delivery_hd'], time);
  }

  // 8. HIGH-DETAIL GAMER DESK (`desk_gamer_hd`, scales proportionally across 5 levels)
  const desk = getDeskGeometry(width, height, tableSizeLevel);
  drawHdDesk(
    ctx,
    desk,
    assets['desk_gamer_hd'],
    deskItem.primaryColor,
    deskItem.secondaryColor,
    deskItem.id,
    time,
  );

  // 9. HIGH-DETAIL GAMING PC (`pc_gamer_hd`, left corner of desk)
  drawHdDeskPC(
    ctx,
    desk,
    assets['pc_gamer_hd'],
    pcItem.primaryColor,
    pcItem.secondaryColor,
    pcItem.id,
    time,
  );

  // 10. HIGH-DETAIL GLOWING CAT LAMP (`lamp_neko_hd`, right corner of desk)
  drawHdDeskLamp(
    ctx,
    desk,
    assets['lamp_neko_hd'],
    lampItem.primaryColor,
    lampItem.secondaryColor,
    lampItem.id,
    time,
  );

  // 11. ALL 7 HIGH-DETAIL MYSTERY BOXES ON DESK & IN FLIGHT
  for (const box of boxes) {
    drawHdMysteryBox(ctx, box, assets, time);
  }

  // 12. INTERACTIVE PET COMPANION (`pet_black_cat_hd` spritesheet + upgraded unlockable pets)
  drawHdPet(
    ctx,
    pet,
    decor.petId,
    time,
    assets,
    petSpriteRenderer,
    petAnimState,
  );

  // 13. AMBIENT FLOATING SPARKLES & WARM DUST MOTES
  drawAmbientSparkles(ctx, vp, floorY, time, graphicsQuality);

  // 14. PARTICLES & FLOATING POPUP TEXTS
  drawParticlesAndPopups(ctx, particles, floatingTexts);

  // 15. DRAMATIC RARE / LEGENDARY / MYTHIC FLASH
  if (dramaticFlash.alpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, dramaticFlash.alpha);
    ctx.fillStyle = dramaticFlash.color;
    ctx.fillRect(vp.minX, wallTopY, spanX, floorBottom - wallTopY);
    ctx.restore();
  }

  ctx.restore();
}

function drawDynamicLightingOverlay(
  ctx: CanvasRenderingContext2D,
  vp: RoomViewport,
  floorY: number,
  time: number,
  lightId: string,
  primary: string,
  secondary: string,
  graphicsQuality: 'low' | 'medium' | 'high',
) {
  ctx.save();
  const spanX = vp.maxX - vp.minX;
  const topY = Math.min(0, vp.minY);

  // Glowing LED cove light strip integrated near ceiling
  if (lightId === 'light_rgb') {
    const segW = 56;
    const colors = ['#F472B6', '#C084FC', '#38BDF8', '#34D399', '#FBBF24'];
    ctx.globalAlpha = 0.65;
    let i = 0;
    for (let x = Math.floor(vp.minX / segW) * segW; x < vp.maxX; x += segW) {
      const col = colors[(i + Math.floor(time * 3.5)) % colors.length];
      const grad = ctx.createLinearGradient(x, 22, x, 118);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 22, segW + 2, 96);
      i++;
    }
  } else if (lightId === 'light_sunset') {
    const grad = ctx.createLinearGradient(0, topY, 960, floorY + 120);
    grad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    grad.addColorStop(0.55, 'rgba(251, 113, 133, 0.16)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(vp.minX, topY, spanX, floorY - topY + 140);
  } else if (lightId === 'light_galaxy') {
    const grad = ctx.createLinearGradient(0, topY, 0, floorY);
    grad.addColorStop(0, 'rgba(139, 92, 246, 0.34)');
    grad.addColorStop(0.6, 'rgba(34, 211, 238, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(vp.minX, topY, spanX, floorY - topY);
  } else {
    // Subtle pulsing pastel cove ambiance for default pink / fairy lights
    const pulse = 0.14 + 0.05 * Math.sin(time * 2.4);
    const grad = ctx.createLinearGradient(0, 18, 0, 130);
    grad.addColorStop(0, primary);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = pulse;
    ctx.fillStyle = grad;
    ctx.fillRect(vp.minX, 18, spanX, 112);
  }

  // Animated twinkling fairy-light halos aligned along the upper room fairy wire
  if (graphicsQuality !== 'low') {
    const bulbStep = lightId === 'light_fairy' || lightId === 'light_galaxy' ? 54 : 84;
    for (let x = 210; x < 920; x += bulbStep) {
      const sag = Math.abs(Math.sin(((x - 210) / 180) * Math.PI)) * 18;
      const by = 66 + sag;
      const twinkle = 0.35 + 0.45 * Math.abs(Math.sin(time * 3.2 + x * 0.04));
      const r = Math.max(0, lightId === 'light_fairy' ? 14 : 9);
      ctx.globalAlpha = twinkle * 0.55;
      ctx.fillStyle =
        lightId === 'light_galaxy'
          ? secondary
          : lightId === 'light_rgb'
            ? `hsl(${(x + time * 90) % 360}, 95%, 72%)`
            : '#FEF08A';
      ctx.beginPath();
      ctx.arc(x, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(x - 1.5), Math.round(by - 1.5), 3, 3);
    }

    // Soft animated sunbeam shimmer coming through the left cherry-blossom window
    const rayPulse = 0.08 + 0.04 * Math.sin(time * 1.4);
    const beamGrad = ctx.createLinearGradient(24, 90, 390, floorY + 120);
    beamGrad.addColorStop(0, `rgba(255, 251, 235, ${rayPulse + 0.1})`);
    beamGrad.addColorStop(0.65, `rgba(254, 243, 199, ${rayPulse})`);
    beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(12, 82);
    ctx.lineTo(192, 108);
    ctx.lineTo(440, floorY + 110);
    ctx.lineTo(95, floorY + 110);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawCustomPosterBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  posterItem: {id: string; name: string; primaryColor: string; secondaryColor: string},
  time: number,
) {
  ctx.save();
  // Rich miniature hanging pixel tapestry overlay on the center-left poster slot
  pxRect(ctx, x, y, 76, 94, '#FFF9FB', THEME.outlineDark, 2);
  ctx.fillStyle = posterItem.primaryColor;
  ctx.fillRect(x + 4, y + 4, 68, 86);
  ctx.fillStyle = posterItem.secondaryColor;
  ctx.fillRect(x + 8, y + 8, 60, 62);
  // Shimmering star crest
  const pulse = 0.7 + 0.3 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x + 30, y + 36, 16, 4);
  ctx.fillRect(x + 36, y + 30, 4, 16);
  ctx.globalAlpha = 1;
  ctx.fillStyle = THEME.outlineDark;
  ctx.fillRect(x + 12, y + 76, 52, 8);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(x + 16, y + 79, 44, 2);
  ctx.restore();
}

function drawHdDisplayShelf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  maxSlots: number,
  shelfFigureIds: number[],
  assets: Record<string, HTMLImageElement | null>,
  time: number,
) {
  ctx.save();
  // Subtle backlit glass showcase cabinet backing behind player's tall exhibited figures
  const cabinetH = 92;
  const cabinetY = y - cabinetH;

  // Soft outer glow
  ctx.fillStyle = 'rgba(255, 240, 246, 0.36)';
  ctx.fillRect(x - 4, cabinetY - 4, w + 8, cabinetH + 18);

  // Showcase glass backdrop
  const glassGrad = ctx.createLinearGradient(x, cabinetY, x, y);
  glassGrad.addColorStop(0, 'rgba(255, 245, 250, 0.62)');
  glassGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.38)');
  glassGrad.addColorStop(1, 'rgba(251, 207, 232, 0.56)');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(x, cabinetY, w, cabinetH);

  // Diagonal pixel glass reflection sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(x + 14, cabinetY + 6, 10, cabinetH - 12);
  ctx.fillRect(x + 30, cabinetY + 6, 4, cabinetH - 12);

  // Ornate pixel frame & top LED bar
  ctx.strokeStyle = THEME.outlineDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 0.5, cabinetY + 0.5, w - 1, cabinetH - 1);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(x + 4, cabinetY + 2, w - 8, 3);

  // Beveled cream-and-rose shelf plank + scalloped brackets
  pxRect(ctx, x - 6, y, w + 12, 13, '#FFF0F6', THEME.outlineDark, 2);
  ctx.fillStyle = '#F9A8D4';
  ctx.fillRect(x - 4, y + 8, w + 8, 3);
  pxRect(ctx, x + 12, y + 13, 10, 12, '#F472B6', THEME.outlineDark, 2);
  pxRect(ctx, x + w - 22, y + 13, 10, 12, '#F472B6', THEME.outlineDark, 2);
  // Gold heart rivets on shelf corners
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(x + 2, y + 4, 4, 4);
  ctx.fillRect(x + w - 6, y + 4, 4, 4);

  const slotSpacing = w / 5;
  for (let i = 0; i < 5; i++) {
    const cx = x + slotSpacing * (i + 0.5);
    const isUnlocked = i < maxSlots;

    // Tiered pixel velvet pedestal
    pxRect(
      ctx,
      cx - 22,
      y - 7,
      44,
      7,
      isUnlocked ? '#FBCFE8' : 'rgba(148,163,184,0.45)',
      THEME.outlineDark,
      1.5,
    );
    if (isUnlocked) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(Math.round(cx - 18), y - 5, 36, 2);
    }

    const figId = isUnlocked ? shelfFigureIds[i] : undefined;
    if (figId && FIGURES_BY_ID[figId]) {
      const fig = FIGURES_BY_ID[figId];
      const img = assets[fig.assetKey as FigureAssetKey];
      const ratio = getFigureAssetAspectRatio(fig.assetKey);
      // Fit tall slender 32-bit anime girl figurine proportionally inside cabinet slot
      const maxSlotW = slotSpacing - 6;
      const maxSlotH = 78;
      let drawH = maxSlotH;
      let drawW = drawH * ratio;
      if (drawW > maxSlotW) {
        drawW = maxSlotW;
        drawH = drawW / ratio;
      }
      const bob =
        fig.rarity === 'mythic' || fig.rarity === 'legendary'
          ? Math.sin(time * 3.2 + i) * 2.2
          : 0;

      const rarityColor = RARITY_META[fig.rarity].color;
      const rarityOrder = RARITY_META[fig.rarity].order;
      ctx.save();
      ctx.globalAlpha = (rarityOrder >= 3 ? 0.34 : 0.22) + 0.1 * Math.sin(time * 4 + i);
      ctx.fillStyle = rarityColor;
      ctx.beginPath();
      ctx.ellipse(
        cx,
        y - drawH * 0.5 + bob,
        Math.max(0, drawW * 0.56),
        Math.max(0, drawH * 0.44),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      const cssFilter = getFigureCssFilter(fig, true);
      if (cssFilter) {
        ctx.filter = cssFilter;
      }
      drawAsset(
        ctx,
        img,
        Math.round(cx - drawW / 2),
        Math.round(y - drawH - 4 + bob),
        Math.round(drawW),
        Math.round(drawH),
        (fCtx) => {
          pxRect(fCtx, cx - 13, y - 54, 26, 48, rarityColor);
        },
      );
      ctx.filter = 'none';
      ctx.restore();
    } else if (!isUnlocked) {
      ctx.fillStyle = 'rgba(42, 17, 53, 0.45)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🔒', cx, y - 22);
    }
  }
  ctx.restore();
}

function drawHdRug(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  primary: string,
  secondary: string,
  rugId: string,
  time: number,
) {
  ctx.save();
  // Soft warm floor contact shadow
  ctx.fillStyle = 'rgba(42, 17, 53, 0.16)';
  ctx.beginPath();
  ctx.ellipse(
    cx + 2,
    cy + 5,
    Math.max(0, w / 2 + 4),
    Math.max(0, h / 2 + 3),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Outer scalloped pastel rim
  ctx.fillStyle = primary;
  ctx.strokeStyle = THEME.outlineDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0, w / 2), Math.max(0, h / 2), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner plush woven oval
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    Math.max(0, w / 2 - 12),
    Math.max(0, h / 2 - 8),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Crisp stitched pixel lace inner trim
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.ellipse(
    cx,
    cy,
    Math.max(0, w / 2 - 19),
    Math.max(0, h / 2 - 12),
    0,
    0,
    Math.PI * 2,
  );
  ctx.stroke();
  ctx.setLineDash([]);

  // Embroidered pixel hearts & stars on left/right visible wings of rug
  pxHeart(ctx, cx - w * 0.38, cy + 2, 3.5, primary);
  pxHeart(ctx, cx + w * 0.38, cy + 2, 3.5, primary);
  if (rugId === 'rug_star') {
    const twinkle = 0.65 + 0.35 * Math.sin(time * 4);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(cx - w * 0.28 - 4, cy + 12, 8, 2);
    ctx.fillRect(cx - w * 0.28 - 1, cy + 9, 2, 8);
    ctx.fillRect(cx + w * 0.28 - 4, cy + 12, 8, 2);
    ctx.fillRect(cx + w * 0.28 - 1, cy + 9, 2, 8);
  }
  ctx.restore();
}

function drawHdDesk(
  ctx: CanvasRenderingContext2D,
  desk: DeskGeometry,
  img: HTMLImageElement | null | undefined,
  primary: string,
  secondary: string,
  deskId: string,
  time: number,
) {
  ctx.save();
  // Ground floor contact shadow under desk legs
  ctx.fillStyle = 'rgba(42, 17, 53, 0.24)';
  ctx.beginPath();
  ctx.ellipse(
    desk.x + desk.w * 0.5,
    desk.y + desk.h - 4,
    Math.max(0, desk.w * 0.48),
    10,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Subtle style filter for purchased Desk Themes (while keeping default razor-true!)
  if (deskId === 'desk_rgb') {
    ctx.filter = 'hue-rotate(195deg) saturate(1.15) brightness(1.04)';
  } else if (deskId === 'desk_sakura') {
    ctx.filter = 'saturate(1.28) brightness(1.03)';
  } else if (deskId === 'desk_crystal') {
    ctx.filter = 'hue-rotate(155deg) saturate(1.35) brightness(1.08)';
  }

  drawAsset(ctx, img, desk.x, desk.y, desk.w, desk.h, (fCtx) => {
    pxRect(fCtx, desk.x, desk.y, desk.w, 26, secondary, THEME.outlineDark, 3);
    pxRect(
      fCtx,
      desk.x + 12,
      desk.y + 24,
      54,
      desk.h - 24,
      primary,
      THEME.outlineDark,
      3,
    );
    pxRect(
      fCtx,
      desk.x + desk.w - 66,
      desk.y + 24,
      54,
      desk.h - 24,
      primary,
      THEME.outlineDark,
      3,
    );
  });
  ctx.filter = 'none';

  // Animated RGB / Crystal LED trim accent along the desk's built-in front light bar!
  const stripY = Math.round(desk.y + desk.h * 0.26);
  if (deskId === 'desk_rgb' || deskId === 'desk_crystal') {
    const hue = (time * 110) % 360;
    const glowColor =
      deskId === 'desk_crystal'
        ? `hsla(${185 + Math.sin(time * 4) * 20}, 95%, 72%, 0.72)`
        : `hsla(${hue}, 95%, 68%, 0.72)`;
    ctx.fillStyle = glowColor;
    ctx.fillRect(desk.x + 14, stripY, desk.w - 28, 5);
    const underGrad = ctx.createLinearGradient(0, stripY, 0, stripY + 26);
    underGrad.addColorStop(0, glowColor);
    underGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = underGrad;
    ctx.fillRect(desk.x + 28, stripY + 5, desk.w - 56, 22);
  } else if (deskId === 'desk_sakura') {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
    ctx.fillRect(desk.x + 14, stripY, desk.w - 28, 4);
  }
  ctx.restore();
}

function drawHdDeskPC(
  ctx: CanvasRenderingContext2D,
  desk: DeskGeometry,
  img: HTMLImageElement | null | undefined,
  primary: string,
  secondary: string,
  pcId: string,
  time: number,
) {
  const ratio = getConfig('assetPcGamerHdAspectRatio');
  const targetH = 82;
  const targetW = targetH * ratio;
  const x = Math.round(desk.x + 10);
  const y = Math.round(desk.topY - targetH + 14);

  ctx.save();
  // Soft screen glow aura on desk
  const glowR = Math.max(0, 42 + Math.sin(time * 3) * 3);
  const glowGrad = ctx.createRadialGradient(
    x + targetW * 0.42,
    y + targetH * 0.45,
    4,
    x + targetW * 0.42,
    y + targetH * 0.45,
    glowR,
  );
  glowGrad.addColorStop(0, `${secondary}55`);
  glowGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(x + targetW * 0.42, y + targetH * 0.45, glowR, 0, Math.PI * 2);
  ctx.fill();

  if (pcId === 'pc_dual') {
    ctx.filter = 'hue-rotate(220deg) saturate(1.15)';
  } else if (pcId === 'pc_retro') {
    ctx.filter = 'sepia(0.28) saturate(1.1) brightness(1.04)';
  } else if (pcId === 'pc_holo') {
    ctx.filter = 'hue-rotate(155deg) saturate(1.4) brightness(1.1)';
  }

  drawAsset(ctx, img, x, y, targetW, targetH, (fCtx) => {
    pxRect(fCtx, x, y + 10, 62, 48, primary, THEME.outlineDark, 2);
    fCtx.fillStyle = secondary;
    fCtx.fillRect(x + 6, y + 16, 50, 34);
  });
  ctx.filter = 'none';

  // Holographic floating pixel ring for Estación Holográfica!
  if (pcId === 'pc_holo') {
    const floatY = y - 8 + Math.sin(time * 4.5) * 3;
    ctx.strokeStyle = '#67E8F9';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(x + targetW * 0.45, floatY, 26, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#F472B6';
    ctx.fillRect(Math.round(x + targetW * 0.45 - 3), Math.round(floatY - 3), 6, 6);
  }
  ctx.restore();
}

function drawHdDeskLamp(
  ctx: CanvasRenderingContext2D,
  desk: DeskGeometry,
  img: HTMLImageElement | null | undefined,
  primary: string,
  secondary: string,
  lampId: string,
  time: number,
) {
  const ratio = getConfig('assetLampNekoHdAspectRatio');
  const targetH = 98;
  const targetW = targetH * ratio;
  const x = Math.round(desk.x + desk.w - targetW - 12);
  const y = Math.round(desk.topY - targetH + 14);

  ctx.save();
  // Warm radial glowing halo around the cat-head lampshade
  const haloCx = x + targetW * 0.56;
  const haloCy = y + targetH * 0.26;
  const glowR = Math.max(0, 48 + Math.sin(time * 3.2) * 4);
  const grad = ctx.createRadialGradient(haloCx, haloCy, 4, haloCx, haloCy, glowR);
  const glowColor =
    lampId === 'lamp_moon'
      ? '#C084FC'
      : lampId === 'lamp_star'
        ? '#38BDF8'
        : lampId === 'lamp_sakura'
          ? '#F472B6'
          : '#FEF08A';
  grad.addColorStop(0, `${glowColor}88`);
  grad.addColorStop(0.55, `${glowColor}2E`);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(haloCx, haloCy, glowR, 0, Math.PI * 2);
  ctx.fill();

  if (lampId === 'lamp_moon') {
    ctx.filter = 'hue-rotate(250deg) saturate(1.2)';
  } else if (lampId === 'lamp_sakura') {
    ctx.filter = 'hue-rotate(-15deg) saturate(1.35)';
  } else if (lampId === 'lamp_star') {
    ctx.filter = 'hue-rotate(175deg) saturate(1.35) brightness(1.06)';
  }

  drawAsset(ctx, img, x, y, targetW, targetH, (fCtx) => {
    pxRect(fCtx, x + 8, y + 60, 28, 12, secondary, THEME.outlineDark, 2);
    pxRect(fCtx, x + 6, y + 8, 32, 26, primary, THEME.outlineDark, 2);
  });
  ctx.filter = 'none';

  // Floating decorative sparkles for upgraded lamp styles
  if (lampId !== 'lamp_cat') {
    const sx = haloCx + Math.cos(time * 2.8) * 18;
    const sy = haloCy + Math.sin(time * 2.8) * 12;
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(Math.round(sx - 3), Math.round(sy - 1), 6, 2);
    ctx.fillRect(Math.round(sx - 1), Math.round(sy - 3), 2, 6);
  }
  ctx.restore();
}

function drawHdDeliveryTruck(
  ctx: CanvasRenderingContext2D,
  truck: DeliveryTruckState,
  img: HTMLImageElement | null | undefined,
  time: number,
) {
  const ratio = getConfig('assetTruckDeliveryHdAspectRatio');
  const targetH = 114;
  const targetW = targetH * ratio;
  const x = Math.round(truck.x);
  const isMoving = truck.phase === 'ENTERING' || truck.phase === 'LEAVING';
  const bounce = isMoving ? Math.round(Math.sin(truck.wheelPhase * 14) * 2.2) : 0;
  const y = Math.round(truck.y + bounce);
  const facingLeft = truck.phase === 'LEAVING';

  ctx.save();
  // Ground contact shadow
  ctx.fillStyle = 'rgba(42, 17, 53, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    x + targetW * 0.5,
    truck.y + targetH - 4,
    Math.max(0, targetW * 0.46),
    10,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Warm headlight cone when entering or unloading (facing right)
  if (truck.phase === 'ENTERING' || truck.phase === 'UNLOADING') {
    const headX = x + targetW - 8;
    const headY = y + targetH * 0.68;
    const coneGrad = ctx.createLinearGradient(headX, headY, headX + 74, headY);
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 10);
    ctx.lineTo(headX + 74, headY - 26);
    ctx.lineTo(headX + 74, headY + 24);
    ctx.lineTo(headX, headY + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Cute pixel exhaust puffs behind the van while driving
  if (isMoving) {
    const exhaustX = facingLeft ? x + targetW + 6 : x - 10;
    const exhaustY = truck.y + targetH - 18;
    for (let i = 0; i < 3; i++) {
      const phase = (time * 3 + i * 0.33) % 1;
      const px = exhaustX + (facingLeft ? 1 : -1) * phase * 24;
      const py = exhaustY - phase * 14;
      const sz = Math.max(2, (1 - phase) * 9);
      ctx.globalAlpha = (1 - phase) * 0.6;
      ctx.fillStyle = '#FFF9FB';
      ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
    }
    ctx.globalAlpha = 1;
  }

  // Draw `truck_delivery_hd` with horizontal flip when driving back left
  if (facingLeft) {
    ctx.save();
    ctx.translate(x + targetW / 2, y);
    ctx.scale(-1, 1);
    drawAsset(ctx, img, -targetW / 2, 0, targetW, targetH, (fCtx) => {
      pxRect(fCtx, -targetW / 2, 10, targetW, targetH - 20, '#F472B6');
    });
    ctx.restore();
  } else {
    drawAsset(ctx, img, x, y, targetW, targetH, (fCtx) => {
      pxRect(fCtx, x, y + 10, targetW, targetH - 20, '#F472B6');
    });
  }

  // Kawaii beveled pixel honk bubble
  if (truck.honkBubbleTimer > 0) {
    const bx = x + targetW - 44;
    const by = y - 24 + Math.sin(time * 10) * 2.5;
    pxRect(ctx, bx, by, 68, 24, '#FFF9FB', THEME.outlineDark, 2);
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(bx + 2, by + 18, 64, 4);
    ctx.fillStyle = '#DB2777';
    ctx.font = 'bold 10px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('¡BEEP! ♪', bx + 34, by + 15);
  }

  ctx.restore();
}

function drawHdMysteryBox(
  ctx: CanvasRenderingContext2D,
  box: DeskBoxEntity,
  assets: Record<string, HTMLImageElement | null>,
  time: number,
) {
  const meta = BOX_META[box.boxType];
  const assetKey = BOX_ASSET_KEY_BY_TYPE[box.boxType];
  const img = assets[assetKey];
  const ratio = getBoxAssetAspectRatio(box.boxType);

  // Legendary box has wide sculpted wings (ratio ~2.19), so size by height so the chest body matches peers!
  const targetH =
    box.boxType === 'legendary' ? box.size * 0.9 : box.size * 1.18;
  const targetW = targetH * ratio;

  const landed = box.flightProgress >= 1;
  const idleBob = landed ? Math.sin(time * 4.2 + box.pulsePhase) * 2.2 : 0;
  const idlePulse = landed
    ? 1 + 0.03 * Math.sin(time * 4.2 + box.pulsePhase)
    : 1;
  const shakeX =
    box.shakeTimer > 0
      ? Math.sin(time * 65) * 4 * (box.shakeTimer / 0.16)
      : 0;

  ctx.save();
  ctx.translate(box.x + shakeX, box.y + idleBob);
  ctx.scale(box.scaleX * idlePulse, box.scaleY * (2 - idlePulse));

  // Rarity aura glow behind non-cardboard boxes
  if (box.boxType !== 'cardboard') {
    const auraR = Math.max(
      0,
      targetH * 0.72 + Math.sin(time * 5 + box.pulsePhase) * 4,
    );
    ctx.save();
    const auraColor =
      box.boxType === 'mythic'
        ? `hsl(${(time * 130) % 360}, 95%, 74%)`
        : meta.color;
    const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
    auraGrad.addColorStop(
      0,
      box.boxType === 'mythic' || box.boxType === 'legendary'
        ? `${auraColor}88`
        : `${auraColor}55`,
    );
    auraGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft desk contact shadow
  ctx.fillStyle = 'rgba(42, 17, 53, 0.28)';
  ctx.beginPath();
  ctx.ellipse(
    0,
    targetH * 0.44,
    Math.max(0, Math.min(targetW * 0.44, box.size * 0.62)),
    7,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  // Draw the high-detail pixel-art mystery box preserving exact natural aspect ratio
  drawAsset(
    ctx,
    img,
    -targetW / 2,
    -targetH / 2,
    targetW,
    targetH,
    (fCtx) => {
      pxRect(
        fCtx,
        -box.size / 2,
        -box.size / 2,
        box.size,
        box.size,
        meta.color,
        THEME.outlineDark,
        3,
      );
      fCtx.fillStyle = meta.ribbonColor;
      fCtx.fillRect(-5, -box.size / 2 + 3, 10, box.size - 6);
    },
  );

  // Orbiting pixel sparkles & prismatic glints on Epic / Legendary / Mythic boxes!
  if (
    box.boxType === 'epic' ||
    box.boxType === 'legendary' ||
    box.boxType === 'mythic'
  ) {
    const sparkleCount = box.boxType === 'mythic' ? 4 : 2;
    for (let i = 0; i < sparkleCount; i++) {
      const a = time * 2.8 + box.pulsePhase + (i * Math.PI * 2) / sparkleCount;
      const sx = Math.cos(a) * (targetW * 0.48);
      const sy = Math.sin(a) * (targetH * 0.44) - 4;
      ctx.fillStyle =
        box.boxType === 'mythic'
          ? i % 2 === 0
            ? '#FEF08A'
            : '#67E8F9'
          : '#FEF08A';
      ctx.fillRect(Math.round(sx - 3), Math.round(sy - 1), 6, 2);
      ctx.fillRect(Math.round(sx - 1), Math.round(sy - 3), 2, 6);
    }
  }

  ctx.restore();
}

function drawHdPet(
  ctx: CanvasRenderingContext2D,
  pet: PetRenderState,
  petId: string,
  time: number,
  assets: Record<string, HTMLImageElement | null>,
  petSpriteRenderer?: SpriteRenderer | null,
  petAnimState?: SpriteAnimationState | null,
) {
  const item = PET_ITEMS.find((p) => p.id === petId) || PET_ITEMS[0];
  const jumpOffset =
    pet.mood === 'celebrate'
      ? Math.abs(Math.sin(time * 11)) * 24
      : pet.mood === 'happy'
        ? Math.abs(Math.sin(time * 9)) * 12
        : pet.mood === 'assist'
          ? Math.abs(Math.sin(time * 14)) * 10
          : petId === 'pet_phoenix'
            ? Math.sin(time * 4) * 8 + 8
            : 0;

  const x = Math.round(pet.x);
  const y = Math.round(pet.y - jumpOffset);

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(42, 17, 53, 0.26)';
  ctx.beginPath();
  ctx.ellipse(x, pet.y + 24, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Render high-detail animated `pet_black_cat_hd` spritesheet via SpriteRenderer!
  let drewHdSprite = false;
  if (petId === 'pet_black_cat' && petSpriteRenderer && petAnimState) {
    const size = 90; // 512x512 = 1:1 aspect ratio
    const drawX = x - size / 2;
    const drawY = y - size + 30;
    const facingRight = pet.facingRight !== false;

    if (!facingRight) {
      ctx.save();
      ctx.translate(drawX + size / 2, drawY);
      ctx.scale(-1, 1);
      drewHdSprite = petSpriteRenderer.draw(
        ctx,
        petAnimState,
        -size / 2,
        0,
        size,
        size,
        assets,
      );
      ctx.restore();
    } else {
      drewHdSprite = petSpriteRenderer.draw(
        ctx,
        petAnimState,
        drawX,
        drawY,
        size,
        size,
        assets,
      );
    }
  }

  if (!drewHdSprite) {
    drawDetailedProceduralPet(ctx, x, y, pet, petId, item, time);
  }

  // Expressive mood indicators floating cleanly over both HD cat and unlockable pets
  if (pet.mood === 'sleep') {
    ctx.fillStyle = '#4F46E5';
    ctx.font = 'bold 12px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    const zy = y - 34 - ((time * 12) % 14);
    ctx.strokeText('zZz', x + 26, zy);
    ctx.fillText('zZz', x + 26, zy);
  } else if (pet.mood === 'happy' || pet.mood === 'celebrate') {
    pxHeart(ctx, x + 24, y - 36 - Math.sin(time * 8) * 3, 3.5, '#F472B6');
  }

  // Rich beveled pixel name badge below pet
  const tagW = 82;
  const tagX = Math.round(x - tagW / 2);
  const tagY = Math.round(pet.y + 28);
  pxRect(ctx, tagX, tagY, tagW, 17, '#FFF0F6', THEME.outlineDark, 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(tagX + 2, tagY + 2, tagW - 4, 2);
  ctx.fillStyle = THEME.outlineDark;
  ctx.font = 'bold 9px "Silkscreen", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(item.name.slice(0, 11), x, tagY + 12);

  ctx.restore();
}

function drawDetailedProceduralPet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pet: PetRenderState,
  petId: string,
  item: {name: string; primaryColor: string; secondaryColor: string; isMythical?: boolean},
  time: number,
) {
  const breath = Math.sin(time * 3) * 1.5;

  // Mythical glowing halo & orbiting stardust
  if (item.isMythical) {
    ctx.save();
    const auraR = Math.max(0, 36 + Math.sin(time * 4) * 3);
    const grad = ctx.createRadialGradient(x, y, 4, x, y, auraR);
    grad.addColorStop(0, `${item.secondaryColor}88`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, auraR, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = time * 2.5 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(
        Math.round(x + Math.cos(a) * 30 - 2),
        Math.round(y + Math.sin(a) * 20 - 2),
        4,
        4,
      );
    }
    ctx.restore();
  }

  // Tail / wings behind body
  if (petId === 'pet_kitsune') {
    for (let t = -2; t <= 2; t++) {
      const sway = Math.sin(time * 5 + t) * 2;
      pxRect(ctx, x - 34 + t * 4, y - 6 + t * 3 + sway, 18, 10, '#FFFDFD', THEME.outlineDark, 2);
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(x - 32 + t * 4, y - 4 + t * 3 + sway, 6, 6);
    }
  } else if (petId === 'pet_sakura_dragon' || petId === 'pet_phoenix') {
    const flap = Math.sin(time * 10) * 6;
    pxRect(ctx, x - 36, y - 12 + flap, 18, 14, item.secondaryColor, THEME.outlineDark, 2);
    pxRect(ctx, x + 18, y - 12 - flap, 18, 14, item.secondaryColor, THEME.outlineDark, 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 32, y - 9 + flap, 8, 4);
    ctx.fillRect(x + 22, y - 9 - flap, 8, 4);
  } else if (petId !== 'pet_star_slime') {
    const wag = Math.sin(time * 6) * 4;
    pxRect(ctx, x - 30, y + 2 + wag, 16, 9, item.primaryColor, THEME.outlineDark, 2);
    ctx.fillStyle = item.secondaryColor;
    ctx.fillRect(x - 28, y + 4 + wag, 6, 5);
  }

  // Richly shaded chibi pixel body
  if (petId === 'pet_star_slime') {
    pxRect(ctx, x - 24, y - 12 + breath, 48, 34 - breath, item.primaryColor, THEME.outlineDark, 3);
    // Specular pixel highlight + inner stars
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(x - 18, y - 8 + breath, 12, 6);
    pxRect(ctx, x - 10, y - 24 + breath, 20, 12, '#FBBF24', THEME.outlineDark, 2);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(x - 12, y + 8, 5, 5);
    ctx.fillRect(x + 8, y + 5, 4, 4);
  } else {
    pxRect(ctx, x - 22, y - 16 + breath, 44, 38 - breath, item.primaryColor, THEME.outlineDark, 3);
    // Soft belly highlight shading
    ctx.fillStyle = item.secondaryColor;
    ctx.fillRect(x - 12, y + 6, 24, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.fillRect(x - 16, y - 13 + breath, 16, 4);

    // Ears
    if (petId === 'pet_bunny') {
      pxRect(ctx, x - 17, y - 38 + breath, 11, 24, item.primaryColor, THEME.outlineDark, 2);
      pxRect(ctx, x + 6, y - 38 + breath, 11, 24, item.primaryColor, THEME.outlineDark, 2);
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(x - 14, y - 33 + breath, 5, 16);
      ctx.fillRect(x + 9, y - 33 + breath, 5, 16);
    } else if (petId !== 'pet_phoenix') {
      pxRect(ctx, x - 20, y - 27 + breath, 13, 13, item.primaryColor, THEME.outlineDark, 2);
      pxRect(ctx, x + 7, y - 27 + breath, 13, 13, item.primaryColor, THEME.outlineDark, 2);
      ctx.fillStyle = '#F9A8D4';
      ctx.fillRect(x - 17, y - 23 + breath, 7, 7);
      ctx.fillRect(x + 10, y - 23 + breath, 7, 7);
    }

    // Ribbon collar + gold bell
    ctx.fillStyle = '#F472B6';
    ctx.fillRect(x - 18, y + 9, 36, 5);
    pxRect(ctx, x - 4, y + 11, 8, 8, '#FBBF24', THEME.outlineDark, 1.5);
  }

  // Expressive anime eyes + rosy blush
  if (pet.mood === 'sleep') {
    ctx.fillStyle = petId === 'pet_black_cat' ? '#FBBF24' : THEME.outlineDark;
    ctx.fillRect(x - 13, y - 2, 9, 2);
    ctx.fillRect(x + 4, y - 2, 9, 2);
  } else if (pet.mood === 'happy' || pet.mood === 'celebrate') {
    ctx.fillStyle = petId === 'pet_black_cat' ? '#FBBF24' : THEME.outlineDark;
    ctx.fillRect(x - 13, y - 5, 9, 3);
    ctx.fillRect(x + 4, y - 5, 9, 3);
    ctx.fillStyle = '#FB7185';
    ctx.fillRect(x - 17, y + 1, 6, 3);
    ctx.fillRect(x + 11, y + 1, 6, 3);
  } else {
    ctx.fillStyle = petId === 'pet_black_cat' ? '#FBBF24' : THEME.outlineDark;
    ctx.fillRect(x - 13, y - 7, 8, 9);
    ctx.fillRect(x + 5, y - 7, 8, 9);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x - 12, y - 6, 3, 3);
    ctx.fillRect(x + 6, y - 6, 3, 3);
    ctx.fillStyle = '#FB7185';
    ctx.fillRect(x - 16, y + 2, 4, 2);
    ctx.fillRect(x + 12, y + 2, 4, 2);
  }
}

function drawAmbientSparkles(
  ctx: CanvasRenderingContext2D,
  vp: RoomViewport,
  floorY: number,
  time: number,
  graphicsQuality: 'low' | 'medium' | 'high',
) {
  if (graphicsQuality === 'low') return;
  const count = graphicsQuality === 'medium' ? 8 : 16;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 97.31;
    const baseX = 40 + ((seed * 13.7) % 880);
    const driftX = Math.sin(time * 0.65 + seed) * 18;
    const x = baseX + driftX;
    const spanY = Math.max(200, floorY - Math.max(vp.minY, 20) + 40);
    const y =
      Math.max(vp.minY, 24) +
      ((seed * 19.3 + time * (8 + (i % 4) * 2)) % spanY);
    const twinkle = 0.25 + 0.45 * Math.abs(Math.sin(time * 2.2 + seed));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle =
      i % 3 === 0 ? '#FEF08A' : i % 3 === 1 ? '#FFFFFF' : '#FBCFE8';
    if (i % 4 === 0) {
      ctx.fillRect(Math.round(x - 3), Math.round(y), 7, 2);
      ctx.fillRect(Math.round(x - 0.5), Math.round(y - 2.5), 2, 7);
    } else {
      ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
    }
  }
  ctx.restore();
}

export function renderShopRoomScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  assets: Record<string, HTMLImageElement | null>,
  shopGreeting: string,
  shopWaveTimer: number,
  particles: PixelParticle[],
  floatingTexts: FloatingText[],
  viewport?: RoomViewport,
  shopkeeperRenderer?: SpriteRenderer | null,
  shopkeeperAnimState?: SpriteAnimationState | null,
): void {
  const vp: RoomViewport = viewport ?? {
    viewW: width,
    viewH: height,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    minX: 0,
    maxX: width,
    minY: 0,
    maxY: height,
  };

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(vp.offsetX, vp.offsetY);
  ctx.scale(vp.scale, vp.scale);

  // 1. ULTRA-DETAILED ANIME COLLECTIBLES BOUTIQUE BACKDROP (`shop_bg_boutique_hd`, 1376x768)
  // Framed slightly upward (anchor 0.14) so the neon sign, glass cabinets, and boutique counter
  // shine right above the docked ShopPanel!
  const shopBgImg = assets['shop_bg_boutique_hd'];
  const shopAspect = getConfig('assetShopBgBoutiqueHdAspectRatio');
  drawCoverBackground(ctx, shopBgImg, shopAspect, vp, 0.14, '#FFF5F8');

  // Subtle warm fairy-light twinkle shimmer along upper boutique ceiling
  for (let i = 0; i < 10; i++) {
    const lx = 86 + i * 88;
    const ly = 44 + Math.abs(Math.sin(i * 0.9)) * 22;
    const twinkle = 0.25 + 0.45 * Math.abs(Math.sin(time * 3.4 + i));
    ctx.save();
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FBCFE8';
    ctx.beginPath();
    ctx.arc(lx, ly, Math.max(0, 10), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. ANIMATED HIGH-DETAIL CHIBI SHOPKEEPER (`shopkeeper_hd` via SpriteRenderer!)
  const sx = width * 0.5;
  const waveBounce =
    shopWaveTimer > 0 ? Math.abs(Math.sin(time * 12)) * 8 : Math.sin(time * 2.6) * 2;
  const spriteSize = 148; // 512x512 = 1:1 aspect ratio
  const counterTopY = 266;
  const drawX = Math.round(sx - spriteSize / 2);
  const drawY = Math.round(counterTopY - spriteSize + 28 - waveBounce);

  // Warm spotlight aura behind shopkeeper
  ctx.save();
  const auraGrad = ctx.createRadialGradient(sx, drawY + 64, 8, sx, drawY + 64, 72);
  auraGrad.addColorStop(0, 'rgba(255, 240, 246, 0.58)');
  auraGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(sx, drawY + 64, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  let drewShopkeeper = false;
  if (shopkeeperRenderer && shopkeeperAnimState) {
    drewShopkeeper = shopkeeperRenderer.draw(
      ctx,
      shopkeeperAnimState,
      drawX,
      drawY,
      spriteSize,
      spriteSize,
      assets,
    );
  }
  if (!drewShopkeeper) {
    // Crisp kawaii fallback if image is still decoding
    pxRect(ctx, sx - 28, drawY + 34, 56, 72, '#F472B6', THEME.outlineDark, 3);
    pxRect(ctx, sx - 20, drawY + 42, 40, 34, '#FFE4D6', THEME.outlineDark, 2);
  }

  // Foreground cream-and-gold boutique counter ledge framing the shopkeeper cleanly
  pxRect(ctx, sx - 168, counterTopY, 336, 18, '#FFF5F8', THEME.outlineDark, 2.5);
  ctx.fillStyle = '#FBCFE8';
  ctx.fillRect(sx - 165, counterTopY + 11, 330, 5);
  // Decorative pixel gold trim studs on counter
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(sx - 156, counterTopY + 5, 6, 4);
  ctx.fillRect(sx + 150, counterTopY + 5, 6, 4);

  // Beveled 16-bit pixel speech bubble positioned cleanly to the right/above shopkeeper
  if (shopGreeting) {
    const bw = Math.min(340, Math.max(196, shopGreeting.length * 8.2 + 28));
    const bx = Math.round(sx - bw / 2);
    const by = Math.max(16, Math.round(drawY - 30));
    pxRect(ctx, bx, by, bw, 32, '#FFF9FB', THEME.outlineDark, 2.5);
    ctx.fillStyle = '#FBCFE8';
    ctx.fillRect(bx + 3, by + 25, bw - 6, 4);
    // Speech bubble pointer triangle
    ctx.fillStyle = '#FFF9FB';
    ctx.fillRect(Math.round(sx - 6), by + 30, 12, 5);
    ctx.fillStyle = THEME.outlineDark;
    ctx.fillRect(Math.round(sx - 8), by + 31, 2, 5);
    ctx.fillRect(Math.round(sx + 6), by + 31, 2, 5);
    ctx.fillStyle = '#2A1135';
    ctx.font = 'bold 11px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(shopGreeting, sx, by + 19);
  }

  // Sparkle dust in boutique
  if (shopWaveTimer > 0) {
    pxHeart(ctx, sx + 56, drawY + 26 - Math.sin(time * 9) * 5, 4, '#F472B6');
    pxHeart(ctx, sx - 56, drawY + 34 + Math.cos(time * 9) * 4, 3, '#FBBF24');
  }

  drawParticlesAndPopups(ctx, particles, floatingTexts);
  ctx.restore();
}

function drawParticlesAndPopups(
  ctx: CanvasRenderingContext2D,
  particles: PixelParticle[],
  floatingTexts: FloatingText[],
) {
  for (const p of particles) {
    const alpha = Math.max(0, Math.min(1, p.ttl / p.maxTtl));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.shape === 'heart') {
      const s = Math.max(2, p.size * 0.5);
      ctx.fillRect(p.x - s, p.y - s, s, s);
      ctx.fillRect(p.x + 1, p.y - s, s, s);
      ctx.fillRect(p.x - s, p.y, s * 2 + 1, s);
      ctx.fillRect(p.x - s * 0.5, p.y + s, s, s);
    } else if (p.shape === 'star') {
      ctx.fillRect(p.x - p.size / 2, p.y - 1.5, p.size, 3);
      ctx.fillRect(p.x - 1.5, p.y - p.size / 2, 3, p.size);
    } else {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.restore();
  }

  for (const ft of floatingTexts) {
    const alpha = Math.max(0, Math.min(1, ft.ttl / ft.maxTtl));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${ft.size}px "Silkscreen", monospace`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = THEME.outlineDark;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }
}
