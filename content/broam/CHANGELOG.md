# Changelog

## 0.1.1

### Fixes

- **Broam answers at once again with many environments.** With about a dozen of them, 0.1.0 could stop answering for up to 15 seconds at a time. Turns then began without being checked against their budget, and threads that were held could go on early. Broam now takes a fraction of a second for the same work. You change nothing.

## 0.1.0

### Breaking

- **If you have a preview, begin with an empty state folder and add the plugin again.**
  
  - **State folder.** This version doesn't take over the folder of a preview and refuses to start on it. Before you start the new image, move both files away, `broam.db` and `turns.db`, or give Broam an empty volume. What people set stays behind in them, such as budgets, shares, limits, labels and overrides, so set it again. Broam measures the present week again by itself, as far back as Xolotl has it. Then run `setup` again in every workspace. Later updates keep the folder.
  - **Plugin.** A preview of the plugin came from GitHub, and Kiroshi takes no version from npm while that one is installed. On the Controller's page, open **Plugins → Broam → Versions**, choose **Remove Broam**, and add it again from npm. Then set again where it runs, and what you required, locked or set for owners. What people set and allowed comes back.

### Features

- **Divide each AI provider's week between your projects, epics and types of work.** Broam reads what Claude, Codex and Antigravity threads in T3 Code use, and holds work back when its budget is used up.
  
  - **Budgets.** A budget is a share of every provider's week. It goes on with what the others are not on course to use, unless you say that one keeps its share. A limit holds one type of work back across all budgets.
  - **Holding.** A budget that closes stops nothing that runs. The next turn of its threads waits, and so does automated work that asks Broam before it begins. Both go on by themselves when the budget opens again, and a person can let one thread go on sooner, by an amount they choose. When Broam is down, it holds nothing back any more after 15 seconds.
  - **What you need.** Xolotl 0.9.5 or later, Kiroshi 0.6.0 or later, and T3 Code. Broam was tested with T3 Code 0.1.18. The machine for Broam needs Docker, and each workspace needs Node.js 26.14.0 or later.
  - **One version for all three parts.** The image `ghcr.io/wyrd-company/broam`, the hook `@wyrd-company/broam-hook` and the plugin `@wyrd-company/kiroshi-plugin-broam` are released together. Install the same version of each, and update them together.
  - **Clocks.** Keep the clocks of all these machines in step. When those of Kiroshi and Broam differ by more than a minute, Broam refuses what the Budget page asks. When a workspace's clock is some seconds behind, a held thread there can wait until a person continues it.
  
  [Set up Broam](https://github.com/wyrd-company/broam/blob/0.1.0/docs/user/setup.md) leads from the first key to the first budget.
- **Join a workspace with one command:** `npx @wyrd-company/broam-hook setup <Broam's address>`.
  
  - **What it changes on the machine.** It pairs the workspace's T3 Code server with Broam, copies one hook file, and enters it in the settings of Claude Code, Codex and Antigravity. With administrator rights that is once for the whole machine for Claude Code and Codex, and with `--user` in your own folders alone. It writes Broam's address and the workspace's token into `~/.config/broam/hook.yml`, which only you can read. Your other hooks stay as they are.
  - **Tools for your agents.** It also adds a server named `broam` under **Settings → Tools** in T3 Code. With it, an agent sees what its budget has left, asks whether work that it wants to hand to another thread may begin, sends an estimate for its epic, and says when the epic is finished. [Tools for coding agents](https://github.com/wyrd-company/broam/blob/0.1.0/docs/user/agent-tools.md) lists them, and says how to switch them off.
  - **Codex can ask you to approve the hook.** Until you do, Codex skips the hook and its threads are not held at the start of a turn. Start `codex` in the workspace and choose **Review hooks**, or type `/hooks`.
  - **Leaving.** `npx @wyrd-company/broam-hook remove` takes out the hook, the tools and the token. When `setup` had a certificate file, the line `ca-file` stays in `hook.yml` and does nothing. Then press **Remove** beside the workspace on the Budget page.
- **See and divide the week in T3 Code Desktop,** with the Kiroshi plugin `@wyrd-company/kiroshi-plugin-broam`.
  
  - **Budget page.** It shows each provider's use, its reset and where the week will end. A provider that Broam could not read yet stands there as **Not read yet**, and budgets don't hold its work until the first reading. You set shares and limits there, and see who lends to whom, which threads are held and which workspaces have joined. The thread list can group and filter by budget and by type of work.
  - **Before a message is sent.** A message that would have to wait stays in the message box, with the reason, the time when the budget opens again, and your choices. This needs a second permission. Under **Settings → Plugins → Broam**, each person presses **Allow** beside **See when you send a message, and hold it back**. It is optional: without it, the message is sent and then held. Kiroshi doesn't give the plugin your message.
  - **In a held thread.** Continue with another provider where the budget has room, let the thread go on by an amount you choose, ask the agent what it needs, or wait.
  - **What the week leaves over.** Mark work as ready, and Broam lets it begin when a provider would otherwise reset with usage left. The page says by when to claim a reset that a provider holds for you, and takes a promotion with its end, so that the forecast is right.
  - **Epics.** The page compares an epic's estimate with its share. An agent can report its epic as finished, or you choose **Finish epic**. The share goes back to the project at once, and a line at the top of the page says so. **Undo** in that line puts it back, until about the end of the following week. See [How projects and epics share the week](https://github.com/wyrd-company/broam/blob/0.1.0/docs/user/projects-and-epics.md).
- **Known limits of this version.**
  
  - **Use outside your workspaces can be charged to your budgets.** Broam finds it when usage rises while no agent works, and then corrects the week. When the same account is used elsewhere mostly while your agents work, Broam can take that use for theirs, also in the weeks after, and [budgets can close early](https://github.com/wyrd-company/broam/issues/121). [Set up Broam](https://github.com/wyrd-company/broam/blob/0.1.0/docs/user/setup.md#5-make-your-first-budget) says how you can tell, and what to do.
  - **An estimate can be a little too low.** While a provider can't be read, Broam estimates its use, and [can miss a few minutes of work](https://github.com/wyrd-company/broam/issues/122).
  - **A provider can be shown as new until its first reset,** also one that you have used before. The Budget page then says **New** in the place of **Add promotion**, so [you can't record a promotion for it](https://github.com/wyrd-company/broam/issues/129) before that reset. Broam still finds a raised limit by itself, only later.
  - **Turns take up to four seconds longer while Broam is stopped behind a reverse proxy.** The hook waits up to two seconds for an answer when a turn begins, and again when it ends.
