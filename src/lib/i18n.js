// Tiny i18n: t('English text') -> Hindi when language is 'hi'
let LANG = 'en'
export const setLang = (l) => { LANG = l === 'hi' ? 'hi' : 'en' }
export const getLang = () => LANG

const HI = {
  // nav / titles
  Home: 'होम', History: 'हिसाब', Reports: 'रिपोर्ट', More: 'और', Settings: 'सेटिंग्स', Kharcha: 'खर्चा',
  'Connect Drive': 'ड्राइव जोड़ें', 'Tap to sync': 'सिंक करें', Synced: 'सिंक हुआ', Syncing: 'सिंक हो रहा',
  // home
  'Good morning': 'सुप्रभात', 'Good afternoon': 'नमस्ते', 'Good evening': 'शुभ संध्या',
  'Wallet balance': 'वॉलेट बैलेंस', 'Left this month': 'इस महीने बचा', Income: 'आय', Spent: 'खर्च', 'Safe / day': 'रोज़ सुरक्षित',
  'used': 'खर्च', 'days left': 'दिन बाकी', Cycle: 'चक्र',
  'Salary credited?': 'सैलरी आ गई?', Add: 'जोड़ें', Set: 'सेट करें',
  Today: 'आज', Week: 'हफ़्ता', 'Avg/day': 'औसत/दिन', Yesterday: 'कल',
  'Category budgets': 'कैटेगरी बजट', Manage: 'बदलें', Recent: 'हाल के', 'See all': 'सब देखें',
  'Tap + to add your first expense': 'पहला खर्च जोड़ने के लिए + दबाएँ', 'No spending yet this cycle': 'इस महीने अभी कोई खर्च नहीं',
  Insights: 'सुझाव', 'swipe →': 'स्वाइप →', 'Quick add': 'झटपट जोड़ें', Tools: 'टूल्स',
  'Upcoming bills': 'आने वाले बिल', 'Did you add today\'s expenses?': 'आज के खर्च डाले?', 'No-spend day': 'आज कोई खर्च नहीं',
  'Add now': 'अभी जोड़ें',
  // add sheet
  'Add entry': 'एंट्री जोड़ें', 'Edit entry': 'एंट्री बदलें', '− Expense': '− खर्च', '+ Income': '+ आय',
  'Note (optional)': 'नोट (वैकल्पिक)', 'Enter amount': 'रकम डालें', 'Pick a category': 'कैटेगरी चुनें', Save: 'सेव', Delete: 'हटाएँ', Edit: 'बदलें',
  'Bill photo': 'बिल फोटो', 'Save as quick-add': 'झटपट में सेव करें', Listening: 'सुन रहा हूँ', 'Speak now…': 'अब बोलें…',
  // history
  List: 'सूची', Calendar: 'कैलेंडर', 'This week': 'इस हफ़्ते', 'This month': 'इस महीने', All: 'सब', Custom: 'चुनें',
  'All types': 'सभी प्रकार', 'All categories': 'सभी कैटेगरी', 'All methods': 'सभी तरीके', Received: 'मिला',
  'No entries found': 'कोई एंट्री नहीं', 'Tip: swipe an entry left to edit or delete': 'टिप: एंट्री को बाएँ स्वाइप करें — बदलें या हटाएँ',
  'No entries this day': 'इस दिन कोई एंट्री नहीं',
  // reports
  Daily: 'रोज़', Weekly: 'हफ़्ता', Monthly: 'महीना', Yearly: 'साल', 'Spending trend': 'खर्च का ट्रेंड',
  'Where money went': 'पैसा कहाँ गया', 'Paid via': 'भुगतान', 'Last 6 months': 'पिछले 6 महीने', Saved: 'बचत', Overspent: 'ज़्यादा खर्च',
  'Avg / day': 'औसत / दिन', Biggest: 'सबसे बड़ा', 'Back to current': 'वर्तमान पर लौटें', 'Monthly PDF report': 'मासिक PDF रिपोर्ट',
  // more
  'Salary & balance': 'सैलरी और बैलेंस', 'Categories & budgets': 'कैटेगरी और बजट', 'Google Drive sync': 'गूगल ड्राइव सिंक',
  'App lock': 'ऐप लॉक', 'Recently deleted': 'हाल में हटाए', Appearance: 'दिखावट', Language: 'भाषा',
  'Default payment method': 'डिफ़ॉल्ट भुगतान', 'Export to Excel (CSV)': 'Excel (CSV) में निकालें', 'Download backup (JSON)': 'बैकअप डाउनलोड',
  'Restore backup': 'बैकअप वापस लाएँ', 'Clear all entries': 'सब एंट्री मिटाएँ', 'Daily reminder': 'रोज़ का रिमाइंडर',
  // features
  'Bills & subscriptions': 'बिल और सब्सक्रिप्शन', Bills: 'बिल', Udhaar: 'उधार', 'Shopping list': 'शॉपिंग लिस्ट', Shopping: 'शॉपिंग',
  Badges: 'बैज', Streak: 'स्ट्रीक', Voice: 'बोलें', Report: 'रिपोर्ट', Favourites: 'पसंदीदा',
  'day streak': 'दिन की स्ट्रीक', 'Keep it going!': 'जारी रखें!', 'Start today!': 'आज से शुरू करें!',
  'Mark paid': 'भुगतान हो गया', Paid: 'भुगतान हुआ', Overdue: 'बकाया', 'Due today': 'आज देय', 'Due in': 'बाकी', days: 'दिन',
  'Add bill': 'बिल जोड़ें', 'You will get': 'आपको मिलेंगे', 'You owe': 'आपको देने हैं', 'I gave': 'मैंने दिया', 'I took': 'मैंने लिया',
  'Remind on WhatsApp': 'WhatsApp पर याद दिलाएँ', Settled: 'चुकता', 'Mark settled': 'चुकता करें', 'Add udhaar': 'उधार जोड़ें',
  'Add item': 'सामान जोड़ें', 'Bought ✓': 'खरीद लिया ✓', 'Clear done': 'पूरे हटाएँ', Name: 'नाम', Amount: 'रकम', Phone: 'फ़ोन',
  'Due day of month': 'महीने की तारीख़', Cancel: 'रद्द करें', 'Create PDF': 'PDF बनाएँ', Share: 'शेयर',
  'Month-wise': 'महीने के हिसाब से', 'Year-wise': 'साल के हिसाब से',
  'Category summary': 'कैटेगरी सारांश', Top: 'सबसे ज़्यादा', Categories: 'कैटेगरी', Avg: 'औसत', month: 'महीना', year: 'साल', day: 'दिन', Trend: 'ट्रेंड', Peak: 'सबसे ऊँचा', 'Clear category filter': 'कैटेगरी फ़िल्टर हटाएँ', 'Did you add today’s spends?': 'आज का खर्च डाल दिया?', 'No backup in 7 days – keep your data safe': '7 दिन से backup नहीं हुआ – data सुरक्षित रखें', Backup: 'Backup', 'Big text mode (on/off)': 'बड़े अक्षर (चालू/बंद)', 'Offline – data is safe on this phone': 'Offline – data इसी phone में सुरक्षित है', 'Tap a bar to see its entries · swipe to change period': 'Bar पर tap करें तो उसकी entries दिखेंगी · swipe करके period बदलें', 'Paid from': 'किससे दिया', 'darker = more spent': 'गहरा = ज़्यादा खर्च', 'income day': 'आमदनी का दिन', 'tap a day': 'दिन पर tap करें', 'Source-wise (income vs its spends)': 'स्रोत के हिसाब से (आमदनी और उसका खर्च)', 'Choose “Paid from” while adding an expense. Untagged spends count under Salary.': 'खर्च डालते समय “किससे दिया” चुनें। बिना चुने खर्च Salary में गिने जाएँगे।', Left: 'बचा', Over: 'ज़्यादा', 'Total balance (all time)': 'कुल बचा (शुरू से अब तक)', 'Other money': 'दूसरा पैसा', 'Salary vs other money': 'Salary और दूसरा पैसा अलग', 'Show less': 'कम दिखाएँ', 'See more – summary, streak, insights': 'और देखें – summary, streak, insights', 'Search entries, category, #tag, amount': 'entry, category, #tag, amount खोजें', 'This month you saved': 'इस महीने बचा', 'Put it in a goal?': 'Goal में डालें?', 'Hide options': 'Options छुपाएँ', 'More options': 'और options', 'Welcome to Kharcha': 'Kharcha में स्वागत है', 'Your name': 'आपका नाम', 'Money you have now (Paytm/bank/cash total)': 'अभी आपके पास कितना पैसा है (Paytm/bank/cash कुल)', 'Your daily spend categories': 'रोज़ के खर्च की categories', Start: 'शुरू करें', Money: 'पैसा', 'Data & sync': 'Data और sync', Settings: 'Settings', 'All time': 'शुरू से अब तक', 'This period': 'यह period', 'Note-wise summary': 'Note के हिसाब से summary', 'no note': 'बिना note', 'Search note': 'note खोजें', 'Ask Kharcha AI': 'Kharcha AI से पूछें', 'I can answer simple questions offline (today/month spend, category, note, balance, how-to). For anything else add a free Gemini key above.': 'आसान सवाल (आज/महीने का खर्च, category, note, balance, कैसे करें) बिना internet बता सकता हूँ। बाकी के लिए ऊपर free Gemini key डालें।', 'Offline · private': 'Offline · data phone पर ही', 'Carried from last month': 'पिछले महीने से बचा (आगे जुड़ा)', 'Count balance from date': 'Balance इस तारीख से गिनें', 'From today': 'आज से', 'Entries before this date stay in history/reports only. Then tap Match on each wallet and enter the real balance.': 'इस तारीख से पहले की entries सिर्फ़ History/Report में रहेंगी, balance में नहीं। फिर हर wallet पर Match दबाकर असली balance डालें।', Usual: 'अक्सर', 'Same amount already added in this category on this day – add again?': 'इस दिन इसी कैटेगरी में यही amount पहले से है – फिर से डालें?', 'Much higher than usual': 'सामान्य से बहुत ज़्यादा', 'Typing mistake?': 'टाइपिंग ग़लती?', 'Daily limit crossed': 'Daily limit पार', 'Monthly budget crossed': 'महीने का budget पार', 'Daily spends': 'रोज़ के खर्च', 'vs last month': 'पिछले महीने से', 'Tap the star to keep a category highlighted on Home as a daily spend': '⭐ दबाकर कैटेगरी को Home पर रोज़ के खर्च में दिखाएँ', 'Remove unused categories': 'बिना इस्तेमाल वाली कैटेगरी हटाएँ', 'unused categories removed': 'बेकार कैटेगरी हटाई गईं',
  // v1.6 wallets, goals, import, AI
  Wallets: 'वॉलेट', 'Total balance': 'कुल बैलेंस', Match: 'मिलाएँ', Transfer: 'ट्रांसफ़र', Methods: 'तरीके', 'Actual balance in': 'असली बैलेंस –',
  'Open the app, check this balance and type it here. Kharcha adds a small adjustment so both match.': 'ऐप में बैलेंस देखकर यहाँ लिखें। Kharcha छोटा सा adjustment जोड़कर दोनों बराबर कर देगा।',
  Difference: 'फ़र्क', 'Match balance': 'बैलेंस मिलाएँ', From: 'से', To: 'में', 'Pick two different wallets': 'दो अलग वॉलेट चुनें',
  'Which wallet does each payment method use?': 'हर पेमेंट तरीका किस वॉलेट से जाता है?', 'Transfers & adjustments': 'ट्रांसफ़र और adjustment',
  'Tip: if your salary comes to the bank and you pay from Paytm UPI (same bank), set Bank and UPI to the same wallet.': 'टिप: अगर सैलरी बैंक में आती है और Paytm UPI उसी बैंक से चलता है, तो Bank और UPI को एक ही वॉलेट पर रखें।',
  'Savings goals': 'बचत लक्ष्य', Goals: 'लक्ष्य', 'Kept aside for goals': 'लक्ष्यों के लिए अलग रखा', 'Free to spend': 'खर्च के लिए खाली', 'of balance': 'कुल बैलेंस',
  'Add money': 'पैसा जोड़ें', Use: 'निकालें', 'New goal': 'नया लक्ष्य', 'Goal name': 'लक्ष्य का नाम', 'Target amount (₹)': 'लक्ष्य रकम (₹)', 'Target date (optional)': 'तारीख़ (वैकल्पिक)',
  month: 'महीना', by: 'तक', 'Target date passed': 'तारीख़ निकल गई', 'Amount to use': 'कितना निकालें',
  'Set a goal – phone, bike, trip… and keep money aside for it every month.': 'लक्ष्य बनाएँ – फ़ोन, बाइक, ट्रिप… और हर महीने उसके लिए पैसा अलग रखें।',
  Import: 'इम्पोर्ट', 'Import statement': 'स्टेटमेंट इम्पोर्ट', 'How to get the Paytm statement': 'Paytm स्टेटमेंट कैसे निकालें', Tap: 'दबाएँ', 'top right': 'ऊपर दाएँ',
  'Pick the dates and choose': 'तारीख़ें चुनें और चुनें', 'Choose that file here': 'वही फ़ाइल यहाँ चुनें', 'Choose Excel / CSV file': 'Excel / CSV फ़ाइल चुनें', 'Reading…': 'पढ़ रहा है…',
  'Bank statements in Excel/CSV also work. The file is read only on this phone.': 'बैंक के Excel/CSV स्टेटमेंट भी चलेंगे। फ़ाइल सिर्फ़ इसी फ़ोन पर पढ़ी जाती है।',
  Found: 'मिलीं', 'Already added': 'पहले से हैं', Selected: 'चुनी', 'New only': 'सिर्फ़ नई', All: 'सब', 'Select new': 'नई चुनें', None: 'कोई नहीं', dup: 'डुप्लिकेट', Back: 'वापस', entries: 'एंट्री',
  'entries imported': 'एंट्री इम्पोर्ट हुईं', 'Categories are picked by on-device AI from your past entries – change any you like.': 'कैटेगरी आपकी पुरानी एंट्री से on-device AI ने चुनी हैं – चाहें तो बदलें।',
  'Kharcha AI': 'Kharcha AI', 'Ask AI': 'AI से पूछें', 'AI assistant': 'AI सहायक', 'On-device AI (offline)': 'On-device AI (ऑफ़लाइन)', 'Ask AI about your money': 'अपने पैसों के बारे में AI से पूछें',
  'Uses Google Gemini with your own free key. Your key stays only on this phone. When you ask, a summary of your entries is sent to Google to answer.': 'आपकी अपनी free Google Gemini key से चलता है। Key सिर्फ़ इसी फ़ोन पर रहती है। सवाल पूछने पर आपकी एंट्री का सारांश जवाब के लिए Google को भेजा जाता है।',
  Open: 'खोलें', 'Sign in with Google → “Create API key”': 'Google से sign in → “Create API key”', 'Copy the key and paste it below': 'Key copy करके नीचे paste करें',
  'Checking…': 'जाँच रहा है…', 'Save & turn on AI': 'सेव करें और AI चालू करें', 'Gemini AI chat': 'Gemini AI चैट', Key: 'Key', Remove: 'हटाएँ',
  'Ask anything about your spending…': 'अपने खर्च के बारे में कुछ भी पूछें…', 'AI scan': 'AI स्कैन', 'Could not read the amount': 'रकम नहीं पढ़ पाया',
  'Bills due': 'बाकी बिल', Free: 'खाली', 'Add to Bills': 'बिल में जोड़ें', 'added to Bills': 'बिल में जुड़ गया',
  'Wallets & balance match': 'वॉलेट और बैलेंस मिलान', 'Import Paytm / bank statement': 'Paytm / बैंक स्टेटमेंट इम्पोर्ट', 'Expense saved 💸': 'खर्च सेव हुआ 💸', 'Income added 💰': 'आय जुड़ी 💰',
}

export const t = (s) => (LANG === 'hi' && HI[s]) || s

const CAT_HI = {
  food: 'खाना-पीना', grocery: 'राशन', travel: 'सफ़र', fuel: 'पेट्रोल', bills: 'बिल/रिचार्ज', rent: 'किराया', shopping: 'शॉपिंग',
  health: 'दवा/सेहत', education: 'पढ़ाई', fun: 'मनोरंजन', emi: 'EMI/लोन', family: 'परिवार', other: 'अन्य',
  salary: 'सैलरी', cashback: 'कैशबैक/रिफ़ंड', otherin: 'अन्य आय',
}
const CAT_EN = {
  food: 'Food & Dining', grocery: 'Groceries', travel: 'Travel', fuel: 'Fuel', bills: 'Bills & Recharge', rent: 'Rent', shopping: 'Shopping',
  health: 'Health', education: 'Education', fun: 'Entertainment', emi: 'EMI / Loan', family: 'Family', other: 'Other',
  salary: 'Salary', cashback: 'Cashback / Refund', otherin: 'Other Income',
}
// default category names follow the language (custom names stay as typed)
export const catName = (c) => (c && LANG === 'hi' && CAT_EN[c.id] === c.name ? CAT_HI[c.id] : c?.name)
