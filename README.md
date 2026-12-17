# RepoRoast

Get a playful review of a public GitHub repository, a short checklist and a shareable PNG.

[Try RepoRoast on GitHub Pages](https://sanguinesonal.github.io/RepoRoast/)

The hosted app reads public metadata directly from GitHub in your browser and checks up to 20 commit titles and README size. Where native browser AI is unavailable, select Enable Puter AI and then Generate roast with Puter. Allow the sign-in popup. This optional third-party service uses your Puter account and may incur charges. Prompts contain public project statistics or an issue type, language and proposed change. No API key is bundled. The default rule-based review works without Puter. Run locally for optional Ollama support.

## Run locally

With Node.js 22 or newer, run **npm start** and open http://127.0.0.1:4173. No dependencies or API key required. Run **npm test** for offline tests.

Enter owner/repo, a GitHub repository URL or a username. For usernames we pick the first non-fork among up to 100 recently pushed public repositories. GitHub rate limits apply. Try the sample offline.

## Scoring

The About score measures profile completeness. Description length earns half a point per character, rounded to the nearest whole point and capped at 36. Extra whitespace is ignored. Each of the first four topics adds 6 points. A homepage and a GitHub-detected license add 20 each. This heuristic does not assess writing or code quality. Source inspection is optional and separate from scoring.

## Optional local AI

With Ollama running locally and a model installed, set the OLLAMA_MODEL environment variable to its name before starting. For example in PowerShell run:

    $env:OLLAMA_MODEL = "llama3.2"
    npm start

Both AI modes receive structured metadata and aggregate observations. Raw commit messages, README text and author details stay out of the prompt. If the model fails or times out, built-in lines take over. The score always comes from the checklist.

## Architect review

After a roast, choose **Architect review**. The browser fetches the default branch tree and up to eight of the largest eligible source files (maximum 80,000 bytes each) from public GitHub. The sample uses a local example. Common test, dependency and generated paths are skipped. Each scan costs up to nine extra GitHub API calls.

The review flags possible empty handlers, repeated blocks, dense branches, large files and direct DOM access alongside network calls. Checks use line patterns, vary by language and can misread strings, comments or generated code. Files are never executed. Verify each location before changing code.

Filter by area to see evidence, impact, a proposed change and a test. Supported browsers can generate illustrative refactoring examples using the issue type, file extension and suggested change. No source text is sent to the model. This review does not change the About score.
