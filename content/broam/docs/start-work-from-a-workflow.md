---
title: Start work from a workflow
product: broam
---

# Start work from a workflow

A workflow of your own can ask Broam before it starts a T3 Code thread. The thread then begins when its budget has room, with the model that Broam picks from those you allow, and [ready work](leftover-usage.md#mark-work-as-ready) can begin at all. A thread that a workflow starts without asking is held at its first turn, like any other. An agent that hands work to another thread asks with [Broam's tools](agent-tools.md) instead.

Two definitions hold every member, value and error:

- [http-api.openapi.yml](definitions/http-api.openapi.yml): the HTTP API, in OpenAPI 3.1. A workflow uses the parts **Starts** and **Gates**.
- [gate-events.schema.v1.json](definitions/gate-events.schema.v1.json): the events, as a JSON Schema.

Ignore members, event types and reasons that you do not know. More can come.

## Before you start

- The workflow runs in an environment that has [joined Broam](setup.md#4-join-a-workspace).
- It can start a T3 Code thread with IDs that you give. The commands here use [`t3c`](https://wyrd.foo/docs/t3c/) 0.3.5 or later, signed in to that environment, and `curl`, `jq` and [`yq`](https://github.com/mikefarah/yq) in Bash.
- For events, your NATS server is set as `nats` in [Broam's configuration](configuration.md#service-settings).

## Sign the requests

Every request has the header `Authorization: Bearer <token>`. The token belongs to the environment and also says which one is asking. `broam-hook setup` wrote it and Broam's address into `~/.config/broam/hook.yml`, as `token` and `broam-url`. Read both each time, because running `setup` again replaces the token.

This function does that, and keeps the token off the command line. Add `--cacert <file>` when Broam has a certificate of a private authority.

```bash
broam() {
  local file=~/.config/broam/hook.yml
  yq -er '"Authorization: Bearer " + .token.value' "$file" |
    curl --silent --show-error --fail-with-body --header @- \
      --request "$1" "$(yq -er '."broam-url"' "$file")$2" "${@:3}"
}
broam GET /v1/gates --max-time 15
```

It prints the gate of every budget for each provider: `open`, `narrowed` or `closed`.

## Ask for a start

Say what the work is and which models may do it. Save this as `start.json`, with the ID of a T3 Code project of this environment, as `t3c project list` shows it:

```json
{
  "request-id": "dependency-updates-2027-03-05",
  "project": "<project-id>",
  "work-type": "dependency-updates",
  "workflow": "dependency-updates",
  "models": [
    { "provider-instance": "codex", "model": "gpt-6.2-sol" },
    { "provider-instance": "claudeAgent", "model": "claude-opus-5-6" }
  ]
}
```

- **`request-id`** is yours, and the same each time you ask for this one piece of work. A repeat gives the same start, so nothing begins twice.
- **`work-type`** says what kind of work it is. When a budget covers that type, the work counts there, in whatever project it is done.
- **`project`** says whose budget the work counts in when none covers its type: the one that covers the project. For more work in a thread that exists, send `thread` with its ID instead.
- **`owner`** names a project or epic of Broam's that is to pay, whatever the type. Leave it out for work that should count by its type or its project.
- **`workflow`** is the same name in every run. Broam then offers the workflow under **Ready work**.
- **`models`** are in your order, by T3 Code's names. Broam takes the provider where the budget is furthest behind an even pace. Name several providers only when the thread may also move between them later.

```bash
broam POST /v1/starts --max-time 5 --json @start.json > answer.json
```

Act on the HTTP status and on `status` in the answer. From 400 on, `curl` ends with 22, and `answer.json` has the error:

| Answer | What to do |
| --- | --- |
| `200`, `admitted` | [Begin the thread](#begin-the-thread) with what the answer names. |
| `200`, `waiting` | [Wait](#wait-or-give-up). `reasons` says why, and `reopens` until when, or `null` when nobody knows. |
| `400`, `422` | Correct what `error.message` names, and ask again with the same `request-id`. |
| `401` | Broam does not know the token. Run `broam-hook setup` again. |
| `409` | Only for [ready work](#begin-ready-work): it is not yours to begin. |
| `500` and up, or none | Treat both as [no answer](#when-broam-does-not-answer). |

## Begin the thread

Use the model and the three IDs of the answer, within ten minutes. After that the room that was set aside is free for others.

```bash
field() { jq -er "$1" answer.json; }
t3c thread start "Update the dependencies of this repository." \
  --project "$(jq -er .project start.json)" --title "Dependency updates" \
  --provider "$(field '.model."provider-instance"')" --model "$(field .model.model)" \
  --thread-id "$(field '."thread-id"')" \
  --command-id "$(field '."command-id"')" --message-id "$(field '."message-id"')"
```

When you asked for work in a thread that exists, pass `--thread` in the place of `--thread-id`, and leave out `--project` and `--title`.

The IDs tell Broam that this thread is the start. When you do not know whether the command arrived, send the same one again: T3 Code runs a command ID once. When `t3c` ends with 11, T3 Code refuses the IDs for good. Then ask Broam with a new `request-id`.

## Wait or give up

While the answer is `waiting`, ask for the same start again and again. Each call lasts up to 50 seconds and returns at once when the start is admitted.

```bash
broam GET "/v1/starts/$(jq -er .start answer.json)?wait=50" --max-time 55 > next.json &&
  mv next.json answer.json
```

A start can wait for days, until its budget opens. One that nobody asked for in ten minutes loses its place. Asking again puts it at the end. When the answer is `404`, send the first request again.

To give up, also after it was admitted and the thread did not begin:

```bash
broam DELETE "/v1/starts/$(jq -er .start answer.json)"
```

`204` means that nothing is held for it any more, and `409` that its thread has begun.

## When Broam does not answer

Broam decides about budgets and must not stop your work when it is down. So start the thread without it, with the first model on your list and IDs of your own, when

- the first request had no answer within five seconds, twice, or
- a waiting start had no answer to any request for two minutes.

Ready work is the exception: without an admission it never begins.

## Listen to events

Broam publishes to NATS JetStream, in the stream `BROAM`. It creates the stream when there is none, for the subjects `broam.>`. You can also [make it yourself](configuration.md#nats-rights-and-the-stream), with limits of your own. The subject of a message is the event's `type`, and its data is the event as JSON. Sign in to NATS with credentials of your own that may read the stream. Broam's token is not for NATS.

| Subject | It says |
| --- | --- |
| `broam.gate.opened`, `broam.gate.narrowed`, `broam.gate.closed` | The gate of a budget changed on one provider. |
| `broam.gate.removed` | A budget is gone, or its epic is finished. |
| `broam.ready.released` | Work that a person marked as ready may begin. |
| `broam.reset.due` | A provider holds a reset that is worth claiming. `name` says what it is for. Tell people. |

Every environment hears every event. For a workflow that is to run as ready work, add a consumer of its own to the stream once, and take events from it:

```bash
nats consumer add BROAM ready-work --filter broam.ready.released \
  --pull --deliver new --ack explicit --defaults
nats consumer next BROAM ready-work --raw > event.json
```

An event can come late, twice, and after a newer one. So it is a reason to look, not an order:

- **Twice:** both have the same `id`, which is also the header `Nats-Msg-Id`. JetStream drops a second one only for as long as the stream's duplicate window lasts, two minutes unless you change it.
- **Late:** read `GET /v1/gates` before you act on a gate. You need not start anything again when one opens. Starts that wait are admitted, and held threads go on, by themselves.
- **For good:** Broam sends each event until NATS has taken it. The stream keeps all of them unless you give it a limit.

One of each:

```json
{"id":"gate:storefront/checkout-epic:claude/7d:closed:7","type":"broam.gate.closed","at":"2027-03-07T09:12:40Z","gate":{"budget":"storefront/checkout-epic","pool":"claude/7d","state":"closed","reasons":[{"kind":"budget","text":"Checkout has used its 40% of Claude's week","pool":"claude/7d"}],"reopens":{"at":"2027-03-10T09:00:00Z","about":false}}}
```

```json
{"id":"gate:storefront/checkout-epic:claude/7d:removed:8","type":"broam.gate.removed","at":"2027-03-08T11:20:00Z","budget":"storefront/checkout-epic","pool":"claude/7d"}
```

```json
{"id":"ready:release-2","type":"broam.ready.released","at":"2027-03-07T09:41:00Z","launch-id":"launch-ready-41b7-1","owner":"storefront","item":{"kind":"workflow","workflow":"accessibility-pass","workspace":{"id":"3e1f0a52-7c4b-4d19-8a26-5b9d0c7e4f11","name":"build-box"}}}
```

```json
{"id":"reset:claude:1804809600:7d-fable:expires","type":"broam.reset.due","at":"2027-03-11T00:00:00Z","provider":{"id":"claude","name":"Claude"},"name":"Fable reset","refills":["claude/7d-fable"],"because":"expires","claim-by":"2027-03-12T00:00:00Z","expires-at":"2027-03-12T00:00:00Z","pool":null}
```

`broam.gate.opened` and `broam.gate.narrowed` look like the first one, with their own `state`.

## Begin ready work

1. **Check that the work is yours.** With `item.kind` `workflow`, `item.workspace.id` has to be the `environmentId` that `t3c server info --json` shows, and `item.workflow` a workflow that you have. With `owner`, the event is about the next piece of work of the project or epic in `owner`. Which workflow does that is for you to know, in one environment alone.
2. **Ask for the start** as above, with the event's `launch-id` as `launch-id` and as `request-id`:

   ```bash
   jq --slurpfile event event.json '. + {
     "request-id": $event[0]."launch-id", "launch-id": $event[0]."launch-id",
     workflow: ($event[0].item.workflow // .workflow)
   }' start.json > ready.json
   broam POST /v1/starts --max-time 5 --json @ready.json > answer.json
   ```

3. **Begin the thread only when the answer is `admitted`.** Every other answer means that nothing begins now:
   - `409` with `launch-taken`: another environment has it. With `launch-over`: it has begun already, or a person took it out.
   - `waiting`: wait like for any other start, or stop. Broam offers the work again.
   - No answer: Broam may have admitted it all the same. Ask again with the same request until there is an answer, and then begin it or give it up.

An admitted start keeps the work for itself until its thread has begun. So give up what you do not begin, or others have to wait for it. When T3 Code refuses the IDs, give the start up first, and then ask with the same `launch-id` and a new `request-id`, such as the launch ID with `-2` at its end.

### When a workflow disappears

A workflow can stop after its start was admitted and before the thread begins, for example because its environment is rebuilt. Broam announces the work again an hour after it was released, and you need to do nothing:

- **In the same environment** the workflow asks with the event's `launch-id` as before. It gets the same start with the same IDs, so the thread begins once even when the first command did arrive.
- **In another environment** the answer is `launch-taken` until the first one has not asked for a day. Then the other one is admitted and has the work. This is only for the work of a project or an epic, because a workflow belongs to its environment.

When the first environment comes back after that and starts its thread, Broam refuses the thread's first turn with **This ready work went to the workspace garden**. Codex shows only that a limit was hit. Nothing goes on with that thread, **Continue** included, and you can archive it. A new message there is a turn like any other. When no other environment has got the work yet, the late thread does it, and the others get `launch-over`.

Broam can refuse such a thread only where its budgets hold the environment. The work of one that is only measured, or that an agent asked for to delegate it, stays with it until it gives the start up or a person removes the environment.
