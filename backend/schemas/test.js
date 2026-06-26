var mongoose = require('mongoose')

var testSchema = new mongoose.Schema({
  title : {
    type : String,
    required : true
  },
  subjects : [{
    type : mongoose.Schema.Types.ObjectId,
    ref : 'subjectModel'
  }],
  questions : [{
    type : mongoose.Schema.Types.ObjectId,
    ref : 'questionModel'
  }],
  maxmarks : {
    type : Number,
    required : true
  },
  passingPercentage : {
    type : Number,
    default : 40
  },
  queTypes : [{
    type : Number
  }],
  startTime : {
    type : Date
  },
  endTime : {
    type : Date,
    required : true
  },
  duration : {
    type : Number, // in seconds or minutes (existing is duration in seconds, but we can treat as seconds or minutes)
    required : true
  },
  regStartTime : {
    type : Date,
    required : true
  },
  regEndTime : {
    type : Date,
    required : true
  },
  resultTime : {
    type : Date,
    required : true
  },
  status : {
    type : String,
    enum : ['CREATED','REGISTRATION_STARTED','REGISTRATION_COMPLETE','TEST_STARTED','TEST_COMPLETE','RESULT_DECLARED','CANCELLED'],
    default : 'CREATED'
  },
  randomizeQuestions : {
    type : Boolean,
    default : false
  },
  negativeMarking : {
    type : Boolean,
    default : false
  },
  sectionWiseTiming : {
    type : Boolean,
    default : false
  },
  createdBy : {
    type : mongoose.Schema.Types.ObjectId,
    ref : 'userModel',
    required : true
  }
},
{
  timestamps : true
})

module.exports = testSchema