# RepoRoast

Get a playful review of a public GitHub repository, a short checklist and a shareable PNG.

[Try RepoRoast on GitHub Pages](https://sanguinesonal.github.io/RepoRoast/)

The hosted app reads public metadata directly from GitHub in your browser and checks up to 20 commit titles and README size. On browsers with the Prompt API, select **Generate AI roast** to run an on-device model. A first-time model download may be required. Other browsers get a rule-based review. Run locally for optional Ollama support.

## Run locally

With Node.js 22 or newer, run **npm start** and open http://127.0.0.1:4173. No dependencies or API key required. Run **npm test** for offline tests.

Enter owner/repo, a GitHub repository URL or a username. For usernames we pick the first non-fork among up to 100 recently pushed public repositories. GitHub rate limits apply. Try the sample offline.

## Scoring

The About score measures profile completeness. Description length earns half a point per character, rounded to the nearest whole point and capped at 36. Extra whitespace is ignored. Each of the first four topics adds 6 points. A homepage and a GitHub-detected license add 20 each. This heuristic does not assess writing or code quality. RepoRoast never downloads source code.

## Optional local AI

With Ollama running locally and a model installed, set the OLLAMA_MODEL environment variable to its name before starting. For example in PowerShell run:

    $env:OLLAMA_MODEL = "llama3.2"
    npm start

Both AI modes receive structured metadata and aggregate observations. Raw commit messages, README text and author details stay out of the prompt. If the model fails or times out, built-in lines take over. The score always comes from the checklist.
