const express = require("express");
const socket = require("socket.io");
const http = require("http");
const { Chess } = require("chess.js");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = socket(server);
const chess = new Chess();

let players = {}; // ✅ consistent name
let currentPlayer = "w"; // ✅ lowercase for chess.js

app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.render("index", { title: "Chess Game" });
});

io.on("connection", function (uniquesocket) {
  console.log("✅ Connected:", uniquesocket.id);

  // Assign player roles
  if (!players.white) {
    players.white = uniquesocket.id;
    uniquesocket.emit("playerRole", "w");
    console.log("White assigned:", uniquesocket.id);
  } else if (!players.black) {
    players.black = uniquesocket.id;
    uniquesocket.emit("playerRole", "b");
    console.log("Black assigned:", uniquesocket.id);
  } else {
    uniquesocket.emit("spectatorRole");
    console.log("Spectator joined:", uniquesocket.id);
  }

  // ✅ Handle moves (inside connection)
  uniquesocket.on("move", (move) => {
    try {
      // Validate turn
      if (chess.turn() === "w" && uniquesocket.id !== players.white) return;
      if (chess.turn() === "b" && uniquesocket.id !== players.black) return;

      const result = chess.move(move);
      if (result) {
        currentPlayer = chess.turn();
        io.emit("move", move);
        io.emit("boardState", chess.fen());
      } else {
        console.log("Invalid move:", move);
        uniquesocket.emit("invalidMove", move);
      }
    } catch (err) {
      console.error("Error processing move:", err);
      uniquesocket.emit("invalidMove", move);
    }
  });

  // ✅ Handle disconnection (inside connection)
  uniquesocket.on("disconnect", () => {
    console.log("❌ Disconnected:", uniquesocket.id);
    if (uniquesocket.id === players.white) {
      delete players.white;
      console.log("White player removed");
    } else if (uniquesocket.id === players.black) {
      delete players.black;
      console.log("Black player removed");
    }
  });
});

server.listen(3000, function () {
  console.log("🎯 Server running on http://localhost:3000");
});
