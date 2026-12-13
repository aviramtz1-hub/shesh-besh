# שש-בש של אביב

משחק שש-בש בעברית: נגד המחשב ("אבא") או שני שחקנים, בתלת-ממד או מלמעלה, עם רמז לתור שלם ודירוג מהלכים.

**לשחק:** אחרי הפעלת GitHub Pages המשחק נמצא בכתובת `https://<user>.github.io/shesh-besh/`.
בטלפון אפשר "להוסיף למסך הבית", ואז הוא נפתח כמו אפליקציה ועובד גם בלי אינטרנט.

## מבנה

| תיקייה / קובץ | מה יש בו |
|---|---|
| `index.html` | המשחק הבנוי (לא לערוך ידנית, נבנה מ-`src/`) |
| `src/shesh-besh.src.html` | קוד המקור של המשחק. `@@NET@@` ו-`@@AVATARS@@` מתמלאים בבנייה |
| `src/aviv-figure.js` | הדמות המצוירת של אביב ו-17 המחוות שלה (עותק לעיון, הוא כבר בתוך קוד המקור) |
| `src/fasteng.reference.js` | המנוע המהיר (עותק לעיון, הוא כבר בתוך קוד המקור) |
| `nets/` | הרשתות של "אבא": `v23.bin` בשימוש (211 קלטים, 192 יחידות נסתרות); `v22.bin`; `v21_selfplay_4m.bin` (הרשת המקורית) |
| `vendor/three.min.js` | Three.js r128 (רישיון MIT, `vendor/three.LICENSE`) |
| `manifest.webmanifest`, `sw.js`, `icons/` | התקנה כאפליקציה ועבודה בלי אינטרנט |
| `engine/` | מנוע Rust: חוקים זהים לדף, אותה רשת ואותן תכונות, טבלת הוצאה מדויקת, אימון ובדיקות |
| `tools/` | סקריפטים ל-GNU Backgammon: שיפוט החלטות, תיוג מצבים, סיכומים |
| `tests/` | בדיקות דפדפן (Playwright) ובדיקות התאמה בין הדף למנוע |

## בנייה

```
python3 build.py              # index.html לאתר
python3 build.py artifact     # dist/artifact.html לגרסה בקלוד (three.js מ-cdnjs)
NET=nets/v22.bin python3 build.py   # עם רשת אחרת
```

## המנוע ("אבא", רמז ודירוג – אותו מנוע)

- הערכת מצב: רשת עצבית (199 קלטי לוח + 12 תכונות: זריקות שפוגעות, אורך חומה, נקודות סגורות בבית, חסימה מול האבן האחורית, סיכויי בריחה, אבנים בודדות). אומנה על הערכות GNU Backgammon של 8.7 מיליון מצבים.
- הוצאה: חישוב מדויק (התפלגות מספר הזריקות לכל צד), במקום הרשת.
- חיפוש: 8 המהלכים המובילים נבדקים מול כל 21 ההטלות של היריב והתשובה הטובה ביותר שלו; 4 המובילים מביניהם נבדקים גם מול כל 21 ההטלות שלי בתור שאחרי. ל"אבא" יש מגבלת זמן של כ-2.2 שניות.
- תוצאות (שיפוט GNU Backgammon 2-ply, 4,000 החלטות חדשות): מאבד 0.059% סיכויי ניצחון להחלטה (גרסה 21: 0.221%). הדירוג רחוק בממוצע 2.3–2.6 נקודות (מתוך 100) מהציון לפי GNU Backgammon.

## מנוע Rust

```
cd engine && cargo build --release
./target/release/bg --bo match net1 net1 ../nets/v23.bin ../nets/v22.bin 100000 1
./target/release/bg match2 eng:../nets/v23.bin:bo net2:../nets/v21_selfplay_4m.bin 1000 1
./target/release/bg positions ../nets/v23.bin 50000 1 0.1 pos.txt      # מצבים לתיוג
./target/release/bg sup grow:../nets/v23.bin 192 data.bin 10 0.012 out.bin  # אימון מהערכות
./target/release/bg td 1000000 192 out.bin                             # אימון עצמי TD(λ)
```

תיוג ושיפוט: `/usr/games/gnubg -t -q -p tools/label.py` (משתני סביבה IN, OUT) ו-`tools/judge.py` (DEC, OUT, PLIES).
ל-gnubg יש השהיה של 10ms לכל קריאה מ-Python, ולכן מריצים עשרות תהליכים במקביל.

## קרדיטים

- צלילי הקוביות: חיתוכים מתוך "Casino Audio" של Kenney ([kenney.nl](https://kenney.nl/assets/casino-audio)), רישיון CC0 (נחלת הכלל).
- Three.js r128, רישיון MIT.
