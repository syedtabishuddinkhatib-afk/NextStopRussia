import fs from "fs/promises";
import path from "path";

export async function getDirectorySizeBytes(dirPath: string): Promise<number> {
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    let total = 0;
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      if (entry.isFile()) {
        const stat = await fs.stat(full).catch(() => null);
        if (stat) total += stat.size;
      }
    }
    return total;
  } catch {
    return 0;
  }
}

export async function checkStorageQuota(params: {
  dirPath: string;
  incomingBytes: number;
  maxTotalMb: number;
}): Promise<{ allowed: boolean; currentBytes: number; maxBytes: number }> {
  const maxBytes = Math.max(1, params.maxTotalMb) * 1024 * 1024;
  const currentBytes = await getDirectorySizeBytes(params.dirPath);
  return {
    allowed: currentBytes + params.incomingBytes <= maxBytes,
    currentBytes,
    maxBytes,
  };
}
