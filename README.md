# lamacode

[![Tests](https://github.com/SaiNitesh27/lamacode/actions/workflows/test.yml/badge.svg)](https://github.com/SaiNitesh27/lamacode/actions/workflows/test.yml)

Generate one source file or edit an existing file from a coding instruction. Run directly on GitHub, or use the local browser interface to review an exact diff before publishing.

[Live generation run](https://github.com/SaiNitesh27/lamacode/actions/runs/50242258964) · [Generated UTF-8 utility and diff](https://github.com/SaiNitesh27/lamacode/pull/1/files)

The first live run generated a JavaScript module, checked its syntax and pushed it to a new branch. The workflow returned a comparison link. A separate GitHub client opened the draft PR.

## Write code on GitHub

1. Open [Actions → Write code](https://github.com/SaiNitesh27/lamacode/actions/workflows/write.yml). You need permission to run workflows. For your own copy, open the same workflow in your repository.
2. Select **Run workflow** on the default branch. Enter a relative path such as `src/average.js` and an instruction such as “Export a named JavaScript function average(values) that returns null for an empty array and rejects non-finite readings.”
3. Leave **Commit the generated file** unchecked for a read-only run. Download **proposal** from the completed run within three days. The archive contains the generated text.
4. To generate and publish in one run, check the box before starting. This authorizes a fresh generation and a new branch. The run summary links to a draft PR or a comparison page if GitHub declines the PR request. Check existing PRs before opening one manually.

The hosted workflow uses Ollama with Qwen2.5-Coder 1.5B on a GitHub runner. No personal API key is needed. This uses Actions capacity and downloads model weights each run. Use short instructions and small files. Inputs and outputs may be visible to others on GitHub. Never enter secrets. The workflow targets the repository it runs in.

The generation job has read-only repository access. A separate job verifies the artifact digest and checks the base commit again before publishing. JavaScript (.js and .mjs) and Python proposals get syntax checks. Other languages receive text checks only. Review and test generated code before merging. A second run may produce different output.

## Review an exact change locally

Install Git and Node.js 22 or newer. No runtime packages are required.

```sh
git clone https://github.com/SaiNitesh27/lamacode.git
cd lamacode
```

## Connect a repository

1. Use an existing GitHub repository with an initial commit and draft pull request support. Start with a test repository.
2. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) limited to the intended repository. Grant **Contents** and **Pull requests** read and write access. Use a short expiration.
3. Create a local file named `.env` in the project root. Fill in the values privately. Never paste credentials into a prompt, commit them, or share the file.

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

Open [the local editor](http://127.0.0.1:4173). The status indicates configured variables only. The first preview checks access.

## Local edit example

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
