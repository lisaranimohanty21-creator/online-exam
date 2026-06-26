var mongoose = require('mongoose');
var announcementSchema = require('../schemas/announcement');

var announcementModel = mongoose.model('announcement', announcementSchema);

module.exports = announcementModel;
