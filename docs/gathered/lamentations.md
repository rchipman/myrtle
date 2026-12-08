# Gathered: Lamentations

Step 5j log (docs/plans/hydrate-book.md). Read from data/bible/bsb/Lam, 2026-12-08.
Bible-only lines carry verse refs. Every outside fact carries the URL it was
checked against (source ids are in content/sources/lamentations.json and
lamentations-reception.json). Lamentations belongs to the World of the Exile
(storyPlace exile): five poems spoken from the ruins of Jerusalem after the
Babylonians burned the city and the temple in about 587 or 586 BC.

## 1. Worlds

### Which World

- Jerusalem after the fall: empty roads to Zion, gates deserted, the temple entered by foreigners. Lam 1:4, 1:10. https://en.wikipedia.org/wiki/Book_of_Lamentations
- The siege and the king's capture, told in 2 Kings 25 and Jeremiah 52. Lam 4:19-20; 2Kgs 25:4-7. https://en.wikipedia.org/wiki/Siege_of_Jerusalem_(587_BC)
- World events added for the early 500s BC (content/world-events.json): psamtik-ii-campaigns-in-nubia, sappho-of-lesbos, mahavira-and-the-jains, zichan-casts-laws-in-bronze, cyrus-overthrows-astyages, temple-of-artemis-ephesus, heuneburg-mudbrick-wall. Cyrus's rise sets up the end of the exile.

### Hunger and the siege

- People trading treasures for food. Lam 1:11
- Children fainting in the streets and asking for grain and wine. Lam 2:11-12, 2:19
- Mothers in the famine (told with restraint in the idea; no picture). Lam 2:20, 4:10
- Water and firewood bought for money; young men at the millstones. Lam 5:4, 5:13

### Grief and its customs

- Elders sitting on the ground in silence, dust on their heads, sackcloth. Lam 2:10
- The qinah, a limping funeral beat; the alphabet poems. https://www.jewishencyclopedia.com/articles/9273-kinah
- Tisha B'Av: sitting on the floor or low stools, candlelight, Lamentations read at the evening service. https://en.wikipedia.org/wiki/Tisha_B%27Av

### Peoples and places

- New place records: sodom, uz (both placed as uncertain from OpenBible; where Uz lay is debated, Edom or Aram). https://en.wikipedia.org/wiki/Land_of_Uz; https://en.wikipedia.org/wiki/Sodom_and_Gomorrah
- Map: 11 events (no journey), from the widow city to foxes on Mount Zion; the king's capture placed at Jericho after 2 Kings 25:5.
- Named but not written as records: Ezekiel (an entity, no person page yet), Job (Uz), Lot (Sodom).

## 2. Beyond

### People

Reception readers (now in content/books/lamentations/reception.json) as medallion candidates:

- **The Chronicler** (B): Jeremiah's laments for Josiah, 2 Chr 35:25, the root of the authorship tradition.
- **The Greek translators** (B): the opening line that has Jeremiah sit weeping. https://www.ccel.org/bible/brenton/Lamentations/1.html
- **Jerome** (B): counting the alphabet books. https://www.newadvent.org/fathers/2006.htm
- **The Talmud** (B): Jeremiah wrote Lamentations, Bava Batra 15a; Akiva's fox, Makkot 24b. https://www.sefaria.org/Bava_Batra.15a; https://www.sefaria.org/Makkot.24b
- **Eikhah Rabbah** (B): the midrash on the book. https://www.sefaria.org/Eikhah_Rabbah.1.1
- **Rashi** (B): the scroll Jehoiakim burned; Josiah or Zedekiah at 4:20. https://www.sefaria.org/Rashi_on_Lamentations.4.20
- **John Calvin** (B): his commentary on the book.
- **Karl Budde** (B): the qinah beat. https://en.wikipedia.org/wiki/Karl_Budde
- **Thomas Chisholm** (A): Great Is Thy Faithfulness, 1923, from 3:22-23. https://en.wikipedia.org/wiki/Great_Is_Thy_Faithfulness
- **Thomas Tallis and the Tenebrae composers** (A): Holy Week settings. https://en.wikipedia.org/wiki/Tenebrae
- **Leonard Bernstein** (B): the Jeremiah Symphony, with a sung Lamentation. https://en.wikipedia.org/wiki/Symphony_No._1_(Bernstein)

### Artifacts

- **The Leningrad Codex** (A): the oldest complete Hebrew copy; idea picture (430a) and fact picture (431a). https://en.wikipedia.org/wiki/Leningrad_Codex
- **4QLam** (B): a Dead Sea Scrolls copy with pe before ayin in chapter 1. https://en.wikipedia.org/wiki/Book_of_Lamentations
- **Gaudí's Tenebrae candle stand** (B): idea picture.

### Concepts and topics

- Who wrote it: Jeremiah (Talmud, Septuagint, Rashi), unnamed poets, one poet or several. Debated, in book.json.
- Why alphabet poems: completeness, a help to memory, or a form that holds grief in order. Debated, in an-alphabet-of-tears.
- Who is the LORD's anointed at 4:20: Josiah or Zedekiah (Rashi gives both). Debated, in the-gold-grown-dim.
- Synagogue readers repeat 5:21 after 5:22. Fact: lamentations-last-verse-read-twice.
- The pe-ayin order. Fact: lamentations-letters-out-of-order.
- Handel's Messiah sets 1:12; his Funeral Anthem for Queen Caroline is The Ways of Zion Do Mourn. Not yet a reception entry. https://en.wikipedia.org/wiki/Book_of_Lamentations

## 3. Paths

### The Whole Story

- how-lonely-lies-the-city follows 2 Kings' jerusalem-falls and Jeremiah's the-city-falls: the same day, told as a poem.

### Lives: Jeremiah

- The prophet tradition hears weeping over the ruins. Lam 1:1 (idea: how-lonely-lies-the-city; debated authorship)

### Hope (theme path)

- His mercies are new every morning. Lam 3:22-23 (idea: new-every-morning)
- Do not be afraid, from the depths of the pit. Lam 3:55-57 (idea: out-of-the-pit)
- Restore us to Yourself. Lam 5:21 (idea: restore-us-to-yourself)

### Jesus in the Old Testament

- Is this nothing to you, all you who pass by, read in Holy Week. Lam 1:12 (idea: is-this-nothing-to-you)

## 4. Echoes

Each checked against the BSB text in data/bible/bsb.

- Lam 2:15 → Matt 27:39 (those who passed by, shaking their heads)
- Lam 3:30 → Matt 5:39 (offering the cheek to the one who strikes)
- Lam 3:45 → 1 Cor 4:13 (scum and refuse)
- Lam 5:7 → Jer 31:29; Ezek 18:2 (the fathers ate sour grapes)
- Lam 4:21-22 → Obad 10; Ps 137:7 (Edom's gladness at Jerusalem's fall)
- Lam 4:19-20 → 2 Kgs 25:4-7 (the king fleeing and caught)
