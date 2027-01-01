---
title: Divide the week
product: broam
---

# Divide the week

You divide the week on **Budgets**, which Broam's icon in T3 Code's sidebar opens. A change works at once for everybody, and everyone who can sign in to your Kiroshi and has the Broam plugin on can make one. [Make your first budget](setup.md#5-make-your-first-budget) covers the first one, and [What the Budgets page shows](budget-page.md) explains the figures.

## Add a budget

1. Press **Add budget** at the top of the page. To begin with a project, open the row **Unassigned** and press **Add budget** beside the project.
2. Under **Covers**, tick the environments, projects and thread groups whose threads count here. A ticked environment includes projects that are added later. To budget a kind of work in every project instead, press **Type of work**: [Give a type of work its own share](#give-a-type-of-work-its-own-share).
3. Enter a **Name**, or leave it empty to have the name of what you ticked first.
4. Set the **Share**, in percent of every provider's week, by number or with the slider. Beside it stands how much is free, and the bar above the form shows the week with the new budget in it. The text below the share says what it would open or close, and what is left.
5. Press **Add budget**.

What the covered threads used this week moves to the new budget with it. When they have already used more of one provider than the share gives, the form offers a larger share for that provider alone, after **To keep open on Claude:**. Press it to take it.

### A budget for an epic

An epic that an agent has planned or worked for stands at the end of the list, under **Epics without a budget**. A tick there makes this the epic's budget, and its share comes out of its project's. For an epic that is not in the list, choose its project under **Part of** and give it a name. [How projects and epics share the week](projects-and-epics.md) explains the two.

## Change a share

You can drag or type. Either way you see the effect first, and nothing changes before you press **Save**.

- **Drag** the edge to the right of a budget in the bar. The reserve has its edge on the left. An edge moves in whole percents and stops at the least and the most that the share can be. With the keyboard, move the focus to an edge and use the arrow keys for 1%, Page Up and Page Down for 5%, and Home and End for the least and the most.
- **Type** by pressing the number, in the bar or in the column **Share**. Tenths such as `12.5` are possible. Enter saves and Escape gives up.

You can change several shares in the bar and save them together. What one budget gets comes out of **Unassigned**, and what an epic gets comes out of its project.

The text beside **Save** says what the change does:

| Text | Meaning |
| --- | --- |
| **Docs 25% → 30%.** | The change itself. |
| **5% left in Unassigned.** | What the budget that gives the share has left. |
| **Opens on Claude.** | Held threads of this budget go on there when you save. |
| **Closes Tools on Codex until Mon 05:00.** | The next turns of Tools wait there when you save. Turns that run go on to their end. |
| **At most 55%: all Unassigned has** | The share does not fit. **Use 55%** takes the largest that does. |

## Give one provider another share

A share counts for every provider until you say otherwise. To change it for one provider alone, press the provider above the bar and then drag or type as before.

A dot beside the provider's name says that something differs there. **Same shares as every provider** takes back what differs. When you change the share for every provider later, a provider with a share of its own keeps it. The preview says so, for example **Claude: keeps 2%**.

## Divide Antigravity's two allowances differently

Antigravity has two allowances, **Gemini models** and **Claude and GPT models**, each with a week of its own. A share counts for both. To give a budget another share of each:

1. Press **Antigravity** in the heading of its column to open it, and press **Separate shares**.
2. Choose the **Budget**, or **Reserve**, and enter both shares.
3. Press **Save**.

The open column then has a line with both shares. Press it to change them, or to take them back with **Same shares as every provider**. With **Antigravity** chosen above the bar, the budget's block says both, such as **12% / 30%**, and a press on them leads to the same form. Its edge cannot be dragged there, and nor can the one before it.

## Change the reserve

The reserve is kept back for overrides and for budgets that lent. Change it like a share: press its number, or drag its edge. To change it for one provider, choose that above the bar first. With **0%** nothing is kept back: an override then takes what the week has left, which other budgets may have counted on.

## Keep a budget's share for itself

By default every budget lends what it is not on course to use, also Unassigned. When a budget must have its share at the end of the week whatever happens before, turn that off:

1. Press the budget's name to open its row.
2. Turn off **Lends unused share**.

It takes effect at once, without **Save**. A budget that is borrowing from it can close right away. What nobody lends can expire unused at the reset. A budget that keeps its share can still borrow from others. [How budgets lend](budget-page.md#how-budgets-lend) explains the rest.

## Stop a budget at its share

A budget that has used its share borrows what others leave. Turn on **Never borrows** in its open row or in its form, and it closes at its share until the reset. It can still lend. The turn that uses the last of the share goes on to its end, so the budget can go a little past it. Broam counts that little as borrowed.

## Give a type of work its own share

A budget can cover a kind of work in every project, such as dependency updates at 10%.

1. Press **Add budget**, and under **Covers** press **Type of work**.
2. Tick one or more types. **Used last week** then shows what they used in each provider's last finished week.
3. Set the **Share**. Turn on **Never borrows** to have the work stop at it.
4. Press **Add budget**.

![Recording: Add budget, Type of work and Review are pressed, the share goes up to 12%, Never borrows is turned on, and Add budget is pressed. The bar then has a block for Review, and a line below says Review added, 12%, with Undo](assets/budget-for-a-type.gif)

The form shows what a share would change before you save it:

![The form of a new budget below the bar: the name Review, a share of 10% of the 15% that is free, both switches, and Review ticked under Type of work, with what it used last week on each provider](assets/budget-by-type.png)

A budget covers types of work or projects, never both. A thread that somebody gave a budget of its own stays there, and so does one that another thread started: an epic's own dependency updates count in the epic.

Broam has to know a thread's type of work. Automated work names it when it asks to begin, an agent can say it with [Broam's tools](agent-tools.md), and you can set it [in the thread's details](#move-a-thread-to-another-budget).

### Limit a type of work

To hold a kind of work to a part of the week, give it a budget as above and turn on **Never borrows**. The share is set aside for it, and what it leaves is lent to others while **Lends unused share** is on. A limit from Broam 0.1 that stands under **Notifications** is replaced in the same way: [Replace each limit by type of work](update-from-0-1.md#5-replace-each-limit-by-type-of-work) says what changes with that.

## Change what a budget covers

1. Press the budget's name to open its row, and press **Edit budget**.
2. Change the **Name**, the **Share**, the two switches or the ticks under **Covers**. Beside each tick stands where it is now and what moves, for example **Moves from Docs · 4% of Claude**.
3. Press **Save**.

What the threads there used this week moves with them.

**Remove budget** in the same form gives the share back to the project, or to Unassigned, together with what was used. When you remove a project's budget, its epics keep theirs. For an epic whose work is done, use **Finish epic** instead: [How projects and epics share the week](projects-and-epics.md#what-happens-when-an-epic-is-finished) says what that does.

## Move a thread to another budget

A thread counts in the budget for its type of work, or else where its project does, unless it says something else for itself.

1. Open the thread and its details on the right. The row with Broam's icon names its budget. Press it to see the type of work too.
2. Press **Change budget**.
3. Choose the **Budget** and the **Type of work**. When another type moves the thread to another budget, the form says so, as in **Moves to Dependency updates**.
4. Leave **Move this week’s use** ticked to move what the thread used this week as well. Without the tick only later use counts there.
5. Press **Save**.

A thread without a budget has no such row. Right-click it in the thread list, choose **Set budget** and then the budget. What the thread used this week moves as well. The same menu changes the budget of any thread, and **None** takes it out of all of them. Such a thread has the row **No budget** in its details. To have its type of work or its project decide again, press **Change budget** there and choose **By type of work** or **By project** under **Budget**.

To find the threads of a budget, open the filter menu of T3 Code's thread list. You can group and filter there by **Budget** and by **Type of work**.

## Undo a change

After a change a line at the bottom of the page names it, with **Undo**. **+2 more** lists earlier ones. You have ten minutes, or until a provider's week ends if that comes first, and only in the window in which you made the change, until you close or reload it.

Undo covers shares, the reserve, budgets and what they cover, lending and borrowing, ready work, expected resets, promotions, and environments. It is refused when something newer changed the same, and says so. Work that went on because of the change goes on.

These have no such undo:

- An override: [withdraw it](held-threads.md#take-an-override-back).
- A thread's budget or type of work: change it back.
- **Finish epic**: the epic has an **Undo** of its own, for longer, in the open row of the budget that got its share. See [What happens when an epic is finished](projects-and-epics.md#what-happens-when-an-epic-is-finished).

When the page says **The division of the week changed since you saw it.**, somebody else saved something meanwhile. Look at the figures as they are now and save again.
