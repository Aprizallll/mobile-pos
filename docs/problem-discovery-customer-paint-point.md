# Problem Discovery & Customer Pain Points

Android POS for a small retail store  |  Version 0.1

Purpose: capture real user problems and supporting evidence before deciding product features. Replace bracketed prompts with findings. Mark assumptions clearly until validated.

| Project | Mobile POS |
| --- | --- |
| Document owner | Aprizal |
| Last updated | 2026-11-15 |
| Discovery status | Draft |
| People involved | Store owner (aunt) and her husband, who also serves customers |

## 01  Background & scope

Business context: This store was like usually conventional store in indonesian. The product that was sell was like for daily product use

Aprizal's understanding of success: The owner appears to judge whether the store is doing well by whether it brings in enough money to buy products again. She aims for a sufficient margin and decides which products the store buys; a formal profit-and-loss calculation has not been confirmed as part of her routine. This is Aprizal's perspective, not a direct statement from the owner.

Reason for discovery: Aprizal wants to explore whether a mobile POS could make store records and product prices easier to manage. The husband has phones, but the aunt does not have a personal phone and does not currently know how to use a smartphone. Who would operate a mobile system still needs to be decided.

Aprizal's proposed first version: product names and prices, sales, and customer debts. This is a product preference; the need and workable process for each part still require validation.

Solution idea to explore: Aprizal plans to teach his aunt a simple app flow. He is considering a barcode scanner so she could scan products and have the sale total appear in the phone app. Aprizal estimates that about 80% of products have barcodes and about 20% do not; this has not been counted. Scanner compatibility and a workable way to select products without barcodes still need to be explored.

Concern to validate: Because cash is counted only when needed, Aprizal is concerned that small differences could go unnoticed and add up over time. For example, a hypothetical Rp5,000 difference each day would become significant. He is also concerned that debt information could be lost with the notebook and that repayment may depend on customers' honesty. No actual cash loss or lost debt record has been reported or confirmed.

Out of scope for now: The only one that we will avoid from current scope was the details oriented system, it because for current situation, it was better for make sure the core feature is works

## 02  Current workflow (as-is)

The aunt usually serves customers during the day. Her husband handles the store in the early morning and at night. Sales and customer activity vary from day to day. The aunt does not write down each sale when it happens. When she records a sales total in the notebook at the end of the day, she works it out by counting the cash by hand. The cash count is done as needed, rather than every day. Aprizal says his aunt mainly relies on memory to keep track of how much money comes in from customers and whether the store has made or lost money; the exact way she assesses this is unknown. Aprizal has seen that she keeps money received today separate from the store's total money. She also records the names of customers who owe money and how much each customer owes. She checks the notebook when she needs to see who has an outstanding debt and reminds customers about it when they visit the store. According to Aprizal, customers generally pay after a reminder; when someone pays, she immediately updates the entry and marks the debt as paid off. She checks the shelves in person to see which products are missing. When her husband is about to buy more stock, she sometimes writes down the products she wants to buy. She decides which products to purchase and tells her husband the list verbally; he does not take the notebook or a written list. After the purchase, she keeps the supplier receipt.

When new stock arrives, the aunt decides its selling price using the supplier purchase price, customer demand, and how scarce the product is. She tells her husband the price when stock arrives and whenever she changes it. According to Aprizal, these prices are not written in the notebook or another price list; the husband relies on remembering them. He sometimes cannot recall the price of a product customers rarely buy. When Aprizal is at the aunt's house, the husband can sometimes ask her about the price by phone. If Aprizal is away and a customer cannot wait, the husband usually estimates the price from a similar product.

| Known fact | The store owner uses a notebook for recordkeeping. |
| --- | --- |
| Known constraint | The aunt has no personal phone and does not currently know how to use a smartphone. Her husband has more than two phones. |
| Unverified details | How often the cash count and sales total are recorded; how today's money is kept separate from total store money; whether debt repayments are included in today's count; whether supplier purchase costs are copied from receipts into the notebook; and how the aunt uses memory to assess profit or loss. |

## 03  Evidence log

Keep observations and user statements separate from your interpretation.

| E-001 \| Source | Aprizal's understanding of the store; not a direct statement from the owner |
| --- | --- |
| Date & context | 2026-11-16; discussing how the owner tracks money coming in and losses |
| What was observed / said | Aprizal says his aunt mainly uses memory to track how much money customers bring in and whether the store has made or lost money. She has not said that this is difficult. The exact method and whether she records a formal profit-and-loss figure are unknown. |
| Interpretation | The owner may rely on informal memory rather than a consistent written calculation. This is based on Aprizal's understanding and has not been confirmed directly with her. |

| E-002 \| Source | Aprizal's direct observation |
| --- | --- |
| Date & context | Date not recorded; product prices given by the store owner and her husband |
| What was observed / said | Aprizal noticed that the owner and her husband sometimes gave different prices for the same product. He reports that there is no written product price list and that the husband sometimes cannot recall the price of a product customers rarely buy. |
| Interpretation | The lack of a price reference may contribute to inconsistent prices. Any financial loss remains unconfirmed. |

| E-003 \| Source | Aprizal's account of the pricing workflow and available devices |
| --- | --- |
| Date & context | 2026-11-15; discussing what happens when the husband forgets a price |
| What was observed / said | The husband sometimes asks the aunt by phone when Aprizal is at her house. If Aprizal is away and a customer cannot wait, the husband usually estimates the price from a similar product. The aunt has no personal phone and does not currently know how to operate a smartphone; the husband has more than two phones. |
| Interpretation | The husband may need a price reference he can access while serving a customer. The aunt's ability to use a mobile POS cannot be assumed. |

| E-004 \| Source | Aprizal's account of who serves customers |
| --- | --- |
| Date & context | 2026-11-15; discussing store coverage |
| What was observed / said | The aunt usually handles customers during the day. Her husband handles the store in the early morning and at night. |
| Interpretation | The pricing difficulty may be especially relevant when the husband is serving customers without the aunt available to answer. This has not been measured. |

| E-005 \| Source | Aprizal's account of how selling prices are set and shared |
| --- | --- |
| Date & context | 2026-11-15; discussing new stock and product prices |
| What was observed / said | The aunt decides selling prices when new stock arrives, considering the supplier purchase price, demand, and product scarcity. She tells her husband the price when stock arrives or a price changes. The husband relies on memory; prices are not written down for him to check. |
| Interpretation | Remembering prices without a reference may contribute to his uncertainty, especially for less commonly bought products. |

| E-006 \| Source | Aprizal's frequency estimate |
| --- | --- |
| Date & context | 2026-11-15; discussing how often the pricing issue occurs |
| What was observed / said | Aprizal estimates that the husband forgets the actual price of a product almost daily, at least twice per day. This is an estimate, not a measured count. |
| Interpretation | Price recall appears to be a frequent difficulty. How often it leads to an estimate or a different selling price remains unknown. |

| E-007 \| Source | Aprizal's account of sales recording |
| --- | --- |
| Date & context | 2026-11-15; discussing how sales are written in the notebook |
| What was observed / said | The aunt does not record each sale. When she records sales, she writes a total at the end of the day based on a manual cash count. Aprizal has seen that she keeps today's money separate from the store's total money. |
| Interpretation | The frequency of recording and how debt repayments are treated in the count remain unknown. |

| E-008 \| Source | Aprizal's account of debt repayment and recordkeeping |
| --- | --- |
| Date & context | 2026-11-15; discussing customers who owe money |
| What was observed / said | Aprizal says the aunt reminds customers about debts when they visit the store. Customers generally repay after being reminded. The aunt updates the customer's debt entry immediately after payment and marks it paid off. Aprizal does not know the status of every customer's debt. |
| Interpretation | The notebook is important for tracking repayment. Losing a record or depending on a customer's honesty is a concern, not a documented incident. |

| E-009 \| Source | Aprizal's account of restocking notes |
| --- | --- |
| Date & context | 2026-11-15; discussing when the aunt records missing products |
| What was observed / said | The aunt sometimes writes down products when her husband is going to buy more stock. She decides what to purchase and tells him the items verbally; he does not take the notebook or a written list. She keeps the supplier receipt after the purchase. |
| Interpretation | The note appears to support the aunt's planning. Whether verbal instructions lead to missed or incorrect purchases is unknown. |

## 04  Customer pain-point register

Duplicate this block for each pain point. ID format: CP-001, CP-002, etc.

| Pain point ID | CP-001 |
| --- | --- |
| User & task | Store owner keeping track of money coming in and whether the store makes or loses money |
| Pain-point description | Aprizal says his aunt mainly relies on memory for this. Whether she finds the process difficult or wants a different approach has not been confirmed. |
| Impact / consequence | Unknown. Aprizal worries small losses could go unnoticed, but no actual calculation error or cash loss has been confirmed. |
| Frequency / severity | Frequency unknown / severity unknown |
| Evidence reference | E-001 |
| Validation status | Hypothesis |
| Open question | How does she use memory to judge whether the store made or lost money, and has she noticed any mistakes or difficulty with this? |

| Pain point ID | CP-002 |
| --- | --- |
| User & task | Store owner's husband finding a product's price while serving customers, especially during early morning and night coverage |
| Pain-point description | The aunt tells her husband the prices she sets or changes, but he relies on memory because they are not written down. For less commonly bought products, he sometimes cannot recall the price. He may need to ask the aunt by phone or estimate from a similar product if Aprizal is away and a customer cannot wait. Aprizal has noticed that he and the owner sometimes give different prices for the same product. |
| Impact / consequence | Price inconsistency and occasional estimation observed or reported; any effect on profit is not yet known. |
| Frequency / severity | Forgetting a price: Aprizal estimates almost daily, at least twice per day / severity unknown. |
| Evidence reference | E-002 through E-006 |
| Validation status | Partially supported |
| Open question | How often does a forgotten price lead to an estimate or a selling price different from the aunt's intended price? |

Illustrative hypothesis only: “Calculating daily totals from notebook records may take extra time.” This is NOT an established fact about the store.

## 05  Root-cause hypotheses

For each relevant pain point, describe possible causes. Avoid treating a plausible explanation as proven.

| Related pain point | Possible root cause | Evidence / confidence | How to validate |
| --- | --- | --- | --- |
| CP-001 | Not proposed yet; first confirm whether formal profit and loss is part of the owner's routine and whether it causes a problem. | E-001 is Aprizal's perspective only. | Revisit if the owner later describes or demonstrates a difficulty. |
| CP-002 | The aunt tells her husband new or changed prices, but they are not written down for him. He relies on memory, a phone call when Aprizal is present, or an estimate based on a similar product for less commonly bought products. | E-002 through E-005; Aprizal reports this workflow and has observed differing prices. Any financial effect is unverified. | Compare the amounts given for a few products with the aunt's intended prices and find out how often estimates are needed. |

## 06  Prioritization

Prioritize based on user impact and evidence—not on which feature is most exciting to code.

| Highest-priority pain points | CP-002: the husband frequently forgets prices for less commonly bought products. CP-001 remains an unconfirmed hypothesis. |
| --- | --- |
| Importance to user | Aprizal estimates forgotten prices occur almost daily, at least twice per day; he has observed inconsistent prices. The husband's own assessment and financial impact are unknown. |
| Confidence | Medium for the existence of the pricing difficulty (E-002 through E-006); low for any claimed financial loss. Low for CP-001 (E-001). |
| Decision | Explore CP-002 first. Defer CP-001 until there is evidence that profit-and-loss calculation is a real task and difficulty for the owner. |

## 07  Problem statement

Template: “[User] needs a better way to [task / desired progress] because [validated difficulty], which causes [measurable or observable impact].”

Draft statement: [Write after interviewing or observing the user; do not insert an unverified problem as fact.]

## 08  Desired outcomes & success measures

State the improvement in user terms; avoid prescribing specific screens or technical features.

| Desired outcome | Provisional: when serving a customer, the husband can find the aunt's intended selling price for a less commonly bought product without calling her or guessing. |
| --- | --- |
| Baseline | Aprizal estimates forgotten prices occur almost daily, at least twice per day. The number of estimates and differing sale prices has not been measured. |
| Success indicator | In a trial, when the husband forgets a price, he can find the aunt's intended price without calling her or estimating from a similar product. Aprizal identifies this as a sign the app has helped. |
| Target / validation | Provisional target: this works consistently during a short trial. Set a measurable target after recording how often prices are forgotten, estimated, or inconsistent. |

## 09  Constraints & considerations

- Device and operator: the husband has more than two phones, including an Android phone he uses at the store. The aunt has no personal phone and does not currently know how to use a smartphone. Aprizal plans to teach her a simple app flow, but whether that will be workable needs to be tried. The aunt usually serves customers during the day, while the husband serves them in the early morning and at night. Aprizal would prefer the husband to enter and update prices and expects to help mainly with initial setup once the app works. The husband's willingness and need for ongoing help have not been confirmed. Also confirm the Android version, storage, screen size, and device reliability.

- Connectivity: the store has Wi-Fi, and Aprizal has not seen it stop working while the store is open. Whether the system needs to work during an unexpected outage remains a product decision.

- Comfort with technology: the aunt cannot currently operate a smartphone, according to Aprizal. Find out what kind of interaction, if any, would be workable for her and her husband.

- Backup and recovery: Aprizal says re-entering product prices would be acceptable if the husband's phone were lost or broken. He plans to keep a database backup on his personal MacBook; this backup process is not implemented or tested yet.

- Budget, data privacy, and maintenance: Aprizal wants the first version to store product names and prices, sales, and customer debts. How daytime sales would be entered while the aunt serves customers, who can see debt details, and who maintains the data still need to be decided.

## 10  Open questions & next research

- How often does the aunt count cash and write a sales total? Are customer debt repayments included in today's money or tracked separately?

- Has a debt entry ever been lost, or has a customer disagreed with the amount recorded?

- When the husband forgets a price, how often does he estimate it rather than ask the aunt?

- For a few less commonly bought products, how often does the husband's price differ from the aunt's intended price, and by how much?

- Would the husband find it useful to check the aunt's intended prices while serving customers? Would he be willing and able to maintain those prices with Aprizal's help?

- How will products without barcodes be selected and priced during a sale, and would scanning be practical for the barcoded products?

- Has the store owner noticed any difference between expected sales and cash on hand? If so, how did she discover and resolve it?

## 11  Handoff to PRD (only after validation)

| Validated problem IDi s | [CP-###] |
| --- | --- |
| Supporting evidence | [E-###] |
| Agreed user outcomes | [Reference section 08] |
| Product opportunities | [Potential approaches; not yet commitments] |
| Decisions / exclusions | [What will be pursued, deferred, or ruled out?] |

Decision rule: do not turn every pain point into a feature. Validate the problem, compare solution options, and then write requirements in the PRD.
