const express = require("express");
const multer = require("multer");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});
const server = http.createServer(app);
const io = new Server(server);
let gameActive = false;
let redScore = 0;
let blueScore = 0;
const participantTeams = new Map();
let timerInterval = null;
let timerEndAt = null;
const ADMIN_PIN = "1515";
io.on("connection", socket => {

    socket.on("admin:start", data => {
    if (data.pin !== ADMIN_PIN) {
        socket.emit("admin:error", "PIN-код қате!");
        return;
    }

    let duration = Number(data.duration);

    if (!Number.isFinite(duration) || duration < 60 || duration > 3600) {
        socket.emit("admin:error", "Уақыт дұрыс таңдалмаған!");
        return;
    }
participantTeams.clear();
    io.emit("scoreUpdate", {
    red: 0,
    blue: 0
});
        gameActive = true;
    timerEndAt = Date.now() + duration * 1000;

    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        let secondsLeft = Math.max(
            0,
            Math.ceil((timerEndAt - Date.now()) / 1000)
        );

        io.emit("timerTick", secondsLeft);

        if (secondsLeft <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            timerEndAt = null;
            gameActive = false;
            io.emit("gameStatus", false);
        }
    }, 1000);

    io.emit("gameStatus", true);
    io.emit("timerTick", duration);
});

   socket.on("admin:end", pin => {
    if (pin !== ADMIN_PIN) {
        socket.emit("admin:error", "PIN-код қате!");
        return;
    }

    clearInterval(timerInterval);
    timerInterval = null;
    timerEndAt = null;
    gameActive = false;

    io.emit("gameStatus", false);
    io.emit("timerTick", 0);
});

});
app.post("/upload", upload.single("photo"), (req, res) => {
    const team = req.body.team;
    const participantNumber = Number(req.body.participantNumber);

    if (!gameActive) {
        return res.status(403).json({ error: "Ойын әлі басталған жоқ!" });
    }

    if (team !== "red" && team !== "blue") {
        return res.status(400).json({ error: "Команда қате!" });
    }

    if (!Number.isInteger(participantNumber) ||
        participantNumber < 1 || participantNumber > 100) {
        return res.status(400).json({ error: "Қатысушы нөмірі қате!" });
    }

    if (participantTeams.has(participantNumber)) {
        const registeredTeam = participantTeams.get(participantNumber);
        const teamName = registeredTeam === "red" ? "ҚЫЗЫЛ" : "КӨК";

        return res.status(409).json({
            error: `Бұл қатысушы ${teamName} командасында тіркелген!`
        });
    }

    if (!req.file || !req.file.mimetype.startsWith("image/")) {
        return res.status(400).json({ error: "Фото табылмады!" });
    }

    const photo = "data:" + req.file.mimetype + ";base64," +
        req.file.buffer.toString("base64");

    participantTeams.set(participantNumber, team);
const redScore = [...participantTeams.values()]
    .filter(t => t === "red").length;

const blueScore = [...participantTeams.values()]
    .filter(t => t === "blue").length;

io.emit("scoreUpdate", {
    red: redScore,
    blue: blueScore
});
    io.emit("newPhoto", { team, photo });

    res.json({ success: true });
});
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.get("/join", (req, res) => {
    const team = req.query.team;

    if (team !== "red" && team !== "blue") {
        return res.send("Команда дұрыс таңдалмаған!");
    }

    res.send(`
        <!DOCTYPE html>
        <html lang="kk">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Фото Гонка</title>
        </head>
        <body style="background:#080d19;color:white;text-align:center;font-family:Arial;padding:30px">
            <h1>📸 ФОТО ГОНКА</h1>
            <h2>${team === "red" ? "🔴 ҚЫЗЫЛ КОМАНДА" : "🔵 КӨК КОМАНДА"}</h2>
            <p>Сіз командаға қосылдыңыз!</p>
            <button onclick="openCamera()" style="padding:15px 25px;background:#00d9ff;border:0;border-radius:12px;font-size:18px;font-weight:bold">
📸 КАМЕРАНЫ АШУ
</button>

<br><br>

<video id="camera" autoplay playsinline style="width:100%;max-width:400px;border-radius:15px"></video>
<br><br>
<h3>Қатысушының нөмірі:</h3>
<input id="participantNumber" type="number"
min="1" max="100" placeholder="Нөмірін енгізіңіз"
style="padding:15px;font-size:22px;width:200px;text-align:center">
<br><br>
<br><br>

<button onclick="takePhoto()" style="padding:15px 25px;background:#ff3344;color:white;border:0;border-radius:12px;font-size:18px;font-weight:bold">
📸 ФОТО ТҮСІРУ
</button>

<canvas id="photoCanvas" style="display:none"></canvas>
<script>
async function openCamera(){
 try{
  const stream = await navigator.mediaDevices.getUserMedia({
   video:{facingMode:"environment"},
   audio:false
  });
  document.getElementById("camera").srcObject = stream;
 }catch(error){
  alert("Камераға рұқсат берілмеді!");
 }
}
async function takePhoto(){
 const participantNumber = document.getElementById("participantNumber").value;

 if (!participantNumber || participantNumber < 1 || participantNumber > 100) {
  alert("Қатысушының 1–100 аралығындағы нөмірін енгізіңіз!");
  return;
 }
 const video = document.getElementById("camera");
 const canvas = document.getElementById("photoCanvas");

 if(!video.srcObject || video.videoWidth === 0){
  alert("Алдымен камераны ашыңыз!");
  return;
 }

 canvas.width = video.videoWidth;
 canvas.height = video.videoHeight;

 const ctx = canvas.getContext("2d");
 ctx.drawImage(video, 0, 0);

 canvas.toBlob(async blob => {
  const formData = new FormData();
  formData.append("photo", blob, "photo.jpg");
  formData.append("team", new URLSearchParams(location.search).get("team"));
formData.append("participantNumber", participantNumber);
  try{
   const response = await fetch("/upload", {
    method:"POST",
    body:formData
   });

   const result = await response.json();

if (!response.ok) {
    alert(result.error || "Фото жіберілмеді!");
    return;
}

   alert("Фото жіберілді!");
  }catch(error){
   alert("Фото жіберілмеді. Қайталап көріңіз!");
  }
 }, "image/jpeg", 0.8);
}
</script>
        </body>
        </html>
    `);
});
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
    console.log("Фото Гонка іске қосылды:", PORT);
});
