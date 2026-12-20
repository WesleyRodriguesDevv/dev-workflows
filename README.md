# Dev Workflows

**Review code changes in Codex using your project's criteria.**

Install the **Review** plugin, open a project in your terminal, and describe what you want reviewed. You choose which checks to prioritize, which results are required, and who makes the final decision. Each review is saved locally.

![Codex CLI installs the plugin from the catalog. The review skill coordinates specialists in the selected project and saves the report locally.](docs/diagrams/architecture.svg)

## Installation

You'll need Git, Node.js, and a version of the [Codex CLI](https://learn.chatgpt.com/docs/developer-commands#codex-plugin) that supports `codex plugin`. Clone this repository, register the catalog, and install the plugin once.

### Windows · PowerShell

```powershell
git clone https://github.com/WesleyRodriguesDevv/dev-workflows.git
Set-Location dev-workflows
codex.cmd plugin marketplace add .
codex.cmd plugin add review@dev-workflows
New-Item -ItemType Directory -Force -Path "$HOME/.dev-workflows/reviews" | Out-Null
```

Open the **project you want to review** and start a new session. The additional directory lets Codex save the review history in your home directory.

```powershell
codex.cmd --add-dir "$HOME/.dev-workflows/reviews"
```

<details>
<summary>macOS and Linux</summary>

Run these setup commands in a terminal.

```sh
git clone https://github.com/WesleyRodriguesDevv/dev-workflows.git
cd dev-workflows
codex plugin marketplace add .
codex plugin add review@dev-workflows
mkdir -p "$HOME/.dev-workflows/reviews"
```

Start Codex from the root of the project you want to review.

```sh
codex --add-dir "$HOME/.dev-workflows/reviews"
```

</details>

## Request a review

In Codex, invoke `$review:review-project` or select **review:review-project** from the `/skills` menu. The skill offers an example when you open it before specifying what to review.

> Review this PR. Prioritize performance and flag a p95 latency increase of more than 10% compared with the main branch. Require the integration tests to pass and at least 85% of changed executable lines to be covered. Show me the results, give your assessment, and wait for my decision.

If you're still choosing criteria, ask “Look at what changed and suggest a review plan.”

| Setting | What it controls |
| --- | --- |
| **Scope** | The PR, branch, commit, or local changes to review. |
| **Checks** | Tests, coverage, performance, code quality, compatibility, accessibility, and other checks relevant to the change. |
| **Priorities** | Which checks run first and where to spend more time. |
| **Required criteria** | Which results can block approval. Advisory checks raise warnings. |
| **Approval mode** | In automatic mode, the assessment determines the outcome. In manual mode, you review the assessment and decide. |

![The review starts with a plan, gathers evidence, and archives the assessment. In manual mode, the final decision is added to the same report.](docs/diagrams/review-flow.svg)

## Review history

Each review gets an ID and a `report.md` under `~/.dev-workflows/reviews/`, grouped by project. The report records the plan, evidence, commit, and assessment, including reviews that were cancelled or are pending because a required check could not be completed. In manual mode, your decision is added to the same report.

Ask Codex “Show the latest reviews for this project” or “Record my approval for this review ID.” Codex shows the report path when it finishes. To store reviews elsewhere, set `DEV_WORKFLOWS_ARCHIVE_DIR` and grant Codex write access to that directory at startup.

## Project documentation

- [Catalog and review architecture](docs/arquitetura.md)
- [Instructions for agents working in this repository](AGENTS.md)
- [Optional specialist profiles](plugins/review/agents/README.md)

Run `node --test tests/archive.test.mjs` from the repository root to test the review archive.
