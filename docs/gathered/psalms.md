# Gathered: Psalms

Step 5j log (docs/plans/hydrate-book.md). Read from data/bible/bsb/Ps, 2026-12-08.
Bible-only lines carry verse refs. Outside facts were gathered while writing the
ideas, reception and world events; the ones used in reader copy cite source ids
in content/sources/psalms.json and content/sources/psalms-reception.json. Lines
marked "unchecked" were not opened against a source yet. Psalms belongs to the
World of the Kingdom (storyPlace kingdom): most of its songs are tied to David,
the temple on Zion and its choirs, though some come from the exile and the
return. Its authors, the date of the collection and whether the five-book order
was planned are shown as debated in book.json. David, Asaph, Heman, Korah,
Solomon, Moses, Nathan, Bathsheba, Doeg, Saul, Absalom, Zion, Babylon, Edom,
Meribah, Shiloh and the Kishon were reused from the index, not copied.

## 1. Worlds

### Which World

- David on the run from Saul and from Absalom: headings of Ps 3, 34, 52, 54, 56, 57, 59, 63, 142. 1Sam 21-24, 2Sam 15.
- Temple worship on Zion: choirs, festivals, pilgrims climbing to Jerusalem. Ps 122:1-2, 134:1-2, 1Chr 16:4-7, 25:1.
- The king in Jerusalem: royal psalms for coronation, a wedding and battle. Ps 2, 18, 20, 21, 45, 72, 89, 101, 110, 132, 144.
- The fall of Jerusalem and exile: Ps 74, 79, 137. The return: Ps 126.
- Map events (content/books/psalms/map.json, 17): the heading events of David's life (Absalom, Gath, Doeg, the cave, the Ziphites, Saul's watchmen, Nathan, the Valley of Salt), the ark brought to Zion, and the history psalms' events (the sea, Meribah, Shiloh, the Kishon, Sihon and Og, the burned sanctuary, Babylon, the return).
- World events added for about 1200 to 700 BC (content/world-events.json): samaveda-chants (Vedic chant hymns, debated date), gathas-of-zarathustra (debated date), aguada-fenix (the great Maya platform), brudevaelte-lurs (Bronze Age horns from Denmark) and yayoi-rice (rice farming reaches Japan, debated date). They set the psalms' singing beside other hymns and music of the time, not a date for any psalm.

### Daily life

- Harp, lyre, horn, trumpet, tambourine, pipe and cymbals. Ps 150:3-5, 33:2, 81:2-3. Room: music (existing entry).
- Selah, a word for the singers whose meaning is lost. Ps 3:2, 46:3. Room: music. New Then & Now entry: selah.
- Alphabet poems: Ps 9-10, 25, 34, 37, 111, 112, 119, 145. Room: writing. New Then & Now entry: acrostic.
- Shepherds, rods and staffs, still water. Ps 23:1-4, 78:70-72. Room: farming (existing entry).
- Pilgrim feasts and climbing to Jerusalem. Ps 120-134. Room: religion.
- Anointing oil on the head and beard. Ps 23:5, 133:2. Room: religion (existing entry).
- Sheol and the pit, the silent land of the dead. Ps 6:5, 88:3-12, 16:10, 49:15. Room: religion (existing entry from Job).
- City walls, gates and towers. Ps 48:12-13, 122:2-7. Room: war.
- Threshing floors and chaff blown away. Ps 1:4. Room: farming (existing entry).
- Harps hung on trees in exile. Ps 137:2. Room: music.

### Peoples and places

- Zion and Jerusalem, Babylon, Edom, Tyre, Philistia, Cush, Egypt (Rahab), Moab, Ammon, Amalek, Assyria, Tarshish, Sheba, Seba, Hermon, Bashan, Lebanon, Kadesh, Ephrathah, the fields of Jaar.
- New people: Ethan the Ezrahite (ethan.json) and Melchizedek (melchizedek.json). Ethan's identity is debated: the singer of 1 Chronicles 15 or the wise man of 1 Kings 4:31 (unchecked whether they are one man).
- Heman, Asaph, Jeduthun and the sons of Korah were reused.

## 2. Beyond

Era for all: kingdom, with some songs from the exile and the return. Priority in brackets.

- [A] Who wrote the psalms: headings as authorship, or later notes of collection or style ("of David" as by, for, or in the manner of).
- [A] When the collection was made and whether the five books are a planned story (the Wilson reading of Books Three and Four answering the fall of David's line), or a looser gathering.
- [A] The cursing psalms (35, 69, 109, 137): honest prayer handed to God, words to be outgrown in the light of the Gospel, or prayers against evil itself.
- [A] The royal psalms: songs for Israel's kings, promises read forward to the Messiah, or both.
- [A] Selah: a pause, a musical break, a lift of the voice, or "forever."
- [A] Hebrew and Greek numbering: Ps 9-10 joined, 114-115 joined, 116 and 147 split in the Septuagint and Vulgate.
- [A] Sheol and hope beyond death: Ps 6:5 and 88 against Ps 16:10, 49:15 and 73:24.
- [B] The Great Psalms Scroll (11Q5): a different order and extra psalms; a sign of an open collection or a separate prayer book.
- [B] Psalm 151 in the Septuagint and at Qumran.
- [B] Luther's Ein feste Burg on Psalm 46, the Bay Psalm Book (1640), Isaac Watts, the Hallel at Passover, Psalm 23 at funerals.
- [C] Psalm 46 "Shakespeare" word count (46th word "shake", 46th from the end "spear"): a curiosity, not used.

## 3. Paths

- Lament as faith: Ps 13, 22, 88 (keys: how-long-o-lord, forsaken-and-pierced), Job 3, Lam 3.
- The king and the Messiah: Ps 2, 110, 118 (keys: the-gateway, priest-and-king, the-stone-the-builders-rejected), 2Sam 7, Acts 2:34-35, Heb 7.
- Confession and forgiveness: Ps 32, 51 (key: create-in-me-a-clean-heart), 2Sam 12, 1John 1:9.
- God in creation: Ps 8, 19, 104 (key: the-heavens-declare), Gen 1, Job 38.
- The law as a gift: Ps 1, 19, 119 (keys: the-gateway, a-lamp-to-my-feet), Deut 6, Josh 1:8.
- Pilgrimage and Zion: Ps 46, 48, 84, 120-134 (keys: god-is-our-refuge, songs-of-ascents), Isa 2:2-4.
- Israel's story retold: Ps 78, 105, 106 (key: tell-the-next-generation), Exodus, Neh 9.
- Exile and anger: Ps 137 (key: by-the-rivers-of-babylon), Lam 4:21-22, Obad.
- Praise at the end: Ps 146-150 (key: let-everything-that-has-breath), Rev 5:13.

## 4. Echoes

Each checked against the BSB text in data/bible/bsb when it was used in a cue. Loose allusions are marked.

- Ps 2:7 -> Acts 13:33, Heb 1:5, 5:5 ("You are My Son; today I have become Your Father").
- Ps 2:1-2 -> Acts 4:25-26 (the nations rage).
- Ps 8:4-6 -> Heb 2:6-8; Ps 8:2 -> Matt 21:16.
- Ps 16:8-11 -> Acts 2:25-28, 13:35.
- Ps 22:1 -> Matt 27:46, Mark 15:34; Ps 22:18 -> John 19:24; Ps 22:22 -> Heb 2:12.
- Ps 31:5 -> Luke 23:46 ("Into Your hands I commit My spirit").
- Ps 34:20 -> John 19:36 (not one bone broken; also Exod 12:46).
- Ps 40:6-8 -> Heb 10:5-7.
- Ps 41:9 -> John 13:18.
- Ps 44:22 -> Rom 8:36.
- Ps 45:6-7 -> Heb 1:8-9.
- Ps 68:18 -> Eph 4:8 (a free quotation).
- Ps 69:9 -> John 2:17, Rom 15:3; Ps 69:25 with Ps 109:8 -> Acts 1:20.
- Ps 78:2 -> Matt 13:35; Ps 78:24 -> John 6:31.
- Ps 82:6 -> John 10:34.
- Ps 91:11-12 -> Matt 4:6, Luke 4:10-11.
- Ps 95:7-11 -> Heb 3:7-11, 4:3-7.
- Ps 102:25-27 -> Heb 1:10-12.
- Ps 110:1 -> Matt 22:44, Acts 2:34-35, Heb 1:13; Ps 110:4 -> Heb 5:6, 7:17.
- Ps 117:1 -> Rom 15:11.
- Ps 118:22-23 -> Matt 21:42, Acts 4:11, 1Pet 2:7; Ps 118:26 -> Matt 21:9.
- Ps 140:3 and others -> Rom 3:10-18 (a chain of psalm lines).
- Ps 23 -> John 10:11 (the good shepherd; loose).

## 5. Bible-only lines

- "Blessed is the man who does not walk in the counsel of the wicked." Ps 1:1
- "You are My Son; today I have become Your Father." Ps 2:7
- "How long, O LORD? Will You forget me forever?" Ps 13:1
- "The heavens declare the glory of God." Ps 19:1
- "My God, my God, why have You forsaken me?" Ps 22:1
- "The LORD is my shepherd; I shall not want." Ps 23:1
- "God is our refuge and strength, an ever-present help in times of trouble." Ps 46:1
- "Be still and know that I am God." Ps 46:10
- "Create in me a clean heart, O God." Ps 51:10
- "Whom have I in heaven but You?" Ps 73:25
- "Lord, You have been our dwelling place through all generations." Ps 90:1
- "The LORD said to my Lord: Sit at My right hand." Ps 110:1
- "You are a priest forever in the order of Melchizedek." Ps 110:4
- "The stone the builders rejected has become the cornerstone." Ps 118:22
- "Your word is a lamp to my feet and a light to my path." Ps 119:105
- "I lift up my eyes to the hills." Ps 121:1
- "By the rivers of Babylon we sat and wept." Ps 137:1
- "Let everything that has breath praise the LORD." Ps 150:6
