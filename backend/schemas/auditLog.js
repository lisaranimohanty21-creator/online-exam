var mongoose = require('mongoose')

var auditLogSchema = new mongoose.Schema({
  user : {
    type : mongoose.Schema.Types.ObjectId,
    ref : 'userModel'
  },
  username : {
    type : String
  },
  action : {
    type : String,
    required : true
  },
  ipAddress : {
    type : String
  },
  details : {
    type : mongoose.Schema.Types.Mixed
  }
},
{
  timestamps : true
})

module.exports = auditLogSchema
