# Core vocabulary topics added 17 Dec 2026 (level rework, approved by Noah).
# Words chosen from the most frequent words in HKCanCor (spontaneous Hong Kong conversation)
# that our syllabus and Noah's notebook did not yet cover; see syllabus/research/.
# Each word arrives inside a short natural sentence. extras "focus" = the headword being taught.
# APPEND ONLY within each topic: ids come from position. Never reorder or delete; retire instead.
# Every item is a draft for Valerie to check; her version always wins.

from content import topic, PC

W = "word"

# ---------------- COPPER: core words ----------------
topic("t38", "copper", "Little words that hold talk together", "detailed",
 ["Link ideas with 'but', 'and', 'so', 'then'",
  "Soften or strengthen what you say: a bit, too, especially, of course, only"],
 "Follow her when she chains thoughts together, and string two ideas together yourself.",
 [
  ("噉樣好唔好呀？", "gam2 joeng2 hou2 m4 hou2 aa3", "How about doing it that way?", "噉樣 = like that, that way.", None, {"type": W, "focus": "噉樣"}),
  ("噉我哋走啦。", "gam2 ngo5 dei6 zau2 laa1", "Right, let's go then.", "噉 at the start = 'so / well then'. One of the most common words in spoken Cantonese.", None, {"type": W, "focus": "噉"}),
  ("我同你一齊去。", "ngo5 tung4 nei5 jat1 cai4 heoi3", "I'll go with you.", "同 = with / and.", None, {"type": W, "focus": "同"}),
  ("佢好似唔開心。", "keoi5 hou2 ci5 m4 hoi1 sam1", "She seems unhappy.", "好似 = seems, looks like.", None, {"type": W, "focus": "好似"}),
  ("好味，不過有啲辣。", "hou2 mei6, bat1 gwo3 jau5 di1 laat6", "It's tasty, but a bit spicy.", "不過 = but, however.", None, {"type": W, "focus": "不過"}),
  ("你仲未食飯？", "nei5 zung6 mei6 sik6 faan6", "You still haven't eaten?", "仲 = still / even more. Some older texts write it 重.", None, {"type": W, "focus": "仲"}),
  ("我最鍾意食蝦餃。", "ngo5 zeoi3 zung1 ji3 sik6 haa1 gaau2", "I like har gow best.", "最 = most.", None, {"type": W, "focus": "最"}),
  ("佢一定知。", "keoi5 jat1 ding6 zi1", "She must know.", "一定 = definitely, must.", None, {"type": W, "focus": "一定"}),
  ("梗係啦！", "gang2 hai6 laa1", "Of course!", "", None, {"other": [("當然啦！", "dong1 jin4 laa1")], "type": W, "focus": "梗係"}),
  ("我淨係飲水。", "ngo5 zing6 hai6 jam2 seoi2", "I'm only drinking water.", "淨係 = only, just.", None, {"other": [("我只係飲水。", "ngo5 zi2 hai6 jam2 seoi2")], "type": W, "focus": "淨係"}),
  ("差唔多得喇。", "caa1 m4 do1 dak1 laa3", "Nearly done.", "差唔多 = almost, about.", None, {"other": [("就快得喇。", "zau6 faai3 dak1 laa3")], "type": W, "focus": "差唔多"}),
  ("今日比較凍。", "gam1 jat6 bei2 gaau3 dung3", "It's a bit colder today.", "比較 = comparatively, rather.", None, {"type": W, "focus": "比較"}),
  ("另外仲有一樣嘢。", "ling6 ngoi6 zung6 jau5 jat1 joeng6 je5", "There's one more thing as well.", "", None, {"type": W, "focus": "另外"}),
  ("佢通常七點返屋企。", "keoi5 tung1 soeng4 cat1 dim2 faan1 uk1 kei2", "He usually gets home at seven.", "", None, {"alts": ["通常佢七點返屋企。"], "type": W, "focus": "通常"}),
  ("即刻嚟！", "zik1 hak1 lai4", "Coming right now!", "", None, {"other": [("而家嚟！", "ji4 gaa1 lai4")], "type": W, "focus": "即刻"}),
  ("我根本唔知。", "ngo5 gan1 bun2 m4 zi1", "I had no idea at all.", "根本 + negative = not at all.", None, {"type": W, "focus": "根本"}),
  ("今日特別熱。", "gam1 jat6 dak6 bit6 jit6", "It's especially hot today.", "", None, {"type": W, "focus": "特別"}),
  ("兩個一樣㗎。", "loeng5 go3 jat1 joeng6 gaa3", "The two are the same.", "", None, {"type": W, "focus": "一樣"}),
  ("佢哋兩個好唔同。", "keoi5 dei6 loeng5 go3 hou2 m4 tung4", "Those two are very different.", "", None, {"type": W, "focus": "唔同"}),
  ("全部都食晒。", "cyun4 bou6 dou1 sik6 saai3", "Ate the lot.", "晒 after a verb = all of it.", None, {"type": W, "focus": "全部"}),
  ("食咗飯先至走。", "sik6 zo2 faan6 sin1 zi3 zau2", "Eat before you go.", "先至 = only then.", None, {"type": W, "focus": "先至"}),
  ("今日更加凍。", "gam1 jat6 gang3 gaa1 dung3", "It's even colder today.", "", None, {"type": W, "focus": "更加"}),
  ("我完全唔明。", "ngo5 jyun4 cyun4 m4 ming4", "I don't understand at all.", "", None, {"type": W, "focus": "完全"}),
  ("總之唔好遲。", "zung2 zi1 m4 hou2 ci4", "Anyway, don't be late.", "總之 = anyway, in short.", None, {"type": W, "focus": "總之"}),
  ("佢未必嚟。", "keoi5 mei6 bit1 lai4", "She might not come.", "未必 = not necessarily.", None, {"type": W, "focus": "未必"}),
  ("起碼等十分鐘。", "hei2 maa5 dang2 sap6 fan1 zung1", "At least a ten-minute wait.", "", None, {"type": W, "focus": "起碼"}),
  ("當然可以。", "dong1 jin4 ho2 ji5", "Of course you can.", "", None, {"type": W, "focus": "當然"}),
  ("好平，而且好好食。", "hou2 peng4, ji4 ce2 hou2 hou2 sik6", "It's cheap, and really good too.", "", None, {"type": W, "focus": "而且"}),
  ("我只係講笑。", "ngo5 zi2 hai6 gong2 siu3", "I'm only joking.", "", None, {"type": W, "focus": "只係", "try_on_her": True}),
  ("佢多數坐巴士。", "keoi5 do1 sou3 co5 baa1 si2", "She mostly takes the bus.", "", None, {"type": W, "focus": "多數"}),
  ("越嚟越熱。", "jyut6 lai4 jyut6 jit6", "It's getting hotter and hotter.", "越嚟越 + adjective = more and more.", None, {"type": "pattern", "focus": "越嚟越"}),
  ("突然間落雨。", "dat6 jin4 gaan1 lok6 jyu5", "Suddenly it started raining.", "", None, {"type": W, "focus": "突然間"}),
  ("我本來想去。", "ngo5 bun2 loi4 soeng2 heoi3", "I'd originally wanted to go.", "", None, {"type": W, "focus": "本來"}),
  ("食完飯，然後去散步。", "sik6 jyun4 faan6, jin4 hau6 heoi3 saan3 bou6", "Finish dinner, then go for a walk.", "", None, {"type": W, "focus": "然後"}),
  ("即係話你唔嚟？", "zik1 hai6 waa6 nei5 m4 lai4", "So you mean you're not coming?", "即係 = that is, I mean. Heard constantly as a filler too.", None, {"type": W, "focus": "即係"}),
  ("有啲凍。", "jau5 di1 dung3", "It's a bit cold.", "有啲 + adjective = a bit.", None, {"type": W, "focus": "有啲"}),
  ("好多人呀。", "hou2 do1 jan4 aa3", "So many people.", "", None, {"type": W, "focus": "好多"}),
  ("佢太忙喇。", "keoi5 taai3 mong4 laa3", "He's too busy.", "", None, {"type": W, "focus": "太"}),
  ("始終係屋企好。", "ci2 zung1 hai6 uk1 kei2 hou2", "Home is best, after all.", "始終 = in the end, after all.", None, {"type": W, "focus": "始終"}),
  ("亦都係。", "jik6 dou1 hai6", "That's true too.", "亦都 = also (a little more formal than 都).", None, {"type": W, "focus": "亦都"}),
 ])

topic("t39", "copper", "Counting words", "detailed",
 ["Use the right counting word for people, animals, clothes, books, cars and food",
  "Use a counting word on its own to mean 'the' or 'that'"],
 "Ask for things at home and in shops with the right counting word.",
 [
  ("嗰隻貓好得意。", "go2 zek3 maau1 hou2 dak1 ji3", "That cat's so cute.", "隻: animals, and one of a pair.", None, {"type": W, "focus": "隻"}),
  ("呢條魚好新鮮。", "ni1 tiu4 jyu2 hou2 san1 sin1", "This fish is very fresh.", "條: long, thin things, including fish, roads and trousers.", None, {"type": W, "focus": "條"}),
  ("俾張紙我。", "bei2 zoeng1 zi2 ngo5", "Give me a sheet of paper.", "張: flat things: paper, tables, tickets, photos.", None, {"type": W, "focus": "張"}),
  ("呢本書好好睇。", "ni1 bun2 syu1 hou2 hou2 tai2", "This book's really good.", "本: books.", None, {"type": W, "focus": "本"}),
  ("嗰間餐廳好出名。", "go2 gaan1 caan1 teng1 hou2 ceot1 meng2", "That restaurant is famous.", "間: buildings, shops, rooms.", None, {"type": W, "focus": "間"}),
  ("呢份工好忙。", "ni1 fan6 gung1 hou2 mong4", "This job is really busy.", "份: jobs, newspapers, portions.", None, {"type": W, "focus": "份"}),
  ("呢件衫幾多錢？", "ni1 gin6 saam1 gei2 do1 cin2", "How much is this top?", "件: tops, jackets, matters.", None, {"type": W, "focus": "件"}),
  ("嗰架車係佢嘅。", "go2 gaa3 ce1 hai6 keoi5 ge3", "That car is hers.", "架: vehicles and planes.", None, {"type": W, "focus": "架"}),
  ("部電腦好慢。", "bou6 din6 nou5 hou2 maan6", "The computer's really slow.", "部: machines. Starting with the counting word means 'the'.", None, {"type": W, "focus": "部"}),
  ("食粒糖啦。", "sik6 nap1 tong2 laa1", "Have a sweet.", "粒: small round things: sweets, pills, grains.", None, {"type": W, "focus": "粒"}),
  ("一塊蛋糕", "jat1 faai3 daan6 gou1", "A slice of cake", "塊: slices and flat pieces.", None, {"type": W, "focus": "塊"}),
  ("睇套戲啦。", "tai2 tou3 hei3 laa1", "Let's watch a film.", "套: films, sets, suits.", None, {"type": W, "focus": "套"}),
  ("一對鞋", "jat1 deoi3 haai4", "A pair of shoes", "對: pairs.", None, {"type": W, "focus": "對"}),
  ("呢種水果叫乜嘢？", "ni1 zung2 seoi2 gwo2 giu3 mat1 je5", "What's this kind of fruit called?", "種: kinds, types.", None, {"type": W, "focus": "種"}),
  ("第一次嚟。", "dai6 jat1 ci3 lai4", "It's my first time here.", "次: times, occasions. 第 makes an ordinal.", None, {"type": W, "focus": "次"}),
  ("呢句點講？", "ni1 geoi3 dim2 gong2", "How do you say this sentence?", "句: sentences, things said.", None, {"type": W, "focus": "句"}),
  ("再嚟一杯。", "zoi3 lai4 jat1 bui1", "Another cup, please.", "杯: cups and glasses.", None, {"type": W, "focus": "杯"}),
  ("嗰班朋友好好人。", "go2 baan1 pang4 jau5 hou2 hou2 jan4", "That group of friends is lovely.", "班: groups of people.", None, {"type": W, "focus": "班"}),
  ("個仔好乖。", "go3 zai2 hou2 gwaai1", "The boy is very well behaved.", "A counting word at the start, with no 呢 or 嗰, means 'the'. Very common in speech.", None, {"type": "pattern", "focus": "classifier as 'the'"}),
  ("啲餸好好食。", "di1 sung3 hou2 hou2 sik6", "The dishes are lovely.", "啲 at the start = 'the' for plurals and uncountables.", None, {"type": "pattern", "focus": "啲"}),
  ("借支筆嚟用吓。", "ze3 zi1 bat1 lai4 jung6 haa5", "Can I borrow a pen?", "支: pens, sticks, bottles. Also written 枝.", "Do you write 支筆 or 枝筆?", {"type": W, "focus": "支"}),
 ])

topic("t40", "copper", "Asking anything", "detailed",
 ["Ask what, who, where, when, why, how and how many",
  "Ask yes-or-no questions the Cantonese way (去唔去, 係咪)"],
 "Ask her family about themselves without running out of questions.",
 [
  ("乜嘢嚟㗎？", "mat1 je5 lai4 gaa3", "What's this?", "乜嘢 = what. Often shortened to 咩.", None, {"other": [("咩嚟㗎？", "me1 lai4 gaa3")], "type": W, "focus": "乜嘢"}),
  ("你講乜呀？", "nei5 gong2 mat1 aa3", "What did you say?", "", None, {"type": W, "focus": "乜"}),
  ("點樣去呀？", "dim2 joeng2 heoi3 aa3", "How do you get there?", "點樣 = how.", None, {"other": [("點去呀？", "dim2 heoi3 aa3")], "type": W, "focus": "點樣"}),
  ("你住喺邊度？", "nei5 zyu6 hai2 bin1 dou6", "Where do you live?", "住 = live (somewhere).", None, {"type": W, "focus": "住"}),
  ("邊個打嚟？", "bin1 go3 daa2 lai4", "Who's calling?", "邊個 = who.", None, {"type": W, "focus": "邊個"}),
  ("幾時返嚟？", "gei2 si4 faan1 lai4", "When will you be back?", "幾時 = when.", None, {"type": W, "focus": "幾時"}),
  ("點解唔食嘅？", "dim2 gaai2 m4 sik6 ge2", "Why aren't you eating?", "點解 = why.", None, {"type": W, "focus": "點解"}),
  ("幾多人呀？", "gei2 do1 jan4 aa3", "How many people?", "幾多 = how many, how much.", None, {"type": W, "focus": "幾多"}),
  ("係唔係真㗎？", "hai6 m4 hai6 zan1 gaa3", "Is it true?", "", None, {"type": W, "focus": "係唔係"}),
  ("你係咪攰呀？", "nei5 hai6 mai6 gui6 aa3", "Are you tired?", "係咪 is the everyday short form of 係唔係.", None, {"other": [("你係唔係攰呀？", "nei5 hai6 m4 hai6 gui6 aa3")], "type": W, "focus": "係咪"}),
  ("你去唔去呀？", "nei5 heoi3 m4 heoi3 aa3", "Are you going or not?", "Verb + 唔 + verb makes a yes-or-no question.", None, {"type": "pattern", "focus": "A唔A"}),
  ("你究竟想點呀？", "nei5 gau3 ging2 soeng2 dim2 aa3", "What do you actually want?", "究竟 = actually, after all (in questions).", None, {"type": W, "focus": "究竟"}),
  ("唔通佢唔記得咗？", "m4 tung1 keoi5 m4 gei3 dak1 zo2", "Don't tell me she's forgotten?", "唔通 = surely not, could it be that.", None, {"type": W, "focus": "唔通"}),
  ("邊間餐廳呀？", "bin1 gaan1 caan1 teng1 aa3", "Which restaurant?", "邊 + counting word = which.", None, {"type": "pattern", "focus": "邊"}),
  ("要等幾耐呀？", "jiu3 dang2 gei2 noi6 aa3", "How long is the wait?", "耐 = a long time; 幾耐 = how long.", None, {"type": W, "focus": "耐"}),
  ("你覺得點呀？", "nei5 gok3 dak1 dim2 aa3", "What do you think?", "", None, {"type": W, "focus": "點", "try_on_her": True}),
  ("咩事呀？", "me1 si6 aa3", "What's up? / What's the matter?", "", None, {"type": W, "focus": "事"}),
  ("係邊個嘅？", "hai6 bin1 go3 ge3", "Whose is it?", "", None, {"type": W, "focus": "邊個嘅"}),
 ])

topic("t41", "copper", "Everyday doing words", "detailed",
 ["Use the forty or so verbs that fill everyday family talk: come, go out, sit, wait, find, borrow, forget, think"],
 "Get through a normal evening at home using only Cantonese for what you're doing.",
 [
  ("佢嚟緊。", "keoi5 lai4 gan2", "She's on her way.", "嚟 = come. Some older texts write 來.", None, {"type": W, "focus": "嚟"}),
  ("出去食飯啦。", "ceot1 heoi3 sik6 faan6 laa1", "Let's go out to eat.", "", None, {"type": W, "focus": "出去"}),
  ("入嚟坐啦。", "jap6 lai4 co5 laa1", "Come in and sit down.", "", None, {"type": W, "focus": "入嚟", "try_on_her": True}),
  ("我返去先。", "ngo5 faan1 heoi3 sin1", "I'll head back first.", "", None, {"alts": ["我先返去。"], "type": W, "focus": "返去"}),
  ("走喇！", "zau2 laa3", "Let's go! / I'm off!", "走 = leave, go (not 'walk').", None, {"type": W, "focus": "走"}),
  ("唔好企喺門口。", "m4 hou2 kei5 hai2 mun4 hau2", "Don't stand in the doorway.", "企 = stand.", None, {"type": W, "focus": "企"}),
  ("我去洗手。", "ngo5 heoi3 sai2 sau2", "I'm going to wash my hands.", "", None, {"type": W, "focus": "洗"}),
  ("我換衫先。", "ngo5 wun6 saam1 sin1", "Let me get changed first.", "", None, {"type": W, "focus": "換"}),
  ("送俾你嘅。", "sung3 bei2 nei5 ge3", "It's a present for you.", "", None, {"type": W, "focus": "送"}),
  ("幫我拎住。", "bong1 ngo5 ling1 zyu6", "Hold this for me.", "拎 = carry, hold, take.", None, {"type": W, "focus": "拎"}),
  ("放喺枱面得喇。", "fong3 hai2 toi2 min2 dak1 laa3", "Just put it on the table.", "", None, {"type": W, "focus": "放"}),
  ("我搵唔到鎖匙。", "ngo5 wan2 m4 dou2 so2 si4", "I can't find my keys.", "搵 = look for, find.", None, {"type": W, "focus": "搵"}),
  ("用我嘅啦。", "jung6 ngo5 ge3 laa1", "Use mine.", "", None, {"type": W, "focus": "用"}),
  ("試吓啦。", "si3 haa5 laa1", "Give it a try.", "", None, {"type": W, "focus": "試"}),
  ("我以為你走咗。", "ngo5 ji5 wai4 nei5 zau2 zo2", "I thought you'd left.", "以為 = wrongly thought.", None, {"type": W, "focus": "以為"}),
  ("我估佢唔嚟。", "ngo5 gu2 keoi5 m4 lai4", "I reckon she won't come.", "", None, {"other": [("我諗佢唔嚟。", "ngo5 nam2 keoi5 m4 lai4")], "type": W, "focus": "估"}),
  ("我哋傾吓偈。", "ngo5 dei6 king1 haa5 gai2", "Let's have a chat.", "", None, {"type": W, "focus": "傾偈"}),
  ("唔好笑我。", "m4 hou2 siu3 ngo5", "Don't laugh at me.", "", None, {"type": W, "focus": "笑"}),
  ("等埋我！", "dang2 maai4 ngo5", "Wait for me!", "", None, {"type": W, "focus": "等"}),
  ("教我點講。", "gaau3 ngo5 dim2 gong2", "Teach me how to say it.", "", None, {"type": W, "focus": "教", "try_on_her": True}),
  ("佢哋搬咗屋。", "keoi5 dei6 bun1 zo2 uk1", "They've moved house.", "", None, {"type": W, "focus": "搬"}),
  ("停一停。", "ting4 jat1 ting4", "Stop for a second.", "", None, {"type": W, "focus": "停"}),
  ("你查吓。", "nei5 caa4 haa5", "Look it up.", "", None, {"type": W, "focus": "查"}),
  ("留啲俾我。", "lau4 di1 bei2 ngo5", "Save some for me.", "", None, {"type": W, "focus": "留"}),
  ("撳呢個掣。", "gam6 ni1 go3 zai3", "Press this button.", "撳 = press.", None, {"type": W, "focus": "撳"}),
  ("影張相啦。", "jing2 zoeng1 soeng2 laa1", "Let's take a photo.", "影 = take (a photo), film.", None, {"type": W, "focus": "影"}),
  ("我遲啲覆你。", "ngo5 ci4 di1 fuk1 nei5", "I'll reply to you later.", "覆 = reply to a message.", None, {"alts": ["遲啲我覆你。"], "type": W, "focus": "覆"}),
  ("變咗好多。", "bin3 zo2 hou2 do1", "It's changed a lot.", "", None, {"type": W, "focus": "變"}),
  ("算啦。", "syun3 laa1", "Forget it. / Never mind.", "", None, {"type": W, "focus": "算"}),
  ("嗌佢出嚟食飯。", "aai3 keoi5 ceot1 lai4 sik6 faan6", "Call her out to eat.", "嗌 = call out, shout.", None, {"type": W, "focus": "嗌"}),
  ("我搭的士去。", "ngo5 daap3 dik1 si2 heoi3", "I'll take a taxi.", "搭 = take (transport).", None, {"type": W, "focus": "搭"}),
  ("我記得。", "ngo5 gei3 dak1", "I remember.", "", None, {"type": W, "focus": "記得"}),
  ("我發覺佢好鍾意你。", "ngo5 faat3 gok3 keoi5 hou2 zung1 ji3 nei5", "I've noticed she really likes you.", "發覺 = notice, realise.", None, {"type": W, "focus": "發覺"}),
  ("坐低先。", "co5 dai1 sin1", "Sit down first.", "", None, {"type": W, "focus": "坐"}),
 ])

topic("t42", "copper", "When things happen", "detailed",
 ["Place things in time: before, back then, last time, next time, sometimes, in future"],
 "Tell her what you used to do and what you want to do in future.",
 [
  ("以前我唔食辣。", "ji5 cin4 ngo5 m4 sik6 laat6", "I didn't use to eat spicy food.", "", None, {"alts": ["我以前唔食辣。"], "type": W, "focus": "以前"}),
  ("嗰陣時我好細個。", "go2 zan6 si4 ngo5 hou2 sai3 go3", "Back then I was very young.", "細個 = young, as a child.", None, {"type": W, "focus": "嗰陣時"}),
  ("後尾佢都嚟咗。", "hau6 mei1 keoi5 dou1 lai4 zo2", "In the end she came too.", "後尾 = later, in the end.", "Do you say hau6 mei1 or hau6 mei5 for 後尾?", {"type": W, "focus": "後尾"}),
  ("上次多謝你。", "soeng6 ci3 do1 ze6 nei5", "Thanks for last time.", "", None, {"type": W, "focus": "上次"}),
  ("今次我請。", "gam1 ci3 ngo5 ceng2", "My treat this time.", "", None, {"type": W, "focus": "今次", "try_on_her": True}),
  ("下次先啦。", "haa6 ci3 sin1 laa1", "Next time, then.", "", None, {"type": W, "focus": "下次"}),
  ("今年冬天好凍。", "gam1 nin4 dung1 tin1 hou2 dung3", "This winter is really cold.", "", None, {"type": W, "focus": "今年"}),
  ("舊年我去咗香港。", "gau6 nin2 ngo5 heoi3 zo2 hoeng1 gong2", "Last year I went to Hong Kong.", "年 changes tone in 舊年.", None, {"alts": ["我舊年去咗香港。"], "type": W, "focus": "舊年"}),
  ("朝頭早飲咖啡。", "ziu1 tau4 zou2 jam2 gaa3 fe1", "Coffee in the morning.", "", None, {"type": W, "focus": "朝頭早"}),
  ("晏晝見。", "aan3 zau3 gin3", "See you this afternoon.", "", None, {"type": W, "focus": "晏晝"}),
  ("夜晚好靜。", "je6 maan5 hou2 zing6", "It's quiet at night.", "", None, {"type": W, "focus": "夜晚"}),
  ("下個禮拜見。", "haa6 go3 lai5 baai3 gin3", "See you next week.", "禮拜 = week (also 星期).", None, {"type": W, "focus": "禮拜"}),
  ("等咗一個鐘頭。", "dang2 zo2 jat1 go3 zung1 tau4", "I waited an hour.", "", None, {"type": W, "focus": "鐘頭"}),
  ("有陣時佢會煮飯。", "jau5 zan6 si4 keoi5 wui5 zyu2 faan6", "Sometimes he cooks.", "", None, {"alts": ["佢有陣時會煮飯。"], "type": W, "focus": "有陣時"}),
  ("開頭好難。", "hoi1 tau4 hou2 naan4", "It's hard at the start.", "", None, {"type": W, "focus": "開頭"}),
  ("最後一個。", "zeoi3 hau6 jat1 go3", "The last one.", "", None, {"type": W, "focus": "最後"}),
  ("暫時唔使。", "zaam6 si4 m4 sai2", "Not for now, thanks.", "", None, {"type": W, "focus": "暫時"}),
  ("將來我想住喺香港。", "zoeng1 loi4 ngo5 soeng2 zyu6 hai2 hoeng1 gong2", "In future I want to live in Hong Kong.", "", None, {"alts": ["我將來想住喺香港。"], "type": W, "focus": "將來", "try_on_her": True}),
  ("佢一路都好好人。", "keoi5 jat1 lou6 dou1 hou2 hou2 jan4", "She's always been lovely.", "一路 = all along.", None, {"type": W, "focus": "一路"}),
  ("平時你幾點起身？", "ping4 si4 nei5 gei2 dim2 hei2 san1", "What time do you usually get up?", "", None, {"type": W, "focus": "平時"}),
  ("太早喇。", "taai3 zou2 laa3", "It's too early.", "", None, {"type": W, "focus": "早"}),
 ])

topic("t43", "copper", "Describing things", "detailed",
 ["Say what things and people are like: new, old, easy, annoying, fun, amazing",
  "React the way Hong Kong people do (好正, 慘喇, 好勁)"],
 "React naturally to food, news and family stories.",
 [
  ("佢哋搬咗新屋。", "keoi5 dei6 bun1 zo2 san1 uk1", "They've moved to a new flat.", "", None, {"type": W, "focus": "新"}),
  ("呢件衫好舊。", "ni1 gin6 saam1 hou2 gau6", "This top is really old.", "", None, {"type": W, "focus": "舊"}),
  ("佢啲頭髮好長。", "keoi5 di1 tau4 faat3 hou2 coeng4", "Her hair is really long.", "", None, {"type": W, "focus": "長"}),
  ("剪短啲。", "zin2 dyun2 di1", "Cut it a bit shorter.", "", None, {"type": W, "focus": "短"}),
  ("廣東話好難。", "gwong2 dung1 waa2 hou2 naan4", "Cantonese is hard.", "", None, {"type": W, "focus": "難"}),
  ("好容易啫。", "hou2 jung4 ji6 ze1", "It's easy, really.", "", None, {"other": [("好易啫。", "hou2 ji6 ze1")], "type": W, "focus": "容易"}),
  ("你幾時方便？", "nei5 gei2 si4 fong1 bin6", "When's convenient for you?", "", None, {"type": W, "focus": "方便"}),
  ("好奇怪。", "hou2 kei4 gwaai3", "That's weird.", "", None, {"type": W, "focus": "奇怪"}),
  ("我聽唔清楚。", "ngo5 teng1 m4 cing1 co2", "I didn't hear clearly.", "", None, {"type": W, "focus": "清楚"}),
  ("好好玩呀！", "hou2 hou2 waan2 aa3", "So much fun!", "", None, {"type": W, "focus": "好玩"}),
  ("好無聊。", "hou2 mou4 liu4", "So boring.", "", None, {"type": W, "focus": "無聊"}),
  ("佢好搞笑。", "keoi5 hou2 gaau2 siu3", "He's hilarious.", "", None, {"type": W, "focus": "搞笑"}),
  ("你好犀利！", "nei5 hou2 sai1 lei6", "You're amazing!", "", None, {"type": W, "focus": "犀利"}),
  ("好勁呀！", "hou2 ging6 aa3", "That's awesome!", "", None, {"type": W, "focus": "勁"}),
  ("呢間好抵食。", "ni1 gaan1 hou2 dai2 sik6", "This place is great value.", "抵 = worth it.", None, {"type": W, "focus": "抵"}),
  ("慘喇！", "caam2 laa3", "Oh no!", "", None, {"type": W, "focus": "慘"}),
  ("好煩呀。", "hou2 faan4 aa3", "So annoying.", "", None, {"type": W, "focus": "煩"}),
  ("傻瓜。", "so4 gwaa1", "Silly (affectionate).", "Teasing, between people who are close.", "Would you say 傻瓜 to him, or something else?", {"type": W, "focus": "傻"}),
  ("好嘈呀。", "hou2 cou4 aa3", "It's so noisy.", "", None, {"type": W, "focus": "嘈"}),
  ("好污糟。", "hou2 wu1 zou1", "It's really dirty.", "", None, {"type": W, "focus": "污糟"}),
  ("你瘦咗喎。", "nei5 sau3 zo2 wo3", "You've lost weight.", "Family members comment on weight openly; it's usually meant kindly.", None, {"type": W, "focus": "瘦"}),
  ("我肥咗。", "ngo5 fei4 zo2", "I've put on weight.", "", None, {"type": W, "focus": "肥"}),
  ("我同佢好熟。", "ngo5 tung4 keoi5 hou2 suk6", "She and I are close.", "熟 = familiar, close; also 'cooked'.", None, {"alts": ["佢同我好熟。"], "type": W, "focus": "熟"}),
  ("部冷氣壞咗。", "bou6 laang5 hei3 waai6 zo2", "The air-con's broken.", "", None, {"type": W, "focus": "壞"}),
  ("好正！", "hou2 zeng3", "Brilliant!", "", None, {"type": W, "focus": "正"}),
 ])

# ---------------- COPPER: sentence patterns (Vocab section) ----------------
# Each pattern is practised by building different sentences that use it ("examples": hanzi,
# Jyutping, English, accepted alternative orders). Alternative orders are drafts for Valerie.
topic("t62", "copper", "Sentence patterns", "detailed",
 ["Build sentences with the core Cantonese patterns, using different words each time",
  "Know when Cantonese allows more than one word order"],
 "Build your own sentences with the patterns she uses every day.",
 [
  ("你沖咗涼未呀？", "nei5 cung1 zo2 loeng4 mei6 aa3", "Have you showered yet?", "Verb + 咗 ... 未 = have you done it yet? Answer with verb + 咗 (yes) or 未 (not yet).", None,
   {"type": "pattern", "focus": "咗…未", "examples": [
     ("你食咗飯未呀？", "nei5 sik6 zo2 faan6 mei6 aa3", "Have you eaten yet?", []),
     ("佢返咗嚟未呀？", "keoi5 faan1 zo2 lai4 mei6 aa3", "Is she back yet?", []),
     ("你買咗嘢未呀？", "nei5 maai5 zo2 je5 mei6 aa3", "Have you done the shopping yet?", []),
     ("你諗咗未呀？", "nei5 nam2 zo2 mei6 aa3", "Have you thought about it yet?", [])]}),
  ("你有冇食藥呀？", "nei5 jau5 mou5 sik6 joek6 aa3", "Did you take your medicine?", "有冇 + verb = did you (do it)? Answer 有 (yes) or 冇 (no).", None,
   {"type": "pattern", "focus": "有冇", "examples": [
     ("你有冇見到佢呀？", "nei5 jau5 mou5 gin3 dou2 keoi5 aa3", "Did you see her?", []),
     ("你有冇錢呀？", "nei5 jau5 mou5 cin2 aa3", "Have you got any money?", []),
     ("佢有冇講呀？", "keoi5 jau5 mou5 gong2 aa3", "Did she say?", []),
     ("你有冇去過香港呀？", "nei5 jau5 mou5 heoi3 gwo3 hoeng1 gong2 aa3", "Have you ever been to Hong Kong?", [])]}),
  ("你食先。", "nei5 sik6 sin1", "You eat first.", "Verb + 先 = do it first. 先 can also go before the verb.", None,
   {"type": "pattern", "focus": "verb + 先", "alts": ["你先食。"], "examples": [
     ("我沖涼先。", "ngo5 cung1 loeng4 sin1", "I'll shower first.", ["我先沖涼。"]),
     ("你行先啦。", "nei5 haang4 sin1 laa1", "You go first.", ["你先行啦。"]),
     ("等我諗吓先。", "dang2 ngo5 nam2 haa5 sin1", "Let me think about it first.", [])]}),
  ("呢本書我睇咗喇。", "ni1 bun2 syu1 ngo5 tai2 zo2 laa3", "I've read this book.", "Topic first: Cantonese often puts the thing you're talking about at the front.", None,
   {"type": "pattern", "focus": "topic first", "alts": ["我睇咗呢本書喇。"], "examples": [
     ("啲餸我煮咗喇。", "di1 sung3 ngo5 zyu2 zo2 laa3", "I've cooked the dishes.", ["我煮咗啲餸喇。"]),
     ("嗰套戲我未睇。", "go2 tou3 hei3 ngo5 mei6 tai2", "I haven't seen that film.", ["我未睇嗰套戲。"]),
     ("廣東話我識少少。", "gwong2 dung1 waa2 ngo5 sik1 siu2 siu2", "I know a little Cantonese.", ["我識少少廣東話。"])]}),
  ("我聽日返工。", "ngo5 ting1 jat6 faan1 gung1", "I'm working tomorrow.", "Time words go before the verb, either before or after the person.", None,
   {"type": "pattern", "focus": "time before the verb", "alts": ["聽日我返工。"], "examples": [
     ("今晚我哋出去食飯。", "gam1 maan5 ngo5 dei6 ceot1 heoi3 sik6 faan6", "We're going out to eat tonight.", ["我哋今晚出去食飯。"]),
     ("佢尋日嚟咗。", "keoi5 cam4 jat6 lai4 zo2", "She came yesterday.", ["尋日佢嚟咗。"])]}),
  ("佢比我高。", "keoi5 bei2 ngo5 gou1", "She's taller than me.", "A 比 B + adjective = A is more ... than B.", None,
   {"type": "pattern", "focus": "比", "examples": [
     ("今日比尋日凍。", "gam1 jat6 bei2 cam4 jat6 dung3", "Today is colder than yesterday.", []),
     ("呢間比嗰間平。", "ni1 gaan1 bei2 go2 gaan1 peng4", "This place is cheaper than that one.", [])]}),
  ("佢講得好快。", "keoi5 gong2 dak1 hou2 faai3", "She talks really fast.", "Verb + 得 + description = how well or how something is done.", None,
   {"type": "pattern", "focus": "verb + 得", "examples": [
     ("你煮得好好食。", "nei5 zyu2 dak1 hou2 hou2 sik6", "You cook really well.", []),
     ("我瞓得唔好。", "ngo5 fan3 dak1 m4 hou2", "I didn't sleep well.", [])]}),
  ("我食緊飯。", "ngo5 sik6 gan2 faan6", "I'm eating.", "Verb + 緊 = in the middle of doing it.", None,
   {"type": "pattern", "focus": "verb + 緊", "examples": [
     ("佢沖緊涼。", "keoi5 cung1 gan2 loeng4", "She's in the shower.", []),
     ("我哋傾緊偈。", "ngo5 dei6 king1 gan2 gai2", "We're chatting.", [])]}),
  ("我食過。", "ngo5 sik6 gwo3", "I've tried it before.", "Verb + 過 = have ever done it.", None,
   {"type": "pattern", "focus": "verb + 過", "examples": [
     ("你去過澳門未呀？", "nei5 heoi3 gwo3 ou3 mun2 mei6 aa3", "Have you been to Macau?", []),
     ("我未見過佢。", "ngo5 mei6 gin3 gwo3 keoi5", "I've never met her.", [])]}),
 ])

# ---------------- New outline topics (planned, not yet written) ----------------
def planned(tid, tier, title, can_do, scenario):
    topic(tid, tier, title, "outline", can_do, scenario, [])

# Bronze
planned("t44", "bronze", "Clothes and what to wear", ["Talk about clothes, sizes and what to wear for the weather"], "Get dressed for a family dinner and a hot day out.")
planned("t45", "bronze", "The body and feeling unwell", ["Name parts of the body and say what hurts"], "Tell her you've got a headache and a sore throat.")
planned("t46", "bronze", "Hobbies and free time", ["Talk about what you like doing at weekends"], "Plan a free Sunday together.")
planned("t47", "bronze", "Colours, shapes and sizes", ["Describe things by colour, size and shape"], "Find the right thing in a shop by describing it.")
planned("t48", "bronze", "Core words: Bronze", ["Know the common everyday words that don't belong to one topic"], "Words met inside short sentences, in frequency order.")
# Silver
planned("t49", "silver", "Renting and moving flat", ["View a flat, ask about rent, deal with a landlord"], "View a flat in Hong Kong and ask the right questions.")
planned("t50", "silver", "Travel and holidays", ["Plan a trip and talk about past travel"], "Plan a weekend in Macau.")
planned("t51", "silver", "Money and bills", ["Handle bills, banks and splitting costs"], "Split a restaurant bill and pay utilities.")
planned("t52", "silver", "Hong Kong food in depth", ["Order confidently and talk about dishes and tastes"], "Order a full family meal at a Chinese restaurant.")
planned("t53", "silver", "Core words: Silver", ["Know the common everyday words that don't belong to one topic"], "Words met inside short sentences, in frequency order.")
# Gold
planned("t54", "gold", "Hong Kong news and social issues", ["Follow and discuss local news"], "Talk about the evening news with her parents.")
planned("t55", "gold", "Relationships and feelings in depth", ["Talk about feelings, worries and hopes"], "Talk through a hard week together.")
planned("t56", "gold", "Technology and phones", ["Talk about apps, gadgets and fixing things"], "Help her dad with his phone.")
planned("t57", "gold", "Core words: Gold", ["Know the common everyday words that don't belong to one topic"], "Words met inside short sentences, in frequency order.")
# Platinum
planned("t58", "platinum", "Four-character expressions and idioms", ["Understand and use the idioms that come up in conversation"], "Catch the idioms in a family argument or a speech.")
planned("t59", "platinum", "Written Chinese read aloud", ["Understand formal written Chinese read aloud in Cantonese (news, signs, letters)"], "Follow the TV news and read an official letter.")
planned("t60", "platinum", "Hong Kong history and culture", ["Talk about Hong Kong's past and present"], "Hold your own when her family talks about old Hong Kong.")
planned("t61", "platinum", "Core words: Platinum", ["Know the long tail of everyday words"], "Words met inside short sentences, in frequency order.")

# Learning order. Topics unlock in this order; detailed topics must come before outlines in
# each tier or the outlines block them. Topic ids are permanent; only this order changes.
TOPIC_ORDER = [
    # Copper
    "t01", "t02", "t40", "t03", "t04", "t38", "t05", "t06", "t42", "t07", "t39", "t41", "t14", "t43", "t62",
    # Bronze
    "t08", "t09", "t10", "t11", "t12", "t13", "t15", "t16", "t17", "t20", "t44", "t45", "t46", "t47", "t48",
    # Silver
    "t18", "t19", "t21", "t22", "t23", "t24", "t25", "t26", "t49", "t50", "t51", "t52", "t53",
    # Gold
    "t27", "t28", "t29", "t30", "t31", "t32", "t33", "t54", "t55", "t56", "t57",
    # Platinum
    "t34", "t35", "t36", "t37", "t58", "t59", "t60", "t61",
    # Interface words (outside the learning chain)
    "ui",
]
