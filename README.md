# Mishi (مِشية) — gait analysis from phone video

> **An Arabic PWA that analyses a person's walking from a phone video, entirely on the device. No video is uploaded.**
>
> **تطبيق ويب عربي يحلّل المشي من فيديو هاتف، على الجهاز نفسه. الفيديو لا يُرفع لأي خادم.**

<p align="center"><img src="screenshots/home.png" width="320" alt="Mishi home screen"></p>

Live app: <https://younus-ms.github.io/mishi/>

## How to run

The whole app is the static folder `docs/`. No build step, no dependencies.

```bash
git clone https://github.com/younus-ms/mishi.git
cd mishi/docs
python3 -m http.server 8000
# open http://localhost:8000/ (the service worker needs http, not file://)
```

Or just open the live link above on a phone and add it to the home screen. It works offline after the first load.

**Screenshot note:** the image shows the home screen of the running app. Measurements appear after you record or pick a video; no sample video is bundled.

---

# مِشية — تحليل المشي من فيديو هاتف

تطبيق ويب (PWA) بالعربية يحلّل مشية شخص من فيديو يصوّره أو يختاره من هاتفه،
ويحسب المؤشرات على الجهاز نفسه. الفيديو لا يُرفع إلى أي خادم.

**المصدر الوحيد للتطبيق هو مجلد `docs/`** — هو اللي GitHub Pages بينشره على
<https://younus-ms.github.io/mishi/>. مفيش نسخة تانية في الريبو، عشان أي تعديل
يتعمل في مكان واحد بس.

```
docs/index.html            التطبيق كله: الواجهة + محرك التحليل + الأنماط
docs/sw.js                 العمل بلا إنترنت (نسخة الكاش: mishi-vNN)
docs/manifest.webmanifest  بيانات التطبيق
docs/icons/icon.svg        الأيقونة
tools/csp-hash.py          يعيد حساب بصمة السكربت بعد أي تعديل في index.html
```

## ما يقيسه

| المقياس | الشرط | الخطأ المنشور في الدراسات |
|---|---|---|
| الإيقاع (خطوة/دقيقة) | أي عرض | أقل من 1% |
| زمن الخطوة / زمن الدورة | 30 إطاراً/ث أو أكثر | 0.01–0.02 ث |
| زمن الارتكاز والتأرجح | القدم ظاهرة بوضوح | 0.02–0.03 ث |
| سرعة المشي | طول الشخص + مشي جانبي أمام الكاميرا | 7–10% |
| طول الخطوة | معايرة بالطول | نحو 10% |
| ميل الجذع | عرض جانبي فقط | نحو درجتين |
| الفرق بين الجانبين | عرض جانبي | يُعرض كاتجاه لا كنسبة |

## ما لا يقيسه

- ارتفاع أصابع القدم عن الأرض، عرض قاعدة المشي، تأرجح الذراعين.
- حركة المفاصل (الورك، الركبة، الكاحل).
- أي نسبة تماثل مئوية، درجة خطر سقوط، أو تشخيص.

## الأمان والخصوصية

- **الكود من مكانين بس:** الصفحة نفسها، و`cdn.jsdelivr.net` (نسخة مثبّتة
  `@mediapipe/tasks-vision@1.4.0`) ونموذج Pose من `storage.googleapis.com`.
  سياسة CSP مكتوبة في الصفحة (GitHub Pages مش بيسمح بهيدرات) وبتسمح بالبصمة
  الدقيقة للسكربت الداخلي + النطاقين دول فقط، فمفيش سكربت تالت يقدر يشتغل.
- **تمويه الوش اختياري** في صور الإثبات والتقرير: سويتش في كارت صورة الإثبات، مقفول افتراضيًا، وبيطبّق على الصور اللي بتنزّلها وعلى التقرير كمان.
- **السجل اختياري ومقفول افتراضيًا**، وبيحفظ الأرقام والتاريخ بس — مفيش صور
  ولا فيديو. زر «حذف كل السجل» بيمسح المفتاح من المتصفح فعلاً.
- المتصفح على `younus-ms.github.io` مشترك بين كل المشاريع على نفس العنوان،
  فأي صفحة تانية على نفس العنوان تقدر تقرا اللي السجل بيحفظه. عشان كده
  السجل بيحفظ أرقام بس.
- الفيديو نفسه ما بيخرجش من الجهاز، وما بيتخزنش في أي مكان.

## التطوير

`docs/index.html` ملف واحد فيه الواجهة والمحرك. لو عدّلت السكربت الداخلي،
شغّل `python3 tools/csp-hash.py` عشان بصمة CSP تتحدّث، وزوّد رقم `VERSION`
في `docs/sw.js` عشان الكاش القديم يتشال.
