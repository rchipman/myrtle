# Judges and Kings slide pictures

The pictures for `path-slide-pictures-judges-kings`, built 2027-01-02 on the
build in `genesis-slide-pictures.md` (mock C). No code changed: the five stops
set `cardPictures`, and the pictures are slots in `content/art/ideas.json`
flagged with `paragraph` 1 (card 2) or 2 (card 3). No art was generated.

Count again with
`node scripts/art/path-slide-visuals.mjs --base http://127.0.0.1:3000 --stops when-the-judges-ruled,a-king-like-the-nations,king-after-gods-heart,wisdom-and-a-temple,a-kingdom-splits`.

| Idea | Card | Picture | Note |
| --- | --- | --- | --- |
| the-cycle-of-the-judges | 2 | Bronze and gold storm god from Minet el-Beida, Louvre | The Louvre's record says only "a god": Baal is said as the usual view |
| the-cycle-of-the-judges | 3 | Othniel, Illustrated Chronicle of Ivan the Terrible | |
| gideon-in-the-winepress | 2 | Bol, Gideon's Offering, 1640 | |
| gideon-in-the-winepress | 3 | Sluyter after Hoet, the altar of Baal destroyed | The slot was there; alt and title corrected |
| give-us-a-king | 2 | Samuel window, St Mungo Museum, Glasgow | Maker not sourced, so not named |
| give-us-a-king | 3 | Model bakery from the tomb of Meketre, Met | |
| david-and-goliath | 2 | Solimena, David refusing Saul's armor | |
| david-and-goliath | 3 | Morgan Picture Bible, fol. 28v | Cropped to the sling scene: the beheading beside it breaks the no-gore rule |
| davids-son | 2 | Circle of Geertgen, The Tree of Jesse | |
| davids-son | 3 | Masolino, Peter preaching, Brancacci Chapel | |
| you-are-that-man | 2 | Siberdt, Nathan rebukes David | |
| you-are-that-man | 3 | Paris Psalter, fol. 136v | |
| an-understanding-heart | 2 | Flinck, Solomon prays for wisdom | |
| an-understanding-heart | 3 | Pamplona Bible in Augsburg, Solomon before the ark | Its Latin is 1 Kings 8:5, a later day: said so |
| building-the-temple | 2 | Jan Luyken, the building of the temple, 1700 | |
| building-the-temple | 3 | Tissot, the bronze Sea, sketch | Reused |
| to-your-tents-o-israel | 2 | Holbein, Rehoboam, 1530 | |
| to-your-tents-o-israel | 3 | Schnorr, The Kingdom Divided | Cropped at the left edge |
| fire-on-mount-carmel | 2 | Gute's copy of the prophets of Baal, Dura-Europos | Hiel is from Jewish legend: said so |
| fire-on-mount-carmel | 3 | Elijah's sacrifice, Dura-Europos | |

Three Go further slides had no picture either. Their slots have no `paragraph`
flag, so they show wherever the idea's Go further does, and each path that shows
one tells it. They are Tissot's Deborah beneath the palm
tree (the-cycle-of-the-judges), the round altar at Megiddo (an-understanding-heart)
and Doré's Solomon Receives the Queen of Sheba (davids-son, which also plays on
`line-of-david` and `jesus-in-the-old-testament`).

For the next set of stops:

- The counter calls "1Sam 8:5" a slide that isn't a verse, because it looks for
  a space after the book number. Those are verse slides.
- `npm run check:path-pictures` refuses a picture that is already another Path
  stop's own. Run it before voicing: the 1645 Deborah print was swapped for this.
- A maker met only in Go further is not met: many readers skip it. So Hoet and
  Schnorr are introduced here on the road, and Jan Luyken at the temple, which
  took his bio off Ezra at `coming-home`.
- A second reader found problems in 14 of the 20 texts: who stands where, which
  animals, and lines the sources didn't carry.
