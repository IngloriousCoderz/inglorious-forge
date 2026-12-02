import {
  choiceInAddress,
  countInAddress,
  noteInAddress,
  notePageInAddress,
  pageInAddress,
} from "../types/core/address"

const tanks = ["base", "still"] as const
export const tank: "base" | "still" = choiceInAddress("tank", tanks, "base")
export const seed: number = countInAddress("seed", 1)
export const page: string = pageInAddress()
noteInAddress({ tank, seed })
notePageInAddress("level-2", ["level-1", "level-2"])
