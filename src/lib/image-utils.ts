export type ImageFormat = "webp" | "png" | "jpeg" | "avif" | "bmp" | "ico";

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ResizeOptions {
  width?: number;
  height?: number;
  maintainAspectRatio: boolean;
  maxWidth?: number;
  maxHeight?: number;
}

export interface FilterOptions {
  brightness?: number;
  contrast?: number;
  rotation?: 0 | 90 | 180 | 270;
  flipHorizontal?: boolean;
  flipVertical?: boolean;
}

/**
 * 计算调整后的尺寸，保持宽高比
 */
export function calculateDimensions(
  original: ImageDimensions,
  target: ResizeOptions
): ImageDimensions {
  let { width, height } = original;
  const {
    width: targetWidth,
    height: targetHeight,
    maintainAspectRatio,
    maxWidth,
    maxHeight,
  } = target;

  if (maintainAspectRatio) {
    if (targetWidth && !targetHeight) {
      height = Math.round((targetWidth / width) * height);
      width = targetWidth;
    } else if (targetHeight && !targetWidth) {
      width = Math.round((targetHeight / height) * width);
      height = targetHeight;
    } else if (targetWidth && targetHeight) {
      const ratio = Math.min(targetWidth / width, targetHeight / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }
  } else {
    if (targetWidth) width = targetWidth;
    if (targetHeight) height = targetHeight;
  }

  // 应用最大尺寸限制
  if (maxWidth && width > maxWidth) {
    if (maintainAspectRatio) {
      height = Math.round((maxWidth / width) * height);
    }
    width = maxWidth;
  }
  if (maxHeight && height > maxHeight) {
    if (maintainAspectRatio) {
      width = Math.round((maxHeight / height) * width);
    }
    height = maxHeight;
  }

  return { width, height };
}

/**
 * 检测浏览器对图片格式的支持
 */
export async function checkFormatSupport(format: ImageFormat): Promise<boolean> {
  if (format === "png" || format === "jpeg" || format === "webp") return true;

  // ICO 格式需要特殊处理，浏览器通常不支持直接导出
  if (format === "ico") return false;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        resolve(blob !== null && blob.type === `image/${format}`);
      },
      `image/${format}`,
      1
    );
  });
}

/**
 * 应用图片滤镜和变换
 */
export function applyFilters(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  filters: FilterOptions
): void {
  const { brightness = 100, contrast = 100, rotation = 0, flipHorizontal, flipVertical } = filters;

  // 应用旋转
  if (rotation === 90 || rotation === 270) {
    canvas.width = image.naturalHeight;
    canvas.height = image.naturalWidth;
  } else {
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
  }

  ctx.save();

  // 设置变换原点到画布中心
  ctx.translate(canvas.width / 2, canvas.height / 2);

  // 旋转
  if (rotation) {
    ctx.rotate((rotation * Math.PI) / 180);
  }

  // 翻转
  const scaleX = flipHorizontal ? -1 : 1;
  const scaleY = flipVertical ? -1 : 1;
  ctx.scale(scaleX, scaleY);

  // 应用亮度和对比度滤镜
  if (brightness !== 100 || contrast !== 100) {
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
  }

  // 绘制图片（从中心点绘制）
  const drawWidth = rotation === 90 || rotation === 270 ? image.naturalHeight : image.naturalWidth;
  const drawHeight = rotation === 90 || rotation === 270 ? image.naturalWidth : image.naturalHeight;
  ctx.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);

  ctx.restore();
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

/**
 * 计算压缩率
 */
export function calculateCompressionRatio(originalSize: number, newSize: number): string {
  if (originalSize === 0) return "0%";
  const ratio = ((originalSize - newSize) / originalSize) * 100;
  return ratio > 0 ? `-${ratio.toFixed(1)}%` : `+${Math.abs(ratio).toFixed(1)}%`;
}
