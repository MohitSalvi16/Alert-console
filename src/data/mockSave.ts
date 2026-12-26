export type SaveFn = (id: string, note: string, failureRate: number) => Promise<void>

export const SAVE_DELAY_MS = 800

/** Stands in for the backend: settles after 800 ms, rejecting at `failureRate` (0 to 1). */
export const mockSave: SaveFn = (id, _note, failureRate) =>
  new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < failureRate) reject(new Error(`Could not save ${id}`))
      else resolve()
    }, SAVE_DELAY_MS)
  })
