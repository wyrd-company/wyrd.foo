# Changelog

## 0.1.1

### Features

- Updates the mnemonic server from 1.0.0 to 1.2.1. A path in `EMBED_BASE_URL` is now kept, where it was dropped before.
- Adds a Codex plugin, installed with `codex plugin add mnemonic@wyrd-company`. It runs the same envconsul script and forwards the variables the server needs.

## 0.1.0

### Breaking

- First release: the mnemonic 1.0.0 MCP server for Claude Code and Codex, started under envconsul so its Xolotl embedding key comes from Vault.
