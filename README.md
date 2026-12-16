# RepoRoast

Get a playful review of a public GitHub repository, a short checklist and a shareable PNG.

[Try RepoRoast on GitHub Pages](https://sanguinesonal.github.io/RepoRoast/)

The hosted app reads public metadata directly from GitHub in your browser and uses built-in roast lines. Run locally for optional Ollama support.

## Run locally

With Node.js 22 or newer, run **npm start** and open http://127.0.0.1:4173. No dependencies or API key required. Run **npm test** for offline tests.

Enter owner/repo, a GitHub repository URL or a username. For usernames we pick the first non-fork among up to 100 recently pushed public repositories. GitHub rate limits apply. Try the sample offline.

## Scoring

The About score awards 25 points each for a description, topics, homepage URL and GitHub-detected license. It measures presence only. RepoRoast never downloads source code.

## Optional local AI

With Ollama running locally and a model installed, set the OLLAMA_MODEL environment variable to its name before starting. For example in PowerShell run:

    $env:OLLAMA_MODEL = "llama3.2"
    npm start

Only checklist labels and booleans go to the model. If the model fails or times out, built-in lines take over. The score always comes from the checklist.
