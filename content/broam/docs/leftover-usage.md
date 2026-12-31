---
title: Use what the week would leave over
product: broam
---

# Use what the week would leave over

What a provider's week has left at the reset is gone. The **Budget** page says at the top of each provider's column how much that would be, as in **73% would go unused**. Budgets already lend each other what they are not on course to use, and this is what would be left after that.

## Mark work as ready

Ready work goes on past its budget when a provider is on course to leave more than two percent of its week above the reserve.

1. Under **Ready work**, press **Add work**.
2. Choose a budget, a planned epic, or a workflow. The list has the workflows that have asked Broam for a start before, each with its environment.
3. Press **Add**.

Broam gives the first in the list up to 2% of the provider's week, then the next one, until nothing would be left over. When one has used its part and there is still room, it gets another. The arrows change the order, and the cross takes work out of it.

What the work uses counts in its own budget and never comes out of the reserve. A limit by type of work holds it all the same, and so do the provider's shorter limits. Nothing is given while the page says **Not enough data**.

### What begins the work

- **Threads of a marked budget that are held or running** go on by themselves. Nothing else is needed.
- **New work** has to be started by something of yours. Broam starts no thread itself: it announces the work over NATS, as the event `broam.ready.released`, and a workflow in one of your environments has to listen for that, ask Broam for the start and begin it. Broam brings no such workflow. [Start work from a workflow](start-work-from-a-workflow.md) says how to write one. For the announcements, set `nats` in [Broam's configuration](configuration.md#service-settings).

A workflow leaves the list when its work is done. A budget stays until you take it out, and an epic also until it is finished.

### Why it does not start

The line below the work says where it stands. Without a line, it waits because nothing would be left over, or because others come first.

| Text | What to do |
| --- | --- |
| **Next** | Nothing. It gets the next part. |
| **Given 2% of Gemini at 09:07** | Nothing. It may begin, and has not yet. |
| **Running. Given 2% of Gemini at 09:07, 0% used** | Nothing. |
| **No environment began it at 09:07. Next try after 10:07** | Look at the workflow that should have begun it. Under the provider the page says **Ready work not begun**. |
| **Waits for NATS, which is not set up** | Set `nats` in Broam's configuration. |
| **Waits for NATS since Mon 05:00** | Check that Broam can reach the NATS server. |
| **Last seen on garden, which can’t be reached, so it starts nowhere else** | Bring that environment back. If it is gone for good, press **Show** and remove it, or take the work out of the list. |

## Record a promotion

When a provider raises its limit for some days, Broam notices from its readings, and shares and forecasts follow. It cannot know when the promotion ends. Tell it, so that the forecast expects the drop:

1. Press **Add promotion** at the top of the provider's column.
2. Choose how much the limit is raised: **1.5× limit**, **2× limit** or **3× limit**.
3. Set the last day of the promotion, and press **Save**.

The column then says **2× until 19 January**. Press that to change it or to **Remove** it. The date changes the forecast only when the promotion ends before the provider's next reset. No share changes.

A provider marked **New** has no **Add promotion** until its next week.

## Claim a reset in time

Some providers grant a reset that starts only when you claim it, usually before a date. **Resets to claim** lists each one with its expiry.

At the top of the page Broam says when claiming is due: **Claim a Claude reset by Wed 02:56.** That is when the provider's week is forecast to be down to its reserve, or in the last day before the reset expires. When it says **now**, the week is down to its reserve already.

Claim it with the provider itself. Broam never does that, because a claim cannot be taken back. Afterwards the provider's week begins anew, and every budget counts from zero on it.
