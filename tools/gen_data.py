#!/usr/bin/env python3
# Generates the offline data files for Thuli. Run: python3 tools/gen_data.py
import json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
DATA.mkdir(parents=True, exist_ok=True)

# ---------- Alphabet: 12 + 18 + 1 + 216 = 247 ----------
VOWELS = [
    ('u1', 'அ', 'a', 'short a', '', 'அணில்', 'squirrel'),
    ('u2', 'ஆ', 'aa', 'long aa', 'ா', 'ஆடு', 'goat'),
    ('u3', 'இ', 'i', 'short i', 'ி', 'இலை', 'leaf'),
    ('u4', 'ஈ', 'ee', 'long ee', 'ீ', 'ஈ', 'fly'),
    ('u5', 'உ', 'u', 'short u', 'ு', 'உரல்', 'grinding stone'),
    ('u6', 'ஊ', 'oo', 'long oo', 'ூ', 'ஊஞ்சல்', 'swing'),
    ('u7', 'எ', 'e', 'short e', 'ெ', 'எலி', 'mouse'),
    ('u8', 'ஏ', 'ae', 'long ae', 'ே', 'ஏணி', 'ladder'),
    ('u9', 'ஐ', 'ai', 'ai', 'ை', 'ஐந்து', 'five'),
    ('u10', 'ஒ', 'o', 'short o', 'ொ', 'ஒட்டகம்', 'camel'),
    ('u11', 'ஓ', 'oa', 'long oa', 'ோ', 'ஓடம்', 'boat'),
    ('u12', 'ஔ', 'au', 'au', 'ௌ', 'ஔவையார்', 'Auvaiyar (poet)'),
]
CONS = [
    ('m1', 'க்', 'க', 'k', 'hard'), ('m2', 'ங்', 'ங', 'ng', 'soft'),
    ('m3', 'ச்', 'ச', 'ch', 'hard'), ('m4', 'ஞ்', 'ஞ', 'nj', 'soft'),
    ('m5', 'ட்', 'ட', 't', 'hard'), ('m6', 'ண்', 'ண', 'N', 'soft'),
    ('m7', 'த்', 'த', 'th', 'hard'), ('m8', 'ந்', 'ந', 'n', 'soft'),
    ('m9', 'ப்', 'ப', 'p', 'hard'), ('m10', 'ம்', 'ம', 'm', 'soft'),
    ('m11', 'ய்', 'ய', 'y', 'medium'), ('m12', 'ர்', 'ர', 'r', 'medium'),
    ('m13', 'ல்', 'ல', 'l', 'medium'), ('m14', 'வ்', 'வ', 'v', 'medium'),
    ('m15', 'ழ்', 'ழ', 'zh', 'medium'), ('m16', 'ள்', 'ள', 'L', 'medium'),
    ('m17', 'ற்', 'ற', 'tr', 'hard'), ('m18', 'ன்', 'ன', 'n', 'soft'),
]
SUFFIX = ['a', 'aa', 'i', 'ee', 'u', 'oo', 'e', 'ae', 'ai', 'o', 'oa', 'au']

vowels = [dict(id=i, g=g, roman=r, sound=s, sign=sg, example=ex, exEn=en)
          for i, g, r, s, sg, ex, en in VOWELS]
consonants = [dict(id=i, g=g, base=b, roman=r, group=p) for i, g, b, r, p in CONS]
combos = []
for ci, (cid, pulli, base, crom, group) in enumerate(CONS):
    for vi, v in enumerate(vowels):
        glyph = base if vi == 0 else base + v['sign']
        combos.append(dict(
            id='cm%d-%d' % (ci + 1, vi + 1), g=glyph, roman=crom + SUFFIX[vi],
            con=cid, vowel=v['id'], conG=pulli, vowelG=v['g'],
            note='%s + %s' % (pulli, v['g'])
        ))
aytham = dict(id='ay', g='ஃ', roman='ah', sound='rare aytham',
              example='எஃகு', exEn='steel',
              note='A rare letter. You only need to recognise it.')

# ---------- Words: short, shared everyday Tamil ----------
W = []
def add(group, core, rows):
    for ta, roman, en, note in rows:
        W.append(dict(id='w%03d' % (len(W) + 1), ta=ta, roman=roman,
                      en=en, group=group, core=core, note=note))

NOTE_VAR = 'Spoken Sri Lankan Tamil varies by family and region; this is shared written Tamil.'
add('People & I', True, [
    ('நான்', 'naan', 'I', NOTE_VAR), ('நீ', 'nee', 'you (one person)', NOTE_VAR),
    ('அவன்', 'avan', 'he', NOTE_VAR), ('அவள்', 'aval', 'she', NOTE_VAR),
    ('அது', 'adhu', 'it', NOTE_VAR),
])
add('To be & yes', True, [
    ('இருக்கிறேன்', 'irukkiren', 'I am', NOTE_VAR),
    ('இருக்கிறாய்', 'irukkiray', 'you are (one person)', NOTE_VAR),
    ('இருக்கிறது', 'irukkiradhu', 'it is / there is', NOTE_VAR),
    ('இருக்கிறார்', 'irukkiraar', 'he/she is (polite)', NOTE_VAR),
    ('இல்லை', 'illai', 'no / not', NOTE_VAR), ('ஆம்', 'aam', 'yes', NOTE_VAR),
])
add('Family', True, [
    ('அம்மா', 'ammaa', 'mother', NOTE_VAR), ('அப்பா', 'appaa', 'father', NOTE_VAR),
    ('மகள்', 'magal', 'daughter', NOTE_VAR), ('மகன்', 'magan', 'son', NOTE_VAR),
    ('குடும்பம்', 'kudumbam', 'family', NOTE_VAR),
])
add('Polite words', True, [
    ('வணக்கம்', 'vanakkam', 'greetings / hello', 'A polite greeting.'),
    ('நன்றி', 'nandri', 'thank you', 'A polite thank-you.'),
    ('தயவுசெய்து', 'thayavuseythu', 'please', 'Use it to make a request soft.'),
    ('மன்னிக்கவும்', 'mannikkavum', 'excuse me / sorry', 'Polite and formal.'),
    ('சரி', 'sari', 'okay', 'Common in everyday speech.'),
])
add('Question words', True, [
    ('யார்', 'yaar', 'who', NOTE_VAR), ('என்ன', 'enna', 'what', NOTE_VAR),
    ('எங்கே', 'enge', 'where', NOTE_VAR), ('எப்போது', 'eppodhu', 'when', NOTE_VAR),
    ('ஏன்', 'en', 'why', NOTE_VAR),
])
add('Food & drink 1', True, [
    ('தண்ணீர்', 'thanneer', 'water', 'Commonly used in Sri Lanka.'),
    ('தேநீர்', 'theneer', 'tea', 'Commonly used in Sri Lanka.'),
    ('சோறு', 'soru', 'rice meal', 'Everyday word for a meal of rice.'),
    ('கறி', 'kari', 'curry', NOTE_VAR), ('பால்', 'paal', 'milk', NOTE_VAR),
])
add('Food & drink 2', True, [
    ('பழம்', 'pazham', 'fruit', NOTE_VAR),
    ('மாம்பழம்', 'maampazham', 'mango', NOTE_VAR),
    ('வாழைப்பழம்', 'vaazhaippazham', 'banana', NOTE_VAR),
    ('முட்டை', 'muttai', 'egg', NOTE_VAR),
    ('உருளைக்கிழங்கு', 'urulaikkizhangu', 'potato', NOTE_VAR),
])
add('Places', True, [
    ('வீடு', 'veedu', 'home / house', NOTE_VAR),
    ('பள்ளி', 'palli', 'school', 'Also used for learning in some contexts.'),
    ('கடை', 'kadai', 'shop', NOTE_VAR),
    ('பேருந்து', 'perundhu', 'bus', 'Standard word used in Sri Lanka.'),
    ('பள்ளிவாசல்', 'pallivaasal', 'mosque', 'Shared Tamil word for a mosque.'),
])
add('Numbers 1-5', True, [
    ('ஒன்று', 'ondru', 'one', NOTE_VAR), ('இரண்டு', 'irandu', 'two', NOTE_VAR),
    ('மூன்று', 'moonru', 'three', NOTE_VAR), ('நான்கு', 'naanku', 'four', NOTE_VAR),
    ('ஐந்து', 'ainthu', 'five', NOTE_VAR),
])
add('Numbers 6-10', True, [
    ('ஆறு', 'aaru', 'six', NOTE_VAR), ('ஏழு', 'ezhu', 'seven', NOTE_VAR),
    ('எட்டு', 'ettu', 'eight', NOTE_VAR), ('ஒன்பது', 'onbadhu', 'nine', NOTE_VAR),
    ('பத்து', 'paththu', 'ten', NOTE_VAR),
])
add('Small verbs', True, [
    ('பேசு', 'pesu', 'speak (command)', 'A short command form.'),
    ('படி', 'padi', 'read / study (command)', 'A short command form.'),
    ('எழுது', 'ezhuthu', 'write (command)', 'A short command form.'),
    ('போ', 'po', 'go (command)', 'A short command form.'),
    ('வா', 'vaa', 'come (command)', 'A short command form.'),
])
add('Want & understand', True, [
    ('சாப்பிடு', 'saappidu', 'eat (command)', 'A short command form.'),
    ('குடி', 'kudi', 'drink (command)', 'A short command form.'),
    ('வாங்கு', 'vaangu', 'buy / take (command)', 'A short command form.'),
    ('விரும்புகிறேன்', 'virumbugiren', 'I want', 'Use after the thing you want.'),
    ('புரிகிறது', 'purigadhu', 'I understand / it is clear', NOTE_VAR),
])
add('Time', False, [
    ('இன்று', 'indru', 'today', NOTE_VAR), ('நாளை', 'naalai', 'tomorrow', NOTE_VAR),
    ('நேற்று', 'nertru', 'yesterday', NOTE_VAR), ('இப்போது', 'ippodhu', 'now', NOTE_VAR),
    ('நாள்', 'naal', 'day', NOTE_VAR),
])
add('People', False, [
    ('நண்பன்', 'nanban', 'friend (male)', NOTE_VAR),
    ('நண்பி', 'nanbi', 'friend (female)', NOTE_VAR),
    ('ஆசிரியர்', 'aasiriyar', 'teacher', NOTE_VAR),
    ('மாணவன்', 'maanavan', 'student (male)', NOTE_VAR),
    ('மருத்துவர்', 'maruthuvar', 'doctor', NOTE_VAR),
])
add('Describing', False, [
    ('பெரிய', 'periya', 'big', 'Put before a noun.'),
    ('சிறிய', 'siriya', 'small', 'Put before a noun.'),
    ('நல்ல', 'nalla', 'good', 'Put before a noun.'),
    ('புதிய', 'puthiya', 'new', 'Put before a noun.'),
    ('பழைய', 'pazhaya', 'old', 'Put before a noun.'),
])
add('Colours', False, [
    ('சிவப்பு', 'sivappu', 'red', NOTE_VAR), ('நீலம்', 'neelam', 'blue', NOTE_VAR),
    ('பச்சை', 'pachchai', 'green', NOTE_VAR), ('வெள்ளை', 'vellai', 'white', NOTE_VAR),
    ('கருப்பு', 'karuppu', 'black', NOTE_VAR),
])
add('Body', False, [
    ('கை', 'kai', 'hand', NOTE_VAR), ('கண்', 'kan', 'eye', NOTE_VAR),
    ('தலை', 'thalai', 'head', NOTE_VAR), ('கால்', 'kaal', 'foot / leg', NOTE_VAR),
    ('முகம்', 'mugam', 'face', NOTE_VAR),
])
add('At home', False, [
    ('கதவு', 'kadhavu', 'door', NOTE_VAR), ('சாளரம்', 'saalaram', 'window', NOTE_VAR),
    ('மேசை', 'maesai', 'table', NOTE_VAR), ('நாற்காலி', 'naarkkaali', 'chair', NOTE_VAR),
    ('படுக்கை', 'padukkai', 'bed', NOTE_VAR),
])
add('Money & shop', False, [
    ('பணம்', 'panam', 'money', NOTE_VAR), ('விலை', 'vilai', 'price', NOTE_VAR),
    ('ரூபாய்', 'roobai', 'rupee', 'Used in Sri Lanka.'),
    ('கொடு', 'kodu', 'give (command)', 'A short command form.'),
    ('எடு', 'edu', 'take (command)', 'A short command form.'),
])
add('More verbs', False, [
    ('திற', 'thira', 'open (command)', 'A short command form.'),
    ('மூடு', 'moodu', 'close (command)', 'A short command form.'),
    ('நிற்கு', 'nirku', 'stand (command)', 'A short command form.'),
    ('உட்கார்', 'utkaar', 'sit (command)', 'A short command form.'),
    ('ஓடு', 'odu', 'run (command)', 'A short command form.'),
])
add('Feelings', False, [
    ('மகிழ்ச்சி', 'magizhchi', 'happiness', NOTE_VAR),
    ('கவலை', 'kavalai', 'worry', NOTE_VAR), ('பயம்', 'bayam', 'fear', NOTE_VAR),
    ('பசி', 'pasi', 'hunger', NOTE_VAR), ('தாகம்', 'thaagam', 'thirst', NOTE_VAR),
])
add('Culture & community', False, [
    ('தமிழ்', 'thamizh', 'Tamil', 'The language you are learning.'),
    ('அரபி', 'arabhi', 'Arabic', 'Arwi uses Arabic script for Tamil.'),
    ('ஓது', 'othu', 'recite / read (command)', 'A short command form.'),
    ('சோனகர்', 'sonakar', 'Tamil-speaking Sri Lankan Muslim', 'A Tamil term; see Credits.'),
    ('அமைதி', 'amaidhi', 'peace', NOTE_VAR),
])
add('Getting around', False, [
    ('வண்டி', 'vandi', 'vehicle / cart', NOTE_VAR), ('கார்', 'kaar', 'car', NOTE_VAR),
    ('ரயில்', 'rayil', 'train', NOTE_VAR), ('விமானம்', 'vimanam', 'aeroplane', NOTE_VAR),
    ('சாலை', 'saalai', 'road', NOTE_VAR),
])
add('Here & there', False, [
    ('இங்கே', 'inge', 'here', NOTE_VAR), ('அங்கே', 'ange', 'there', NOTE_VAR),
    ('எங்கள்', 'engal', 'our', NOTE_VAR), ('உங்கள்', 'ungal', 'your (plural / polite)', NOTE_VAR),
    ('மட்டும்', 'mattum', 'only', 'Put after the word it limits.'),
])
add('I do verbs', False, [
    ('பேசுகிறேன்', 'pesugiren', 'I speak', NOTE_VAR),
    ('படிக்கிறேன்', 'padikkiren', 'I read / study', NOTE_VAR),
    ('எழுதுகிறேன்', 'ezhuthugiren', 'I write', NOTE_VAR),
    ('சாப்பிடுகிறேன்', 'saappidugiren', 'I eat', NOTE_VAR),
    ('குடிக்கிறேன்', 'kudikkiren', 'I drink', NOTE_VAR),
])

GROUPS = []
seen_groups = []
for w in W:
    if w['group'] not in seen_groups:
        seen_groups.append(w['group'])
for g in seen_groups:
    GROUPS.append(dict(id='g%02d' % (len(GROUPS) + 1), name=g,
                       core=next(w['core'] for w in W if w['group'] == g)))

# ---------- Sentences: tiny, exact tokens, no surprise grammar ----------
S = []
def add_s(group, rows):
    for ta, en, note in rows:
        S.append(dict(id='s%03d' % (len(S) + 1), ta=ta, en=en, note=note, group=group))

add_s('Starting sentences', [
    ('நான் இருக்கிறேன்', 'I am.', 'Add a place word to say where.'),
    ('நீ இருக்கிறாய்', 'You are.', 'Familiar, one person.'),
    ('அது இருக்கிறது', 'It is there.', 'For a thing or animal.'),
    ('ஆம் நான் இருக்கிறேன்', 'Yes, I am.', 'A simple yes answer.'),
])
add_s('Family', [
    ('அம்மா இருக்கிறார்', 'Mother is here.', 'Polite "is" for a person.'),
    ('அப்பா இருக்கிறார்', 'Father is here.', 'Polite "is" for a person.'),
    ('அவள் மகள்', 'She is a daughter.', 'Short identifying sentence.'),
    ('அவன் மகன்', 'He is a son.', 'Short identifying sentence.'),
])
add_s('Polite words', [
    ('வணக்கம்', 'Hello / greetings.', 'A complete greeting by itself.'),
    ('நன்றி', 'Thank you.', 'A complete polite phrase.'),
    ('தயவுசெய்து', 'Please.', 'Add it to a request.'),
    ('மன்னிக்கவும்', 'Excuse me / sorry.', 'Polite and formal.'),
])
add_s('Questions', [
    ('யார்', 'Who?', 'One-word question.'),
    ('என்ன', 'What?', 'One-word question.'),
    ('எங்கே', 'Where?', 'One-word question.'),
    ('ஏன்', 'Why?', 'One-word question.'),
])
add_s('Food & drink', [
    ('தண்ணீர் இருக்கிறது', 'There is water.', 'Thing + "there is".'),
    ('தேநீர் இருக்கிறது', 'There is tea.', 'Thing + "there is".'),
    ('நான் சோறு விரும்புகிறேன்', 'I want a rice meal.', 'Thing before "I want".'),
    ('பால் குடி', 'Drink milk.', 'A short command.'),
])
add_s('More food', [
    ('நான் மாம்பழம் விரும்புகிறேன்', 'I want a mango.', 'Thing before "I want".'),
    ('வாழைப்பழம் இருக்கிறது', 'There is a banana.', 'Thing + "there is".'),
    ('முட்டை இருக்கிறது', 'There is an egg.', 'Thing + "there is".'),
    ('நல்ல பழம்', 'Good fruit.', 'Describing word comes first.'),
])
add_s('Places', [
    ('வீடு இங்கே இருக்கிறது', 'The house is here.', 'Place word before "is".'),
    ('கடை அங்கே இருக்கிறது', 'The shop is there.', 'Place word before "is".'),
    ('பள்ளி போ', 'Go to school.', 'A short command.'),
    ('பள்ளிவாசல் எங்கே', 'Where is the mosque?', 'Question word at the end.'),
])
add_s('Numbers', [
    ('ஒன்று இரண்டு மூன்று', 'One, two, three.', 'Count slowly.'),
    ('நான்கு ஐந்து ஆறு', 'Four, five, six.', 'Count slowly.'),
    ('ஏழு எட்டு ஒன்பது', 'Seven, eight, nine.', 'Count slowly.'),
    ('நான் பத்து விரும்புகிறேன்', 'I want ten.', 'Number before "I want".'),
])
add_s('I do', [
    ('நான் தமிழ் பேசுகிறேன்', 'I speak Tamil.', 'Language + "I speak".'),
    ('நான் தமிழ் படிக்கிறேன்', 'I read / study Tamil.', 'Language + "I read".'),
    ('நான் தமிழ் எழுதுகிறேன்', 'I write Tamil.', 'Language + "I write".'),
    ('நீ தமிழ் பேசு', 'You speak Tamil.', 'A short command.'),
])
add_s('Eating & drinking', [
    ('நான் சோறு சாப்பிடுகிறேன்', 'I eat a rice meal.', 'Thing before "I eat".'),
    ('நான் தண்ணீர் குடிக்கிறேன்', 'I drink water.', 'Thing before "I drink".'),
    ('சோறு சாப்பிடு', 'Eat the meal.', 'A short command.'),
    ('தண்ணீர் குடி', 'Drink water.', 'A short command.'),
])
add_s('Describing', [
    ('நல்ல பழம்', 'Good fruit.', 'Describing word comes first.'),
    ('பெரிய வீடு', 'Big house.', 'Describing word comes first.'),
    ('சிவப்பு கார்', 'Red car.', 'Colour + noun.'),
    ('வெள்ளை கார்', 'White car.', 'Colour + noun.'),
])
add_s('Everyday talk', [
    ('இங்கே வா', 'Come here.', 'Place + command.'),
    ('அங்கே போ', 'Go there.', 'Place + command.'),
    ('நான் புரிகிறது', 'I understand.', 'Use when something is clear.'),
    ('நான் உங்கள் நண்பன்', 'I am your friend.', 'Polite "your".'),
])

# ---------- Validate before writing ----------
assert len(vowels) == 12 and len(consonants) == 18 and len(combos) == 216
assert len({v['g'] for v in vowels}) == 12
assert len({c['g'] for c in consonants}) == 18
assert len({c['g'] for c in combos}) == 216, 'duplicate uyirmei glyph'
assert len(W) >= 100 and len({w['id'] for w in W}) == len(W)
assert len({w['ta'] for w in W}) == len(W), 'duplicate Tamil word surface form'
by_ta = {w['ta']: w for w in W}
core_ids = [w['id'] for w in W if w['core']]
for s in S:
    s['tokens'] = s['ta'].split(' ')
    missing = [t for t in s['tokens'] if t not in by_ta]
    assert not missing, (s['id'], 'unknown token', missing)
    s['requires'] = [by_ta[t]['id'] for t in s['tokens']]
    s['roman'] = ' '.join(by_ta[t]['roman'] for t in s['tokens'])
    assert ' '.join(s['tokens']) == s['ta']
assert len(S) >= 40
assert len({x['id'] for x in S}) == len(S)

SOURCES = [
    dict(title='Unicode 17.0, Chapter 12 — South and Central Asia-I',
         url='https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-12/',
         note='Tamil is an abugida; the dot (puḷḷi) suppresses the inherent vowel.'),
    dict(title='Tamil Academy — Tamil alphabet chart',
         url='https://tamil.academy/tamil/alphabet',
         note='12 vowels, 18 consonants, 216 combinations and the aytham = 247 letters.'),
    dict(title='Sri Lankan Muslims — language overview',
         url='https://en.wikipedia.org/wiki/Sri_Lankan_Muslims_(ethnic_group)',
         note='Most Sri Lankan Muslims speak Tamil; speech varies by region and family.'),
    dict(title='Arwi — Arabic-script Tamil',
         url='https://en.wikipedia.org/wiki/Arwi',
         note='Arwi is a separate Arabic-script register, not the Tamil script taught here.'),
    dict(title='Piper Tamil Rasa Female voice',
         url='https://huggingface.co/tinisoft/piper-ta_IN-rasa_female-medium',
         note='CC BY 4.0 synthetic voice used for all bundled recordings; Indian Tamil accent.'),
]

def dump(name, obj):
    (DATA / (name + '.json')).write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding='utf-8')
    (DATA / (name + '.js')).write_text(
        '/* Generated by tools/gen_data.py — do not edit by hand. */\nwindow.THULI_' +
        name.upper() + ' = ' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8')

dump('alphabet', dict(vowels=vowels, consonants=consonants, combos=combos, aytham=aytham))
dump('words', dict(groups=GROUPS, items=W, coreIds=core_ids))
dump('sentences', dict(items=S, coreTarget=max(1, round(len(core_ids) * 0.8))))
dump('sources', SOURCES)
print('alphabet:', len(vowels), len(consonants), len(combos), '+1 aytham')
print('words:', len(W), 'core:', len(core_ids), 'groups:', len(GROUPS))
print('sentences:', len(S), 'coreTarget:', round(len(core_ids) * 0.8))
