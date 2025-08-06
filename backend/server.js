require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const uri = process.env.MONGODB_URI;  // e.g. "mongodb+srv://user:pass@cluster0.mongodb.net/mydb?retryWrites=true&w=majority"
const client = new MongoClient(uri);

async function main() {
  try {
    await client.connect();
    const db = client.db('membershipDB');
    const members = db.collection('members');

    app.post('/signup', async (req, res) => {
      const { name, surname, phone, email, idNumber } = req.body;

      // Basic validation
      if (!name || !surname || !phone || !email || !idNumber) {
        return res.status(400).json({ error: 'All fields are required.' });
      }

      // Store in DB
      const newMember = { name, surname, phone, email, idNumber, createdAt: new Date() };
      const result = await members.insertOne(newMember);

      res.json({ success: true, memberId: result.insertedId });
    });

    app.listen(port, () => {
      console.log(`Server listening on port ${port}`);
    });

  } catch (e) {
    console.error(e);
    process.exit(1);
  }
}

main();



app.get('/verify', async (req, res) => {
  const idNumber = req.query.idNumber;
  if (!idNumber) {
    return res.status(400).json({ error: 'ID number is required' });
  }

  const db = client.db('membershipDB');
  const members = db.collection('members');

  const member = await members.findOne({ idNumber: idNumber });

  if (member) {
    res.json({ success: true, member });
  } else {
    res.json({ success: false, message: 'Member not found' });
  }
});


app.get('/members', async (req, res) => {
  try {
    const db = client.db('membershipDB');
    const members = db.collection('members');

    const allMembers = await members.find().sort({ createdAt: -1 }).toArray();

    res.json({ success: true, members: allMembers });
  } catch (err) {
    console.error('Error fetching members:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch members' });
  }
});



const { ObjectId } = require('mongodb');

// DELETE
app.post('/delete-member', async (req, res) => {
  try {
    const { id } = req.body;
    const result = await client.db('membershipDB').collection('members').deleteOne({ _id: new ObjectId(id) });
    res.json({ success: result.deletedCount > 0 });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// FLAG
app.post('/flag-member', async (req, res) => {
  try {
    const { id } = req.body;
    await client.db('membershipDB').collection('members').updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: 'flagged' } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// BAN
app.post('/ban-member', async (req, res) => {
  try {
    const { id } = req.body;
    await client.db('membershipDB').collection('members').updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: 'banned' } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});
