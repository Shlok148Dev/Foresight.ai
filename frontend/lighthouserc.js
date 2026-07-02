module.exports = {
  ci: {
    collect: {
      url: ["http://localhost:3000"],
      numberOfRuns: 1,
      chromeFlags: "--no-sandbox --disable-gpu --headless --disable-dev-shm-usage"
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.5 }],
        "categories:accessibility": ["error", { minScore: 0.7 }],
        "categories:best-practices": ["error", { minScore: 0.7 }],
        "categories:seo": ["error", { minScore: 0.7 }]
      }
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};

