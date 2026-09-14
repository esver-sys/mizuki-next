/**
 * ICO 文件格式转换器
 * ICO 格式支持多尺寸图标，常用于 favicon 和应用图标
 */

export type IcoSizePreset = "favicon" | "app-icon" | "custom";

export interface IcoSize {
  width: number;
  height: number;
}

/**
 * 获取推荐的 ICO 尺寸
 */
export function getRecommendedIcoSizes(preset: IcoSizePreset): IcoSize[] {
  switch (preset) {
    case "favicon":
      return [
        { width: 16, height: 16 },
        { width: 32, height: 32 },
        { width: 48, height: 48 },
      ];
    case "app-icon":
      return [
        { width: 16, height: 16 },
        { width: 32, height: 32 },
        { width: 48, height: 48 },
        { width: 64, height: 64 },
        { width: 128, height: 128 },
        { width: 256, height: 256 },
      ];
    case "custom":
      return [{ width: 32, height: 32 }];
    default:
      return [{ width: 32, height: 32 }];
  }
}

/**
 * 将图片转换为 ICO 格式
 */
export async function convertToIco(image: HTMLImageElement, sizes: IcoSize[]): Promise<Blob> {
  // 生成所有尺寸的 PNG 图标
  const pngBlobs: Blob[] = [];

  for (const size of sizes) {
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("无法获取 Canvas 上下文");
    }

    // 使用高质量缩放
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // 绘制缩放后的图片
    ctx.drawImage(image, 0, 0, size.width, size.height);

    // 转换为 PNG Blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error("PNG 转换失败"));
        },
        "image/png",
        1
      );
    });

    pngBlobs.push(blob);
    canvas.width = canvas.height = 0;
  }

  // 构建 ICO 文件
  return buildIcoFile(pngBlobs, sizes);
}

/**
 * 构建 ICO 文件格式
 */
async function buildIcoFile(pngBlobs: Blob[], sizes: IcoSize[]): Promise<Blob> {
  const iconCount = pngBlobs.length;

  // ICO 文件头（6 字节）
  const header = new ArrayBuffer(6);
  const headerView = new DataView(header);
  headerView.setUint16(0, 0, true); // Reserved (0)
  headerView.setUint16(2, 1, true); // Image type (1 = ICO)
  headerView.setUint16(4, iconCount, true); // Number of images

  // 读取所有 PNG 数据
  const pngDataArray = await Promise.all(pngBlobs.map((blob) => blob.arrayBuffer()));

  // 计算每个图标的目录条目和偏移量
  const iconDirSize = 16 * iconCount; // 每个目录条目 16 字节
  let currentOffset = 6 + iconDirSize; // 文件头 + 所有目录条目

  const iconDirs: ArrayBuffer[] = [];
  const iconData: ArrayBuffer[] = [];

  for (let i = 0; i < iconCount; i++) {
    const size = sizes[i];
    const pngData = pngDataArray[i];

    // 创建图标目录条目（16 字节）
    const dirEntry = new ArrayBuffer(16);
    const dirView = new DataView(dirEntry);

    // 尺寸（0 表示 256）
    dirView.setUint8(0, size.width >= 256 ? 0 : size.width);
    dirView.setUint8(1, size.height >= 256 ? 0 : size.height);
    dirView.setUint8(2, 0); // Color palette (0 = no palette)
    dirView.setUint8(3, 0); // Reserved
    dirView.setUint16(4, 1, true); // Color planes
    dirView.setUint16(6, 32, true); // Bits per pixel
    dirView.setUint32(8, pngData.byteLength, true); // Image data size
    dirView.setUint32(12, currentOffset, true); // Image data offset

    iconDirs.push(dirEntry);
    iconData.push(pngData);

    currentOffset += pngData.byteLength;
  }

  // 合并所有数据
  const totalSize = 6 + iconDirSize + pngDataArray.reduce((sum, data) => sum + data.byteLength, 0);
  const icoData = new Uint8Array(totalSize);

  let offset = 0;

  // 写入文件头
  icoData.set(new Uint8Array(header), offset);
  offset += 6;

  // 写入所有目录条目
  for (const dir of iconDirs) {
    icoData.set(new Uint8Array(dir), offset);
    offset += 16;
  }

  // 写入所有图标数据
  for (const data of iconData) {
    icoData.set(new Uint8Array(data), offset);
    offset += data.byteLength;
  }

  return new Blob([icoData], { type: "image/x-icon" });
}
