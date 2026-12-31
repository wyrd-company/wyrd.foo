---
title: Measure an environment without holding it
product: broam
---

# Measure an environment without holding it

An environment that has joined is held to budgets. You can have Broam only measure one, for example while you try out shares, or for work that must never wait.

## Only measure it

1. On the **Budget** page, find the environment under **Environments**.
2. Press **Only measure**.

The environment is then marked **Measured only**. Its held threads go on, and every turn and start there goes ahead, also when a budget is closed.

What it uses still counts in its budgets. So it can use up a share that another environment waits for. To keep its use apart, give the environment a budget of its own, with [the environment ticked under **Covers**](divide-the-week.md#add-a-budget).

## Hold it again

Press **Hold to budgets** in the same place. From then on the next turn of each thread there is checked. Turns that run go on to their end.

## Environments that are not held anyway

- **Not joined, counted in Unassigned** marks a Xolotl key that somebody uses in an environment that has not joined. Broam knows its use as one figure, without threads or projects, and never holds it. To change that, [join it](setup.md#4-join-a-workspace).
- **Unreachable since Mon 05:00, new turns go ahead** means that Broam cannot reach the T3 Code server there. Budgets apply again once it answers.
- **3 turns since Mon 05:00 without asking** beside a coding agent means that its hook does not ask Broam. Run the command shown there in that environment.
- **Not applied** beside a coding agent means that Broam has nothing to hold it to now, because Xolotl does not answer or its provider was not read yet.

To take an environment out for good, see [Remove one workspace](setup.md#remove-one-workspace).
