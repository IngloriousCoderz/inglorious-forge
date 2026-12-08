import { Api } from "../rendering/mount"

export type AudioPlayerError = "aborted" | "network" | "decode" | "unsupported"

export interface AudioPlayerEntity {
  id?: string
  type: string
  src: string | null
  volume: number
  loop: boolean
  title?: string
  artist?: string
  album?: string
  artwork?: string
  isSupported: boolean
  isPlaying: boolean
  isLoading: boolean
  isBlocked: boolean
  currentTime: number
  duration: number | null
  error: AudioPlayerError | null
}

export type AudioPlayerType = {
  create(entity: AudioPlayerEntity, payload: unknown, api: Api): void
  destroy(entity: AudioPlayerEntity): void
  audioPlayerChange(
    entity: AudioPlayerEntity,
    change: Partial<AudioPlayerEntity>,
  ): void
  audioPlayerLoad(entity: AudioPlayerEntity, src: string): void
  audioPlayerPlay(entity: AudioPlayerEntity, payload: unknown, api: Api): void
  audioPlayerPause(entity: AudioPlayerEntity): void
  audioPlayerSeek(entity: AudioPlayerEntity, seconds: number): void
  audioPlayerVolumeChange(entity: AudioPlayerEntity, volume: number): void
  audioPlayerLoopChange(entity: AudioPlayerEntity, loop: boolean): void
}

export declare const AudioPlayer: AudioPlayerType

/**
 * Downloads an audio file whole and returns a `blob:` URL to load into an
 * AudioPlayer. Rejects on a status that isn't OK. Release the URL with
 * `URL.revokeObjectURL` once it's done.
 */
export declare function downloadAudio(
  url: string,
  init?: RequestInit,
): Promise<string>
