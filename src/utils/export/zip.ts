import { strToU8, zipSync } from 'fflate'
import { loadRepertoireExport, loadTrainProgressExport } from './payload'

export function exportFilename(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `chess-opening-trainer-data-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.zip`
}

export async function buildExportZip(options: {
  repertoire: boolean
  trainProgress: boolean
}): Promise<Uint8Array> {
  const files: Record<string, Uint8Array> = {}
  if (options.repertoire) {
    files['repertoire.json'] = strToU8(JSON.stringify(await loadRepertoireExport(), null, 2))
  }
  if (options.trainProgress) {
    files['train-progress.json'] = strToU8(JSON.stringify(await loadTrainProgressExport(), null, 2))
  }
  return zipSync(files)
}

export function downloadExportZip(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([Uint8Array.from(bytes)], { type: 'application/zip' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
