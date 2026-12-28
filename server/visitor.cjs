'use strict';
// The address used for request limits. A forwarded address counts only when a proxy on a private network passed it on.
// Anyone who reaches the server directly is known by the address of their own connection.
const net=require('node:net');
const inside=new net.BlockList();
for(const [ip,bits] of [['127.0.0.0',8],['10.0.0.0',8],['172.16.0.0',12],['192.168.0.0',16],['100.64.0.0',10]])inside.addSubnet(ip,bits,'ipv4');
inside.addAddress('::1','ipv6');inside.addSubnet('fc00::',7,'ipv6');
function address(value){
 const ip=String(value||'').trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/,'');
 return net.isIP(ip)?ip:'';
}
module.exports=(req,proxied)=>{
 const peer=address(req.socket.remoteAddress);
 if(!proxied||!peer||!inside.check(peer,net.isIP(peer)===6?'ipv6':'ipv4'))return peer;
 return address(req.headers['cf-connecting-ip'])||address(String(req.headers['x-forwarded-for']||'').split(',').pop())||peer;
};
