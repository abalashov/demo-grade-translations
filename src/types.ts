export type Rating = -2 | -1 | 0 | 1 | 2

export interface QueueItem {
  id: string
  chunkId: string
  input: string
  variant1: string
  variant2: string
  rating: Rating | null
}
