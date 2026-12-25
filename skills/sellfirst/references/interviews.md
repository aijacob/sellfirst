# Interviews as a test

Interviews answer one question: does this problem exist for these people, badly enough that they have already done something about it? They are worth running when nobody has confirmed that yet. They are an E2 test, so a pass earns the right to ask for an action, nothing more.

The difficulty is that people are kind. Ask someone whether an idea is good and they will say yes to be pleasant. So the whole method is to stop asking about the idea and ask about their life.

## Before the first call: define a hit

Decide what a successful interview is, as a behaviour, and lock it:

```bash
sellfirst lock --id talks-1 --type interview \
  --hypothesis "Most independent gym owners have tried to offer nutrition help and given up" \
  --unit "one gym owner interviewed, recruited cold from the list" \
  --success "described trying to offer nutrition help in the last year, and what it cost them" \
  --kill 30% --pass 60% --deadline 2026-11-20 \
  --rationale "If fewer than 3 in 10 have even tried, the problem is not felt. I expect 6 in 10."
```

A good hit definition has three parts:

1. **It happened,** recently, to them. Not "it happens in our industry".
2. **They did something about it.** Paid for a tool, hired someone, built a spreadsheet, complained to a supplier.
3. **It cost them** time or money they can put a rough number on.

Two of the three is a miss. Enthusiasm for the product is not part of the definition at all.

With lines at 30% and 60% the engine plans 11 interviews. Fewer is allowed, and the lock then shows how much weaker the test is.

## Recruiting

- From the claim's customer and channel, cold. The same list as for outreach works.
- Ask for twenty minutes to learn about how they handle the problem area. Do not describe the product in the invitation.
- Not friends, not other founders, not people who answered a general call for "feedback on my startup". They are the wrong people in the wrong frame of mind.
- If recruiting eight of them takes weeks, note it: reach will be the next problem.

## The conversation

Roughly twenty minutes. The founder runs it and listens far more than they talk.

**Open on the last time.**
- "Tell me about the last time [the situation] came up."
- "What happened next?"
- "How did you deal with it?"

**Dig into what they did.**
- "What did you try before that?"
- "What does that cost you, in time or money?"
- "Who else is involved when this happens?"
- "What do you use for it today? What is annoying about it?"

**Find out how much it matters.**
- "How often does this come up?"
- "If it stays exactly as it is for another year, what happens?"
- "Have you looked for something better? What did you find?"

**Close with a small ask.** At the end, and only then, say in two sentences what the founder is considering, and ask for something that costs them a little: "Could I show you a first version in three weeks?", "Is there someone else I should talk to?", "Would you put down a deposit to be first?". What they do with that ask is worth more than the rest of the call. Note it.

Things to keep out of the conversation:

- Describing the idea before the end. Once they know what the founder hopes to hear, they supply it.
- "Would you use ...", "would you pay ...", "do you think ...". Answers about the future are free.
- Arguing, explaining or selling when they say something disappointing. That is the data.

## Scoring

Score each interview against the locked definition straight afterwards, while it is fresh, and record it with the evidence in a note:

```bash
sellfirst record talks-1 --hit  --note 'Paid a freelance nutritionist for three months, about $900. Stopped when she moved.'
sellfirst record talks-1 --miss --note "Members never ask. Sees no problem."
sellfirst record talks-1 --miss --note "Loved the idea, would definitely buy. Has never tried anything."
```

That last one is the test of honesty. A person who loves the idea and has never done anything about the problem is a miss. Put it in the note and move on.

Only people who fit the customer definition count as trials. If someone turns out not to be the customer (an employee, not the owner), leave them out and say so in a note.

## Signals worth more than a hit

Some things in an interview are stronger than the definition asks for. Write them down, because they point at the next test:

- They ask when they can have it, or what it costs, before being told.
- They offer an introduction to someone else with the problem.
- They show the spreadsheet, the invoice or the thread where they tried to solve it.
- They offer to pay now.

And some are weaker than they sound: compliments, "that is a great idea", "I know lots of people who would want this", a long list of feature requests from someone who has not tried any existing tool.

## After the last call

Run `sellfirst verdict talks-1` and close it.

- **Pass:** the problem is real for this segment. Take the exact phrases people used and put them into the page or the outreach message for an E3 test. The people who made the strong signals above are the first to ask.
- **Kill:** the segment does not feel the problem. Often one sub-group did (the hits have something in common). If so, that sub-group is the new customer slot: one change, a new claim, a new test.
- **Inconclusive:** say what split the room. It is usually a variable the claim did not name, such as company size or how they currently do the job.

If the founder has recordings or notes, offer to pull out the quotes and the alternatives people named. Do not score interviews you were not given the content of, and do not upgrade a miss because the summary sounded positive.
