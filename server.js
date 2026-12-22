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
app.post("/upload", upload.single("photo"), (req, res) => {
    const team = req.body.team;

    if (team !== "red" && team !== "blue") {
        return res.status(400).json({ error: "Команда қате!" });
    }

    if (!req.file || !req.file.mimetype.startsWith("image/")) {
        return res.status(400).json({ error: "Фото табылмады!" });
    }

    const photo = "data:" + req.file.mimetype + ";base64," +
        req.file.buffer.toString("base64");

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
</script>
        </body>
        </html>
    `);
});
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
    console.log("Фото Гонка іске қосылды:", PORT);
});
