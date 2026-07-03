# Technical Assessment (FE) — Mayopo Adeoye

Answers to both parts below. Code for Part A is in `/part-a`, Part B notes and a couple of
supporting snippets are in `/part-b`.

My day-to-day work has been TypeScript/React (RetailFX at Access Bank, plus a few other
fintech projects), so I'm coming at the Angular specifics from strong general frontend/RxJS-adjacent
fundamentals rather than years of Angular-specific muscle memory; the underlying issues
(shared references, uncontrolled subscriptions, unthrottled re-renders) are the same problems
I deal with in React, just different APIs to fix them.

---

## Part A - Broken Transaction UI

**What's wrong with it:**

- `filteredTransactions = data` and `transactions = data` point at the *same* array. Filter one,
  you've effectively mutated both. `filteredTransactions` should be a copy: `filteredTransactions = [...data]`.

- The subscription in `ngOnInit` never gets cleaned up. On a component that mounts/unmounts a
  lot (a tab, a modal), that's a leak. Needs an `ngOnDestroy` that unsubscribes, or just use the
  `async` pipe and let Angular handle it. Reminds me of a bug I dealt with once, a client's app
  was getting slower the longer it ran, and it turned out a cron job reading result files and
  writing to the DB was opening a new connection on every run and never closing it, so memory
  crept up over hours. Different mechanism here (subscription vs DB connection), but same root
  cause: something gets opened per cycle and nothing ever tears it down.

- `onSearch` filters on every single keystroke with no debounce, and there's no `trackBy` on the
  `*ngFor`, so Angular is tearing down and rebuilding every row on every keypress. On a small list
  you won't notice but on a real transaction history with a few thousand rows it will visibly lag.

- Smaller stuff: `.includes(value)` is case-sensitive so "Food" won't match "food", and there's no
  error handling if the request fails, it just fails silently.

**How I'd fix it** (full version in `part-a/transactions.component.ts`, original for comparison in
`transactions.component.before.ts`):

- Copy the array instead of aliasing it.
- Track the subscription and unsubscribe in `ngOnDestroy`.
- Push the search input through a `Subject` + `debounceTime(250)` instead of filtering directly
  on the DOM event.
- Add `trackBy` on the `*ngFor` using the transaction id.
- Switch to `OnPush` change detection since we're not mutating state in place anymore.

If the list itself is huge (thousands of rows visible at once), I'd also reach for CDK virtual
scrolling, but that felt like a second-order fix compared to the debounce/trackBy issues above.

---

## Part B - Multi-Bank Custom UI Engine

**The way I'd think about this:** the problem isn't really an Angular problem, it's more of a
systems-design problem which reads "don't let per-bank differences leak into code." If layout, onboarding steps, and validation rules all live in a config object per bank instead of being hardcoded, then
supporting bank #11 (suppose we're to add another bank) is "add a config file," not "write and
test new code."

Roughly:

- **Theme/branding**: logo, colors, fonts stored per bank, applied as CSS variables at runtime
  (small example in `part-b/bank-config.service.ts`). No per-bank stylesheet builds.

- **Layout**: instead of one fixed template, describe a page as a list of sections
  (`header`, `form`, `footer`, etc.) in the bank's config, and have one generic component render
  whichever section types are present. New layout = edit config, not ship a new template.

- **Onboarding flow**: same idea: an ordered list of step types in config (`personal-info`,
  `bvn-verify`, `document-upload`...) that a generic wizard component just iterates over. Banks
  that skip KYC steps or add an extra one don't need a custom flow, just a different list.

- **Validation**: this is the one I'd be most careful with, since it's fintech and rules like BVN
  format vary. I'd keep validation rules declarative per field in config (`part-b/bank-config.example.json`)
  and have a small factory function turn that into Angular `ValidatorFn`s at runtime, sketched in
  `part-b/validator-factory.ts`.

- **Feature flags**: a simple service reading `features` off the bank config, checked both in
  route guards and in the template (structural directive, `part-b/feature-flag.directive.ts`) so a
  disabled feature isn't reachable by URL either.

For the genuinely rare case where a bank needs something layout/config really can't express, I'd
rather lazy-load a small bank-specific module than let that pressure the shared codebase, but I'd
push hard to keep that the exception, not the pattern, or you end up right back at 10 codebases.

I'd also want config validated (schema check) before it ever reaches production, so a mistake in
one bank's config can't take down another bank's app.

---

Happy to walk through any of this or extend it further live.
