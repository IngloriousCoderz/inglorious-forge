export const entities = {
  player: {
    type: "Player",
    tracks: [
      {
        title: "Theme",
        artist: "Streamed from a URL",
        artwork: "/cover.png",
        src: "/tracks/theme.mp3",
      },
      {
        title: "Missing",
        artist: "A URL that isn't there",
        src: "/tracks/missing.mp3",
      },
    ],
  },
}
