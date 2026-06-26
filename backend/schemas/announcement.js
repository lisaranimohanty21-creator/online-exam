var mongoose = require('mongoose')

var announcementSchema = new mongoose.Schema({
  title : {
    type : String,
    required : true
  },
  content : {
    type : String,
    required : true
  },
  roleTarget : {
    type : String,
    enum : ['ALL', 'STUDENT', 'TEACHER'],
    default : 'ALL'
  },
  createdBy : {
    type : mongoose.Schema.Types.ObjectId,
    ref : 'userModel'
  }
},
{
  timestamps : true
})

module.exports = announcementSchema
