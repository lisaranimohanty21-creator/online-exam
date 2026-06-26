const util = require("util");

require("./services/loadEnv")();

if (typeof util.isRegExp !== "function") {
  util.isRegExp = function (value) {
    return Object.prototype.toString.call(value) === "[object RegExp]";
  };
}

if (typeof util.isDate !== "function") {
  util.isDate = function (value) {
    return Object.prototype.toString.call(value) === "[object Date]";
  };
}

const server = require("./app");
const PORT = process.env.PORT || 5000

server.listen(PORT,(err)=>{
  if(err){
    console.log(err);
  }
  console.log(`Server Started. Server listening to port ${PORT}`);
});
