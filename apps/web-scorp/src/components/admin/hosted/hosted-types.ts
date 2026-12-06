export type HostedAssetListItem = {
  id: string;
  label: string | null;
  originalName: string | null;
  mimeType: string;
  byteSize: number;
  source: string;
  folderId: string | null;
  createdAt: string;
  uploaderName: string;
};

export function formatHostedBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / (1024 * 1024)).toFixed(1)} Mo`;
}