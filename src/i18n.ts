import type { Lang } from "./types.ts";
const strings = `
myShop|My shop|मेरी दुकान|माझे दुकान
ocr|Gemini reads photos and PDFs. Review the extracted details before saving.|Gemini फोटो और PDF पढ़ता है। सहेजने से पहले जानकारी जाँचें।|Gemini फोटो आणि PDF वाचते. जतन करण्यापूर्वी तपशील तपासा.
Quota|Gemini’s request limit was reached. Try later or enter manually.|Gemini की सीमा पूरी हुई। बाद में कोशिश करें या खुद दर्ज करें।|Gemini ची मर्यादा संपली. नंतर प्रयत्न करा किंवा स्वतः नोंद करा.
sample|Scan a sample bill|नमूना बिल स्कैन करें|नमुना बिल स्कॅन करा
home|Home|होम|मुख्यपृष्ठ
records|Records|लेनदेन|नोंदी
people|Ledger|खाता|खाते
stock|Inventory|स्टॉक|मालसाठा
reports|Reports|रिपोर्ट|अहवाल
assistant|Assistant|सहायक|मदतनीस
settings|Settings|सेटिंग्स|सेटिंग्ज
hello|Hello|नमस्ते|नमस्कार
help|How can I help today?|आज क्या मदद करूँ?|आज काय मदत करू?
ask|Ask about your business…|अपने व्यापार के बारे में पूछें…|व्यवसायाबद्दल विचारा…
tap|Tap to speak|बोलने के लिए दबाएँ|बोलण्यासाठी दाबा
sold|New sale|बेचा|विक्री केली
bought|New purchase|खरीदा|खरेदी केली
spent|Expense|खर्च किया|खर्च केला
scan|Scan bill|बिल स्कैन करें|बिल स्कॅन करा
sale|Sale|बिक्री|विक्री
purchase|Purchase|खरीद|खरेदी
expense|Expense|खर्च|खर्च
collect|Receive payment|पैसे मिले|पैसे मिळाले
pay|Pay supplier|भुगतान दर्ज करें|पैसे दिले
product|Add product|सामान जोड़ें|वस्तू जोडा
supplier|Add supplier|सप्लायर जोड़ें|पुरवठादार जोडा
customer|Add customer|ग्राहक जोड़ें|ग्राहक जोडा
adjust|Adjust stock|स्टॉक बदलें|साठा बदला
update|Edit product|सामान बदलें|वस्तू बदला
reverse|Undo entry|लेनदेन रद्द करें|नोंद रद्द करा
return|Full return|पूरा वापस करें|पूर्ण परतावा
reminder|Set reminder|याद दिलाएँ|आठवण ठेवा
sales|Sales|बिक्री|विक्री
todaySales|Today's sales|आज की बिक्री|आजची विक्री
received|Money received|पैसे मिले|मिळालेले पैसे
pending|Money to collect|लेना बाकी|येणे बाकी
payable|Money to pay|देना बाकी|देणे बाकी
recent|Recent transactions|हाल के लेनदेन|अलीकडील व्यवहार
attention|Needs attention|ध्यान दें|लक्ष द्या
lowStock|Low stock|कम स्टॉक|कमी साठा
overdue|Overdue payments|बकाया भुगतान|थकीत देणी
view|View all|सभी देखें|सर्व पहा
today|Today|आज|आज
all|All|सभी|सर्व
customers|Customers|ग्राहक|ग्राहक
suppliers|Suppliers|सप्लायर|पुरवठादार
products|Products|सामान|वस्तू
search|Search…|खोजें…|शोधा…
new|Add entry|नई एंट्री|नोंद करा
name|Name|नाम|नाव
alias|Other names|अन्य नाम|इतर नावे
party|Customer or supplier|ग्राहक या सप्लायर|ग्राहक किंवा पुरवठादार
unit|Unit|इकाई|एकक
category|Category|श्रेणी|प्रकार
cost|Standard cost|लागत|मूळ किंमत
price|Unit price|प्रति इकाई मूल्य|विक्री दर
qty|Quantity|मात्रा|प्रमाण
opening|Opening stock|शुरुआती स्टॉक|आरंभीचा साठा
openingMoney|Opening balance|पुराना बकाया|मागील बाकी
change|Change (+ / −)|बदलाव (+ / −)|बदल (+ / −)
low|Low stock level|कम स्टॉक सीमा|किमान साठा
expiry|Expiry date|समाप्ति तिथि|मुदत
date|Date|दिनांक|दिनांक
due|Due date|देय तारीख|देय तारीख
note|Note|नोट|टीप
invoice|Invoice|बिल|पावती
discount|Discount|छूट|सवलत
tax|Tax|कर|कर
amount|Amount|रकम|रक्कम
total|Total|कुल|एकूण
paid|Paid|भुगतान|दिलेले पैसे
full|Full by default|खाली मतलब पूरा|रिक्त म्हणजे पूर्ण
method|Payment method|भुगतान तरीका|पैसे कसे दिले
Cash|Cash|नकद|रोख
Other|Other|अन्य|इतर
Card|Card|कार्ड|कार्ड
review|Review entry|जाँचें|तपासा
confirm|Confirm & save|पुष्टि करें और सहेजें|खात्री करून जतन करा
edit|Edit|बदलें|बदला
cancel|Cancel|रद्द करें|रद्द करा
close|Close|बंद करें|बंद करा
add|Add item|सामान जोड़ें|वस्तू जोडा
more|More options|अन्य विकल्प|अधिक पर्याय
balance|Balance|बाकी|बाकी
saved|Entry saved|एंट्री सहेजी गई|नोंद जतन झाली
empty|Nothing here yet|अभी कोई रिकॉर्ड नहीं|अद्याप नोंद नाही
walk|Walk-in customer|अनाम ग्राहक|रोख ग्राहक
credit|Credit|उधार|उधार
history|History|इतिहास|इतिहास
print|Print / PDF|प्रिंट / PDF|प्रिंट / PDF
purchases|Purchases|खरीद|खरेदी
expenses|Expenses|खर्च|खर्च
profit|Estimated net profit|अनुमानित शुद्ध लाभ|अंदाजे निव्वळ नफा
gross|Gross profit|सकल लाभ|स्थूल नफा
flow|Net cash flow|शुद्ध नकदी प्रवाह|निव्वळ रोकड प्रवाह
valuation|Stock value|स्टॉक मूल्य|साठ्याचे मूल्य
week|7 days|७ दिन|७ दिवस
month|This month|यह महीना|हा महिना
previous|Previous period|पिछली अवधि|मागील कालावधी
forecast|Restock plan|स्टॉक योजना|खरेदी योजना
next|Next 7 days, estimated|अगले ७ दिन का अनुमान|पुढील ७ दिवसांचा अंदाज
need|Buy|खरीदें|खरेदी
basis|Based on the last four weeks, giving recent weeks more weight. Requires 35 days of history.|पिछले चार हफ्तों में हाल की बिक्री को अधिक महत्व। ३५ दिन की जानकारी चाहिए।|मागील चार आठवड्यांत अलीकडील विक्रीला अधिक वजन. ३५ दिवसांचा इतिहास आवश्यक.
unknown|Insufficient data|जानकारी कम है|अपुरा डेटा
demo|Demo shop|नमूना दुकान|नमुना दुकान
reset|Reset demo|डेमो रीसेट करें|डेमो रीसेट करा
login|Sign in|लॉग इन करें|लॉग इन करा
logout|Sign out|लॉग आउट|बाहेर पडा
register|Create shop|दुकान बनाएँ|दुकान तयार करा
owner|Owner name|मालिक का नाम|मालकाचे नाव
shop|Shop name|दुकान का नाम|दुकानचे नाव
type|Business type|व्यवसाय प्रकार|व्यवसाय प्रकार
account|Username|यूज़र नाम|वापरकर्ता नाव
password|Password (8+ characters)|पासवर्ड (८+ अक्षर)|पासवर्ड (८+ अक्षरे)
language|Language|भाषा|भाषा
listen|Listening…|सुन रहा हूँ…|ऐकत आहे…
wait|Processing…|जाँच हो रही है…|तपासत आहे…
stop|Stop|रोकें|थांबा
send|Send|भेजें|पाठवा
speaking|Speaking…|बोल रहा हूँ…|बोलत आहे…
continuous|Hands-free follow-ups|लगातार बातचीत|सलग संवाद
auto|Auto-detect language|भाषा पहचानें|भाषा ओळखा
upload|Choose photo or PDF|फोटो या PDF चुनें|फोटो किंवा PDF निवडा
camera|Take photo|फोटो लें|फोटो काढा
check|Check extracted details|जानकारी जाँचें|माहिती तपासा
monthly|Remind monthly|हर माह याद दिलाएँ|दरमहा आठवण
copy|Copy reminder|संदेश कॉपी करें|संदेश कॉपी करा
AI|Sales to date works here. Other AI questions and bill scanning need GEMINI_API_KEY on the server.|आज तक की बिक्री यहाँ देख सकते हैं। अन्य AI सवालों और स्कैन के लिए सर्वर पर GEMINI_API_KEY जोड़ें।|आजपर्यंतची विक्री येथे पाहू शकता. इतर AI प्रश्न आणि स्कॅनसाठी सर्व्हरवर GEMINI_API_KEY जोडा.
toDate|What were our sales till date?|आज तक कुल बिक्री कितनी हुई?|आजपर्यंत एकूण विक्री किती झाली?
Api|The server did not return JSON. Check /api/healthz.|सर्वर से सही जवाब नहीं मिला। /api/healthz जाँचें।|सर्व्हरकडून योग्य उत्तर आले नाही. /api/healthz तपासा.
Speechconfig|Check the speech key and model on the server.|सर्वर पर आवाज़ की कुंजी और मॉडल जाँचें।|सर्व्हरवरील आवाजाची की आणि मॉडेल तपासा.
Speechformat|This browser cannot record supported audio. Try a different browser.|दूसरे ब्राउज़र से रिकॉर्ड करें।|दुसरा ब्राउझर वापरून रेकॉर्ड करा.
Speechfile|Try recording a shorter clip.|छोटी रिकॉर्डिंग करें।|छोटी क्लिप रेकॉर्ड करा.
Speechkey|Speech access denied. Check the provider key and permissions.|आवाज़ सेवा की कुंजी और अनुमति जाँचें।|आवाज सेवेची की आणि परवानगी तपासा.
browserSpeech|Use browser speech recognition|ब्राउज़र की आवाज़ पहचान का उपयोग करें|ब्राउझरची आवाज ओळख सेवा वापरा
Speechquota|Speech quota or credit limit reached. Try browser speech or type.|आवाज़ सेवा की सीमा पूरी हुई।|आवाज सेवेची मर्यादा संपली.
Speechservice|Transcription failed. Retry or type your question.|आवाज़ से लिखने में समस्या आई। फिर कोशिश करें या टाइप करें।|आवाजाचे रूपांतर झाले नाही. पुन्हा प्रयत्न करा किंवा टाइप करा.
Voice|Speech unavailable. Check microphone access or type instead.|माइक जाँचें या टाइप करें।|माइक तपासा किंवा टाइप करा.
Provider|Service unavailable. Try again or enter manually.|सेवा उपलब्ध नहीं। हाथ से दर्ज करें।|सेवा उपलब्ध नाही. स्वतः नोंद करा.
Storage|Shop data is unavailable. Check the storage connection.|दुकान का डेटा उपलब्ध नहीं है।|दुकानची माहिती उपलब्ध नाही.
Blob|Connect a private Vercel Blob store to this environment, then redeploy.|इस एनवायरनमेंट में निजी Vercel Blob जोड़कर फिर डिप्लॉय करें।|या वातावरणात खाजगी Vercel Blob जोडून पुन्हा डिप्लॉय करा.
Offline|Connection lost. Your changes are unsaved.|कनेक्शन नहीं। बदलाव सहेजे नहीं गए।|जोडणी तुटली. बदल जतन झाले नाहीत.
Invalid|Check all required fields and numbers.|जानकारी और अंक जाँचें।|माहिती आणि आकडे तपासा.
Name|Enter a name|नाम भरें|नाव भरा
Stock|Not enough stock|स्टॉक कम है|साठा अपुरा आहे
Balance|Payment exceeds the balance|भुगतान बाकी से अधिक है|रक्कम बाकीपेक्षा जास्त आहे
Ambiguous|Choose a full name|पूरा नाम चुनें|पूर्ण नाव निवडा
Missing|Check name or add a new record|नाम जाँचें या नया जोड़ें|नाव तपासा किंवा नवीन नोंद करा
Party|Choose a customer or supplier for credit|उधार के लिए नाम चुनें|उधारीसाठी नाव निवडा
Duplicate|Already exists|पहले से मौजूद है|आधीच नोंद आहे
similar|Similar entry found. Check before saving.|मिलती एंट्री मिली। पहले जाँचें।|सारखी नोंद आढळली. तपासा.
Expired|Records changed or review expired. Review again.|दोबारा जाँचें।|पुन्हा तपासा.
File|Use a JPG, PNG or PDF under 3 MB|३ MB से छोटी फ़ाइल चुनें|३ MB पेक्षा लहान फाइल निवडा
Paid|Payment exceeds total|भुगतान अधिक है|जास्त रक्कम दिली
Conflict|Total differs. Calculated ₹|कुल अलग है। गणना ₹|एकूण वेगळे आहे. गणना ₹
Login|Check your login details|लॉग इन जाँचें|लॉग इन तपासा
Date|Check transaction date|तारीख जाँचें|तारीख तपासा
Limit|Limit reached|सीमा पूरी हुई|मर्यादा संपली
Reversed|Entry already closed|एंट्री बंद है|नोंद बंद आहे
Price|Enter a rate|दर भरें|दर भरा
Amount|Enter amount|राशि भरें|रक्कम भरा
Items|Add items|सामान जोड़ें|वस्तू जोडा
Category|Enter category|श्रेणी भरें|प्रकार लिहा
Unit|Check quantity unit and rate per|मात्रा और प्रति इकाई दर जाँचें|प्रमाण आणि दर तपासा
halfPaid|Half paid|आधा भुगतान|अर्धे पैसे दिले
Quantity|Enter quantity|मात्रा भरें|प्रमाण लिहा
compare|Compare this week’s sales with last week|इस और पिछले हफ्ते की बिक्री की तुलना करो|या आणि मागील आठवड्याची विक्री तुलना करा
who|Who owes me the most?|सबसे ज्यादा बकाया किसका है?|सर्वात जास्त बाकी कोणाकडे आहे?
what|What should I restock?|कौन सा सामान खरीदूँ?|कोणता माल खरेदी करू?
privacy|AI requests share relevant records or files with Gemini. Speech may use Groq, xAI or your browser’s speech service.|AI संबंधित रिकॉर्ड या फाइल Gemini को भेजता है। आवाज़ Groq, xAI या ब्राउज़र को भेजी जा सकती है।|AI संबंधित नोंदी किंवा फाइल Gemini कडे पाठवतो. आवाज Groq, xAI किंवा ब्राउझरकडे जाऊ शकतो.
`
  .trim()
  .split("\n")
  .map((s) => s.split("|"));
const dict = new Map(strings.map((a) => [a[0], a]));
export const translate = (lang: Lang) => (key: string) =>
  dict.get(key)?.[{ en: 1, hi: 2, mr: 3 }[lang]] || key;
