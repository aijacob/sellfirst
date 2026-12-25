# Cold outreach as a test

Outreach is the right test when the customers are few enough to name, or when the open question is whether they can be reached at all. It costs time in place of money, and it produces conversations as a side effect.

## The list

Build the list to the claim's customer definition before writing a word of the message.

- Every row is a person who could say yes: the owner, the head of the team, the one who holds the budget.
- Source it from public, lawful places: company sites, directories, professional profiles, membership lists that are published. Note the source for each row.
- Size it from the lock. If the planned sample is 69, list at least 90 so that bounces and wrong contacts do not leave the test short.
- Remove anyone the founder knows. They are not part of this test.

The size of the full reachable list is also the `--audience` figure in `sellfirst math`. If the list cannot be built, that is the finding, and the claim's channel slot needs to change.

## The message

One message per person. It should be something the founder would be comfortable having forwarded.

- **Short.** Five sentences or fewer. It will be read on a phone, between other things.
- **True.** Who is writing, why this person, what is being asked. Say that the product is not built yet if it is not.
- **About their situation, not the product.** One line showing the founder knows something real about them. One line on the problem. One line on the offer and the price.
- **One clear ask** that takes them under a minute: reply with a word, pick a time.
- **No tricks.** No fake "Re:", no invented mutual contact, no pretending to be a customer.

A shape that works for email:

> Subject: nutrition plans for [gym name] members
>
> Hi [first name], I am [full name]. I am talking to independent gym owners in [city] about a problem I keep hearing: members ask for nutrition help and there is nobody on staff to give it.
>
> I am building a service that writes a weekly meal plan for each member under your gym's name. You set the price. It would cost the gym $149 a month.
>
> It is not built yet, and I am deciding whether to build it. Would this be useful to you? A one-line reply either way would help a lot.

And for a direct message, shorter still:

> Hi [first name], [full name] here. Quick question for gym owners: do members ever ask you for nutrition help you cannot give? I am thinking of building branded meal plans gyms can resell ($149 a month to the gym). Not built yet. Worth a conversation, or not a problem for you?

Write the message in the founder's voice and language. If the customers write in Arabic, so does the message.

Lock the test with the message as it will be sent. Changing the message halfway makes it a different test: close this one and lock another.

## What counts

Write this into `--success` before sending anything.

**A success:** a reply that asks for something. More detail, the price, a call, a demo, "when can I have it".

**Not a success:**
- "Sounds interesting", "good luck", "keep me posted" with no question
- an out-of-office or an automatic reply
- "not me, try my colleague" (add the colleague to the list as a new trial if they fit)
- a reply to a follow-up, if the lock says follow-ups are not counted

When in doubt, it is not a success. A strict count is the only kind worth having. Keep the ambiguous replies in a note so the founder can see what was excluded and why.

## Sending and recording

- Send in batches (twenty or so a day) from the founder's own account, at a pace a person would manage. The founder sends. Draft everything and hand it over.
- Give each batch a few working days before counting it.
- Record after each batch:

```bash
sellfirst record outreach-1 --add-n 20 --add-x 3 --note "Batch 2. One polite no-thanks not counted."
```

- Bounced addresses were never trials. Leave them out of `--add-n`, or fix the total with `--correction`.

One follow-up is a reasonable thing for a founder to send. Decide before the test whether replies to it count, and say so in `--unit` ("sent the message once, no follow-up counted" or "sent the message and one follow-up after five days").

## Staying on the right side of the rules

Unsolicited messages are regulated, and the rules differ by country and by whether the recipient is a business or a private person. Before a founder sends anything in bulk, they should check the rule that applies where the recipients are. Common ground across most regimes: identify the sender truthfully, do not disguise what the message is, make it easy to say stop, and stop when asked. Platforms add their own limits on direct messages, and breaking those costs the account.

A test of twenty careful messages a day to named, relevant business contacts is a different thing from a blast, both in law and in how it lands.

## Reading the result

Run `sellfirst verdict`. Beyond the number, the replies are the richest material the founder has: the words customers use, the objections, the alternatives they mention. Put the best three lines in a `sellfirst note` and reuse those words on the page for the next test.

Every positive reply is also a person to ask for the next rung: a call, then a deposit. That is how an E3 turns into an E4 within the same fortnight.
