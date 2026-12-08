# Gathered: 2 Kings

Step 5j log (docs/plans/hydrate-book.md). Read from data/bible/bsb/2Kgs, 2026-12-08.
Bible-only lines carry verse refs. Every outside fact carries the URL it was
checked against (source ids are in content/sources/2-kings.json and
2-kings-reception.json). 2 Kings finishes the World of the Divided Kingdom (era
divided-kingdom): Elisha's ministry, the fall of Samaria about 722 BC, Hezekiah
and Sennacherib, Josiah's reform and the fall of Jerusalem about 586 BC, ending
with Jehoiachin freed in Babylon.

## 1. Worlds

### Which World

- Elisha's country: Gilgal, Bethel, Jericho, the Jordan, Carmel, Shunem, Samaria, Dothan, Damascus. 2Kgs 2; 4:8; 6:13; 8:7
- Assyria comes west: Pul (Tiglath-pileser III), Shalmaneser V, Sargon II, Sennacherib. 2Kgs 15:19, 29; 17:3-6; 18:13. https://en.wikipedia.org/wiki/Tiglath-Pileser_III
- Samaria falls about 722 BC; Sargon claims 27,290 captives. 2Kgs 17:6. https://en.wikipedia.org/wiki/Sargon_II
- Babylon takes Jerusalem in two waves (597 and about 586 BC). 2Kgs 24:10-16; 25:1-10. https://en.wikipedia.org/wiki/Siege_of_Jerusalem_(587_BC)
- World events added for these centuries (content/world-events.json): carthage-founded, erebuni-fortress, zhou-moves-east, psamtik-reunites-egypt, lydian-coins. Adena dropped (Wikipedia dates it from about 500 BC, after the book).

### Food and the land

- Poisoned stew made good with flour; twenty barley loaves feed a hundred. 2Kgs 4:38-44
- Famine in besieged Samaria: a donkey's head for eighty shekels; flour sold by the seah at the gate the next day. 2Kgs 6:25; 7:1, 16 (Then & Now: seah)
- Seven years of famine; the Shunammite's land given back. 2Kgs 8:1-6
- Jehoiachin eats at the king of Babylon's table for life. 2Kgs 25:29-30

### Houses, palaces and the Temple

- A small walled room on the roof for Elisha. 2Kgs 4:10
- Jezebel at the window in Jezreel. 2Kgs 9:30
- Joash hidden six years in the Temple; the Temple repair chest. 2Kgs 11:3; 12:9
- Ahaz's altar copied from Damascus. 2Kgs 16:10-11
- Hezekiah's pool and conduit; the Siloam tunnel and inscription. 2Kgs 20:20. https://en.wikipedia.org/wiki/Siloam_tunnel; https://en.wikipedia.org/wiki/Siloam_inscription
- The Temple burned and its bronze broken up. 2Kgs 25:9, 13

### War, work and rule

- Mesha of Moab rebels; the Mesha Stele gives Moab's side. 2Kgs 3:4-27. https://en.wikipedia.org/wiki/Mesha_Stele
- Tribute to Assyria: Menahem's thousand talents of silver, Hezekiah's thirty talents of gold (Then & Now: tribute). 2Kgs 15:19; 18:14
- Jehu on the Black Obelisk, about 841 BC. https://en.wikipedia.org/wiki/Black_Obelisk_of_Shalmaneser_III
- Sennacherib at Lachish and Jerusalem, 701 BC: the Taylor Prism ("like a caged bird") and the Lachish reliefs. 2Kgs 18:13-19:37. https://en.wikipedia.org/wiki/Sennacherib%27s_campaign_in_the_Levant; https://en.wikipedia.org/wiki/Lachish_reliefs
- Tel Dan stele: Hazael's claim against 2 Kings 9, still debated. https://en.wikipedia.org/wiki/Tel_Dan_stele
- Josiah killed by Neco at Megiddo. 2Kgs 23:29
- Jehoiachin's ration tablets in Babylon. 2Kgs 25:27-30. https://en.wikipedia.org/wiki/Jehoiachin%27s_Rations_Tablets

### Worship

- Baal's temple in Samaria destroyed by Jehu; the golden calves left. 2Kgs 10:18-29
- Nehushtan, Moses' bronze snake, broken by Hezekiah. 2Kgs 18:4
- Manasseh's altars to the starry hosts in the Temple courts. 2Kgs 21:3-5
- The book of the law found; Huldah consulted; the Passover kept. 2Kgs 22:8-20; 23:21-23. Which book (Deuteronomy or part of it) and when it was written is debated (de Wette 1805 and after). https://en.wikipedia.org/wiki/Josiah%27s_Reform

### Peoples and places

- Aram (Ben-hadad, Hazael), Moab (Mesha), Assyria, Egypt (Tirhakah, Neco), Babylon (Merodach-baladan, Nebuchadnezzar, Evil-merodach).
- New place records: dothan, hamath, libnah, riblah, shunem.

## 2. Beyond

### People

Reception readers (now in content/books/2-kings/reception.json) as medallion candidates:

- **Herodotus** (B): Sennacherib's army and the mice. Histories 2.141.
- **Ambrose** (B): Naaman's washing read as baptism, On the Mysteries 3.17.
- **The Talmud and Rashi** (B): the bears (Sotah 47a), Gehazi (Sanhedrin 107b), Sennacherib's descendants (Gittin 57b), Hezekiah (Berakhot 10a).
- **Matthew Henry** (B): Jehu's zeal "for himself". Source on file.
- **Racine and Handel** (A): Athalie (1691) and Athalia (1733).
- **Lord Byron** (B): The Destruction of Sennacherib, 1815.
- **Swing Low, Sweet Chariot** (A): Wallace Willis; on the Library of Congress registry, 2002.
- **De Wette** (C): the Deuteronomy debate.

Bible people in the book (new records this pass): ahaz, ahaziah, ahaziah-of-israel, athaliah, evil-merodach, gedaliah, gehazi, hazael, hezekiah, hoshea, huldah, jehoiachin, jehoiada, jehonadab, jehosheba, jehu, jeroboam-ii, joash, joram, king-manasseh, merodach-baladan, mesha, nebuzaradan, neco, rabshakeh, sennacherib, shalmaneser, shaphan, tiglath-pileser, tirhakah, zedekiah. Existing: elijah, elisha, jezebel, ahab, nebuchadnezzar, isaiah.

- **The Shunammite woman** (B): unnamed; her son raised. 2Kgs 4:8-37; 8:1-6
- **Naaman's servant girl** (B): unnamed captive from Israel. 2Kgs 5:2-3

### Artifacts

- **Black Obelisk** (A): Jehu bowing. Fact: jehu-bows-on-the-black-obelisk.
- **Siloam inscription** (A): Fact: the-tunnel-diggers-wrote-it-down.
- **Jehoiachin's ration tablets** (A): Fact: oil-for-the-king-of-judah.
- **Mesha Stele, Taylor Prism, Lachish reliefs** (A): idea pictures.
- **Tel Dan stele** (B): reception entry tel-dan.

### Concepts and topics

- The Deuteronomistic History and the two-edition theory of Kings. https://en.wikipedia.org/wiki/Books_of_Kings
- The lost tribes and the Samaritans' origins (2Kgs 17:24-41). https://en.wikipedia.org/wiki/Ten_Lost_Tribes

## 3. Paths

### The Whole Story

- the-fall-of-samaria and jerusalem-falls close the kingdoms' story and open the exile.

### Lives: Elisha

- The cloak and the chariot of fire. 2Kgs 2 (idea: chariot-of-fire)
- Jericho's spring and the bears. 2Kgs 2:19-25 (idea: elisha-and-the-bears)
- The widow's oil and the Shunammite's son. 2Kgs 4 (idea: the-shunammite-woman)
- Naaman. 2Kgs 5 (idea: naaman-is-healed)
- Dothan. 2Kgs 6 (idea: open-his-eyes)
- His last arrows and his tomb. 2Kgs 13 (idea: elishas-last-arrows)
- Journey: elishas-journeys (Gilgal, Bethel, Jericho, the Jordan, Carmel, Shunem, Samaria, Dothan, Damascus).

### Lives: Hezekiah

- Breaks Nehushtan; trusts the LORD. 2Kgs 18:1-8
- Sennacherib at the gates. 2Kgs 18 to 19 (idea: sennacherib-at-the-gates)
- Fifteen more years; the envoys from Babylon. 2Kgs 20 (idea: fifteen-more-years)

### Women of the Bible

- The widow and the oil; the Shunammite woman. 2Kgs 4
- Naaman's servant girl. 2Kgs 5:2-3
- Jezebel's end. 2Kgs 9:30-37 (no death shown)
- Athaliah and Jehosheba. 2Kgs 11 (idea: athaliah-and-joash)
- Huldah the prophetess. 2Kgs 22:14-20

### Jesus in the Old Testament

- Elisha sent to Naaman the Syrian. Luke 4:27 (reception: inside-the-bible)
- Elijah taken up; Elijah to come. 2Kgs 2:11; Mal 4:5; Matt 17:3

## 4. Echoes

Each checked against the BSB text in data/bible/bsb.

- 2Kgs 5:14 → Luke 4:27 (many lepers, only Naaman)
- 2Kgs 2:11 → Matt 17:3 (Elijah at the transfiguration)
- 2Kgs 9:7, 10:30 → Hos 1:4 (the bloodshed of Jezreel)
- 2Kgs 18 to 20 → Isa 36 to 39 (the same story told again)
- 2Kgs 24 to 25 → Jer 52 (the fall of Jerusalem told again)
- 2Kgs 4:42-44 → Mark 6:41-44 (loaves that feed a crowd with some left over)
