// OjanaVerse - White Label Coaching Bot
const express = require('express');
const bodyParser = require('body-parser');
const axios = require('axios');
const app = express();
app.use(bodyParser.json());

const PAGE_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || "ojanaverse123";

let coachings = {};
let pending = {};
let userCoaching = {};

async function sendMessage(psid, text) {
  try {
    await axios.post(`https://graph.facebook.com/v18.0/me/messages?access_token=${PAGE_TOKEN}`, {
      recipient: { id: psid },
      message: { text: text }
    });
  } catch (e) { console.log("Send Error", e.response?.data || e.message); }
}

async function sendQuick(psid, text, quicks) {
  try {
    await axios.post(`https://graph.facebook.com/v18.0/me/messages?access_token=${PAGE_TOKEN}`, {
      recipient: { id: psid },
      message: { text: text, quick_replies: quicks.map(t => ({ content_type: "text", title: t, payload: t })) }
    });
  } catch (e) { await sendMessage(psid, text); }
}

app.get('/webhook', (req, res) => {
  if (req.query['hub.verify_token'] === VERIFY_TOKEN) {
    return res.send(req.query['hub.challenge']);
  }
  res.send('Error');
});

app.post('/webhook', async (req, res) => {
  let body = req.body;
  if (body.object === 'page') {
    for (let entry of body.entry) {
      let event = entry.messaging[0];
      let sender = event.sender.id;
      if (event.message && event.message.text) {
        let msg = event.message.text.trim();
        await handleMessage(sender, msg);
      }
    }
    res.send('EVENT_RECEIVED');
  } else res.sendStatus(404);
});

async function handleMessage(sender, msg) {
  let lower = msg.toLowerCase();
  if (msg === "Add Coaching") {
    pending[sender] = { step: "ask_coaching_name" };
    return sendMessage(sender, "✅ Notun Coaching Add korchi.\n\nCoaching er nam ki?\nJemon: Knowledge Plus - Nakla");
  }
  if (pending[sender]?.step === "ask_coaching_name") {
    let id = "C" + Date.now().toString().slice(-5);
    coachings[id] = { name: msg, ownerId: sender, guardians: [], students: [] };
    delete pending[sender];
    return sendMessage(sender, `✅ Coaching Add Hoye Geche!\n\n🏫 Nam: ${msg}\n🆔 ID: ${id}\n\nBuyer ke bolo - Se tar Page e giye likhuk:\nJoin ${id}`);
  }
  if (lower.startsWith("join ")) {
    let cid = msg.split(" ")[1].toUpperCase();
    if (!coachings[cid]) return sendMessage(sender, "❌ Vul ID. Abar check kore likho: Join C12345");
    coachings[cid].ownerId = sender;
    userCoaching[sender] = cid;
    return sendMessage(sender, `✅ Tumi ${coachings[cid].name} er Owner!\n\nEkhon tumi likhte parba:\n- Add Student\n- Homework Dao\n- Payment Reminder`);
  }
  let myCoachingId = userCoaching[sender] || Object.keys(coachings).find(id => coachings[id].ownerId === sender);
  let myCoaching = coachings[myCoachingId];
  if (msg === "Add Student") {
    if (!myCoaching) return sendMessage(sender, "Age Join koro: Join C12345");
    pending[sender] = { step: "add_student", coachingId: myCoachingId };
    return sendMessage(sender, `📚 ${myCoaching.name}\n\nStudent er nam likho:\nJemon: Rahim - Class 5`);
  }
  if (pending[sender]?.step === "add_student") {
    myCoaching.students.push(msg);
    delete pending[sender];
    return sendMessage(sender, `✅ Student Add!\n\n👦 ${msg}\n🏫 ${myCoaching.name}`);
  }
  if (msg === "Homework Dao") {
    if (!myCoaching) return sendMessage(sender, "Age Join koro");
    pending[sender] = { step: "homework", coachingId: myCoachingId };
    return sendMessage(sender, `📚 ${myCoaching.name}\n\nAjker Homework likho:\nJemon: Bangla Page 20, Math 10 ta onko`);
  }
  if (pending[sender]?.step === "homework") {
    let hwText = `📚 AJKER BARIR KAJ - ${myCoaching.name}\n\n${msg}\n\n— ${myCoaching.name}`;
    await sendMessage(sender, `✅ Homework Pathano Hoye Geche!\n\nGuardian ra pabe:\n${hwText}`);
    delete pending[sender];
    return;
  }
  if (msg === "Payment Reminder") {
    if (!myCoaching) return sendMessage(sender, "Age Join koro");
    return sendMessage(sender, `💰 ${myCoaching.name}\n\nEi maser beton baki ache.\nDoya kore kal er moddhe beton ta pathiye diben.\n\n— ${myCoaching.name}`);
  }
  if (lower === "hi" || lower === "hello" || lower === "menu" || lower === "start") {
    return sendQuick(sender, `👋 Assalamu Alaikum! Ami OjanaVerse Bot.\n\nTumi ke?\n\nBuyer hole: Join C12345 likho\nGuardian hole: Join C12345 likho\nNotun Coaching kinte: Add Coaching likho`, ["Add Coaching", "Join C12345", "Payment Reminder"]);
  }
  if (msg.toUpperCase().startsWith("C") && coachings[msg.toUpperCase()]) {
    let cid = msg.toUpperCase();
    userCoaching[sender] = cid;
    return sendMessage(sender, `✅ Welcome to ${coachings[cid].name}!\n\nTumi ekhon theke ekhan theke paba:\n- Homework\n- Payment Reminder\n- Notice`);
  }
  return sendMessage(sender, `Menu:\n- Add Coaching (Notun Coaching Add)\n- Join C12345 (Coaching e Join)\n- Add Student\n- Homework Dao\n- Payment Reminder`);
}

app.get('/', (req, res) => res.send('OjanaVerse Bot Running ✅'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Bot Running on " + PORT));
