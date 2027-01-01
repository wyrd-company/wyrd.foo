---
title: What the Budget page shows
product: broam
---

# What the Budget page shows

The Budget page shows one week for each provider: what is used, where the week will end, and how each budget stands in it. Every percentage is a percentage of that provider's own week. One percent of Claude and one percent of Codex are never added up or exchanged.

![The Budget page: the bar of shares, a column each for Claude, Codex and Gemini, and a row for each budget. Checkout's row is open and shows that it borrowed 4% of Claude's week from Docs, Tools and Unassigned](assets/budget-page.png)

## A provider's week

The bar at the top of each column is that provider's whole week.

| In the bar | Meaning |
| --- | --- |
| Dark part | What is used. |
| Light part after it | The forecast: where use will be at the reset if work goes on as it did this week. |
| Black mark | The even pace: where use would be by now if it reached the reserve exactly at the reset. Use to the left of the mark is behind that pace, use to the right is ahead of it. |
| Hatched end | What is left of the reserve. |

Point at the bar to read the same as figures. The line below it says what follows from the forecast:

| Text | Meaning |
| --- | --- |
| **Lands at 90%** | The week ends about there, with next to nothing unused above the reserve. |
| **73% would go unused** | So much would be left above the reserve at the reset. [Use what the week would leave over](leftover-usage.md) says what you can do with it. |
| **Reaches reserve Fri 18:13** | At this pace only the reserve is left by then. Ordinary work stops there until the reset. |
| **Forecast to run out** | The provider's own limit is reached before the reset. |
| **Not enough data** | Broam has not measured enough to say where the week will end. It needs about the first five percent, to learn how much work one percent of this provider's week is. And it needs a day of this week, or an earlier week of which it measured at least six days. So a new installation has no forecast on its first day, and often none on the first day of its second week. Until then nothing is lent, and no ready work starts. |
| **Estimated, last read 06:17** | The provider could not be read for ten minutes or more. The figure goes on with what Broam measured since, and says "about". |
| **Week not begun** | Nobody has used this provider since its last reset. Nothing is held on it. |
| **Not read yet** | Broam has never read this provider's limits. What is used is unknown, which is not the same as nothing. Budgets do not hold its work until the first reading. [Set up Broam](setup.md#when-something-is-wrong) says what to check. |

Below that are the time of the reset and the provider's shorter limits, such as **5-hour limit 3% used**. Each is named by its length. When a shorter limit reaches 95%, it holds the threads of every budget until it resets. **New** marks a provider whose first reading came after you divided the week. The common shares apply to it, and you can [record a promotion](leftover-usage.md#record-a-promotion) for it like for any other.

## The rows

| Row | What it holds |
| --- | --- |
| A project or an epic | What its threads used. An epic stands indented below its project, and the project's row includes it. [How projects and epics share the week](projects-and-epics.md) explains the two. |
| **Everything else** | What a project used beside its epics. |
| **Unassigned** | The rest of the week that no budget has, and all work that no budget covers. It is a budget like the others: it can close, lend and borrow. Open its row to see the projects that no budget covers. |
| **Reserve** | What is kept back of each week, 10% unless you change it. It pays for overrides, and for budgets that lent and need their share after all. The row shows how much of it is left. |
| **Used elsewhere** | Broam's estimate of what somebody used of the same account outside your environments. It can be too low, and your budgets too high: [Make your first budget](setup.md#5-make-your-first-budget) says how you can tell and what to do. |

Under **Used elsewhere**, **Before measuring** is what was used before Broam began to measure the provider, and **Not divided yet** is use of the last minutes that has not reached a budget.

In a budget's cell the figure is what it used. When its share of that provider is not the one in the **Share** column, the cell adds it, as in **0% of 2%**. The bar is the budget's share, with its own forecast, and with the black mark where an even pace through its share would be by now. Below the bar the cell names only what is out of the ordinary:

| Text | Meaning |
| --- | --- |
| **Closed until Mon 05:00** | Its next turns and starts on this provider wait. With "about", the time is an estimate, because the budget waits for a loan. Turns that run already go on to their end. |
| **One at a time** | The provider is on course to run into its reserve, and this budget is among those furthest ahead of an even pace. Only one automated run of it goes at a time on this provider. Messages that you send yourself are not affected. |
| **Borrowed 4%** | It has used its share and has taken so much of what others lend. |
| **Lent 1.9%** | Other budgets have borrowed so much of its share. |
| **Runs out Sat 12:43** | At its own pace it has used its share by then. |
| **Differs here** | It has another share of this provider than of the others. |

Beside the name, **Keeps** means that the budget lends nothing, and **2 held** counts its held threads.

## How budgets lend

A budget that has used its share does not have to stop while others leave theirs. It borrows from what the others are not on course to use, a little early in the week and nearly all of it at the end. Unassigned lends too. Nothing is lent on the first day of a week, and never from the reserve. Only one budget borrows at a time on each provider, so that the one with the most work does not take everything. A budget with a share of 0% borrows nothing.

The lender keeps its share. When it needs more than expected, it lends less, and the borrower can close. When the whole week is down to its reserve, a lender can still have back from the reserve what it lent, for as long as that lasts.

Open a budget's row to see its loans: who lent how much, what can be borrowed now, and about how much by the reset. The switch **Lends unused share** in the same place has a budget [keep its share](divide-the-week.md#keep-a-budgets-share-for-itself).

## An epic with an estimate

When an agent has sent an estimate for an epic, the open row compares it with the share for each provider: what the epic needs this week, how much more than its share that is, and where it will be by the reset. The bar shows what each type of work has used and what is **Still needed**. **Raise to 50%** fills in the largest share that the estimate asks for and that fits. You see what it changes before you save it.

An epic that has an estimate and no budget stands in a line at the top of the page as **planned, no budget**, with **Add budget** and **Finish epic**.

## How old the figures are

The time at the top left of the table is when these figures were worked out. The page asks for new ones every 30 seconds while it is open. A provider's own figure follows the provider's readings. What a thread used reaches its budget about six minutes after it was used, and with Gemini sometimes a few minutes later. A turn that begins in between can take a budget a little past its share.

## Notices at the top

| Notice | What it means for you |
| --- | --- |
| **Broam can’t be reached.** | The page shows the last figures with their age, and you can change nothing. New work goes ahead: when Broam stops, it holds nothing any more after 15 seconds. If Broam is stopped behind a reverse proxy that still answers, each turn can take up to four seconds longer. |
| **Xolotl isn’t answering.** | Nothing is measured, and budgets are not applied until it answers. |
| **Claude on garden isn’t held.** | A coding agent ran turns without asking Broam. **Show** leads to the command that repairs it. |
| **Other accounts not measured.** | Broam measures one account of each provider. What went through another one is in no figure on the page. |
| **Claim a Fable reset now.** | The provider holds a reset for you that is worth claiming. See [Claim a reset in time](leftover-usage.md#claim-a-reset-in-time). |
| **Checkout is finished.** | An agent or a person finished the epic, and its share is back with its project. See [What happens when an epic is finished](projects-and-epics.md#what-happens-when-an-epic-is-finished). |
| **Outcome unknown** | Broam did not answer a change that you made. **Try again** sends the same change, and Broam applies it only once. |

## Below the table

- **Limits by type of work** caps one kind of work across all budgets. See [Limit a type of work](divide-the-week.md#limit-a-type-of-work).
- **Other limits** lists limits of a provider that are neither a week long nor belong to one, with their use.
- **Held threads** lists the threads that wait, in the order in which they go on. Press one to open it. See [Continue a held thread](held-threads.md).
- **Ready work** and **Resets to claim** are for [what the week would leave over](leftover-usage.md).
- **Overrides this week** says who let which thread use more, how much, and what of it is used.
- **By person** shows what each person's threads used, by the name that their environment registered for them.
- **Environments** lists the T3 Code servers that have joined, and whether each coding agent asks Broam. See [Measure an environment without holding it](measure-only.md).
- **Models** lists only models that are treated differently. A model with **No weekly limit** is measured and never held. An **Unpriced** one counts at the average price of its provider's other work. **Not read yet** marks the models of a provider without a reading.
