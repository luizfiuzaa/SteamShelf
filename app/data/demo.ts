import type { Library } from '~~/shared/types'

// Ordem da biblioteca de exemplo, do mais recente ao mais antigo.
const games: [number, string, number][] = [
  [1245620, 'Elden Ring', 7680],
  [1091500, 'Cyberpunk 2077', 3870],
  [367520, 'Hollow Knight', 0],
  [1174180, 'Red Dead Redemption 2', 5532],
  [1145360, 'Hades', 0],
  [413150, 'Stardew Valley', 12744],
  [292030, 'The Witcher 3: Wild Hunt', 6930],
  [504230, 'Celeste', 0],
  [1086940, "Baldur’s Gate 3", 8761],
  [620, 'Portal 2', 900],
  [814380, 'Sekiro: Shadows Die Twice', 0],
  [588650, 'Dead Cells', 762],
  [105600, 'Terraria', 10835],
  [646570, 'Slay the Spire', 0],
  [275850, "No Man’s Sky", 510],
  [397540, 'Borderlands 3', 0],
  [2215430, 'Ghost of Tsushima', 1834],
  [1151640, 'Horizon Zero Dawn', 0],
  [268910, 'Cuphead', 723],
  [632360, 'Risk of Rain 2', 63],
  [892970, 'Valheim', 0],
  [48000, 'Limbo', 344],
  [250900, 'The Binding of Isaac: Rebirth', 2100],
  [1057090, 'Ori and the Will of the Wisps', 0],
  [379720, 'DOOM', 880],
  [374320, 'Dark Souls III', 2733],
  [242760, 'The Forest', 0],
  [552520, 'Far Cry 5', 0],
  [252490, 'Rust', 5820],
  [237930, 'Transistor', 47],
  [440, 'Team Fortress 2', 15600],
  [730, 'Counter-Strike 2', 37850],
  [400, 'Portal', 215],
  [570, 'Dota 2', 0],
  [230410, 'Warframe', 1679],
  [945360, 'Among Us', 960],
]

export const demo: Library = {
  profile: { id: 'demo', name: 'PixelFox', avatar: '/fox.svg' },
  games: games.map(([id, name, minutes], index) => ({
    id, name, minutes, lastPlayed: minutes ? 1767225600 - 86400 * index : 0,
  })),
}
