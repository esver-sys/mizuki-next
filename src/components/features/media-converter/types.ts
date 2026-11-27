export type MediaMode = "image" | "video";

const IMAGE_MIME_RE = /^image\/(png|jpeg|webp|gif)$/;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)$/i;
const VIDEO_EXT_RE = /\.(mp4|m4v|mov|mkv|webm|avi|mpeg|mpg|ts|mts|m2ts|flv|ogv)$/i;

export function isSupportedImageFile(file: File): boolean {
  return IMAGE_MIME_RE.test(file.type) || (file.type === "" && IMAGE_EXT_RE.test(file.name));
}

export function isSupportedVideoFile(file: File): boolean {
  return file.type.startsWith("video/") || VIDEO_EXT_RE.test(file.name);
}

export function classifyMediaFiles(files: File[]): { images: File[]; videos: File[] } {
  const images: File[] = [];
  const videos: File[] = [];
  for (const file of files) {
    if (isSupportedImageFile(file)) images.push(file);
    else if (isSupportedVideoFile(file)) videos.push(file);
  }
  return { images, videos };
}
