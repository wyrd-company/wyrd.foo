---
title: Continue a held thread
product: broam
---

# Continue a held thread

A thread is held when its next turn would go past a limit. A turn that runs is never cut off: the thread waits when the next one begins. You do not have to do anything. When its budget opens again, Broam continues the thread by itself, and messages in its queue follow. This guide is for work that should not wait that long.

## See why it waits

The budget's row in the thread's details says until when the thread waits, such as **Held until 18:00**. Press it to see why, and what the budget and this thread have used. A thread that does not wait shows there how much of its share the budget has used this week. A thread without a budget has no such row, unless it waits.

![Four times the row of a budget in a thread's details. Checkout has used 34.6 of 30%. Pressed, its row shows the provider, this thread, the type of work and Change budget. Dependency updates is held until Tuesday, and its open row has the reason, Continue with Antigravity and the amounts of an override](assets/budget-row.png)

In the thread list a held thread shows **Limited**. On **Budgets**, a budget counts its held threads beside its name, as in **2 held**. Press the name to see each with its reason and its time, and press a thread to open it. The reasons are:

| Reason | What opens it |
| --- | --- |
| **Checkout has used its 40% of Claude's week** | The reset, a larger share, or enough lent by other budgets. A budget that never borrows opens at the reset or with a larger share |
| **Work without a budget has used its 10% of Codex's week** | The same as for a budget. It is the work that no budget covers |
| **Claude is down to its reserve, 10%** | The reset, or a smaller reserve |
| **Claude's 5-hour limit is nearly full, at 96%** | The reset of that shorter limit |
| **Another automated run holds Docs's one place on Codex's week** | The end of that run. This holds automated work only, never a message of yours |
| **Claude's own limit is reached** | The provider's reset |

Every reason that applies is listed, and the thread goes on when none is left. An override passes all of them except the provider's own limit.

## Choose before a message is sent

When a message would have to wait, it stays in the message box, and the choices stand above it. Kiroshi does not give the plugin the text of your message.

![The message box in T3 Code with a message that was not sent. Above it stand the reason, the time when the budget reopens, Continue with Codex, the amounts 1%, 3%, 5%, Other and No limit, and Send and wait](assets/message-kept.png)

- **Continue with Codex** sends it to the provider and model on the button.
- **1%**, **3%**, **5%**, **Other** and **No limit** give the thread an override and send the message.
- **Ask what it needs** has the agent say how much the message will take, and leaves the thread held.
- **Send and wait** puts the message into the thread, where it waits. For a message that would go into the queue the button says **Queue and wait**.
- The cross, Escape, or changing the message or the model takes you back to it. Nothing is sent.

The first message of a new thread has the same choices except **Ask what it needs**. To help you choose an amount, it can say **5 of 10 threads stay under 1%**: so many of the threads that finished in the last four weeks used less than 1% in all.

When the budget opens while your message waits there, the text changes to **Nothing blocks it now**, and **Send** sends it. A message for a turn that is running goes at once, and the reasons and amounts stay beside it for the turn after.

When Broam does not answer within two seconds, the message is sent. If the budget is closed after all, the thread is held then.

A thread that is held already shows the same choices when you open it. **Wait** folds them away, and **Options** brings them back.

A thread that only waits for another automated run shows no choices above the message box, because a message of yours goes at once. Its budget's row says **Held for another run**. Press it for the reason and the other ways on: another provider, or an override.

Messages from a phone, from T3 Code's own web page or from its command line do not pass this check. They are held in the thread and go on in the same way.

## Continue with another provider

Press **Continue with Codex**, or whichever provider the button names. Broam offers the one where the budget is furthest behind an even pace, with at least 1% left. Nothing is taken from the reserve, and from then on the thread uses that provider's week.

The other agent gets the conversation from T3 Code, of a long thread only the beginning and the newest part. The button is missing when no other provider has room.

Broam moves an automated thread by itself when the workflow that started it named models of several providers. The budget's row in its details then opens to **Moved from Claude to Codex**, and why.

## Override the limit

An override lets one thread, and the threads that it starts, go past its budget and the reserve. It is kept with your name, and is listed under **Extra usage** in the open row of its budget.

1. Choose an amount: **1%**, **3%** or **5%** of the provider's week. When the thread has run in the last day, the button says about how long that lasts. For any other amount from 0.1% to 100%, use **Other**, or **Another amount** in the thread's details.
2. Or choose **No limit**. It ends at the provider's reset, whose day stands on the button.

The thread continues at once, so do not send the message again. Its agent is told how much it may use.

What the thread uses under an override is paid from the reserve, and once that is gone from what the week has left. It does not use up the budget's share. It ends when the amount is used, at the reset, or when you take it back. A second override on the same thread adds to the first.

Turns that run when the amount is used up go on to their end, so a thread can use a little more than you gave.

To let a whole budget go on, [raise its share](divide-the-week.md#change-a-share) instead.

## Ask what it needs

When you do not know which amount to choose, press **Ask what it needs**. The agent answers once with a range and one line on what it is for, such as **Needs 0.8–1.6%: change the page and run its tests**, and the thread stays held. The higher number becomes the first amount, so that one press gives it.

The answer is an estimate, and costs about what stands beside the button, from the reserve. **No estimate** means that the agent gave no answer that Broam could use. You can press an amount while it still says **Estimating**.

## Change what a thread counts for

Press the budget's row in the thread's details and then **Change budget** to give the thread another budget or another type of work. **Move this week's use** takes along what the thread has used so far. In the thread list, a right click on the thread and **Set budget** does the same for the budget alone. A thread that has no budget gets one there.

## Take an override back

Press **Withdraw** beside it under **Extra usage** in the open row of its budget, or press the budget's row in the thread's details and then **Withdraw override**. A turn that runs goes on to its end. After that the thread is held like any other.

## When it does not go on by itself

- **Needs a person** beside a held thread means that Broam tried to continue it and T3 Code did not accept that. Open the thread and send a message.
- When the clock of an environment is some seconds behind, a held thread there can wait until a person continues it. Keep the clocks of all machines in step.
- For a new Gemini model that is refused, see [When something is wrong](setup.md#when-something-is-wrong).
