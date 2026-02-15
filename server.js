const express = require("express");
const { Datastore } = require("@google-cloud/datastore");

const app = express();
const datastore = new Datastore();

const HOST = "0.0.0.0";
const PORT = 8080;
const USER_KIND = "User";

app.use(express.json());

app.get("/greeting", (req, res) => {
  res.send("Hello World!");
});

app.post("/register", async (req, res) => {
  try {
    const username = (req.body?.username || "").trim();
    if (!username) {
      return res.status(400).json({ error: "username is required" });
    }

    const userKey = datastore.key([USER_KIND, username]);
    await datastore.save({
      key: userKey,
      data: {
        username,
        createdAt: new Date().toISOString(),
      },
    });

    return res.status(200).json({ message: "User registered" });
  } catch (err) {
    console.error("register error:", err);
    return res.status(500).json({ error: "internal error" });
  }
});

app.get("/list", async (req, res) => {
  try {
    const query = datastore.createQuery(USER_KIND);
    const [users] = await datastore.runQuery(query);
    const usernames = users.map((user) => user.username).filter(Boolean);
    return res.status(200).json({ users: usernames });
  } catch (err) {
    console.error("list error:", err);
    return res.status(500).json({ error: "internal error" });
  }
});

app.post("/clear", async (req, res) => {
  try {
    const query = datastore.createQuery(USER_KIND);
    const [users] = await datastore.runQuery(query);
    const keys = users.map((user) => user[datastore.KEY]).filter(Boolean);

    if (keys.length > 0) {
      await datastore.delete(keys);
    }

    return res.status(200).json({ message: "Cleared" });
  } catch (err) {
    console.error("clear error:", err);
    return res.status(500).json({ error: "internal error" });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Server running on ${HOST}:${PORT}`);
});
