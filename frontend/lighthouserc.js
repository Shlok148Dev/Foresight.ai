module.exports = {
  ci: {
    collect: {
      url: ["http://localhost:3000"],
      numberOfRuns: 1,
      chromeFlags: "--no-sandbox --disable-gpu --headless --disable-dev-shm-usage"
    },
    assert: {
      preset: "lighthouse:recommended",
      assertions: {
        // Convert assertions to warnings rather than failures in CI
        "categories:performance": ["warn", { minScore: 0.5 }],
        "categories:accessibility": ["warn", { minScore: 0.7 }],
        "categories:best-practices": ["warn", { minScore: 0.7 }],
        "categories:seo": ["warn", { minScore: 0.7 }]
      }
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};
