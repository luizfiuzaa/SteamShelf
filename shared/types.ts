export interface Game {
  id: number
  name: string
  minutes: number
  lastPlayed: number
}

export interface Library {
  profile: { id: string, name: string, avatar: string }
  games: Game[]
}

export interface ProfileBackground {
  background: string | null
  video: { webm: string | null, mp4: string | null } | null
}
