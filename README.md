# ট্যুর হিসাব

ওয়েব অ্যাপ (GitHub Pages) + ডেটাবেস ও লগইন (Firebase)।

## ফাইল
- `index.html` – পুরো ওয়েব অ্যাপ। এটি repo-এর একদম উপরে থাকতে হবে।
- `firestore.rules` – Firestore-এর নিরাপত্তা নিয়ম। এটি Firebase Console → Firestore → Rules-এ বসানো হয়।

## চালু করার নিয়ম
1. Firebase Console-এ Google login চালু করুন।
2. Firestore Database বানিয়ে `firestore.rules` এর লেখা Rules ট্যাবে বসান ও Publish করুন।
3. Authentication → Settings → Authorized domains-এ `USERNAME.github.io` যোগ করুন।
4. Settings → Pages → Deploy from a branch → main / (root) → Save।
