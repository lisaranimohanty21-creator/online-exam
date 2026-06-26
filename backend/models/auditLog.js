var mongoose = require('mongoose');
var auditLogSchema = require('../schemas/auditLog');

var auditLogModel = mongoose.model('auditLog', auditLogSchema);

module.exports = auditLogModel;
