var mongoose = require('mongoose')

var answersheetSchema = new mongoose.Schema({
  test : {
    type : mongoose.Schema.Types.ObjectId,
    ref : 'testModel',
    required : true
  },
  student : {
    type : mongoose.Schema.Types.ObjectId,
    ref : 'userModel',
    required : true
  },
  score : {
    type : Number,
    default : 0,
    required : true
  },
  answers : [{
    type : String
  }],
  startTime : {
    type : Date
  },
  completed : {
    type : Boolean,
    required : true,
    default : false
  },
  warningsCount : {
    type : Number,
    default : 0
  },
  tabSwitches : [{
    type : Date
  }],
  examProgress : {
    type : mongoose.Schema.Types.Mixed,
    default : {}
  },
  ipAddress : {
    type : String
  }
},{
  timestamps : true
})

module.exports = answersheetSchema;