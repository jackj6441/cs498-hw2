const express = require("express");
const { Datastore } = require("@google-cloud/datastore");

const app = express();
const ds = new Datastore();

const HOST = "0.0.0.0";
const PORT = 8080;
const USER_KIND = "User";

app.use(express.json());

app.get("/greeting", (req, res) => {
  res.send("Hello World!");
});
app.post("/register", async (req, res) => {
  try {
    let rawName = req.body && req.body.username ? req.body.username : "";
    rawName = String(rawName).trim();

    if (!rawName) {
      return res.status(400).json({ error: "username is required" });}
    const username = rawName.toLowerCase();
    const userKey = ds.key([USER_KIND, username]);

    await ds.save({
      key: userKey,
      data: { username, createdAt: new Date().toISOString() },
    });

    return res.status(200).json({ message: "User registered" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "internal error" });
  }
});

app.get("/list", async (req, res) => {
  try {
    const q = ds.createQuery(USER_KIND);
    const [rows] = await ds.runQuery(q);

    const usernames = rows
      .map((row) => row && row.username)
      .filter((name) => typeof name === "string" && name.length > 0);
    return res.status(200).json({ users: usernames });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "internal error" });
  }
});

app.post("/clear", async (req, res) => {
  try {
    const q = ds.createQuery(USER_KIND);
    const [rows] = await ds.runQuery(q);

    const keysToDelete = rows.map((row) => row && row[ds.KEY]).filter(Boolean);

    if (!keysToDelete.length) {
      return res.status(200).json({ message: "Nothing to clear" });
    }
    await ds.delete(keysToDelete);
    return res
      .status(200)
      .json({ message: `Cleared ${keysToDelete.length} users` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "internal error" });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Server running on ${HOST}:${PORT}`);
});
