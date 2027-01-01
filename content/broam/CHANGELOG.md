# Changelog

## 0.2.0

### Breaking

- **Copy the state directory before you update, and update the service and the plugin together.** The first start converts Broam's files, and Broam 0.1 refuses them from then on. So start Broam 0.2 on a copy, and keep the state of 0.1 as the way back. Until both are updated, the pages say which of the two is left, and threads are held as before. The plugin needs Kiroshi 0.7.0. [Update from Broam 0.1](https://wyrd.foo/docs/broam/update-from-0-1) has each step, and the way back.
- **Budgets for types of work replace limits by type of work.** A limit that you have set goes on holding after the update, and stands under **Notifications** until you give the type a budget or drop the limit. No share changes by itself, and no new limit can be set.
  
  - **For workflows of your own.** Leave `owner` out of a start to have the work count by its type. An `owner` that has a budget comes first. One that has none counts in the budget that covers the type, and no longer in Unassigned.
  - **For other programs that call Broam as its pages do.** Each page has a read of its own in place of `overview`, and a change of a promotion takes `pools` in place of `pool`.

### Features

- **A budget can cover types of work.** Give dependency updates 10% of every week, and every dependency update counts there, in whatever project it is done. What a thread was given itself, or has from the thread that started it, still comes first, so an update inside an epic stays the epic's.
  
  - **Never borrows** is a new switch of every budget. With it, a budget closes at its share until the reset, whatever the others would lend.
  - **The form of a budget** has everything in one place: its name, its share, both switches and what it covers. The bar above it follows as you move the slider. For types of work it shows what they used last week.
  - **In a thread's details,** another type of work says to which budget it moves the thread before you save. A thread that you took out of its budget can go by its type again.
  - **A thread without a budget** is no longer told that "Unassigned" has used its share. Its reason reads "Work without a budget has used its 10% of Codex's week".
- **Broam has four pages, and a dot on its icon when something needs you.**
  
  - **Budgets** shows the week by provider. Usage is grey, and only trouble has a colour. Open a budget to see its held threads, its loans and its extra usage, and a provider to see its limits, resets and promotion. Before you save a share, you see what it opens or closes on each allowance.
  - **Notifications** lists what needs a person, each with what to do about it. The dot is there for as long as the list has something, also while the page is closed, and its tooltip says what it is.
  - **Environments** has a line for each environment, those with a problem first. A switch holds it to budgets, and an open line has its agents, its addresses and **Disconnect**.
- **Reporting, the fourth page, shows six finished weeks of each provider.** See which share was too small, which was too large and what was left to expire, by budget, type of work or person. Extra usage stands beside the person whose threads used it, and what workflows and scheduled tasks began has a row of its own. Each week stays as it ended, whatever somebody changes later. Weeks from before the update have only what each budget, type of work and person used.
- **Tell Broam when a provider announces a reset.** **Expect a reset** in a provider's open column takes its time. Until then budgets lend more and ready work starts before it, so that less of the week is lost. Shares and the reserve stay as they are. When the reset does not come, a notification says so.
- **Each limit inside a provider's week shows as what it is.** Antigravity's two allowances, **Gemini models** and **Claude and GPT models**, have a line each, and **Separate shares** in its open column gives a budget another share of each. Claude's Fable limit shows as a part of Claude's week, which is 50%. `part` in `pools` of the configuration corrects that.
- **Antigravity's two allowances have the names that people use,** "Gemini models" and "Claude and GPT models", and stand in this order. A reason or an event says "Antigravity's Gemini models". Broam called them "Gemini" and "Antigravity, other models" before. The IDs of the pools are the same.

## 0.1.4

### Features

- **The plugin for T3 Code needs Kiroshi 0.7.0.** Update Kiroshi's Controller first. Until you do, stay on the plugin of 0.1.3: it works with the service and the hook of 0.1.4, which do not change. Nobody has to allow the plugin anything any more: whoever adds it agrees for everyone.
  
  **A thread's budget is one row in its details,** like T3 Code's own. It says what the budget has used of its share, or until when the thread waits. A press shows why, and the ways on. A thread without a budget has no row and nothing in the thread list, where it said **Unassigned** before.
  
  **Set budget** is in a thread's menu in the sidebar.
  
  **The thread list keeps its budgets while Broam starts again.** Before, the column was gone until you turned it on again.

## 0.1.3

### Fixes

- **Ready work is offered again when the environment that took it is gone.** When a workflow stopped after its start was admitted and before the thread began, no other environment could ever begin that work. Now another one gets the work of a project or an epic when the first has not asked for a day. This needs the first to be held to budgets, and an agent's delegates and workflows stay where they are. If the first comes back later and starts its thread after all, Broam refuses that thread, so the work is not done twice. You change nothing in your workflows.
- **You can record a promotion in a provider's first week.** A provider that is marked **New** has **Add promotion** beside that now. If 0.1.1 already marked a provider as new by mistake, because Broam had read it before your first budget, it keeps that mark until its next week. You can add its promotion at once all the same.
- **An automated thread that waits for another automated run says so.** The Budget page listed it as held, but its details showed nothing. They give the reason now, say **Held until that run ends**, and an override lets it go on sooner. Above the message box it has no choices, because a message of yours goes at once.
- **The forecast waits until Broam has measured enough.** On the first day of a week Broam forecasts from the week before. It did so even when it had measured only a few hours of that week. After one busy evening the page could say that the new week runs out, and after a quiet one ready work could start. Now a week counts only when at least six days of it were measured. A week that a reset cut short is passed over for the one before it. On a new installation the page says **Not enough data** until a day was measured.
- **Broam has its own icon in T3 Code.** The sidebar, and **Budget** in the filter menu of the thread list, show a gem in a ring of seven segments, one for each day of the week, in place of the pie chart.
- **A short limit is named by its real length.** Codex could show a "0-hour limit". A limit shorter than an hour is now named in minutes, and one without a length is left out.
- **A reset to claim says what it is for, and is offered only when it helps.** The Budget page told people to claim a Claude reset for Claude's week when the reset was for Fable alone, and it did so days ahead, from a forecast. Now it lists "2 Fable resets", and asks for a claim only when a limit that the reset refills is down to its reserve, or within a day of its expiry. This needs Xolotl 0.9.6. With an older one the page says "Limit unknown", and asks for a claim only before the reset expires. The event `broam.reset.due` follows the same rule, and has the new fields `name` and `refills`.
- **An update of the hook leaves open threads alone.** Each update changed Broam's entry in T3 Code's list of tools. T3 Code then refused every message to a Claude thread that had work in the background, and Broam's tools failed in open Codex and Antigravity threads. The entry now stays the same.
  
  - **Once more, with this update.** It replaces the entry a last time, and threads that are open then need your help:
    - **Claude threads with work in the background** take no messages until that work has ended. `setup` names them. Let the work end, then send the message again.
    - **Codex and Antigravity threads** go on, but Broam's tools fail in them. To get the tools back, open the thread when its agent has finished, press `Ctrl+K` (`⌘K` on a Mac), choose **Restart agent session**, and send your next message. The conversation is kept.
  
    See [Threads that are open when you join](https://wyrd.foo/docs/broam/setup#threads-that-are-open-when-you-join).
  - **For scripts.** `setup` and `remove` end with exit code 3 when T3 Code did not take the tools or let go of them, so that a script can run them again. `--key-file '*=<path>'` gives one key to every agent. A copy of `dist/cli.mjs` can run `remove` after the package is gone.
  - **Leaving.** `remove` takes out the `ca-file` that `setup` wrote. One written by 0.1.0 or 0.1.1 stays, and does nothing.

## 0.1.2

This version was not published. Everything that was meant for it is in 0.1.3.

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
