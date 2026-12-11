# The Whole Story: outline (draft for Rob to mark up)

Step 1 of docs/plans/whole-story.md. Nothing is written yet; this is the list
to agree before any session text, script or picture.

Shape (Rob, 2026-12-11): a tighter spine plus optional side stops, "more like
a meandering journey than one on rails".

- **Spine:** 7 arcs, 29 sessions of about 10 minutes, so about 5 hours.
- **Side stops:** short optional detours off the road, about 8 minutes each.
  Skipping one never blocks the next session or the arc award. The first four
  are the ones asked for (Psalms, Wisdom, the Prophets, the Letters); the rest
  are suggestions to keep or cut.
- **Each stop:** a setting, a time, a bridge from the stop before, a one-line
  point and 2 key ideas that already exist (`book/idea-id`). Spotlight,
  picture, reflect question and the hand-off line come after this list is
  agreed.
- The 16 pilot sessions are folded in: Genesis keeps its first two sessions
  and merges the rest into three; the 8 Mark sessions give way to four-Gospel
  sessions.

## Told as one story, in time order

Rob (2026-12-11): the path should read like one story told in order, as far as
that is feasible, not a string of ideas.

- **Every session opens on where and when.** Before the first idea, the
  reader learns the place and the rough date, and what happened since the
  last session: "Now the story jumps ahead. About four hundred years pass. In
  that time Jacob's family grows into a nation, and Egypt turns from refuge
  to prison. Our focus is one baby, hidden in a basket by the Nile."
- **Say the jump.** When time is skipped, say about how much, and sum up the
  gap in a sentence or two (who ruled, what changed), then narrow to the
  person or family the session follows.
- **Dates are approximate and mainstream.** Use "about" and round numbers.
  Where scholars disagree (the patriarchs, the Exodus, when some books were
  written), say so once, plainly, and link the debate page in Beyond when it
  exists. Don't argue it in the story.
- **Side stops say where they sit in time.** A side stop opens the same way.
  Where its material spans centuries (the Psalms, Proverbs) or was written
  long after its setting (Job), it says so: "We step off the road for a
  moment."
- **The setting and time feed the map.** Each session's setting and year are
  the `map: {era, year, places}` the plan already calls for, so the inset map
  and timeline move as the story does.

Before the first king, dates are rough or debated. From Solomon on they are
fairly firm, and in the Gospels and Acts mostly within a few years.

## Sources, held to the same standard as key ideas

Rob (2026-12-11): paths get the same sources rigor as key ideas.

- **Scripture first:** every quote is checked against the repo's BSB text,
  and every reference is valid.
- **Every claim beyond the Bible carries a source:** dates, places, history,
  archaeology, customs and word meanings in session text, bridges and side
  stops. Each is a `claims` entry with a certainty level and source ids from
  content/sources, the same `Claim` shape key ideas use (scripture claims
  cite refs; anything else cites at least one source).
- **Debated points get real sources:** standard works, not Wikipedia alone,
  and the text says plainly that it's debated. A `debated` claim lists at
  least two positions, as the schema already requires.
- **Shown on screen:** sources appear on the path as footnotes, like the
  one-sheets, so a reader sees which source backs which claim.
- **Checked before release:** each session goes through the same accuracy
  and sources check as key ideas, and its quizzes must be answerable from
  what the session tells the reader.

How this fits the data today: a path `Session` (src/lib/content/schema.ts)
has no `claims` field. Its own text is `recap` (plain text, no sources), and
everything else points at key ideas, which carry their own claims. The new
setting, time and bridge lines are new prose, so the rewrite needs a
`claims` array on `Session` (the existing `Claim` type) plus the validator
check key ideas already get, before any bridge text is written.

## Arc 1: In the Beginning (Genesis)

1. **In the beginning**
   - Setting: the created world, then a garden in Eden. Time: before history;
     no date.
   - Bridge: the story opens.
   - Point: God makes a good world and people in his image, and trust breaks.
   - Key ideas: genesis/good-world, genesis/garden-and-the-choice
2. **A flood and a tower**
   - Setting: the ancient Near East, ending at Babel in Mesopotamia. Time: the
     distant past; no date.
   - Bridge: many generations pass outside the garden, and violence fills
     the earth. Our focus narrows to one man, Noah.
   - Point: the world goes wrong at scale; God starts again and scatters
     pride.
   - Key ideas: genesis/flood-and-covenant, genesis/babel
3. **Abraham's call**
   - Setting: from Ur and Haran to Canaan, then Mount Moriah. Time:
     traditionally about 2000 BC; debated.
   - Bridge: the nations spread out, and the story leaps ahead, roughly ten
     generations, to one family in Ur.
   - Point: God picks one family to bless every family, then tests its trust.
   - Key ideas: genesis/leave-your-country, genesis/binding-of-isaac
4. **Jacob becomes Israel**
   - Setting: Canaan, Haran and the Jabbok river. Time: about two
     generations after Abraham.
   - Bridge: Isaac grows up and has twin sons, and the younger one wants what
     belongs to the elder.
   - Point: a schemer is chased by grace and given a new name.
   - Key ideas: genesis/birthright-and-blessing,
     genesis/wrestling-at-the-jabbok
5. **Meant for good**
   - Setting: Canaan, then Egypt. Time: one generation on.
   - Bridge: Jacob settles in Canaan with twelve sons, and loves one of them
     more than the rest.
   - Point: betrayal turns into rescue, and the family ends up in Egypt.
   - Key ideas: genesis/coat-and-the-pit, genesis/meant-for-good

## Arc 2: Out of Egypt (Exodus to Deuteronomy)

6. **Slaves and a fire**
   - Setting: Egypt's Nile delta, then Midian and Mount Horeb. Time: the 1400s
     or 1200s BC; debated, many scholars favor the 1200s.
   - Bridge: about four hundred years pass (Exodus says 430). Jacob's family
     becomes a people, and a new Pharaoh makes them slaves. Our focus is one
     baby in a basket.
   - Point: God hears an enslaved people and calls a runaway to lead them.
   - Key ideas: exodus/a-new-king, exodus/burning-bush
7. **Through the sea**
   - Setting: Egypt, then the sea crossing. Time: months later.
   - Bridge: Moses goes back to Egypt, and Pharaoh says no, again and again.
   - Point: a lamb's blood, a night of escape and a road through the water.
   - Key ideas: exodus/passover-lamb, exodus/through-the-sea
8. **At the mountain**
   - Setting: Mount Sinai. Time: about three months after leaving Egypt.
   - Bridge: the freed people cross the desert, hungry and complaining, fed
     with manna, to the foot of the mountain.
   - Point: God makes a covenant, and the people break it within weeks.
   - Key ideas: exodus/ten-words, exodus/golden-calf
9. **Forty years**
   - Setting: Kadesh, the wilderness, then the plains of Moab. Time: about a
     year after Sinai, then forty years on.
   - Bridge: Israel leaves Sinai and reaches the edge of the land within
     about a year.
   - Point: fear keeps a generation out; Moses sends the next one in with a
     creed.
   - Key ideas: numbers/twelve-spies, deuteronomy/hear-o-israel

## Arc 3: A Land and a King (Joshua to 2 Samuel)

10. **Into the land**
    - Setting: across the Jordan to Jericho, later Shechem. Time: about a
      generation after Sinai; the date follows the Exodus debate.
    - Bridge: Moses dies on Mount Nebo, and Joshua leads the next generation
      over the river.
    - Point: the walls fall, and the people must choose whom they will serve.
    - Key ideas: joshua/the-walls-of-jericho, joshua/as-for-me-and-my-house
11. **When the judges ruled**
    - Setting: the tribes scattered through Canaan; Gideon in Manasseh. Time:
      about 1200 to 1050 BC.
    - Bridge: Joshua's generation dies, and the next forgets. The story now
      covers about 150 years in a few scenes.
    - Point: the same cycle again and again, and God rescues through the
      weak.
    - Key ideas: judges/the-cycle-of-the-judges, judges/gideon-in-the-winepress
12. **Give us a king**
    - Setting: Ramah and Gibeah, then the Valley of Elah. Time: about 1050 to
      1010 BC.
    - Bridge: the last judge, Samuel, grows old, and the people ask for a king
      like the nations around them.
    - Point: Israel wants a king like the nations; God looks for a heart.
    - Key ideas: 1-samuel/give-us-a-king, 1-samuel/david-and-goliath
13. **A king after God's heart**
    - Setting: Hebron, then Jerusalem. Time: about 1010 to 970 BC.
    - Bridge: Saul dies in battle, and after years on the run David becomes
      king and takes Jerusalem.
    - Point: God promises David a forever throne, and David falls hard.
    - Key ideas: 2-samuel/davids-son, 2-samuel/you-are-that-man

## Arc 4: Kingdoms Fall and Rise (1 Kings to Nehemiah)

14. **Wisdom and a temple**
    - Setting: Gibeon and Jerusalem. Time: about 970 to 930 BC.
    - Bridge: David dies, and his son Solomon takes the throne.
    - Point: Solomon asks for wisdom and builds God a house.
    - Key ideas: 1-kings/an-understanding-heart, 1-kings/building-the-temple
15. **A kingdom splits**
    - Setting: Shechem, then Mount Carmel in the north. Time: about 930 BC,
      then about 860 BC.
    - Bridge: Solomon's heart turns, and at his death the kingdom tears in
      two. About seventy years later, under King Ahab, Elijah steps forward.
    - Point: the nation tears in two, and Elijah calls the north back.
    - Key ideas: 1-kings/to-your-tents-o-israel, 1-kings/fire-on-mount-carmel
16. **Both kingdoms fall**
    - Setting: Samaria, then Jerusalem. Time: 722 BC and 587 BC.
    - Bridge: for about two centuries kings come and go, and prophets warn
      both kingdoms. Assyria rises in the east.
    - Point: the warnings go unheard; Samaria falls, then Jerusalem.
    - Key ideas: 2-kings/the-fall-of-samaria, 2-kings/jerusalem-falls
17. **Exile**
    - Setting: Babylon and the river Chebar. Time: about 600 to 570 BC.
    - Bridge: Judah's leaders and craftsmen are marched to Babylon, some even
      before the city falls. The story follows two exiles there.
    - Point: far from home, faithful people hold on, and dry bones live.
    - Key ideas: daniel/even-if-he-does-not, ezekiel/dry-bones
18. **Coming home**
    - Setting: Babylon to Jerusalem. Time: 538 BC, then about 445 BC.
    - Bridge: about fifty years after Jerusalem fell, Persia conquers
      Babylon, and King Cyrus lets the exiles go home.
    - Point: a Persian king sends them back to rebuild, and joy returns.
    - Key ideas: ezra/the-lord-stirred-cyrus, nehemiah/the-joy-of-the-lord

## Arc 5: The King Has Come (all four Gospels)

19. **The Word became flesh**
    - Setting: Bethlehem in Judea, under Rome. Time: about 6 to 4 BC.
    - Bridge: about four hundred years pass. Persia falls to Alexander, then
      Greek kings, the Maccabees and Rome rule the land, and Herod is king.
      Our focus is a young couple from Nazareth.
    - Point: the promised king arrives as a baby, announced to shepherds.
    - Key ideas: john/the-word-became-flesh, luke/shepherds-and-angels
20. **Follow me**
    - Setting: the Jordan river, then Galilee. Time: about AD 28.
    - Bridge: about thirty years pass, almost all of them unrecorded. Jesus
      grows up in Nazareth, and his cousin John starts baptizing.
    - Point: Jesus is baptized and named, and calls ordinary people to follow.
    - Key ideas: mark/baptized-and-named, mark/follow-me
21. **The upside-down kingdom**
    - Setting: Galilee, on hillsides and in towns like Capernaum. Time: about
      AD 28 to 29.
    - Bridge: crowds start to follow, and Jesus teaches them what God's
      kingdom is like.
    - Point: a new way to live, and a God who goes looking for the lost.
    - Key ideas: matthew/but-i-tell-you, luke/lost-and-found
22. **Who do you say I am?**
    - Setting: Caesarea Philippi in the north, then Bethany near Jerusalem.
      Time: about AD 29 to 30.
    - Bridge: after many months of teaching and healing, Jesus takes his
      friends north, away from the crowds.
    - Point: Peter names him Messiah; Jesus says the Messiah must suffer.
    - Key ideas: mark/who-do-you-say, john/lazarus-come-out
23. **The cross**
    - Setting: Jerusalem at Passover. Time: about AD 30 (some say 33).
    - Bridge: Jesus rides into Jerusalem for the feast, and the leaders plot
      against him.
    - Point: he washes feet, eats a last meal, and dies: "It is finished."
    - Key ideas: john/he-washed-their-feet, john/it-is-finished
24. **He is risen**
    - Setting: Jerusalem, then a mountain in Galilee. Time: three days later,
      then the weeks after.
    - Bridge: his body lies in a borrowed tomb through the Sabbath.
    - Point: the tomb is empty, and the friends are sent to all nations.
    - Key ideas: luke/he-has-risen, matthew/go-and-make-disciples

## Arc 6: To the Ends of the Earth (Acts and the letters)

25. **The Spirit comes**
    - Setting: Jerusalem. Time: about AD 30 to 34.
    - Bridge: fifty days after Passover, the friends are waiting in
      Jerusalem as Jesus told them.
    - Point: the Spirit falls at Pentecost, the church grows, and its first
      martyr dies.
    - Key ideas: acts/the-day-of-pentecost, acts/stephen-full-of-grace
26. **The door opens**
    - Setting: the Damascus road, then Caesarea on the coast. Time: about
      AD 34 to 40.
    - Bridge: after Stephen's death the believers scatter, and a young man
      named Saul hunts them down.
    - Point: the church's enemy meets Jesus, and the first Gentiles are
      welcomed.
    - Key ideas: acts/the-damascus-road, acts/peter-and-cornelius
27. **To Rome**
    - Setting: from the Mediterranean to Rome. Time: about AD 60 to 65.
    - Bridge: about twenty years pass. Paul travels the empire planting
      churches, the council at Jerusalem settles who belongs, and in the end
      Paul is arrested.
    - Point: Paul reaches Rome in chains and finishes his race.
    - Key ideas: acts/without-hindrance, 2-timothy/i-have-finished-the-race

## Arc 7: All Things New (Revelation)

28. **The Lamb on the throne**
    - Setting: the island of Patmos. Time: about AD 95; some date it to the
      60s.
    - Bridge: about thirty years pass. Jerusalem's temple is destroyed in AD
      70, and the churches face pressure from Rome. An old John is in exile.
    - Point: a prisoner on Patmos sees who really rules: a slain Lamb.
    - Key ideas: revelation/john-on-patmos, revelation/the-scroll-and-the-lamb
29. **All things new**
    - Setting: a new heaven and earth, and a garden city. Time: beyond
      history.
    - Bridge: John's vision moves past the troubles to the very end.
    - Point: the story ends where it began, in a garden city with God at home.
    - Key ideas: revelation/a-new-heaven-and-a-new-earth,
      revelation/the-tree-of-life

## Side stops

The first four were asked for. The rest are suggestions; cut any that feel
like too much. Each sits where its events fall in time.

- **Job** (suggested). Branches after 5, Meant for good.
  - Setting: the land of Uz. Time: set in the patriarchs' age; when it was
    written is debated, often much later.
  - Point: a good man suffers, argues with God, and hears from the
    whirlwind.
  - Key ideas: job/does-job-fear-god-for-nothing, job/out-of-the-whirlwind
- **Feasts and holy days** (suggested). Branches after 8, At the mountain.
  - Setting: Sinai. Time: same as session 8.
  - Point: the calendar that retold the Exodus every year.
  - Key ideas: leviticus/appointed-feasts, leviticus/day-of-atonement
- **Ruth** (suggested). Branches after 11, When the judges ruled.
  - Setting: Moab and Bethlehem. Time: in the judges' days, about three
    generations before David.
  - Point: a foreign widow's loyalty in a dark time leads to David.
  - Key ideas: ruth/where-you-go, ruth/line-to-david
- **The Psalms.** Branches after 13, A king after God's heart.
  - Setting: Jerusalem and beyond. Time: written over about 500 years, from
    David's day to after the exile; it says so.
  - Point: Israel's songbook: trust, lament and praise in David's voice and
    others'.
  - Key ideas: psalms/the-lord-is-my-shepherd, psalms/how-long-o-lord
- **Wisdom.** Branches after 14, Wisdom and a temple.
  - Setting: Solomon's court. Time: Proverbs gathered from about 950 BC on;
    Ecclesiastes is often dated much later.
  - Point: how to live well, and the honest limits of wisdom.
  - Key ideas: proverbs/the-beginning-of-knowledge,
    ecclesiastes/a-time-for-everything
- **Jonah** (suggested). Branches after 15, A kingdom splits.
  - Setting: Joppa, the sea and Nineveh. Time: the 700s BC, under Jeroboam
    II.
  - Point: a prophet runs from God's mercy for an enemy city.
  - Key ideas: jonah/running-from-god, jonah/should-i-not-care
- **The Prophets.** Branches after 15, A kingdom splits (moved from after
  16, so the warnings come before the falls).
  - Setting: Bethel and Jerusalem. Time: about 760 to 700 BC; many scholars
    date the servant songs in Isaiah later, to the exile.
  - Point: what a prophet is, the call for justice and the hope of a servant
    king.
  - Key ideas: amos/let-justice-roll-down, isaiah/suffering-servant
- **Esther** (suggested). Branches after 18, Coming home.
  - Setting: Susa in Persia. Time: about 480 BC, which falls inside session
    18, between the first return and Nehemiah; the side stop says so.
  - Point: those who stayed in Persia, and a queen's risk.
  - Key ideas: esther/for-such-a-time-as-this, esther/sorrow-turned-to-joy
- **Between the Testaments** (suggested). Branches after 18, Coming home.
  - Setting: Jerusalem, then the wider Greek and Roman world. Time: about
    430 BC to 6 BC.
  - Point: four hundred quiet years and a promise of a messenger; links to
    Beyond.
  - Key ideas: malachi/my-messenger, malachi/elijah-before-the-day
- **Christmas** (suggested). Branches after 19, The Word became flesh.
  - Setting: Nazareth, Bethlehem and Egypt. Time: about 6 to 4 BC.
  - Point: the fuller birth story; leads into The Christmas Story path.
  - Key ideas: luke/gabriel-and-mary, matthew/wise-men-and-a-star
- **The Letters.** Branches after 26, The door opens.
  - Setting: churches around the Mediterranean. Time: about AD 50 to 65,
    while Paul travels (between sessions 26 and 27).
  - Point: Paul writes to young churches about grace and love.
  - Key ideas: romans/righteousness-through-faith, 1-corinthians/love-is-patient

## What changed for time order (2026-12-11)

- **Session 17:** the lions' den (under Darius, after Babylon fell) is
  swapped for the fiery furnace (under Nebuchadnezzar), so Exile comes
  before Coming home.
- **Sessions 25 and 26:** Paul's conversion (Acts 9) comes before Cornelius
  (Acts 10), so Cornelius moves to 26 and Stephen joins Pentecost in 25. The
  Jerusalem council (Acts 15) is told in 27's bridge.
- **The Prophets** branch before the kingdoms fall, not after.
- **Esther** stays after 18 but says that it happens in the middle of that
  session's span.
- **Daniel:** many scholars date the book's writing to the 2nd century BC.
  The story keeps its 6th century setting and mentions that once.

## Open questions for Rob

1. **Side stops and awards:** optional and never required, as above? Or do
   they earn a small extra mark on the arc award when all are done?
2. **Count:** 29 sessions is a little over "about 28". Merge 22 and 23, or
   keep both?
3. **Pilot sessions:** fine to fold the 8 Genesis sessions into 5 and replace
   the Mark-only sessions with the four-Gospel ones?
4. **Which suggested side stops stay?**
5. **Esther:** keep it as a side stop that steps back in time, or split
   session 18 in two so Esther falls between the first return and Nehemiah?
