var mongoose = require("mongoose");
var config = require('config');
const adminService = require("../services/admin");


//database connection
mongoose.Promise = global.Promise;
let options = {
  autoIndex: false, 
  reconnectTries: 100,
  reconnectInterval: 500, 
  poolSize: 10, 
  bufferMaxEntries: 0,
  useNewUrlParser: true,
  useFindAndModify :  false
};

if(process.env.NODE_ENV==="docker") {
  options.authSource = process.env.MONGODB_AUTH_DB || config.get('mongodb.authDB')
}

const mongoConnectionString = process.env.MONGODB_CONNECTION_STRING || config.get('mongodb.connectionString');

mongoose.connect(mongoConnectionString,options).then(()=>{
    console.log("connected to mongoDB");
    adminService.addAdminIfNotFound();
    
}).catch((err)=>{
    console.log("Error connecting to database",err);
})


module.exports=mongoose;