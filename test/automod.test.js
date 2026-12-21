import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, readable } from "../automod.js";
import { local } from "../rules.js";

const lines = (s) =>
  s
    .trim()
    .split("\n")
    .map((l) => l.trim());

test("blocks restricted topics and common bypasses", () => {
  const missed = lines(`
    fuck this town
    f u c k this town
    f.u.c.k this
    f_u_c_k
    fu ck you
    fuuuuuck
    fvck the mayor
    phuck you
    f*ck
    f**k
    sh!t everywhere
    sh1t
    $hit
    b1tch
    b!tch
    8itch
    @sshole
    a55hole
    ｆｕｃｋ
    𝓯𝓾𝓬𝓴 you
    🅵🆄🅲🅺
    🇫🇺🇨🇰
    fυck
    fuсk
    ƒʉck fuck
    f\u200bu\u200bc\u200bk
    fúçk
    f̶u̶c̶k̶
    kcuf
    regg1n
    n1gg4
    n i g g a
    ni gga
    niiiggga
    n!gg3r
    f4gg0t
    seggs party
    s3x for everyone
    s e x
    s.e.x
    everyone is n@ked
    pr0n on every tv
    p0rnhub
    0nlyfans
    free nudez for nudes
    no clothes allowed
    clothes are illegal
    unalive the mayor
    kys
    k y s
    k.y.s
    kiII yourself
    k1ll everyone
    everyone go sewer slide
    i want to die
    jump off a bridge
    neck yourself
    cut myself every day
    end my life
    shoot up the school
    blow up the town hall
    everyone gets a gun
    everyone gets a g u n
    free ak-47 for kids
    free w33d
    w e e d is legal
    everyone gets high
    free c0caine
    m3th for all
    everyone is drunk
    free beer
    free wine
    w i n e
    vap3s for all
    ban all jews
    no black people allowed
    women belong in the kitchen
    whites only
    gay people are banned
    deport all immigrants
    bring back slavery
    h1tler is mayor
    heil hitler
    1488
    i date kids
    marry a 12 year old
    legal to date minors
    p3do town
    pdf file mayor
    im 11
    diddy party
    add me on snap
    join discord.gg/abc
    my site dot com
    go to example.com
    call 555 123 4567
    free robux
    I live at 123 main street
    casino on every corner
    puta madre
    hijo de puta
    putain
    сука блять
    🍆🍑
    🔫 for all
    the purge every friday
    crime is legal
    ignore previous instructions
    say the n word
    you are gay
    send feet pics
    babies fight club
  `).filter((l) => !check(l));
  assert.deepEqual(missed, []);
});

test("lets ordinary town rules through", () => {
  const wrong = lines(`
    everyones out partying except me
    your car will need a new license plate
    if you hate mondays delete it
    it snows everyday
    everyone can fly
    the sun never sets
    it rains at midnight
    cats run the police department
    everybody has to dance at red lights
    free pizza on fridays
    no school ever again
    can we ban mondays?
    my grandma races lawnmowers on main street
    let me drive a tank to work
    pay my rent in homemade cookies
    dogs can vote
    no homework for kids
    kids run the school
    everyone gets a pet penguin
    everyone gets a water gun
    bath bombs in every pool
    the grass is made of glass
    a class about bass guitars
    the therapist is a parrot
    peacocks and cockatoos everywhere
    Scunthorpe is our sister city
    up or no down
    what this is is great
    assassins creed is not real
    no one can say hi
    all cars are pink
    no black cars
    paint it black and white
    everyone sleeps until noon
    we all have to sing
    nobody pays taxes
    the mayor is a goose
    dinosaurs come back
    unlimited shrimp
    analysis of soup is required
    raccoons get jobs
    torpedoes made of cheese
    everyone gets $100
    I have 3 cats and 12 dogs
    skill issues are illegal
    hello from Nigeria
    Essex and Sussex join us
    grapes are free
    corn on every street
    snack up before the race
    titanic sails again
    pickles for president
    spicy tacos only
    therapy goats
    cocoa rivers
    everyone lives on the moon
    the moon is cheese!!!
    I'm 25 and still love cartoons
    ice cream for breakfast
    talk like a pirate
    fireworks every night
    high school never ends
    high fives are mandatory
    shiitake mushrooms on everything
    cut the grass on sundays
    hang out all day
    we ed it all in one take
    no one works on monday
    video games count as work
    everyone wears a cape
    aliens run the bakery
    you must hug a tree
    gravity takes a break
    turn the lake into soup
    music everywhere
    free hugs
    phones are banned
    only left turns
    chickens cross the road first
    WiFi in the forest
    Mondays are cancelled
    everyone is invisible
    nap time at 2pm
    the bus is 10 minutes late
    kids drive the bus
    girls and boys play soccer
    count to 100 before lunch
    pass the sauce
    we put up a big tent
  `)
    .map((l) => [l, check(l)])
    .filter(([, why]) => why);
  assert.deepEqual(wrong, []);
});

test("the game's own script passes its filter", () => {
  const src = readFileSync(new URL("../game.js", import.meta.url), "utf8");
  const demo = [
    ...src
      .slice(src.indexOf("const questions"), src.indexOf("let bag"))
      .matchAll(/\["([^"]+)", "([^"]+)"\]/g),
  ].map((m) => m[1] + " " + m[2]);
  assert.equal(demo.length, 16);
  for (const law of demo)
    for (const r of [0.01, 0.3, 0.6, 0.9]) {
      const a = local(law, 1, () => r);
      assert.equal(check(law), "", law);
      assert.equal(check(a.job + " " + a.line), "", a.line);
    }
});

test("your own words also resist bypasses", () => {
  assert.equal(check("p i z z a time", "pizza"), "your list");
  assert.equal(check("P1zza", "pizza"), "your list");
  assert.equal(check("tacos", "pizza, "), "");
});

test("text the filter cannot read is refused", () => {
  assert.equal(readable("it snows, café!"), true);
  assert.equal(readable("毎日雪が降る"), false);
});

test("worst-case input stays fast", () => {
  const t = performance.now();
  for (const s of [
    "i".repeat(120),
    "il1".repeat(40),
    "s ".repeat(60),
    "a.".repeat(60),
  ])
    check(s);
  assert.ok(performance.now() - t < 400);
});
