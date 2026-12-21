// Where the pointer is on the achievements grid, so the cards next to the one being pointed at can lean
// away from it (see AchievementCard). `on` is false when no card is pointed at. The place is in the
// browser window's coordinates.
export const field = $state({ on: false, x: 0, y: 0 });
