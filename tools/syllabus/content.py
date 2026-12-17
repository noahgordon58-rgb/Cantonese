# Syllabus content. Item tuple: (hanzi, jyutping, english, note, check_reason_or_None, extras_dict_optional)
# extras keys: casual (common relaxed HK pronunciation), lit (literal meaning), type (phrase|word|pattern|particle), try_on_her (bool),
#   focus (the headword an item teaches; used for frequency coverage)
#
# Tier sizes (17 Dec 2026, approved by Noah): each tier is a step on a word-frequency ladder.
# words_total = cumulative headwords by the end of the tier; plan_items = items planned for the
# tier (new words + set phrases + patterns). The app's tier bar counts against plan_items so that
# adding content never makes a bar drop. Coverage = share of running words in everyday spontaneous
# Hong Kong conversation; Copper/Bronze measured on HKCanCor, Silver partly, Gold/Platinum estimated.

TIERS = [
    {"id": "copper", "name": "Copper", "words_total": 400, "new_words": 400, "new_phrases": 250, "new_patterns": 15, "plan_items": 665, "coverage": "about 80%", "coverage_basis": "measured on HKCanCor", "cefr_loose": "pre-A1 to A1",
     "can_do": "Get through a day at home and a family meal: greet, thank, apologise, say how you feel, ask anything, link ideas, use the core sentence particles and counting words, handle numbers and times."},
    {"id": "bronze", "name": "Bronze", "words_total": 1200, "new_words": 800, "new_phrases": 400, "new_patterns": 25, "plan_items": 1225, "coverage": "about 88%", "coverage_basis": "measured on HKCanCor", "cefr_loose": "A1 to A2",
     "can_do": "Run routine life in Cantonese: home routines and chores, saying what happened, making plans, ordering at a cha chaan teng or yum cha, getting around and shopping in Hong Kong, phone calls, and the words for clothes, the body and free time."},
    {"id": "silver", "name": "Silver", "words_total": 2500, "new_words": 1300, "new_phrases": 600, "new_patterns": 35, "plan_items": 1935, "coverage": "about 93 to 95%", "coverage_basis": "partly measured, partly estimated", "cefr_loose": "A2 to B1",
     "can_do": "Follow most everyday family conversation, describe people, see a doctor, take part in festivals and wedding customs, invite and decline politely, give simple opinions and tell a short story about your day."},
    {"id": "gold", "name": "Gold", "words_total": 5000, "new_words": 2500, "new_phrases": 800, "new_patterns": 40, "plan_items": 3340, "coverage": "about 97%", "coverage_basis": "estimate", "cefr_loose": "B1 to B2",
     "can_do": "Hold real conversations: comfort and apologise properly, banter, handle Hong Kong admin and work, follow TV with support, report what others said, understand common slang."},
    {"id": "platinum", "name": "Platinum", "words_total": 9000, "new_words": 4000, "new_phrases": 1000, "new_patterns": 35, "plan_items": 5035, "coverage": "about 98%", "coverage_basis": "estimate (English research, HSK, no Cantonese study exists)", "cefr_loose": "B2 and above",
     "can_do": "Keep up with fast group conversation at family dinners, argue a point, get jokes and wordplay, and speak at formal occasions such as a wedding toast."},
]

TOPICS = []

def topic(tid, tier, title, status, can_do, scenario, items, culture=None, seasonal=None, dialogues=None, tone_pairs=None, extra_notes=None, **extra):
    TOPICS.append(dict(id=tid, tier=tier, title=title, status=status, can_do=can_do, scenario=scenario,
                       items=items, culture_notes=culture or [], seasonal=seasonal, dialogues=dialogues or [],
                       tone_pairs=tone_pairs or [], notes=extra_notes or [], **extra))

PC = "Particle choice and tone vary between speakers; she should say it the way she would."

# ---------------- COPPER ----------------
topic("t01", "copper", "Greetings and 'have you eaten?'", "detailed",
 ["Greet her, her parents and relatives at any time of day",
  "Ask 'have you eaten?' and answer it, the way Hong Kong families actually greet",
  "Say thank you correctly (唔該 versus 多謝) and say sorry",
  "Say goodbye, good night and 'I'm home' naturally"],
 "Arrive at her parents' home, greet everyone, answer 'have you eaten?', and leave politely at the end of the evening.",
 [
  ("早晨", "zou2 san4", "Good morning", "Used until roughly late morning. The reply is simply 早晨 back.", None, {"lit": "early morning", "try_on_her": True}),
  ("你好", "nei5 hou2", "Hello", "Polite or first-meeting hello. Family and friends rarely say it to each other; in casual speech 'hi' in English is common.", None, {"casual": "lei5 hou2"}),
  ("你哋好", "nei5 dei6 hou2", "Hello (to a group)", "For greeting several people at once, e.g. arriving at her family's home.", "Check this is what she'd say walking into her family's home, or whether she'd greet each person by title instead.", {"casual": "lei5 dei6 hou2"}),
  ("哈囉", "haa1 lou3", "Hi / hello (casual)", "English loan, very common in Hong Kong among friends.", "Tone of the second syllable varies (lou3 / lou2 / lou4); record how she says it.", {"type": "word"}),
  ("食咗飯未呀？", "sik6 zo2 faan6 mei6 aa3", "Have you eaten yet?", "A greeting more than a question, especially from elders around mealtimes. Answer it rather than explaining what you ate.", None, {"lit": "eat-already-rice-not.yet?", "try_on_her": True}),
  ("你食咗飯未呀？", "nei5 sik6 zo2 faan6 mei6 aa3", "Have you eaten yet? (with 'you')", "Same greeting with the subject said out loud.", None, {"casual": "lei5 sik6 zo2 faan6 mei6 aa3"}),
  ("食咗喇。", "sik6 zo2 laa3", "I've eaten.", "喇 marks a change: it's done now.", None, {"try_on_her": True}),
  ("未呀。", "mei6 aa3", "Not yet.", "The short natural reply.", None, {}),
  ("仲未食。", "zung6 mei6 sik6", "I haven't eaten yet.", "Slightly fuller 'not yet'.", None, {"lit": "still not-yet eat"}),
  ("食咗咩呀？", "sik6 zo2 me1 aa3", "What did you eat?", "The natural follow-up between partners or close family.", None, {}),
  ("一齊食飯啦。", "jat1 cai4 sik6 faan6 laa1", "Let's eat together.", "啦 makes it a friendly suggestion.", None, {}),
  ("食飯喇！", "sik6 faan6 laa3", "Food's ready! / Time to eat!", "Called out when dinner is served.", None, {"try_on_her": True}),
  ("點呀？", "dim2 aa3", "How's it going?", "Everyday 'how are you'.", None, {}),
  ("你好嗎？", "nei5 hou2 maa3", "How are you?", "Textbook form. Understood everywhere but sounds formal between people who know each other; prefer 點呀 or 最近點呀.", None, {"casual": "lei5 hou2 maa3"}),
  ("最近點呀？", "zeoi3 gan6 dim2 aa3", "How have you been lately?", "For relatives you haven't seen for a while.", None, {}),
  ("幾好呀。", "gei2 hou2 aa3", "Pretty good.", "Standard positive reply.", None, {}),
  ("麻麻哋。", "maa4 maa4 dei2", "So-so.", "", "Many speakers say maa4 maa2 dei2; record her version.", {}),
  ("都係咁啦。", "dou1 hai6 gam2 laa1", "Same as ever.", "Relaxed, very common reply.", None, {}),
  ("你呢？", "nei5 ne1", "And you?", "Bounce the question back.", None, {"casual": "lei5 le1"}),
  ("好耐冇見。", "hou2 noi6 mou5 gin3", "Long time no see.", "", None, {"casual": "hou2 loi6 mou5 gin3"}),
  ("多謝。", "do1 ze6", "Thank you (for a gift or a favour).", "Use for gifts, compliments, kindness. Not for small services.", None, {}),
  ("唔該。", "m4 goi1", "Thanks (for a service) / Excuse me / Please", "For someone passing you something, holding a door, serving you. Also 'excuse me' to get past and 'please' before a request.", None, {"try_on_her": True}),
  ("唔使客氣。", "m4 sai2 haak3 hei3", "You're welcome.", "Reply to 多謝.", None, {"lit": "no need to be polite"}),
  ("唔使唔該。", "m4 sai2 m4 goi1", "No need to thank me.", "Reply to 唔該.", None, {}),
  ("對唔住。", "deoi3 m4 zyu6", "Sorry.", "A real apology.", None, {}),
  ("唔好意思。", "m4 hou2 ji3 si3", "Sorry / Excuse me (light)", "Bumping into someone, being a bit late, interrupting.", None, {}),
  ("唔緊要。", "m4 gan2 jiu3", "It's fine / No worries.", "Reply to an apology.", None, {}),
  ("伯父", "baak3 fu2", "Uncle (respectful address for a partner's father)", "Commonly used for a girlfriend's or friend's father.", "Check what she wants you to call her father now, and after the wedding.", {"type": "word"}),
  ("伯母", "baak3 mou5", "Auntie (respectful address for a partner's mother)", "Commonly used for a girlfriend's or friend's mother.", "Check what she wants you to call her mother now, and after the wedding.", {"type": "word"}),
  ("我返嚟喇！", "ngo5 faan1 lei4 laa3", "I'm home!", "Called out as you come through the door.", None, {"casual": "o5 faan1 lai4 laa3", "try_on_her": True}),
  ("返嚟喇？", "faan1 lei4 laa4", "You're back?", "The usual response to someone arriving home.", "Check the particle and intonation she uses for this.", {"casual": "faan1 lai4 laa4"}),
  ("我走先喇。", "ngo5 zau2 sin1 laa3", "I'm heading off now.", "Polite way to leave a gathering.", None, {"casual": "o5 zau2 sin1 laa3", "lit": "I leave first"}),
  ("拜拜！", "baai1 baai3", "Bye!", "English loan; the everyday goodbye.", None, {}),
  ("聽日見。", "ting1 jat6 gin3", "See you tomorrow.", "", None, {}),
  ("遲啲見。", "ci4 di1 gin3", "See you later / See you soon.", "", None, {}),
  ("慢慢行。", "maan6 maan2 haang4", "Take care (said to someone leaving)", "What the host says as you leave. Note the second 慢 rises to maan2.", None, {"lit": "walk slowly"}),
  ("小心啲呀。", "siu2 sam1 di1 aa3", "Be careful / Take care.", "", None, {}),
  ("早唞。", "zou2 tau2", "Good night.", "Said before bed.", None, {"lit": "rest early", "try_on_her": True}),
  ("晚安。", "maan5 on1", "Good night.", "Also common, especially in messages.", None, {}),
 ],
 culture=[
  {"text": "'Have you eaten?' (食咗飯未呀？) works as a greeting. Elders in particular use it as a way of showing care; a short answer is expected, not a menu.", "needs_her_approval": True},
  {"text": "唔該 versus 多謝: 唔該 thanks someone for a service or small action; 多謝 thanks someone for a gift, a compliment or a real favour. Getting this right is noticed.", "needs_her_approval": True},
  {"text": "Before a family meal, younger people often invite each elder to start eating by title (e.g. '伯父食飯'). Check whether her family does this.", "needs_her_approval": True},
 ],
 dialogues=[
  {"id": "t01-d1", "title": "Coming home", "lines": [
    {"speaker": "Noah", "item": "t01-030"}, {"speaker": "Her", "item": "t01-031"},
    {"speaker": "Her", "item": "t01-005"}, {"speaker": "Noah", "item": "t01-008"},
    {"speaker": "Her", "item": "t01-012"}]},
  {"id": "t01-d2", "title": "Arriving at her parents'", "lines": [
    {"speaker": "Noah", "item": "t01-003"}, {"speaker": "Her mum", "item": "t01-006"},
    {"speaker": "Noah", "item": "t01-007"}, {"speaker": "Her mum", "item": "t01-013"},
    {"speaker": "Noah", "item": "t01-016"}]},
  {"id": "t01-d3", "title": "Leaving at the end of the night", "lines": [
    {"speaker": "Noah", "item": "t01-032"}, {"speaker": "Her mum", "item": "t01-036"},
    {"speaker": "Her dad", "item": "t01-037"}, {"speaker": "Noah", "item": "t01-033"}]},
 ],
 tone_pairs=[
  {"a": ["飯", "faan6", "rice / meal"], "b": ["返", "faan1", "return"], "why": "Both appear in this topic: 食飯 versus 返嚟."},
  {"a": ["食", "sik6", "eat"], "b": ["色", "sik1", "colour"], "why": "Same syllable, tone 6 versus tone 1."},
  {"a": ["早", "zou2", "early"], "b": ["做", "zou6", "do"], "why": "早晨 versus 做嘢."},
  {"a": ["好", "hou2", "good"], "b": ["號", "hou6", "number"], "why": "Rising versus low level."},
  {"a": ["詩 si1 / 史 si2 / 試 si3", "時 si4 / 市 si5 / 是 si6", "the six tones on one syllable"], "b": None, "why": "Classic set for hearing all six tones; record once, slowly and clearly."},
 ],
 extra_notes=["Relaxed Hong Kong pronunciation is shown in 'casual' where it differs: initial n often becomes l (你 nei5 to lei5) and initial ng is often dropped (我 ngo5 to o5). Teach both: hear the casual form, know the standard one."])

topic("t02", "copper", "Keeping a conversation going", "detailed",
 ["Say yes and no in the natural Cantonese way",
  "Ask her to repeat, slow down or explain",
  "Ask how to say something in Cantonese",
  "Buy thinking time without switching to English"],
 "She talks to you only in Cantonese for five minutes; you keep it going using repair phrases instead of English.",
 [
  ("係呀。", "hai6 aa3", "Yes, that's right.", "Cantonese often answers by repeating the verb; 係 is for 'is it the case'.", None, {}),
  ("唔係。", "m4 hai6", "No, it isn't.", "", None, {}),
  ("係咪呀？", "hai6 mai6 aa3", "Is that right? / Isn't it?", "Very common tag question.", None, {}),
  ("好呀。", "hou2 aa3", "Sure / OK (accepting)", "Accepting an offer or suggestion.", None, {"try_on_her": True}),
  ("得唔得呀？", "dak1 m4 dak1 aa3", "Is that OK? / Can I?", "", None, {}),
  ("得。", "dak1", "OK / Can do.", "", None, {"type": "word"}),
  ("唔得。", "m4 dak1", "No / Can't / Not OK.", "", None, {}),
  ("有。 / 冇。", "jau5 / mou5", "Have (there is) / Don't have (there isn't)", "Answer to 有冇...? questions.", None, {"type": "word"}),
  ("我唔明。", "ngo5 m4 ming4", "I don't understand.", "", None, {"casual": "o5 m4 ming4"}),
  ("我明喇。", "ngo5 ming4 laa3", "Got it now.", "", None, {"casual": "o5 ming4 laa3"}),
  ("咩話？", "me1 waa2", "What? / Pardon?", "Fine with her; can sound brusque to strangers.", None, {}),
  ("可唔可以講多次呀？", "ho2 m4 ho2 ji5 gong2 do1 ci3 aa3", "Could you say that again?", "", None, {"try_on_her": True}),
  ("唔該講慢啲。", "m4 goi1 gong2 maan6 di1", "Please speak a bit slower.", "", None, {}),
  ("……廣東話點講呀？", "... gwong2 dung1 waa2 dim2 gong2 aa3", "How do you say ... in Cantonese?", "Put the English word in front.", None, {"type": "pattern", "try_on_her": True}),
  ("呢個點讀呀？", "ni1 go3 dim2 duk6 aa3", "How do you say/read this?", "Point at a word or character.", None, {"casual": "li1 go3 dim2 duk6 aa3"}),
  ("即係點呀？", "zik1 hai6 dim2 aa3", "Meaning what? / What do you mean?", "", None, {}),
  ("真係？", "zan1 hai6", "Really?", "", None, {}),
  ("哦。", "o4", "Oh, I see.", "A realisation noise; tone varies with meaning.", "Check which 'oh' tones she uses for 'I see' versus surprise.", {"type": "particle"}),
  ("我唔知。", "ngo5 m4 zi1", "I don't know.", "", None, {"casual": "o5 m4 zi1"}),
  ("等陣。", "dang2 zan6", "Hang on / Wait a moment.", "", None, {}),
  ("我諗吓。", "ngo5 nam2 haa5", "Let me think.", "吓 softens: 'think a little'.", None, {"casual": "o5 lam2 haa5"}),
  ("冇問題。", "mou5 man6 tai4", "No problem.", "", None, {}),
  ("係咁先。", "hai6 gam2 sin1", "That's it for now / Bye for now.", "Ends a call or chat.", None, {}),
 ])

topic("t03", "copper", "About me", "detailed",
 ["Say who you are, where you're from and that you're learning Cantonese",
  "Introduce her to others and ask someone's name",
  "Use the six personal pronouns"],
 "A relative you haven't met asks who you are; you introduce yourself and her.",
 [
  ("我 / 你 / 佢", "ngo5 / nei5 / keoi5", "I / you / he, she, it", "佢 covers he, she and it.", None, {"type": "word", "casual": "o5 / lei5 / keoi5"}),
  ("我哋 / 你哋 / 佢哋", "ngo5 dei6 / nei5 dei6 / keoi5 dei6", "we / you (plural) / they", "", None, {"type": "word"}),
  ("我叫 Noah。", "ngo5 giu3 Noah", "My name is Noah.", "", None, {}),
  ("你叫咩名呀？", "nei5 giu3 me1 meng2 aa3", "What's your name?", "名 is meng2 in this phrase, not ming4.", None, {}),
  ("我係英國人。", "ngo5 hai6 jing1 gwok3 jan4", "I'm British.", "Assumed nationality; change if needed.", None, {}),
  ("我住喺……", "ngo5 zyu6 hai2 ...", "I live in ...", "", None, {"type": "pattern"}),
  ("佢係我未婚妻。", "keoi5 hai6 ngo5 mei6 fan1 cai1", "She's my fiancée.", "", "Check whether she'd prefer 女朋友 (girlfriend) in casual introductions.", {}),
  ("我學緊廣東話。", "ngo5 hok6 gan2 gwong2 dung1 waa2", "I'm learning Cantonese.", "緊 = in the middle of doing.", None, {"try_on_her": True}),
  ("我識講少少廣東話。", "ngo5 sik1 gong2 siu2 siu2 gwong2 dung1 waa2", "I can speak a little Cantonese.", "", None, {}),
  ("我嘅廣東話唔係好好。", "ngo5 ge3 gwong2 dung1 waa2 m4 hai6 hou2 hou2", "My Cantonese isn't very good.", "", None, {}),
  ("佢係邊個呀？", "keoi5 hai6 bin1 go3 aa3", "Who's that?", "", None, {}),
  ("你幾多歲呀？", "nei5 gei2 do1 seoi3 aa3", "How old are you?", "Fine with children; ask adults with care.", None, {}),
  ("好高興識到你。", "hou2 gou1 hing3 sik1 dou2 nei5", "Nice to meet you.", "Polite and a little formal.", "Check if she'd actually say this when meeting relatives, or something less formal.", {}),
 ])

topic("t04", "copper", "At the family dinner table", "detailed",
 ["Get through a family meal in Cantonese",
  "Compliment the food and the cook",
  "Accept more food or politely say you're full",
  "Ask what something is"],
 "Dinner with her family: invite elders to eat, compliment the cooking, handle 'eat more!', leave the table politely.",
 [
  ("好好食！", "hou2 hou2 sik6", "Delicious!", "", None, {"try_on_her": True}),
  ("你煮嘢好好食。", "nei5 zyu2 je5 hou2 hou2 sik6", "Your cooking is delicious.", "", None, {}),
  ("邊個煮㗎？好好食呀！", "bin1 go3 zyu2 gaa3? hou2 hou2 sik6 aa3", "Who cooked this? It's delicious!", "", None, {}),
  ("呢個係咩嚟㗎？", "ni1 go3 hai6 me1 lei4 gaa3", "What's this?", "", None, {"casual": "li1 go3 hai6 me1 lai4 gaa3"}),
  ("食多啲啦。", "sik6 do1 di1 laa1", "Have some more.", "What elders will say to you, repeatedly.", None, {}),
  ("我飽喇。", "ngo5 baau2 laa3", "I'm full.", "", None, {"casual": "o5 baau2 laa3"}),
  ("夠喇，多謝。", "gau3 laa3, do1 ze6", "That's enough, thank you.", "", None, {}),
  ("我想食多碗飯。", "ngo5 soeng2 sik6 do1 wun2 faan6", "I'd like another bowl of rice.", "", None, {}),
  ("飲啲湯啦。", "jam2 di1 tong1 laa1", "Have some soup.", "Soup is 'drunk' (飲), not eaten.", None, {}),
  ("唔該遞個豉油過嚟。", "m4 goi1 dai6 go3 si6 jau4 gwo3 lei4", "Could you pass the soy sauce, please?", "", "Check whether she'd phrase this differently.", {}),
  ("我幫你夾餸。", "ngo5 bong1 nei5 gaap3 sung3", "Let me serve you some food.", "Using chopsticks to put a dish into someone's bowl: a caring gesture, especially towards elders.", None, {}),
  ("好辣 / 好鹹 / 好甜", "hou2 laat6 / hou2 haam4 / hou2 tim4", "Very spicy / salty / sweet", "", None, {}),
  ("我唔食辣。", "ngo5 m4 sik6 laat6", "I don't eat spicy food.", "", None, {}),
  ("你哋慢慢食。", "nei5 dei6 maan6 maan2 sik6", "Enjoy your meal (when you leave the table first).", "", None, {"lit": "you all eat slowly"}),
  ("筷子 / 碗 / 匙羹", "faai3 zi2 / wun2 / ci4 gang1", "Chopsticks / bowl / spoon", "", None, {"type": "word"}),
 ],
 culture=[
  {"text": "Leaving the table before others: say 你哋慢慢食 (or invite each elder to keep eating).", "needs_her_approval": True},
  {"text": "Don't stand chopsticks upright in a bowl of rice: it resembles incense at funerals.", "needs_her_approval": True},
 ])

topic("t05", "copper", "Wants, likes and choices", "detailed",
 ["Say what you want and don't want",
  "Say what you like, and ask what she likes",
  "Make or accept a simple suggestion",
  "Say 'I miss you' and 'I love you' the way she'd want"],
 "Decide together what to do this evening, each giving preferences.",
 [
  ("我想……", "ngo5 soeng2 ...", "I want to ... / I'd like to ...", "", None, {"type": "pattern"}),
  ("我要呢個。", "ngo5 jiu3 ni1 go3", "I want this one.", "", None, {}),
  ("我唔要。", "ngo5 m4 jiu3", "I don't want it.", "", None, {}),
  ("你要唔要呀？", "nei5 jiu3 m4 jiu3 aa3", "Do you want it?", "Verb-not-verb is the basic yes/no question shape.", None, {}),
  ("我鍾意……", "ngo5 zung1 ji3 ...", "I like ...", "", None, {"type": "pattern"}),
  ("你鍾唔鍾意呀？", "nei5 zung1 m4 zung1 ji3 aa3", "Do you like it?", "Note the split: 鍾唔鍾意.", None, {}),
  ("好唔好呀？", "hou2 m4 hou2 aa3", "Shall we? / Is that OK?", "", None, {}),
  ("隨便啦。", "ceoi4 bin2 laa1", "Whatever you like / Up to you.", "Can sound indifferent if said flatly.", None, {}),
  ("都得。", "dou1 dak1", "Either is fine.", "", None, {}),
  ("我想去廁所。", "ngo5 soeng2 heoi3 ci3 so2", "I need the toilet.", "洗手間 sai2 sau2 gaan1 is more polite.", None, {}),
  ("我好掛住你。", "ngo5 hou2 gwaa3 zyu6 nei5", "I miss you so much.", "掛住 is the colloquial 'miss'; 想你 is also used.", "Check which she'd say: 掛住你 or 想你.", {"try_on_her": True}),
  ("我愛你。", "ngo5 oi3 nei5", "I love you.", "Can feel weighty in Cantonese; many couples use 我鍾意你 or the English 'love you'.", "Ask what she'd actually like to hear.", {}),
 ])

topic("t06", "copper", "Numbers, money and time", "detailed",
 ["Count to 100 and say prices",
  "Ask and tell the time",
  "Talk about today, tomorrow and yesterday"],
 "Arrange to meet at a time and check a price on the way.",
 [
  ("一、二、三、四、五", "jat1, ji6, saam1, sei3, ng5", "1, 2, 3, 4, 5", "", None, {"type": "word"}),
  ("六、七、八、九、十", "luk6, cat1, baat3, gau2, sap6", "6, 7, 8, 9, 10", "", None, {"type": "word"}),
  ("二十 / 廿", "ji6 sap6 / jaa6", "20", "In counting, 二十 is often shortened to 廿 (jaa6), e.g. 廿五 = 25.", None, {"type": "word"}),
  ("一百", "jat1 baak3", "100", "", None, {"type": "word"}),
  ("兩個", "loeng5 go3", "two (of something)", "Use 兩, not 二, before a measure word.", None, {}),
  ("幾多錢呀？", "gei2 do1 cin2 aa3", "How much is it?", "", None, {}),
  ("十蚊", "sap6 man1", "ten dollars", "蚊 is the everyday word for dollar.", None, {}),
  ("幾點呀？", "gei2 dim2 aa3", "What time is it?", "", None, {}),
  ("三點半", "saam1 dim2 bun3", "Half past three", "", None, {}),
  ("而家", "ji4 gaa1", "now", "", None, {"type": "word"}),
  ("今日 / 聽日 / 尋日", "gam1 jat6 / ting1 jat6 / cam4 jat6", "today / tomorrow / yesterday", "尋日 is also written 琴日 and often said kam4 jat6.", None, {"type": "word"}),
  ("今晚", "gam1 maan5", "tonight", "", None, {"type": "word"}),
  ("星期六", "sing1 kei4 luk6", "Saturday", "禮拜六 lai5 baai3 luk6 is equally common.", None, {"type": "word"}),
  ("等我一陣。", "dang2 ngo5 jat1 zan6", "Wait for me a moment.", "", None, {}),
  ("要幾耐呀？", "jiu3 gei2 noi6 aa3", "How long will it take?", "", None, {"casual": "jiu3 gei2 loi6 aa3"}),
 ])

topic("t07", "copper", "How I feel", "detailed",
 ["Say you're tired, hungry, thirsty, hot or cold",
  "Say you're not feeling well, or that you're fine",
  "Ask her if she's OK"],
 "Tell her how your day left you feeling and ask how she is.",
 [
  ("我好攰。", "ngo5 hou2 gui6", "I'm really tired.", "", None, {"try_on_her": True}),
  ("我好眼瞓。", "ngo5 hou2 ngaan5 fan3", "I'm sleepy.", "", None, {}),
  ("我肚餓。", "ngo5 tou5 ngo6", "I'm hungry.", "", None, {}),
  ("我頸渴。", "ngo5 geng2 hot3", "I'm thirsty.", "", None, {}),
  ("好熱 / 好凍", "hou2 jit6 / hou2 dung3", "It's hot / It's cold", "", None, {}),
  ("我好開心。", "ngo5 hou2 hoi1 sam1", "I'm really happy.", "", None, {}),
  ("我唔舒服。", "ngo5 m4 syu1 fuk6", "I don't feel well.", "", None, {}),
  ("我冇事。", "ngo5 mou5 si6", "I'm fine / I'm OK.", "", None, {}),
  ("你冇嘢吖嘛？", "nei5 mou5 je5 aa1 maa3", "You're OK, aren't you?", "", "Check particle: 吖嘛 versus 呀嘛 versus 嘛.", {}),
  ("好悶。", "hou2 mun6", "So boring.", "", None, {}),
  ("我頭痛。", "ngo5 tau4 tung3", "I've got a headache.", "", None, {}),
  ("唔好嬲啦。", "m4 hou2 nau1 laa1", "Don't be angry.", "", None, {"casual": "m4 hou2 lau1 laa1"}),
 ])

# ---------------- BRONZE ----------------
topic("t08", "bronze", "Family and what to call them", "detailed",
 ["Name her family members and how they're related",
  "Ask and answer questions about family",
  "Address her relatives correctly"],
 "Look through family photos with her and say who everyone is.",
 [
  ("爸爸 / 媽媽", "baa4 baa1 / maa4 maa1", "Dad / Mum", "", None, {"type": "word"}),
  ("哥哥 / 家姐", "go4 go1 / gaa1 ze1", "Older brother / older sister", "Siblings are named by age order.", None, {"type": "word"}),
  ("細佬 / 細妹", "sai3 lou2 / sai3 mui2", "Younger brother / younger sister", "", None, {"type": "word"}),
  ("公公 / 婆婆", "gung4 gung1 / po4 po2", "Grandad / grandma (mother's side)", "", None, {"type": "word"}),
  ("爺爺 / 嫲嫲", "je4 je2 / maa4 maa4", "Grandad / grandma (father's side)", "", None, {"type": "word"}),
  ("外父 / 外母", "ngoi6 fu2 / ngoi6 mou2", "Father-in-law / mother-in-law (wife's parents)", "Used when talking about them, not usually to address them.", "Check how she wants you to refer to and address her parents after the wedding.", {"type": "word"}),
  ("屋企人", "uk1 kei2 jan4", "Family (members)", "", None, {"type": "word", "label": "topic:t08"}),
  ("你屋企有幾多個人呀？", "nei5 uk1 kei2 jau5 gei2 do1 go3 jan4 aa3", "How many people are in your family?", "", None, {}),
  ("我有一個哥哥。", "ngo5 jau5 jat1 go3 go4 go1", "I have an older brother.", "Example; swap in your own family.", None, {}),
 ],
 extra_notes=["Her real family tree should drive this topic: she adds each relative and the title the family actually uses (aunts and uncles have different titles on each side)."])

topic("t09", "bronze", "Daily life at home", "detailed",
 ["Talk through a normal day: getting up, work, chores, bed",
  "Decide what to eat tonight",
  "Ask her to turn things on or off"],
 "A weekday evening at home, entirely in Cantonese.",
 [
  ("起身喇！", "hei2 san1 laa3", "Time to get up!", "", None, {}),
  ("我去沖涼。", "ngo5 heoi3 cung1 loeng4", "I'm going for a shower.", "沖涼 covers shower and bath.", None, {}),
  ("我去瞓喇。", "ngo5 heoi3 fan3 laa3", "I'm going to bed.", "", None, {}),
  ("返工 / 放工", "faan1 gung1 / fong3 gung1", "Go to work / finish work", "", None, {"type": "word"}),
  ("你幾點放工呀？", "nei5 gei2 dim2 fong3 gung1 aa3", "What time do you finish work?", "", None, {"try_on_her": True}),
  ("今晚食咩好呀？", "gam1 maan5 sik6 me1 hou2 aa3", "What shall we have tonight?", "", None, {}),
  ("我去買嘢。", "ngo5 heoi3 maai5 je5", "I'm going shopping.", "", None, {}),
  ("開冷氣 / 熄燈", "hoi1 laang5 hei3 / sik1 dang1", "Turn on the air con / turn off the light", "", None, {}),
  ("我嚟洗碗。", "ngo5 lei4 sai2 wun2", "I'll do the washing up.", "", None, {}),
 ])

topic("t10", "bronze", "Making plans", "detailed",
 ["Ask if she's free and suggest a plan",
  "Agree a time and place to meet",
  "Say you're running late or have arrived"],
 "Arrange to meet her after work and message her when you're there.",
 [
  ("今晚做咩呀？", "gam1 maan5 zou6 me1 aa3", "What are we doing tonight?", "", None, {}),
  ("你得唔得閒呀？", "nei5 dak1 m4 dak1 haan4 aa3", "Are you free?", "", None, {}),
  ("一齊去啦。", "jat1 cai4 heoi3 laa1", "Let's go together.", "", None, {}),
  ("幾點見呀？", "gei2 dim2 gin3 aa3", "What time shall we meet?", "", None, {}),
  ("喺邊度等呀？", "hai2 bin1 dou6 dang2 aa3", "Where shall we meet?", "", None, {}),
  ("我遲少少。", "ngo5 ci4 siu2 siu2", "I'll be a little late.", "", None, {}),
  ("我到喇。", "ngo5 dou3 laa3", "I'm here / I've arrived.", "", None, {}),
  ("改日啦。", "goi2 jat6 laa1", "Another day, then.", "", "Check: 改日 or 改天 or 第日 — which does she say?", {}),
 ])

topic("t11", "bronze", "Eating out: cha chaan teng and yum cha", "detailed",
 ["Get a table, order and pay",
  "Order drinks the Hong Kong way (iced, less sweet, no ice)",
  "Join in yum cha customs"],
 "Take her family to yum cha, order, pour tea and ask for the bill.",
 [
  ("幾多位呀？", "gei2 do1 wai2 aa3", "How many people? (staff asks)", "", None, {}),
  ("兩位。", "loeng5 wai2", "Two, please.", "", None, {}),
  ("唔該俾個餐牌我。", "m4 goi1 bei2 go3 caan1 paai2 ngo5", "Could I have the menu, please?", "", None, {}),
  ("凍檸茶", "dung3 ning2 caa4", "Iced lemon tea", "", "Check the tone she uses for 檸 here (ning2 or ning4).", {"type": "word"}),
  ("奶茶", "naai5 caa4", "Hong Kong milk tea", "", None, {"type": "word", "casual": "laai5 caa4"}),
  ("走冰 / 少甜", "zau2 bing1 / siu2 tim4", "No ice / less sweet", "", None, {}),
  ("蝦餃 / 燒賣", "haa1 gaau2 / siu1 maai2", "Prawn dumplings / siu mai", "", None, {"type": "word"}),
  ("唔該加水。", "m4 goi1 gaa1 seoi2", "More hot water for the teapot, please.", "Often signalled by leaving the teapot lid ajar.", None, {}),
  ("唔該埋單。", "m4 goi1 maai4 daan1", "The bill, please.", "", None, {"try_on_her": True}),
 ],
 culture=[
  {"text": "At yum cha, people tap two fingers on the table to thank whoever pours their tea.", "needs_her_approval": True},
  {"text": "Leaving the teapot lid ajar signals staff to refill it with hot water.", "needs_her_approval": True},
 ])

topic("t12", "bronze", "Getting around Hong Kong", "detailed",
 ["Tell a taxi driver where to go",
  "Get off a minibus",
  "Ask for and follow simple directions"],
 "Get from the MTR to her parents' flat by minibus and on foot.",
 [
  ("唔該去……", "m4 goi1 heoi3 ...", "To ..., please (to a taxi driver)", "", None, {"type": "pattern"}),
  ("有落！", "jau5 lok6", "Getting off here! (on a minibus)", "Call it out to the driver before your stop.", None, {}),
  ("喺前面停得喇。", "hai2 cin4 min6 ting4 dak1 laa3", "You can stop up ahead.", "", "Check this sounds natural to a taxi driver.", {}),
  ("地鐵站喺邊度呀？", "dei6 tit3 zaam6 hai2 bin1 dou6 aa3", "Where's the MTR station?", "Many people still say 地鐵 rather than 港鐵.", None, {}),
  ("直行 / 轉左 / 轉右", "zik6 haang4 / zyun3 zo2 / zyun3 jau6", "Straight on / turn left / turn right", "", None, {}),
  ("好近 / 好遠", "hou2 kan5 / hou2 jyun5", "Very near / very far", "", None, {}),
  ("行路去。", "haang4 lou6 heoi3", "Walk there.", "", None, {}),
  ("八達通", "baat3 daat6 tung1", "Octopus card", "", None, {"type": "word"}),
 ])

topic("t13", "bronze", "Shopping", "detailed",
 ["Ask prices, haggle lightly in markets",
  "Say you're just looking",
  "Pay by card and refuse a bag"],
 "Buy fruit at a wet market and a shirt in a shop.",
 [
  ("平啲得唔得呀？", "peng4 di1 dak1 m4 dak1 aa3", "Could you do it a bit cheaper?", "Markets only.", None, {}),
  ("好貴 / 好平", "hou2 gwai3 / hou2 peng4", "Expensive / cheap", "", None, {}),
  ("我睇吓先。", "ngo5 tai2 haa5 sin1", "I'm just looking.", "", None, {}),
  ("有冇細碼呀？", "jau5 mou5 sai3 maa5 aa3", "Do you have a small size?", "", None, {}),
  ("可唔可以碌卡呀？", "ho2 m4 ho2 ji5 luk1 kaat1 aa3", "Can I pay by card?", "", None, {}),
  ("唔使袋，唔該。", "m4 sai2 doi2, m4 goi1", "No bag, thanks.", "", None, {}),
  ("街市", "gaai1 si5", "Wet market", "", None, {"type": "word"}),
 ])

topic("t14", "copper", "Sentence particles: the feel of Cantonese", "detailed",
 ["Hear what a particle adds: softening, urging, surprise, 'you know', 'only'",
  "Use the most common particles yourself without sounding odd"],
 "Listen to her react to news and identify the feeling each particle adds; then react yourself.",
 [
  ("你去邊呀？", "nei5 heoi3 bin1 aa3", "Where are you going?", "呀 softens a question so it doesn't sound blunt.", PC, {"type": "particle"}),
  ("快啲啦！", "faai3 di1 laa1", "Hurry up!", "啦 urges or suggests.", PC, {"type": "particle"}),
  ("落雨喇。", "lok6 jyu5 laa3", "It's started raining.", "喇 marks a new situation.", PC, {"type": "particle"}),
  ("好貴㗎。", "hou2 gwai3 gaa3", "It's expensive, you know.", "㗎 asserts or explains.", PC, {"type": "particle"}),
  ("你唔食咩？", "nei5 m4 sik6 me1", "You're not eating?!", "咩 shows surprise in a question.", PC, {"type": "particle"}),
  ("係囉。", "hai6 lo1", "Exactly / That's what I said.", "囉 = obviously, as I said.", PC, {"type": "particle"}),
  ("好好食喎！", "hou2 hou2 sik6 wo3", "Oh, this is really good!", "喎 marks discovery or noticing.", PC, {"type": "particle"}),
  ("十蚊咋。", "sap6 man1 zaa3", "Only ten dollars.", "咋 = only, just.", PC, {"type": "particle"}),
  ("唔會啩。", "m4 wui5 gwaa3", "Surely not / Probably not.", "啩 = I guess, probably.", PC, {"type": "particle"}),
  ("係真嘅。", "hai6 zan1 ge3", "It's true.", "嘅 states a fact firmly.", PC, {"type": "particle"}),
 ],
 extra_notes=["Particles are among the most frequent words in spoken Hong Kong Cantonese corpora (Li et al.; Lai & Winterstein 2020). Copper items already use 呀, 啦 and 喇; this topic makes them explicit.",
              "Particle tone and length change the meaning. These items are the most important to have in her voice, not written."])

topic("t15", "bronze", "Weather", "detailed",
 ["Talk about the weather and Hong Kong's typhoon signals"],
 "Check the forecast and decide whether you need an umbrella.",
 [
  ("今日好熱。", "gam1 jat6 hou2 jit6", "It's really hot today.", "", None, {}),
  ("落雨", "lok6 jyu5", "rain / it's raining", "", None, {"type": "word"}),
  ("記得帶遮。", "gei3 dak1 daai3 ze1", "Remember to bring an umbrella.", "", None, {"try_on_her": True}),
  ("好潮濕。", "hou2 ciu4 sap1", "It's so humid.", "", None, {}),
  ("打風", "daa2 fung1", "a typhoon hits", "", None, {"type": "word"}),
  ("八號風球", "baat3 hou6 fung1 kau4", "Typhoon signal no. 8", "Offices and schools close.", None, {"type": "word"}),
 ])

topic("t16", "bronze", "Phone calls and messages", "detailed",
 ["Answer the phone and handle a short call",
  "Use the English words Hong Kong people mix in naturally"],
 "Answer a call from her mum and pass a message on.",
 [
  ("喂？", "wai2", "Hello? (on the phone)", "", None, {"type": "word"}),
  ("搵邊位呀？", "wan2 bin1 wai2 aa3", "Who would you like to speak to?", "", None, {}),
  ("我遲啲打返俾你。", "ngo5 ci4 di1 daa2 faan1 bei2 nei5", "I'll call you back later.", "", None, {}),
  ("聽唔到呀。", "teng1 m4 dou2 aa3", "I can't hear you.", "", None, {}),
  ("我 WhatsApp 你。", "ngo5 WhatsApp nei5", "I'll WhatsApp you.", "Mixing English words into Cantonese is normal in Hong Kong speech.", None, {}),
  ("收到。", "sau1 dou2", "Got it (received).", "", None, {}),
  ("我部電話冇電。", "ngo5 bou6 din6 waa2 mou5 din6", "My phone's dead.", "", None, {}),
 ])

# ---------------- SILVER (outline) ----------------
topic("t17", "bronze", "Talking about what happened", "outline",
 ["Say what you did, and whether you've ever done something"],
 "Tell her what you did today and ask about her day.",
 [
  ("我去咗街市。", "ngo5 heoi3 zo2 gaai1 si5", "I went to the market.", "咗 = done.", None, {}),
  ("你去過……未呀？", "nei5 heoi3 gwo3 ... mei6 aa3", "Have you ever been to ...?", "過 = experience.", None, {"type": "pattern"}),
  ("我未去過。", "ngo5 mei6 heoi3 gwo3", "I've never been.", "", None, {}),
  ("頭先", "tau4 sin1", "just now", "", None, {"type": "word"}),
  ("尋晚", "cam4 maan5", "last night", "", None, {"type": "word"}),
 ])
topic("t18", "silver", "Describing people and things", "outline",
 ["Describe appearance and personality"], "Describe a friend she hasn't met.",
 [
  ("佢好高。", "keoi5 hou2 gou1", "He/she is tall.", "", None, {}),
  ("好靚", "hou2 leng3", "Beautiful / pretty / good-looking", "", None, {}),
  ("好得意", "hou2 dak1 ji3", "Cute / funny", "", None, {}),
  ("好叻", "hou2 lek1", "Clever / skilled", "", None, {}),
  ("好有禮貌", "hou2 jau5 lai5 maau6", "Very polite", "", None, {}),
 ])
topic("t19", "silver", "Health and the doctor", "outline",
 ["Explain symptoms and follow a doctor's basic instructions"], "Visit a clinic in Hong Kong.",
 [
  ("我病咗。", "ngo5 beng6 zo2", "I'm ill.", "", None, {}),
  ("睇醫生", "tai2 ji1 sang1", "See a doctor", "", None, {}),
  ("發燒", "faat3 siu1", "Have a fever", "", None, {"type": "word"}),
  ("邊度痛呀？", "bin1 dou6 tung3 aa3", "Where does it hurt?", "", None, {}),
  ("食藥", "sik6 joek6", "Take medicine", "Medicine is 'eaten'.", None, {}),
 ])
topic("t20", "bronze", "Home and chores", "outline",
 ["Share out jobs around the flat"], "Agree who does what this weekend.",
 [
  ("執屋", "zap1 uk1", "Tidy the house", "", None, {}),
  ("洗衫", "sai2 saam1", "Do the laundry", "", None, {}),
  ("晾衫", "long6 saam1", "Hang the washing out", "", None, {}),
  ("倒垃圾", "dou2 laap6 saap3", "Take out the rubbish", "", None, {}),
 ])
topic("t21", "silver", "Work and what you do", "outline",
 ["Explain your job and talk about a busy week"], "Her uncle asks what you do for a living.",
 [
  ("你做邊行㗎？", "nei5 zou6 bin1 hong4 gaa3", "What line of work are you in?", "", None, {}),
  ("好忙", "hou2 mong4", "Very busy", "", None, {}),
  ("開會", "hoi1 wui2", "Have a meeting", "", None, {}),
  ("加班", "gaa1 baan1", "Work overtime", "", None, {}),
 ])
topic("t22", "silver", "Festivals and family occasions", "outline",
 ["Give the right greetings at Chinese New Year, Mid-Autumn and birthdays",
  "Understand lai see customs"], "Visit relatives at Chinese New Year.",
 [
  ("新年快樂", "san1 nin4 faai3 lok6", "Happy New Year", "", None, {}),
  ("恭喜發財", "gung1 hei2 faat3 coi4", "Wishing you prosperity (the CNY greeting)", "", None, {"try_on_her": True}),
  ("身體健康", "san1 tai2 gin6 hong1", "Good health (CNY wish, especially to elders)", "", None, {}),
  ("利是", "lai6 si6", "Red packet (lai see)", "", None, {"type": "word"}),
  ("中秋節快樂", "zung1 cau1 zit3 faai3 lok6", "Happy Mid-Autumn Festival", "", None, {}),
  ("月餅", "jyut6 beng2", "Mooncake", "", None, {"type": "word"}),
  ("生日快樂", "saang1 jat6 faai3 lok6", "Happy birthday", "", None, {}),
 ],
 culture=[{"text": "Married couples give lai see to unmarried younger relatives at Chinese New Year; once married, you'll be giving, not receiving.", "needs_her_approval": True}],
 seasonal={"surface_before": ["Chinese New Year", "Mid-Autumn Festival", "family birthdays"], "lead_time_weeks": 3})
topic("t23", "silver", "Wedding and becoming family", "outline",
 ["Take part in the tea ceremony and wedding banquet", "Understand the main wedding blessings"],
 "Serve tea to her parents at the tea ceremony.",
 [
  ("斟茶", "zam1 caa4", "Pour tea (the tea ceremony)", "", None, {}),
  ("請飲茶", "ceng2 jam2 caa4", "Please have some tea (offering tea to elders)", "", "Check the exact words her family uses during the tea ceremony.", {}),
  ("擺酒", "baai2 zau2", "Hold the wedding banquet", "", None, {}),
  ("過大禮", "gwo3 daai6 lai5", "Betrothal gift ceremony", "", None, {}),
  ("百年好合", "baak3 nin4 hou2 hap6", "A lifetime of happiness together (wedding blessing)", "", None, {}),
 ],
 extra_notes=["Can be moved earlier if the wedding is soon: it is placed here on difficulty, not usefulness."])
topic("t24", "silver", "Inviting and saying no politely", "outline",
 ["Suggest, accept and turn down plans without causing offence"], "Turn down a relative's invitation gracefully.",
 [
  ("不如……啦。", "bat1 jyu4 ... laa1", "How about ...?", "", None, {"type": "pattern"}),
  ("我今日唔得閒。", "ngo5 gam1 jat6 m4 dak1 haan4", "I'm not free today.", "", None, {}),
  ("下次啦。", "haa6 ci3 laa1", "Next time.", "", None, {}),
 ])
topic("t25", "silver", "Opinions and agreeing", "outline",
 ["Give a simple opinion and agree or gently disagree"], "Discuss a film you watched together.",
 [
  ("我覺得……", "ngo5 gok3 dak1 ...", "I think ...", "", None, {"type": "pattern"}),
  ("都幾好。", "dou1 gei2 hou2", "Pretty good, actually.", "", None, {}),
  ("唔係掛。", "m4 hai6 gwaa3", "Surely not? / I doubt it.", "", None, {}),
  ("好難講。", "hou2 naan4 gong2", "Hard to say.", "", None, {}),
 ])
topic("t26", "silver", "Telling her about your day", "outline",
 ["Link events in order with simple connectors"], "Tell a two-minute story about your day.",
 [
  ("跟住", "gan1 zyu6", "then / after that", "", None, {"type": "word"}),
  ("之後", "zi1 hau6", "afterwards", "", None, {"type": "word"}),
  ("先……再……", "sin1 ... zoi3 ...", "first ... then ...", "", None, {"type": "pattern"}),
  ("因為……所以……", "jan1 wai6 ... so2 ji5 ...", "because ... so ...", "", None, {"type": "pattern"}),
 ])

# ---------------- GOLD (outline) ----------------
topic("t27", "gold", "Comforting and apologising properly", "outline",
 ["Comfort her, apologise sincerely, and talk about feelings"], "She's had a bad day; you comfort her.",
 [
  ("唔好擔心。", "m4 hou2 daam1 sam1", "Don't worry.", "", None, {}),
  ("有我喺度。", "jau5 ngo5 hai2 dou6", "I'm here for you.", "", "Check it sounds natural, not like a TV drama.", {}),
  ("係我唔啱。", "hai6 ngo5 m4 ngaam1", "It's my fault / I was wrong.", "", None, {}),
  ("辛苦晒。", "san1 fu2 saai3", "Thanks for all your hard work / You've worked so hard.", "", None, {"try_on_her": True}),
 ])
topic("t28", "gold", "Banter and couple talk", "outline",
 ["Tease and be teased, use pet names"], "Playful back-and-forth at home.",
 [
  ("傻豬", "so4 zyu1", "Silly (affectionate)", "", "Check she's happy with this one.", {"type": "word"}),
  ("衰鬼", "seoi1 gwai2", "Rascal / you rogue (playful)", "", "Check tone of use: playful versus rude.", {"type": "word"}),
  ("老公 / 老婆", "lou5 gung1 / lou5 po4", "Husband / wife (also used as pet names)", "", None, {"type": "word"}),
  ("唔理你喇。", "m4 lei5 nei5 laa3", "I'm ignoring you (playful)", "", PC, {}),
 ])
topic("t29", "gold", "Hong Kong life admin", "outline",
 ["Rent a flat, open a bank account, deal with ID"], "View a flat with an agent.",
 [
  ("租樓", "zou1 lau2", "Rent a flat", "", None, {}),
  ("業主", "jip6 zyu2", "Landlord", "", None, {"type": "word"}),
  ("按金", "on3 gam1", "Deposit", "", None, {"type": "word"}),
  ("開戶口", "hoi1 wu6 hau2", "Open a bank account", "", None, {}),
  ("身份證", "san1 fan2 zing3", "Hong Kong ID card", "", None, {"type": "word"}),
 ])
topic("t30", "gold", "Working in Hong Kong", "outline",
 ["Handle a job interview and office small talk"], "Small talk with colleagues at lunch.",
 [
  ("見工", "gin3 gung1", "Job interview", "", None, {}),
  ("人工", "jan4 gung1", "Salary", "", None, {"type": "word"}),
  ("老細", "lou5 sai3", "Boss", "", None, {"type": "word"}),
  ("請假", "ceng2 gaa3", "Take leave", "", None, {}),
 ])
topic("t31", "gold", "TV, films, songs and news", "outline",
 ["Follow a TV episode with support and talk about it"], "Watch an episode together and discuss it.",
 [
  ("睇劇", "tai2 kek6", "Watch a drama series", "", None, {}),
  ("好睇", "hou2 tai2", "Good to watch", "", None, {}),
  ("新聞", "san1 man4", "The news", "", None, {"type": "word"}),
  ("唱K", "coeng3 K", "Go to karaoke", "", None, {}),
 ], extra_notes=["Song and TV clips link out to YouTube (approved approach); no clips are stored in the app."])
topic("t32", "gold", "Passing on what people said", "outline",
 ["Report what someone said or what you heard"], "Tell her what her mum said on the phone.",
 [
  ("佢話……", "keoi5 waa6 ...", "He/she said ...", "", None, {"type": "pattern"}),
  ("聽講……", "teng1 gong2 ...", "I heard that ...", "", None, {"type": "pattern"}),
  ("原來……", "jyun4 loi4 ...", "It turns out ...", "", None, {"type": "pattern"}),
 ])
topic("t33", "gold", "Hong Kong slang", "outline",
 ["Recognise common current slang"], "Understand slang in a group chat.",
 [
  ("食檸檬", "sik6 ning4 mung1", "Get turned down", "", "Slang ages fast; check it's still current.", {"lit": "eat a lemon"}),
  ("抽水", "cau1 seoi2", "Take a dig at someone / make a snide joke", "", "Slang ages fast; check it's still current.", {"lit": "draw water"}),
 ])

# ---------------- PLATINUM (outline) ----------------
topic("t34", "platinum", "Discussing and persuading", "outline",
 ["Argue a point and keep up in a lively debate"], "Family dinner debate about where to live.",
 [
  ("講真", "gong2 zan1", "Honestly / to be honest", "", None, {}),
  ("問題係……", "man6 tai4 hai6 ...", "The problem is ...", "", None, {"type": "pattern"}),
  ("一來……二來……", "jat1 loi4 ... ji6 loi4 ...", "For one thing ... for another ...", "", None, {"type": "pattern"}),
 ])
topic("t35", "platinum", "Humour and wordplay", "outline",
 ["Get puns and two-part sayings (歇後語)"], "Understand a joke at a family dinner.",
 [
  ("潮州音樂——自己顧自己", "ciu4 zau1 jam1 ngok6 — zi6 gei2 gu3 zi6 gei2", "Chiu Chow music: everyone looks out for themselves", "A two-part saying: the first half sets up a sound-based pun in the second.", "Check she knows this and that it's still used; replace with ones her family uses.", {}),
 ])
topic("t36", "platinum", "Formal occasions", "outline",
 ["Give a short speech or toast, offer condolences appropriately"], "Say a few words at the wedding banquet.",
 [
  ("各位", "gok3 wai2", "Everyone (formal address)", "", None, {"type": "word"}),
  ("多謝大家。", "do1 ze6 daai6 gaa1", "Thank you, everyone.", "", None, {}),
  ("節哀順變", "zit3 oi1 seon6 bin3", "My condolences (formal)", "", "Check when it is and isn't appropriate.", {}),
 ])
topic("t37", "platinum", "Children and family life (future)", "outline",
 ["Talk with and about young children"], "Optional, for later life.",
 [
  ("乖", "gwaai1", "Well-behaved / good (to a child)", "", None, {"type": "word"}),
 ])

# ---------------- INTERFACE WORDS (added 16 Dec 2026, app 0.3.0) ----------------
# Each item backs one label in the app. The label shows English, then Jyutping once the item
# is learnt for speaking or listening, then characters once learnt for reading.
# extras "label" = the app's label key. Topic names use "topic:<id>"; the label for topic t08
# reuses the existing item t08-007 (屋企人), so it has no entry here.
# APPEND ONLY: ids come from position (ui-001, ui-002, ...), so never reorder or delete rows;
# retire them instead. Every one is a draft for Valerie to check.
UIQ = "Interface word: is this the natural word you'd use for this button or heading?"
topic("ui", "copper", "Words around the app", "interface",
 ["Read the app's own buttons and headings in Cantonese, one word at a time"],
 "The app's labels switch to Cantonese as you learn each word.",
 [
  ("聽", "teng1", "Listen / listening", "Everyday verb for 'listen' and 'hear'.", UIQ, {"type": "word", "label": "skill:listening"}),
  ("講", "gong2", "Speak / speaking", "Everyday verb for 'say' and 'speak'.", UIQ, {"type": "word", "label": "skill:speaking"}),
  ("睇", "tai2", "Look / read", "Colloquial 'look at', also used for reading (睇書 read a book).", UIQ, {"type": "word", "label": "skill:reading"}),
  ("打字", "daa2 zi6", "Type / typing", "Literally 'hit characters'.", UIQ, {"type": "word", "label": "skill:typing", "lit": "hit characters"}),
  ("寫", "se2", "Write / writing", "", UIQ, {"type": "word", "label": "skill:writing"}),
  ("今日", "gam1 jat6", "Today", "", UIQ, {"type": "word", "label": "tab:today"}),
  ("話題", "waa6 tai4", "Topics", "", UIQ, {"type": "word", "label": "tab:topics"}),
  ("生字", "saang1 zi6", "New words / vocabulary", "", "Interface word: do you say saang1 zi6 or sang1 zi6? And is it right for 'Words'?", {"type": "word", "label": "tab:words"}),
  ("你", "nei5", "You", "", UIQ, {"type": "word", "label": "tab:you", "casual": "lei5"}),
  ("練習", "lin6 zaap6", "Practise", "", UIQ, {"type": "word", "label": "action:practise"}),
  ("開始", "hoi1 ci2", "Start", "", UIQ, {"type": "word", "label": "action:start"}),
  ("繼續", "gai3 zuk6", "Continue", "", UIQ, {"type": "word", "label": "action:continue"}),
  ("搞掂", "gaau2 dim6", "Done / sorted", "Colloquial: 'all sorted'.", UIQ, {"type": "word", "label": "action:done"}),
  ("溫習", "wan1 zaap6", "Revise / recap", "", UIQ, {"type": "word", "label": "focus:recap"}),
  ("撈埋", "lou1 maai4", "Mixed together", "", "Interface word: is 撈埋 lou1 maai4 natural for 'a mix', and is it lou1 or lou4? Suggest another if not.", {"type": "word", "label": "focus:mix"}),
  ("新嘢", "san1 je5", "New things", "", UIQ, {"type": "word", "label": "focus:new"}),
  ("唔熟", "m4 suk6", "Not familiar yet", "For things you haven't got the hang of.", UIQ, {"type": "word", "label": "focus:struggling"}),
  ("打招呼", "daa2 ziu1 fu1", "Greetings", "Literally 'to greet someone'.", UIQ, {"type": "word", "label": "topic:t01"}),
  ("傾偈", "king1 gai2", "Chatting", "", UIQ, {"type": "word", "label": "topic:t02"}),
  ("自我介紹", "zi6 ngo5 gaai3 siu6", "Introducing yourself", "", UIQ, {"type": "word", "label": "topic:t03"}),
  ("食飯", "sik6 faan6", "Having a meal", "Literally 'eat rice'; means eating a meal.", UIQ, {"type": "word", "label": "topic:t04"}),
  ("鍾意", "zung1 ji3", "Like", "", UIQ, {"type": "word", "label": "topic:t05"}),
  ("數字同錢", "sou3 zi6 tung4 cin2", "Numbers and money", "", UIQ, {"type": "word", "label": "topic:t06"}),
  ("心情", "sam1 cing4", "Mood / how you feel", "", UIQ, {"type": "word", "label": "topic:t07"}),
  ("喺屋企", "hai2 uk1 kei2", "At home", "", UIQ, {"type": "word", "label": "topic:t09"}),
  ("約人", "joek3 jan4", "Making plans with people", "", UIQ, {"type": "word", "label": "topic:t10"}),
  ("出街食飯", "ceot1 gaai1 sik6 faan6", "Eating out", "", UIQ, {"type": "word", "label": "topic:t11"}),
  ("搭車", "daap3 ce1", "Taking transport", "", UIQ, {"type": "word", "label": "topic:t12"}),
  ("買嘢", "maai5 je5", "Shopping", "", UIQ, {"type": "word", "label": "topic:t13"}),
  ("語氣助詞", "jyu5 hei3 zo6 ci4", "Sentence particles", "The grammar term; she may just call them 'the sounds at the end'.", UIQ, {"type": "word", "label": "topic:t14"}),
  ("天氣", "tin1 hei3", "Weather", "", UIQ, {"type": "word", "label": "topic:t15"}),
  ("打電話", "daa2 din6 waa2", "Phone calls", "", UIQ, {"type": "word", "label": "topic:t16"}),
  ("登出", "dang1 ceot1", "Sign out", "", UIQ, {"type": "word", "label": "action:signout"}),
  # 17 Dec 2026: labels for the new Copper topics.
  ("常用詞", "soeng4 jung6 ci4", "Common words", "", UIQ, {"type": "word", "label": "topic:t38"}),
  ("量詞", "loeng6 ci4", "Counting words", "The grammar term for classifiers.", UIQ, {"type": "word", "label": "topic:t39"}),
  ("問問題", "man6 man6 tai4", "Asking questions", "", UIQ, {"type": "word", "label": "topic:t40"}),
  ("日常動作", "jat6 soeng4 dung6 zok3", "Everyday actions", "", UIQ, {"type": "word", "label": "topic:t41"}),
  ("幾時", "gei2 si4", "When", "", UIQ, {"type": "word", "label": "topic:t42"}),
  ("形容", "jing4 jung4", "Describing", "", UIQ, {"type": "word", "label": "topic:t43"}),
  ("句式", "geoi3 sik1", "Sentence patterns", "", UIQ, {"type": "word", "label": "topic:t62"}),
  ("詞彙", "ci4 wui6", "Vocab", "Vocabulary. A little formal; she may prefer another word.", "Interface word: is 詞彙 natural for the Vocab section, or would you call it something else?", {"type": "word", "label": "tab:vocab"}),
 ], kind="interface")

# Core vocabulary topics and the learning order (17 Dec 2026).
import content_core  # noqa: E402  (registers topics t38 onwards)
TOPIC_ORDER = content_core.TOPIC_ORDER
