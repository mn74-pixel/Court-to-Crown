// Runs every suite in its own process, a few at a time. Exits 1 if any suite fails.
const {readdirSync}=require('node:fs'),{execFile}=require('node:child_process'),{join}=require('node:path');
const os=require('node:os');
const queue=readdirSync(__dirname).filter(f=>f.endsWith('.js')&&f!=='run.js').sort();
const total=queue.length,failed=[],skipped=[];
async function worker(){
 for(let file;file=queue.shift();)await new Promise(done=>{
  execFile(process.execPath,[join(__dirname,file)],{cwd:join(__dirname,'..'),timeout:180000,maxBuffer:1<<24},(error,out,err)=>{
   if(error){failed.push(file);console.log('FAIL '+file+'\n'+out+err)}
   else if(/^SKIP/m.test(out)){skipped.push(file);console.log('skip '+file)}
   else console.log('ok   '+file);
   done();
  });
 });
}
Promise.all(Array.from({length:Math.min(5,os.availableParallelism())},worker)).then(()=>{
 console.log(total-failed.length-skipped.length+' passed, '+skipped.length+' skipped, '+failed.length+' failed');
 if(failed.length)process.exitCode=1;
});
