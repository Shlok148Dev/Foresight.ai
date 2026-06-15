module.exports = {
  ci: {
    collect: {
      url: ["http://localhost:3000"],
      numberOfRuns: 1,
      chromeFlags: "--no-sandbox --disable-gpu --headless --disable-dev-shm-usage"
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};
