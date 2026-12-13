npm install
npm start   ->  http://localhost:3000
المايك يحتاج https (انشر على Render/Railway).
لو الصوت ما اشتغل بين شبكات مختلفة حط سيرفر TURN كمتغيرات بيئة:
TURN_URL=turn:host:80,turn:host:443  TURN_USER=...  TURN_PASS=...
