# lamacode

[![Tests](https://github.com/SaiNitesh27/lamacode/actions/workflows/test.yml/badge.svg)](https://github.com/SaiNitesh27/lamacode/actions/workflows/test.yml)

Describe one code change, review the proposed file in your browser, and publish it as a draft GitHub pull request. The local Node.js server handles credentials and GitHub calls. Choose OpenAI or a model running through Ollama.

## Try it without credentials

Install Git and Node.js 22 or newer. No runtime packages are required.

```sh
git clone https://github.com/SaiNitesh27/lamacode.git
cd lamacode
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). The offline demo shows a fixed JavaScript change. Switch between **Full file** and **Show changes**. Demo mode cannot publish.

## Connect a repository

1. Use an existing GitHub repository with an initial commit and draft pull request support. Start with a test repository.
2. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) limited to the intended repository. Grant **Contents** and **Pull requests** read and write access. Use a short expiration.
3. Stop the demo with Ctrl+C. Create a local file named `.env` in the project root. Fill in the values privately. Never paste credentials into a prompt, commit them, or share the file.

```dotenv
GH_TOKEN=replace_with_your_token
OLLAMA_MODEL=replace_with_an_installed_local_model_name
```

For local inference, start [Ollama](https://ollama.com/) on the default port 11434 and use the exact model name from `ollama list`. Choose a local coding model with enough context for the whole file.

For hosted inference, remove the OLLAMA_MODEL line and set `OPENAI_API_KEY` instead. Optionally set `OPENAI_MODEL` to a Responses API model. The default is `gpt-4.1-mini`. API charges may apply. Ollama takes precedence if both are set.

Start the configured app in PowerShell, Command Prompt or a Unix shell.

```sh
node --env-file=.env server.js
```

Open the local address again and select **GitHub**. The status indicates configured variables only. The first preview checks access.

## First live edit

| Field | Example |
| --- | --- |
| Repository | your-username/test-repo |
| File path | src/average.js |
| Instruction | Export a function average(values) that returns null for an empty array and rejects non-finite readings. |

Select **Generate preview**. The server reads the default branch at a specific commit. A missing path creates a new file. It sends the instruction, path and existing file to the configured model. Only use code you have permission to share.

Inspect the changed region and full file. To revise, edit the instruction and regenerate. Each preview expires in ten minutes. **Create draft PR** asks for confirmation, checks whether the base changed, then creates a commit on a fresh `lamacode/` branch and opens a draft pull request. Follow the resulting link to review and run tests. The app never merges.

## Boundaries

- One UTF-8 file up to 24,000 bytes per edit. The model sees only that file. Supported extensions are js, mjs, ts, tsx, jsx, py, c, cpp, h, java, go, rs, html, css, md and txt.
- Hidden paths, symlinks, executables and some credential patterns are rejected. Filtering cannot identify every secret. Check your source before requesting a preview.
- The diff groups everything between the common prefix and suffix into one replacement. Counts may include unchanged lines inside that region.
- Treat generated code as untrusted. The app does not execute it. GitHub workflows may run on branch creation, so review the code and repository workflows before publishing.
- Use on a trusted single-user computer. Keep the server on loopback. Do not expose it through a tunnel or shared host. API credentials stay on the server.
- If a request times out or GitHub rejects the PR after branch creation, check the repository for the branch and any existing PR before retrying.

## Tests

Run `npm test` for offline API tests. GitHub Actions also runs a Chrome test that cancels and confirms a simulated publication. The tests use fixtures and require no live credentials.
