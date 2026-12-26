# Tour Fund Management System

ওয়েব অ্যাপ (GitHub Pages) + ডেটা ও লগইন (Firebase)।

## ফাইল কাঠামো (রেপোর উপরে এভাবে রাখুন)
```
index.html         অ্যাপ ও ল্যান্ডিং পেজ
guide.html         বাংলা নির্দেশনা (লগইন ছাড়া পড়া যায়)
images/            গন্তব্যের ছবি
  cox-bazar.svg
  sylhet.svg
  darjeeling.svg
  kamakhya.svg
firestore.rules    Firestore নিরাপত্তা নিয়ম (Firebase Console-এ বসানো হয়)
README.md
```

## ছবি বদলানো
- একই নামে আসল ছবি (JPG/PNG/SVG) `images/` ফোল্ডারে আপলোড করলে নতুন ছবি দেখাবে।
- আসল ছবি চাইলে বিনামূল্যের সাইট থেকে নিন: unsplash.com বা pexels.com (নাম লিখে সার্চ করুন, ডাউনলোড করে এই ফোল্ডারে দিন)।
- নতুন গন্তব্য যোগ করতে `index.html`-এর "গন্তব্য" অংশে আরেকটি `<article>` কপি করে নাম ও ছবি বদলান।

## চালু করা
1. Firebase Console → Authentication → Google চালু।
2. Firestore → Rules-এ `firestore.rules` বসিয়ে Publish।
3. Authentication → Settings → Authorized domains-এ `USERNAME.github.io` যোগ।
4. Settings → Pages → Deploy from a branch → main / (root) → Save।
