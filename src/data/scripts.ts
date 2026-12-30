import type { SpokenAnswers } from './hospitals'

export type Lang = 'hi' | 'en' | 'mixed'

export interface ScriptLine {
  who: 'vachan' | 'operator'
  text: string
  /** English meaning, shown under Hindi and Hinglish lines. */
  gloss?: string
  /** Facts the record gains when this line is heard. */
  heard?: Partial<SpokenAnswers>
}

export interface Script {
  id: string
  label: string
  lang: Lang
  hospitalId: string
  summary: string
  lines: ScriptLine[]
}

/** Written by hand. No model runs during a scripted replay. */
export const SCRIPTS: Script[] = [
  {
    id: 'hindi',
    label: 'Hindi',
    lang: 'hi',
    hospitalId: 'nadikor',
    summary: 'The surgeon is on call, not present, so VACHAN asks how long they need to arrive.',
    lines: [
      { who: 'vachan', text: 'नमस्ते, मैं वचन हूँ, एक एआई असिस्टेंट। अस्पताल में अभी क्या उपलब्ध है, यह पूछना है। एक मिनट से कम लगेगा। क्या अभी बात कर सकते हैं?', gloss: 'Hello, I am VACHAN, an AI assistant. I am calling to ask what is available right now. It takes under a minute. Is now a good time?' },
      { who: 'operator', text: 'हाँ, बोलिए।', gloss: 'Yes, go ahead.' },
      { who: 'vachan', text: 'क्या अभी कोई आईसीयू बेड खाली है?', gloss: 'Is an ICU bed free right now?' },
      { who: 'operator', text: 'नहीं, हमारे यहाँ आईसीयू नहीं है। वेंटिलेटर भी नहीं है।', gloss: 'No, we have no ICU here. No ventilator either.', heard: { icu_bed: { status: 'no', quote: 'हमारे यहाँ आईसीयू नहीं है' }, ventilator: { status: 'no', quote: 'वेंटिलेटर भी नहीं है' } } },
      { who: 'vachan', text: 'ठीक है। क्या खून उपलब्ध है? कौन से ग्रुप?', gloss: 'All right. Is blood available? Which groups?' },
      { who: 'operator', text: 'खून अभी नहीं है।', gloss: 'There is no blood right now.', heard: { blood: { status: 'no', quote: 'खून अभी नहीं है' } } },
      { who: 'vachan', text: 'क्या एनेस्थेटिस्ट मौजूद हैं?', gloss: 'Is the anaesthetist present?' },
      { who: 'operator', text: 'नहीं, आज छुट्टी पर हैं।', gloss: 'No, on leave today.', heard: { anaesthetist: { status: 'no', quote: 'आज छुट्टी पर हैं' } } },
      { who: 'vachan', text: 'और सर्जन?', gloss: 'And the surgeon?' },
      { who: 'operator', text: 'सर्जन ऑन कॉल हैं।', gloss: 'The surgeon is on call.' },
      { who: 'vachan', text: 'उन्हें पहुँचने में कितने मिनट लगेंगे?', gloss: 'How many minutes do they need to arrive?' },
      { who: 'operator', text: 'करीब चालीस मिनट।', gloss: 'About forty minutes.', heard: { surgeon: { status: 'yes', arrivalMinutes: 40, quote: 'सर्जन ऑन कॉल हैं, करीब चालीस मिनट' } } },
      { who: 'vachan', text: 'क्या ऑक्सीजन है?', gloss: 'Is there oxygen?' },
      { who: 'operator', text: 'हाँ, सिलेंडर भरे हैं।', gloss: 'Yes, the cylinders are full.', heard: { oxygen: { status: 'yes', quote: 'हाँ, सिलेंडर भरे हैं' } } },
      { who: 'vachan', text: 'दोहराता हूँ: आईसीयू, वेंटिलेटर, खून और एनेस्थेटिस्ट नहीं हैं। सर्जन चालीस मिनट में आ सकते हैं। ऑक्सीजन है। क्या यह सही है?', gloss: 'Reading back: no ICU, ventilator, blood or anaesthetist. The surgeon can arrive in forty minutes. Oxygen is available. Is that right?' },
      { who: 'operator', text: 'हाँ, सही है।', gloss: 'Yes, that is right.' },
      { who: 'vachan', text: 'धन्यवाद। नमस्ते।', gloss: 'Thank you. Goodbye.' },
    ],
  },
  {
    id: 'english',
    label: 'English',
    lang: 'en',
    hospitalId: 'jugnughat',
    summary: 'The operator corrects one answer during the read-back.',
    lines: [
      { who: 'vachan', text: 'Hello, I am VACHAN, an AI assistant. I am calling to ask what your hospital has available right now. It takes under a minute. Is now a good time?' },
      { who: 'operator', text: 'Yes, but be quick.' },
      { who: 'vachan', text: 'Is an ICU bed free right now?' },
      { who: 'operator', text: 'No, the ICU is full.', heard: { icu_bed: { status: 'no', quote: 'No, the ICU is full' } } },
      { who: 'vachan', text: 'Is a ventilator free?' },
      { who: 'operator', text: 'Yes, one is free.', heard: { ventilator: { status: 'yes', quote: 'Yes, one is free' } } },
      { who: 'vachan', text: 'Do you have blood, and which groups?' },
      { who: 'operator', text: 'O positive and A positive.', heard: { blood: { status: 'yes', groups: ['O+', 'A+'], quote: 'O positive and A positive' } } },
      { who: 'vachan', text: 'Is the anaesthetist in the hospital?' },
      { who: 'operator', text: 'Yes, she is here. The surgeon is here too.', heard: { anaesthetist: { status: 'yes', arrivalMinutes: 0, quote: 'Yes, she is here' }, surgeon: { status: 'yes', arrivalMinutes: 0, quote: 'The surgeon is here too' } } },
      { who: 'vachan', text: 'Thank you. And oxygen?' },
      { who: 'operator', text: 'Oxygen is fine.', heard: { oxygen: { status: 'yes', quote: 'Oxygen is fine' } } },
      { who: 'vachan', text: 'Reading back: ICU full. One ventilator free. Blood in O positive and A positive. Anaesthetist and surgeon present. Oxygen available. Any correction?' },
      { who: 'operator', text: 'Wait, the ventilator was just taken. So no ventilator.', heard: { ventilator: { status: 'no', quote: 'the ventilator was just taken' } } },
      { who: 'vachan', text: 'Corrected: no ventilator. Is everything else right?' },
      { who: 'operator', text: 'Yes, all correct.' },
      { who: 'vachan', text: 'Thank you for your time. Goodbye.' },
    ],
  },
  {
    id: 'hinglish',
    label: 'Hinglish',
    lang: 'mixed',
    hospitalId: 'tarapath',
    summary: 'The operator is unsure about blood. The record says unknown, not no.',
    lines: [
      { who: 'vachan', text: 'Namaste, main VACHAN hoon, ek AI assistant. Kya main ek minute mein aapke hospital ki uplabdhata pooch sakta hoon?', gloss: 'Hello, I am VACHAN, an AI assistant. May I take one minute to ask what your hospital has available?' },
      { who: 'operator', text: 'Haan ji, boliye.', gloss: 'Yes, go ahead.' },
      { who: 'vachan', text: 'ICU bed available hai abhi?', gloss: 'Is an ICU bed available now?' },
      { who: 'operator', text: 'Nahi, ICU nahi hai yahan. Ventilator bhi nahi.', gloss: 'No, there is no ICU here. No ventilator either.', heard: { icu_bed: { status: 'no', quote: 'ICU nahi hai yahan' }, ventilator: { status: 'no', quote: 'Ventilator bhi nahi' } } },
      { who: 'vachan', text: 'Theek hai. Blood available hai? Kaun se groups?', gloss: 'All right. Is blood available? Which groups?' },
      { who: 'operator', text: 'Shayad hoga, pakka nahi pata.', gloss: 'There might be some, I do not know for sure.' },
      { who: 'vachan', text: 'Kya aap ek baar check kar sakte hain?', gloss: 'Could you check once?' },
      { who: 'operator', text: 'Store band hai, main bol nahi sakta.', gloss: 'The store is locked, I cannot say.', heard: { blood: { status: 'unknown', quote: 'Shayad hoga, pakka nahi pata' } } },
      { who: 'vachan', text: 'Koi baat nahi, main ise unknown likh raha hoon. Anaesthetist hain abhi?', gloss: 'No problem, I am writing that down as unknown. Is the anaesthetist there now?' },
      { who: 'operator', text: 'Haan, yahin hain. Surgeon bhi hain.', gloss: 'Yes, right here. The surgeon too.', heard: { anaesthetist: { status: 'yes', arrivalMinutes: 0, quote: 'Haan, yahin hain' }, surgeon: { status: 'yes', arrivalMinutes: 0, quote: 'Surgeon bhi hain' } } },
      { who: 'vachan', text: 'Aur oxygen?', gloss: 'And oxygen?' },
      { who: 'operator', text: 'Oxygen hai.', gloss: 'We have oxygen.', heard: { oxygen: { status: 'yes', quote: 'Oxygen hai' } } },
      { who: 'vachan', text: 'Main repeat karta hoon: ICU aur ventilator nahi. Blood unknown. Anaesthetist aur surgeon present. Oxygen hai. Sahi hai?', gloss: 'Let me repeat: no ICU or ventilator. Blood unknown. Anaesthetist and surgeon present. Oxygen available. Correct?' },
      { who: 'operator', text: 'Haan, sahi hai.', gloss: 'Yes, correct.' },
      { who: 'vachan', text: 'Dhanyavaad. Namaste.', gloss: 'Thank you. Goodbye.' },
    ],
  },
]

export const heardSoFar = (lines: ScriptLine[], count: number): Partial<SpokenAnswers> =>
  lines.slice(0, count).reduce((record, line) => ({ ...record, ...line.heard }), {})
