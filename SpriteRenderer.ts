export interface SpriteActionConfig {
  imageUrl: string;
  totalFrames: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
  loop?: boolean;
}

export interface SpriteAnimationState {
  currentAction: string;
  currentFrame: number;
  timer: number;
}

export class SpriteRenderer {
  private configs: Record<string, SpriteActionConfig>;

  constructor(configs: Record<string, SpriteActionConfig>) {
    this.configs = configs;
  }

  /**
   * Advances the animation state based on delta time (in seconds).
   */
  getNextState(
    currentState: SpriteAnimationState,
    deltaTime: number,
  ): SpriteAnimationState {
    const config = this.configs[currentState.currentAction];
    if (!config) return currentState;

    const nextState = {...currentState};
    nextState.timer += deltaTime;
    const frameDuration = 1 / Math.max(0.1, config.fps);

    if (nextState.timer >= frameDuration) {
      const framesToAdvance = Math.floor(nextState.timer / frameDuration);
      nextState.timer %= frameDuration;
      const wrappedFrame =
        (nextState.currentFrame + framesToAdvance) % config.totalFrames;

      if (
        config.loop === false &&
        nextState.currentFrame + framesToAdvance >= config.totalFrames
      ) {
        nextState.currentFrame = config.totalFrames - 1;
      } else {
        nextState.currentFrame = wrappedFrame;
      }
    }
    return nextState;
  }

  /**
   * Draws the sprite frame to the canvas using preloaded images.
   * Preserves crisp pixel rendering and handles missing/unloaded images gracefully.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    state: SpriteAnimationState,
    x: number,
    y: number,
    width: number,
    height: number,
    loadedImages: Record<string, HTMLImageElement | null>,
    fallbackDraw?: (ctx: CanvasRenderingContext2D) => void,
  ): boolean {
    const config = this.configs[state.currentAction];
    if (!config) {
      fallbackDraw?.(ctx);
      return false;
    }

    const img = loadedImages[config.imageUrl];
    if (!img || !img.complete || img.naturalWidth === 0) {
      if (fallbackDraw) {
        fallbackDraw(ctx);
      } else {
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(x, y, width, height);
      }
      return false;
    }

    const framesPerRow = Math.max(1, Math.floor(img.width / config.frameWidth));
    const safeFrame =
      ((state.currentFrame % config.totalFrames) + config.totalFrames) %
      config.totalFrames;
    const sourceX = (safeFrame % framesPerRow) * config.frameWidth;
    const sourceY = Math.floor(safeFrame / framesPerRow) * config.frameHeight;

    ctx.drawImage(
      img,
      sourceX,
      sourceY,
      config.frameWidth,
      config.frameHeight,
      x,
      y,
      width,
      height,
    );
    return true;
  }
}
