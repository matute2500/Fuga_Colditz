// Estado base del juego

export interface Player {
  id: number;
  name: string;
  color: string;
  pawns: { x: number; y: number }[];
}

export interface GameState {
  players: Player[];
  turn: number;
  // Otros elementos del estado
}

export const initialState: GameState = {
  players: [],
  turn: 0,
};
