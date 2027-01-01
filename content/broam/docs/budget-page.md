---
title: What the Budgets page shows
product: broam
---

# What the Budgets page shows

Broam's icon in T3 Code's sidebar opens four pages. **Budgets** shows the week you are in: what is used, where the week will end, and how each budget stands. Every percentage is a percentage of one provider's own week. One percent of Claude and one percent of Codex are never added up or exchanged.

![The Budgets page on a Friday: the bar of shares, a column each for Claude, Codex and Antigravity, and a row for each budget. Checkout has borrowed 4.6% of Claude's week, and Dependency updates is closed on Codex until Tuesday with one thread held](assets/budgets.png)

| Page | What you find there |
| --- | --- |
| **Budgets** | This week. The rest of this page explains it, and [Divide the week](divide-the-week.md) says how to change it. |
| **Notifications** | What needs a person, each with what to do about it. See [Act on a notification](notifications.md). |
| **Environments** | Each T3 Code server, and whether its coding agents are held to budgets. See [Look after your environments](measure-only.md). |
| **Reporting** | Up to six finished weeks. See [Look back at finished weeks](reporting.md). |

While something needs you, the icon has a dot and opens **Notifications**. Otherwise it opens **Budgets**.

## Grey and amber

Usage is grey, however much it is. Amber means trouble, and always has an icon and words beside it: a budget that is closed, a share that is nearly used up and runs out before the reset, or a provider that reaches its reserve before the reset. When nothing is amber, nothing on this page needs you.

## The bar

The bar at the top is the whole week, divided into shares. A project's block has its epics inside it, and **Everything else** for the rest of the project. In each block, a line for each provider shows how much of the share is used there. The black mark on a line is the even pace: where use would be by now if the share lasted exactly until the reset. Use to the left of the mark is behind that pace, use to the right is ahead of it.

Choose one provider above the bar to see its division alone. The blocks are then filled by what is used of them.

## A provider's week

Each column is a provider. Antigravity has two allowances, **Gemini models** and **Claude and GPT models**, each with a week of its own, so it has two lines everywhere.

| In a provider's bar | Meaning |
| --- | --- |
| Dark part | What is used. |
| Light part after it | The forecast: where use will be at the reset if work goes on as it did this week. |
| Black mark | The even pace to the reserve. |
| Hatched end | What is left of the reserve. |

Point at the bar to read the same as figures. The line below it says what follows:

| Text | Meaning |
| --- | --- |
| **24% would go unused** | So much would be left above the reserve at the reset. [Use what the week would leave over](leftover-usage.md) says what you can do with it. |
| **Lands at 90%** | The week ends about there, with next to nothing unused. |
| **Reaches reserve Fri 18:13** | At this pace only the reserve is left by then. Ordinary work stops there until the reset. |
| **Down to the reserve** | Only the reserve is left. |
| **Not enough data** | Broam has not measured enough to say where the week will end. It needs about the first five percent, to learn how much work one percent of this provider's week is. And it needs a day of this week, or an earlier week of which it measured at least six days. So a new installation has no forecast on its first day, and often none on the first day of its second week. Until then nothing is lent, and no ready work starts. |
| **Estimated, last read 06:17** | The provider could not be read for ten minutes or more. The figure goes on with what Broam measured since, and says "About". |
| **Week not begun** | Nobody has used this provider since its last reset. Nothing is held on it. |
| **Not read yet** | Broam has never read this provider's limits. What is used is unknown, which is not the same as nothing. Budgets do not hold its work until the first reading. [Set up Broam](setup.md#when-something-is-wrong) says what to check. |
| **New** | The first reading came after you divided the week. The common shares apply to it. |

### Open a column

Press a provider's name for the rest of what Broam knows of it: the forecast in figures, its shorter limits such as **5-hour limit**, and what else is unusual there. When a shorter limit reaches 95%, it holds the threads of every budget until it resets.

- **Expect a reset** and **Add promotion** tell Broam what the provider announced: [Use what the week would leave over](leftover-usage.md) has both. Resets that you can claim are listed here too.
- **Separate shares**, for Antigravity, [divides its two allowances differently](divide-the-week.md#divide-antigravitys-two-allowances-differently).
- A model stands here only when something about it is special. One with **No limit** is measured and never held. One with **No price** counts at the average price of the provider's other work.
- **1 other account not measured** means that the provider is used through more than one account. Broam measures one of them, and what went through the others is in no figure.

In a window at least 1,400 pixels wide, the column of the provider where a budget is closed, or runs out first, opens by itself.

### Fable

Claude's Fable models have a limit of their own, which is half of Claude's week. What Fable uses counts on both. So its line is in percent of Claude's week and half as long: **Fable 6% of 50%**. It shows when Claude's column or a budget's row is open, and otherwise only when Fable is what stops work first.

## The rows

| Row | What it holds |
| --- | --- |
| A project or an epic | What its threads used. An epic stands indented below its project, and the project's row includes it. [How projects and epics share the week](projects-and-epics.md) explains the two. |
| A type of work | What threads of that type used, in whatever project, such as **Dependency updates**. |
| **Unassigned** | The rest of the week that no budget has, and all work that no budget covers. It is a budget like the others: it can close, lend and borrow. |
| **Reserve** | What is kept back of each week, 10% unless you change it, and how much of it is left. It pays for overrides, and for budgets that lent and need their share after all. |
| **Used elsewhere** | Broam's estimate of what somebody used of the same account outside your environments. It can be too low, and your budgets too high: [Make your first budget](setup.md#5-make-your-first-budget) says how you can tell and what to do. |

Beside **Used elsewhere**, **Before measuring** is what was used before Broam began to measure the provider, and **Not divided yet** is use of the last minutes that has not reached a budget.

The figure in a cell is what the budget used. When its share of that provider is not the one in the **Share** column, the cell adds it, as in **0% of 2%**. Below the bar stands only what is out of the ordinary:

| Text | Meaning |
| --- | --- |
| **Closed until Mon 05:00** | Its next turns and starts on this provider wait. Turns that run already go on to their end. With "about" the time is an estimate, because the budget waits for a loan or for a reset that was announced. |
| **One at a time** | The provider is on course to run into its reserve, and this budget is among those furthest ahead of an even pace. Only one automated run of it goes at a time on this provider. Messages that you send yourself are not affected. |
| **Borrowed 4.6%** | It has used its share and has taken so much of what others lend. |
| **Lent 1.9%** | Other budgets have borrowed so much of its share. |
| **Runs out Sun 09:51** | At its own pace it has used its share by then. |

**1 held** beside the name counts the threads that wait.

### Open a row

Press a budget's name to see and change everything about it.

![Checkout's row open: its switches, Finish epic and Edit budget, 17 of 24 tasks done with Raise to 45.4%, and its use on Claude by type of work, with who lent it the 4.6% that it borrowed](assets/open-budget.png)

- **What it covers**, the switches **Lends unused share** and **Never borrows**, and **Edit budget**. In **Unassigned**, the projects that no budget covers stand here, each with **Add budget**.
- **Its use on each provider**, and its loans: who lent how much, what can be borrowed now, and about how much by the reset. For a project with epics, this is **Everything else**: the part without them.
- **Held threads**, each with why it waits and until when. Press one to open it. See [Continue a held thread](held-threads.md).
- **Extra usage**: who let which thread use more, how much, and what of it is used. **Withdraw** ends it.
- **Finished epics**, whose share came back to this budget. See [What happens when an epic is finished](projects-and-epics.md#what-happens-when-an-epic-is-finished).

## How budgets lend

A budget that has used its share does not have to stop while others leave theirs. It borrows from what the others are not on course to use, a little early in the week and nearly all of it at the end. Unassigned lends too. Nothing is lent on the first day of a week, and never from the reserve. Only one budget borrows at a time on each provider, so that the one with the most work does not take everything. A budget with a share of 0% borrows nothing.

The lender keeps its share. When it needs more than expected, it lends less, and the borrower can close. When the whole week is down to its reserve, a lender can still have back from the reserve what it lent, for as long as that lasts.

Each budget has two switches for this. Without **Lends unused share** it [keeps its share for itself](divide-the-week.md#keep-a-budgets-share-for-itself). With **Never borrows** it [stops at its share](divide-the-week.md#stop-a-budget-at-its-share).

## An epic with an estimate

When an agent has sent an estimate for an epic, the open row compares it with the share for each provider: what the epic needs this week, how much more than its share that is, and where it will be by the reset. The bar shows what each type of work has used and what is **Still needed**. **Raise to 45.4%** fills in the largest share that the estimate asks for and that fits. You see what it changes before you save it.

An epic that has an estimate and no budget is under **Notifications**, where you can give it one.

## Below the table

**Ready work** lists the work that may start when a provider would leave something over. See [Mark work as ready](leftover-usage.md#mark-work-as-ready).

## How old the figures are

The time at the top left of the table is when these figures were worked out. The page asks for new ones every 30 seconds while it is open. A provider's own figure follows the provider's readings. What a thread used reaches its budget about six minutes after it was used, and with Gemini sometimes a few minutes later. A turn that begins in between can take a budget a little past its share.

## Notices at the top

These can stand at the top of each of the four pages, because they are about every figure:

| Notice | What it means for you |
| --- | --- |
| **Broam can’t be reached.** | The page shows the last figures with their age, and you can change nothing. New work goes ahead: when Broam stops, it holds nothing any more after 15 seconds. If Broam is stopped behind a reverse proxy that still answers, each turn can take up to four seconds longer. |
| **Xolotl isn’t answering.** | Nothing is measured, and budgets are not applied until it answers. |
| **Outcome unknown** | Broam did not answer a change that you made. **Try again** sends the same change, and Broam applies it only once. |
| **Update the Broam service to use this page.** | The plugin is newer than the service. [Update the service](setup.md#updating-broam). |
