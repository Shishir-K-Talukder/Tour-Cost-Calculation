# ট্যুর হিসাব – ওয়েব অ্যাপ (মাল্টি-ম্যানেজার)

## ফাইল
- `Code.gs` – ব্যাকএন্ড: ট্যুর তৈরি, Drive ফোল্ডার ও ডেটা ফাইল, সদস্য, অ্যাক্সেস, ভূমিকা যাচাই
- `appsscript.json` – deploy সেটিংস ও অনুমতি
- `Index.html` – ওয়েব পেজ: Gmail দিয়ে ট্যুর তালিকা, ম্যানেজার ও অংশগ্রহণকারী ড্যাশবোর্ড, খরচ, সদস্য, প্রোফাইল, ইনভয়েস, রূপি কনভার্টার

## GitHub-এ রাখা
```
git init
git add Code.gs appsscript.json README.md .gitignore Index.html
git commit -m "tour hisab v3 backend"
git branch -M main
git remote add origin https://github.com/আপনার-নাম/tour-hisab.git
git push -u origin main
```

## Apps Script-এ বসানো (clasp দিয়ে বা কপি-পেস্টে)
clasp দিয়ে: `npm i -g @google/clasp`, `clasp login`, `clasp create --type webapp --title "ট্যুর হিসাব"`, তারপর `clasp push`।
কপি-পেস্টে: script.google.com → নতুন প্রজেক্ট → `Code.gs` ও `appsscript.json` বসান। `Index.html` নামে HTML ফাইল যোগ করুন।

## Deploy
**Deploy → New deployment → Web app**
- Execute as: **User accessing the web app** (এটি জরুরি, নইলে Gmail চেনা যাবে না)
- Who has access: **Anyone with Google account**

## কীভাবে কাজ করে
- প্রতিটি ট্যুর = একটি Drive ফোল্ডার + `tour-hisab-data.json`।
- ট্যুর তৈরি করলে ফোল্ডার নিজের Drive-এ তৈরি হয়। অ্যাক্সেস তিন রকম:
  - **private**: শুধু যাদের Gmail যোগ করা হয়েছে
  - **view**: লিংক থাকলে সবাই দেখতে পারবে (পাবলিক)
  - **edit**: লিংক থাকলে সবাই লিখতে পারবে (ঝুঁকিপূর্ণ, এড়িয়ে চলুন)
- ম্যানেজার (মালিক বা এডিটর) সব লিখতে পারেন। অংশগ্রহণকারী শুধু দেখতে পারেন।
- একাধিক ম্যানেজার: প্রত্যেকে নিজের Gmail দিয়ে নিজের ট্যুর বানান। একজন ম্যানেজার অন্যের ট্যুর লিখতে পারেন না।
- গ্রুপ: ট্যুরের সাথে একটি গ্রুপের নাম থাকে, যেমন "ডিসেম্বর ২০২৬"।

## সীমাবদ্ধতা
- `Execute as: User accessing` হলে প্রতিটি ইউজারের নিজের Drive ব্যবহার হয়। তাই অংশগ্রহণকারী শুধু সেই ট্যুর দেখতে পারবেন যেটি ম্যানেজার তার Gmail-এ শেয়ার করেছেন।
- Gmail চিনতে ইউজারকে সাইন-ইন থাকতে হয়।
- পাবলিক বা এডিটর ফোল্ডারের লিংক যার কাছে আছে সে দেখতে/লিখতে পারবে।
