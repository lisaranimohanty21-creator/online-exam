var mongoose = require('mongoose')

var notificationSchema = new mongoose.Schema({
  user : {
    type : mongoose.Schema.Types.ObjectId,
    ref : 'userModel',
    required : true
  },
  title : {
    type : String,
    required : true
  },
  message : {
    type : String,
    required : true
  },
  read : {
    type : Boolean,
    default : false
  },
  type : {
    type : String,
    enum : ['EXAM_REMINDER', 'RESULT', 'ANNOUNCEMENT', 'SYSTEM'],
    default : 'SYSTEM'
  }
},
{
  timestamps : true
})

module.exports = notificationSchema
