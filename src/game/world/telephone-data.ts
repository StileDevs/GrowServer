/**
 * Static telephone data and pure helpers transcribed from the official
 * Growtopia server binary.
 */

import { Collection } from "../../utils/collection";

export interface PhoneCallChoice {
  label: string;
  text: string;
  target: number;
  condition: number;
  actionType: number;
  count: number;
  itemId: number;
}

export interface PhonePage {
  number: number;
  name: string;
  icon: number;
  text: string;
  type: number;
  field24: number;
  field28: number;
  choices: PhoneCallChoice[];
}

export interface SalesmanPrize {
  itemId: number;
  weight: number;
}

export interface SalesmanDef {
  id: string;
  listPage: number;
  itemPage: number;
  category: number;
  minPrice: number;
  roundingDivisor: number;
  multiplier: number;
  currencyBaseItem: number;
  currencyHundredItem: number;
  overridePrice: number;
  roundingFlag: number;
  currencyName: string;
  shortSuffix: string;
  exampleString: string;
  prizes: SalesmanPrize[];
}

export interface CrazyJimGoal {
  type: number;
  value: number;
  itemId: number;
  min: number;
  max: number;
}

export const PHONE_PAGES: readonly PhonePage[] = [
  {"number": -1, "name": "Disconnected", "icon": 774, "text": "The number you have tried to reach is disconnected. Please check yourself before you wreck yourself.", "type": 0, "field24": 0, "field28": 0, "choices": []},
  {"number": -2, "name": "Telephone", "icon": 3898, "text": "Dial a number to call somebody in Growtopia. Phone numbers have 5 digits. Most numbers are not in service!", "type": 0, "field24": 0, "field28": 0, "choices": []},
  {"number": 0, "name": "Operator", "icon": 3898, "text": "Operator! Who would you like to be connected to?", "type": 6, "field24": 0, "field28": 0, "choices": []},
  {"number": -9, "name": "Operator", "icon": 3898, "text": "You wanna talk to Locke, that old coot? Well for sure I don't know where he is, but if YOU happen to find him, you be sure to ask him about `3Old Gertie``! Maybe that'll remind him of where his bread is buttered. Ah, we had good times once upon a blue moon... that jerk.", "type": 0, "field24": 0, "field28": 0, "choices": []},
  {"number": 2893, "name": "GrowTech Pharma", "icon": 764, "text": "GrowTech Pharmaceuticals. Press 2 to hear a list of reasons why you should have pressed 3. Press 3 to press 2. Press 4 if you're a rebel.", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "*BOOP* 2", "text": "", "target": -13, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "*BEEP* 3", "text": "", "target": -13, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "*BAHP* 4", "text": "", "target": -14, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "0 for a representative", "text": "", "target": -15, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -13, "name": "Reasons you should have pressed 3", "icon": 764, "text": "1. The 3 button is easier for an average thumb to reach than the 2 button.<CR>2. Since we just said that pressing 2 was going to do nothing but give a list of reasons to press 3.<CR>3. Pressing 3 is equivalent to pressing 2, but it's more exciting by exactly 1.", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "Press * to return to main menu", "text": "", "target": 2893, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -14, "name": "You're a rebel", "icon": 764, "text": "Get a job, you hippie.", "type": 0, "field24": 0, "field28": 0, "choices": []},
  {"number": -15, "name": "Representative", "icon": 764, "text": "We're sorry, all our representatives are currently assisting nobody at all, but they don't feel like assisting you either. Please hold for the next operator that feels like talking to you.", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "<keep waiting>", "text": "", "target": -15, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": 12345, "name": "Crazy Jim's Quest Emporium", "icon": 3902, "text": "HEEEEYYY there Growtopian! I'm Crazy Jim, and my quests are so crazy they're KERRRRAAAAZZY!! And that is clearly very crazy, so please, be cautious around them. What can I do ya for, partner?", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "Daily Quest", "text": "", "target": -3, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Goals", "text": "", "target": -4, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Epic Quests", "text": "", "target": -5, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Biweekly Soul Quests", "text": "", "target": -29, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -3, "name": "Crazy Jim's Daily Quest", "icon": 3902, "text": "", "type": 1, "field24": 0, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 12345, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -4, "name": "Crazy Jim: Life Coach", "icon": 3902, "text": "", "type": 2, "field24": 0, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 12345, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -5, "name": "Crazy Jim's Epic Quests", "icon": 3902, "text": "", "type": 3, "field24": 0, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 12345, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -29, "name": "Crazy Jim's Soul Stone Quest", "icon": 3902, "text": "", "type": 11, "field24": 0, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 12345, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -10, "name": "Crazy Jim Believes In You!", "icon": 3902, "text": "", "type": 7, "field24": 0, "field28": 0, "choices": []},
  {"number": -11, "name": "Crazy Jim: Delivery", "icon": 3902, "text": "", "type": 9, "field24": 0, "field28": 0, "choices": []},
  {"number": -12, "name": "Crazy Jim: Goal Complete!", "icon": 3902, "text": "", "type": 8, "field24": 0, "field28": 0, "choices": []},
  {"number": 30912, "name": "Growtopizza", "icon": 964, "text": "Hello, this is Growtopizza, we cook 'em when you book 'em. What would you like to order, sir or ma'am?", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "1 Slice of Supreme With Cheese (costs 1 Big Lock)", "text": "", "target": -6, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "1 Slice of Supreme With Cheese<CR>(costs 1 Big Lock)", "text": "", "target": -6, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -6, "name": "Growtopizza", "icon": 964, "text": "Your total comes to 1 Big Lock. Will that be all tonight?", "type": 4, "field24": 1, "field28": 204, "choices": [{"label": "Thank you!", "text": "Wow, that's fast delivery!", "target": -1, "condition": 1, "actionType": 2, "count": 1, "itemId": 964}, {"label": "Nevermind", "text": "Okay, then what would you like, sir or ma'am?", "target": 30912, "condition": 0, "actionType": 3, "count": 0, "itemId": 0}]},
  {"number": 41100, "name": "Mysterious Voice", "icon": 1226, "text": "<there's a low growl on the line. Every few seconds, something thumps in the background. You can hear ragged, hungry breathing. After several seconds, a crackling computerized voice recites a series of letters><CR><CR>. . . .", "type": 5, "field24": 0, "field28": 0, "choices": []},
  {"number": -7, "name": "Warehouse", "icon": 3090, "text": "Yup, this is the warehouse. Whatcha need?", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "Uh, nothing.", "text": "", "target": -1, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": 53785, "name": "Sales-Man", "icon": 4358, "text": "It is I, Sales-Man, savior of the wealthy! Let me rescue you from your riches. What would you like to buy today?", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "Surgery Items", "text": "", "target": -16, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Wolfworld Items", "text": "", "target": -17, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Zombie Defense Items", "text": "", "target": -25, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Cooking Items", "text": "", "target": -26, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -16, "name": "Sales-Man: Surgery", "icon": 4358, "text": "Excellent! I'm happy to sell you rare and precious Surgery prizes in exchange for Caduceus medals.", "type": 10, "field24": 1, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 53785, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -17, "name": "Sales-Man: Wolfworld", "icon": 4358, "text": "Excellent! I'm happy to sell you rare and precious Wolfworld prizes in exchange for Wolf Tickets.", "type": 10, "field24": 2, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 53785, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -25, "name": "Sales-Man: Zombie Defense", "icon": 4358, "text": "Excellent! I'm happy to sell you Zombie Defense supplies in exchange for Zombie Brains.", "type": 10, "field24": 3, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 53785, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -26, "name": "Sales-Man: Cooking", "icon": 4358, "text": "Excellent! I'm happy to sell you Cooking supplies in exchange for Mac n' Cheese Stars.", "type": 10, "field24": 4, "field28": 0, "choices": [{"label": "Back", "text": "", "target": 53785, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -18, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 10, "field28": 0, "choices": []},
  {"number": -19, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 11, "field28": 0, "choices": []},
  {"number": -20, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 12, "field28": 0, "choices": []},
  {"number": -21, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 13, "field28": 0, "choices": []},
  {"number": -23, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 14, "field28": 0, "choices": []},
  {"number": -24, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 15, "field28": 0, "choices": []},
  {"number": -27, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 16, "field28": 0, "choices": []},
  {"number": -28, "name": "Sales-Man", "icon": 4358, "text": "", "type": 10, "field24": 17, "field28": 0, "choices": []},
  {"number": 77777, "name": "Nobody", "icon": 3898, "text": "There's nobody there. I know, it really seemed like 77777 would be a valid phone number, didn't it? Sorry, it's not. You just wasted 3 seconds of your life. And now you're wasting like 5 more reading this text. Anyway, have fun playing Growtopia! We put in goofy stuff like this just to amuse you!", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "We are not amused", "text": "", "target": -1, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": 90210, "name": "Beverly Hills", "icon": 3802, "text": "Hello, this is Beverly Hills. How may I help you?", "type": 0, "field24": 0, "field28": 0, "choices": [{"label": "Um, the city?", "text": "", "target": -8, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}, {"label": "Nothing, thanks", "text": "", "target": -1, "condition": 0, "actionType": 0, "count": 0, "itemId": 0}]},
  {"number": -8, "name": "Beverly Hills", "icon": 2354, "text": "No! Why does everyone ask that? Beverly is a name, you know. I am Beverly. Of the Hills family. Please stop calling us!", "type": 0, "field24": 0, "field28": 0, "choices": []},
  {"number": -22, "name": "Lines Are Down", "icon": 780, "text": "You just hear an eerie buzzing noise. I guess the phone lines don't work so well during a zombie apocalypse.", "type": 0, "field24": 0, "field28": 0, "choices": []},
];

export const PHONE_PAGES_BY_NUMBER = new Collection<number, PhonePage>(PHONE_PAGES.map((page) => [page.number, page]));

export const SALESMAN_DEFS: readonly SalesmanDef[] = [
  {"id": "surgery", "listPage": -16, "itemPage": -18, "category": -19, "minPrice": 200, "roundingDivisor": 100, "multiplier": 1, "currencyBaseItem": 4298, "currencyHundredItem": 4300, "overridePrice": 100, "roundingFlag": 0, "currencyName": "Caducei", "shortSuffix": "Cd", "exampleString": "12,300Cd", "prizes": [{"itemId": 1494, "weight": 2}, {"itemId": 1252, "weight": 2}, {"itemId": 1274, "weight": 20}, {"itemId": 1506, "weight": 30}, {"itemId": 1242, "weight": 690}, {"itemId": 1244, "weight": 690}, {"itemId": 1246, "weight": 690}, {"itemId": 1248, "weight": 690}, {"itemId": 1256, "weight": 690}, {"itemId": 2586, "weight": 690}, {"itemId": 1282, "weight": 690}, {"itemId": 1284, "weight": 690}, {"itemId": 1286, "weight": 690}, {"itemId": 1288, "weight": 690}, {"itemId": 1290, "weight": 1290}, {"itemId": 1292, "weight": 1290}, {"itemId": 1294, "weight": 1290}, {"itemId": 1258, "weight": 1850}, {"itemId": 1260, "weight": 1850}, {"itemId": 1262, "weight": 1850}, {"itemId": 1264, "weight": 1850}, {"itemId": 1266, "weight": 1850}, {"itemId": 1268, "weight": 1850}, {"itemId": 1270, "weight": 1850}, {"itemId": 2976, "weight": 100}, {"itemId": 3172, "weight": 300}, {"itemId": 3536, "weight": 200}, {"itemId": 3790, "weight": 50}, {"itemId": 4176, "weight": 100}, {"itemId": 4080, "weight": 50}, {"itemId": 4322, "weight": 125}, {"itemId": 2992, "weight": 200}, {"itemId": 764, "weight": 200}, {"itemId": 782, "weight": 200}, {"itemId": 4990, "weight": 50}]},
  {"id": "wolf", "listPage": -17, "itemPage": -20, "category": -21, "minPrice": 20, "roundingDivisor": 10, "multiplier": 1, "currencyBaseItem": 4354, "currencyHundredItem": 4356, "overridePrice": 20, "roundingFlag": 0, "currencyName": "Wolf Tickets", "shortSuffix": "WT", "exampleString": "5000WT", "prizes": [{"itemId": 124, "weight": 100}, {"itemId": 1188, "weight": 100}, {"itemId": 3774, "weight": 5}, {"itemId": 3538, "weight": 50}, {"itemId": 3136, "weight": 200}, {"itemId": 3176, "weight": 2}, {"itemId": 2996, "weight": 100}, {"itemId": 2998, "weight": 50}, {"itemId": 2992, "weight": 10}, {"itemId": 2984, "weight": 10}, {"itemId": 2986, "weight": 10}, {"itemId": 3250, "weight": 10}, {"itemId": 4342, "weight": 100}, {"itemId": 4344, "weight": 2}, {"itemId": 4346, "weight": 100}, {"itemId": 4348, "weight": 10}, {"itemId": 4350, "weight": 5}, {"itemId": 4352, "weight": 50}]},
  {"id": "zombie", "listPage": -25, "itemPage": -23, "category": -24, "minPrice": 0, "roundingDivisor": 1, "multiplier": 5, "currencyBaseItem": 4450, "currencyHundredItem": 4452, "overridePrice": 300, "roundingFlag": 0, "currencyName": "Zombie Brains", "shortSuffix": "ZB", "exampleString": "5,000ZB", "prizes": [{"itemId": 4492, "weight": 1000}, {"itemId": 4494, "weight": 800}, {"itemId": 4482, "weight": 500}, {"itemId": 4466, "weight": 400}, {"itemId": 4472, "weight": 400}, {"itemId": 4460, "weight": 300}, {"itemId": 4456, "weight": 200}, {"itemId": 4458, "weight": 200}, {"itemId": 4462, "weight": 100}, {"itemId": 4538, "weight": 100}, {"itemId": 4464, "weight": 50}, {"itemId": 4478, "weight": 10}]},
  {"id": "cooking", "listPage": -26, "itemPage": -27, "category": -28, "minPrice": 0, "roundingDivisor": 1, "multiplier": 1, "currencyBaseItem": 4612, "currencyHundredItem": 4614, "overridePrice": 100, "roundingFlag": 1, "currencyName": "Mac n' Cheese Stars", "shortSuffix": "MC", "exampleString": "100MC", "prizes": [{"itemId": 4616, "weight": 1}, {"itemId": 4504, "weight": 10}, {"itemId": 4500, "weight": 20}, {"itemId": 4502, "weight": 30}, {"itemId": 4498, "weight": 50}, {"itemId": 4506, "weight": 100}]},
];

export const EPIC_QUEST_TEXTS: readonly string[] = ["None", "Catch a Perfect Stonefish", "Sew a Wool Scarf", "Lock a world with an Emerald Lock", "Discover the Truth", "Plant a Wizard's Staff Tree", "Forge an Iron Buckle", "Dress up as Locke", "Own a Top-10 Rated world", "Achieve 100% Awesomeness", "Complete a Massive Trauma surgery", "Craft a Xenonite Crystal", "Hatch a Black Crystal Dragon", "Beat a Blanket Cape out of a Supervillain", "Find a Topaz Block in a Golden Treasure Hoard", "Buy a Riding Bumblebee or Riding Raven in the Gem Shop", "Buy a Golden Pickaxe for Growtokens", "Buy the Phlogiston for Pet Trainer Medals", "Collect all 4 treasures in Valhowla", "Get a Ghost Charm from a Spirit Storage explosion", "Get a Teddy Bear from an Awkward Friendly Unicorn", "Compact a dress into a Mystery Dress", "In a world you own, combust a stack of 200 Highly Combustible Boxes you earned", "Catch an Octopus Head", "Complete the Growtopian Of The Year achievement", "Splice a Weather Machine - Comet", "Win 200 Carnival Games", "Buy a Diamond Dragon from Locke", "Win World Of The Day or Video Of The Week", "Have all Ringmaster Rings in your inventory", "Level up to level 100", "Hold 3 different Legendary items in your inventory", "Complete all achievements"];

export const CRAZY_JIM_GOALS: readonly CrazyJimGoal[] = [
  {"type": 25, "value": 0, "itemId": 0, "min": 0, "max": 0},
  {"type": 25, "value": 0, "itemId": 0, "min": 0, "max": 0},
  {"type": 5, "value": 400, "itemId": 0, "min": 0, "max": 0},
  {"type": 5, "value": 800, "itemId": 0, "min": 1, "max": 5},
  {"type": 5, "value": 1200, "itemId": 0, "min": 6, "max": 10},
  {"type": 5, "value": 2400, "itemId": 0, "min": 11, "max": 20},
  {"type": 5, "value": 4800, "itemId": 0, "min": 21, "max": 30},
  {"type": 5, "value": 9600, "itemId": 0, "min": 31, "max": 40},
  {"type": 5, "value": 19200, "itemId": 0, "min": 41, "max": 50},
  {"type": 5, "value": 30000, "itemId": 0, "min": 51, "max": 60},
  {"type": 5, "value": 40000, "itemId": 0, "min": 61, "max": 70},
  {"type": 5, "value": 50000, "itemId": 0, "min": 71, "max": 80},
  {"type": 5, "value": 60000, "itemId": 0, "min": 81, "max": 90},
  {"type": 5, "value": 70000, "itemId": 0, "min": 91, "max": 99},
  {"type": 5, "value": 80000, "itemId": 0, "min": 100, "max": 100},
  {"type": 4, "value": 200, "itemId": 0, "min": 0, "max": 0},
  {"type": 4, "value": 400, "itemId": 0, "min": 1, "max": 5},
  {"type": 4, "value": 600, "itemId": 0, "min": 6, "max": 10},
  {"type": 4, "value": 1000, "itemId": 0, "min": 11, "max": 20},
  {"type": 4, "value": 2000, "itemId": 0, "min": 21, "max": 30},
  {"type": 4, "value": 3000, "itemId": 0, "min": 31, "max": 40},
  {"type": 4, "value": 4000, "itemId": 0, "min": 41, "max": 50},
  {"type": 4, "value": 5000, "itemId": 0, "min": 51, "max": 60},
  {"type": 4, "value": 6000, "itemId": 0, "min": 61, "max": 70},
  {"type": 4, "value": 7000, "itemId": 0, "min": 71, "max": 80},
  {"type": 4, "value": 8000, "itemId": 0, "min": 81, "max": 90},
  {"type": 4, "value": 9000, "itemId": 0, "min": 91, "max": 99},
  {"type": 4, "value": 10000, "itemId": 0, "min": 100, "max": 100},
  {"type": 2, "value": 100, "itemId": 0, "min": 0, "max": 0},
  {"type": 2, "value": 200, "itemId": 0, "min": 1, "max": 5},
  {"type": 2, "value": 300, "itemId": 0, "min": 6, "max": 10},
  {"type": 2, "value": 500, "itemId": 0, "min": 11, "max": 20},
  {"type": 2, "value": 1000, "itemId": 0, "min": 21, "max": 30},
  {"type": 2, "value": 1500, "itemId": 0, "min": 31, "max": 40},
  {"type": 2, "value": 2000, "itemId": 0, "min": 41, "max": 50},
  {"type": 2, "value": 2500, "itemId": 0, "min": 51, "max": 60},
  {"type": 2, "value": 3000, "itemId": 0, "min": 61, "max": 70},
  {"type": 2, "value": 3500, "itemId": 0, "min": 71, "max": 80},
  {"type": 2, "value": 4000, "itemId": 0, "min": 81, "max": 90},
  {"type": 2, "value": 4500, "itemId": 0, "min": 91, "max": 99},
  {"type": 2, "value": 5000, "itemId": 0, "min": 100, "max": 100},
  {"type": 3, "value": 1000, "itemId": 0, "min": 0, "max": 0},
  {"type": 3, "value": 2000, "itemId": 0, "min": 1, "max": 5},
  {"type": 3, "value": 3000, "itemId": 0, "min": 6, "max": 10},
  {"type": 3, "value": 5000, "itemId": 0, "min": 11, "max": 20},
  {"type": 3, "value": 10000, "itemId": 0, "min": 21, "max": 30},
  {"type": 3, "value": 15000, "itemId": 0, "min": 31, "max": 40},
  {"type": 3, "value": 20000, "itemId": 0, "min": 41, "max": 50},
  {"type": 3, "value": 25000, "itemId": 0, "min": 51, "max": 60},
  {"type": 3, "value": 30000, "itemId": 0, "min": 61, "max": 70},
  {"type": 3, "value": 35000, "itemId": 0, "min": 71, "max": 80},
  {"type": 3, "value": 40000, "itemId": 0, "min": 81, "max": 90},
  {"type": 3, "value": 45000, "itemId": 0, "min": 91, "max": 99},
  {"type": 3, "value": 50000, "itemId": 0, "min": 100, "max": 100},
  {"type": 8, "value": 100, "itemId": 0, "min": 0, "max": 5},
  {"type": 8, "value": 300, "itemId": 0, "min": 6, "max": 10},
  {"type": 8, "value": 600, "itemId": 0, "min": 11, "max": 15},
  {"type": 8, "value": 1200, "itemId": 0, "min": 16, "max": 20},
  {"type": 8, "value": 1600, "itemId": 0, "min": 21, "max": 25},
  {"type": 8, "value": 2000, "itemId": 0, "min": 26, "max": 30},
  {"type": 8, "value": 3000, "itemId": 0, "min": 31, "max": 35},
  {"type": 8, "value": 4000, "itemId": 0, "min": 36, "max": 40},
  {"type": 8, "value": 5000, "itemId": 0, "min": 41, "max": 45},
  {"type": 8, "value": 6000, "itemId": 0, "min": 46, "max": 50},
  {"type": 8, "value": 7000, "itemId": 0, "min": 51, "max": 55},
  {"type": 8, "value": 8000, "itemId": 0, "min": 56, "max": 60},
  {"type": 8, "value": 9000, "itemId": 0, "min": 61, "max": 65},
  {"type": 8, "value": 10000, "itemId": 0, "min": 66, "max": 70},
  {"type": 8, "value": 11000, "itemId": 0, "min": 71, "max": 75},
  {"type": 8, "value": 12000, "itemId": 0, "min": 76, "max": 80},
  {"type": 8, "value": 13000, "itemId": 0, "min": 81, "max": 85},
  {"type": 8, "value": 14000, "itemId": 0, "min": 86, "max": 90},
  {"type": 8, "value": 15000, "itemId": 0, "min": 91, "max": 95},
  {"type": 8, "value": 20000, "itemId": 0, "min": 96, "max": 100},
  {"type": 1, "value": 10, "itemId": 0, "min": 10, "max": 15},
  {"type": 1, "value": 20, "itemId": 0, "min": 16, "max": 20},
  {"type": 1, "value": 30, "itemId": 0, "min": 21, "max": 25},
  {"type": 1, "value": 40, "itemId": 0, "min": 26, "max": 30},
  {"type": 1, "value": 50, "itemId": 0, "min": 31, "max": 35},
  {"type": 1, "value": 60, "itemId": 0, "min": 36, "max": 40},
  {"type": 1, "value": 70, "itemId": 0, "min": 41, "max": 45},
  {"type": 1, "value": 80, "itemId": 0, "min": 46, "max": 50},
  {"type": 1, "value": 90, "itemId": 0, "min": 51, "max": 55},
  {"type": 1, "value": 100, "itemId": 0, "min": 56, "max": 60},
  {"type": 1, "value": 120, "itemId": 0, "min": 61, "max": 65},
  {"type": 1, "value": 140, "itemId": 0, "min": 66, "max": 70},
  {"type": 1, "value": 160, "itemId": 0, "min": 71, "max": 75},
  {"type": 1, "value": 180, "itemId": 0, "min": 76, "max": 80},
  {"type": 1, "value": 200, "itemId": 0, "min": 81, "max": 85},
  {"type": 1, "value": 230, "itemId": 0, "min": 86, "max": 90},
  {"type": 1, "value": 260, "itemId": 0, "min": 91, "max": 95},
  {"type": 1, "value": 290, "itemId": 0, "min": 96, "max": 99},
  {"type": 1, "value": 350, "itemId": 0, "min": 100, "max": 100},
  {"type": 6, "value": 1, "itemId": 0, "min": 40, "max": 50},
  {"type": 6, "value": 1, "itemId": 0, "min": 51, "max": 60},
  {"type": 6, "value": 2, "itemId": 0, "min": 61, "max": 70},
  {"type": 6, "value": 2, "itemId": 0, "min": 71, "max": 80},
  {"type": 6, "value": 3, "itemId": 0, "min": 81, "max": 90},
  {"type": 6, "value": 3, "itemId": 0, "min": 91, "max": 99},
  {"type": 6, "value": 5, "itemId": 0, "min": 100, "max": 100},
  {"type": 7, "value": 5, "itemId": 0, "min": 20, "max": 29},
  {"type": 7, "value": 25, "itemId": 0, "min": 30, "max": 39},
  {"type": 7, "value": 50, "itemId": 0, "min": 40, "max": 49},
  {"type": 7, "value": 100, "itemId": 0, "min": 50, "max": 59},
  {"type": 7, "value": 200, "itemId": 0, "min": 60, "max": 69},
  {"type": 7, "value": 300, "itemId": 0, "min": 70, "max": 79},
  {"type": 7, "value": 400, "itemId": 0, "min": 80, "max": 89},
  {"type": 7, "value": 500, "itemId": 0, "min": 90, "max": 99},
  {"type": 7, "value": 800, "itemId": 0, "min": 100, "max": 100},
  {"type": 9, "value": 1, "itemId": 0, "min": 30, "max": 39},
  {"type": 9, "value": 3, "itemId": 0, "min": 40, "max": 49},
  {"type": 9, "value": 8, "itemId": 0, "min": 50, "max": 59},
  {"type": 9, "value": 12, "itemId": 0, "min": 60, "max": 69},
  {"type": 9, "value": 16, "itemId": 0, "min": 70, "max": 79},
  {"type": 9, "value": 20, "itemId": 0, "min": 80, "max": 89},
  {"type": 9, "value": 30, "itemId": 0, "min": 90, "max": 99},
  {"type": 9, "value": 40, "itemId": 0, "min": 100, "max": 100},
  {"type": 11, "value": 1, "itemId": 0, "min": 25, "max": 29},
  {"type": 11, "value": 3, "itemId": 0, "min": 30, "max": 40},
  {"type": 11, "value": 6, "itemId": 0, "min": 41, "max": 50},
  {"type": 11, "value": 8, "itemId": 0, "min": 51, "max": 60},
  {"type": 11, "value": 10, "itemId": 0, "min": 61, "max": 70},
  {"type": 11, "value": 14, "itemId": 0, "min": 71, "max": 80},
  {"type": 11, "value": 18, "itemId": 0, "min": 81, "max": 90},
  {"type": 11, "value": 20, "itemId": 0, "min": 91, "max": 99},
  {"type": 11, "value": 25, "itemId": 0, "min": 100, "max": 100},
  {"type": 12, "value": 1, "itemId": 0, "min": 30, "max": 39},
  {"type": 12, "value": 3, "itemId": 0, "min": 40, "max": 49},
  {"type": 12, "value": 5, "itemId": 0, "min": 50, "max": 59},
  {"type": 12, "value": 7, "itemId": 0, "min": 60, "max": 69},
  {"type": 12, "value": 10, "itemId": 0, "min": 70, "max": 79},
  {"type": 12, "value": 13, "itemId": 0, "min": 80, "max": 89},
  {"type": 12, "value": 16, "itemId": 0, "min": 90, "max": 99},
  {"type": 12, "value": 20, "itemId": 0, "min": 100, "max": 100},
  {"type": 13, "value": 1, "itemId": 0, "min": 60, "max": 69},
  {"type": 13, "value": 3, "itemId": 0, "min": 70, "max": 79},
  {"type": 13, "value": 5, "itemId": 0, "min": 80, "max": 89},
  {"type": 13, "value": 7, "itemId": 0, "min": 90, "max": 99},
  {"type": 13, "value": 10, "itemId": 0, "min": 100, "max": 100},
  {"type": 14, "value": 20, "itemId": 0, "min": 20, "max": 29},
  {"type": 14, "value": 50, "itemId": 0, "min": 30, "max": 39},
  {"type": 14, "value": 100, "itemId": 0, "min": 40, "max": 49},
  {"type": 14, "value": 200, "itemId": 0, "min": 50, "max": 59},
  {"type": 14, "value": 300, "itemId": 0, "min": 60, "max": 69},
  {"type": 14, "value": 600, "itemId": 0, "min": 70, "max": 79},
  {"type": 14, "value": 900, "itemId": 0, "min": 80, "max": 89},
  {"type": 14, "value": 1300, "itemId": 0, "min": 90, "max": 99},
  {"type": 14, "value": 2000, "itemId": 0, "min": 100, "max": 100},
  {"type": 0, "value": 20, "itemId": 112, "min": 0, "max": 9},
  {"type": 0, "value": 100, "itemId": 112, "min": 10, "max": 19},
  {"type": 0, "value": 200, "itemId": 112, "min": 20, "max": 29},
  {"type": 0, "value": 400, "itemId": 112, "min": 30, "max": 39},
  {"type": 0, "value": 800, "itemId": 112, "min": 40, "max": 49},
  {"type": 0, "value": 1000, "itemId": 112, "min": 50, "max": 59},
  {"type": 0, "value": 1200, "itemId": 112, "min": 60, "max": 69},
  {"type": 0, "value": 1600, "itemId": 112, "min": 70, "max": 79},
  {"type": 0, "value": 2000, "itemId": 112, "min": 80, "max": 89},
  {"type": 0, "value": 3000, "itemId": 112, "min": 90, "max": 99},
  {"type": 0, "value": 5000, "itemId": 112, "min": 100, "max": 100},
  {"type": 0, "value": 1, "itemId": 242, "min": 40, "max": 59},
  {"type": 0, "value": 5, "itemId": 242, "min": 60, "max": 79},
  {"type": 0, "value": 10, "itemId": 242, "min": 80, "max": 99},
  {"type": 0, "value": 15, "itemId": 242, "min": 100, "max": 100},
  {"type": 0, "value": 200, "itemId": 2, "min": 0, "max": 8},
  {"type": 0, "value": 200, "itemId": 4, "min": 0, "max": 8},
  {"type": 0, "value": 200, "itemId": 10, "min": 0, "max": 8},
  {"type": 0, "value": 200, "itemId": 12, "min": 3, "max": 11},
  {"type": 0, "value": 200, "itemId": 16, "min": 6, "max": 11},
  {"type": 0, "value": 200, "itemId": 20, "min": 6, "max": 11},
  {"type": 0, "value": 200, "itemId": 56, "min": 6, "max": 11},
  {"type": 0, "value": 200, "itemId": 22, "min": 9, "max": 14},
  {"type": 0, "value": 200, "itemId": 194, "min": 9, "max": 14},
  {"type": 0, "value": 200, "itemId": 696, "min": 9, "max": 14},
  {"type": 0, "value": 400, "itemId": 102, "min": 12, "max": 17},
  {"type": 0, "value": 400, "itemId": 170, "min": 12, "max": 17},
  {"type": 0, "value": 400, "itemId": 3782, "min": 12, "max": 17},
  {"type": 0, "value": 400, "itemId": 28, "min": 15, "max": 20},
  {"type": 0, "value": 400, "itemId": 176, "min": 15, "max": 20},
  {"type": 0, "value": 400, "itemId": 236, "min": 15, "max": 20},
  {"type": 0, "value": 400, "itemId": 222, "min": 18, "max": 23},
  {"type": 0, "value": 400, "itemId": 76, "min": 18, "max": 23},
  {"type": 0, "value": 400, "itemId": 174, "min": 18, "max": 23},
  {"type": 0, "value": 600, "itemId": 118, "min": 21, "max": 26},
  {"type": 0, "value": 600, "itemId": 198, "min": 21, "max": 26},
  {"type": 0, "value": 600, "itemId": 680, "min": 21, "max": 26},
  {"type": 0, "value": 600, "itemId": 144, "min": 24, "max": 29},
  {"type": 0, "value": 600, "itemId": 670, "min": 24, "max": 29},
  {"type": 0, "value": 600, "itemId": 888, "min": 24, "max": 29},
  {"type": 0, "value": 600, "itemId": 172, "min": 27, "max": 32},
  {"type": 0, "value": 600, "itemId": 2808, "min": 27, "max": 32},
  {"type": 0, "value": 600, "itemId": 3570, "min": 27, "max": 32},
  {"type": 0, "value": 800, "itemId": 58, "min": 30, "max": 35},
  {"type": 0, "value": 800, "itemId": 210, "min": 30, "max": 35},
  {"type": 0, "value": 800, "itemId": 224, "min": 30, "max": 35},
  {"type": 0, "value": 800, "itemId": 94, "min": 33, "max": 38},
  {"type": 0, "value": 800, "itemId": 1610, "min": 33, "max": 38},
  {"type": 0, "value": 800, "itemId": 996, "min": 33, "max": 38},
  {"type": 0, "value": 800, "itemId": 146, "min": 36, "max": 41},
  {"type": 0, "value": 800, "itemId": 196, "min": 36, "max": 41},
  {"type": 0, "value": 800, "itemId": 822, "min": 36, "max": 41},
  {"type": 0, "value": 800, "itemId": 426, "min": 39, "max": 44},
  {"type": 0, "value": 800, "itemId": 1756, "min": 39, "max": 44},
  {"type": 0, "value": 800, "itemId": 46, "min": 39, "max": 44},
  {"type": 0, "value": 1000, "itemId": 280, "min": 42, "max": 47},
  {"type": 0, "value": 1000, "itemId": 1844, "min": 42, "max": 47},
  {"type": 0, "value": 1000, "itemId": 2788, "min": 42, "max": 47},
  {"type": 0, "value": 1000, "itemId": 288, "min": 45, "max": 50},
  {"type": 0, "value": 1000, "itemId": 180, "min": 45, "max": 50},
  {"type": 0, "value": 1000, "itemId": 986, "min": 45, "max": 50},
  {"type": 0, "value": 1000, "itemId": 60, "min": 48, "max": 53},
  {"type": 0, "value": 1000, "itemId": 988, "min": 48, "max": 53},
  {"type": 0, "value": 1000, "itemId": 148, "min": 48, "max": 53},
  {"type": 0, "value": 1200, "itemId": 264, "min": 51, "max": 56},
  {"type": 0, "value": 1200, "itemId": 330, "min": 51, "max": 56},
  {"type": 0, "value": 1200, "itemId": 448, "min": 51, "max": 56},
  {"type": 0, "value": 1200, "itemId": 332, "min": 54, "max": 59},
  {"type": 0, "value": 1200, "itemId": 338, "min": 54, "max": 59},
  {"type": 0, "value": 1200, "itemId": 438, "min": 54, "max": 59},
  {"type": 0, "value": 1200, "itemId": 182, "min": 57, "max": 62},
  {"type": 0, "value": 1200, "itemId": 676, "min": 57, "max": 62},
  {"type": 0, "value": 1200, "itemId": 1504, "min": 57, "max": 62},
  {"type": 0, "value": 1400, "itemId": 652, "min": 60, "max": 65},
  {"type": 0, "value": 1400, "itemId": 1046, "min": 60, "max": 65},
  {"type": 0, "value": 1400, "itemId": 266, "min": 60, "max": 65},
  {"type": 0, "value": 1400, "itemId": 664, "min": 63, "max": 68},
  {"type": 0, "value": 1400, "itemId": 846, "min": 63, "max": 68},
  {"type": 0, "value": 1400, "itemId": 2954, "min": 63, "max": 68},
  {"type": 0, "value": 1400, "itemId": 428, "min": 66, "max": 71},
  {"type": 0, "value": 1400, "itemId": 484, "min": 66, "max": 71},
  {"type": 0, "value": 1400, "itemId": 88, "min": 66, "max": 71},
  {"type": 0, "value": 1400, "itemId": 300, "min": 69, "max": 74},
  {"type": 0, "value": 1400, "itemId": 1772, "min": 69, "max": 74},
  {"type": 0, "value": 1400, "itemId": 1022, "min": 69, "max": 74},
  {"type": 0, "value": 1600, "itemId": 954, "min": 72, "max": 77},
  {"type": 0, "value": 1600, "itemId": 460, "min": 72, "max": 77},
  {"type": 0, "value": 1600, "itemId": 1050, "min": 72, "max": 77},
  {"type": 0, "value": 1600, "itemId": 1802, "min": 75, "max": 80},
  {"type": 0, "value": 1600, "itemId": 302, "min": 75, "max": 80},
  {"type": 0, "value": 1600, "itemId": 2790, "min": 75, "max": 80},
  {"type": 0, "value": 1600, "itemId": 554, "min": 78, "max": 83},
  {"type": 0, "value": 1600, "itemId": 740, "min": 78, "max": 83},
  {"type": 0, "value": 1600, "itemId": 304, "min": 78, "max": 83},
  {"type": 0, "value": 1800, "itemId": 620, "min": 81, "max": 86},
  {"type": 0, "value": 1800, "itemId": 894, "min": 81, "max": 86},
  {"type": 0, "value": 1800, "itemId": 1116, "min": 81, "max": 86},
  {"type": 0, "value": 1800, "itemId": 308, "min": 84, "max": 89},
  {"type": 0, "value": 1800, "itemId": 492, "min": 84, "max": 89},
  {"type": 0, "value": 1800, "itemId": 854, "min": 84, "max": 89},
  {"type": 0, "value": 1800, "itemId": 1684, "min": 87, "max": 92},
  {"type": 0, "value": 1800, "itemId": 1448, "min": 87, "max": 92},
  {"type": 0, "value": 1800, "itemId": 316, "min": 87, "max": 92},
  {"type": 0, "value": 2000, "itemId": 220, "min": 90, "max": 95},
  {"type": 0, "value": 2000, "itemId": 1032, "min": 90, "max": 95},
  {"type": 0, "value": 2000, "itemId": 1308, "min": 90, "max": 95},
  {"type": 0, "value": 2000, "itemId": 782, "min": 93, "max": 98},
  {"type": 0, "value": 2000, "itemId": 1108, "min": 93, "max": 98},
  {"type": 0, "value": 2000, "itemId": 1860, "min": 93, "max": 98},
  {"type": 0, "value": 2000, "itemId": 1102, "min": 96, "max": 100},
  {"type": 0, "value": 2000, "itemId": 3586, "min": 96, "max": 100},
  {"type": 0, "value": 2000, "itemId": 724, "min": 96, "max": 100},
  {"type": 0, "value": 2000, "itemId": 1130, "min": 99, "max": 100},
  {"type": 0, "value": 2000, "itemId": 1590, "min": 99, "max": 100},
  {"type": 0, "value": 2000, "itemId": 2948, "min": 99, "max": 100},
  {"type": 0, "value": 2000, "itemId": 186, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 726, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 728, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 786, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 488, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 246, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 3520, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 326, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 62, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 594, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 3410, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 3466, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 298, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 862, "min": 100, "max": 100},
  {"type": 0, "value": 2000, "itemId": 1314, "min": 100, "max": 100},
  {"type": 0, "value": 2, "itemId": 446, "min": 2, "max": 7},
  {"type": 0, "value": 2, "itemId": 1450, "min": 2, "max": 7},
  {"type": 0, "value": 4, "itemId": 410, "min": 4, "max": 9},
  {"type": 0, "value": 4, "itemId": 1316, "min": 4, "max": 9},
  {"type": 0, "value": 6, "itemId": 564, "min": 6, "max": 11},
  {"type": 0, "value": 6, "itemId": 1154, "min": 6, "max": 11},
  {"type": 0, "value": 8, "itemId": 310, "min": 8, "max": 13},
  {"type": 0, "value": 8, "itemId": 1766, "min": 8, "max": 13},
  {"type": 0, "value": 10, "itemId": 1328, "min": 10, "max": 15},
  {"type": 0, "value": 10, "itemId": 114, "min": 10, "max": 15},
  {"type": 0, "value": 12, "itemId": 1476, "min": 12, "max": 17},
  {"type": 0, "value": 12, "itemId": 668, "min": 12, "max": 17},
  {"type": 0, "value": 14, "itemId": 496, "min": 14, "max": 19},
  {"type": 0, "value": 14, "itemId": 1598, "min": 14, "max": 19},
  {"type": 0, "value": 16, "itemId": 1954, "min": 16, "max": 21},
  {"type": 0, "value": 16, "itemId": 1524, "min": 16, "max": 21},
  {"type": 0, "value": 18, "itemId": 1160, "min": 18, "max": 23},
  {"type": 0, "value": 18, "itemId": 2010, "min": 18, "max": 23},
  {"type": 0, "value": 20, "itemId": 622, "min": 20, "max": 25},
  {"type": 0, "value": 20, "itemId": 3262, "min": 20, "max": 25},
  {"type": 0, "value": 22, "itemId": 128, "min": 22, "max": 27},
  {"type": 0, "value": 22, "itemId": 758, "min": 22, "max": 27},
  {"type": 0, "value": 24, "itemId": 3834, "min": 24, "max": 29},
  {"type": 0, "value": 24, "itemId": 650, "min": 24, "max": 29},
  {"type": 0, "value": 26, "itemId": 526, "min": 26, "max": 31},
  {"type": 0, "value": 26, "itemId": 3530, "min": 26, "max": 31},
  {"type": 0, "value": 28, "itemId": 1002, "min": 28, "max": 33},
  {"type": 0, "value": 28, "itemId": 1124, "min": 28, "max": 33},
  {"type": 0, "value": 30, "itemId": 596, "min": 30, "max": 35},
  {"type": 0, "value": 30, "itemId": 3052, "min": 30, "max": 35},
  {"type": 0, "value": 32, "itemId": 1522, "min": 32, "max": 37},
  {"type": 0, "value": 32, "itemId": 1530, "min": 32, "max": 37},
  {"type": 0, "value": 34, "itemId": 656, "min": 34, "max": 39},
  {"type": 0, "value": 34, "itemId": 598, "min": 34, "max": 39},
  {"type": 0, "value": 36, "itemId": 872, "min": 36, "max": 41},
  {"type": 0, "value": 36, "itemId": 2968, "min": 36, "max": 41},
  {"type": 0, "value": 38, "itemId": 1724, "min": 38, "max": 43},
  {"type": 0, "value": 38, "itemId": 292, "min": 38, "max": 43},
  {"type": 0, "value": 40, "itemId": 1682, "min": 40, "max": 45},
  {"type": 0, "value": 40, "itemId": 1762, "min": 40, "max": 45},
  {"type": 0, "value": 42, "itemId": 1588, "min": 42, "max": 47},
  {"type": 0, "value": 44, "itemId": 1694, "min": 44, "max": 49},
  {"type": 0, "value": 44, "itemId": 2902, "min": 44, "max": 49},
  {"type": 0, "value": 46, "itemId": 1048, "min": 46, "max": 51},
  {"type": 0, "value": 46, "itemId": 1100, "min": 46, "max": 51},
  {"type": 0, "value": 48, "itemId": 1600, "min": 48, "max": 53},
  {"type": 0, "value": 48, "itemId": 892, "min": 48, "max": 53},
  {"type": 0, "value": 50, "itemId": 1452, "min": 50, "max": 55},
  {"type": 0, "value": 50, "itemId": 254, "min": 50, "max": 55},
  {"type": 0, "value": 52, "itemId": 334, "min": 52, "max": 57},
  {"type": 0, "value": 52, "itemId": 2006, "min": 52, "max": 57},
  {"type": 0, "value": 54, "itemId": 658, "min": 54, "max": 59},
  {"type": 0, "value": 54, "itemId": 2930, "min": 54, "max": 59},
  {"type": 0, "value": 56, "itemId": 982, "min": 56, "max": 61},
  {"type": 0, "value": 56, "itemId": 2932, "min": 56, "max": 61},
  {"type": 0, "value": 58, "itemId": 322, "min": 58, "max": 63},
  {"type": 0, "value": 58, "itemId": 324, "min": 58, "max": 63},
  {"type": 0, "value": 60, "itemId": 456, "min": 60, "max": 65},
  {"type": 0, "value": 60, "itemId": 2964, "min": 60, "max": 65},
  {"type": 0, "value": 62, "itemId": 1754, "min": 62, "max": 67},
  {"type": 0, "value": 62, "itemId": 398, "min": 62, "max": 67},
  {"type": 0, "value": 64, "itemId": 688, "min": 64, "max": 69},
  {"type": 0, "value": 64, "itemId": 1752, "min": 64, "max": 69},
  {"type": 0, "value": 66, "itemId": 3062, "min": 66, "max": 71},
  {"type": 0, "value": 66, "itemId": 490, "min": 66, "max": 71},
  {"type": 0, "value": 68, "itemId": 404, "min": 68, "max": 73},
  {"type": 0, "value": 68, "itemId": 306, "min": 68, "max": 73},
  {"type": 0, "value": 70, "itemId": 1472, "min": 70, "max": 75},
  {"type": 0, "value": 70, "itemId": 1518, "min": 70, "max": 75},
  {"type": 0, "value": 72, "itemId": 952, "min": 72, "max": 77},
  {"type": 0, "value": 72, "itemId": 998, "min": 72, "max": 77},
  {"type": 0, "value": 74, "itemId": 762, "min": 74, "max": 79},
  {"type": 0, "value": 74, "itemId": 1842, "min": 74, "max": 79},
  {"type": 0, "value": 76, "itemId": 544, "min": 76, "max": 81},
  {"type": 0, "value": 76, "itemId": 3794, "min": 76, "max": 81},
  {"type": 0, "value": 78, "itemId": 382, "min": 78, "max": 83},
  {"type": 0, "value": 78, "itemId": 3548, "min": 78, "max": 83},
  {"type": 0, "value": 80, "itemId": 2208, "min": 80, "max": 85},
  {"type": 0, "value": 80, "itemId": 2946, "min": 80, "max": 85},
  {"type": 0, "value": 82, "itemId": 2894, "min": 82, "max": 87},
  {"type": 0, "value": 82, "itemId": 3724, "min": 82, "max": 87},
  {"type": 0, "value": 84, "itemId": 928, "min": 84, "max": 89},
  {"type": 0, "value": 84, "itemId": 450, "min": 84, "max": 89},
  {"type": 0, "value": 86, "itemId": 406, "min": 86, "max": 91},
  {"type": 0, "value": 86, "itemId": 1420, "min": 86, "max": 91},
  {"type": 0, "value": 88, "itemId": 546, "min": 88, "max": 93},
  {"type": 0, "value": 88, "itemId": 2962, "min": 88, "max": 93},
  {"type": 0, "value": 90, "itemId": 824, "min": 90, "max": 95},
  {"type": 0, "value": 90, "itemId": 608, "min": 90, "max": 95},
  {"type": 0, "value": 92, "itemId": 1706, "min": 92, "max": 97},
  {"type": 0, "value": 92, "itemId": 790, "min": 92, "max": 97},
  {"type": 0, "value": 94, "itemId": 340, "min": 94, "max": 99},
  {"type": 0, "value": 94, "itemId": 1052, "min": 94, "max": 99},
  {"type": 0, "value": 96, "itemId": 400, "min": 96, "max": 100},
  {"type": 0, "value": 98, "itemId": 866, "min": 98, "max": 100},
  {"type": 0, "value": 98, "itemId": 990, "min": 98, "max": 100},
  {"type": 0, "value": 100, "itemId": 1798, "min": 100, "max": 100},
  {"type": 0, "value": 100, "itemId": 2004, "min": 100, "max": 100},
  {"type": 0, "value": 100, "itemId": 3284, "min": 100, "max": 100},
  {"type": 0, "value": 100, "itemId": 1632, "min": 100, "max": 100},
  {"type": 0, "value": 1, "itemId": 1396, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1310, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2290, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2280, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1412, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1414, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1418, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1410, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1408, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1416, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 364, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 366, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2384, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1470, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2390, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1512, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2412, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 530, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1544, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2464, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2416, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1546, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3420, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2548, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2544, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3444, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 722, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 710, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2594, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1574, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2636, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3602, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 840, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 842, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 844, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3704, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2966, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2996, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2980, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3624, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3618, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1092, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1810, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1808, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1226, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1218, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1232, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1170, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1212, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1984, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3116, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3124, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3098, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3102, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3126, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1382, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1386, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1388, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1392, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1380, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1370, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3228, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2230, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3232, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1376, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2234, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2216, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2572, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1892, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1934, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3532, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1942, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2036, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2478, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2468, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2466, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1644, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1768, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1642, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2586, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1240, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 908, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 922, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2038, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 2206, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1866, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 1162, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 3072, "min": 60, "max": 100},
  {"type": 0, "value": 1, "itemId": 942, "min": 60, "max": 100},
  {"type": 15, "value": 1, "itemId": 0, "min": 40, "max": 49},
  {"type": 15, "value": 5, "itemId": 0, "min": 50, "max": 59},
  {"type": 15, "value": 10, "itemId": 0, "min": 60, "max": 69},
  {"type": 15, "value": 15, "itemId": 0, "min": 70, "max": 79},
  {"type": 15, "value": 20, "itemId": 0, "min": 80, "max": 89},
  {"type": 15, "value": 25, "itemId": 0, "min": 90, "max": 99},
  {"type": 15, "value": 30, "itemId": 0, "min": 100, "max": 100},
  {"type": 16, "value": 1, "itemId": 0, "min": 25, "max": 29},
  {"type": 16, "value": 5, "itemId": 0, "min": 30, "max": 39},
  {"type": 16, "value": 10, "itemId": 0, "min": 40, "max": 49},
  {"type": 16, "value": 25, "itemId": 0, "min": 50, "max": 59},
  {"type": 16, "value": 50, "itemId": 0, "min": 60, "max": 69},
  {"type": 16, "value": 100, "itemId": 0, "min": 70, "max": 79},
  {"type": 16, "value": 150, "itemId": 0, "min": 80, "max": 89},
  {"type": 16, "value": 250, "itemId": 0, "min": 90, "max": 99},
  {"type": 16, "value": 500, "itemId": 0, "min": 100, "max": 100},
  {"type": 17, "value": 5, "itemId": 0, "min": 60, "max": 69},
  {"type": 17, "value": 10, "itemId": 0, "min": 70, "max": 79},
  {"type": 17, "value": 15, "itemId": 0, "min": 80, "max": 89},
  {"type": 17, "value": 20, "itemId": 0, "min": 90, "max": 99},
  {"type": 17, "value": 30, "itemId": 0, "min": 100, "max": 100},
  {"type": 18, "value": 1, "itemId": 0, "min": 50, "max": 59},
  {"type": 18, "value": 3, "itemId": 0, "min": 60, "max": 69},
  {"type": 18, "value": 5, "itemId": 0, "min": 70, "max": 79},
  {"type": 18, "value": 7, "itemId": 0, "min": 80, "max": 89},
  {"type": 18, "value": 10, "itemId": 0, "min": 90, "max": 99},
  {"type": 18, "value": 15, "itemId": 0, "min": 100, "max": 100},
  {"type": 19, "value": 1, "itemId": 0, "min": 50, "max": 59},
  {"type": 19, "value": 3, "itemId": 0, "min": 60, "max": 69},
  {"type": 19, "value": 5, "itemId": 0, "min": 70, "max": 79},
  {"type": 19, "value": 7, "itemId": 0, "min": 80, "max": 89},
  {"type": 19, "value": 10, "itemId": 0, "min": 90, "max": 99},
  {"type": 19, "value": 15, "itemId": 0, "min": 100, "max": 100},
  {"type": 20, "value": 10, "itemId": 0, "min": 40, "max": 49},
  {"type": 20, "value": 100, "itemId": 0, "min": 50, "max": 59},
  {"type": 20, "value": 200, "itemId": 0, "min": 60, "max": 69},
  {"type": 20, "value": 500, "itemId": 0, "min": 70, "max": 79},
  {"type": 20, "value": 1000, "itemId": 0, "min": 80, "max": 89},
  {"type": 20, "value": 1500, "itemId": 0, "min": 90, "max": 99},
  {"type": 20, "value": 2000, "itemId": 0, "min": 100, "max": 100},
  {"type": 21, "value": 1, "itemId": 0, "min": 60, "max": 69},
  {"type": 21, "value": 2, "itemId": 0, "min": 70, "max": 79},
  {"type": 21, "value": 3, "itemId": 0, "min": 80, "max": 89},
  {"type": 21, "value": 4, "itemId": 0, "min": 90, "max": 99},
  {"type": 21, "value": 5, "itemId": 0, "min": 100, "max": 100},
  {"type": 23, "value": 1, "itemId": 0, "min": 40, "max": 49},
  {"type": 23, "value": 2, "itemId": 0, "min": 50, "max": 59},
  {"type": 23, "value": 4, "itemId": 0, "min": 60, "max": 69},
  {"type": 23, "value": 6, "itemId": 0, "min": 70, "max": 79},
  {"type": 23, "value": 8, "itemId": 0, "min": 80, "max": 89},
  {"type": 23, "value": 10, "itemId": 0, "min": 90, "max": 99},
  {"type": 23, "value": 15, "itemId": 0, "min": 100, "max": 100},
  {"type": 24, "value": 1, "itemId": 0, "min": 60, "max": 69},
  {"type": 24, "value": 2, "itemId": 0, "min": 70, "max": 79},
  {"type": 24, "value": 3, "itemId": 0, "min": 80, "max": 89},
  {"type": 24, "value": 5, "itemId": 0, "min": 90, "max": 100},
];

export const WEEKLY_GOAL_SETS: readonly (readonly CrazyJimGoal[])[] = [
  [
    {"type": 5, "value": 4800, "itemId": 0, "min": 0, "max": 0},
    {"type": 5, "value": 4800, "itemId": 0, "min": 0, "max": 0},
    {"type": 4, "value": 2000, "itemId": 0, "min": 0, "max": 0},
    {"type": 2, "value": 1000, "itemId": 0, "min": 0, "max": 0},
    {"type": 3, "value": 10000, "itemId": 0, "min": 0, "max": 0},
    {"type": 8, "value": 2000, "itemId": 0, "min": 0, "max": 0},
  ],
  [
    {"type": 1, "value": 80, "itemId": 0, "min": 0, "max": 0},
    {"type": 1, "value": 80, "itemId": 0, "min": 0, "max": 0},
    {"type": 7, "value": 100, "itemId": 0, "min": 0, "max": 0},
    {"type": 9, "value": 8, "itemId": 0, "min": 0, "max": 0},
    {"type": 11, "value": 6, "itemId": 0, "min": 0, "max": 0},
    {"type": 12, "value": 13, "itemId": 0, "min": 0, "max": 0},
    {"type": 14, "value": 200, "itemId": 0, "min": 0, "max": 0},
    {"type": 15, "value": 10, "itemId": 0, "min": 0, "max": 0},
    {"type": 16, "value": 100, "itemId": 0, "min": 0, "max": 0},
    {"type": 19, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 20, "value": 100, "itemId": 0, "min": 0, "max": 0},
    {"type": 24, "value": 4, "itemId": 0, "min": 0, "max": 0},
  ],
  [
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 6, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 17, "value": 15, "itemId": 0, "min": 0, "max": 0},
    {"type": 18, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 13, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 13, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 13, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 25, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 25, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 25, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 25, "value": 5, "itemId": 0, "min": 0, "max": 0},
    {"type": 21, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 21, "value": 3, "itemId": 0, "min": 0, "max": 0},
    {"type": 21, "value": 3, "itemId": 0, "min": 0, "max": 0},
  ],
];

export const RIDDLE_WORDS: readonly string[] = ["ITS", "DANGEROUS", "TO", "GO", "ALONE", "TAKE", "THIS", "AND", "SMASH", "THE", "LEFTWARD", "JELLYFISH", "WHICH", "IS", "ATOP", "THE", "WHITE", "DOOR", "!"];

export const DAY_SECONDS = 0x127500;
export const DAY_OFFSET = 0x3f480;
export const BETA_DAY_SECONDS = 900;

/** Item info lookup used by goal/daily helpers, injected to avoid a hard cycle. */
export interface TelephoneItemInfo {
  name(itemId: number): string;
  baseName(itemId: number): string;
  rarity(itemId: number): number;
  flags(itemId: number): number;
  valid(itemId: number): boolean;
  count(): number;
}

/** ItemInfoManager::GetRandomItemInRarityRange mirror (deterministic RNG). */
export function randomItemInRarityRange(min: number, max: number, rng: CRandom, info: TelephoneItemInfo, baseOf: (id: number) => number): number {
  for (let attempts = 0; attempts < 10000; attempts++) {
    let idx = rng.randomRange(2, info.count());
    if (((info.flags(idx) ?? 0) & 0x800) !== 0) idx = baseOf(idx);
    if (info.valid(idx) && info.rarity(idx) >= min && info.rarity(idx) <= max) return idx;
  }
  return 16;
}

/** Mersenne Twister CRandom (seed default 0x1105). */
export class CRandom {
  private state: number[] = new Array(624).fill(0);
  private index = 0;

  constructor(seed = 0x1105) {
    this.seed(seed);
  }

  public seed(seed: number): void {
    this.state[0] = seed >>> 0;
    for (let i = 1; i < 624; i++) {
      const prev = this.state[i - 1]!;
      this.state[i] = (Math.imul(1812433253, prev ^ (prev >>> 30)) + i) >>> 0;
    }
    this.index = 0;
  }

  private next(): number {
    if (this.index >= 624) this.twist();
    let y = this.state[this.index++]!;
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  private twist(): void {
    for (let i = 0; i < 624; i++) {
      const next = (i + 1) % 624;
      const y = (this.state[i]! & 0x80000000) | (this.state[next]! & 0x7fffffff);
      let value = this.state[(i + 397) % 624]! ^ (y >>> 1);
      if (y & 1) value ^= 0x9908b0df;
      this.state[i] = value >>> 0;
    }
    this.index = 0;
  }

  public random(n: number): number {
    return n <= 0 ? 0 : this.next() % n;
  }

  public randomRange(min: number, max: number): number {
    if (max === min) return min;
    if (max <= min) return min;
    return min + (this.next() % (max - min));
  }
}

/** libc rand() style RNG used by global RandomRange/Random helpers. */
export class LibcRandom {
  private seedValue = 1;

  public seed(value: number): void {
    this.seedValue = (value >>> 0) || 1;
  }

  public next(): number {
    this.seedValue = (Math.imul(this.seedValue, 1103515245) + 12345) >>> 0;
    return (this.seedValue >>> 16) & 0x7fff;
  }

  public random(n: number): number {
    return n <= 0 ? 0 : this.next() % n;
  }

  public randomRange(min: number, max: number): number {
    if (max === min) return min;
    if (max <= min) return min;
    return min + (this.next() % (max - min));
  }
}

export const libcRandom = new LibcRandom();

export function roundMoney(value: number, decimals = 0): string {
  const factor = 10 ** Math.max(0, decimals);
  const rounded = Math.round(value * factor) / factor;
  return floatToMoney(rounded, decimals);
}

/** FloatToMoney: deterministic replacement for the locale formatting routine. */
export function floatToMoney(value: number, decimals = 0): string {
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(Math.max(0, decimals));
  const [intPartRaw, fracPart] = fixed.split(".");
  const intPart = (intPartRaw ?? "0").replace(/^0+(?=\d)/, "");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const frac = decimals > 0 && fracPart ? "." + fracPart : "";
  return (negative ? "-" : "") + grouped + frac;
}

/** IntToTimeSeconds human readable formatting (human=true call sites). */
export function intToTimeSeconds(totalSeconds: number, human = true): string {
  if (totalSeconds <= 0) return "None";
  if (!human) {
    const total = Math.floor(totalSeconds);
    const hours = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    return hours > 0 ? `${hours}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}` : `${mins}:${String(secs).padStart(2, "0")}`;
  }
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hour" : "hours"}`);
  if (mins > 0) parts.push(`${mins} ${mins === 1 ? "min" : "mins"}`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs} secs`);
  return parts.join(", ");
}

export function getDateAndTime(now = new Date()): { month: number; day: number; year: number; hour: number; minute: number; second: number } {
  return {
    month: now.getMonth() + 1,
    day: now.getDate(),
    year: now.getFullYear(),
    hour: now.getHours(),
    minute: now.getMinutes(),
    second: now.getSeconds(),
  };
}

/** DailyQuestInfo: deterministic daily item pair and required count. */
export function dailyQuestInfo(info: TelephoneItemInfo, baseOf: (id: number) => number, now = new Date()): { itemA: number; itemB: number; count: number } {
  const dt = getDateAndTime(now);
  const rng = new CRandom(dt.year * 0x17d + dt.month * 0x31 + dt.day);
  const itemA = randomItemInRarityRange(2, 30, rng, info, baseOf);
  const itemB = randomItemInRarityRange(31, 100, rng, info, baseOf);
  const rarityB = info.rarity(itemB);
  const raw = Math.floor(((100 - rarityB) * 0x20) / 0x46) + rng.randomRange(-5, 5);
  const count = Math.min(40, Math.max(1, raw));
  return { itemA, itemB, count };
}

/** ROT13 used by RiddleText. */
function rot13(text: string): string {
  return text.replace(/[a-zA-Z]/g, (ch) => {
    const code = ch.charCodeAt(0);
    const base = code >= 97 ? 97 : 65;
    return String.fromCharCode(((code - base + 13) % 26) + base);
  });
}

export function riddleText(seed: number): string {
  const mod = ((seed % RIDDLE_WORDS.length) + RIDDLE_WORDS.length) % RIDDLE_WORDS.length;
  const word = RIDDLE_WORDS[mod] ?? "!";
  return rot13(word) + ". . . .";
}

/** DescribeCrazyJimGoal: exact English templates from the official server. */
export function describeCrazyJimGoal(goal: CrazyJimGoal | undefined, baseNameOf: (itemId: number) => string): string {
  if (!goal) return "???";
  const n = String(goal.value);
  switch (goal.type) {
    case 0:
      return `Deliver ${n} ${baseNameOf(goal.itemId)}`;
    case 1:
      return `Defeat ${n} players in Games`;
    case 2:
      return `Smash ${n} blocks`;
    case 3:
      return `Smash ${n} rarity of blocks`;
    case 4:
      return `Plant ${n} rarity of trees`;
    case 5:
      return `Harvest ${n} rarity from trees`;
    case 6:
      return `Earn ${n} Growtokens`;
    case 7:
      return `Collect ${n} items from Providers`;
    case 8:
      return `Earn ${n} XP`;
    case 9:
      return `Complete ${n} surgeries`;
    case 10:
      return `Win ${n} Carnival games`;
    case 11:
      return `Defeat ${n} criminals in card battles`;
    case 12:
      return `Find ${n} radioactive items with a Geiger Counter`;
    case 13:
      return `Shatter ${n} Balanced Harmonic Crystals`;
    case 14:
      return `Catch ${n}lbs. of fish`;
    case 15:
      return `Trap ${n} Ghosts`;
    case 16:
      return `Put out ${n} fires`;
    case 17:
      return `Beat ${n} Pet Trainers`;
    case 18:
      return `Survive Wolfworld ${n} times`;
    case 19:
      return `Sew ${n} items`;
    case 20:
      return `Trap ${n}lbs. of sea life in Lobster Traps`;
    case 21:
      return `Forge ${n} items`;
    case 22:
      return `Store ${n} Ghosts in Spirit Storage Units`;
    case 24:
      return `Create ${n} Synthetic Chemicals`;
    case 25:
      return `Cook ${n} meals`;
    default:
      return "???";
  }
}

export interface CrazyJimPrize {
  name: string;
  min: number;
  max: number;
  itemId: number;
}

export function crazyJimPrize(slot: number, level: number): CrazyJimPrize {
  let min = 0;
  let max = 0;
  let itemId = 0;
  let name = "???";
  if (slot === 0) {
    name = "Seed";
    min = level;
    max = Math.floor(level / 5);
    itemId = 3;
  } else if (slot === 1) {
    name = "Gem";
    min = Math.max(level * 50, 50);
    max = level;
    itemId = 0x70;
  } else if (slot === 2) {
    name = "Experience";
    min = level * 100;
    max = level * 100;
    itemId = 0;
  }
  if (max < 1) max = 1;
  if (min < max) min = max;
  return { name, min, max, itemId };
}

/** GetCrazyJimWeeklyGoal: negative/out-of-range indexes fall back to slot 0. */
export function getCrazyJimWeeklyGoal(index: number, slot: number): CrazyJimGoal {
  const set = WEEKLY_GOAL_SETS[slot] ?? WEEKLY_GOAL_SETS[0]!;
  if (index < 0 || index >= set.length) return set[0]!;
  return set[index]!;
}

export function weeklyPeriod(nowSeconds: number, beta: boolean): number {
  return beta ? Math.floor(nowSeconds / BETA_DAY_SECONDS) : Math.floor((nowSeconds + DAY_OFFSET) / DAY_SECONDS);
}

export function weeklyResetSeconds(nowSeconds: number, beta: boolean): number {
  if (beta) return (weeklyPeriod(nowSeconds, true) + 1) * BETA_DAY_SECONDS - nowSeconds;
  return (weeklyPeriod(nowSeconds, false) + 1) * DAY_SECONDS - (nowSeconds + DAY_OFFSET);
}

/** GetSalesPrice. */
export function getSalesPrice(def: SalesmanDef, itemId: number, odds: number, totalOdds: number): number {
  if (itemId === 0x5ce) return def.overridePrice;
  if (odds === 0) return 0;
  if (def.roundingFlag !== 0) {
    const price = def.multiplier * odds - (def.multiplier * odds) % def.roundingDivisor;
    return price === 0 ? 0 : price;
  }
  const ratio = Math.floor(totalOdds / odds);
  if (ratio < def.minPrice) return 0;
  const price = ratio * def.multiplier;
  const rounded = price - (price % def.roundingDivisor);
  return rounded;
}

export function findSalesmanByPage(pageNumber: number): SalesmanDef | undefined {
  return SALESMAN_DEFS.find((def) => def.listPage === pageNumber || def.itemPage === pageNumber);
}

export function findSalesmanByListPage(pageNumber: number): SalesmanDef | undefined {
  return SALESMAN_DEFS.find((def) => def.listPage === pageNumber);
}

/** Caller-ID rewrite for pages 41100..41199. */
export function rewriteDisplayedNumber(requested: number, playerId: number): number {
  if (requested >= 41100 && requested <= 41199) {
    return requested % 100 === playerId % 100 ? 41100 : -7;
  }
  return requested;
}

/** Exact-number page lookup without any fallback. */
export function findPhonePage(number: number): PhonePage | undefined {
  return PHONE_PAGES_BY_NUMBER.get(number);
}

/** Displayed page lookup: exact number first, then the -1 disconnected page. */
export function lookupDisplayedPage(displayedNumber: number): PhonePage | undefined {
  return findPhonePage(displayedNumber) ?? findPhonePage(-1);
}

/** Source page lookup used for choice action overrides (no fallback). */
export function findSourcePage(requestedNumber: number): PhonePage | undefined {
  return findPhonePage(requestedNumber);
}

export function sourceChoice(page: PhonePage | undefined, index: number): PhoneCallChoice | null {
  if (!page || index < 0 || index >= page.choices.length) return null;
  return page.choices[index] ?? null;
}

export function lookupPhonePage(requested: number, playerId: number): { page: PhonePage | undefined; displayedNum: number } {
  const displayedNum = rewriteDisplayedNumber(requested, playerId);
  return { page: lookupDisplayedPage(displayedNum), displayedNum };
}

export interface DailyBonusDef {
  /** Bit in extra stat 0x8a. */
  flag: number;
  /** Awesomeness and extra stat 0x66 gate (type * 5 + 5). */
  threshold: number;
  name: string;
  desc: string;
}

export const DAILY_BONUS_DEFS: readonly DailyBonusDef[] = [
  { flag: 1, threshold: 5, name: "Gem Bonus", desc: "" },
  { flag: 2, threshold: 10, name: "Fish Bonus", desc: "Double fish for your first catch when Fishing." },
  { flag: 4, threshold: 15, name: "Surgery Bonus", desc: "Double prize for your first Surgery." },
  { flag: 8, threshold: 20, name: "Geiger Bonus", desc: "Double items with your first Geiger Counter use." },
  { flag: 0x10, threshold: 25, name: "Super Bonus", desc: "Double prize for your first Villain defeated." },
  { flag: 0x20, threshold: 30, name: "Token Bonus", desc: "Get 1,000xp with your first Growtoken." },
  { flag: 0x40, threshold: 35, name: "Lobster Bonus", desc: "Double items in your first Lobster Trap." },
  { flag: 0x80, threshold: 40, name: "Wolf Bonus", desc: "Double prize for your first Wolfworld." },
  { flag: 0x100, threshold: 45, name: "Pet Bonus", desc: "Bonus Pet Trainer Medal for your first Pet Battle." },
  { flag: 0x200, threshold: 50, name: "Synth Bonus", desc: "Double prize for your first Chemsynth." },
  { flag: 0x400, threshold: 55, name: "Cooking Bonus", desc: "Get a Mac n' Cheese Star for your first edible meal Cooked." },
  { flag: 0x800, threshold: 60, name: "Life Bonus", desc: "Get a Growtoken for finishing all 3 Life Goals." },
  { flag: 0x1000, threshold: 65, name: "Mega Bonus", desc: "Get 2 Growtokens for earning all other Daily Bonuses!" },
];

export const FREE_GOAL_TYPE_SENTINEL = 999;
