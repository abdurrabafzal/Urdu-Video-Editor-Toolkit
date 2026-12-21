/* Small, editable Urdu to Roman Urdu dictionary for video captions.
   Spelling is conversational. Unknown words are marked for human review. */
const Roman = (() => {
  'use strict';
  const words = new Map();
  const vocabulary = [
    'میں=main ہم=hum تم=tum آپ=aap وہ=woh یہ=yeh اس=is ان=in اِس=is اسے=usay انہیں=unhein',
    'میرا=mera میری=meri میرے=mere تیرا=tera تیری=teri تیرے=tere اپنا=apna اپنی=apni اپنے=apne',
    'ہمارا=hamara ہماری=hamari ہمارے=hamare تمہارا=tumhara تمہاری=tumhari تمہارے=tumhare',
    'مجھے=mujhe مجھ=mujh تجھے=tujhe تمہیں=tumhein ہمیں=hamein سب=sab کوئی=koi کچھ=kuch',
    'کا=ka کی=ki کے=ke کو=ko سے=se تک=tak پر=par پہ=pe لیے=liye لئے=liye',
    'اور=aur یا=ya نہ=na نا=na نہیں=nahi ہاں=haan جی=ji لیکن=lekin مگر=magar بس=bas بھی=bhi',
    'تو=to ہی=hi اب=ab ابھی=abhi پھر=phir جب=jab تب=tab کہ=ke اگر=agar کیونکہ=kyunke',
    'ہر=har اسی=isi ایسے=aise ایسی=aisi ایسا=aisa ویسے=waise بالکل=bilkul',
    'کیا=kya کیوں=kyun کیسے=kaise کیسا=kaisa کیسی=kaisi کہاں=kahan کدھر=kidhar کون=kaun',
    'کب=kab کتنا=kitna کتنی=kitni کتنے=kitne کس=kis جس=jis جو=jo جیسے=jaise کسے=kise',
    'ہے=hai ہیں=hain ہوں=hoon ہو=ho تھا=tha تھی=thi تھے=thay ہونا=hona ہوتی=hoti ہوتا=hota',
    'ہوتے=hote ہوئے=hue ہوا=hua ہوئی=hui ہوگا=hoga ہوگی=hogi ہوںگے=honge گا=ga گی=gi گے=ge',
    'نے=ne کر=kar کرنی=karni کرنا=karna کرتے=karte کرتا=karta کرتی=karti کریں=karein کرو=karo',
    'کرنے=karne کیجیے=kijiye کیاہے=kyahai رہا=raha رہی=rahi رہے=rahe رک=ruk رکے=ruke',
    'دیا=diya دی=di دو=do دے=de دیں=dein دینا=dena لیا=liya لیں=lein لو=lo لے=le لینا=lena',
    'لگ=lag لگی=lagi لگا=laga لگے=lage لگتا=lagta لگتی=lagti لگانے=lagane چاہیے=chahiye',
    'جانا=jana جاتا=jata جاتے=jate جاتی=jati جانے=jane جا=ja جاؤ=jao جائیں=jayein جائے=jaye',
    'گیا=gaya گئی=gayi گئے=gaye آ=aa آئے=aaye آئی=aayi آیا=aaya آؤ=aao آتے=aate آتی=aati',
    'آئیں=aayein آنے=aane آنا=aana چل=chal چلو=chalo چلیں=chalein چلتے=chalte چلتا=chalta',
    'دیکھ=dekh دیکھیں=dekhein دیکھو=dekho دیکھا=dekha دیکھنے=dekhne دیکھتے=dekhte دیکھنا=dekhna',
    'دکھائیں=dikhayein دکھاتا=dikhata دکھاتے=dikhate نظر=nazar سامنے=samne آواز=awaaz سن=sun',
    'سنیں=sunein بتائیں=batayein بتاؤ=batao بتانا=batana بنا=bana بن=ban بنے=bane بنانے=banane',
    'بنائیں=banayein بناتے=banate بنتی=banti بنانا=banana رکھ=rakh رکھیں=rakhein رکھا=rakha',
    'مل=mil ملا=mila ملتے=milte ملتی=milti ملے=mile ملیں=milein چاہتے=chahte چاہتا=chahta',
    'سکتے=sakte سکتا=sakta سکتی=sakti چکے=chuke چکا=chuka چکی=chuki ساتھ=saath صرف=sirf',
    'یہاں=yahan وہاں=wahan ادھر=idhar اندر=andar باہر=bahar اوپر=upar نیچے=neeche پیچھے=peechhe',
    'آج=aaj کل=kal پرسوں=parson ہمیشہ=hamesha پہلے=pehle بعد=baad وقت=waqt دن=din صبح=subah',
    'دوپہر=dopahar شام=shaam رات=raat بجے=baje آدھی=aadhi گھنٹے=ghante منٹ=minute سیکنڈ=second',
    'ایک=aik تین=teen چار=chaar پانچ=paanch چھ=chhe سات=saat آٹھ=aath نو=nau دس=das',
    'گیارہ=gyarah بارہ=barah بیس=bees تیس=tees سو=sau ہزار=hazaar لاکھ=lakh روپے=rupay',
    'پہلا=pehla پہلی=pehli دوسرا=doosra دوسری=doosri تیسرا=teesra آخری=aakhri دفعہ=dafa بار=baar',
    'بہت=bohat زیادہ=zyada کم=kam اتنا=itna اتنی=itni اچھا=achha اچھی=achhi اچھے=achhe',
    'بہترین=behtareen خوبصورت=khoobsurat زبردست=zabardast خاص=khaas مزیدار=mazedaar',
    'چھوٹا=chhota چھوٹی=chhoti بڑا=bara بڑی=bari بڑے=bare نیا=naya نئی=nayi نئے=naye',
    'پاکستان=Pakistan پاکستانی=Pakistani لاہور=Lahore کراچی=Karachi اسلام=Islam آباد=Abad پنجاب=Punjab',
    'لاہوری=Lahori بحریہ=Bahria ٹاؤن=Town فوڈ=Food سٹریٹ=Street اسٹریٹ=Street شہر=shehar',
    'پرانا=purana پرانی=purani پرانے=purane گلی=gali گلیوں=galiyon بازار=bazaar مسجد=masjid',
    'بادشاہی=Badshahi قلعہ=qila مینار=Minar دروازہ=darwaza سڑک=sarak گھر=ghar راستہ=rasta',
    'راستے=raste سفر=safar گاڑی=gaari جگہ=jagah طرف=taraf پہنچ=pahunch پہنچے=pahunche',
    'کھانا=khana کھانے=khane کھا=kha کھاتے=khate کھایا=khaya پک=pak پکا=paka پکانے=pakane',
    'چائے=chai کافی=coffee کپ=cup پانی=pani دودھ=doodh پینے=peene گرم=garam ٹھنڈی=thandi',
    'کڑاہی=karahi چکن=chicken مرغی=murghi بریانی=biryani سموسے=samosay سموسہ=samosa',
    'فرائز=fries روٹی=roti نان=naan ناشتہ=nashta ناشتے=nashte ذائقہ=zaiqa لسی=lassi',
    'خوشبو=khushboo تازہ=taaza آلو=aaloo مصالحہ=masala نمک=namak مرچ=mirch مزہ=maza',
    'موسم=mausam سردی=sardi سرد=sard گرمی=garmi بارش=baarish دھوپ=dhoop سورج=sooraj',
    'روشنی=roshni روشنیاں=roshniyan رنگ=rang منظر=manzar دل=dil پسند=pasand لوگ=log لوگوں=logon',
    'دوست=dost دوستو=dosto دوستوں=doston بھائی=bhai بہن=behen یار=yaar صاحب=sahib نام=naam',
    'السلام=Assalam علیکم=Alaikum وعلیکم=Waalaikum سلام=Salaam اللہ=Allah حافظ=Hafiz خدا=Khuda',
    'شکریہ=shukriya خوش=khush آمدید=aamdeed ٹھیک=theek حال=haal امید=umeed دوبارہ=dobara',
    'بات=baat باتیں=baatein باتوں=baaton سوال=sawaal جواب=jawaab مسئلہ=masla حل=hal',
    'زندگی=zindagi دنیا=duniya کام=kaam خبر=khabar کہانی=kahani تاریخ=tareekh آجکل=aajkal',
    'کیمرہ=camera کیمرے=camera مائیک=mic ریکارڈ=record شوٹ=shoot پوڈکاسٹ=podcast انٹرویو=interview',
    'ویڈیو=video ویڈیوز=videos ولاگ=vlog ولاگز=vlogs ویلاگ=vlog چینل=channel یوٹیوب=YouTube',
    'لائک=like کمنٹ=comment کمنٹس=comments شیئر=share سبسکرائب=subscribe کلپ=clip فلم=film',
    'اردو=Urdu رومن=Roman انگریزی=English زبان=zabaan آغاز=aaghaz شروع=shuru آخر=aakhir',
    'اختتام=ikhtitaam اگلے=agle اگلی=agli اگلا=agla حصہ=hissa حصے=hisse',
    'بیٹھے=baithe رستے=raste قیمت=qeemat دکان=dukaan دکانیں=dukaanein بند=band کھل=khul',
    'فتح=fateh چلنے=chalne قدم=qadam دروازے=darwaze باغ=baagh کنارے=kinare',
    'نکل=nikal نکلے=nikle لکڑی=lakri چولہے=choolhe بھاپ=bhaap دھواں=dhuaan',
    'تیار=tayyar چھت=chhat نظارہ=nazara چراغ=chiraagh واپسی=wapsi قریب=qareeb',
    'روشنیوں=roshniyon دور=door یاد=yaad یادگار=yaadgaar بھیڑ=bheer سیر=sair',
    'رنگوں=rangon پتی=patti ڈھل=dhal بیچ=beech نوٹ=note',
    'چمک=chamak دکھائی=dikhai آوازیں=awaazein ہلکی=halki ٹھنڈ=thand',
    'باقی=baqi رکیں=rukein گلیاں=galiyan نہاری=nihari روایتی=riwayati خوشی=khushi',
    'خواتین=khawateen حضرات=hazraat ورحمتہ=warahmat بالا=bala',
    'آنکھ=aankh ہاتھ=haath آنکھیں=aankhein پاؤں=paon سر=sar چہرہ=chehra چہرے=chehre',
    'لڑکا=larka لڑکی=larki مرد=mard عورت=aurat بچہ=bacha بچے=bachay بچوں=bachon',
    'ماں=maa باپ=baap والد=walid والدہ=walida امی=ammi ابو=abbu بیٹا=beta بیٹی=beti',
    'ضرور=zaroor ضرورتمند=zarooratmand ضرورت=zaroorat مدد=madad آسان=aasaan مشکل=mushkil',
    'موبائل=mobile فون=phone سوشل=social میڈیا=media کمپیوٹر=computer انٹرنیٹ=internet',
    'ایڈیٹنگ=editing ایڈیٹر=editor سبٹائٹل=subtitle الفاظ=alfaaz لفظ=lafz لائن=line متن=matn',
    'تعلیم=taleem صحت=sehat ڈاکٹر=doctor سکول=school اسکول=school کالج=college یونیورسٹی=university',
    'پڑھ=parh پڑھنے=parhne پڑھنا=parhna لکھ=likh لکھا=likha لکھنا=likhna لکھیں=likhein',
    'سوچ=soch سوچا=socha سمجھ=samajh سچ=sach اچھائی=achhai چاہتی=chahti',
    'دکانوں=dukanon بازاروں=bazaaron روڈ=road پارک=park لاکھوں=lakhon پوری=poori پورا=poora',
    'سارے=saare ساری=saari دوسروں=doosron خوب=khoob بال=baal صحیح=sahi غلط=ghalat انداز=andaaz',
    'طرح=tarah مثال=misaal درمیان=darmiyan انتظار=intezar فاصلے=faaslay',
    'کبھی=kabhi خاصی=khaasi قدر=qadar ملنا=milna روز=roz سال=saal مہینے=maheenay',
    'بغیر=baghair اسکے=iske دونوں=donon فری=free لوٹ=laut چھوٹے=chhotay',
    'بتا=bata سنتے=sunte خوشحال=khushhaal خرچ=kharch خراب=kharab حوصلہ=hausla',
    'اورنگزیب=Aurangzeb مغل=Mughal خان=Khan نور=Noor جہاں=Jahan علی=Ali احمد=Ahmed',
    'مزید=mazeed آگے=aagay بیٹھ=baith فائنل=final اتنے=itne یہی=yahi کہنا=kehna کہتے=kehte',
    'کہتا=kehta کہا=kaha تاکہ=taake شاید=shayad',
  ];
  for (const line of vocabulary)
    for (const pair of line.split(' ')) {
      const [key, value] = pair.split('=');
      words.set(key, value);
    }
  const alphabet = {
    ا: 'a',
    آ: 'aa',
    أ: 'a',
    إ: 'i',
    ٱ: 'a',
    ب: 'b',
    پ: 'p',
    ت: 't',
    ٹ: 't',
    ث: 's',
    ج: 'j',
    چ: 'ch',
    ح: 'h',
    خ: 'kh',
    د: 'd',
    ڈ: 'd',
    ذ: 'z',
    ر: 'r',
    ڑ: 'r',
    ز: 'z',
    ژ: 'zh',
    س: 's',
    ش: 'sh',
    ص: 's',
    ض: 'z',
    ط: 't',
    ظ: 'z',
    ع: 'a',
    غ: 'gh',
    ف: 'f',
    ق: 'q',
    ک: 'k',
    گ: 'g',
    ل: 'l',
    م: 'm',
    ن: 'n',
    ں: 'n',
    و: 'o',
    ؤ: 'o',
    ہ: 'h',
    ھ: 'h',
    ۃ: 'h',
    ة: 'h',
    ء: "'",
    ی: 'i',
    ئ: 'i',
    ے: 'e',
    ۓ: 'e',
    ۂ: 'h',
    'َ': 'a',
    'ِ': 'i',
    'ُ': 'u',
    'ْ': '',
    'ّ': '',
    'ٰ': 'a',
    'ً': 'an',
    'ٌ': 'un',
    'ٍ': 'in',
  };
  const punctuation = { '؟': '?', '،': ',', '۔': '.', '؛': ';', '٪': '%' };
  function keyOf(s) {
    return s
      .normalize('NFC')
      .replace(/[\u0640\u200C\u200D]/g, '')
      .replace(/[يى]/g, 'ی')
      .replace(/ك/g, 'ک')
      .replace(/ه/g, 'ہ');
  }
  function convert(s, glossary = new Map()) {
    const uncertain = new Set();
    // Preserve Latin text and convert both sets of Arabic digits.
    const input = s
      .replace(/[۰-۹٠-٩]/g, (ch) => String(ch.charCodeAt(0) & 15))
      .replace(/[؟،۔؛٪]/g, (ch) => punctuation[ch]);
    const chunks = input.split(/([ؠ-ؿـ-ٟٮ-ۓەۖ-ۜ۟-۪ۨ-ۯۺ-ۿ\u200C\u200D]+)/u);
    let previous = '';
    const result = chunks
      .map((part, i) => {
        if (i % 2 === 0) {
          if (/[^\t ]/.test(part)) previous = '';
          return part;
        }
        const normalized = keyOf(part);
        const key = normalized.replace(/\p{M}/gu, '');
        let word = glossary.get(key) || words.get(key);
        if (
          !glossary.has(key) &&
          key === 'میں' &&
          previous &&
          ![
            'اور',
            'پھر',
            'لیکن',
            'آج',
            'کہ',
            'اب',
            'کل',
            'تو',
            'جب',
            'کیا',
            'اگر',
            'بھی',
            'سے',
          ].includes(previous)
        )
          word = 'mein';
        if (
          !glossary.has(key) &&
          key === 'کیا' &&
          ['نے', 'کام', 'ریکارڈ', 'شروع', 'ختم', 'پسند', 'شوٹ'].includes(previous)
        )
          word = 'kiya';
        if (!word) {
          if (key) uncertain.add(key);
          word = [...normalized].map((ch) => alphabet[ch] ?? ch).join('');
        }
        previous = key;
        return word;
      })
      .join('');
    return { text: result, unknown: [...uncertain] };
  }
  return { convert, count: words.size };
})();
if (typeof module !== 'undefined') module.exports = Roman;
