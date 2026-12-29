# Rules editions: 2026 Core Rulebook and Total Warfare

Field Tools has one **RULES** switch (above the tool icons): **2026 Core** or **Total Warfare**. It is saved in the company file as `company.rules` (`core` or `tw`; anything else counts as `core`).

- **Single-user / offline page:** you set it.
- **Table (LAN) page:** only the GM sets it. It is sent to every player live, and players see a read-only badge ("set by the GM"). The server refuses the change from anyone else and refuses any value other than `core` or `tw`.
- **Default:** 2026 Core, including for a campaign file that has never had the setting.
- Page numbers below are **PDF page numbers** of the two files that were compared (`BattleTech_Core.pdf` and `totalwarfare.pdf`).

## What the switch changes

| Tool | Total Warfare | 2026 Core | Source (PDF page) |
|---|---|---|---|
| Punch to-hit | +0 | **−1** | TW 146; Core 78–81 |
| Kick to-hit | −2 | **−1** | TW 146; Core 78–81 |
| Punch and partial cover | applies | **ignored** (partial cover never applies to an attack on a table with no leg result) | Core 67 |
| Charge and partial cover | applies | **ignored** (the box is hidden) | Core 67, 79 |
| Charge damage to target | attacker tons ÷ 10 × hexes moved | **attacker tons ÷ 5 × (target movement modifier + 1)**, counting the move into the target hex | TW 150; Core 79–80 |
| After a missed charge | attacker moves into the hex left or right of its forward arc; if neither is allowed it stays | **attacker stays in its hex, nobody is displaced** | A Game of Armored Combat rulebook (same charge rules as TW); Core changelog of 30 May 2026, Combat 25; MegaMek cites Core 78 (printed page) |
| Immobile target (DFA, charge) | comparative modifier uses the target's real Piloting | **counts as Piloting 4** | Core 77 |
| DFA with target number 13+ | may choose not to attack | **cannot be aborted: it misses and you fall** | Core 80 |
| After a successful DFA | attacker PSR **+4**, target +2 | **both ’Mechs +2** | TW 62, 150; Core 80, 262 |
| Punch location table, Front/Rear column | 1 LA, 2 LT, 3 CT, 4 RT, 5 RA, 6 Head | **reversed:** 1 RA, 2 RT, 3 CT, 4 LT, 5 LA, 6 Head (side columns unchanged) | TW 310; Core 266–267 |
| PSR: gyro hit | +3 | **+2** (plus **+1 per heavy-duty gyro hit**, new box) | TW 62; Core 262 |
| PSR: hip actuator | +2, and it replaces the leg's other actuator modifiers | **+1**, and hip, upper leg and lower leg **add up** | TW 62; Core 262 |
| PSR: foot actuator | +1 | **0** (the box is hidden) | TW 62; Core 262 |
| PSR: leg destroyed earlier | +5 | **+4** | TW 62; Core 262 |
| PSR: made a successful DFA | +4 | **+2** | TW 62; Core 262 |
| PSR: attempting to stand | +0 | **−1** (new box) | Core 262 |
| PSR: entering water | depth 1 −1, depth 2 0, depth 3+ +1 | **no modifier** (the water choice is hidden) | TW 62; Core 262 |
| PSR: reactor shutdown | +3 that phase; automatic fall later | **removed** (both boxes hidden); see "Not settled" below | TW 62; Core 262 |
| MechWarrior roll after a fall | all PSR modifiers apply, plus +1 per level fallen **above 1** (the page also adds +6 destroyed gyro, +5 destroyed leg) | **seatbelt check: Piloting + 1 per level fallen, no other modifier** | TW 71; Core 117–118 |
| Fall table (1D6) | six-way facing after the fall: 1 same direction (front), 2 one hexside right (right side), 3 two right (right side), 4 opposite (rear), 5 two left (left side), 6 one left (left side) | **1 = damage to the rear, 2–6 = front; facing is unchanged** | TW 70–71; Core 116 |

## Same in both books (not switched)

Weapon to-hit, checked line by line in both attack modifier tables (TW 309, Core 263–264): range brackets (short 0, medium +2, long +4), attacker movement (standing 0, walking +1, running +2, jumping +3), target movement table (0–2 hexes 0 … 25+ +6, jumping +1), heat steps (8 +1, 13 +2, 17 +3, 24 +4), partial cover +1, prone target −2 adjacent and +1 otherwise, immobile target −4. DFA damage (tons × 3 ÷ 10 to the target, tons ÷ 5 to the attacker), charge damage to the attacker (target tons ÷ 10), charge and DFA PSR for the target (+2), made-a-charge PSR (+2), 20+ damage PSR (+1), the 5-point damage groups, the standard hit location table, the kick location table, and the cluster hits table.

## Fixed in both editions: the cluster hits table

Five cells in the page's cluster table disagreed with **both** books (which agree with each other). They are corrected whatever the switch says: roll 3 / size 4 is now 2 (was 1); roll 10 / size 3 is now 3 (was 2); roll 11 / size 4, 5 and 6 are now 4, 5 and 6 (were 3, 4 and 5).


A prone ’Mech cannot be charged in either book, but it can be the target of a DFA (−2, rear column of the Hit Location Table). Checked against MegaMek’s two rule sets and the A Game of Armored Combat rulebook, not the two PDFs.

## Not settled (please check at the table)

- **Reactor shutdown in the 2026 book.** Its PSR table has no shutdown row, and its shutdown section only says a shut-down ’Mech is immobile. I did not find a rule that makes it fall. The switch hides the Total Warfare shutdown boxes in 2026 mode. If the book has a rule I missed, use the "Other" modifier.
- **Extreme range (+6)** is in neither book. It stays as an optional extra in both modes.
- **Not modelled in either mode:** the jump-related PSRs, skidding, building and terrain PSRs, and the actuator and shoulder to-hit penalties for physical attacks. Use "Other" for those.
- **House modifiers** are not rules: the **+1** box next to Roll Piloting, and the −4 to +4 slider under Gunnery.
- Only the Total Warfare and 2026 Core PDFs given were compared. No errata or later printings were checked.
