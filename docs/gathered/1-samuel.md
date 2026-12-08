# Gathered: 1 Samuel

Step 5j log (docs/plans/hydrate-book.md). Read from data/bible/bsb/1Sam, 2026-12-08.
Bible-only lines carry verse refs. Every outside fact carries the URL it was
checked against (source ids are in content/sources/1-samuel.json and
1-samuel-reception.json). 1 Samuel bridges two worlds: chapters 1 to 7 close the
World of the Conquest and Judges (era conquest-judges) at Shiloh, and chapters 8
to 31 open the World of the Kingdom (era kingdom) with Saul, then hand David on
to 2 Samuel's david-king arc (2Sam 1-10).

## 1. Worlds

### Which World

- Chapters 1 to 7 are the last days of the judges: Eli at Shiloh, the ark lost and returned, Samuel judging from Ramah. 1Sam 1:3; 4:11; 7:15-17
- Chapters 8 to 31 are the first king: the people ask for a king "like all the other nations". 1Sam 8:5, 20
- Dates are hedged as "about": the book itself gives Saul's reign in a damaged verse (1Sam 13:1), and Acts 13:21 gives forty years.
- How large the kingdom of Saul and David was is debated. Yosef Garfinkel dates Khirbet Qeiyafa to about 1000 BC and calls it a Judean town of David's time; Israel Finkelstein and others question the date range and who held it. https://en.wikipedia.org/wiki/Khirbet_Qeiyafa
- Gath (Tell es-Safi) was one of the largest Philistine cities until the 9th century BC; a sherd from there, dated about the 10th to mid-9th century BC, bears two names related to Goliath (Bar-Ilan University dig). https://en.wikipedia.org/wiki/Goliath
- World events added for this era (content/world-events.json): psusennes-i-at-tanis, he-zun-zhongguo, book-of-songs, deer-stones-mongolia, tlatilco-potters. Sources in content/sources/world-events.json.

### Food and the land

- Hannah brings a three-year-old bull, flour and wine to Shiloh. 1Sam 1:24
- Eli's sons take meat with a three-pronged fork before the fat is burned. 1Sam 2:13-17
- Saul goes looking for lost donkeys. 1Sam 9:3
- Jonathan tastes honey on the end of his staff. 1Sam 14:27
- Jesse sends grain, bread and cheeses to his sons at the front. 1Sam 17:17-18
- Abigail's gift: loaves, wine, sheep, roasted grain, raisins and figs. 1Sam 25:18
- The medium kills a fattened calf and bakes bread for Saul. 1Sam 28:24

### Houses, tents and towns

- The house of the LORD at Shiloh, with a lamp that has not gone out. 1Sam 3:3
- Dagon's temple at Ashdod; Dagon was a grain god. 1Sam 5:2-5. https://en.wikipedia.org/wiki/Dagon
- The ark at Kiriath-jearim in Abinadab's house for twenty years. 1Sam 7:1-2
- Michal lets David down through a window and puts a household idol in his bed. 1Sam 19:12-13
- The cave of Adullam and the strongholds of the wilderness of Ziph and En-gedi. 1Sam 22:1; 23:14, 29

### War and weapons

- No blacksmith in Israel; sharpening cost a pim. 1Sam 13:19-21. A pim weight is about 7.6 g, two-thirds of a shekel. https://en.wikipedia.org/wiki/Pim_weight. Reference: pim.
- Goliath's armor and spear "like a weaver's beam". 1Sam 17:5-7. His height differs between the Hebrew (six cubits and a span) and the Dead Sea Scrolls, Greek and Josephus (four cubits and a span). https://en.wikipedia.org/wiki/Goliath
- David's sling and five smooth stones. 1Sam 17:40. Reference: sling. https://en.wikipedia.org/wiki/Sling_(weapon)
- Saul's spear and water jug taken from beside his head. 1Sam 26:12
- Saul's body hung on the wall of Beth-shan; Jabesh buries the bones. 1Sam 31:10-13. No bodies in art.

### Worship, the land and the law

- The ark of the covenant goes to war and is captured. 1Sam 4
- The high place where Samuel blesses the meal. 1Sam 9:12-13. Reference: high-place.
- The Bread of the Presence at Nob. 1Sam 21:6. Reference: bread-of-the-presence.
- The New Moon feast at Saul's table. 1Sam 20:5, 24. Reference: new-moon.
- Saul expels mediums, then consults one. 1Sam 28:3, 7. Reference: medium.
- The ban on Amalek. 1Sam 15:3. Readings differ (see reception).

### Peoples and places

- The Philistines and their five cities; the ark tours Ashdod, Gath and Ekron. 1Sam 5; 6:17
- Ammon (Nahash at Jabesh), Amalek (Agag), Edom (Doeg), Gath (Achish). 1Sam 11; 15; 21:7; 27:2
- The Dead Sea Scroll 4QSam-a has a paragraph about Nahash before chapter 11 that the Hebrew lacks. https://en.wikipedia.org/wiki/Nahash_of_Ammon
- New place records: adullam, aphek, ashdod, beth-shean, beth-shemesh, carmel (the Judah town, not Mount Carmel), ebenezer, ekron, elah-valley, en-dor, engedi, gath, jabesh, keilah, kiriath-jearim, michmash, mizpah, mount-gilboa, nob, ramah, ziph.

## 2. Beyond

### People

Reception readers (now in content/books/1-samuel/reception.json) as medallion candidates:

- **Josephus** (A, record exists): Antiquities 6.14.4 praises the woman of Endor: "it is but just to recommend the generosity of this woman". Source on file: josephus-antiquities-6.
- **Origen** and **Eustathius of Antioch** (B): the early church's argument over whether Samuel really rose. https://www.sbl-site.org/wp-content/uploads/2024/11/GreerEndor.pdf
- **The Talmud** (B): prayer rules from Hannah (Berakhot 31a); Saul told "do not be more merciful than the Creator" (Yoma 22b). https://www.sefaria.org/Berakhot.31a; https://www.sefaria.org/Yoma.22b
- **Rashi** (B): Samuel rose upright at Endor in honor of Saul. https://www.sefaria.org/Rashi_on_I_Samuel.28.12
- **Maimonides** (B): the Amalek command belongs to a king or community, not an individual. https://en.wikipedia.org/wiki/Amalek
- **Martin Luther** and **John Calvin** (B): the figure at Endor was not really Samuel. https://en.wikipedia.org/wiki/Witch_of_Endor
- **George Frideric Handel** (A): Saul, 1738, with the Dead March. https://en.wikipedia.org/wiki/Saul_(Handel)
- **Oscar Wilde** (C): cited David and Jonathan at his 1895 trial. https://en.wikipedia.org/wiki/David_and_Jonathan

Bible people in the book (new records this pass): abiathar, abigail, achish, agag, ahimelech, doeg, eli, elkanah, goliath, hannah, jesse, nabal, samuel. Existing: saul, david, jonathan, michal, abner and others shared with 2 Samuel.

- **The medium of Endor** (B): unnamed; feeds Saul after the message. 1Sam 28:21-25
- **Peninnah** (C): Hannah's rival. 1Sam 1:6-7
- **Ichabod's mother** (C): unnamed; names her son "no glory". 1Sam 4:19-22. https://en.wikipedia.org/wiki/Ichabod

### Artifacts

- **Pim weights** (A): the weight named in 1Sam 13:21, first published from Gezer. https://en.wikipedia.org/wiki/Pim_weight
- **Khirbet Qeiyafa** (B): a fortified town above the Valley of Elah, about 1000 BC, its owner debated. https://en.wikipedia.org/wiki/Khirbet_Qeiyafa
- **4QSam-a** (B): the Samuel scroll from Qumran with the Nahash paragraph. https://en.wikipedia.org/wiki/Nahash_of_Ammon
- **Tell es-Safi sherd** (C): names related to Goliath at Gath. https://en.wikipedia.org/wiki/Goliath

### Concepts and topics

- Kingship asked for and warned against. 1Sam 8:10-18 (idea: give-us-a-king)
- Obedience and sacrifice. 1Sam 15:22 (idea: obedience-is-better-than-sacrifice)
- The LORD looks at the heart. 1Sam 16:7 (idea: the-lord-looks-at-the-heart)
- Not touching the LORD's anointed. 1Sam 24:6; 26:9 (idea: the-lords-anointed)
- Goliath's killer: 1Sam 17 and 2Sam 21:19 (Elhanan); 1Chr 20:5 reads "Lahmi the brother of Goliath". https://en.wikipedia.org/wiki/Goliath; https://www.sefaria.org/Targum_Jonathan_on_II_Samuel.21.19

## 3. Paths

### The Whole Story

- give-us-a-king and the-lord-looks-at-the-heart carry the story from the judges to David; the last arc hands on to 2 Samuel's david-king.

### Lives: Samuel

- Born to Hannah. 1Sam 1 (idea: hannahs-prayer)
- Called at night. 1Sam 3 (idea: speak-lord)
- The stone of help. 1Sam 7 (idea: ebenezer)
- Anoints Saul and David. 1Sam 10:1; 16:13

### Lives: David (first half)

- Anointed. 1Sam 16 (idea: the-lord-looks-at-the-heart)
- Goliath. 1Sam 17 (idea: david-and-goliath)
- Jonathan. 1Sam 18 to 20 (idea: jonathan-and-david)
- On the run, sparing Saul. 1Sam 21 to 26 (ideas: bread-of-the-presence, the-lords-anointed, abigail)
- Journey: david-on-the-run.

### Women of the Bible

- Hannah. 1Sam 1 to 2 (ideas: hannahs-prayer, hannahs-song)
- Michal. 1Sam 18:20; 19:11-17
- Abigail. 1Sam 25 (idea: abigail)
- The medium of Endor. 1Sam 28 (idea: the-medium-of-endor)

### Places: Shiloh and the ark

- Journey: journey-of-the-ark (Shiloh, Ebenezer, Ashdod, Gath, Ekron, Beth-shemesh, Kiriath-jearim). 1Sam 4 to 7

### Jesus in the Old Testament

- Hannah's song and Mary's Magnificat: God brings down the mighty and lifts the humble. 1Sam 2:7-8; Luke 1:52
- Samuel "grew in stature and in favor"; Jesus "grew in wisdom and stature, and in favor". 1Sam 2:26; Luke 2:52

## 4. Echoes

Each checked against the BSB text in data/bible/bsb.

- 1Sam 21:1-6 → Mark 2:25-26; Matt 12:3-4 (retelling, the consecrated bread)
- 1Sam 8 to 16 → Acts 13:21-22 (summary, Saul son of Kish, "a man after My own heart")
- 1Sam 1 to 31 → Heb 11:32 (list, David, Samuel)
- 1Sam 28 → 1Chr 10:13-14 (comment, Saul "even consulted a medium")
- 1Sam 7:9 → Ps 99:6; Jer 15:1 (allusion, Samuel as one who called on the LORD)
- 1Sam 21:13 → Ps 34 heading (David pretends to be insane before Abimelech)
- 1Sam 22:9 → Ps 52 heading (Doeg the Edomite)
- 1Sam 19:11 → Ps 59 heading (Saul's men watch David's house)
- 1Sam 22:1; 24:3 → Ps 57 heading (David in the cave)
- 1Sam 2:1-10 → Luke 1:46-55 (echo, the Magnificat)
- 1Sam 2:26 → Luke 2:52 (allusion, growing in favor)
- 1Sam 8; 15 → Hos 13:11 (possible allusion, "I gave you a king … and took him away")
