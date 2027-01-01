---
title: Update from Broam 0.1
product: broam
---

# Update from Broam 0.1

This takes an installation of Broam 0.1 to 0.2. If you have never run 0.1, you need nothing here.

Shares, budgets, the reserve, held threads, overrides, ready work and promotions stay as they are, and work goes on meanwhile. Two things need you: Broam 0.2 gets a copy of the state before it starts, and after the update you decide about each limit by type of work.

## 1. Get ready

Broam is down during steps 2 and 3, and nothing is held then. Do both in one sitting.

1. Check that your Kiroshi Controller is `0.7.0` or later. If it is older, [update Kiroshi](https://wyrd.foo/docs/kiroshi/upgrade-and-rollback) first.
2. Choose the release of 0.2 that you move to, and fetch it: `docker pull ghcr.io/wyrd-company/broam:<version>`.

Run the commands below in the folder of your `compose.yml`. They are for the one of the [setup guide](setup.md#2-start-broam), where the state is in the volume `broam-data`. If it mounts a folder at `/data`, such as `./state:/data`, leave out the line with `docker volume create`, and write `"$PWD/state-0.2"` in the place of `broam-data-0.2` after each `-v`.

## 2. Copy the state and check the copy

The first start of Broam 0.2 converts Broam's files, and Broam 0.1 refuses them from then on. So Broam 0.2 works on a copy, and the state of 0.1 stays as it is, in case you want to go back. Change nothing in `compose.yml` yet.

1. Stop Broam, and copy its state into a new volume:

   ```sh
   docker compose stop broam &&
   docker volume create broam-data-0.2 &&
   docker compose run --rm -T --no-deps --user root -v broam-data-0.2:/new --entrypoint sh broam -ec '
     test -z "$(ls -A /new)" || { echo "There is a copy already. Nothing was copied."; exit 1; }
     cp -a /data/. /new/'
   ```

2. Check the copy, right before you go on to step 3:

   ```sh
   docker compose stop broam &&
   docker compose run --rm -T --no-deps -v broam-data-0.2:/new:ro --entrypoint sh broam -c '
     diff -rq -x "*-shm" /data /new && echo "The copy is up to date." ||
       { echo "The copy is NOT what Broam 0.1 has now. Do not use it."; exit 1; }' &&
   docker compose run --rm -T --no-deps -v broam-data-0.2:/new:ro --entrypoint node broam -e '
     const { DatabaseSync } = require("node:sqlite");
     require("node:fs").cpSync("/new", "/tmp/state", { recursive: true });
     for (const file of ["broam.db", "turns.db"]) {
       const db = new DatabaseSync("/tmp/state/" + file, { readOnly: true });
       if (db.prepare("SELECT count(*) AS tables FROM sqlite_schema").get().tables === 0) throw new Error(file + " is empty");
       console.log(file, db.prepare("PRAGMA integrity_check").get().integrity_check);
     }'
   ```

Go on only when it prints all of this:

```text
The copy is up to date.
broam.db ok
turns.db ok
```

Otherwise, or when you are not sure, make another copy: do this step again from its start, with a name that you have not used yet in the place of `broam-data-0.2`, such as `broam-data-0.2-again`, here and in `compose.yml`. So it goes when Broam 0.1 ran again after you copied, when there is a copy already, and after `No space left on device`, once the disk has room.

To stop here and update another day, run `docker compose up -d broam`. Broam 0.1 goes on with its own state, and the copy is old from then on.

## 3. Start Broam 0.2 on the copy, and update the plugin

Broam's pages and its service belong to one version. Until both are updated, the pages say which of the two is left.

1. In `compose.yml`, change the version at the end of `image:`, and the volume at `/data` to the copy. Name the copy at the end of the file too, and leave `broam-data` there:

   ```yaml
   services:
     broam:
       image: ghcr.io/wyrd-company/broam:<version>
       volumes:
         - ./config.yml:/etc/broam/config.yml:ro
         - broam-data-0.2:/data

   volumes:
     broam-data:
     broam-data-0.2:
       external: true
   ```

   The rest of the file stays as it is. With a folder, the line is `- ./state-0.2:/data`, and nothing changes at the end of the file.
2. Start Broam, and read its log:

   ```sh
   docker compose up -d broam
   docker compose logs --no-log-prefix broam
   ```

   The log begins with the new version and has `✓ Kiroshi` and `✓ Xolotl`. Threads are held again from now on.
3. In your Kiroshi Controller's web interface, open **Plugins**, choose **Update to** with the version beside **Broam**, and choose it again on the page that says what is new. If you added the plugin from a folder or another registry, open **Broam**, choose **Versions** and **Install from a folder or registry**, and give the folder or the version there.
4. Press Broam's icon in T3 Code. It opens four pages: **Budgets**, **Notifications**, **Environments** and **Reporting**.

## 4. Update the hook in each environment

In each environment, run `setup` with the version of the image:

```sh
npx @wyrd-company/broam-hook@<version> setup <Broam's address>
```

From `0.1.2` or later, open threads go on undisturbed. From `0.1.0` or `0.1.1`, the update reaches into them once, as joining does: read [Threads that are open when you join](setup.md#threads-that-are-open-when-you-join) before it.

## 5. Replace each limit by type of work

In Broam 0.1 you could limit a type of work, such as dependency updates at 5%, across all budgets. In 0.2 a budget covers a type of work instead. A limit that you have set goes on holding after the update, with the same figures, until you decide. It stands under **Notifications**, and no new one can be set.

- **Add budget** opens the form of a budget for the type, with the limit's share and **Never borrows** turned on. Press **Add budget** in the form to save it. That ends the limit.
- **Drop the limit** ends it. The work is then held by its other budgets alone.

What is different with a budget:

- **It sets its share aside.** The share comes out of **Unassigned**, and the limit took nothing from anybody. When less is free than the limit allowed, the form begins with what is free and says so, as in **Codex 4%, the limit was 5%**.
- **The work counts there and no longer in its project.** A dependency update in Storefront used Storefront's share until now, and uses the share of **Dependency updates** from then on. Work inside an epic is the exception: it goes on counting in the epic, which the limit held as well.

**Undo** at the bottom of the page brings the limit back, for ten minutes.

## 6. Check your workflows

This concerns you only when workflows of your own [ask Broam for a start](start-work-from-a-workflow.md). A start with an `owner` that has a budget counts there, whatever its type of work. Leave `owner` out of a start whose work should count in the budget for its type.

## What Reporting knows of older weeks

Weeks that ended before the update show what each budget, type of work and person used. Broam 0.1 did not write down the rest. So they have no shares, loans or extra usage, and their scheduled work is in **Nobody registered**. The week in which you update and all later ones have everything.

## Where things are now

| In Broam 0.1, on the one page | In Broam 0.2 |
| --- | --- |
| Held threads, overrides | The [open row](budget-page.md#open-a-row) of their budget, overrides as **Extra usage** |
| A finished epic, with **Undo** | The open row of the budget that has its share |
| A planned epic, a reset to claim, an agent that is not held | **Notifications** |
| Promotions, resets, other limits, models | The [open column](budget-page.md#open-a-column) of their provider |
| **Only measure**, **Remove** beside an environment | The switch **Held to budgets** and **Disconnect**, under **Environments** |
| What each person used | **Reporting** |

## Go back to 0.1

The state of 0.1 is still where it was, as it was when you copied it. What changed after that is in the copy alone: shares, budgets, overrides and the weeks that ended since. Going back deletes neither.

1. Find the name of the volume with the state of 0.1: `docker volume ls` lists it as `<folder>_broam-data`, with the name of the folder in which `compose.yml` is. Check it, and go on only when this prints `ok` twice. For a folder, write `"$PWD/state"` after `-v`.

   ```sh
   docker compose stop broam &&
   docker compose run --rm -T --no-deps -v <folder>_broam-data:/new:ro --entrypoint node broam -e '
     const { DatabaseSync } = require("node:sqlite");
     require("node:fs").cpSync("/new", "/tmp/state", { recursive: true });
     for (const file of ["broam.db", "turns.db"]) {
       const db = new DatabaseSync("/tmp/state/" + file, { readOnly: true });
       if (db.prepare("SELECT count(*) AS tables FROM sqlite_schema").get().tables === 0) throw new Error(file + " is empty");
       console.log(file, db.prepare("PRAGMA integrity_check").get().integrity_check);
     }'
   ```

2. In `compose.yml`, set `image:` back to the version that you had, and the volume at `/data` back to `broam-data`, or to your folder. Then run `docker compose up -d broam`.
3. In each environment, run `setup` again with that version of the hook, as in step 4 above.
4. Decide about the plugin. That of 0.2 goes on showing budgets in threads and above the message box with Broam 0.1. Only its pages need the service of 0.2. To have the page of 0.1, [put the earlier plugin back](#put-the-earlier-plugin-back).

When Broam 0.1 says that a file **was made by a newer version of Broam**, `compose.yml` still names the copy.

### Put the earlier plugin back

Kiroshi has no way back from an update of a plugin, so you remove it and add the earlier version. It then forgets some of what you chose.

1. Open **Broam** under **Plugins** in Kiroshi, and write down:
   - who uses it: required, on by default or optional, and the people or groups when it is not for everyone;
   - where it runs, as **Change where it runs** shows it;
   - under **Settings**, every value, which of them are the **same for all**, and what stands under **Only for owners**;
   - under **Connections**, the **Address** of Broam.
2. Choose **Versions**, and then **Remove Broam**.
3. Under **Plugins**, choose **Add plugin**, and at the end of the list **Add from a folder or registry**. When the plugin came from npm, enter `https://registry.npmjs.org`, `@wyrd-company/kiroshi-plugin-broam` and the version that you had. When it came from a folder or another registry, enter that one, with the earlier version.
4. Choose again who uses it and where it runs, as you wrote it down.
5. Compare **Settings** and **Connections** with what you wrote down, and set what is missing.
6. Press Broam's icon in T3 Code. The page shows your budgets.

A plugin gets its updates from where it came from. So before you update to 0.2 again, remove it once more and add it from the list, with the same notes.

## Delete what you no longer need

Once you are sure that you stay with 0.2, and not before, you can delete the state of 0.1 and copies that you made and did not use. There is no way back after that. [Delete Broam's stored data](setup.md#delete-broams-stored-data) says how to see which one Broam uses now, and how to delete the others by name. Then take `broam-data` out of the end of `compose.yml`.
