const express = require('express')
const app = express()
const cors = require('cors')
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const admin = require("firebase-admin");
require('dotenv').config()
const serviceAccount = require("./serviceKey.json");
const port = 3000

// middleware
app.use(cors())
app.use(express.json())

// modelDBUser
// jCECtSCXi0wpHe4o

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

console.log(process.env.DB_PASSWORD);

const uri = `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.vuj5cyn.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

const verifyToken = async(req, res, next)=>{
  const authorization = req.headers.authorization;

   if(!authorization){
    return res.status(401).send({
      message: "unauthorized access. token not found"
    })
  }

  const token = authorization.split(' ')[1]
  // console.log(token);

 
  
  try {
    const decode = await admin.auth().verifyIdToken(token)
    // console.log(decode);
      next()
  } catch (error) {
    res.status(401).send({
      message: 'unauthorized access'
    })
    
  }
 
 
   
  }
  


async function run() {
  try {
    await client.connect();
    console.log('mongodb connected successfully');

    const db = client.db('modelDB')
    const modelCollection = db.collection('models')
    const downloadCollection = db.collection('downloads')
    

    app.get('/models', async(req, res)=>{
      const cursor = modelCollection.find()
      const result = await cursor.toArray()
      res.send(result)
    })

    app.get('/models/:id', verifyToken, async(req, res)=>{
      const {id} = req.params
      console.log(id);
      const Object = new ObjectId(id)

      const result = await modelCollection.findOne({_id: Object})

      res.send({
        success: true,
        result
      })
    })

    // post method
    // mongodb te data pathanor jnno insertOne & insertMany use kore

    app.post('/models', async(req, res)=>{
      const data = req.body
      console.log(data);
      const result = await modelCollection.insertOne(data)
      res.send({
        success: true,
        result
      })
    })

    // PUT, updateOne, updateMany

    app.put('/models/:id', async(req,res)=>{
      const {id} = req.params
      const data = req.body
      // console.log(id, data);
      const Object = new ObjectId(id)
      const filter = {_id: Object}
      const update = {
        $set: data
      }

      const result = await modelCollection.updateOne(filter, update)

      res.send({
        success:true,
        result
      })
    })

    // delete, deleteOne, deleteMany

    app.delete('/models/:id', async(req,res)=>{
      const {id} = req.params
      const Object = new ObjectId(id)
      const filter = {_id: Object}

      const result = await modelCollection.deleteOne(filter)

    res.send({
      success: true, 
      result
    })
    })

    // latest 6 data , get, find

    app.get('/latest-models', async(req, res)=>{
      const result = await modelCollection.find().sort({created_at: 'desc'}).limit(4).toArray()

      console.log(result);

      res.send(result)
    })

    app.get('/my-models', verifyToken, async(req, res)=>{
      const email = req.query.email
      const result = await modelCollection.find({created_by: email}).toArray()
      res.send(result)
    })

    app.post('/downloads/:id', async(req, res)=>{
      const data = req.body
      const id = req.params.id
      console.log(id);
      // download collection
      const result= await downloadCollection.insertOne(data)

      // downloads counted
      const filter = {_id: new ObjectId(id)}
      const update = {
        $inc: {
          downloads: 1
        }
      }
      const downloadCounted = await modelCollection.updateOne(filter, update)
      console.log(downloadCounted);
      res.send(result, downloadCounted)
    })

    app.get('/my-downloads', verifyToken, async(req, res)=>{
      const email = req.query.email
      const result = await downloadCollection.find({downloaded_by: email}).toArray()
      res.send(result)
    })

    app.get('/search', async(req,res)=>{
      const search_text = req.query.search
      const result = await modelCollection.find({name: {$regex: search_text, $options: 'i'}}).toArray()
      res.send(result)
    })


   







    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);


app.get('/', (req, res)=>{
    res.send('Server is running')
})

app.get('/hello', (req, res)=>{
    res.send('how are you')
})

app.listen(port, ()=>{
    console.log(`server is listening on port ${port}`);
})

