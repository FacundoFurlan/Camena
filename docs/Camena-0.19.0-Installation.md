# Camena 0.19.0 · Publishers and reader reception

[Español](Camena-0.19.0-Instalacion.md) · **English** · [README](../README.en.md)

## Upgrade from v0.18.0

1. Wait for Camena to finish saving, close Obsidian and let sync finish.
2. Copy the entire `.obsidian/plugins/camena/` folder outside your vault. Check that the copy contains `data.json`.
3. Extract the download separately. Replace only `main.js`, `manifest.json` and `styles.css`. Keep your save and prior backups. Update one device at a time.
4. Before migrating from format 31 to 32, Camena creates and verifies an exact copy named `data-v0.18.0.backup.json`. If a different copy already exists, Camena adds a timestamp. Migration stops if verification fails.
5. Reopen Obsidian and check your project, balance, library, inventory, achievements, diary, rival, statistics, focus mode and session. Sessions resume in a paused state. To roll back, close Obsidian, save the newer progress separately and restore the entire previous folder.

For a fresh install, copy the inner `camena` folder into `.obsidian/plugins/` and enable Camena in Community plugins.

## Library and reader reception

Open Library and select a book. The mark at the foot of the cover identifies one of 16 fictional publishers. Details include the publisher, reception, average rating out of five, rating count, copies sold, editions and up to four highlighted reviews. Books with a time capsule link to it.

The cover seed and rank at publication determine a stable imprint. Higher ranks improve initial reach and the odds of a prestigious publisher. Promotions can revive older books. Length has a modest influence on sales, never on star ratings. Every 5,000 copies adds an edition.

The simulation runs locally. Reopening the book updates the figures based on full days since publication, including days when Obsidian was closed. Fictional reviews come from a Spanish and English collection. Camena does not analyze your notes for reviews or send them anywhere. Reception is separate from writing statistics.

Earlier books use their original dates and the starting rank as a reference because older saves did not consistently record the launch rank. Undated books keep their initial reception without an invented publication date. Existing titles, dates, royalties and capsules are preserved.

## Achievements and earnings

Royalties still depend on length. Sales, ratings and editions do not generate coins. Two one-time achievement prizes are available.

| Achievement | Requirement | Coins |
| --- | --- | ---: |
| From hand to hand | 10,000 copies sold across the library | 500 |
| Audience favorite | At least 100 ratings and 4.5 stars for one book | 800 |

Camena checks these milestones when you open Library or Achievements and when you first write each day. Progress keeps the highest value reached. After an achievement reset, new publications count and previously collected prizes stay paid. Overall progress may fall as the total grows from 70 to 72 goals.

## Quick check

1. Note your balance and royalties. Open an older book and check its imprint and details. If an achievement unlocks, check the trophy for the payment.
2. Publish a test book and open its capsule from the book details. Return to the library and verify the book.
3. Restart Obsidian. The imprint and earlier reviews should remain. Revisit the book over the following days to see its reception evolve.
