# Foresight.ai Connector Status Map

This document tracks all real, stubbed, and planned platform source connectors in Phase 2.

## Real Connectors (Active)

| Platform | Type | Auth Method | Value / Coverage |
| :--- | :--- | :--- | :--- |
| **HackerNews** | Text | Zero-Auth (Algolia) | Tech startups, developer sentiment (High value) |
| **Reddit** | Text | App OAuth / Public feeds | Topic discussion forums, communities (High value) |
| **Twitter/X** | Text | API v2 Bearer Token | Viral topics, breaking alerts (High value) |
| **Discord** | Text | Bot Token (Guild Read) | Dev servers, alpha groups (Medium value) |
| **YouTube** | Video | Data API v3 Key | Video description/title transcripts (Medium value) |
| **TikTok** | Video | Research API Client Key | Gen Z trends, viral memes (Medium value) |
| **Product Hunt** | Platform | GraphQL API Token | New SaaS/app launches (High value) |

---

## Stub Connectors (Awaiting Implementation)

The following 15 connectors are defined as registered stubs to map out future development phases:

1.  **Telegram**: Highly useful for Web3/Crypto and regional channels. Requires Telegram API MTProto or bot token.
2.  **GitHub**: Trending repositories and commit descriptions. Requires GitHub personal access token.
3.  **Substack**: Newsletter articles. Needs public RSS feed parsing.
4.  **LinkedIn**: Professional updates and corporate announcements. Requires LinkedIn Developer Enterprise access.
5.  **Medium**: Tech publication articles. Public RSS/Scraping.
6.  **DevTo**: Developer forum posts. Dev.to public API.
7.  **StackOverflow**: Hot/trending tag tracking. StackExchange API.
8.  **GoogleTrends**: High-level search terms. Scrapers/unsupported API tokens.
9.  **Twitch**: Live stream titles and descriptions. Twitch Developer Client ID.
10. **Spotify (Podcasts)**: Podcast audio transcription references. Spotify Web API.
11. **ApplePodcasts**: Podcast listings. Scrapers/Apple iTunes Search API.
12. **Steam**: Game launch trends. Steam Web API.
13. **Quora**: Topic questions and answers. Web scraping (challenging terms).
14. **Kaggle**: Dataset uploads and machine learning models. Kaggle public API.
15. **HuggingFace**: Trending models and spaces. HuggingFace Hub API.
