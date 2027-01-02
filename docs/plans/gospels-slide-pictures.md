# The Gospels to Pentecost slide pictures

The pictures for `path-slide-pictures-gospels`, built 2027-01-02 on the build in
`genesis-slide-pictures.md` (mock C). No code changed: the five stops set
`cardPictures`, and the pictures are slots in `content/art/ideas.json` flagged
with `paragraph` 1 (card 2), 2 (card 3) or 3 (card 4). No art was generated.

Count again with
`node scripts/art/path-slide-visuals.mjs --base http://127.0.0.1:3000 --stops upside-down-kingdom,who-do-you-say,the-cross,he-is-risen,the-spirit-comes`.

| Idea | Card | Picture | Note |
| --- | --- | --- | --- |
| but-i-tell-you | 2 | The hill of Hippos (Sussita) | CC BY |
| but-i-tell-you | 3 | Jan Luyken, Dirk Willems saves his pursuer, 1685 | |
| but-i-tell-you | 4 | Crown anemones at Arbel | |
| lost-and-found | 2 | Rubens, The Prodigal Son, 1618 | |
| lost-and-found | 3 | Batoni, The Return of the Prodigal Son, 1773 | |
| lost-and-found | 4 | Galle after Heemskerck, the older brother, 1562 | The slot was there |
| who-do-you-say | 2 | Niches in the cliff at Banias | CC BY |
| who-do-you-say | 3 | El Greco, Christ Healing the Blind, Met | Swap |
| lazarus-come-out | 2 | Bergheim, Bethany, about 1860 | |
| lazarus-come-out | 3 | Sebastiano del Piombo, The Raising of Lazarus | |
| he-washed-their-feet | 2 | Tintoretto, Christ Washing the Feet, London | |
| he-washed-their-feet | 3 | Nikolai Ge, going out to Gethsemane, 1888 | |
| it-is-finished | 2 | Rossetti, Mary in the House of St John | |
| it-is-finished | 3 | Gérôme, Consummatum est, 1867 | Only the crosses' shadows |
| it-is-finished | 4 | Ciseri, The Entombment, 1883 | |
| he-has-risen | 2 | Rubens, The Holy Women at the Sepulchre | |
| he-has-risen | 3 | Tanner, The Two Disciples at the Tomb | |
| go-and-make-disciples | 2 | Netherlandish woodcut, Christ and the three Marys | Artist unknown |
| go-and-make-disciples | 3 | Pericopes of Henry II, about 1010 | |
| the-day-of-pentecost | 2 | The Theodotos inscription | A replica, CC BY-SA |
| the-day-of-pentecost | 3 | A stepped pool on the Ophel | CC BY |
| stephen-full-of-grace | 2 | Carpaccio, The Disputation of Saint Stephen, 1514 | |
| stephen-full-of-grace | 3 | Elsheimer, The Stoning of Saint Stephen | Swap |

Go further at `upside-down-kingdom` also gains Rosselli's Sermon on the Mount
(cropped above a bare child at the front).

For the next set of stops:

- Look at every picture full size for bare figures and putti before writing:
  El Greco and Elsheimer each needed a cropped swap.
- An idea holds at most eight picture slots. The unfilled "man offering water
  to a neighbor" on but-i-tell-you gave its place to Dirk Willems, who shows the
  same teaching.
- El Greco is now introduced at `who-do-you-say`, and Galle and Heemskerck at
  `upside-down-kingdom`, so their pictures at `the-spirit-comes` say "again".
- Check that a place photo shows the place. The Library of Congress "Banias,
  shrine to god Pan" (matpc.07201) shows a cut-stone wall, not the cliff, so it
  was dropped for a 2011 photo.
