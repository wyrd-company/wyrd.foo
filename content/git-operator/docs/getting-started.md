---
title: Set up git-operator
product: git-operator
---

Use the `git-operator` plugin to tell Claude Code or Codex who you are in a shared Wyrd workspace. The workspace Git shim uses your T3 Code thread's registered operator for commits and pushes made with plain `git`, including when scripts or hooks call it.

## Before you start

Open a T3 Code thread in a workspace with the Git shim and `git operator` command from [workspace-dotfiles](https://github.com/wyrd-company/workspace-dotfiles). Run `git operator list` in the thread to check that your operator handle is configured.

## Install the plugin

### Claude Code

```bash
claude plugin marketplace add wyrd-company/agent-marketplace
claude plugin install git-operator@wyrd-company
```

### Codex

```bash
codex plugin marketplace add wyrd-company/agent-marketplace
codex plugin add git-operator@wyrd-company
```

In an interactive Codex session, open `/hooks`, review the `git-operator` hook, and trust it so Codex can run it. Review it again after an update changes the hook.

## Register your operator

Tell the agent your handle when it asks, or run these commands from the T3 Code thread. Replace `your-handle` with your handle from `git operator list`.

```bash
git operator set your-handle
git operator show
```

`git operator show` prints the handle registered to that thread.

## What the hook shows

At session start, after a resume, and after compaction, the hook tells the agent which operator the thread is registered to. If the thread has no operator but holds a Kynes token that lets it commit as its agent's own bot, the hook repeats what the token says. If it has neither, the hook tells the agent to ask for your handle and register it. The hook stays silent outside T3 Code and in workspaces without `git operator`.
