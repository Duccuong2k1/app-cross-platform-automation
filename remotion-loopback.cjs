const { Server } = require('node:http')
const listen = Server.prototype.listen
// Remotion Studio's HTTP server normally uses a wildcard bind.
Server.prototype.listen = function (options, ...args) {
  if (options && typeof options === 'object' && 'port' in options) {
    return listen.call(this, { ...options, host:'127.0.0.1' }, ...args)
  }
  return listen.call(this,options,...args)
}
