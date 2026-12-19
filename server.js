const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const db = new Database("library.db");
const PORT = process.env.PORT || 3001;

db.exec(`
 CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL, category TEXT NOT NULL, excerpt TEXT NOT NULL,
  content TEXT NOT NULL, read_time INTEGER NOT NULL DEFAULT 3,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
 )
`);
const count = db.prepare("SELECT COUNT(*) AS total FROM articles").get().total;
if (!count) {
 const seed = [
  ["The art of slow mornings","Lifestyle","Small rituals can make the start of a day feel calmer.","A slow morning does not need to be complicated. Open a window, drink a glass of water, and choose one small priority. The goal is not to create a perfect routine, but to begin with a little more intention.",3],
  ["Why do we see the Moon change shape?","Science","A simple guide to the phases of our closest neighbour.","The Moon does not make its own light. We see sunlight reflected from its surface, and as it travels around Earth, the visible sunlit portion changes. These familiar shapes are called lunar phases.",4],
  ["A beginner’s guide to houseplants","Nature","A few gentle tips for caring for your first green friends.","Start with a plant suited to your light. Check the soil before watering rather than following a strict calendar, and make sure the pot has drainage. Observe your plant: its leaves often offer useful clues.",3],
  ["How to build a reading habit","Learning","Make room for reading without turning it into a chore.","Choose a book that genuinely interests you and make the first goal tiny: a few pages or five minutes. Keep your book somewhere visible. Consistency grows more easily when the habit feels welcoming.",2],
  ["The colours of a sunset","Nature","What makes the sky glow in warm shades?","When sunlight travels through more atmosphere, shorter blue wavelengths are scattered away from the direct path. More red and orange light reaches our eyes, creating the warm colours we often notice at sunset.",4],
  ["The joy of keeping a journal","Lifestyle","A low-pressure way to collect thoughts and little moments.","A journal can be a place for lists, sketches, questions, or a few sentences about the day. There is no required format. Let it be useful to you rather than another task to complete.",2]
 ];
 const insert = db.prepare("INSERT INTO articles (title,category,excerpt,content,read_time) VALUES (?,?,?,?,?)");
 const tx = db.transaction(rows => rows.forEach(row => insert.run(...row)));
 tx(seed);
}
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/articles", (req,res) => {
 const q = String(req.query.q || "").trim();
 const category = String(req.query.category || "").trim();
 let sql = "SELECT id,title,category,excerpt,content,read_time FROM articles WHERE 1=1";
 const params = [];
 if(q){sql += " AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)";params.push(`%${q}%`,`%${q}%`,`%${q}%`)}
 if(category && category !== "All"){sql += " AND category = ?";params.push(category)}
 sql += " ORDER BY id DESC";
 res.json(db.prepare(sql).all(...params));
});
app.get("/api/articles/:id", (req,res) => {
 const article = db.prepare("SELECT * FROM articles WHERE id = ?").get(Number(req.params.id));
 if(!article)return res.status(404).json({error:"Article not found."});
 res.json(article);
});
app.post("/api/articles", (req,res) => {
 const {title,category,excerpt,content} = req.body || {};
 if(![title,category,excerpt,content].every(v=>typeof v==="string" && v.trim()))return res.status(400).json({error:"All fields are required."});
 const result=db.prepare("INSERT INTO articles (title,category,excerpt,content) VALUES (?,?,?,?)")
  .run(title.trim().slice(0,100),category.trim().slice(0,30),excerpt.trim().slice(0,220),content.trim());
 res.status(201).json({id:result.lastInsertRowid});
});
app.listen(PORT,()=>console.log(`Little Library running at http://localhost:${PORT}`));
