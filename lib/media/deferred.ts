export interface ImageItem {
  /** Positive DB media ID for uploaded images; negative temporary ID for pending local files. */
  id: number;
  url: string;
  file?: File;
}

let tempIdCounter = -1;

export function createPendingImage(file: File): ImageItem {
  return {
    id: tempIdCounter--,
    url: URL.createObjectURL(file),
    file,
  };
}

export function isPendingImage(item?: ImageItem | null): boolean {
  return Boolean(item && item.id < 0 && item.file);
}

export function revokePendingImage(item?: ImageItem | null): void {
  if (item && isPendingImage(item) && item.url.startsWith("blob:")) {
    URL.revokeObjectURL(item.url);
  }
}
