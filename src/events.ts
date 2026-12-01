import { track } from './posthog.js';

// The events every game sends alike, so one dashboard compares all games. Names and
// properties are listed in infra/docs/analytics.md; a new one goes there first.

/** How the game is played: alone, the daily puzzle, endlessly, on one device, or online. */
export type GameMode = 'solo' | 'daily' | 'endless' | 'local' | 'multiplayer';

/** A game's own properties on top of the shared ones. Never personal data. */
export type EventProperties = Record<string, string | number | boolean | null | undefined>;

export interface GameStartedProperties extends EventProperties {
  mode: GameMode;
  /** Players in the game, 1 when alone. */
  players: number;
}

export interface GameFinishedProperties extends EventProperties {
  /** Needed when the start was not seen, e.g. a game resumed after a reload. */
  mode?: GameMode;
  players?: number;
  /** This player's points. */
  score?: number;
  /** This player's place, 1 = best. Multiplayer only. */
  rank?: number;
  /** Whether this player won or solved the puzzle. */
  won?: boolean;
}

export interface ShareClickedProperties extends EventProperties {
  /** What is shared: the invite to a lobby or a result. */
  content: 'invite' | 'result';
  /** How: copied, through the system's share sheet, or as a link the browser opens. */
  target: 'clipboard' | 'native' | 'link';
}

interface Running {
  properties: GameStartedProperties;
  startedAt: number;
}

// The game on this page, from gameStarted until it is finished or abandoned.
let running: Running | undefined;
let listening = false;

function secondsSince(time: number): number {
  return Math.round((Date.now() - time) / 1000);
}

function onPageHide() {
  // The page goes away mid-game; sent right away, a later batch would never leave.
  if (running) gameAbandoned({ reason: 'page_left' }, { instant: true });
}

/** A player opened a new lobby. */
export function lobbyCreated(properties: EventProperties = {}): void {
  track('lobby_created', properties);
}

/** A player joined an existing lobby; `players` counts them in. */
export function lobbyJoined(properties: { players: number } & EventProperties): void {
  track('lobby_joined', properties);
}

/**
 * A game or round begins for this player. Its properties are sent again with the end, which
 * also gets `duration_s`.
 */
export function gameStarted(properties: GameStartedProperties): void {
  running = { properties, startedAt: Date.now() };
  if (!listening && typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
    listening = true;
  }
  track('game_started', properties);
}

/** The game ended as it should, with this player's result. */
export function gameFinished(properties: GameFinishedProperties = {}): void {
  const started = running;
  running = undefined;
  track('game_finished', {
    ...started?.properties,
    ...properties,
    duration_s: started ? secondsSince(started.startedAt) : undefined,
  });
}

/**
 * The player left a running game. Does nothing when no game is running, so it can be called
 * whenever the game view goes away, e.g. in an effect's cleanup.
 */
export function gameAbandoned(
  properties: EventProperties = {},
  { instant = false }: { instant?: boolean } = {},
): void {
  const started = running;
  if (!started) return;
  running = undefined;
  track(
    'game_abandoned',
    { ...started.properties, ...properties, duration_s: secondsSince(started.startedAt) },
    { instant },
  );
}

/** The player shared an invite or a result. */
export function shareClicked(properties: ShareClickedProperties): void {
  track('share_clicked', properties);
}
