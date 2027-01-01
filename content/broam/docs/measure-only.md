---
title: Look after your environments
product: broam
---

# Look after your environments

An environment is a T3 Code server with its coding agents that has [joined Broam](setup.md#4-join-a-workspace). **Environments** has a line for each, those with a problem first, with the switch **Held to budgets**. Press a name for its agents, its addresses and **Disconnect**.

![Environments with garden open: Codex isn't held, because 3 turns started without asking since 11:00, with Copy repair command beside it. Below its agents stand the address of its T3 Code server, its Xolotl key and Disconnect. Each environment has the switch Held to budgets](assets/environments.png)

## Repair an agent that isn't held

**Codex isn’t held** means that this agent ran turns without asking Broam, so no budget holds it. Its hook is missing, switched off or not approved.

1. Open the environment's line and press **Copy repair command**.
2. Run the command in a terminal of that environment. It is the command that joined it, and it is safe to run again.
3. For Codex, run `/hooks` and approve the Broam hooks if they need review.
4. Send a message to that agent. The warning goes when its turn asks.

One turn that did not ask shows in grey, and needs nothing unless it happens again.

## Only measure an environment

You can have Broam measure an environment without holding it, for example while you try out shares, or for work that must never wait.

### Only measure it

Turn off **Held to budgets** in its line. Its held threads go on, and every turn and start there goes ahead, also when a budget is closed.

What it uses still counts in its budgets. So it can use up a share that another environment waits for. To keep its use apart, give the environment a budget of its own, with [the environment ticked under **Covers**](divide-the-week.md#add-a-budget).

### Hold it again

Turn the switch on again. From then on the next turn of each thread there is checked. Turns that run go on to their end.

## Environments that are not held anyway

**Not reached since Mon 05:00** means that Broam cannot reach the T3 Code server there. New turns go ahead until it answers again, and then budgets apply. After a day it is also a [notification](notifications.md).

One that has not joined is not held either: [Join another environment](#join-another-environment) has the command.

**Not held until its provider is read** beside an agent means that Broam does not know that provider's limits yet. [Set up Broam](setup.md#when-something-is-wrong) says what to check.

## Disconnect an environment

1. If the environment still runs, take Broam out of it first, as [Remove one workspace](setup.md#remove-one-workspace) says.
2. Open its line and press **Disconnect**, and then **Disconnect** once more.

Its agents are not held any more. What they use from then on counts in **Unassigned**, and what they used before stays where it counted.

## Join another environment

**Join an environment** at the bottom of the page has the command. Run it in a terminal of that environment: [Join a workspace](setup.md#4-join-a-workspace) says what it does.

**Xolotl keys without an environment** lists keys that somebody uses in an environment that has not joined. Broam knows their use as one figure, without threads or projects. It counts in **Unassigned** and is never held.
