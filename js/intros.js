/* Arabic lab: a short introduction to each surah, shown above its first verse in the Qur'an reader.
   Main idea: our translation of the Arabic line published by the Tafsir Center for Quranic Studies (js/quran/goals.js, CC BY 4.0).
   Link, name, passages and what to look out for: written for this app by Claude, from well-known facts. Nobody has checked them yet.
   They describe the surah and never quote it. Reported virtues of a surah are left out, because hadiths need a scholar to grade them.
   i(number, main idea, how it follows from the surah before or what was happening, about the name, what to look out for, passages): each passage is its first verse and what it is about, and it runs
   up to the next one. A test checks the numbers. Terms and sources are in QURAN-SOURCES.md. */
(function (AL) {
const all = {};
const i = (s, idea, link, name, look, parts) => { all[s] = { idea, link, name, look, parts: parts.trim().split('\n').map(l => { const [, a, t] = l.trim().match(/^(\d+) (.+)$/); return [+a, t]; }) }; };

/* Where a surah was revealed, when scholars don't all agree. most: most scholars say so. differ: they differ, and nothing more is claimed.
   Taken from the Tafsir Center's notes on each surah. */
const MOST = { 1: 'Mecca', 16: 'Mecca', 47: 'Medina', 55: 'Mecca', 57: 'Medina', 61: 'Medina', 64: 'Medina', 87: 'Mecca', 89: 'Mecca', 92: 'Mecca', 95: 'Mecca', 98: 'Medina', 100: 'Mecca', 102: 'Mecca', 103: 'Mecca', 107: 'Mecca', 108: 'Mecca', 109: 'Mecca' };
const DIFFER = [13, 76, 83, 97, 99, 112, 113, 114], MIXED = [22];

i(1, 'Worshipping Allah alone, with complete sincerity.',
  'It stands before everything else as a prayer, and the rest of the Qur’an can be read as the answer to it.',
  'Al-Fatiha means the opening. It is the first surah in the written Qur’an, and reciting the Qur’an begins with it.',
  'It is recited in every unit of the daily prayers. Notice the turn in verse 5, from speaking about Allah to speaking to Him.', `
  1 Praise of Allah, the Lord of all, the Merciful, Master of the Day of Judgement
  5 A promise to worship Him alone and ask Him alone for help
  6 A prayer to be guided along the straight path`);
i(2, 'Carrying out the trust given to people on earth by establishing Islam and submitting to Allah, with the Children of Israel’s record as a warning.',
  'Al-Fatiha ends by asking for guidance, and this surah opens by describing the book that guides. It lays out the life of the new Muslim community in Medina.',
  'Al-Baqara means the cow. It comes from the story in verses 67 to 73, where Moses’ people are told to sacrifice a cow and keep asking questions instead of doing it.',
  'This is the longest surah, so read it a passage at a time. Verse 255 is Ayat al-Kursi, the Throne Verse, and verse 282, about writing down debts, is the longest verse in the Qur’an.', `
  1 Three kinds of people: believers, those who refuse to believe, and hypocrites
  21 A call to worship the Creator, and a challenge to produce anything like the Qur’an
  30 The creation of Adam, and Satan’s refusal to bow
  40 The Children of Israel: Allah’s favours to them and the promises they broke
  124 Abraham, Ishmael and the building of the Kaaba
  142 The direction of prayer changes to Mecca
  153 Patience, signs in nature, lawful food and what true goodness is
  178 Rules for the community: justice, wills, fasting, pilgrimage, marriage and divorce
  243 Saul’s army, and David’s victory over Goliath
  254 The Throne Verse, no compulsion in religion, and signs that the dead will be raised
  261 Giving in charity, the ban on usury, and recording debts
  284 The believers’ faith and their closing prayer`);
i(3, 'Showing that Islam is the true religion, in answer to doubts raised by the People of the Book, and strengthening the believers.',
  'Like the surah before it, it opens with the letters Alif Lam Mim and speaks to the People of the Book, now with Christians especially in view.',
  'It is named after the family of Imran, the family of Mary and Jesus, whose story begins in verse 33.',
  'The second half looks back at the Battle of Uhud, where the Muslims suffered a painful setback. Notice how a defeat becomes a lesson in patience and trust.', `
  1 The books Allah sent down, and verses whose meaning is clear or less clear
  33 The family of Imran: Mary, Zechariah, John and Jesus
  64 An invitation to the People of the Book, and Abraham’s true faith
  100 Holding together and calling others to good
  121 The battles of Badr and Uhud, and what Uhud taught
  176 Comfort for the Prophet, and tests of wealth and life
  190 People who reflect on creation, and their prayers`);
i(4, 'Ordering Muslim society and its relationships, protecting rights, urging believers to strive, and refuting the claim that the Messiah was killed.',
  'The Battle of Uhud, described in the surah before, left many widows and orphans, and this surah begins with their rights.',
  'An-Nisa means the women. Many of its rulings are about women’s rights in marriage, inheritance and family life.',
  'Look for how often the weaker person is protected: orphans, wives, heirs and the oppressed. Verse 135 asks for justice even against yourself.', `
  1 Orphans, marriage gifts and shares of inheritance
  15 Sexual wrongdoing, and who may marry whom
  29 Honest dealing, family life, kindness to others and prayer
  44 Some of the People of the Book, and the sin of giving Allah partners
  58 Trusts, fair judgement and obeying Allah and His Messenger
  71 Fighting, defending the oppressed, hypocrites, and prayer in times of danger
  105 Judging fairly, and secret talk
  127 More on women, orphans and settling a marriage dispute
  135 Standing up for justice, and the ways of hypocrites
  153 The People of the Book, and the truth about Jesus
  176 A last ruling on inheritance`);
i(5, 'Keeping agreements, and a warning not to break them as some of the People of the Book did.',
  'The surah before ends with a ruling on inheritance, and this one goes on with rules for a community that is now well settled.',
  'Al-Ma’ida means the table spread with food. In verses 112 to 115 the disciples of Jesus ask for one to be sent down from heaven.',
  'It is among the last surahs revealed. Its first words set the subject: fulfil your agreements. Count how many promises are mentioned, and who kept them.', `
  1 Keeping agreements, and lawful and unlawful food
  6 Washing before prayer, and justice even towards people you dislike
  12 The covenants of the Children of Israel and the Christians
  27 Adam’s two sons, and the seriousness of taking a life
  41 Judging by what Allah has revealed
  51 Loyalty, and dealings with the People of the Book
  87 Oaths, wine, gambling, hunting on pilgrimage and making a will
  109 Jesus, his miracles and the table from heaven`);
i(6, 'Establishing belief in one God and answering the errors of those who gave Him partners.',
  'After four long surahs from Medina, the Qur’an’s order turns back to Mecca, and to the most basic question of all: who deserves worship?',
  'Al-An’am means cattle, or livestock. Verses 136 to 144 reject the superstitious rules the idolaters had made up about their animals.',
  'Watch for the many answers that begin with the command “Say”. Verses 74 to 79, where Abraham looks at a star, the moon and the sun, are a good place to slow down.', `
  1 The Creator, and people who turn away from His signs
  33 Comfort for the Prophet, and Allah’s knowledge of everything
  74 Abraham reasons with his people, and the prophets who followed
  91 Revelation, and signs of Allah in seeds, stars and rain
  118 Made-up rules about food and animals
  151 A list of commands: what Allah has really forbidden
  154 The straight path, and each person’s own responsibility`);
i(7, 'The victory of truth in its struggle with falsehood, and how the arrogant end in this life and the next.',
  'The surah before argues for one God from creation. This one makes the same case from history, starting with Adam.',
  'Al-A’raf means the heights. Verses 46 to 49 describe people on heights between Paradise and the Fire.',
  'Several messengers come to their peoples one after another with nearly the same words. Notice what is repeated, and how each people answers.', `
  1 The Qur’an as a warning, and the weighing of deeds
  11 Adam, Eve and Satan’s arrogance
  26 Advice to the children of Adam about clothing, modesty and worship
  37 The people of the Garden, of the Fire and of the heights
  54 Allah’s signs in creation
  59 Noah, Hud, Salih, Lot and Shuayb
  94 The lesson of the towns that were destroyed
  103 Moses, Pharaoh and the Children of Israel
  172 The promise all people made, and those who forgot it
  189 Idols that can’t help, and how to listen to the Qur’an`);
i(8, 'Allah’s favour to the believers in helping them at Badr, and the laws of victory and defeat.',
  'The two surahs before are from Mecca. This one belongs to the Muslims’ first great battle, at Badr, two years after the move to Medina.',
  'Al-Anfal means the spoils of war. The surah opens with a question about them after the Battle of Badr.',
  'It answers a question about sharing goods by first talking about faith and unity. The practical answer only comes in verse 41.', `
  1 The spoils, and what real believers are like
  5 The Battle of Badr and the help Allah sent
  20 Answering Allah and His Messenger, and keeping trusts
  30 The plots of those who opposed the Prophet
  41 Dividing the spoils, and standing firm together
  55 Broken treaties, being prepared, and choosing peace
  67 Prisoners of war, and the bond between believers`);
i(9, 'Breaking ties with the idolaters and hypocrites and striving against them, while keeping the door of repentance open.',
  'It continues the subject of war and treaties from the surah before, but from the last years of the Prophet’s life.',
  'At-Tawba means repentance, which the surah returns to several times. It is also called Bara’a, breaking ties, from its first word.',
  'It is the only surah that doesn’t open with “In the name of Allah”. Much of it belongs to the expedition to Tabuk, and verse 118 tells of three men who stayed behind and were forgiven.', `
  1 The end of treaties with idolaters who broke them
  29 Dealings with the People of the Book, and the sacred months
  38 The call to Tabuk, and the excuses of the hypocrites
  60 Who may receive charity, and more about the hypocrites
  73 Those who broke their word and those who stayed behind
  97 The desert Arabs, the first believers and the mosque built to cause harm
  111 The believers’ bargain with Allah, and three men forgiven
  123 Closing words, and the Messenger’s care for his people`);
i(10, 'Establishing prophethood with evidence, and calling those who deny it to believe, with a warning of punishment.',
  'The surah before ends with the Messenger’s care for his people, and this one opens with their surprise that a man like them should receive revelation.',
  'It is named after the prophet Jonah, Yunus in Arabic. Verse 98 mentions his people, who believed in time and were spared.',
  'Compare two late confessions of faith: Pharaoh’s, as he drowns in verse 90, and that of Jonah’s people in verse 98.', `
  1 Revelation, and signs of Allah in the sun and moon
  11 How people call on Allah in trouble and forget Him in ease
  24 This life compared to rain and harvest, and the gathering on the Last Day
  37 The Qur’an could not have been invented
  57 Healing, mercy and Allah’s friends
  71 Noah, then Moses and Pharaoh
  94 Jonah’s people, and patience until Allah judges`);
i(11, 'Strengthening the Prophet and the believers with the stories of earlier prophets, and a stern warning to those who deny.',
  'It is a companion to the surah before, with many of the same prophets, told at greater length.',
  'It is named after the prophet Hud, who was sent to the people of Aad. His story is in verses 50 to 60.',
  'The conversations are vivid. Noah’s last words to his son, in verses 42 to 47, are among the most moving in the Qur’an.', `
  1 Allah knows all and provides for all
  25 Noah, the ark and his son
  50 Hud and the people of Aad
  61 Salih and the people of Thamud
  69 Abraham’s guests, and Lot
  84 Shuayb and the people of Madyan
  96 Moses and Pharaoh, and the end of the towns
  112 Staying on the right course, with prayer and patience`);
i(12, 'Learning from Allah’s gentle planning for those close to Him, how He raises them up, and the good end they reach.',
  'The surah before tells of many prophets, and this one stays with a single life from beginning to end.',
  'It is named after the prophet Joseph, Yusuf in Arabic. It tells his whole story, which isn’t told anywhere else in the Qur’an.',
  'This is the longest single story told in one place in the Qur’an, so it is good to read in one sitting. Follow Joseph’s shirt, which matters three times, and the dream in verse 4, which comes true in verse 100.', `
  1 Joseph’s dream
  7 His brothers’ jealousy, and the well
  21 In the minister’s house in Egypt
  36 In prison, and two prisoners’ dreams
  43 The king’s dream, and Joseph’s name cleared
  58 His brothers come for food
  94 The family together again
  102 What the story teaches`);
i(13, 'Answering those who deny revelation and prophethood by showing signs of Allah’s greatness.',
  'The surah before closes by mentioning signs in the heavens and the earth that people pass by, and this one opens by pointing to them.',
  'Ar-Ra’d means the thunder, which verse 13 says glorifies Allah.',
  'It moves between things you can see, such as rain, rivers and fruit, and things you can’t. Verse 28 speaks of hearts finding rest in remembering Allah.', `
  1 Signs in the heavens, mountains and gardens
  5 People who doubt the resurrection, and Allah’s complete knowledge
  12 Lightning, thunder and calling on Allah alone
  16 Truth and falsehood compared to water and foam
  18 Two kinds of people and where each will end
  30 Comfort for the Prophet and an answer to those who demand signs`);
i(14, 'Showing that the messengers made the message clear, and warning those who refuse to follow them.',
  'The surah before ends with people denying that Muhammad is a messenger, and this one explains why messengers are sent.',
  'It is named after the prophet Abraham, Ibrahim in Arabic. His prayer for Mecca and for his children is in verses 35 to 41.',
  'Look for the picture in verses 24 to 26: a good word is like a good tree, with firm roots and branches in the sky.', `
  1 A book to bring people out of darkness into light
  5 Moses, and being thankful
  9 Messengers and the peoples who rejected them
  18 Deeds like ashes, and Satan’s words on the Last Day
  24 The good word and the bad word
  28 Ingratitude, and gifts too many to count
  35 Abraham’s prayer
  42 A warning to wrongdoers`);
i(15, 'A warning to those who mock the Qur’an, and a promise to protect it, to support and steady the Prophet.',
  'The surah before ends with a warning for all people, and this one shows how the people of Mecca mocked it.',
  'Al-Hijr is a rocky place in northern Arabia where the people of Thamud lived. They are mentioned in verses 80 to 84.',
  'Verse 9 is the promise that Allah Himself will guard the Qur’an. The surah ends by comforting the Prophet when people’s words hurt him.', `
  1 The Qur’an, and those who mock it
  16 Signs in the sky and the earth
  26 The creation of people, and Satan’s refusal
  45 The people of the Garden, and Allah’s mercy
  51 Abraham’s guests, and the people of Lot
  78 The people of the thicket and of Hijr
  85 Comfort and instructions for the Prophet`);
i(16, 'A reminder of blessings that point to the One who gives them.',
  'The surah before ends by telling the Prophet to worship until the end comes, and this one opens by saying that Allah’s command is on its way.',
  'An-Nahl means the bees. Verses 68 and 69 describe how they are guided to build their homes and make honey.',
  'Try listing the blessings as you read: animals, rain, stars, the sea, milk, honey, homes, clothes. Verse 18 says you could never count them all.', `
  1 Blessings in animals, rain, the sea and the stars
  24 The proud and the God-fearing, and how each is received
  51 Worshipping one God, and wrong ideas about Him
  65 Rain, milk, honey, family and homes
  84 Witnesses on the Last Day
  90 Justice, kindness and keeping promises
  98 The Qur’an, and those forced to deny their faith
  112 The ungrateful town, and lawful food
  120 Abraham’s example, and calling people with wisdom`);
i(17, 'Allah strengthens His Messenger, supports him with clear signs, and gives him the good news of victory and firmness.',
  'The surah before ends by asking the Prophet to be patient, and this one opens with an honour given to him in the hard years before the move to Medina.',
  'Al-Isra means the night journey, the Prophet’s journey by night from Mecca to Jerusalem, in verse 1. The surah is also called Bani Isra’il, the Children of Israel.',
  'Verses 22 to 39 are a connected list of commands, beginning and ending with worshipping Allah alone. Notice where kindness to parents comes in the list.', `
  1 The night journey
  2 The Children of Israel, and two times of corruption
  9 The guidance of the Qur’an, and each person’s record
  22 Commands for a good life
  40 Answers to those who deny the message
  61 Satan’s challenge
  66 The honour given to people
  78 Prayer, the Qur’an as healing, and the spirit
  90 People who demand miracles
  101 Moses, and how the Qur’an was sent down`);
i(18, 'Showing how to deal with trials.',
  'The surah before ends with praise of Allah, who has no child, and this one opens with praise and the same message.',
  'Al-Kahf means the cave. It is where a group of young believers took shelter and slept for years, in verses 9 to 26.',
  'It has four stories, often read as four kinds of test: faith, wealth, knowledge and power. Many Muslims read this surah every Friday.', `
  1 The Qur’an as a warning and good news
  9 The young men in the cave
  27 Keeping company with sincere people
  32 The owner of two gardens
  45 This life compared to plants after rain, and the Last Day
  60 Moses and the servant of Allah who taught him
  83 Dhul-Qarnayn, who travelled far and built a barrier
  99 The end of time, and deeds that count`);
i(19, 'Rejecting the claim, made by idolaters and Christians, that Allah has a child, and showing how wide His mercy is.',
  'The surah before tells of remarkable events, such as sleepers waking after centuries, and this one tells of two remarkable births.',
  'It is named after Mary, Maryam in Arabic, the mother of Jesus. She is the only woman the Qur’an calls by her name.',
  'Allah’s name Ar-Rahman, the Most Merciful, appears here more than in any other surah. Listen to the verse endings too, which keep one soft sound for most of the surah.', `
  1 Zechariah’s quiet prayer, and the gift of John
  16 Mary and the birth of Jesus
  41 Abraham and his father
  51 Moses, Ishmael, Idris and other prophets
  59 Those who came after them, and Paradise
  66 People who doubt the resurrection
  88 Allah has no child, and everyone comes to Him alone`);
i(20, 'Happiness lies in following the Qur’an’s guidance and carrying its message, and misery in going against it.',
  'The surah before mentions Moses in a few verses, and this one tells his story at length. It comforted the Prophet, who faced the same kind of refusal.',
  'It is named after its opening, usually read as the two letters Ta and Ha. Letters like these begin 29 surahs, and their meaning is left to Allah.',
  'Nearly all of Moses’ life is here. Notice his prayer in verses 25 to 28, asking for an open heart and clear speech, which many people learn by heart.', `
  1 The Qur’an is not sent to make life hard
  9 Moses at the fire, and his mission
  49 Moses, Pharaoh and the magicians
  77 The sea, and the golden calf
  99 The Last Day
  115 Adam, and the first forgetting
  128 Patience, prayer and not envying others`);
i(21, 'Confirming the message, and showing that all the prophets had one aim and were in Allah’s care.',
  'The surah before ends by telling people to wait and see, and this one opens by saying that their reckoning is near.',
  'Al-Anbiya means the prophets. The surah mentions sixteen of them, along with Mary.',
  'From verse 76, prophet after prophet calls out in difficulty and is answered. Look for the short prayers, such as Jonah’s in verse 87.', `
  1 People who are heedless as their reckoning comes near
  16 A creation with a purpose, and one God
  34 Everyone will die, and deeds are weighed exactly
  48 Moses, Aaron and Abraham, who breaks the idols
  74 Lot, Noah, David, Solomon, Job, Jonah and others
  91 Mary, and one community
  105 The righteous inherit, and a mercy to all the worlds`);
i(22, 'Honouring Allah and His rites, and submitting to His command.',
  'The surah before ends with the Last Day, and this one opens with its earthquake.',
  'Al-Hajj means the pilgrimage. Verses 26 to 37 speak of Abraham’s call to it and its rites.',
  'It mixes subjects typical of Mecca, such as the Last Day, with ones typical of Medina, such as pilgrimage and defence. Verse 39 gives the Muslims permission to fight back.', `
  1 The shaking of the Last Hour, and proof of the resurrection
  8 People who argue without knowledge, or worship on the edge
  25 The Sacred Mosque, and the rites of pilgrimage
  38 Permission to fight for those who were wronged
  42 Peoples who denied their messengers
  58 Allah’s power and care
  73 The weakness of idols, and the believers’ duty`);
i(23, 'Showing the success of the believers and the loss of those who deny.',
  'The surah before ends by telling believers to bow, worship and do good so that they may succeed, and this one opens by saying that they have.',
  'Al-Mu’minun means the believers. The surah opens by saying they have succeeded, and describes them.',
  'Compare the first verse with verse 117, near the end: one names those who succeed and the other those who never will.', `
  1 What successful believers are like
  12 How a person is made, and blessings from the sky and the earth
  23 Noah, and messengers after him, to Moses and Jesus
  51 One community that split apart
  57 People who hurry to do good, and people in confusion
  78 Signs, and questions that point to one God
  99 Regret at death, and the last reckoning`);
i(24, 'A call to chastity and to protecting people’s honour.',
  'The surah before names guarding one’s chastity as a mark of believers, and this one gives the rules that protect it.',
  'An-Nur means the light. Verse 35, the Verse of Light, describes Allah’s light with the picture of a lamp in a niche.',
  'Verses 11 to 20 defend Aisha, the Prophet’s wife, against a false rumour. They are still a strong lesson about gossip.', `
  1 Punishments for adultery and false accusation
  11 The slander against Aisha
  27 Asking before entering homes, modesty and marriage
  35 The Verse of Light, and those who live by it or without it
  41 All creation glorifies Allah
  47 Obeying the Messenger
  58 Manners at home and in gatherings`);
i(25, 'Defending the Messenger and the Qur’an, and answering the doubts of the idolaters.',
  'The surah before ends by saying that everything belongs to Allah and that He knows it all, and this one opens with His kingship.',
  'Al-Furqan means the standard that separates right from wrong. It is a name for the Qur’an, used in verse 1.',
  'The last passage, from verse 63, paints a portrait of the servants of the Most Merciful. It makes a good checklist for yourself.', `
  1 The Qur’an, and objections to it
  10 The Last Day, and regret over bad company
  35 Peoples of the past who denied
  45 Signs in shade, night, wind and water
  63 What the servants of the Most Merciful are like`);
i(26, 'Showing how Allah’s signs supported the messengers and how the deniers were destroyed.',
  'The surah before mentions several past peoples in a few lines, and this one gives each of them a scene of its own.',
  'Ash-Shu’ara means the poets. They are mentioned in verses 224 to 227, in answer to people who called the Prophet a poet.',
  'The same two closing verses come back eight times, from verse 8 onwards, like a refrain. Once you know them, you will recognise a large part of the surah.', `
  1 The Prophet’s sorrow for his people
  10 Moses, Pharaoh and the sea
  69 Abraham and his prayer
  105 Noah
  123 Hud and Aad
  141 Salih and Thamud
  160 Lot
  176 Shuayb
  192 The Qur’an, and how it differs from poetry`);
i(27, 'The gift of the Qur’an to the Prophet, giving thanks for it, and patience in passing it on.',
  'The surah before ends by separating the Qur’an from poetry, and this one opens by saying what the Qur’an is: guidance and good news.',
  'An-Naml means the ants. In verse 18 an ant warns the others that Solomon’s army is coming.',
  'It is the only surah with “In the name of Allah” inside it, in Solomon’s letter in verse 30. In verses 60 to 64, one question is asked five times.', `
  1 The Qur’an as guidance and good news
  7 Moses at the fire
  15 David and Solomon, the hoopoe and the Queen of Sheba
  45 Salih and Lot
  59 Proofs that there is no god besides Allah
  65 People who doubt the resurrection
  82 The Last Day, and the Prophet’s task`);
i(28, 'Allah’s way of raising up believers who are weak and destroying arrogant tyrants.',
  'The surah before touches on Moses at the fire, and this one goes back to tell how he came to be there.',
  'Al-Qasas means the story, or the telling of it. The word is used in verse 25, when Moses tells his story in Madyan.',
  'It tells Moses’ early life in more detail than any other surah: the river, the mistake, the escape and the marriage. Then compare Pharaoh’s power with Qarun’s wealth.', `
  1 Pharaoh’s oppression, and Allah’s plan for the weak
  7 The baby Moses in the river
  14 The man Moses killed by mistake, and his escape
  22 Madyan, work and marriage
  29 The call at the mountain, and Pharaoh’s end
  43 The Prophet could only know this by revelation
  57 Excuses for not believing, and false partners
  76 Qarun, and wealth that made him proud
  83 The home of the hereafter`);
i(29, 'Patience and firmness in tests and trials, and the good that follows.',
  'The surah before ends with a promise to bring the Prophet home, and this one says that such promises come with tests. It spoke to believers under pressure in Mecca.',
  'Al-Ankabut means the spider. Verse 41 compares relying on anything besides Allah to a spider’s house, the frailest of homes.',
  'The question in verse 2 sets the theme: will people be left to say they believe without being tested? The stories that follow all answer it.', `
  1 Belief will be tested
  14 Noah, Abraham and Lot
  36 Shuayb, Aad, Thamud, Qarun and Pharaoh
  41 The spider’s house
  45 Prayer, and speaking well with the People of the Book
  56 Moving away for your faith, and trusting Allah to provide
  61 What people admit about Allah but don’t act on`);
i(30, 'Allah alone directs all affairs, and His laws run through creation.',
  'The surah before ends with help for those who strive, and this one opens with a promise of victory. The Persians had just beaten the Byzantines, which pleased the idolaters of Mecca.',
  'Ar-Rum means the Romans, that is, the Byzantines. The surah opens with their defeat and says that they will win again within a few years.',
  'Verses 20 to 25 each begin with the same words, “And of His signs”. Verse 21, about love and mercy in marriage, is often read at weddings.', `
  1 The Romans’ defeat, and a promise of victory
  8 Reflecting on creation, and the Last Day
  20 Signs in people, languages, sleep and rain
  28 Natural faith, and gratitude
  38 Giving to others, and corruption on land and sea
  46 Wind and rain as a sign of life after death
  54 Weakness, strength and old age, and a call to patience`);
i(31, 'Following the wisdom found in the Qur’an, and a warning against turning away from it.',
  'The surah before ends by saying that the Qur’an gives people every kind of example, and this one opens with the wise book and a wise man.',
  'It is named after Luqman, a wise man whose advice to his son is in verses 12 to 19.',
  'Luqman’s advice moves from belief, to prayer and patience, to how you walk and how loudly you speak. It is a favourite passage for families.', `
  1 The wise book, and idle talk that leads people away
  10 Signs in the heavens and the earth
  12 Luqman’s advice to his son
  20 Blessings seen and unseen, and words without end
  33 The day no one can help another, and what only Allah knows`);
i(32, 'The truth about how people are created, and their state in this life and the next.',
  'The surah before ends with things only Allah knows, and this one opens with the One who directs everything from heaven to earth.',
  'As-Sajda means the prostration, after verse 15, where believers fall down in prostration when they are reminded of Allah’s signs.',
  'There is a prostration at verse 15. In sound hadith, the Prophet recited this surah in the dawn prayer on Fridays.', `
  1 Revelation, and the creation of people
  10 Those who deny meeting their Lord
  15 Believers who leave their beds to pray
  18 The believer and the disobedient are not equal
  23 Moses’ book, and signs for those who look`);
i(33, 'Allah’s care for His Prophet, and the protection of his honour and his family.',
  'The surah before ends by telling the Prophet to turn away and wait, and this one shows Allah defending him, in the fifth year after the move to Medina.',
  'Al-Ahzab means the allied groups. They joined together to attack Medina, in what is also called the Battle of the Trench.',
  'It moves between the battlefield and the Prophet’s home. Verse 35 names men and women side by side ten times.', `
  1 Family ties, and adoption
  9 The siege of Medina
  28 The Prophet’s wives, and equal reward for men and women
  36 The marriage to Zaynab, and the last of the prophets
  41 Remembering Allah, and the Prophet’s role
  49 Rules about marriage, visiting and modest dress
  63 The Last Hour, and the trust that people accepted`);
i(34, 'How people behave with blessings, and Allah’s way of changing them.',
  'The surah before ends with the trust that people took on, and this one shows some who honoured what they were given and some who did not.',
  'It is named after Sheba, Saba in Arabic, a people in Yemen. Verses 15 to 19 tell how they lost their gardens through ingratitude.',
  'David and Solomon were given a great deal and gave thanks. Sheba was given a great deal and turned away. Read the two stories side by side.', `
  1 Praise of Allah, and people who deny the Hour
  10 David and Solomon, who were thankful
  15 Sheba, who were not
  22 False gods own nothing
  31 Leaders and followers blame each other
  34 Wealth doesn’t bring people near to Allah
  43 A call to stop and think`);
i(35, 'People’s complete need of the One who created the heavens and the earth, and His complete independence of them.',
  'It opens with praise of Allah, as the surah before does, and carries on with His power and His gifts.',
  'Fatir means the Originator, the One who first brought creation into being. It is in verse 1. The surah is also called Al-Mala’ika, the angels.',
  'Verses 27 and 28 move from the colours of fruit, mountains and animals to the people who know enough to be in awe of Allah.', `
  1 The Creator, His angels and His mercy
  9 Signs in wind, seas, night and day
  15 People need Allah, and He needs no one
  27 Colours in creation, and people of knowledge
  29 Those who recite the Qur’an, and their reward
  36 Those who refuse
  38 Allah’s patience with people`);
i(36, 'Establishing the truth of the message and of the resurrection, with their proofs.',
  'The surah before tells of people who swore they would follow a messenger if one came, and this one opens by confirming that he is one.',
  'It is named after the two letters, Ya and Sin, that open it.',
  'It is one of the surahs Muslims recite most. Verses 33 to 41 give three signs to look for: dead earth brought to life, day giving way to night, and people carried in ships.', `
  1 The Prophet’s mission, and people who won’t listen
  13 The town that rejected three messengers, and the man who came running
  33 Signs: the earth, night, sun, moon and ships
  45 People who put off believing
  51 The trumpet, and the two groups on the Last Day
  69 This is not poetry, and the One who made life can give it again`);
i(37, 'Allah is far above what the idolaters say of Him, and their claims about angels and jinn are false.',
  'The surah before ends with Allah’s power to raise the dead, and this one opens by declaring that He is one.',
  'As-Saffat means those lined up in rows, usually understood as the angels. The surah opens with an oath by them.',
  'The verses are short with a strong rhythm, so it is good to listen to. After several of the stories, peace is sent upon the prophet by name.', `
  1 An oath by the angels, and the guarded sky
  11 People who mock the resurrection, and their regret
  40 The people of Paradise, and the tree of Zaqqum
  75 Noah
  83 Abraham, the idols and the sacrifice of his son
  114 Moses, Aaron, Elias, Lot and Jonah
  149 False claims about angels and jinn`);
i(38, 'Disputes in defence of falsehood, and how they end.',
  'The surah before tells of many prophets, and this one adds others, such as David, Solomon and Job. It also answers the leaders of Mecca, who were amazed that a messenger should come from among them.',
  'It is named after the single letter, Sad, that opens it.',
  'Look for disputes: the leaders of Mecca, the two men who come to David, the people of the Fire, and finally Satan. Many scholars count a prostration at verse 24.', `
  1 The pride of those who deny
  17 David, and the two who brought him a dispute
  27 Creation has a purpose
  30 Solomon, and his tests
  41 Job’s patience, and other prophets
  49 Two very different ends
  65 One God, and Satan’s refusal to bow to Adam`);
i(39, 'A call to worship one God sincerely, and to give up giving Him partners.',
  'The surah before ends by calling the Qur’an a reminder to the worlds, and this one opens by saying who sent it down.',
  'Az-Zumar means the crowds, or groups. In verses 71 to 73 people are led in groups to the Fire and to the Garden.',
  'Verse 53, telling those who have wronged themselves not to despair of Allah’s mercy, is one of the most hopeful verses in the Qur’an.', `
  1 Sincere worship, and signs in creation
  10 What the Prophet is told to say
  21 Rain and plants, and hearts that soften at the Qur’an
  27 The man with many masters and the man with one
  32 Allah is enough for His servant
  42 Sleep and death, and false helpers
  53 Hope in Allah’s mercy
  62 The Last Day, and the two crowds`);
i(40, 'The state of those who argue against Allah’s signs, and an answer to them.',
  'The surah before ends with the angels around the Throne, and this one tells what they pray for.',
  'Ghafir means the Forgiver, one of Allah’s descriptions in verse 3. The surah is also called Al-Mu’min, the believer, after the man in verse 28.',
  'A believer in Pharaoh’s own family, who had hidden his faith, speaks up to save Moses. His speech, in verses 28 to 44, shows how to reason with people gently. This is the first of seven surahs in a row that open with the letters Ha Mim.', `
  1 The Forgiver, and those who argue about His signs
  7 The angels pray for the believers
  10 Regret on the Last Day
  23 Moses, Pharaoh and the believer in Pharaoh’s family
  47 Arguing in the Fire
  51 Help for the messengers, and a call to pray to Allah
  61 Night, day and other blessings
  69 Where arguing against the truth leads`);
i(41, 'The state of those who turn away from Allah, and how they end.',
  'Like the surah before, it opens with Ha Mim and speaks of the Qur’an. The people of Mecca were telling each other to talk over it so that no one could hear.',
  'Fussilat means explained in detail, a description of the Qur’an’s verses in verse 3.',
  'Verse 34, on answering bad with something better, is a practical rule for difficult people. In verses 20 to 22 people’s own skin and ears speak against them.', `
  1 A book explained, and people who cover their ears
  9 The creation of the earth and the heavens
  13 Aad and Thamud
  19 The body as a witness
  30 Those who stand firm, and answering bad with good
  37 Signs: night, day and rain
  41 The Qur’an as guidance and healing
  47 The knowledge of the Hour, and how people change with fortune`);
i(42, 'The perfection of Allah’s law, the duty to follow it, and a warning against going against it.',
  'The surah before ends with people in doubt about meeting their Lord, and this one opens with revelation as the answer.',
  'Ash-Shura means consultation. Verse 38 praises believers who decide their affairs by consulting each other.',
  'Verse 13 says that Noah, Abraham, Moses, Jesus and Muhammad were all given the same religion. Verse 40 balances justice with forgiveness.', `
  1 Revelation, and Allah’s authority over all
  13 One religion for all the prophets
  20 Harvests in this life and the next, and repentance
  27 Provision given in measure, and signs at sea
  36 What believers are like: consultation, justice and forgiveness
  44 Those with no way back
  49 Sons and daughters as gifts, and how Allah speaks to people`);
i(43, 'A warning not to be dazzled by the ornaments of this life, so that they don’t lead to giving Allah partners.',
  'The surah before ends with how Allah reveals His words, and this one opens with the book He revealed in clear Arabic.',
  'Az-Zukhruf means gold ornaments. Verse 35 calls such things only the enjoyment of this life.',
  'Notice the excuse that comes up again and again: this is what our fathers did. Notice too how often people judge the truth by who is rich.', `
  1 The Arabic Qur’an, and Allah as Creator
  15 False claims about angels, and following your fathers blindly
  26 Abraham, and why wealth is no measure
  36 Those who ignore the reminder
  46 Moses and Pharaoh’s pride in his riches
  57 Jesus, a servant and a sign
  66 Friends and enemies on the Last Day
  81 Allah has no child`);
i(44, 'A warning to the idolaters of the punishment that awaits them, soon and later.',
  'The surah before ends by leaving the deniers to find out for themselves, and this one describes the day when they will.',
  'Ad-Dukhan means the smoke. Verse 10 speaks of a day when the sky brings a clear smoke.',
  'Verse 3 says the Qur’an was sent down on a blessed night, which surah 97 calls the Night of Decree.', `
  1 The blessed night
  9 The day of smoke
  17 Pharaoh’s people, and the rescue of the Children of Israel
  34 People who deny the resurrection
  43 The food of the Fire
  51 The safety of Paradise`);
i(45, 'How people respond to the signs in revelation and in the universe, with an answer and a warning to the arrogant who deny the resurrection.',
  'The surah before ends by saying that the Qur’an was made easy so that people would take the reminder, and this one opens with signs to think about.',
  'Al-Jathiya means kneeling. In verse 28 every community is seen on its knees on the Last Day.',
  'Verse 23 describes a person who makes their own desire their god. Verse 24 gives the view that only time destroys us, and the surah answers it.', `
  1 Signs for people who think
  7 Those who hear and stay arrogant
  12 The sea and all things put to people’s service
  16 The Children of Israel, and following a clear way
  21 Desire as a god, and denying the resurrection
  27 Every community kneeling
  36 Praise and greatness belong to Allah`);
i(46, 'People’s need for the message, and a warning to those who turn away from it.',
  'It opens with almost the same words as the surah before, and is the last of the seven that begin with Ha Mim.',
  'Al-Ahqaf means the winding sand dunes, where the people of Aad lived. It is in verse 21.',
  'Verse 15 has a prayer for parents and children from someone who has reached forty. Verses 29 to 32 tell of a group of jinn who heard the Qur’an and believed.', `
  1 False gods can create nothing
  7 Answers to those who reject the Qur’an
  13 Kindness to parents, and the child who refuses
  21 Hud’s people and the cloud they welcomed
  29 The jinn who listened
  33 Patience like that of the strongest messengers`);
i(47, 'Urging the believers to fight, to strengthen them and weaken those who disbelieve.',
  'The surah before ends with a warning to those who disobey, and this one opens with what happens to their deeds. It speaks to Muslims in Medina who now had to defend themselves.',
  'It is named after the Prophet Muhammad, whose name is in verse 2. The Qur’an uses that name only four times.',
  'It belongs to the early years in Medina, when the Muslims were at war with Mecca, and its verses on battle speak of that war. Verse 24 asks whether people reflect on the Qur’an or have locks on their hearts.', `
  1 Two groups and what becomes of their deeds
  4 Battle, and those killed for Allah’s cause
  12 Gardens with rivers, and the Fire
  16 Hypocrites who listen without understanding
  20 Fear of the call to fight
  29 What is hidden in hearts comes out
  33 Obeying, and spending for Allah`);
i(48, 'Good news for the Prophet and the believers of victory and of being firmly established.',
  'The surah before asks believers to stand firm, and this one tells how that firmness was rewarded.',
  'Al-Fath means the victory, or opening. It was revealed after the treaty of Hudaybiya, which the surah calls a clear victory.',
  'The Muslims had been turned back from Mecca and many were disappointed. Read it as an answer to them: what looked like a loss was the opening.', `
  1 A clear victory, and calm sent into hearts
  8 The pledge to the Prophet
  11 Those who stayed behind
  18 The pledge under the tree, and why there was no fighting
  27 The dream of entering Mecca comes true
  29 What the Prophet’s companions are like`);
i(49, 'Healing how people use their tongues, and showing how speech affects a person’s faith and a society’s character.',
  'The surah before ends by praising the Prophet’s companions, and this one teaches the manners that such a community needs.',
  'Al-Hujurat means the rooms, those of the Prophet’s household. Verse 4 speaks of people who shouted to him from outside them.',
  'Only 18 verses, and almost every one is about how to treat people. Try taking one rule at a time, such as checking news, not mocking and not spying.', `
  1 Respect for the Prophet
  6 Checking news before acting on it
  9 Making peace between believers
  11 Mockery, suspicion, spying and backbiting
  13 One human family, where the best is the most mindful of Allah
  14 The difference between submitting and believing`);
i(50, 'Moving hearts by reminding them of death and resurrection.',
  'The surah before ends with faith entering the heart, and this one speaks to hearts that find the resurrection hard to believe.',
  'It is named after the single letter, Qaf, that opens it.',
  'In sound hadith, the Prophet often recited it in the Friday sermon. Verse 16 says Allah is closer to a person than their jugular vein.', `
  1 Surprise at the idea of rising again, and the sky and rain as proof
  12 Earlier peoples who denied
  16 Two angels who record, and the moment of death
  20 The trumpet, and the Fire and the Garden
  36 Patience, praise and the call from a near place`);
i(51, 'Teaching jinn and people that their provision comes from Allah alone, so that they worship only Him.',
  'The surah before proves that the dead will be raised, and this one opens by swearing that the promise is true.',
  'Adh-Dhariyat means the scattering winds. The surah opens with an oath by them.',
  'Verse 56 states why jinn and people were created: to worship Allah. Verses 17 to 19 describe people who pray at night and share what they have.', `
  1 Oaths, and the certainty of judgement
  15 People who do good
  20 Signs on earth and in yourselves
  24 Abraham’s guests
  31 The end of Lot’s people, Pharaoh, Aad, Thamud and Noah’s people
  47 Turning to Allah, and why He created jinn and people`);
i(52, 'Arguments and proofs that answer the doubts of those who deny the Prophet.',
  'The surah before ends with a warning about the promised day, and this one opens by swearing that it will come.',
  'At-Tur means the mountain, the one where Moses received revelation. The surah opens with an oath by it.',
  'Verses 30 to 43 are a run of short, sharp questions. The one in verse 35 asks whether people were created from nothing, or created themselves.', `
  1 Oaths that the punishment will come
  17 The people of Paradise, with their families
  29 Questions to those who deny
  44 Patience, and praise at night`);
i(53, 'Showing that the revelation is true and comes from Allah.',
  'The surah before ends with the setting of the stars, and this one opens with a star.',
  'An-Najm means the star. The surah opens with an oath by it as it sets.',
  'It opens with the Prophet seeing the angel who brought him revelation. It ends with a command to prostrate, and there is a prostration at verse 62.', `
  1 What the Prophet saw
  19 Idols that are only names
  31 Reward, and people who praise themselves
  33 Each person has only what they worked for
  56 A last warning, and a call to prostrate`);
i(54, 'A reminder of the blessing that the Qur’an has been made easy, and of the signs and warnings in it.',
  'The surah before ends by saying that the Hour is near, and this one opens with the same news.',
  'Al-Qamar means the moon. Verse 1 says that the Hour has come near and the moon has split.',
  'One verse comes four times, in verses 17, 22, 32 and 40, asking whether anyone will take the reminder now that the Qur’an has been made easy. It is an encouraging one for a learner.', `
  1 The Hour is near, and people turn away
  9 Noah’s people
  18 Aad
  23 Thamud
  33 The people of Lot, and Pharaoh
  43 A warning to Mecca, and the reward of the mindful`);
i(55, 'Reminding jinn and people of Allah’s blessings, hidden and plain, and the effects of His mercy in this life and the next.',
  'The surah before repeats a warning, and this one repeats a question about blessings.',
  'Ar-Rahman means the Most Merciful. It is the first word of the surah.',
  'One question comes back 31 times: which of your Lord’s blessings will you both deny? “Both” means people and jinn. It is a good surah to listen to with the word meanings showing.', `
  1 The Qur’an, speech, and balance in creation
  14 People and jinn, seas and ships
  26 Everything passes away except Allah
  31 The reckoning of those who did wrong
  46 Two gardens for those who feared standing before their Lord
  62 Two more gardens`);
i(56, 'The state of people on the Day of Return.',
  'The surah before describes two pairs of gardens, and this one explains who will be where on that day.',
  'Al-Waqi’a means the event that must happen, the Last Day. It is in verse 1.',
  'Three groups are named in verses 7 to 10, described in turn, and then return at the very end. From verse 57, four everyday things become questions: birth, crops, water and fire.', `
  1 The event, and three groups of people
  11 The foremost
  27 The people of the right
  41 The people of the left
  57 Birth, crops, water and fire as signs
  75 The honoured Qur’an
  83 The moment of death, and the three groups again`);
i(57, 'Raising people up to faith, and to spending for Allah’s sake.',
  'The surah before ends with a command to glorify Allah, and this one opens by saying that everything already does.',
  'Al-Hadid means iron. Verse 25 says that it was sent down with great strength and benefits for people.',
  'Verse 16 asks believers whether the time has come for their hearts to soften. Verse 20 sums up the attractions of this life in one long picture.', `
  1 Everything glorifies Allah
  7 Believing and giving
  12 Light for the believers, and the hypocrites left behind
  16 Hearts that harden, and the value of this life
  22 What happens is already written
  25 Messengers, justice and iron
  28 A double share of mercy`);
i(58, 'Showing that Allah’s knowledge takes in everything, to teach people to be mindful of Him and warn them against disobeying.',
  'The surah before ends with Allah’s great bounty, and this one opens with that care reaching a single woman in Medina.',
  'Al-Mujadila means the woman who argued her case. She came to the Prophet about her husband, and Allah heard her.',
  'One woman’s complaint is answered in the first verses. Allah’s name appears in every verse of this surah.', `
  1 A woman’s complaint, and a ruling for her
  5 Allah hears every secret talk
  11 Making room in gatherings, and speaking with the Prophet
  14 Those who side with the enemies of the faith
  20 The success of Allah’s party`);
i(59, 'Showing Allah’s power in the weakening of the Jews and hypocrites [of Medina] and how divided they were, next to the unity of the believers.',
  'The surah before contrasts Allah’s party with Satan’s, and this one shows the two in a real event, in the fourth year after the move to Medina.',
  'Al-Hashr means the gathering, or banishment. Verse 2 is about a tribe made to leave Medina.',
  'It is about one event: the tribe of Banu an-Nadir broke its agreement with the Prophet and had to leave. The last three verses gather many of Allah’s names, and many people learn them by heart.', `
  1 The tribe that had to leave
  6 Sharing what they left, and the generosity of the people of Medina
  11 The hypocrites’ empty promises
  18 Looking to what you send ahead for tomorrow
  21 The Qur’an on a mountain, and Allah’s beautiful names`);
i(60, 'Warning the believers against taking those who disbelieve as their allies.',
  'The surah before tells of hypocrites who promised to help the Prophet’s enemies, and this one warns believers against secret friendship with such people.',
  'Al-Mumtahana means the one who examines, or the woman examined. Verse 10 says to examine women who come as believers from Mecca.',
  'Verse 8 is an important balance: it allows kindness and fairness to those who have not fought the Muslims or driven them out.', `
  1 Not allying with those who drove the believers out
  4 Abraham’s example
  7 Kindness to those who live in peace with the Muslims
  10 Women who come as believers, and their pledge`);
i(61, 'Encouraging the believers to support the religion.',
  'The surah before includes the pledge that believers make, and this one opens by asking them to live up to their word.',
  'As-Saff means the row, or ranks. Verse 4 describes believers standing in ranks like a solid building.',
  'It begins by asking why people say what they don’t do. In verse 6 Jesus gives news of a messenger to come after him called Ahmad.', `
  1 Matching words with actions
  5 Moses, Jesus and those who refused them
  10 A trade that saves, and helpers of Allah`);
i(62, 'Allah’s favour to this community, honoured with its Messenger, and the merit of Friday.',
  'The surah before mentions the messenger foretold by Jesus, and this one opens with his coming.',
  'Al-Jumu’a means Friday, the day of gathering. Verses 9 to 11 are about the Friday prayer.',
  'Notice how work and worship fit together: leave your trade for the prayer, then go out again and seek Allah’s bounty.', `
  1 A messenger who teaches people who had no scripture
  5 Carrying a book without living by it
  9 The Friday prayer`);
i(63, 'Showing what hypocrites are really like, and warning against them.',
  'The surah before ends with people who left the Prophet standing for the sake of trade, and this one turns to those whose faith was only words.',
  'Al-Munafiqun means the hypocrites, people who say they believe and don’t.',
  'It describes how they look and speak before what they are. The last three verses turn to the believers, with advice to give before it is too late.', `
  1 Words that don’t match hearts
  5 Their pride, and what they said about the believers
  9 Not being distracted by wealth and children`);
i(64, 'A warning about what will bring regret and loss on the Day of Resurrection.',
  'The surah before ends with a warning about wealth and children, and this one returns to it and calls them a test.',
  'At-Taghabun is the day when some people gain and others find that they have lost out. It is in verse 9.',
  'Verse 16 asks people to be mindful of Allah as far as they are able, a kind measure of what is expected.', `
  1 Creation, and knowledge of what hearts hold
  5 Earlier peoples, and the day of gain and loss
  11 Trust in hardship
  14 Family and wealth as a test`);
i(65, 'The rules of divorce, respect for their limits, and the fruits of being mindful of Allah.',
  'The surah before mentions tension within families, and this one gives the rules for when a marriage ends.',
  'At-Talaq means divorce, which is its main subject.',
  'Between the legal rules, a promise keeps returning: whoever is mindful of Allah will find a way out, ease and provision. Look for it in verses 2 to 5.', `
  1 The waiting period, and treating each other well
  6 Housing, support and care of children
  8 Towns that rebelled, and the messenger who brings light`);
i(66, 'A call to build homes on respect for Allah’s limits, and to put pleasing Him first.',
  'The surah before deals with marriages that end, and this one looks inside a marriage, the Prophet’s own.',
  'At-Tahrim means making something forbidden. Verse 1 asks the Prophet why he forbade himself something Allah had allowed.',
  'It ends with four women: the wives of Noah and Lot, Pharaoh’s wife, and Mary. Each is judged by her own faith, whoever she lived with.', `
  1 An event in the Prophet’s home
  6 Protecting your family, and sincere repentance
  9 Four women as examples`);
i(67, 'Showing the perfection of Allah’s kingship and power, to inspire awe of Him and warn of His punishment.',
  'The surah before ends with examples of who was saved and who was not, and this one opens with the One who made life and death as a test.',
  'Al-Mulk means the kingdom, or complete authority. Verse 1 says it is in Allah’s hand.',
  'Verses 3 and 4 invite you to look at the sky for a flaw, then look again. The surah ends with a question about water.', `
  1 The One who made life, death and a flawless sky
  6 Regret of those who ignored the warning
  13 Allah knows, and He provides
  16 No safety without Allah
  23 Hearing, sight, hearts and water`);
i(68, 'Allah’s own witness to the Prophet’s good character, defending him and keeping him firm.',
  'The surah before ends by asking who could bring water if it sank away, and this one tells of a garden lost in one night. The people of Mecca were calling the Prophet mad.',
  'Al-Qalam means the pen. The surah opens with an oath by it and by what is written.',
  'Verse 4 praises the Prophet’s character, and is answered by a portrait of the opposite kind of person in verses 10 to 13.', `
  1 The Prophet’s character, and that of his accuser
  17 The owners of the garden who wouldn’t share
  34 The two groups are not equal
  44 Patience, unlike the man of the fish, Jonah`);
i(69, 'Showing that the Resurrection and its judgement are true, without any doubt.',
  'The surah before ends by calling the Qur’an a reminder to the worlds, and this one describes the day it reminds them of.',
  'Al-Haqqa means the inevitable truth, a name for the Last Day. It fills the first three verses.',
  'Read verses 19 to 29 as two scenes: one person is given their record in the right hand and wants everyone to read it, and another in the left and wishes they had never seen it.', `
  1 The peoples who denied it
  13 The trumpet, and the end of the world
  19 The record in the right hand
  25 The record in the left hand
  38 The Qur’an is not a poet’s words`);
i(70, 'The state of people on the Day of Resurrection, and what they receive.',
  'The surah before describes the Last Day, and this one opens with someone asking for its punishment to come at once.',
  'Al-Ma’arij means the ways of ascent. Verse 3 calls Allah the Lord of them, and verse 4 speaks of the angels rising to Him.',
  'Verses 19 to 21 say people are anxious by nature, upset by loss and grasping with gain. The verses after them describe who is different, beginning and ending with prayer.', `
  1 A question about the punishment, and a very long day
  8 A day when no friend asks after a friend
  19 Human anxiety, and those who overcome it
  36 A warning to those who mock`);
i(71, 'How to call people to Allah, shown through the story of Noah.',
  'The surah before ends by leaving the deniers to their day, and this one tells of a people who met theirs.',
  'It is named after the prophet Noah, Nuh in Arabic. The whole surah is about him.',
  'Noah lists everything he tried: night and day, in public and in private. It is a surah about not giving up.', `
  1 Noah is sent to warn his people
  5 His report to his Lord, and his appeal to them
  21 Their refusal, and their idols
  25 The flood, and Noah’s prayer`);
i(72, 'Showing that the idolaters’ religion is false, through the jinn and how they believed after hearing the Qur’an.',
  'The surah before tells of people who refused a messenger for centuries, and this one tells of jinn who believed at once.',
  'Al-Jinn are beings created from fire, unseen by people. The surah tells how a group of them heard the Qur’an.',
  'The first 15 verses are the jinn’s own words. They heard the Qur’an once and understood, while many in Mecca had heard it for years.', `
  1 What the jinn said when they heard the Qur’an
  16 Staying on the path, and places of prayer
  20 The Prophet has no power of his own over good and harm
  25 Only Allah knows the unseen`);
i(73, 'What helps a person to carry the weight of calling others to Allah.',
  'The surah before mentions the Prophet standing to pray, and this one asks him to do so at night. It is from the early days of his mission.',
  'Al-Muzzammil means the one wrapped in his clothes. It is how Allah addresses the Prophet in verse 1.',
  'The first verses ask for long prayers at night. The last verse, much longer than the rest, makes this lighter for the sick, travellers and those with work to do.', `
  1 Night prayer, and measured recitation
  10 Patience with those who deny
  15 The example of Pharaoh
  20 Making it easier`);
i(74, 'Working hard to call those who deny, and warning them of the hereafter and with the Qur’an.',
  'It is a pair with the surah before: that one prepares the Prophet in prayer, and this one sends him out to warn.',
  'Al-Muddaththir means the one covered in a cloak. It is how Allah addresses the Prophet in verse 1.',
  'The first seven verses are among the earliest revealed. In verses 42 to 47 the people of the Fire are asked what led them there, and their answer begins with prayer and feeding the poor.', `
  1 The command to rise and warn
  8 A hard day, and a man who called the Qur’an magic
  26 The Fire and its keepers
  38 Each person held by what they earned
  49 Running from the reminder`);
i(75, 'Showing Allah’s power to raise people and gather them on the Day of Resurrection.',
  'The surah before says that people don’t fear the hereafter, and this one opens with its day.',
  'Al-Qiyama means the resurrection. The surah opens with an oath by its day.',
  'Verse 4 says Allah can put together even a person’s fingertips. Verses 16 to 19 pause to reassure the Prophet about remembering the revelation.', `
  1 People who doubt, and the day that comes
  16 A promise to preserve the Qur’an
  20 Bright faces and dark faces
  26 The moment of death
  36 People are not left without purpose`);
i(76, 'Reminding people of how they were first created and where they are going, and what Allah has prepared in Paradise for those close to Him.',
  'The surah before ends with how a person is made from a drop, and this one opens with the same beginning.',
  'Al-Insan means the human being. Verse 1 reminds people of a time when they were nothing worth mentioning.',
  'Verses 8 and 9 praise those who feed the poor, the orphan and the prisoner and want no thanks. In sound hadith, the Prophet recited this surah in the dawn prayer on Fridays.', `
  1 From nothing, to a choice
  4 The good, and why they gave
  12 Their reward in Paradise
  23 Patience, and a reminder for whoever wants it`);
i(77, 'A warning of ruin on the Day of Resurrection for those who deny.',
  'The surah before ends with mercy for some and punishment for others, and this one swears that the promise will come true.',
  'Al-Mursalat means those sent out, usually understood as the winds or the angels. The surah opens with an oath by them.',
  'One warning comes back ten times, after each new proof. Notice what comes just before it each time.', `
  1 Oaths that what is promised will happen
  16 Past peoples, creation and the earth as proof
  29 The Fire, and a day without excuses
  41 The mindful, and a last warning`);
i(78, 'Proof of Allah’s power to raise the dead, and a warning about how things end.',
  'The surah before asks what message people will believe after this one, and this surah opens with them still asking questions.',
  'An-Naba means the news. In verses 1 and 2 people are asking each other about the great news of the resurrection.',
  'It opens the last thirtieth of the Qur’an, Juz Amma, which many people learn first. The proofs in verses 6 to 16 are things around you every day.', `
  1 The great news
  6 Signs: earth, mountains, sleep, sun and rain
  17 The day of decision, and the Fire
  31 The reward of the mindful
  38 The day when all stand in rows`);
i(79, 'A reminder of Allah and the Last Day.',
  'The surah before ends with a person seeing what they sent ahead, and this one opens with the angels who take their soul.',
  'An-Nazi’at means those who pull out, usually understood as the angels who take souls. The surah opens with an oath by them.',
  'Verses 37 to 41 set two people side by side: one who preferred this life, and one who held back from their desires.', `
  1 Oaths, and trembling hearts
  15 Moses and Pharaoh
  27 The sky as proof of Allah’s power
  34 The great disaster, and two homes
  42 Questions about when the Hour will be`);
i(80, 'Reminding those who think they don’t need their Lord of the proofs of the resurrection.',
  'The surah before ends by saying that the Prophet can only warn those who are in awe of the Hour, and this one tells of a man who came to him with just that feeling.',
  'Abasa means he frowned. It is the first word of the surah.',
  'A blind man, Ibn Umm Maktum, came to learn while the Prophet was speaking with leaders of Mecca, and he frowned. The surah gently corrects him: the person who wants to learn deserves your attention.', `
  1 The blind man who came to learn
  11 The honoured Qur’an
  17 How people begin and end
  24 Food as a sign
  33 The day a person runs from their own family`);
i(81, 'The power of the Qur’an to remind souls, by describing how the universe will come apart at the resurrection.',
  'The surah before ends with bright faces and dark faces on the Last Day, and this one opens with what happens to the world.',
  'At-Takwir means wrapping up, or folding. Verse 1 describes the sun being wrapped up.',
  'Twelve scenes begin with “when”, and you wait until verse 14 for the answer. In verses 8 and 9 a baby girl buried alive is asked what she had done to be killed.', `
  1 The end of the world, and every soul knowing what it brought
  15 The angel who brought the Qur’an, and the Prophet who received it
  26 A question for those who turn away`);
i(82, 'Warning people not to be deceived, or to forget the Day of Resurrection.',
  'It is close to the surah before in subject and style, and both open with the sky and the stars coming apart.',
  'Al-Infitar means splitting apart. Verse 1 describes the sky doing so.',
  'Verse 6 asks one direct question: what has deceived you about your generous Lord?', `
  1 The end of the world
  6 A question to every person
  10 Angels who record
  13 The good, the wicked and the Day of Judgement`);
i(83, 'Warning wrongdoers who deny the Day of Resurrection, and giving the believers good news of it.',
  'The surah before mentions the angels who record deeds, and this one tells where the records are kept.',
  'Al-Mutaffifin means those who give short measure, people who cheat when they weigh and measure for others.',
  'It starts with cheating in a shop and connects it to forgetting the Day of Judgement. At the end, those who laughed at the believers are laughed at.', `
  1 People who cheat in trade
  7 The record of the wicked
  18 The record of the good
  29 Who laughs last`);
i(84, 'Reminding people that they will return to their Lord, how weak they are, and how their state keeps changing.',
  'The surah before describes the records of the good and the wicked, and this one shows them being handed over.',
  'Al-Inshiqaq means splitting open. Verse 1 describes the sky doing so.',
  'Verse 6 speaks to every person: you are working your way towards your Lord, and you will meet Him. There is a prostration at verse 21.', `
  1 The sky and the earth obey
  6 Two ways of being given your record
  16 Moving from stage to stage`);
i(85, 'Allah’s strength and complete control, His help for those close to Him and His hold on His enemies.',
  'The surah before opens with the sky splitting, and this one with the sky full of great stars. It comforted believers who were being hurt for their faith in Mecca.',
  'Al-Buruj means the great stars, or constellations. The surah opens with an oath by the sky that holds them.',
  'It tells of believers thrown into a trench of fire for their faith. Notice that even their killers are offered repentance, in verse 10.', `
  1 The people of the trench
  10 Punishment and reward
  12 Allah’s power and love
  17 Pharaoh and Thamud, and the guarded Qur’an`);
i(86, 'Allah’s power and control in creating people and bringing them back.',
  'Like the surah before, it opens with an oath by the sky and ends by speaking of the Qur’an.',
  'At-Tariq means the one that comes at night. Verse 3 explains it as a piercing star.',
  'It moves from a star in the sky to how a person begins, and from there to the day when secrets are tested.', `
  1 The night star, and a guardian over every soul
  5 How people are created
  11 The Qur’an as a decisive word`);
i(87, 'Reminding the soul of the life to come, and freeing it from attachment to this world.',
  'The surah before mentions how people are created, and this one opens by glorifying the One who creates.',
  'Al-A’la means the Most High. Verse 1 says to glorify His name.',
  'In sound hadith, the Prophet recited this surah with the next one in the Friday and Eid prayers.', `
  1 Glorifying the One who creates and guides
  6 The Prophet will be helped to remember
  9 Who takes the reminder and who avoids it
  14 Success, and the life that lasts`);
i(88, 'A reminder of the hereafter, its reward and punishment, and an invitation to look at the proofs of Allah’s power.',
  'The surah before ends by saying that the next life is better and lasts longer, and this one describes it.',
  'Al-Ghashiya means the overwhelming event, a name for the Last Day. It is in verse 1.',
  'Verses 17 to 20 invite you to look at four things a desert traveller sees: camels, sky, mountains and earth.', `
  1 Faces that are humbled
  8 Faces that are joyful
  17 Four things to look at
  21 The Prophet’s task is only to remind`);
i(89, 'How tyrants end, the wisdom behind trials, and a reminder of the hereafter.',
  'The surah before ends with people returning to Allah for their reckoning, and this one gives examples of those who forgot it.',
  'Al-Fajr means the dawn. The surah opens with an oath by it.',
  'Verses 15 and 16 correct a common mistake: wealth doesn’t prove that Allah honours you, and hardship doesn’t prove that He has humiliated you.', `
  1 Oaths by dawn and night
  6 Aad, Thamud and Pharaoh
  15 Wrong ideas about wealth, and neglecting orphans
  21 Regret on the Last Day
  27 The soul at peace`);
i(90, 'People’s need and struggle, and the ways to be saved.',
  'The surah before blames people who don’t honour orphans or feed the poor, and this one says that doing so is the steep path.',
  'Al-Balad means the city, which is Mecca. The surah opens with an oath by it.',
  'Doing good is compared to a steep climb. Verses 13 to 17 say what the climb is: freeing a slave, feeding people in hunger, and faith with patience and mercy.', `
  1 People are created into struggle
  5 Eyes, a tongue and two paths
  11 The steep path
  19 Those who refuse`);
i(91, 'Stressing, with the longest oath in the Qur’an, the importance of purifying the soul by obedience, and the loss of corrupting it by sin.',
  'The surah before mentions two paths, and this one says that the soul knows them both.',
  'Ash-Shams means the sun. The surah opens with an oath by it and its brightness.',
  'The oaths come in pairs: sun and moon, day and night, sky and earth. They lead up to the soul, and to verses 9 and 10, the point of them all.', `
  1 Oaths, and the soul that can go either way
  11 Thamud and the she-camel`);
i(92, 'How people differ in faith and in giving, and what becomes of each group.',
  'The surah before speaks of a soul purified or corrupted, and this one shows how giving and holding back lead there.',
  'Al-Layl means the night. The surah opens with an oath by it as it covers.',
  'Two paths are described in matching words: give and it becomes easy, hold back and it becomes hard.', `
  1 Oaths by night and day: people’s efforts differ
  5 The path to ease and the path to hardship
  12 Guidance and warning
  17 The one who gives only for Allah`);
i(93, 'Allah’s care for His Prophet from beginning to end.',
  'The surah before swears by the night, and this one by the bright morning.',
  'Ad-Duha means the bright morning. The surah opens with an oath by it.',
  'It came after a pause in revelation that had worried the Prophet. Three past kindnesses, in verses 6 to 8, are matched by three duties to others, in verses 9 to 11.', `
  1 Comfort for the Prophet
  6 Allah’s care for him in the past
  9 Caring for others in turn`);
i(94, 'The favour to the Prophet of inner gifts made complete.',
  'It carries on from the surah before, and the two are often read together as one message of comfort.',
  'Ash-Sharh means opening up, here opening the Prophet’s heart. It is in verse 1.',
  'Verses 5 and 6 say almost the same thing twice, that ease comes with hardship. It follows on closely from surah 93.', `
  1 An open heart, a lighter burden and a raised name
  5 Ease alongside hardship
  7 Turning to Allah after work`);
i(95, 'Allah’s favour to people in giving them a sound nature and form, and the perfection of the final message.',
  'The surah before speaks of the best of people, the Prophet, and this one speaks of the best form given to all people.',
  'At-Tin means the fig. The surah opens with an oath by the fig and the olive.',
  'The oaths are often linked to places of revelation: Jerusalem’s land, Mount Sinai and Mecca.', `
  1 Oaths by the fig, the olive, Sinai and Mecca
  4 People made in the best form, who can fall or rise
  7 Allah is the most just of judges`);
i(96, 'People between being guided by revelation and going astray through pride and ignorance.',
  'The surah before says that people were made in the best form, and this one says what they were made from and what raises them up: knowledge.',
  'Al-Alaq means the clinging clot, an early stage in the womb. It is in verse 2.',
  'Its first five verses are known as the first revealed to the Prophet, and they begin with the command to read. There is a prostration at verse 19.', `
  1 The first command, to read
  6 People who think they need no one
  9 The man who tried to stop a servant praying`);
i(97, 'The merit of the Night of Decree.',
  'The surah before holds the first words revealed, and this one tells of the night when revelation came down.',
  'Al-Qadr means decree, or honour. It is the night when the Qur’an was sent down.',
  'Verse 3 says that this one night is better than a thousand months. Muslims look for it in the last ten nights of Ramadan.', `
  1 The night the Qur’an was sent down
  4 Angels, and peace until dawn`);
i(98, 'The completeness and clarity of Muhammad’s message.',
  'The surah before tells of the night the Qur’an came, and this one tells why it was needed.',
  'Al-Bayyina means the clear proof. Verse 1 names it, and verse 2 explains it as a messenger reciting pure pages.',
  'Verse 5 sums up what everyone was asked to do: worship Allah sincerely, pray and give charity.', `
  1 The clear proof, and what was asked of people
  6 The two ends`);
i(99, 'A reminder of the terrors of the Resurrection and how exact its reckoning is.',
  'The surah before ends with the reward of two groups, and this one describes the day they receive it.',
  'Az-Zalzala means the earthquake. It is in verse 1.',
  'The last two verses measure deeds by the weight of an atom, good and bad. They are easy to learn, as the two are nearly the same.', `
  1 The earth shakes and tells its news
  6 People see their deeds`);
i(100, 'Warning people against ingratitude and greed by reminding them of the hereafter.',
  'The surah before says that every deed will be seen, and this one shows the greed that makes people forget it.',
  'Al-Adiyat means the runners, usually understood as charging horses. The surah opens with an oath by them.',
  'You can hear the horses in the first five short verses. Then the subject changes suddenly to the person, who is ungrateful to their Lord.', `
  1 The charging horses
  6 People’s ingratitude and love of wealth
  9 The day when what is in hearts comes out`);
i(101, 'Striking hearts so that they feel the terror of the Resurrection, and people’s state when they are weighed.',
  'The surah before ends with graves being opened, and this one describes that day.',
  'Al-Qari’a means the striking disaster, a name for the Last Day. It fills the first three verses.',
  'Two pictures show the day: people like scattered moths, and mountains like fluffed wool.', `
  1 The striking event
  6 Heavy scales and light scales`);
i(102, 'Reminding those who compete for more, distracted by this world, of the grave and the reckoning.',
  'The surah before ends with scales that are heavy or light, and this one tells what keeps people from filling them.',
  'At-Takathur means competing to have more. It is in verse 1.',
  'It ends with a question everyone will be asked, about the pleasures they enjoyed.', `
  1 Competing until the grave
  3 What people will come to know`);
i(103, 'What saves people from loss.',
  'The surah before tells of people who waste their lives competing, and this one tells how not to lose yours.',
  'Al-Asr means time, or the late afternoon. The surah opens with an oath by it.',
  'Three short verses: all people are in loss, except those with four things. They are faith, good deeds, and urging each other to truth and to patience.', `
  1 The loss people are in
  3 Four things that save them`);
i(104, 'A warning against mocking the believers out of pride in great wealth.',
  'The surah before says that people are in loss, and this one gives an example of someone who is.',
  'Al-Humaza means the one who finds fault with people and mocks them. It is in verse 1.',
  'Verse 3 gives the mistake behind the mockery: thinking that money will make you live for ever.', `
  1 The person who mocks and counts their money
  4 The crushing Fire`);
i(105, 'Allah’s power, and how He struck those who plotted against His Sacred House.',
  'The surah before describes a man who trusted in his wealth, and this one an army that trusted in its strength.',
  'Al-Fil means the elephant. An army that had one marched on the Kaaba.',
  'It is about Abraha, a ruler of Yemen, whose attack is remembered as happening around the year the Prophet was born. The surah is one long question and its answer.', `
  1 What happened to the army of the elephant
  3 Birds, and stones of baked clay`);
i(106, 'Allah’s blessings on Quraysh, and what they owe Him.',
  'It is closely tied to the surah before, which tells how the city of Quraysh was saved.',
  'It is named after Quraysh, the Prophet’s tribe, who looked after the Kaaba.',
  'It reads well after surah 105: the House was protected, so its people could trade safely in winter and summer. They should worship its Lord.', `
  1 The winter and summer journeys
  3 A call to worship the Lord of the House`);
i(107, 'What people who deny the judgement are like.',
  'The surah before reminds Quraysh that Allah fed them, and this one blames those who don’t feed others.',
  'Al-Ma’un means small everyday kindnesses, such as lending things to a neighbour. It is the last word of the surah.',
  'It links belief with behaviour. Denying the judgement shows in how someone treats an orphan, and praying for show goes with refusing small favours.', `
  1 Pushing away the orphan
  4 Praying to be seen`);
i(108, 'Allah’s gift of abundant good to His Prophet, and His defence of him.',
  'The surah before describes a person who holds back even small things, and this one a Lord who gives abundantly. The Prophet’s enemies in Mecca had mocked him for having no son who lived.',
  'Al-Kawthar means abundance. In sound hadith it is also a river in Paradise given to the Prophet.',
  'This is the shortest surah: a gift, a response and a promise, one in each verse.', `
  1 The gift of abundance
  2 Prayer and sacrifice for Allah
  3 What becomes of the Prophet’s enemy`);
i(109, 'Having nothing to do with disbelief or its people’s worship.',
  'The surah before tells the Prophet to pray to his Lord alone, and this one has him say so openly. It is said that leaders of Mecca had offered to take turns, worshipping his God if he would worship theirs.',
  'Al-Kafirun means those who disbelieve. Verse 1 speaks to them.',
  'It draws a clear line between two ways of worship without a word of abuse. In verses 2 to 5, look closely at the small differences between lines that sound alike.', `
  1 Two ways of worship that don’t mix
  6 Each to their own religion`);
i(110, 'Good news for the Prophet of victory, and of his mission coming to its end.',
  'The surah before separates two religions, and this one shows people entering Allah’s religion in crowds.',
  'An-Nasr means the help, or victory. It is in verse 1.',
  'It is among the last revealed. The answer to success is praise and asking forgiveness. Ibn Abbas understood it as a sign that the Prophet’s life was near its end.', `
  1 Victory, and people entering Islam in crowds
  3 Praise and asking forgiveness`);
i(111, 'The loss of Abu Lahab and his wife.',
  'The surah before tells of victory for the Prophet, and this one tells of loss for a man who fought him. He had cursed the Prophet when he first called his people together.',
  'Al-Masad means twisted palm fibre. It is the last word of the surah.',
  'Abu Lahab was the Prophet’s own uncle and one of his fiercest opponents. Neither family nor wealth helped him.', `
  1 Abu Lahab, whose wealth didn’t help him
  4 His wife, who joined him`);
i(112, 'Allah alone is God and perfect, far above having a child, a parent or an equal.',
  'The surah before names someone who fought against belief in one God, and this one states that belief.',
  'Al-Ikhlas means sincerity, or purity, because it sets out pure belief in one God. The word itself isn’t in the surah.',
  'It answers the question of who Allah is in four short lines. In sound hadith, the Prophet said it equals a third of the Qur’an.', `
  1 Allah’s oneness
  3 What Allah is far above`);
i(113, 'Urging people to seek Allah’s protection from evils.',
  'The surah before says who Allah is, and this one teaches people to turn to Him for safety.',
  'Al-Falaq means the daybreak. Verse 1 asks for refuge with its Lord.',
  'This surah and the next are called the two surahs of refuge. This one asks for protection from harm that comes from outside.', `
  1 Refuge with the Lord of daybreak, from the evil of what He created
  3 From darkness, magic and envy`);
i(114, 'Urging people to seek refuge with Allah from the evil of Satan and his whispering.',
  'It is a pair with the surah before, and closes the Qur’an with a prayer, just as Al-Fatiha opens it.',
  'An-Nas means the people, or mankind. The word comes at the end of five of its six verses.',
  'Allah is named in three ways, as Lord, King and God of people, against one evil: the whisper inside. It is the last surah in the written Qur’an.', `
  1 Refuge with the Lord, King and God of people
  4 From the one who whispers and slips away`);

/* What is said about where a surah was revealed. The list of surahs names one place for each, from Tanzil. */
const when = (s, place) => {
  const other = p => p === 'Mecca' ? 'before the Prophet moved to Medina in 622' : 'after the Prophet moved there in 622';
  if (MIXED.includes(s)) return 'Most scholars say that part of it was revealed in the Mecca years and part in the Medina years.';
  if (DIFFER.includes(s)) return 'Scholars differ on whether it was revealed in the Mecca years or, after the Prophet moved in 622, in the Medina years.';
  const p = MOST[s] || place;
  return `${MOST[s] ? 'Most scholars say it was revealed' : 'Revealed'} in the ${p} years, ${other(p)}.${MOST[s] && p !== place ? ` The list of surahs here follows another view, that it was in the ${place} years.` : ''}`;
};
AL.intros = { all, when, MOST, DIFFER, MIXED };
})(window.AL = window.AL || {});
