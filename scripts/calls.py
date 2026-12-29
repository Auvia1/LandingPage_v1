"""The words of every call on the website. scripts/build_calls.py turns them into sound.

A line is (who, language, voice, words, seconds of silence before it; below zero it starts before the other has finished).
Options: say = how it is spelled for the voice, en = the English under it, feel = faster or slower than usual (1 is usual),
scene = the step of the patient journey it opens, room = heard in a room and not on the phone,
ping = a message sound: which part of the line it comes at, or seconds before the line when below zero.
The pictures of "journey" and "home" follow their lines (src/site/shot.js): keep the number and the order of the lines.
"""
AUVIA, AUVIA_HI, AUVIA_TE = "simran_en_conversation", "aparna_hi_customer", "kavitha_te_conversation"
KIRAN, DOCTOR, NURSE, DESK, MOTHER = "sunny_en_social", "shalini_en_companion", "zarina_en_conversation", "ritu_en_medical", "zarina_en_conversation"


def L(who, lang, voice, text, gap=.2, feel=1.0, **more):
    return dict(who=who, lang=lang, voice=voice, text=text, gap=gap, feel=feel, **more)


CALLS = {
    # AUVIA: one patient, from the first ring to the follow-up
    "journey": [
        L("a", "en", AUVIA, "City Clinic, good evening! This is AUVIA, how can I help you?", 1.6, say="City Clinic, good evening! This is Aaviya, how can I help you?", scene="call"),
        L("c", "en", KIRAN, "Hi, um, I’ve had a fever for four days now, and it’s just not going down.", .3, .92),
        L("a", "en", AUVIA, "Oh no, four days? Dr. Meera Rao is in tomorrow morning. Would 9:30 work for you?", .18, say="Oh no, four days? Doctor Meera Rao is in tomorrow morning. Would nine thirty work for you?"),
        L("c", "en", KIRAN, "Yeah, nine thirty works for me.", .3),
        L("a", "en", AUVIA, "Lovely. And your name, please?", .12),
        L("c", "en", KIRAN, "Kiran. Kiran Varma.", .25),
        L("a", "en", AUVIA, "Thanks, Kiran. You’re booked for 9:30, and I’ve just sent it to you on WhatsApp.", .2, say="Thanks, Kiran. You're booked for nine thirty, and I've just sent it to you on WhatsApp.", scene="whatsapp", ping=.78),
        L("c", "en", KIRAN, "Oh, that was quick. Thank you!", .3),
        L("d", "en", DOCTOR, "Hi Kiran, come, have a seat. So, what’s been going on?", 1.5, scene="consult", room=1),
        L("c", "en", KIRAN, "It’s this fever, doctor. Since Sunday. And I feel really weak.", .25, .9, room=1),
        L("d", "en", DOCTOR, "Okay. Any vomiting? Any bleeding?", .2, .95, room=1),
        L("c", "en", KIRAN, "Uh, some vomiting, yesterday. No bleeding.", .3, .92, room=1),
        L("d", "en", DOCTOR, "Alright. Let’s get your blood tested right away.", .22, room=1),
        L("d", "en", DOCTOR, "Kiran, your report is back. It’s dengue, and your platelets are a little low. I’d like to keep you here for two days, just to be safe.", 1.5, .95, scene="lab", room=1),
        L("c", "en", KIRAN, "Okay, doctor, if you think so.", .4, .92, room=1),
        L("n", "en", NURSE, "Bed twelve is ready for you, Kiran. And your medicines are already here.", 1.5, scene="ward", room=1),
        L("s", "en", DESK, "Your insurance claim is filled in. There’s just one thing missing, a copy of your ID card.", 1.5, scene="insurance", room=1),
        L("c", "en", KIRAN, "Oh, sure. Here you go.", .25, room=1),
        L("s", "en", DESK, "Perfect. And it’s sent.", .55, room=1),
        L("d", "en", DOCTOR, "You’re looking so much better! I’ve checked your summary and signed it. You can go home today.", 1.5, scene="discharge", room=1),
        L("c", "en", KIRAN, "Ah, finally! Thank you, doctor.", .2, room=1),
        L("c", "en", KIRAN, "Oh nice, they even remembered my follow-up.", 2.2, scene="followup", ping=-1.1),
    ],
    "move": [
        L("c", "en", "rohan_en_recovery", "Hi, I have an appointment tomorrow, but, um, something’s come up at work.", .15),
        L("a", "en", AUVIA, "No problem at all! Would you like to move it?", .12),
        L("c", "en", "rohan_en_recovery", "Yeah. Is Thursday possible?", .22),
        L("a", "en", AUVIA, "Let me see. Thursday, eleven in the morning?", .2),
        L("c", "en", "rohan_en_recovery", "Perfect, yeah.", .15),
        L("a", "en", AUVIA, "Great, it’s moved. See you Thursday!", .12),
    ],
    "visit": [
        L("a", "hi", AUVIA_HI, "City Clinic, नमस्ते! बताइए।", .15, en="City Clinic, hello! Tell me."),
        L("c", "hi", "kabir_hi_conversational", "जी नमस्ते, वो मम्मी के घुटने में बहुत दर्द है, doctor को दिखाना था।", .22, en="Hello. It’s my mother, her knee hurts a lot. I wanted to show her to a doctor."),
        L("a", "hi", AUVIA_HI, "अच्छा, bone के doctor कल शाम पाँच बजे मिलेंगे। चलेगा?", .15, en="I see. The bone doctor is in tomorrow at 5 PM. Will that do?"),
        L("c", "hi", "kabir_hi_conversational", "हाँ हाँ, पाँच बजे ठीक है।", .12, en="Yes, yes, five is fine."),
        L("a", "hi", AUVIA_HI, "ठीक है, book कर दिया। Details WhatsApp पे आ जाएँगी।", .2, en="Okay, it’s booked. The details will come on WhatsApp."),
    ],
    "urgent": [
        L("c", "te", "charan_te_companion", "హలో! మా నాన్నగారికి ఛాతిలో నొప్పిగా ఉంది, చెమటలు పడుతున్నాయి!", .15, 1.12, en="Hello! My father has chest pain, and he’s sweating!"),
        L("a", "te", AUVIA_TE, "కంగారు పడకండి అండి. ఇప్పుడే మా staff కి కలుపుతున్నాను, line లో ఉండండి.", .08, en="Please don’t panic. I’m connecting you to our staff right now, stay on the line."),
        L("s", "te", "srinath_te_customer", "హలో, City Clinic నుంచి మాట్లాడుతున్నాను. చెప్పండి, ఏమైంది?", .7, 1.05, en="Hello, City Clinic here. Tell me, what happened?"),
    ],
    "scribe": [
        L("d", "en", DOCTOR, "So, what brings you in today?", .15, room=1),
        L("c", "en", "rohan_en_recovery", "Um, I’ve had a fever for three days. And my throat’s really sore.", .3, .95, room=1),
        L("d", "en", DOCTOR, "Okay. Any cough?", .2, room=1),
        L("c", "en", "rohan_en_recovery", "No, no cough.", .25, room=1),
    ],
    # NexovAI: English, Hindi, Telugu, then the rest
    "home": [
        L("a", "en", "sanchita_en_insurance", "Hi, good morning! You were looking at the three-bedroom homes, right?", .15),
        L("c", "en", "shubh_hi_customer", "Yeah, yeah. Is there anything under one crore?", .15),
        L("a", "en", "sanchita_en_insurance", "There is, actually! Sixth floor, east facing. Want to see it this Saturday?", .18),
        L("c", "en", "shubh_hi_customer", "Hmm, Saturday, okay. Around eleven?", .3),
        L("a", "en", "sanchita_en_insurance", "Eleven it is. I’ll send you the location.", .12),
    ],
    "order": [
        L("c", "hi", "aayan_hi_conversational", "Hello, वो मेरा order अभी तक आया नहीं है।", .15, en="Hello, um, my order hasn’t come yet."),
        L("a", "hi", "ritu_hi_customer_warm", "अच्छा, एक second. हाँ, मिल गया। आज शाम सात बजे तक पहुँच जाएगा।", .15, en="Okay, one second. Yes, found it. It will reach you by 7 this evening."),
        L("c", "hi", "aayan_hi_conversational", "पक्का ना? सात के बाद मैं घर पे नहीं रहूँगा।", .2, en="Sure? I won’t be home after seven."),
        L("a", "hi", "ritu_hi_customer_warm", "जी, पक्का। आने से पहले वो आपको call कर लेंगे।", .12, en="Yes, sure. They will call you before they come."),
    ],
    "table": [
        L("c", "te", "srinath_te_customer", "హలో, రేపు రాత్రికి ఒక table కావాలండి.", .15, en="Hello, I need a table for tomorrow night."),
        L("a", "te", "pooja_te_conversation", "తప్పకుండా అండి! ఎంతమంది వస్తున్నారు?", .12, en="Of course! How many of you are coming?"),
        L("c", "te", "srinath_te_customer", "ఆ, నలుగురం. ఎనిమిదింటికి.", .25, en="Um, four of us. At eight."),
        L("a", "te", "pooja_te_conversation", "సరే అండి, book చేసేశాను. రేపు కలుద్దాం!", .18, en="Okay, it’s booked. See you tomorrow!"),
    ],
    "clinic": [
        L("a", "en", AUVIA, "City Clinic, good evening! How can I help you?", .15),
        L("c", "en", MOTHER, "Hi, um, my son has a fever. Is there a doctor tomorrow?", .22),
        L("a", "en", AUVIA, "Oh no, poor thing. Dr. Meera Rao is free at 9:30. Shall I book that for him?", .15, say="Oh no, poor thing. Doctor Meera Rao is free at nine thirty. Shall I book that for him?"),
        L("c", "en", MOTHER, "Yes, please. His name’s Aarav.", .15),
        L("a", "en", AUVIA, "Okay, Aarav, 9:30, done! You’ll get it on WhatsApp in a second.", .18, say="Okay, Aarav, nine thirty, done! You'll get it on WhatsApp in a second."),
    ],
    "payment": [
        L("a", "hi", AUVIA_HI, "नमस्ते राहुल जी! City Clinic से बोल रही हूँ, दो minute बात हो सकती है?", .15, en="Hello Rahul! I’m calling from City Clinic. Do you have two minutes?"),
        L("c", "hi", "rahul_hi_conversational", "हाँ हाँ, बोलिए।", .12, en="Yes, yes, go ahead."),
        L("a", "hi", AUVIA_HI, "वो आपकी last visit का बारह सौ का bill बाकी है।", .15, en="Your last visit’s bill, ₹1,200, is still open."),
        L("c", "hi", "rahul_hi_conversational", "अरे हाँ! मैं तो भूल ही गया था। अभी कर देता हूँ।", .1, en="Oh yes! I completely forgot. I’ll pay it now."),
        L("a", "hi", AUVIA_HI, "कोई बात नहीं! मैंने WhatsApp पे link भेज दिया है।", .15, en="No problem! I’ve sent you the link on WhatsApp."),
    ],
    "solar": [
        L("a", "te", "bindu_te_customer", "హలో అండి! మీరు solar గురించి అడిగారు కదా, దాని గురించే call చేస్తున్నాను.", .15, en="Hello! You asked about solar, so I’m calling about that."),
        L("c", "te", "charan_te_companion", "ఆ, అవునండి. మా ఇంటి మీద పెట్టిద్దాం అనుకుంటున్నా.", .15, en="Ah, yes. I’m thinking of putting it on our house."),
        L("a", "te", "bindu_te_customer", "బాగుందండి! నెలకి current bill ఎంత వస్తుంది?", .15, en="Very good! How much is your power bill each month?"),
        L("c", "te", "charan_te_companion", "ఆ, ఒక నాలుగు వేలు వస్తుంది.", .3, en="Um, about four thousand."),
        L("a", "te", "bindu_te_customer", "అయితే రేపు మా engineer ని పంపించమంటారా?", .15, en="Then shall I send our engineer tomorrow?"),
        L("c", "te", "charan_te_companion", "సరే, పంపించండి.", .2, en="Okay, send them."),
    ],
    "support": [
        L("c", "ta", "arun_ta_customer", "ஹலோ, எங்க வீட்டு fridge cooling ஆகவே இல்ல.", .15, en="Hello, our fridge isn’t cooling at all."),
        L("a", "ta", "nila_ta_customer", "அச்சச்சோ, sorry-ங்க. எப்போலேர்ந்து இந்த problem?", .12, en="Oh no, I’m sorry. Since when?"),
        L("c", "ta", "arun_ta_customer", "நேத்து night-லேர்ந்து.", .2, en="Since last night."),
        L("a", "ta", "nila_ta_customer", "சரிங்க, நாளைக்கு காலைல பத்து மணிக்கு technician வருவார்.", .2, en="Okay, a technician will come tomorrow at 10 in the morning."),
    ],
    "dentist": [
        L("c", "te", "raviteja_te_narration", "రేపు పొద్దున dentist దగ్గర appointment దొరుకుతుందా?", .15, en="Can I get an appointment with the dentist tomorrow morning?"),
        L("a", "te", AUVIA_TE, "ఆ, రేపు పది గంటలకి ఖాళీ ఉందండి. Book చేయమంటారా?", .2, en="Yes, tomorrow at 10 is free. Shall I book it?"),
    ],
    "hello-en": [L("a", "en", AUVIA, "Hello, how can I help?", .05)],
    "hello-hi": [L("a", "hi", AUVIA_HI, "नमस्ते, बोलिए", .05)],
    "hello-te": [L("a", "te", AUVIA_TE, "నమస్కారం, చెప్పండి", .05)],
    "hello-ta": [L("a", "ta", "nila_ta_customer", "வணக்கம், சொல்லுங்க", .05)],
    "hello-kn": [L("a", "kn", "chaitra_kn_conversation", "ನಮಸ್ಕಾರ, ಹೇಳಿ", .05)],
    "hello-ml": [L("a", "ml", "anagha_ml_companion", "നമസ്കാരം, പറയൂ", .05)],
    "hello-mr": [L("a", "mr", "ishita_mr_conversational", "नमस्कार, बोला", .05)],
    "hello-bn": [L("a", "bn", "roopa_bn_conversational", "নমস্কার, বলুন", .05)],
    "hello-gu": [L("a", "gu", "pooja_gu_conversational", "નમસ્તે, બોલો", .05)],
    "hello-pa": [L("a", "pa", "anand_pa_customer", "ਨਮਸਕਾਰ, ਦੱਸੋ", .05)],
    "hello-or": [L("a", "or", "rashmita_or_companion", "ନମସ୍କାର, କୁହନ୍ତୁ", .05)],
}
