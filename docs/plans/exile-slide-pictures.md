# Exile to the Word made flesh slide pictures

The pictures for `path-slide-pictures-exile`, built 2027-01-02 on the build in
`genesis-slide-pictures.md` (mock C). No code changed: the five stops set
`cardPictures`, and the pictures are slots in `content/art/ideas.json` flagged
with `paragraph` 1 (card 2), 2 (card 3) or 3 (card 4). No art was generated.

Count again with
`node scripts/art/path-slide-visuals.mjs --base http://127.0.0.1:3000 --stops both-kingdoms-fall,exiles-in-babylon,coming-home,word-became-flesh,follow-me`.

| Idea | Card | Picture | Note |
| --- | --- | --- | --- |
| the-fall-of-samaria | 2 | Bronze bull from a hilltop shrine, Israel Museum | |
| the-fall-of-samaria | 3 | Two Babylon lions in glazed brick, Met | |
| jerusalem-falls | 2 | Wierix after de Vos, the capture of Zedekiah, 1585 | |
| jerusalem-falls | 3 | The city gate at Tell en-Nasbeh | |
| jerusalem-falls | 4 | Ration tablet from Nebuchadnezzar's palace, Berlin | The slot was there |
| even-if-he-does-not | 2 | After John Martin, the three before Nebuchadnezzar | |
| even-if-he-does-not | 3 | Simeon Solomon, Shadrach, Meshach and Abednego | |
| dry-bones | 2 | Dry bones, Dura-Europos | The slot was there |
| dry-bones | 3 | Scroll of Fire, Jerusalem | |
| the-lord-stirred-cyrus | 2 | De Keyser, Cyrus restores the temple vessels | The slot was there |
| the-lord-stirred-cyrus | 3 | Jan Luyken, the return from exile, 1698 | |
| the-joy-of-the-lord | 2 | Levites reading the Law, 1873 | Artist unknown |
| the-joy-of-the-lord | 3 | Schnorr, Ezra reads the Law | |
| the-joy-of-the-lord | 4 | Foster's booths | The slot was there |
| the-word-became-flesh | 2 | Christ Pantokrator, Cefalù | CC BY-SA |
| the-word-became-flesh | 3 | Georges de La Tour, the newborn child, Rennes | |
| shepherds-and-angels | 2 | Limbourg brothers, Très Riches Heures, fol. 48r | |
| shepherds-and-angels | 3 | Van der Goes, Portinari Altarpiece, detail | |
| baptized-and-named | 2 | Tissot, Jesus Ministered to by Angels | |
| baptized-and-named | 3 | Book of Kells, fol. 130r, the opening of Mark | |
| follow-me | 2 | Armitage, Christ calling James and John | The slot was there |
| follow-me | 3 | Ghirlandaio, the calling of the apostles | |

Two Go further pictures at `coming-home` are new to the road too: a modern
sukkah (the-joy-of-the-lord) and Collaert's Cyrus, each with its own part.

For the next set of stops:

- `validate` refuses one picture under two ideas. Look in `ideas.json` for the
  file before picking it: six of the first picks here were in use elsewhere.
  A chapter picture (`/art/chapters/`) may be used again, and so may a slot
  already on the same idea, by flagging its `paragraph`.
- Georges de La Tour is now introduced at `word-became-flesh`, so Matthew at
  `he-is-risen` meets him again.

After the code review: the infant in the Portinari picture is unclothed, so it is tagged and has a cropped swap (Mary and the shepherds) for readers who hide nudity.
