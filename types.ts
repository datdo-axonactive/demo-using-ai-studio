export enum GameState {
  Start = 'start',
  Playing = 'playing',
  GameOver = 'gameOver',
}

export interface Ant {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  angle: number;
  radius: number;
}

export interface Splat {
  x: number;
  y: number;
  radius: number;
  creationTime: number;
  // For a more dynamic look
  shape: { radius: number; angle: number }[];
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  angle: number;
  speed: number;
  radius: number;
}
