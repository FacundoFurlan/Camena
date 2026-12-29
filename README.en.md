# Camena

[Español](README.md) · **English**

**A writing companion for Obsidian** · v0.19.0 · Desktop · Spanish and English

As you write in your notes, Camena works on her own books. Each word brings her closer to publication. Over time, her desk fills with objects you picked out, and her library keeps a record of what her studio looked like when you finished each book together.

<p align="center">
  <img src="docs/capturas/panel.png" width="285" alt="Camena’s panel showing the studio, career title and book progress">
  <img src="docs/capturas/concentracion.png" width="430" alt="The same studio in focus mode with the scene and word counter">
</p>

[Installation](#installation) · [Projects](#projects-and-word-counting) · [Sessions](#writing-sessions) · [Inspiration](#inspiration) · [Challenges](#challenges) · [Shop](#shop-and-inventory) · [Library](#library-and-publishers) · [Career](#career-and-achievements) · [Diary](#diary-and-time-capsules) · [Rivalry](#literary-rivalry) · [Statistics](#statistics-and-findings) · [Settings](#settings-and-accessibility) · [Privacy](#privacy-and-saves) · [License](#license)

## Installation

You need **Obsidian 1.5.0 or later for desktop**. The plugin runs without a build step.

1. Download the repository through **Code → Download ZIP**, extract it and close Obsidian.
2. Open `.obsidian/plugins/` inside your vault. If you cannot see `.obsidian`, enable hidden files in your file manager.
3. Copy the inner [`camena/`](camena/) folder into it. The manifest should be at `.obsidian/plugins/camena/manifest.json`.
4. Reopen Obsidian and enable **Camena** under **Settings → Community plugins**. To switch the plugin to English, open the gear menu, choose **Idioma / Language → English** and save.

> **Upgrading an existing installation?** Close Obsidian and back up the entire plugin folder outside your vault. Replace only `main.js`, `manifest.json` and `styles.css`. Keep `data.json` and all backups. [Upgrade guide for v0.18.0 users](docs/Camena-0.19.0-Installation.md).

**Try it in a minute.** Open a Markdown note and type a sentence. Watch the counter change, then stop typing for three seconds to see when the coins stop. If you cannot find the panel, search for **Camena** in Obsidian’s command palette and choose **Focus panel**.

## Projects and word counting

Name your writer or keep **Camena**. In **Projects**, choose one of five proposals or enter your own title and a goal of 1 to 9,999,999 words. **More titles** refreshes the suggestions without clearing your draft. There are 240 titles across ten genres in both languages.

All notes in a vault share a project. Switch from a scene to your outline or collapse the panel and keep writing. Camena counts changes in the active Markdown editor. Opening an existing note, pasting a paragraph, moving the cursor or undoing a paste adds no words.

| Choose a project | Track progress |
| --- | --- |
| ![Genre suggestions, custom title and word goal](docs/capturas/proyectos.png) | ![Book counter and separate session goal](docs/capturas/sesion.png) |

Camena publishes the book when you reach its goal. With **Carry extra words over to the next project** enabled, typing five words at 498/500 gives your next project a three-word head start. You can disable this in the gear menu.

### Coins and royalties

You start at **1 coin per active second**. Each qualifying insertion keeps earnings active for three seconds. Overlapping intervals count only once. Your balance stops growing when that window ends or you close Obsidian.

| Project | Words | Added royalties per active second |
| --- | ---: | ---: |
| Flash fiction | 500 | +0.1 |
| Short story | 2,500 | +0.6 |
| Long story | 10,000 | +3 |
| Novella | 25,000 | +9 |
| Novel | 80,000 | +35 |

Custom goals count too. Every 500 published words add 0.1 coins per active second, with a bonus based on book length. Leftover words count toward the next block. The balance displays whole coins.

## Writing sessions

Open the **stopwatch** or run **Camena → Writing session**. You can aim for 300 words today while Camena works on an 80,000-word novel. A session has its own goal and can continue across projects.

| Mode | When it ends |
| --- | --- |
| Words | You reach the chosen count. |
| Time | The timer runs out. |
| Timed words | You reach the goal or run out of time. |
| Free | You choose to finish. |
| Pomodoro | You complete the last work block. The default is four 25-minute blocks with five-minute breaks. |

| Pomodoro settings | Session report |
| --- | --- |
| ![Block length, break duration and number of blocks](docs/capturas/pomodoro.png) | ![Word count, active time, pauses, speed and peak inspiration](docs/capturas/informe.png) |

Use the session strip to pause, resume, finish or skip a break. Closing Obsidian leaves the session paused. Camena keeps the current session or the latest report even when statistics history is off.

### Focus mode

Select the **four corners** icon. Keep just the scene, always show the book counter or give priority to an active session. Set opacity from 25% to 100%. Celebrations stay quiet while you work.

| While writing | With controls visible |
| --- | --- |
| ![Compact scene and word goal](docs/capturas/concentracion.png) | ![Controls for leaving focus mode, opening a session and changing settings](docs/capturas/controles.png) |

Hover over the scene or run **Focus panel** to bring the controls back. Leaving focus mode restores your previous layout.

## Inspiration

Camena estimates writing continuity from active time. Hover over the studio to see your current state. As you advance, each writing tool has its own strokes, glints or pulses.

| Preparing | Concentrating | Inspired | On a roll | In flow | Full inspiration |
| --- | --- | --- | --- | --- | --- |
| Start | 2 min | 5 min | 10 min | 20 min | 30 min |

These times assume no drops in level. You have **90 seconds to think or edit** before the first drop, then lose one level per minute. Ten minutes without writing end the continuity record. This grace period does not extend earnings or change a manual session timer.

<details>
<summary>See writing effects and time spent in each state</summary>

![Inspiration effects on paper, screens and other writing tools](docs/capturas/efectos.png)

![Active time and pauses for each inspiration state](docs/capturas/tiempos.png)

</details>

## Challenges

The **target** icon opens production, inspiration and personal best goals. Use the arrows to replace a pending goal while keeping applicable progress. A gold dot signals unclaimed rewards. Collecting your coins pays each reward once.

| Period | Goals | Rerolls | Local reset | Coins per goal |
| --- | ---: | ---: | --- | ---: |
| Daily | 3 | 3 | Midnight | 35–95 |
| Weekly | 5 | 5 | Monday at midnight | 105–285 |

| Daily | Weekly |
| --- | --- |
| ![Daily goals, progress bars and pending rewards](docs/capturas/diarios.png) | ![Weekly goals and remaining rerolls](docs/capturas/semanales.png) |

Set your **Daily baseline** between 100 and 20,000 words. It starts at 500. With enough history, Camena uses the median of recent writing days to adjust the difficulty.

## Shop and inventory

Preview an item in your scene before buying it. The two-column button switches between your current setup and the preview. Search by name or category, sort by price, filter by affordability and star favorites. Use **Inventory** to equip past purchases again.

![Previewing a hairstyle in the studio before purchase](docs/capturas/tienda.png)

- **Character.** Change gender and combine hairstyles, dyes, layered outfits and glasses. Some designs have lights, accessories and animated effects.
- **Studio.** Mix rooms, bookshelves, desks, chairs, lights, pets and decorations. Write with a pencil, quill, typewriter, tablet or magical and futuristic tools.
- **Complete studios.** All eleven sets include a matching bookcase. You pay only for missing pieces. Buying a room alone does not unlock the set.

<details>
<summary>Explore the eleven studios, outfits, hairstyles and inventory</summary>

![Eleven complete studios and their furniture](docs/capturas/estudios.png)

![Clothing layers in front of and behind the body](docs/capturas/vestuario.png)

![Contemporary haircuts and high-tech details](docs/capturas/peinados.png)

| Favorites | Inventory |
| --- | --- |
| ![Favorite studio sets](docs/capturas/favoritos.png) | ![Owned set ready to equip](docs/capturas/inventario.png) |

</details>

## Library and publishers

Each book has a cover and a publisher’s imprint. Search by title, sort by date, length or name and choose an unlocked shelf style or let it match your room.

![Four books, search bar, shelf selector and royalties](docs/Camena-0.19.0-Biblioteca.png)

Open a book to see its date, length, royalties, publisher, stars, ratings, sales, editions and reviews. When deleting a book, you can **keep or remove its royalties**. Deleting it also removes its time capsule.

| At publication | After 210 simulated days |
| --- | --- |
| ![El jardín de los ausentes with 118 sales and one edition](docs/Camena-0.19.0-Ficha.png) | ![The same book with 9,774 copies sold, two editions and new reviews](docs/Camena-0.19.0-Lectores.png) |

Camena assigns one of **16 fictional publishers**. Career titles influence initial reach and the chance of a prestigious imprint. A promotion can bring new readers to older books. Length has a modest effect on sales and never determines star ratings.

Reception evolves with elapsed days, including time away from Obsidian. Every 5,000 copies brings a new edition. Sales do not pay coins. Reviews come from a local collection of fictional responses and do not evaluate your notes.

## Career and achievements

The **trophy** opens your career overview. Select the title under Camena’s name to see the **12 ranks**, from Novice to Legendary writer. Each promotion combines unique achievements and published words. Open **Journey** to check both requirements and equip exclusive rewards.

| Journey | Promotion | Achievements |
| --- | --- | --- |
| ![Ranks, requirements and career rewards](docs/capturas/trayectoria.png) | ![Celebrating the Literary prospect title](docs/capturas/ascenso.png) | ![From hand to hand and the collected prize](docs/capturas/logros.png) |

There are **72 achievements in 16 categories**. Search by requirement, filter by proximity to completion or pin up to three goals. A gold dot on the trophy shows updates without interrupting you.

- **From hand to hand** awards 500 coins for selling 10,000 copies across your library.
- **Audience favorite** awards 800 coins for one book with at least 100 ratings and 4.5 stars.

Resetting the achievement run preserves titles, cosmetics and coins. Previously claimed prizes cannot be collected twice.

## Diary and time capsules

Open the **notebook** or select a line in the panel. The diary keeps Camena’s comments on meetings, purchases, publications, promotions, challenges, inspiration and returns. Combine searches by text, signature, date and event.

| Comment archive | Publication memory |
| --- | --- |
| ![Diary filters and dated comments](docs/capturas/diario.png) | ![A publication anniversary in Time capsules](docs/capturas/aniversario.png) |

From **Diary → Time capsules** or a book’s details, switch between **At publication** and **Today**. The comparison preserves the original signature, rank, appearance and studio without changing what you have equipped.

| At publication | Today |
| --- | --- |
| ![Camena in her original night studio](docs/capturas/capsula.png) | ![The same book with the writer’s current appearance and room](docs/capturas/hoy.png) |

Camena remembers 30 days, 100 days and yearly anniversaries. Scenes have been saved since v0.18.0. Deleting a capsule preserves the book and royalties. **Clearing the entire diary also removes the capsules.**

## Literary rivalry

Rivalry is optional and starts off. Choose a name, appearance, personality and pace. Your rival starts with a simple studio and a 500-word goal. As they publish, they gain recognition, furnish their studio and build a library.

| Rival’s studio | Correspondence |
| --- | --- |
| ![Studio, mood and current manuscript](docs/capturas/rival.png) | ![Daily question and reply](docs/capturas/cartas.png) |

Ask one question per local day, view [their publications](docs/capturas/rival-libros.png) or pause the simulation. Paused days are skipped when you resume. Your rival’s activity stays separate from your statistics, earnings, challenges and achievements.

## Statistics and findings

History is **off by default** on a fresh install. To track habits, open **Statistics** from the bar chart and enable history. Select a day, month or year and switch tabs without losing your place.

| Overview | Habits |
| --- | --- |
| ![Totals and comparison with the previous period](docs/capturas/resumen.png) | ![Writing streak, time slots and activity heatmap](docs/capturas/habitos.png) |

| Tab | What you can explore |
| --- | --- |
| Overview | Words, active days, best day and comparison with the previous period. |
| [Production](docs/capturas/produccion.png) | Words by hour, day or month, a data table and individual sessions. |
| Habits | Peak hour, current and longest streaks, and distribution by weekday and time. |
| [Inspiration](docs/capturas/tiempos.png) | Time in each state, pauses, rises, drops and recovery. |
| [Challenges](docs/capturas/stats-desafios.png) | Completed goals, rerolls, completion time and prizes. |
| [Findings](docs/capturas/hallazgos.png) | Comparisons by time and day with the method and sample available. |

<details>
<summary>How to interpret a finding and inspect the data</summary>

Camena compares evening words per session with other hours, morning writing speed with the rest of the day, and weekend active minutes with weekdays. Use the selected period or a 28-day window.

Each group needs at least six complete sessions on four distinct dates spanning seven or more days. Comparisons use medians. If observations are missing, Camena shows what is still needed. A difference between time slots describes your records without establishing its cause.

![Method, comparison groups and sample size](docs/capturas/metodo.png)

[See sample session data](docs/capturas/datos.png)

</details>

## Settings and accessibility

Use the **gear** to change the writer’s name, language, panel position and size, navigation color, readability and motion. Separate controls cover character effects, surroundings and promotion notices.

| Navigation color | Focus mode | Motion |
| --- | --- | --- |
| ![Color picker and selected option preview](docs/capturas/color.png) | ![Counter and opacity preferences](docs/capturas/ajustes.png) | ![Character and studio animation options](docs/capturas/movimiento.png) |

Search for **Camena** in Obsidian’s command palette. Assign shortcuts to **Focus panel**, **Announce progress**, **Collapse or expand panel** and **Toggle focus mode**. Use Tab and Shift + Tab to navigate, Enter or Space to activate controls and Escape to close dialogs. **Return to editor** takes you back to the note.

## Privacy and saves

Counting happens locally using changes in the focused editor and their immediate context. Camena does not capture global keyboard input or save note text, note paths or keystroke sequences. Saves do contain your writer’s name, project titles, preferences and progress.

| File in `.obsidian/plugins/camena/` | Contents |
| --- | --- |
| `data.json` | Active save. |
| `data-v…backup.json` | Verified backup of a previous version before migration. |
| `data-recovery.json` | Rolling recovery copy. |
| `data-local-….json` | Local copy Camena tries to preserve when a conflict occurs. |

If you sync your vault, let synchronization finish before opening it on another device. For write errors, check available space and permissions and run **Retry save**. If there is a conflict, close Obsidian and keep both copies before choosing one to restore.

**Full reset** clears the active save and returns Camena to its initial state. You must type `ELIMINAR` in Spanish or `DELETE` in English. External backups and Git history may retain older copies. To delete statistics alone, choose **Clear history**.

## License

**Copyright © 2026 Facundo Furlan.** Camena uses a [custom noncommercial license](LICENSE). Its source is available for inspection and auditing.

- **Your writing is yours.** You may use Camena for free in paid work and publish or sell your writing without paying royalties or crediting Camena in your work.
- You may modify your private installation, contribute improvements and show Camena in tutorials or reviews with credit to the project, including in monetized media.
- Selling the plugin, redistributing copies or modified versions and incorporating its assets into other products require written permission, subject to the exceptions in the license and applicable law.

[Copyright and permissions](COPYRIGHT.md) · [Art and writing](ASSETS-LICENSE.md) · [Contributing](CONTRIBUTING.md) · [Third-party notices](THIRD-PARTY-NOTICES.md)

## Development

The plugin lives in [camena/](camena/) and its tests in [tests/](tests/). With Node.js 24, run `npm install` followed by `npm test` at the repository root. Optional historical migration tests require separate test saves.

Screenshots and illustrations come from test vaults and several Camena versions. They show the Spanish interface and may include simulated dates, older prices or previous layouts. This guide describes v0.19.0.
