# Genesis slide pictures

The pictures and build for `path-slide-pictures-genesis` (2026-12-31), ready for
Rob's pick of a mock. The mock settles only how a picture sits on an idea card;
the choices below hold for all three. `path-slide-pictures-exodus` can follow
the same build.

## What is bare

20 idea cards (the second and third of each of the ten ideas), ten checks, and
the text-only Go further at `abrahams-call` further-1. Verse slides may stay
bare. Count again with
`node scripts/art/path-slide-visuals.mjs --base http://127.0.0.1:3000 --stops in-the-beginning,flood-and-tower,abrahams-call,jacob-becomes-israel,meant-for-good`.

## The pictures

Card 2 is `body[1]` (slot 2 in `content/art/ideas.json`), card 3 is `body[2]`
(slot 3). File names are on Wikimedia Commons. "Seen" means looked at small;
crops at the picked mock's shape are still to check. Every fact spoken about a
picture still needs its sources in `content/art/slide-art-claims.json`.

| Idea | Card | Picture | File | Note |
| --- | --- | --- | --- | --- |
| good-world | 2 | Adam naming the animals, Sister Haggadah, 14th century | `Adam naming the animals.jpg` (1500 px) | Seen. Worn, but no nudity. The Meteora fresco is clearer, only 600 px, with a nude Adam |
| good-world | 3 | Earthrise, Bill Anders, 24 December 1968 | `NASA Earthrise AS08-14-2383 Apollo 8 1968-12-24.jpg` | Seen. The crew read Genesis 1:1-10 on air that day. Small Earth: crop in |
| garden-and-the-choice | 2 | Domenichino, The Rebuke of Adam and Eve, 1626, National Gallery of Art | `Domenichino, The Rebuke of Adam and Eve, 1626, NGA 111718.jpg` | Seen. Tag nudity; swap is a crop of God and the angels |
| garden-and-the-choice | 3 | Open: God clothing Adam and Eve, or the way out | | Tissot's is 445 px and part nude: dropped |
| flood-and-covenant | 2 | Jan Brueghel the Elder, The Entry of the Animals into Noah's Ark, 1613, Getty | `Jan Brueghel the Elder - The Entry of the Animals into Noah's Ark - Google Art Project.jpg` | Not looked at yet |
| flood-and-covenant | 3 | Koch, Landscape with Noah's Thank Offering, 1803, Städel | `Joseph Anton Koch 006.jpg` | Seen. The Städel credits Koch and Gottlieb Schick |
| babel | 2 | Lucas van Valckenborch, The Tower of Babel, about 1594 | `Lucas van Valckenborch - Tower of Babel.jpg` | Seen. A tall tower: needs a tall frame |
| babel | 3 | The ziggurat of Ur | `Ziggarat of Ur 001.jpg` | Seen. Much of the face is a modern rebuild: say so |
| leave-your-country | 2 | Lastman, Abraham's Journey to Canaan, 1614 | `Lastman, Pieter - Abraham's Journey to Canaan - 1614.jpg` | Seen |
| leave-your-country | 3 | Bünting's clover leaf map, 1581 | `1581 Bunting clover leaf map.jpg` | Not looked at yet |
| binding-of-isaac | 2 | Beth Alpha synagogue mosaic, 6th century | `Beth Alfa Synagogue Mosaic 02.JPG` (CC BY-SA 3.0, Anatavital) | Seen. The ram by the tree, a hand from heaven above |
| binding-of-isaac | 3 | Lear, Jerusalem from the Mount of Olives, 1858-59 | `Edward Lear - Jerusalem from the Mount of Olives - Google Art Project.jpg` | Seen |
| birthright-and-blessing | 2 | Ribera, Isaac Blessing Jacob, 1637, Prado | `José de Ribera - Jacob Receives Isaac's Blessing - WGA19377.jpg` | Seen. 984 px; cropped at the sides |
| birthright-and-blessing | 3 | Isaac Master, Isaac Rejects Esau, Assisi, 1290s | `Giotto di Bondone 080.jpg` | Seen. Credit the Isaac Master: Giotto's own note comes later in the path |
| wrestling-at-the-jabbok | 2 | Rembrandt, Jacob Wrestling with the Angel, about 1659, Berlin | `Rembrandt - Jacob Wrestling with the Angel - Google Art Project.jpg` | Not looked at yet. Rembrandt is already introduced |
| wrestling-at-the-jabbok | 3 | The Merneptah Stele, first mention of Israel | reuse `/art/facts/merneptah.webp` | Credit as in `content/did-you-know` |
| coat-and-the-pit | 2 | Overbeck, Joseph Sold by His Brothers, 1816-17, Berlin | `Friedrich Overbeck 002.jpg` | Seen. Joseph in a loincloth |
| coat-and-the-pit | 3 | Procession of the Aamu, Beni Hasan | `Procession of the Aamu, Tomb of Khnumhotep II (composite).jpg` | Seen. Very long: crop. The 1902 drawing of it is the Genesis setting picture |
| meant-for-good | 2 | Bronzino, Joseph Pardons His Brothers, tapestry, 1550-53 | `Bronzino - Giuseppe perdona i fratelli, 1550-1553.jpg` (CC BY-SA 4.0) | Seen. Tall; bare backs, borders with small nudes: crop in |
| meant-for-good | 3 | Coffin of Nakhtkhnum, Egypt, Met | `Coffin of Nakhtkhnum MET DT528.jpg` (CC0) | Seen |

Go further 1 at `abrahams-call` needs one more: a photo of Harran or Shechem.
Two are still open, then: that one and the garden's third card.

Commons search can answer "too busy" with an empty list. Read the `error` field,
and list categories or file-name prefixes instead.

## The build

- Add the pictures as slots 2 and 3 with `scripts/assets/slot-pictures.ts` (a
  `nudity` picture is added by hand with its swap). They also fill the key idea
  pages.
- A slot flag marks a picture as drawn on its paragraph's card in a Path deck.
  Go further never picks a flagged slot, so the other paths that use these ideas
  (babylon, abraham, jerusalem, jesus-in-the-old-testament, joseph, the-jordan)
  don't change.
- A session flag on the five stops turns the card pictures on. Change
  `slidePictures`, `IdeaCards` and `picturesOn` in `stop-narration.ts` together:
  the parts for cards 2 and 3 are told right after the idea clip.
- Checks show the idea's sketch as a small medallion, not narrated.
- The Go further picture is a slot without the flag, so it shows on the abraham
  path too and needs its part there.
- Each picture gets a fit line
  (`content/art/slide-fit.json`), its claims, and its narration in
  `content/paths/narration/whole-story.json`. A maker's note is said once a path,
  where the maker is first met.
- About 21 clips, $0.06 to $0.15 on Flash Batch at the 2026 price.
