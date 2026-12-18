# Likenesses: which sketches get a real face

Rob, 2026-12-09: AI sketches stay faceless unless we know what the person
looked like. Where a portrait made in the person's lifetime survives (a coin,
a bust, a painting from life), the sketch gets real features, drawn from that
source, and the source is linked to the sketch.

## The rule

- **A face only from a source.** A sketch gets facial features only when a
  likeness made in the person's lifetime survives, or a later copy of one,
  like Roman marble copies of a lost bronze. Idealised images and
  stock types, like Egyptian, Assyrian and Persian reliefs, give dress, hair,
  beard and crown, but the face stays faceless.
- **The source goes into the prompt.** The source image (Commons, openly
  licensed) is attached to the prompt as a reference, and the prompt says to
  take the features from it. Its file goes in `docs/art/reference/` and its
  Commons page in the prompt entry.
- **The source goes on the page.** The portrait's manifest entry
  (content/art/portraits.json) records the likeness source: title, place,
  date, Commons URL and licence. The caption under the medallion or sheet
  says it, for example "Face after a coin of Nero, about AD 64 (British
  Museum)". How we built this explains the rule.
- **Everyone else stays faceless**, as now: everyone in Israel's story, Jesus,
  Mary and the apostles, and anyone with no surviving likeness.
- **Check each source** before prompting: whether the portrait is from life or
  a later copy, who identified it, and whether scholars agree.

## In the Bible's story: likeness survives (draft, to verify)

Today none of these has an AI sketch; most have a people page.

| Person | Bible | Source of the likeness | Face? |
| --- | --- | --- | --- |
| Augustus | Luke 2:1 | Many statues (Prima Porta) and coins | yes |
| Tiberius | Luke 3:1, the Caesar of the tribute coin | Statues, busts and the denarius itself | yes |
| Claudius | Acts 11:28, 18:2 | Statues and coins | yes |
| Nero | The Caesar Paul appealed to (Acts 25) | Coins and busts | yes |
| Vespasian and Titus | The fall of Jerusalem (AD 70) | Busts, coins, the Arch of Titus | yes |
| Domitian | Often linked to Revelation | Busts and coins | yes |
| Herod Agrippa I | Acts 12 | Coins with his portrait, minted outside Judea | yes, if a clear coin is found |
| Aretas IV | 2 Corinthians 11:32 | Nabataean coins | yes, if clear |
| Seneca (Gallio's brother) | Acts 18 (Gallio) | The Berlin double herm with Socrates | yes, for Seneca only |
| Antiochus IV Epiphanes | Daniel 11, the Maccabees | Coins | yes |
| Alexander the Great | Daniel 8 (the goat) | Busts after Lysippos, the Alexander Mosaic | yes |
| Ptolemy II | The Septuagint legend | Coins | yes |
| Cleopatra VII | Background to Herod | Coins and debated busts | yes, from coins |
| Ramesses II | A candidate pharaoh of the Exodus | Statues and his mummy | debated identification; face of Ramesses only, captioned as such |
| Taharqa (Tirhakah) | 2 Kings 19:9 | Statues and a sphinx | yes |
| Jehu | 2 Kings 9 to 10 | The Black Obelisk: the only picture of an Israelite king made in his lifetime | dress and pose only |
| Sennacherib, Tiglath-pileser III, Shalmaneser III | Kings | Assyrian palace reliefs | dress and pose only |
| Darius I, Xerxes (Ahasuerus), Artaxerxes | Ezra, Esther, Nehemiah | Persepolis and Behistun reliefs | dress and pose only |
| Shishak (Shoshenq I) | 1 Kings 14:25 | The Karnak relief | dress and pose only |
| Nebuchadnezzar | Kings, Daniel | A stela showing a king, likely him | dress and pose only |

No likeness at all: Herod the Great, Herod Antipas, Pilate, Caiaphas, Felix,
Festus, Cyrus, and everyone in Israel's own story. The Lachish reliefs show
how the people of Judah dressed in 701 BC, and the Fayum mummy portraits
(Roman Egypt, first to third centuries AD) show real faces of ordinary people
of the New Testament period: good references for dress and look, never for a
named person.

## Beyond the Bible

From docs/plans/beyond.md. Real likenesses begin with Constantine; most
medieval figures are stylised; from about 1500 most people have portraits from
life.

| Person | Source | Face? |
| --- | --- | --- |
| Constantine | The colossal head (Rome), coins | yes |
| Josephus | No reliable likeness (the "Josephus" bust is doubtful); the Whiston frontispiece is imagined | no |
| Origen, Eusebius, Athanasius, Jerome, Augustine, Irenaeus | Later icons and paintings only | no |
| Bede, Wycliffe | Later imagined portraits | no |
| Gutenberg | Imagined portraits, none from life | no |
| Erasmus | Holbein, Dürer, Metsys, from life | yes |
| Martin Luther | Cranach, from life | yes |
| William Tyndale | Later imagined portrait | no |
| Lancelot Andrewes | Portraits from life | yes |
| Miles Coverdale | Engravings, probably later; check | to check |
| Tischendorf, Westcott and Hort | Photographs | yes |

## Work

1. Verify each row: the source, whether it is from life, and its Commons page
   and licence.
2. Add the reference images to docs/art/reference/ and a `likeness` field to
   the portrait manifest (schema change), shown in the caption.
3. Prompt each sketch with the likeness reference attached; Flash, batch.
4. How we built this: one line on the rule.

## Done 2026-12-18 (real-faces)

Sources verified on Commons (each in content/art/portraits.json under
`likeness`: caption, Commons page, licence) and 19 sketches made on Flash by
Batch, one candidate of two picked by eye against its source: Augustus,
Tiberius, Claudius, Nero, Vespasian, Titus, Domitian, Aretas IV, Seneca,
Antiochus IV, Alexander, Ptolemy II, Cleopatra VII, Ramesses II, Taharqa,
Constantine, Erasmus, Luther, Tischendorf.

- Dropped: Herod Agrippa I (the Commons coin is too worn to read a face from).
  Andrewes and Coverdale stay faceless: the portraits we found are later.
  Tischendorf (photograph from life) took the nineteenth place.
- Caption shows on the person's sheet ("Face after ... Wikimedia Commons,
  licence. A sketch, not a photograph."). Only Aretas and Tirhakah (Taharqa)
  have a sheet today; the other 17 portraits wait on a sheet for their
  entity (Titus here is the emperor, id `titus-the-emperor`; the sheet
  `titus` is Paul's companion).
- The source photographs are in docs/art/reference/ locally and not
  committed (art leaves git, DECISIONS 2026-12-15); the sketches are.
