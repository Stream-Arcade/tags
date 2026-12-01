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
/** A player opened a new lobby. */
export declare function lobbyCreated(properties?: EventProperties): void;
/** A player joined an existing lobby; `players` counts them in. */
export declare function lobbyJoined(properties: {
    players: number;
} & EventProperties): void;
/**
 * A game or round begins for this player. Its properties are sent again with the end, which
 * also gets `duration_s`.
 */
export declare function gameStarted(properties: GameStartedProperties): void;
/** The game ended as it should, with this player's result. */
export declare function gameFinished(properties?: GameFinishedProperties): void;
/**
 * The player left a running game. Does nothing when no game is running, so it can be called
 * whenever the game view goes away, e.g. in an effect's cleanup.
 */
export declare function gameAbandoned(properties?: EventProperties, { instant }?: {
    instant?: boolean;
}): void;
/** The player shared an invite or a result. */
export declare function shareClicked(properties: ShareClickedProperties): void;
