# The desk check

Ten to fifteen minutes of sourced research, done before any test is designed. Its only purpose is to find a cheap reason to stop or to change the claim. It ends in one of two words, kill or proceed, and proceed means "nothing obvious kills it", never "this is good".

If you have web search, use it. If you do not, say so, give the founder the searches below to run, and record whatever they bring back. Findings without a link are stored as unverified, and a desk check with no sourced findings is opinion with extra steps: the engine will say so.

## Six things to look for

Work through these in order and stop as soon as one of them kills the claim.

### 1. Who already sells this to this customer?
Search the offer plus the customer, then open the pricing pages. Competitors are good news in one sense: someone is paying. Write down who they are, what they charge and what they leave out. The claim's alternative slot may need updating.

### 2. Is it free or bundled somewhere the customer already is?
Check whether a tool the customer already pays for does this as a feature, and whether the platform the idea sits on (an app store, a marketplace, an AI model provider, a browser) ships it natively or has announced it. Read the platform's own documentation and changelog, not commentary about it. A paid product that duplicates a free built-in feature needs a very specific reason to exist.

### 3. Who tried this and stopped?
Search for shutdown notices and post-mortems: the idea plus "shut down", "sunset", "why we failed", "post-mortem". An earlier failure does not kill the claim. The reason might. If three teams all ran out of money trying to acquire the same customer, the riskiest assumption has just been named.

### 4. Is the problem visible in the wild?
Look for people describing the problem unprompted, and for money already being spent around it: forum threads, reviews of the alternatives (the two and three star ones are the useful ones), job posts for a person who does this by hand, templates and spreadsheets being sold. Quote what people actually wrote. No trace at all, for a problem that supposedly hurts, is a finding.

### 5. Does anything forbid it?
Platform terms and API rules (automation of personal accounts, scraping, resale of data), app store rules, and regulated ground: health claims, financial advice, anything aimed at children, personal data moved across borders. Find the actual clause and link to it. You are not giving legal advice. You are finding out whether the founder needs some before going further.

### 6. Can the channel in the claim reach them?
If the channel is a community, read its rules on promotion. If it is paid ads, check that the audience can be targeted and what a click roughly costs (and say where the figure came from). If it is cold outreach, check that a list can be built lawfully. A claim with no workable channel fails here, however good the product would be.

## Patterns that usually kill

Treat these as strong priors, not verdicts. Check that the pattern really applies before using it.

- **Free incumbent.** The same job, done well enough, at no cost, where the customer already is.
- **The platform says no.** The idea depends on access the platform's terms forbid, and getting caught means a permanent ban.
- **The buyer does not feel the pain.** The user suffers, someone else holds the budget, and that person does not care.
- **Too few reachable customers.** Audience times price cannot reach the goal even at heroic conversion. `sellfirst math` with the audience route settles this in one command.
- **Price too low for the channel.** A cheap subscription sold through paid clicks. The cost route in `sellfirst math` settles this one.
- **No trigger.** The product needs people to change a habit, and nothing in their week prompts them to.
- **Cold-start on both sides.** A marketplace where neither side can be seeded by hand.

## How to write findings

- One sentence per finding, stating a fact, with the link it came from.
- Numbers only with their source and its date. A market size figure with no source is not a finding.
- Say when a source is old. A pricing page from two years ago is a clue, not a fact.
- If you could not verify something, record it without a source. It will show as unverified, which is the truth.
- Quote customers in their own words, briefly, with the link.

Then name the riskiest assumption: the single belief that, if false, ends the idea soonest. The first test should attack that one.

## Recording it

```bash
sellfirst desk --verdict proceed \
  --summary "Owners already buy in this category and nobody sells a white-label version locally." \
  --riskiest "Owners will not respond to a cold approach about this." \
  --finding "Gym management platforms list nutrition coaching as a paid add-on :: https://..." \
  --finding 'Coach plans on general meal-plan tools cost $50 to $200 a month :: https://...' \
  --finding "No white-label meal plan product found that targets independent gyms in the Gulf"
```

The text before `::` is the finding and the text after it is the source. The third finding above has no source, so it is stored as unverified, which is right for "I looked and did not find one".

For a kill, use `--verdict kill` and put the reason in `--summary`. Then either stop, or change one slot of the claim and run the desk check again for the new claim.

## What to tell the founder

Give the verdict, the two or three findings that matter with their links, and the riskiest assumption. For a proceed, add the sentence that keeps it honest: this cleared the idea for testing and proved nothing about demand.
