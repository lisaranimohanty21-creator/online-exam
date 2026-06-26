var mongoose = require("mongoose");

var adminSchema = new mongoose.Schema({
  username : {
    type : String,
    required : true
  },
  password : {
    type : String,
    required : true
  },
  role : {
    type : String,
    enum : ['SUPER_ADMIN', 'ADMIN'],
    default : 'ADMIN'
  }
},{
  timestamps:true
})

module.exports = adminSchema