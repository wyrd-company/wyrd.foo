---
title: Set up Broam
product: broam
---

# Set up Broam

In this guide we deploy Broam, add its Kiroshi plugin and open it in T3 Code Desktop, join a T3 Code workspace, create our first budget, watch a thread wait at a closed gate, and grant an override so Broam continues it automatically. At the end we cover troubleshooting, updating to a newer image, taking a workspace out, and removing every piece of Broam.

## Before you start

Make sure these parts are running and reachable over the network:

- **Xolotl `0.9.5` or later** (with your provider accounts added and your workspace's coding agents already routed through it). Broam also runs against Xolotl `0.9.4` without clock translation and logs a reminder on startup to upgrade to `0.9.5`.
- **Kiroshi `0.7.0` or later** running outside the workspaces as a Kiroshi Controller with sign-in enabled, reachable over HTTPS (or localhost HTTP on the same host).
- **T3 Code Desktop** matching your Kiroshi build (Broam's pages and plugin settings appear in T3 Code Desktop when connected to Kiroshi, not in the stock T3 Code web page).
- **A T3 Code workspace** running a T3 Code server reachable from Broam (`t3 serve --lan` or `t3 up`), with Node.js `26.14.0` or later installed so `npx` can run `@wyrd-company/broam-hook`.
- **Docker with Docker Compose** on the machine that will run Broam.

Broam does not hold provider credentials or sign users in. Xolotl keeps provider accounts and measures usage, and Kiroshi signs every change a person makes on Broam's pages.

## 1. Give Broam a Xolotl key

Broam needs a Xolotl client key whose policy grants only the `budget` scope. That key can read usage intervals and hold conversations, and cannot call LLM models or manage other keys.

Create the policy and issue the key in the Xolotl web UI:

1. Open your Xolotl web UI and go to **Policies** → **New policy**.
2. Enter the **Name** `budget`, uncheck **proxy**, check **budget (read usage, hold conversations)**, and choose **Create policy**.
3. Open **Client keys**. Under **Issue a key**, choose policy `budget`, enter client name `broam`, and choose **Issue key**.

Xolotl stores the key in OpenBao at `secret/xolotl/keys/budget/broam` under field `api_key` and never prints it in the browser. (Prefer the CLI? Set `XOLOTL_URL` and load Xolotl's bootstrap admin token from OpenBao `secret/xolotl/admin`, field `token`, into `XOLOTL_ADMIN_TOKEN` without typing it on the command line, then follow [Xolotl's budget service guide](https://wyrd.foo/docs/xolotl/budget-service) to create the `budget` policy and issue the `broam` key.)

Now write that key into a file next to your Broam configuration on the machine that will run Broam, without ever typing or pasting the key onto a command line or into shell history. Because the Broam container runs as non-root UID `10001` (`broam`), make the file readable only by UID `10001`.

If OpenBao (`bao`) is configured on the Broam host, write the key straight from OpenBao into a temporary file in the same folder, check that it is not empty, and move it into place only if every step succeeds (so a failed lookup removes the temporary file and leaves any existing `xolotl-key` untouched):

```sh
mkdir -p broam && cd broam && (
  umask 077 &&
  tmp=$(mktemp ./xolotl-key.XXXXXX) &&
  trap 'rm -f "$tmp"' EXIT &&
  trap 'rm -f "$tmp"; exit 130' INT &&
  trap 'rm -f "$tmp"; exit 143' TERM &&
  bao kv get -field=api_key secret/xolotl/keys/budget/broam > "$tmp" &&
  grep -q '[^[:space:]]' "$tmp" &&
  sudo chown 10001:10001 "$tmp" &&
  sudo chmod 400 "$tmp" &&
  sudo mv -f "$tmp" xolotl-key
)
```

If OpenBao is on another machine, read the key silently from standard input into a temporary file so nothing is echoed to the terminal or recorded in shell history (works in any POSIX shell such as `sh`, `dash`, `bash`, or `zsh`, and removes the temporary file without touching `xolotl-key` if the prompt is interrupted or empty):

```sh
mkdir -p broam && cd broam && (
  umask 077 &&
  tmp=$(mktemp ./xolotl-key.XXXXXX) &&
  trap 'stty echo 2>/dev/null; rm -f "$tmp"' EXIT &&
  trap 'stty echo 2>/dev/null; rm -f "$tmp"; exit 130' INT &&
  trap 'stty echo 2>/dev/null; rm -f "$tmp"; exit 143' TERM &&
  printf 'Xolotl budget key: ' &&
  stty -echo &&
  IFS= read -r key &&
  stty echo &&
  printf '\n' &&
  printf '%s' "$key" > "$tmp" &&
  grep -q '[^[:space:]]' "$tmp" &&
  sudo chown 10001:10001 "$tmp" &&
  sudo chmod 400 "$tmp" &&
  sudo mv -f "$tmp" xolotl-key
)
```

If Broam itself can reach OpenBao, you can point `xolotl.key.vault` at OpenBao in `config.yml` instead of storing `xolotl-key` on disk; see the [Configuration reference](configuration.md#openbao-sign-in-modes).

## 2. Start Broam

In the same `broam/` folder, create `config.yml` (mode `0644`, readable by UID `10001`) from [config-minimal.yml](examples/config-minimal.yml):

```yaml
xolotl:
  url: https://xolotl.example.com
  key:
    file: /run/secrets/xolotl-key
kiroshi:
  url: https://kiroshi.example.com
```

Replace `https://xolotl.example.com` with your Xolotl address and `https://kiroshi.example.com` with the HTTPS address of your Kiroshi Controller. If any service uses a private certificate authority, mount the root CA file into the container and set `ca-file` in `config.yml` (see [config.yml](examples/config.yml) and the [Configuration reference](configuration.md)).

Create `compose.yml` from [compose.yml](examples/compose.yml):

```yaml
services:
  broam:
    image: ghcr.io/wyrd-company/broam:0.2.0
    restart: unless-stopped
    ports:
      - "8420:8420"
    volumes:
      - ./config.yml:/etc/broam/config.yml:ro
      - broam-data:/data
    secrets:
      - xolotl-key

secrets:
  xolotl-key:
    file: ./xolotl-key

volumes:
  broam-data:
```

Using a Docker secret mounts `./xolotl-key` at `/run/secrets/xolotl-key` and makes Docker fail immediately if the file is missing rather than creating an empty directory.

Start Broam and check its logs:

```sh
docker compose up -d
docker compose logs --no-log-prefix broam
```

After a few seconds you should see Broam start listening and confirm Kiroshi, Xolotl, and your provider limits:

```text
broam 0.2.0
- Workspaces  none has joined. In each one, run:
              npx @wyrd-company/broam-hook setup <Broam's address>
- Events      off, because nats is not set
Ready on 0.0.0.0:8420. Nothing waits until someone sets a share or a limit.
✓ Kiroshi     https://kiroshi.example.com
✓ Xolotl      https://xolotl.example.com, with the key budget/broam
✓ Limits      Claude: 5-hour limit 3%, week 0%
              Codex: 5-hour limit 3%, week 0%
```

Check that the health endpoint responds from the host (or through your reverse proxy):

```sh
curl -fsS http://127.0.0.1:8420/healthz
```

Expected output:

```text
ok
```

Note that `/healthz` reports that Broam's HTTP server is running; check `docker compose logs broam` to verify the `✓ Kiroshi` and `✓ Xolotl` lines as well. Put Broam behind HTTPS if workspaces or Kiroshi reach it over a shared network, and keep the address handy (for example `https://broam.example.com`).

## 3. Add the Broam plugin and open it in T3 Code Desktop

Broam's pages run inside **T3 Code Desktop** through your Kiroshi Controller, using the `@wyrd-company/kiroshi-plugin-broam` plugin package published from Broam's repository (under `packages/kiroshi-plugin-broam`).

1. Open your Kiroshi Controller web interface at `https://<kiroshi-host>/controller` and go to **Plugins**.
2. Choose **Add plugin**, find **Broam** in the list (from npm or a GitHub organization you added; note that a plugin installed from one source cannot later be updated from a different source), choose **View**, read what it uses, pick where it runs and who uses it, and press **Add Broam**. With that you agree for everyone, and nobody is asked again.
3. On the **Broam** plugin page, open **Settings** → **Connections** → **Broam**, enter Broam's address in **Address** (for example `https://broam.example.com`), and press **Save connection**. You should see **Saved. Broam can call it now.**

![Kiroshi Controller showing the Broam plugin Settings tab with Broam's address saved under Connections](assets/plugin-connection.png)

4. Open **T3 Code Desktop**. On the welcome screen, choose **Skip for now** to continue without a T3 Code account. On the agent setup page, choose **Start** if a local agent is ready or **Start without an agent** if none is ready.
5. If you still need to connect Desktop to Kiroshi, choose **View → Use Custom Frontend…** (tap **Alt** on Linux or Windows to show the menu). Enter your Kiroshi Controller's root URL (`https://kiroshi.example.com`) and choose **Trust and Use**. On the first connection to an address outside loopback, or if a saved Controller's signing key changed, Desktop opens a second dialog. Compare its fingerprint with the Controller's fingerprint and choose **Trust and Use** again if they match. See [Start Kiroshi and open it in T3 Code Desktop](https://wyrd.foo/docs/kiroshi/getting-started).
6. Choose **Sign in**, which Kiroshi asks for before it shows T3 Code, and sign in in your browser. If Desktop stays on **Finish in your browser**, choose **Signed in, but still waiting here? Enter the code from the browser** and enter the code that the browser shows. See [Use plugins in T3 Code](https://wyrd.foo/docs/kiroshi/use-plugins).
7. Connect your workspace's T3 Code server in **Settings → Environments → Add environment** if it is not already connected.
8. If you made Broam optional when you added it, turn it on in **Settings → Plugins**. Each person does this for themselves.

When it works, Broam's icon, **Budget**, appears at the bottom of T3 Code Desktop's sidebar. Press it. Broam opens with four tabs: **Budgets**, **Notifications**, **Environments** and **Reporting**. **Budgets** shows your provider limits from Xolotl, and **Environments** the command that we run next in each workspace.

## 4. Join a workspace

Inside a workspace where T3 Code is running, run the setup command with Broam's address:

```sh
npx @wyrd-company/broam-hook setup https://broam.example.com
```

Replace `https://broam.example.com` with your Broam address. The first time, `npx` asks `Ok to proceed? (y)` before it installs the package: press Enter. If Broam uses a private certificate authority that Node.js does not already trust, pass `--ca-file <path-to-ca.pem>` (or set `NODE_EXTRA_CA_CERTS`). Pass `--user` if you do not have administrator rights or want to install only in your own home folders. If `setup` cannot tell which Xolotl key an instance uses, pass `--key-file <instance>=<path>` pointing to a mode-`0600` or `0400` file holding that instance's key (or enter it at the hidden prompt in a terminal).

What `setup` does:

1. Checks Broam's `/healthz` endpoint and finds the local running T3 Code server, its installed Claude Code, Codex, and Antigravity provider instances, and their Xolotl client keys.
2. Pairs the T3 Code server with Broam and receives a per-workspace bearer token.
3. Installs a single self-contained hook file and registers hook entries for every provider instance T3 Code has:
   - **Claude Code:** writes `/etc/claude-code/managed-settings.d/broam.json` when running with administrator rights, or updates each instance's `settings.json` with `--user` or when `/etc/claude-code/managed-settings.d/broam.json` already exists with other contents.
   - **Codex:** writes `/etc/codex/hooks.json` when running with administrator rights and that file does not already exist. If `/etc/codex/hooks.json` already exists with other contents, or if you pass `--user` or have no administrator rights, `setup` leaves `/etc/codex/hooks.json` untouched, installs Codex's hook in each instance's `hooks.json` instead, and prints the exact entries someone who manages `/etc/codex/hooks.json` can add.
   - **Antigravity:** adds a `Broam` hook group in each T3 Code Antigravity profile's `config/hooks.json`.
   - Any other hooks already in your user files are preserved byte for byte.
4. Writes `broam-url` and `token` into `~/.config/broam/hook.yml` with mode `0600` (readable only by you), keeping any other settings and comments you already have there (see [hook.yml](examples/hook.yml)).
5. Runs a live trial question through the exact hook command it wrote and prints the round-trip time.
6. Adds [Broam's tools for coding agents](agent-tools.md) to T3 Code, where you find them as `broam` under **Settings → Tools**. If they are switched off there, `setup` leaves them off. The workspace joins and its budgets hold with or without them.

Running `setup` a second time is safe and keeps all of the workspace's budget settings and existing hook entries intact. It leaves the entry in T3 Code's list as it is, so open threads go on undisturbed. Each rejoin issues a fresh workspace token in `~/.config/broam/hook.yml` and a new T3 Code session (active as soon as the trial question uses the new token); if you do not want to wait for the older `client: Broam` session in `t3 auth session list` to expire, you can revoke the older one with `t3 auth session revoke <session-id>`.

Expected output:

```text
✓ Broam 0.2.0 at https://broam.example.com
✓ T3 Code 0.1.18, server "my-workspace"
✓ Claude Code uses the Xolotl key devcontainer/my-workspace
✓ Codex uses the Xolotl key devcontainer/my-workspace
✓ Antigravity uses the Xolotl key devcontainer/my-workspace
✓ Broam reaches this server at http://192.0.2.10:3773
✓ Claude Code        hook installed for the whole machine
✓ Codex              hook installed for the whole machine
✓ Antigravity        hook installed in T3 Code's profile for it
✓ Tools              in T3 Code's list, for every coding agent
✓ Trial question answered by Broam in 42 ms

my-workspace has joined. Broam's Environments page says when each agent last asked, from its next turn on.
There are no budgets yet, so nothing waits now.
```

### Threads that are open when you join

T3 Code takes the new tools into open threads, and that has a price once, when you join. Later updates of the hook leave open threads alone.

- **Claude threads with work in the background,** such as a command that runs on or a subagent, take no messages until that work has ended. T3 Code answers "Claude has background or scheduled work that this model or setting change would cancel." `setup` names these threads. It can't name one that is in the middle of a turn. Let the work end, then send the message again: T3 Code doesn't send a refused message by itself. That goes for messages from other threads too. **Stop** also frees the thread, but it ends the work, and with it the tasks that the thread has delegated.
- **Codex and Antigravity threads** go on, but Broam's tools fail in one that had them already, until its agent session starts again. `setup` doesn't name these threads. To get the tools back, open the thread when its agent has finished, press `Ctrl+K` (`⌘K` on a Mac), choose **Restart agent session**, and send your next message. The conversation is kept. A Codex thread also has the tools again after a few minutes at rest, and every thread has them after T3 Code is started again.

If you can choose the moment, run `setup` when no Claude thread has work in the background. `remove` changes the list as well, so the same goes for it.

### Set up many workspaces with a script

`setup` asks nothing when it doesn't run in a terminal. For a script:

- **One key for every agent:** `--key-file '*=<path>'` gives the key to every provider instance that Broam counts, so the script doesn't have to know which there are. Add `--key-file <instance>=<path>` for one that has a key of its own.
- **The exit code** says what to do next:

  | Exit code | `setup` | `remove` |
  | --- | --- | --- |
  | `0` | The workspace joined. | Everything of Broam's is out, apart from what the output names as kept. |
  | `1` | It could not finish. The output says why. | It could not finish. The output says why. |
  | `2` | The command is wrong. Nothing was changed. | The command is wrong. Nothing was changed. |
  | `3` | The workspace joined and its budgets hold, but T3 Code did not take the tools. Do what the output says and run it again. | All but the tools is out, because T3 Code did not let go of them. Run it again. |

- **Removing without the package:** `dist/cli.mjs` in the package runs by itself. Keep a copy of it, for example beside the settings in a home folder that outlives the machine, and run `node cli.mjs remove` with it when the package is gone. Replace the copy when you update the hook, because an earlier version doesn't recognize what a later one wrote.

### Approve the Broam hooks in Codex

Codex asks you to review new or changed hooks that need approval. Hooks Codex recognizes as system-managed can run without this approval.

Start `codex` in the workspace. If it opens **Hooks need review**, choose **Review hooks** and approve the Broam entries. Use **Trust all and continue** only if you trust every hook listed. You can also type `/hooks` to check that the Broam hooks are active and approve any that still need review.

Open **Environments** in Broam and press the name of your workspace: each coding agent says **Has not asked yet**. Send one short message in a thread of that workspace, and its agent says **Last asked** with the time.

## 5. Make your first budget

1. Open **Budgets** in Broam, and press **Add budget** at the top.
2. Under **Covers**, tick the project that you want to budget.
3. Enter a **Name** (for example `storefront`) and set **Share** (for example `40`). Leave **Reserve** at `10`, or adjust it. The bar above the form shows the week as it would be divided.
4. Press **Add budget**.

![Budgets with the form filled for storefront: a 40% share, a 10% reserve, and storefront ticked under Covers. The bar above it shows storefront with 40%, Unassigned with 50% and the reserve](assets/first-budget.png)

Broam divides the weekly limit across your budgets, **Unassigned**, and **Reserve**. Existing usage from this week counts immediately against the matching project's budget.

**Used elsewhere** at the end of the table is Broam's estimate of what somebody used of the same account outside your workspaces, for example in ChatGPT. It can show late. As a rule, Broam notices such use when usage rises while no agent works, often overnight. It then raises this figure for the whole week and lowers what it charged your budgets.

This fails when the account is used elsewhere mostly while your agents work, for example in the same working hours. If Broam has seen no such rise by the time about 15% of the week is used, it can take that use for your agents' own. It then goes on doing so, also after a later break in which usage rises, and into the next week. You can tell by this: **Used elsewhere** stays near 0% although somebody uses the account, and your budgets fill faster than their work explains and close early. To let the work go on, raise the budget's share, or override the threads that wait. The figures stay too high at least as long as much of the use comes from elsewhere. [An open issue](https://github.com/wyrd-company/broam/issues/121) says what will change.

## 6. See a thread wait and override it

Now let us confirm end-to-end that Broam holds a thread when its budget runs out and continues it automatically when you grant an override:

1. In a thread belonging to the project you just budgeted, send one short message so the thread is active.
2. On **Budgets**, press the share of that project in the bar, lower it below what the project has already used (for example `0`), and press **Save**.
3. Send another message in that thread. It isn't sent: it stays in the message box. Above it stand the reason, such as **storefront has no share of Claude's week**, the time when the budget reopens, and the ways to go on.

![T3 Code Desktop with a message that was not sent in a storefront thread. Above the message box stand the reason, the time when the budget reopens, the amounts 1%, 3%, 5%, Other and No limit, and Send and wait](assets/message-waits.png)

4. Press **Send and wait**. The message goes into the thread, and Broam holds the thread: Xolotl refuses the turn, and the answer names the same reason. In the sidebar the thread shows a **Limited** badge, and on **Budgets** its budget says **1 held**. The budget's row in the thread's details (toggle them in the top-right bar if they are closed) says **Held until ...**, and the override buttons stay above the message box.

![T3 Code Desktop showing a held storefront thread, marked Limited in the thread list, with Held until in the budget's row of the thread's details on the right, and the reason and the override buttons above the message box](assets/held-thread.png)

5. Above the message box, press an amount (for example **5%**, or choose **Other** or **No limit**) to let this thread continue past the closed gate—or raise the project's share back on **Budgets** and press **Save**.

   If you are unsure how much to grant, press **Ask what it needs** first. On a new installation it appears only after your agents have used about 5% of the provider's week, because Broam learns from that what a request costs. Broam asks the agent for a short estimate and tells it to leave the work paused. If it begins the work anyway, Broam stops it before long. If it gets a usable answer, you see a range as a percentage of the weekly limit and a short note (otherwise it says **No estimate**). Asking spends a small turn that the **Reserve** pays for, and the thread stays held afterward until you grant an override, move it to another provider, or its budget reopens.
6. Watch the thread continue on its own: Broam lifts the hold and dispatches the continuation automatically, so do not send the message again. (Only if a held thread shows **Needs a person**—meaning automatic continuation could not run—send a message yourself to resume it.)

You now have Broam measuring usage, enforcing budgets across your workspace's coding agents, and letting operators override individual threads when needed. [What the Budgets page shows](budget-page.md) explains its figures. [Divide the week](divide-the-week.md), [Continue a held thread](held-threads.md) and [Act on a notification](notifications.md) cover daily use, and [Look back at finished weeks](reporting.md) the end of each week. For all configuration options, environment variables, OpenBao authentication modes, and CLI flags, see the [Configuration reference](configuration.md).

## When something is wrong

Look up the message printed by Broam, `broam-hook`, or one of its pages below:

| Symptom or message | Cause and fix |
| --- | --- |
| `<file>, xolotl.key:` followed by `is not there.`, `cannot be read (EACCES)`, or `Xolotl keeps this key in OpenBao, at .../keys/<policy>/<name>, field api_key.` | `xolotl.key` is missing, empty, or not readable by container UID `10001` (`broam`). Verify `./xolotl-key` exists, is non-empty, matches `xolotl.key.file` in `config.yml`, and is owned by UID `10001` (`sudo chown 10001:10001 xolotl-key && sudo chmod 400 xolotl-key`). |
| `<xolotl-url> does not know this key. Copy it again from OpenBao, where Xolotl keeps it. If it is not there, make it: xolotl keys issue` | Xolotl rejected `xolotl.key` with `401`. Issue or copy the key under the `budget` policy and replace `xolotl-key` using [Replacing `xolotl-key`](#replacing-xolotl-key). |
| `... Broam needs a key whose policy has the scope "budget".` | Xolotl returned `403` because the key's policy lacks the `budget` scope. Create a policy with only the `budget` scope, issue a key under it, and replace `xolotl-key` using [Replacing `xolotl-key`](#replacing-xolotl-key). |
| `<url> does not answer.` | Broam or `broam-hook` could not connect to Xolotl, Kiroshi, or Broam. Check the URL, port, firewall, and container networking (`docker compose ps` and `curl -fsS <url>/healthz`). |
| `<url> has a certificate that Broam does not trust. Set ca-file to the root certificate behind it.` | Xolotl, Kiroshi, or OpenBao uses a private CA certificate. Mount the root CA PEM into the Broam container and set `ca-file` in `config.yml`. |
| `<url> has a certificate that Node.js does not trust. Pass --ca-file <file> or set NODE_EXTRA_CA_CERTS.` | `broam-hook setup` connected to a Broam endpoint using a private CA. Re-run `npx @wyrd-company/broam-hook setup <url> --ca-file <path-to-ca.pem>`. |
| `<kiroshi-url> gives no signing key (status ...). It has to be a Kiroshi Controller that signs its calls.` | `kiroshi.url` points to a server that does not publish a Kiroshi Controller signing key. Point `kiroshi.url` at your Kiroshi `0.7.0+` Controller with sign-in enabled. |
| `Broam does not take changes from this Kiroshi. It expects the one at <url>. If this is the right one, change kiroshi.url in Broam's file and restart it.` | Requests came from a different Kiroshi Controller than `kiroshi.url` in `config.yml`. Update `kiroshi.url` to match the Controller you use and restart Broam. |
| `Broam is not connected. Set Broam’s address in Settings → Plugins.` | The Broam plugin in Kiroshi has no **Address** configured yet. Set Broam's address in Kiroshi `/controller` → **Plugins** → **Broam** → **Settings** → **Connections** → **Broam** and press **Save connection**. |
| **Broam can’t be reached**, on Broam's pages or in a thread's details | Kiroshi cannot reach Broam at the configured address, so budgets may not be applied. T3 Code looks again by itself. If it stays, check that Broam is running and reachable from the Kiroshi Controller. |
| `No running T3 Code server was found here. Start it with t3 serve --lan or t3 up and run this again.` | No live T3 Code server was discovered in the workspace. Start T3 Code with `t3 serve --lan` or `t3 up` (or pass `--t3-base-dir <dir>` if you use a custom `T3CODE_HOME`) and run `setup` again. |
| `Broam cannot reach this T3 Code server. It tried ...` | Broam could not connect back to the workspace's T3 Code server. Start T3 Code with `t3 serve --lan` so it listens beyond loopback, or pass `--t3-code-url <address>` with an address reachable from the Broam container. |
| `<agent>: found no gateway in ...` | `setup` found no Xolotl gateway configuration in the instance's environment or global config files (project-level settings are not read). Supply the key with `--key-file <instance>=<path>` (or at the hidden prompt), or configure the agent for Xolotl first and re-run `setup`. |
| `Claude has background or scheduled work that this model or setting change would cancel.` (T3 Code, in a Claude thread) | T3 Code's list of tools changed while Claude had work in the background, as when `setup` added Broam's tools. See [Threads that are open when you join](#threads-that-are-open-when-you-join). |
| `Cannot install machine-wide: ... Run again with --user to install in each provider's home folder instead.` | A system destination such as `/usr/local` or `/etc` is not owned by the administrator (`uid 0`) or is writable by other users, so `broam-hook setup` refuses to write machine-wide hooks there. Re-run with `--user` (and approve `broam-hook` in Codex via `/hooks` if you use Codex). |
| `The Xolotl key <client-id> already belongs to the server "<name>". If that one is gone, disconnect it on Broam's Environments page and run this again.` | Another joined workspace already owns that Xolotl client key. Either issue a separate Xolotl key for this workspace, or open the old workspace under **Environments** in Broam, press **Disconnect**, and re-run `setup`. |
| `<N> turns since <time> started without asking` (under **Environments** and **Notifications**) | A coding agent ran turns without calling `broam-hook`. Press **Copy repair command** there, and run it in that workspace. For Codex, run `/hooks` and approve any Broam hooks that still need review. For Antigravity, make sure the `Broam` hook group is enabled in its `config/hooks.json`. |
| `state-dir: /data is from a preview of Broam, and no released version takes it over.` | The volume was used by a preview from before the first release. Run `docker compose stop broam`, move its files aside with `docker compose run --rm --entrypoint sh broam -c 'mkdir -p /data/preview && mv /data/broam.db* /data/turns.db* /data/preview/'`, start Broam, run `setup` again in each workspace, and set your budgets again. |
| `state-dir: another Broam uses /data.` | Two Broam processes tried to open the same SQLite database in `state-dir`. Stop the existing container before starting a new one. |
| A message that has to wait is sent, and is not kept in the message box with the reasons | Broam did not answer within two seconds, or the plugin is off for you. Look at the budget's row in the thread details, and at **Settings → Plugins → Broam** in T3 Code. |
| `<provider instance> has no model "<model>". It has ...` for a new Gemini model | T3 Code gives its old list of Antigravity's models until an Antigravity thread has begun on that server. Begin one there, and ask for the start again. |
| **Not read yet** below a provider on **Budgets** | Broam has had no reading of this provider's limits, so it does not know how much of the week is used. Budgets do not hold its work until the first reading, and its coding agents say **Not held until its provider is read** under **Environments**. For Claude and Codex, check in Xolotl that the account is signed in and its usage can be read. For Antigravity, begin a thread with it in a workspace that has joined. |
| A model counts on the wrong limit or on none | Broam discovers models from Xolotl automatically, but you can override a limit's model glob list with `pools` in `config.yml` and restart Broam. See [Service settings](configuration.md#service-settings). |

### Replacing `xolotl-key`

Once `xolotl-key` belongs to UID `10001` with mode `0400`, your shell cannot overwrite it directly. Inside your `broam/` folder, write the new key into a mode-`0600` temporary file in the same folder, verify it is non-empty, and swap it into place with the right owner and mode in one chained command so `xolotl-key` is never missing and any failure removes the temporary file while keeping the old key intact:

```sh
(
  umask 077 &&
  tmp=$(mktemp ./xolotl-key.XXXXXX) &&
  trap 'rm -f "$tmp"' EXIT &&
  trap 'rm -f "$tmp"; exit 130' INT &&
  trap 'rm -f "$tmp"; exit 143' TERM &&
  bao kv get -field=api_key secret/xolotl/keys/budget/broam > "$tmp" &&
  grep -q '[^[:space:]]' "$tmp" &&
  sudo chown 10001:10001 "$tmp" &&
  sudo chmod 400 "$tmp" &&
  sudo mv -f "$tmp" xolotl-key
)
```

If OpenBao is not on this machine, read the replacement key silently in any POSIX shell (`sh`, `dash`, `bash`, or `zsh`) instead:

```sh
(
  umask 077 &&
  tmp=$(mktemp ./xolotl-key.XXXXXX) &&
  trap 'stty echo 2>/dev/null; rm -f "$tmp"' EXIT &&
  trap 'stty echo 2>/dev/null; rm -f "$tmp"; exit 130' INT &&
  trap 'stty echo 2>/dev/null; rm -f "$tmp"; exit 143' TERM &&
  printf 'Xolotl budget key: ' &&
  stty -echo &&
  IFS= read -r key &&
  stty echo &&
  printf '\n' &&
  printf '%s' "$key" > "$tmp" &&
  grep -q '[^[:space:]]' "$tmp" &&
  sudo chown 10001:10001 "$tmp" &&
  sudo chmod 400 "$tmp" &&
  sudo mv -f "$tmp" xolotl-key
)
```

Broam itself re-reads `xolotl.key.file` automatically after a `401` or `403` from Xolotl, but Docker Compose's single-file secret mount (`./xolotl-key:/run/secrets/xolotl-key`) stays bound to the replaced file's old inode inside the running container until Broam restarts:

```sh
docker compose stop broam
docker compose up -d broam
```

## Updating Broam

The image, the hook in each workspace and the Kiroshi plugin belong to one release. Update all three to the same version.

**From Broam 0.1,** follow [Update from Broam 0.1](update-from-0-1.md) instead: it begins with a copy of Broam's state.

Broam keeps an exclusive lock on its SQLite database in `/data` and refuses to start a second container on the same state folder (`state-dir: another Broam uses /data.`).

1. In `compose.yml`, change the version at the end of `image:` to the release you want to move to, keeping the same Compose project directory and the same volume at `/data`, so your database stays intact.
2. Pull the new image, stop the running container, and then start the new one:

   ```sh
   docker compose pull broam
   docker compose stop broam
   docker compose up -d broam
   ```

3. Verify the new version in `docker compose logs broam` and check `curl -fsS http://127.0.0.1:8420/healthz`. Workspaces keep working meanwhile.
4. In each workspace, run `npx @wyrd-company/broam-hook@<version> setup <Broam's address>` with the version of the image. If an update changes Broam's tools for agents, it can take up to four hours until new threads have the change.
5. The plugin needs Kiroshi `0.7.0` or later, so update an older Controller first. In its web interface, open **Plugins**, choose **Update to** with the version beside **Broam**, and choose it again on the page that says what is new.

## Taking a workspace out and removing Broam

### Remove one workspace

1. Inside the workspace, remove Broam's hook entries, its tools in T3 Code, the installed hook file, and the `hook.yml` settings:

   ```sh
   npx @wyrd-company/broam-hook remove
   ```

   `remove` takes out only the exact files and entries that `setup` wrote. Any other hooks in your files stay untouched, and any file you edited by hand is kept and named in the output. A `ca-file` in `hook.yml` goes when `setup` wrote it, and stays when you did. If `remove` ends with exit code `3`, T3 Code did not let go of the tools: run it again.

2. Open **Environments** in Broam, press the name of the workspace, and press **Disconnect**, and then **Disconnect** once more. Broam stops following the workspace and deletes its bearer key.
3. End Broam's old session in T3 Code. When you remove a workspace, Broam discards its own credential for it, but T3 Code continues accepting that credential until the session is revoked there or expires. Inside the workspace, list active sessions and revoke each entry whose `client:` line starts with `Broam`:

   ```sh
   t3 auth session list
   t3 auth session revoke <session-id>
   ```

   Replace `<session-id>` with the UUID shown for each `client: Broam` session, then run `t3 auth session list` again to confirm none remain.

### Remove all of Broam

1. Remove each joined workspace as above, confirming `t3 auth session list` no longer lists any `client: Broam` session.
2. On the machine running Broam, write down where its state is, while the container is still there:

   ```sh
   docker inspect --format '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Type}} {{or .Name .Source}}{{end}}{{end}}' "$(docker compose ps -aq broam)"
   ```

   It prints `volume` or `bind`, and then the name of the volume or the path of the folder.
3. Stop and remove the container. This keeps the state:

   ```sh
   docker compose down
   ```

   Confirm `docker compose ps -a` lists no Broam container. To delete the state too, see [Delete Broam's stored data](#delete-broams-stored-data).

4. Delete the local Xolotl budget key file and revoke Broam's key in Xolotl (or remove Broam's OpenBao AppRole and policy if you configured `xolotl.key.vault`):

   ```sh
   sudo rm -f xolotl-key
   ```

   In Xolotl's web UI, open **Client keys** and revoke `budget/broam` (or run `xolotl keys revoke budget/broam` with `XOLOTL_URL` and `XOLOTL_ADMIN_TOKEN` loaded). Confirm `budget/broam` is revoked in Xolotl and `xolotl-key` is gone.

5. Remove the **Broam** plugin in Kiroshi: open `https://<kiroshi-host>/controller` → **Plugins** → **Broam** → **Versions**, press **Remove Broam**, and confirm. Verify **Broam** is no longer listed under **Plugins** and Broam's icon disappears from T3 Code Desktop's sidebar.

### Delete Broam's stored data

This deletes budgets, shares, overrides and measured usage for good. An installation can have left its state in more than one place:

| Where | What it is |
| --- | --- |
| The volume `<folder>_broam-data`, with the name of the folder in which `compose.yml` is | The state since you set Broam up, or that of Broam 0.1 when you updated from it |
| The volume `broam-data-0.2`, or another name that you gave a copy | A copy from the [update from Broam 0.1](update-from-0-1.md) |
| A folder of your own, and copies beside it such as `state-0.2` | The same, when `compose.yml` mounts a folder at `/data` |

1. See which one Broam uses now, with the `docker inspect` command of [Remove all of Broam](#remove-all-of-broam). Keep that one unless you remove Broam.
2. List the volumes with `docker volume ls`. When another Broam runs on this machine, its volumes are there too. Leave every one that you cannot place.
3. Delete each that you want to be rid of by its own name, with `docker volume rm <name>`. Docker refuses one that a container still uses. Delete a folder with `sudo rm -r <folder>`.
4. List them again, and confirm that only what you want to keep is left.
