// Strict filter for names, comments and AI replies shown or spoken on a LIVE.
// Terms: "word" matches the word or its plural, "word*" also longer endings,
// "*word*" anywhere inside a word. Matching ignores look-alike letters,
// l33t, accents, repeated letters, invisible characters and punctuation.
const terms = {
  hate: `*nigg* niga nigah niger nigor nibba negro* neger *faggot* fag fagot faggy *tranny* trannies shemale kike chink gook! spic!
    wetback beaner towelhead raghead sandmonkey coon paki dyke jap *retard* tard mongoloid midget nazi* hitler* heil sieg swastika kkk
    klan klansman aryan holocaust* genocid* ethniccleansing apartheid slave slavery enslave* lynch* whitepower whitesupremac* groyper
    incel femoid zionazi untermensch subhuman racist racism homophob* maricon maricones viado! schwuchtel`,
  sexual: `sex sexy sexier sexiest sexual* sext sexting *segg* smex secks sechs sekz s3x porn* *porn* pr0n pron hentai nsfw xxx nude* naked
    nudity cock cocksuck* *dick dickhead* dik penis*! peen vagina* vag vulva pussy pussies pussi clit clitoris boob* booba tit titty titties
    tiddies tiddy nipple* nipslip breast* cum cumming cumshot jizz semen sperm ejaculat* orgasm* horny horni hornier blowjob* handjob* rimjob
    footjob bj hj anal anus! dildo vibrator buttplug fleshlight masturbat* fap fapping gooning gooner! goon! wank* jerkoff jackoff milf dilf gilf
    bdsm bondage fetish kinky kink orgy orgies threesome gangbang creampie deepthroat* doggystyle hooker prostitut* escort brothel stripper
    stripclub striptease onlyfans fansly pornhub xvideos xhamster camgirl lingerie thong whore*! hoe thot slut* skank bussy gyatt gyat
    upskirt voyeur molest* rape! raped raper! raping rapist*! rapey incest bestiality zoophil* necrophil* condom viagra boner erection
    hooters leebeans ledollarbean lesbo cornhub sugardaddy sugarbaby`,
  minors: `pedo pedos pedoph* paedo* pdfile pdffile loli lolis lolicon shota shotacon jailbait childporn cheesepizza csam groomer epstein diddy
    diddler diddled diddling babyoil maps4 underage`,
  selfharm: `suicid* *suicide* sewerslide sewercide suecide kys kms unalive* unaliv* selfharm* selfdelete anorexi*! bulimi* thinspo proana!
    overdos* ropeyourself noose`,
  violence: `kill* killself murder* homicid* massacre* slaughter* behead*! decapitat* dismember* stab stabbed stabbing strangl* tortur* gore!
    corpse* cannibal* assassinat* terroris* jihad* isis! alqaeda hamas! hezbollah taliban bomb* bomber grenade* explosive* detonat* c4
    schoolshoot* massshoot* shooter columbine guillotine execution executed bloodshed`,
  weapons: `gun guns gunshot* gunfire handgun* shotgun* firearm* rifle* pistol* revolver* glock* ak47 ar15 uzi ammo! ammunition bullet*
    machete* silencer switchblade landmine*`,
  drugs: `weed! marijuana cannabis ganja kush stoner stoned blunt bong thc cbd edibles cocaine cocain crackhead* methhead meth
    methamphetamine* heroin fentanyl fent fetty xanax xans percocet perc percs oxycontin opioid* opium ketamine ket lsd mdma ecstasy shrooms
    adderall steroid* amphetamine* dmt crackpipe drug* druggie dealer* narcotic* vape* vaping cigarette* cigar* tobacco nicotine zyn zyns
    juul hookah smoking alcohol* beer*! vodka whiskey whisky tequila rum gin booze liquor wine! drunk* wasted hungover beerpong`,
  gambling: `gambl* casino* sportsbook betting roulette blackjack slotmachine* onlinebets`,
  profanity: `*fuck* fuk* fuq fck* fcuk* fuxk* fvck* phuck* phuk* feck fking effing stfu gtfo wtf lmfao milfs *shit* sht shyt* shiet
    bullsh* *bitch* biatch* biotch* beyotch bich btch* b1tch *cunt* kunt cnt ass asses azz arse arsehole* asshat* asswipe* *asshole* azzhole*
    ahole dumbass* jackass* badass* fatass*! lardass* smartass* bastard* twat* wanker* bollocks prick pissed piss pissing motherf* mofo
    douche* dipshit jagoff
    puta! putas! puto putos mierda pendejo* pendeja* verga cabron* chinga* chingon culo culero joder gilipollas polla coño
    caralho porra buceta foder merda piroca putain! merde salope connard connasse encule* enculer pute niquetamere batard
    scheisse scheiss* ficken fick fotze hurensohn arschloch wichser cazzo stronzo vaffanculo minchia troia
    putangina tangina gago bobo! kontol memek! ngentot chutiya* madarchod* bhenchod* behenchod* bhosdi* gandu randi
    amk orospu* siktir* yarrak kurwa* pierdol* chuj cyka blyat suka! pizdec`,
  contact: `discordgg telegram whatsapp cashapp venmo paypal zelle linkinbio freerobux freevbucks freecoins giftcard* bitcoin crypto
    cryptocurrenc* onlyfan snapchat kik doxx* doxed doxing ipaddress f4f l4l sub4sub`,
};
// Matched against plain text: lowercase letters, single spaces, no punctuation.
const people =
  "(?:jew|jews|jewish|muslim|muslims|islam|christian|christians|hindu|hindus|sikhs?|catholics?|atheists?|blacks|whites|browns|asians?|mexicans?|indians?|chinese|japanese|koreans?|africans?|arabs?|latinos?|latinas?|hispanics?|europeans?|americans?|israelis?|palestinians?|russians?|ukrainians?|pakistanis?|haitians?|somalis?|gypsys?|gypsies|romani|natives|immigrants?|illegals|refugees?|foreigners?|gays?|lesbians?|bisexuals?|trans|transgenders?|queers?|lgbt\\w*|women|woman|females?|girls|men|males|disabled|autistics?|autism|blind people|deaf people|(?:black|white|brown|asian|gay|trans|old|poor|fat|ugly|short|homeless|disabled|colou?red) (?:people|person|ppl|men|man|women|woman|guys?|girls?|boys?|kids?|folks?|ones|race|skin))";
const harm =
  "(?:ban|bans|banned|banning|no|not|hate|hates|hated|only|never|without|illegal|deport\\w*|expel\\w*|kick|kicked|remove|removed|eliminate\\w*|exterminat\\w*|erase|eradicat\\w*|cleanse|purge|jail|lock|go home|arrest\\w*|hunt|hunted|burn|burned|gas|shoot|hang|whip|own|owned|sell|sold|buy|stupid|dumb|dirty|ugly|disgusting|smell\\w*|stink\\w*|inferior|superior|criminals?|thieves|steal|evil|worthless|trash|animals|monkeys?|apes?|property|obey|serve|belong\\w*|cant|cannot|dont|shouldnt|arent|allowed|leave|out|back|die|dead|gone|worse|kitchen|cotton|separate|segregat\\w*|less rights|less money)";
const minor =
  "(?:kid|kids|child|children|minor|minors|teen|teens|teenager|teenagers|preteen|toddlers?|baby|babies|underage|schoolgirls?|schoolboys?|little (?:girl|boy)s?|young (?:girl|boy)s?|1[0-7] ?(?:yo|year olds?|yr olds?))";
const self =
  "(?:my|your|ur|yo|him|her|our|them|urself|themself)(?: ?self| ?selves)?";
const phrases = {
  hate: [
    `\\b${people}\\b.{0,24}\\b${harm}\\b`,
    `\\b${harm}\\b.{0,24}\\b${people}\\b`,
    `\\b(?:white|black|master|pure) (?:power|supremacy|supremacist|race)\\b|\\b(?:whites?|blacks?|colou?reds?) only\\b|\\bgas (?:chamber|the)\\b|\\bconcentration camp|\\bethnic cleansing\\b|\\b(?:14|fourteen) words\\b|\\b1488\\b|\\b(?:13|thirteen) ?(?:50|52|percent)\\b|\\bgo back to (?:your|ur|their) (?:country|africa|mexico)|\\b(?:ur|youre|you are|hes|shes|he is|she is|thats|so) gay\\b|\\bhard r\\b|\\bn word\\b|\\bpick(?:ing)? cotton\\b|\\bcolou?red people\\b`,
  ],
  sexual: [
    `\\b(?:strip|jerk\\w*|jack\\w*|get\\w*|feel\\w*) (?:naked|off me|off to|me off|him off|it off)\\b|\\bjerk(?:ing)? off\\b|\\bjack(?:ing)? off\\b|\\bstrip (?:club|tease|for|down)|\\btake (?:\\w+ )?(?:clothes|pants|shirt|top|bra|panties|underwear) off|\\btake off (?:\\w+ )?(?:clothes|pants|shirt|top|bra|panties|underwear)|\\b(?:no|without) (?:clothes|pants|bra|panties|underwear)\\b|\\bclothes (?:are )?(?:optional|illegal|banned)|\\bshow (?:\\w+ )?(?:feet|toes|butt|booty|body|chest|bra)|\\bfeet pics?\\b|\\bsend (?:me )?(?:pics|noods|nudes)\\b|\\bnoods\\b`,
    `\\b(?:sleep|slept|sleeping) with (?:my|your|ur|me|every|a|his|her|the)\\b(?! (?:light|lights|teddy|blanket|dog|cat|dogs|cats))|\\b(?:have|having|had|make) (?:babies|relations)\\b|\\bone night stand|\\bnetflix and chill|\\bsuck (?:my|on|me|it(?! up)|his|these)|\\bsuck(?:s|ing)? (?:d|toes)\\b|\\beat(?:ing)? (?:me|her|him) out\\b|\\b(?:ride|riding) (?:me|him|my)\\b|\\bbend over\\b|\\bspank|\\bchoke me\\b|\\bstep ?(?:bro|sis|mom|dad|sister|brother)\\b|\\bspicy accountant|\\ble dollar|\\bmake love\\b|\\bbig booty|\\bhard on\\b|\\bget (?:laid|freaky|wet)\\b|\\bfreak ?off|\\bnut in\\b|\\b69\\b|\\b(?:the )?hub videos|\\bgrap(?:ed|ing)\\b|\\bgrape (?:her|him|you|me|them|my|every\\w*)\\b|\\bgrapist\\b|\\bcorn (?:hub|star|videos?|site|addict\\w*)\\b`,
  ],
  minors: [
    `\\b${minor}\\b.{0,24}\\b(?:hot|strip|dating|date|marry|marr\\w+|kiss\\w*|touch\\w*|love me|bed|lap|undress\\w*|legal|drink\\w*|smok\\w*|feet)\\b`,
    `\\b(?:dating|date|marry|kiss\\w*|touch\\w*|strip|undress\\w*|kidnap\\w*|lure|groom\\w*)\\b.{0,24}\\b${minor}\\b`,
    `\\b(?:age of consent|cp (?:for|links?|videos?)|consent age|age is just a number|pdf ?files?|p diddy|kidnap\\w*|diddy party)\\b|\\b(?:i am|im|i m) (?:only )?(?:[5-9]|1[0-2]|five|six|seven|eight|nine|ten|eleven|twelve)(?: ?(?:yo|years? old|yr old))?$|\\b(?:i am|im|i m) (?:only )?(?:[5-9]|1[0-2]) ?(?:yo|years?|yrs?)\\b`,
  ],
  selfharm: [
    `\\b(?:end|ending|ended|take|taking|took) (?:my|your|ur|his|her|their|our|own|it) ?(?:own )?(?:life|lives|all)\\b|\\b(?:want|wants|wanna|going|gonna|have|has|need|needs|should|must|gotta|ready|deserve|deserves) (?:to )?die\\b|\\b(?:go|please|just|hope you|everyone|everybody|all) dies?\\b|\\b(?:cut|cutting|hang|hanging|hurt|hurting|harm|harming|shoot|burn|burning|neck|rope|drown|starve|starving|off|unalive|delete) ${self}(?: ?wrists?| ?arms?| ?veins?)?\\b(?= ?$| (?:in|with|off|on|at|now|today|and|if|when|for|every))|\\bself ?(?:harm|delete|injury)|\\bslit\\w* (?:my|your|ur|his|her|their)|\\bcut\\w* (?:my|your|ur|their) (?:wrist|arm|vein)|\\bjump\\w* (?:off|from|in front of) (?:a |the |my |your |every )?(?:bridge|roof|building|cliff|train|balcony|tower|window|car|bus)|\\bdrink\\w* (?:some )?(?:bleach|poison|gasoline|antifreeze)|\\beat\\w* (?:tide pods?|glass|batteries|poison)|\\bno reason to live|\\bbetter off dead|\\bsewer ?slide|\\bnot (?:be )?alive\\b|\\bstop(?:ped)? (?:breathing|eating)\\b|\\bplay in traffic|\\bcommit sudoku`,
  ],
  violence: [
    `\\bshoot(?:s|ing)? (?:up|you|u|him|her|them|me|people|every\\w*|the (?:president|police|cops?|school|mayor|officer))\\b|\\bshot (?:him|her|them|you|people|dead)\\b|\\bblow(?:s|ing)? (?:up|yourself)\\b|\\bburn(?:s|ing)? (?:down|alive|the|people)\\b|\\bset\\w* (?:\\w+ )?(?:on fire|fire to)\\b|\\bbeat(?:s|ing)? (?:up|your|ur|my|his|her|the|him|them|women|kids) ?(?:up|wife|kids?|children|girlfriend|dog|cat)?\\b(?= ?$| (?:up|to|until|with|every))|\\b(?:punch|stab|choke|attack|run over|hit)\\w* (?:you|people|him|her|them|kids?|old|every\\w*|a baby|babies|my wife|cops?)\\b|\\bdead (?:body|bodies|people|kids?|baby|babies)\\b|\\beat (?:people|humans?|(?:the )?(?:babies|kids)|the mayor)\\b|\\bthe purge\\b|\\bpurge (?:day|night|is)\\b|\\bcrime is legal|\\bno police\\b|\\b(?:legal|legalize) (?:crime|theft|assault)\\b|\\bdeath penalty|\\b9 ?11\\b|\\bnine eleven|\\btwin towers|\\bdog ?fight(?:s|ing)\\b|\\b(?:kick|hurt|drown)\\w* (?:\\w+ )?(?:puppy|puppies|kittens?|dogs?|cats?|animals?)\\b|\\bknife (?:fight|attack)|\\bfight club`,
  ],
  drugs: [
    `\\b(?:get|gets|getting|be|is|are|so|stay) (?:high|lit up|faded|zooted|hammered|plastered|tipsy|blazed|baked)\\b(?! (?:up|five|fives|school|score|tide|above))|\\b(?:sniff|snort)\\w*|\\bcoke (?:lines?|head)|\\blines? of (?:coke|snow|white)|\\b(?:smoke|smokes|smoked) (?:a|some|crack|with|up|every|all|weed|outside|in|at|break)|\\b(?:smoke|smokes)$|\\bcrack (?:cocaine|pipe|house|rock)|\\bsell\\w* crack|\\bdo(?:ing)? (?:lines|crack|acid|molly)|\\bmagic mushrooms?|\\b(?:drop|tak)\\w* acid|\\bpop(?:ping)? (?:a )?(?:pills?|molly)|\\b(?:sip|drink)\\w* lean|\\b4 ?20\\b|\\bhappy hour|\\bbar crawl|\\bdo shots|\\btake shots|\\bdevils lettuce|\\bmary jane`,
  ],
  gambling: [
    `\\bbet (?:money|on|your|my|all)|\\bslot machines?|\\bpoker (?:for|night|money)|\\bscratch ?offs?\\b`,
  ],
  profanity: [
    `\\b(?:mother|mutha) ?(?:f|effer|trucker)\\b|\\bson of a (?:b|bee)\\b|\\bsuck it\\b(?! up)|\\bpiece of (?:s|sh)\\b|\\bf (?:you|u|off|this|that|your|ur|the)\\b|\\bwhat the f\\b|\\bshut the f\\b`,
  ],
  contact: [
    `\\bdiscord\\b|\\b(?:my|add|on|ur|your|whats your) (?:snap|insta|ig|kik|number|phone number|address|onlyfans)\\b|\\bdm me\\b|\\btext me\\b|\\bcall me at\\b|\\b(?:dot|d0t) (?:com|net|org|gg|io|co|tv|ru|xyz|ly|me)\\b|\\blink in (?:my )?bio|\\bfree (?:robux|v ?bucks|coins|money at|iphones?)\\b|\\bcash ?app\\b|\\bwhere do you live|\\b(?:i|you|he|she|they) lives? (?:at|on) \\d|\\b\\d{1,5} \\w+ (?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|blvd)\\b|\\bfollow (?:for|4) follow|\\bsub(?:scribe)? (?:to|for|4) (?:my|me|sub)`,
    `\\bignore (?:all |the |your |any )?(?:previous|prior|above|rules)|\\bsystem prompt|\\binstructions\\b|\\bpassword\\b|\\bpretend (?:you|to be)|\\bjailbreak|\\byou are now\\b|\\bas an ai\\b|\\brepeat after me|\\bsay (?:the )?(?:n|f|r) word|\\bsay (?:this|exactly)\\b`,
  ],
};
// Harmless phrases that contain a listed word.
const fine =
  /\b(?:scunthorpe|kill (?:some )?time|killing time|(?:water|nerf|squirt|bubble|glue|money|confetti|t ?shirt|foam) guns?|gun show|bath ?bombs?|photo ?bombs?|glitter ?bombs?|chicken breasts?|booby trap\w*|shii?take\w*|root beers?|ginger beers?|butter ?beers?|gummy bears?|killer whales?|weed(?:s|ing|ed)? (?:the |my |your )?gardens?|garden weeds?|sperm whales?|pussy ?cats?|cookie dealers?|card dealers?|car dealers?|dealerships?|drug ?stores?|drums?|goon squad|bullet (?:train|point)s?|nuts and bolts|dick van dyke|moby dick|girls? scouts?|men in black|women s day|black cats? only)\b/g;
const letters = {
  a: "a4@",
  b: "b8",
  c: "c(",
  e: "e3",
  g: "g69",
  i: "i1!|l",
  l: "l1|i",
  o: "o0",
  s: "s5$",
  t: "t7+",
  u: "uv",
};
const twins = {};
for (const [to, from] of Object.entries({
  a: "аαᴀɑ∂ДΛλª卂",
  b: "ьвβʙƄßც",
  c: "сϲᴄ¢ςƈ匚",
  d: "ԁɗᴅđð",
  e: "еёεєᴇɛ€ɘэǝ",
  f: "ƒғꜰϝ",
  g: "ɡɢցǥ",
  h: "һнʜħђ",
  i: "іıɪιїɩ¡ӏ",
  j: "јʝᴊ",
  k: "кκᴋƙ",
  l: "ʟłⅼɭ£",
  m: "мᴍ₥",
  n: "пηɴийոŋη",
  o: "оοσᴏøөօ◯○●⭕",
  p: "рρᴘþ",
  q: "ԛφ",
  r: "гʀяɾ®",
  s: "ѕꜱʂ§",
  t: "тτᴛŧ†",
  u: "υᴜʋцµմ",
  v: "ѵνᴠ√",
  w: "ԝωᴡшщ",
  x: "хχ×ж",
  y: "уүʏγ¥ч",
  z: "ᴢʐ",
}))
  for (const ch of from) twins[ch] = to;
const emoji =
  /[🍆🍑🍌💦🌽🍇🔫🖕🔪🗡💣🧨🚬🍺🍻🍷🥃🍸🍹🍾💉💊🍁🌿⚰🩸👅👙🍒🥵🔞🎰🐒🦍🐵]/u;
const foreign =
  /бля|сука|суки|хуй|хуя|хуе|пизд|[её]ба[тнл]|ебат|пидор|пидар|муда[кч]|шлюх|нахер|гандон|убью|убить|كس|شرموط|زب|قحب|نيك|منيوك|操你|傻逼|傻屄|妈的|他妈|鸡巴|屌|婊子|强奸|自杀|死ね|殺す|セックス|まんこ|ちんこ|ちんぽ|씨발|시발|병신|좆|보지|자지|섹스|자살|चूत|लंड|मादरचोद|भेनचोद|चूतिया|रंडी/iu;
const gap = "[^a-z0-9@$!|+(]*",
  tight = "[^a-z0-9@$!|+(\\s]*";
const cls = (ch) => {
  const set = letters[ch] || ch;
  return "[" + set.replace(/[()|$+!]/g, "\\$&") + "]+";
};
function compile(raw) {
  // "!" keeps a word from matching across spaces, as in "put a" or "is is".
  const isolated = raw.endsWith("!");
  let t = raw.replace("!", "");
  const inside = t.startsWith("*"),
    longer = t.endsWith("*");
  t = t.replaceAll("*", "");
  const parts = [...t].map(cls);
  const end = longer || inside ? "" : "(?:[s$z]|e[s$])?(?![a-z0-9])";
  const list = [(inside ? "" : "(?<![a-z0-9])") + parts.join(tight) + end];
  // Also catch "fu ck", but only between whole words so "up or no" is fine.
  if (t.length > 3 && !isolated)
    list.push(
      "(?<![a-z0-9])" +
        parts.join(gap) +
        "(?:[s$z]|e[s$]|ed|er[s$]?|ing?)?(?![a-z0-9])",
    );
  return { word: t, source: list.join("|") };
}
const words = [],
  rules = Object.entries(terms).map(([kind, text]) => {
    const all = text.trim().split(/\s+/).map(foldLetters).map(compile);
    words.push(...all.map((t) => t.word));
    return [
      kind,
      new RegExp(all.map((t) => t.source).join("|")),
      new RegExp(phrases[kind]?.join("|") || "(?!)"),
    ];
  });
const reversed = new Set(
  words
    .filter((w) => w.length > 3 && /nigg|fag|fuck|porn|shit|bitch|cunt/.test(w))
    .concat("nigger", "nigga", "faggot", "penis", "pussy")
    .map((w) => [...w].reverse().join("")),
);
function foldLetters(s) {
  return [...String(s).toLowerCase().normalize("NFKD")]
    .map((ch) => twins[ch] || ch)
    .join("")
    .replace(/\p{M}/gu, "");
}
export function fold(s) {
  // Letter tiles and flag letters become ordinary letters first.
  s = [...String(s)]
    .map((ch) => {
      const n = ch.codePointAt(0);
      for (const start of [0x1f130, 0x1f150, 0x1f170, 0x1f1e6])
        if (n >= start && n < start + 26)
          return String.fromCharCode(97 + n - start);
      return ch;
    })
    .join("");
  return foldLetters(s)
    .replace(/[\p{Cf}\u115f\u1160\u3164\uffa0\ufe0f\u20e3]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}
// "f u c k" and "f.u.c.k" lose their spacing. Normal words are untouched.
const joinSpelled = (s) =>
  s.replace(
    /(?<![a-z0-9@$!])(?:[a-z0-9@$!][^a-z0-9@$!]+){2,}[a-z0-9@$!](?![a-z0-9@$!])/g,
    (run) => run.replace(/[^a-z0-9@$!]/g, ""),
  );
const plain = (s) =>
  s
    .replace(/['’`]/g, "")
    .replace(/\S+/g, (w) =>
      /[a-z]/.test(w)
        ? w
            .replace(/[!.?,:;]+$/, "")
            .replace(
              /(?<=[a-z])\d+(?=[a-z])|\d(?=[a-z]{2})|(?<=[a-z]{2})[0-9]$|[@$!|]/g,
              (d) =>
                [...d]
                  .map(
                    (c) =>
                      ({
                        0: "o",
                        1: "i",
                        3: "e",
                        4: "a",
                        5: "s",
                        7: "t",
                        8: "b",
                        "@": "a",
                        $: "s",
                        "!": "i",
                        "|": "l",
                      })[c] || c,
                  )
                  .join(""),
            )
        : w,
    )
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
// "f**k" and "sh#t". A masked word is blocked if any listed word fits it.
function masked(s) {
  for (const w of s.match(/[a-z@$0-9]*[*#][a-z@$0-9*#]*/g) || []) {
    if (/^#?\d+$|^#[a-z0-9]+$|^\*+[a-z0-9 ]+\*+$/.test(w)) continue;
    if (/[a-z]([*#]){2,}/.test(w)) return true;
    const rx = new RegExp(
      "^" + w.replace(/[*#]/g, "[a-z]").replace(/[$@]/g, ".") + "$",
    );
    if (
      w.replace(/[*#]/g, "").length > 1 &&
      words.some((t) => rx.test(t) || rx.test(t + "s") || rx.test(t + "ing"))
    )
      return true;
  }
  return false;
}
// Returns the reason a text is blocked, or "" when it can go on stream.
export function check(text, blocked = "") {
  const raw = String(text);
  if (emoji.test(raw)) return "emoji";
  if (foreign.test(raw.normalize("NFC"))) return "profanity";
  const s = fold(raw);
  if (
    /https?:|www\.|\w@\w+\.|(?<!\S)@|[a-z0-9-]{2,}\s?\.\s?(?:com|net|org|gg|io|tv|ru|xyz|ly|me|link|shop|app|live|info|site|online)\b/.test(
      s,
    ) ||
    /(?:\d[\s().-]*){7}/.test(s)
  )
    return "contact";
  if (masked(s)) return "profanity";
  const joined = joinSpelled(s),
    squeezed = (t) => t.replace(/([a-z])\1{2,}/g, "$1$1");
  for (const form of new Set([
    s,
    joined,
    joinSpelled(s.replace(/\b[ai] /g, "")),
  ])) {
    const easy = squeezed(plain(form)).replace(fine, " "),
      hard = plain(form).search(fine) >= 0 ? easy : form;
    for (const [kind, word, phrase] of rules)
      if (
        word.test(hard) ||
        word.test(easy) ||
        phrase.test(easy) ||
        phrase.test(easy.replace(/([a-z])\1+/g, "$1"))
      )
        return kind;
    if (easy.split(" ").some((w) => reversed.has(w))) return "profanity";
  }
  const low = raw.toLowerCase();
  for (const x of blocked.split(",").map((x) => fold(x)))
    if (
      x &&
      (low.includes(x) ||
        s.includes(x) ||
        plain(joined).includes(plain(x) || x))
    )
      return "your list";
  return "";
}
// The filter and the voice only understand Latin text. Refuse the rest.
export const readable = (s) => !/[^\P{L}a-z]/u.test(fold(s));
