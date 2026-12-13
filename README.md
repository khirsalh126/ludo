# لودو أونلاين 🎲

لعبة لودو متعددة اللاعبين (٢–٤) مع غرف، شات صوتي، تعبيرات سريعة، وتثبيت كتطبيق (PWA).

## التشغيل
    npm install
    npm start      # http://localhost:3000

## الهيكل
    server.js          سيرفر HTTP + WebSocket (الغرف، القواعد، إشارات الصوت)
    public/
      index.html       الصفحة
      css/style.css    التصميم
      js/app.js        منطق اللعبة في المتصفح
      sw.js            Service Worker
      manifest.json    إعدادات التثبيت
      icons/           الأيقونات
    GET /healthz       فحص الصحة (لـ Render/Railway)

## الصوت
المايك يحتاج https (انشر على Render/Railway). لشبكات مختلفة حط TURN:
`TURN_URL=turn:host:80,turn:host:443  TURN_USER=...  TURN_PASS=...`
