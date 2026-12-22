const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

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
        </body>
        </html>
    `);
});
const PORT = process.env.PORT || 3000;

server.listen(PORT, "0.0.0.0", () => {
    console.log("Фото Гонка іске қосылды:", PORT);
});
