"""Makes js/quran/topics.js, the verses for each topic, from Quranpedia.net's published index.
Get https://quranpedia.net/dumps/topics-index.json.gz, then: python3 tools/quran/topics.py topics-index.json.gz

Which verses belong to a topic is Quranpedia's choice. Ours, and not checked by a scholar: which of its topics to show, how they are joined and grouped,
and the English names. Each line is: English name | words to find it by | Quranpedia's topic numbers, the first one giving the Arabic name.
A topic brings its subtopics with it. 264-265-1672 is topic 264 without its subtopics 265 and 1672, and 355-0 is topic 355 with none of them.
OUT lists references left out because the verse isn't about the topic (mostly slips in the index), as topic number:verse."""
import gzip, json, os, re, sys

GROUPS = {
'Marriage and family': '''
Marriage | wedding spouse nikah mahr dowry | 264-265-1672 2105 2097 2107 2446 4629
Husbands and wives | spouse family rights love | 2024-3615-3848-5067 1245 1246 2020 2133 2138 2326 1050 2033 5615
Divorce | separation talaq iddah waiting period | 1240 1243 1254 1306 1223 4927 4931 1249
Parents | mother father | 2144 2145 4077 5279 2772
Children | sons daughters babies nursing | 1281 1282 1289 1622 2888 2063 3989
Orphans | adoption guardians | 524 530
Relatives | family kin ties of kinship | 199-3816-1580-1249-5553 525 2056
Inheritance and wills | death money estate bequest | 2054 2061 2065 2074 2080 2081 2653 988 1320
Women | rights girls | 262-357-3742-3743-4095-5247-263-2026-1226-1628
Modesty and privacy | hijab dress clothing visiting homes permission | 4609 4617 2109-2110''',
'Worship': '''
Prayer | salah salat mosque | 318-5003-873-2064-4654-1018-719
Washing and purity | wudu ablution tayammum clean | 1219 2452 2173 1225 1223 5704
Zakat | charity alms giving | 317 323
Charity and giving | sadaqah poor generosity spending | 1094-1095-3409 1085 1086 1451 1457 1480 1498 1501 27 1199
Fasting and Ramadan | sawm fast | 990-1096-1097-2255-2611-2629-5497
Hajj | pilgrimage mecca umrah kaaba | 875-3338-3318
Supplication (duʿāʾ) | dua asking praying prayers | 726-5183-3505-4168
Remembering Allah (dhikr) | zikr | 659-3979-4388-5122-5834-2862
Reciting the Qur’an | reading listening tilawah | 2487-3210-3254-5283
Mosques | masjid | 838-1041-1070-3336-4164''',
'Character': '''
Patience | sabr hardship steadfast | 331
Gratitude | thanks shukr thankful | 368 367
Forgiving others | pardon forgiveness | 634 1942 1307 1869 628
Truthfulness | honesty truth lying | 307-598-3766-5571-308-2239
Trust and keeping promises | honesty amanah covenant | 975-3719-4742-4737-5014 296
Humility and arrogance | pride proud modest | 3954 247
Justice and fairness | court witness judge equal | 1541-3322
Gossip, suspicion and mockery | backbiting rumours slander | 2357 5356 5346 2095 2300 4593 1150
Envy | jealousy hasad | 627-5308
Making peace between people | reconcile quarrel | 1228
Encouraging good, discouraging wrong | enjoining community | 1818
Greetings | salam peace hello | 2234''',
'Money and daily life': '''
Trade and honest dealing | business work buying selling measure | 98-99-5054-5572 2921 1542
Interest (ribā) | usury loans money | 1508
Debts and lending | loan borrow owe | 1328 1545 1544 1560 2069 1331
Food and drink | halal haram meat eating | 932-2585-5099-5662-2687-5768 947 2862
Alcohol and gambling | wine drinking khamr | 1191 2616 2622
Wasting and overspending | extravagance money | 2894 2956 4083 2045 4081
Helping the poor | poverty hungry needy | 1482-1483-5049-4626-2052 531 4489
Oaths | promises swearing | 1230-2803-3329 1229''',
'Hope and hardship': '''
Trials and loss | tests suffering calamity grief | 698-3174-5645-4946-1360-5287 864 1562
Sadness and fear | worry anxiety grief | 285-1970 288
Not losing hope | despair hopelessness depression | 3583 3941
Trusting Allah | tawakkul reliance | 1859
Repentance | tawbah sin sorry | 277-2505
Asking for forgiveness | istighfar sin | 1632 1118 1568 281
Allah’s mercy | rahma compassion | 1026 461-462-4591-618-5825
Illness | sick health disability | 77-78''',
'Belief': '''
The oneness of Allah | tawhid god monotheism | 775
Knowledge | learning study scholars | 143-1758-1594-3780-4846-2731-752
Being mindful of Allah (taqwā) | piety god-fearing | 312-4725-1278-1531
No compulsion in belief | freedom religion choice | 1404
Angels | gabriel | 250
Jinn | spirits | 219-2842
Satan | devil iblis shaytan whispering | 603-4406
Death | dying soul | 856-957-857
The Last Hour | day of judgement resurrection end | 2380
The reckoning | judgement deeds scales | 1128-2821 2937 4418
Paradise | heaven garden jannah | 171-257-256-2836
Hell | fire punishment jahannam | 108-3678''',
'Life and creation': '''
The value of life | murder killing suicide | 355-0 2123 2257 2265 984 2501
Creation of people | human beings birth womb | 204
The heavens and the earth | sky world universe | 88-0 905 2987 3808 4404
Sun, moon and stars | sky night | 1425-3706-4157-4800-5741-1426 2831 2990
Water and rain | clouds sea | 129-3863-5290-5747
Winds | weather | 899''',
'Prophets': '''
Adam | prophet first man | 226
Noah (Nūḥ) | nuh ark flood prophet | 1664
Abraham (Ibrāhīm) | ibrahim prophet | 696
Joseph (Yūsuf) | yusuf prophet | 3703
Moses (Mūsā) | musa pharaoh prophet | 371
David (Dāwūd) | dawud goliath prophet | 1370
Solomon (Sulaymān) | sulayman sheba ant prophet | 2394
Job (Ayyūb) | ayyub prophet | 2391
Jonah (Yūnus) | yunus whale fish prophet | 2396
Jesus (ʿĪsā) | isa messiah christ prophet | 548
Muhammad | prophet messenger seerah | 165-0 584 596 615 797 848 1658 1939 2223 2435 3164 3387 3438 4059 4368 4995 5301 5320 5324 5412 5692 5840''',
'Other people and stories': '''
Mary (Maryam) | maryam mother jesus | 1668
Luqman | advice son wisdom | 4901
The People of the Cave | sleepers kahf | 4148
Dhul-Qarnayn | gog magog | 4234''',
}
FIRST = ['Marriage', 'Divorce', 'Parents', 'Prayer', 'Patience', 'Trade and honest dealing', 'Not losing hope', 'Repentance']
OUT = {'875:2:169', '1074:2:193', '556:2:87', '1227:2:223', '3398:9:49', '4327:20:15', '367:93:1',
       '1562:2:284', '1562:3:129', '1562:5:18', '1562:5:40', '1562:17:54', '1562:29:21'}

def main(src):
    raw = json.loads(gzip.open(src).read()); by = {x['id']: x for x in raw['data']}; kids = {}
    for x in raw['data']: kids.setdefault(x['parent_id'], []).append(x['id'])
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    surahs = json.loads(re.search(r'"surahs":(\[.*?\])', open(os.path.join(root, 'js/quran/index.js'), encoding='utf8').read()).group(1))
    size = [x['n'] for x in surahs]; out, bad = [], set(OUT)
    for g, lines in GROUPS.items():
        for line in lines.strip().split('\n'):
            en, also, nums = [x.strip() for x in line.split('|')]; ids, no = [], set()
            for t in nums.split():
                n, *skip = map(int, t.split('-')); no |= set(skip); ids += [n] + ([] if skip == [0] else kids.get(n, []))
            at = set()
            for i in ids:
                if i in no: continue
                for r in filter(None, (by[i]['ayahs'] or '').split(',')):
                    s, a = r.split(':'); lo, hi = (list(map(int, a.split('-'))) * 2)[:2]
                    for v in range(lo, hi + 1):
                        if f'{i}:{s}:{v}' in OUT: bad.discard(f'{i}:{s}:{v}'); continue
                        assert 1 <= v <= size[int(s) - 1], (i, r); at.add((int(s), v))
            runs = []
            for s, v in sorted(at):
                if runs and runs[-1][0] == s and runs[-1][2] == v - 1: runs[-1][2] = v
                else: runs.append([s, v, v])
            ar = re.sub(r'\s*\[.*?\]', '', by[ids[0]]['name']).strip()
            out.append({'id': ids[0], 'g': g, 'en': en, 'also': also, 'ar': ar, 'v': ','.join(f'{s}:{a}' + (f'-{b}' if b > a else '') for s, a, b in runs)})
    assert not bad, f'not in the index any more: {bad}'; assert len({x['id'] for x in out}) == len(out)
    names = {x['en']: x['id'] for x in out}
    data = {'version': raw['license']['version'], 'groups': list(GROUPS), 'first': [names[n] for n in FIRST], 'list': out}
    with open(os.path.join(root, 'js/quran/topics.js'), 'w', encoding='utf8') as f:
        f.write(f'''/* Which verses belong to each topic: Quranpedia.net (https://quranpedia.net/), version {data['version']}, part of its topics index. Free to use in apps;
   anyone sharing this data must name Quranpedia.net, link to it and give this version. The English names ("en", "also") and groups were made for this app.
   Made by tools/quran/topics.py; see QURAN-SOURCES.md. Do not edit by hand. */
window.AL_QURAN.topics={json.dumps(data, ensure_ascii=False, separators=(',', ':'))};
''')
    print(len(out), 'topics,', sum(len(x['v'].split(',')) for x in out), 'references')

main(sys.argv[1])
