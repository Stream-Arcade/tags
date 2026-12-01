import { track } from "./posthog.js";
// src/events.ts
var running;
var listening = false;
function secondsSince(time) {
	return Math.round((Date.now() - time) / 1e3);
}
function onPageHide() {
	if (running) gameAbandoned({ reason: "page_left" }, { instant: true });
}
/** A player opened a new lobby. */
function lobbyCreated(properties = {}) {
	track("lobby_created", properties);
}
/** A player joined an existing lobby; `players` counts them in. */
function lobbyJoined(properties) {
	track("lobby_joined", properties);
}
/**
* A game or round begins for this player. Its properties are sent again with the end, which
* also gets `duration_s`.
*/
function gameStarted(properties) {
	running = {
		properties,
		startedAt: Date.now()
	};
	if (!listening && typeof window !== "undefined") {
		window.addEventListener("pagehide", onPageHide);
		listening = true;
	}
	track("game_started", properties);
}
/** The game ended as it should, with this player's result. */
function gameFinished(properties = {}) {
	const started = running;
	running = void 0;
	track("game_finished", {
		...started?.properties,
		...properties,
		duration_s: started ? secondsSince(started.startedAt) : void 0
	});
}
/**
* The player left a running game. Does nothing when no game is running, so it can be called
* whenever the game view goes away, e.g. in an effect's cleanup.
*/
function gameAbandoned(properties = {}, { instant = false } = {}) {
	const started = running;
	if (!started) return;
	running = void 0;
	track("game_abandoned", {
		...started.properties,
		...properties,
		duration_s: secondsSince(started.startedAt)
	}, { instant });
}
/** The player shared an invite or a result. */
function shareClicked(properties) {
	track("share_clicked", properties);
}
export { gameAbandoned, gameFinished, gameStarted, lobbyCreated, lobbyJoined, shareClicked };
