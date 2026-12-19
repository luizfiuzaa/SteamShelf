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
