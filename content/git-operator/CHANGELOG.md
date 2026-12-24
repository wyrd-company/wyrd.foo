# Changelog

## 0.1.1

### Features

- In a thread that commits as its agent's own bot by a Kynes token, repeats what the token says instead of telling the agent to ask for an operator. It needs `git operator bot` from workspace-dotfiles, and works as before without it.

## 0.1.0

### Features

- First release: a SessionStart hook for Claude Code and Codex that tells the agent which git operator its T3 Code thread commits as, or asks it to have the user register one with `git operator set`.
