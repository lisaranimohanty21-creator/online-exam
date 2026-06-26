var mongoose = require('mongoose');
var notificationSchema = require('../schemas/notification');

var notificationModel = mongoose.model('notification', notificationSchema);

module.exports = notificationModel;
