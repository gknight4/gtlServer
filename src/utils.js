var bcrypt = require('bcrypt');
var fs = require('fs')
var http = require('http');
var https = require('https');
var crypto = require('crypto')
var base64url = require('base64url');
var cp=require('child_process')
var config = require('./config')

var cl = (m)=>{
  let dt = new Date();
  let ti = " " + g.az(dt.getHours(), 2) + ":" + g.az(dt.getMinutes(), 2) +
    ":" + g.az(dt.getSeconds(), 2);
//   console.log("a" + ti);
  let pos = 1 + __filename.lastIndexOf('/');
  let ln = g.callStack()[1].getLineNumber()
  if (typeof m === "object"){ m = JSON.stringify(m); }
  let outStr=__filename.substr(pos) + " " + ln + ti +": " + m
  console.log(outStr);
  //let stm = fs.createWriteStream("/usr/l4c2/no00/cl.txt", {flags: 'a'});
  if(g.baseDir){
	  let stm = fs.createWriteStream(`${g.baseDir}/cl.txt`, {flags: 'a'});
	  stm.write(outStr+"\n", r=>{
		stm.end();
	  });
  }
}

var g={
  baseDir:"/opt/node/apps/rmg",
  mongoUrl:"sidehsl.com",
  mongodb: require('mongodb'),
  callStack: function(){
    var orig = Error.prepareStackTrace;
    Error.prepareStackTrace = function(_, stack){ return stack; };
    var err = new Error;
    Error.captureStackTrace(err, arguments.callee);
    var stack = err.stack;
    Error.prepareStackTrace = orig;
    return stack;
  },

  az:(val,dec)=>{
    return ("000"+val).slice(0-dec)
  },

  mailer: require("nodemailer"),

  eMailOptions: {
    host: "smtp-relay.brevo.com",
    port: "587",
    auth: {
      type: "login",
      user: "GeneKnight4@GMail.com",
      pass: "W7HaKGV2D5nmROMg",// updated 20211118
    }
  },

  sendEmail: (mail)=>{
    let smtpTransport = g.mailer.createTransport(g.eMailOptions);
    mail.from="GigTo.Live <info@GigTo.Live>";
    smtpTransport.sendMail(mail, (e, r)=>{
      if(e){
        cl("error in SMTP: " + e);
        cl(mail)
      }else{
        cl("email sent OK");
//         cl(mail.text)
      }
      smtpTransport.close();
    })
  },

  testMail: ()=>{
    cl("testMail")
    mail = {
      from: "RunMyGigs <info@RunMyGigs.com>",
      to: "GeneKnight4@GMail.com",
      subject: "Send Email Using Node.js",
      text: "Node.js New world for me",
      html: "<b>Node.js New world for me</b>"
    };
    g.sendEmail(mail);
  },

  openMongoDB: ()=>{
//     return
    let uri = 'mongodb://n3y65bTs:yhHt2WBx@' + g.mongoUrl + ':27017/?authSource=admin';
    return new Promise((res, rej)=>{
      let client = new g.mongodb.MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true, });
      client.connect(e=>{
          if (e === null){
            let dbName2="stage_usa"
            res(client.db(dbName2));
          } else {
            rej(false);
          }
      })
    });
  },
  openMongoColl: (db, coll)=>{
    return db.collection(coll);
  },

  hashPassword:(pass)=>{
    return new Promise((r, e)=>{
      cl(pass)
      bcrypt.hash(pass, 10, function(err, hash) {
        if(err){}else{
          r(hash);
        }
      });
    });
  },

  checkPassword:(pass, hash)=>{
    return new Promise((r, e)=>{
      bcrypt.compare(pass, hash, function(err, res) {
        r(res);
      });
    });
  },

  createRandomString: (len)=>{
// C_UXnVQOABV-h3rF
    return new Promise((res, rej)=>{
      crypto.randomBytes(Math.floor(1 + 3 * len / 4), (e, buf)=>{
        if (e === null){
          let ret = base64url.encode(buf);// substitutes -,_ for /,+ - different than front end!
          res(ret.substr(0, len));
        }else{
          rej(e)
        }
      })
    })
  },

  getRandomInt:()=>{
    return new Promise((res, rej)=>{
      crypto.randomBytes(4, (e, buf)=>{
        if (e === null){
          res(buf.readUInt32LE())
        }else{
          rej(e)
        }
      })
    })
  },

  comparePromise:(pass,hash)=>{
    return new Promise((r,e)=>{
      let res=bcrypt.compare(pass, hash, function(err, res) {
        if(err){
          cl("hash error")
          r(false)
        }else{r(true)}
      })

    })
  },

  getTime:()=>{
    return (new Date()).getTime() / 1000 ;
  },

existsPromise:(path)=>{
  return new Promise((r,e)=>{
    fs.exists(path,e=>{
      r(e)
    })
  })
},

mkdirPromise:(path,dir)=>{
  return new Promise((r,e)=>{
    fs.mkdir(`${path}/${dir}`,er=>{
      r(er)
    })
  })
},

checkDirPromise:async(path,dir)=>{
  cl(path,dir)
  if(await g.existsPromise(`${path}/${dir}`)){return}
  await g.mkdirPromise(path,dir)
},

readFilePromise:(path)=>{
  return new Promise((r,e)=>{
    fs.readFile(path, (er,data)=>{
      if(er){
//         cl(`read error ${er}`)
        r(null)
      }else{
        r(data)
      }
    })
  })
},

writeFilePromise:(path,data)=>{
  return new Promise((r,e)=>{
    fs.writeFile(path,data,(er)=>{
      if(er){
        cl("File Write Error: "+er)
      }else{
        r()
      }
    })
  })
},

/************************** Express ****************************/

sendHttpPostHeaders:(host,path,body,headers,method="POST")=>{// body is string!
//   cl([host,path,method,body])
//   cl(body)
//   cl(headers)
  return new Promise((r,e)=>{
    try{
//       cl("http")
//       cl(body)
//       cl(body.length)
      let options={
        host: host,
        port:443,
        path: path,
        method: method,//'POST',
        headers: {
//           'Accept': 'application/json',

//           "atlassian.xsrf.token":"103f5fd96937b697e7e804d14671b34249a06390_lin",
//           'Cache-Control': 'no-cache',
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Content-Length':body.length,
        }
      }
      if(headers){Object.assign(options.headers,headers)}
//       cl(options)
      cl(body)
      cl(options)
      let data=""
      let saveData=(chunk)=>{
//         cl(chunk)
        cl("save data")
        let c2=chunk.toString()
        data+=c2
      }
      let closeResponse=()=>{
        cl("close response")
        let obj=JSON.parse(data)
        r(obj)
      }
      let response=(res)=>{
//         console.log(res)
        if([200,201].includes(res.statusCode)){
          res.on('data',saveData)
          res.on('close',closeResponse)
        }else{
          cl(res.statusCode)
          cl(data)
          r({success:false,statusCode:res.statusCode})}
      }
//       cl(options)
      let request=https.request(options,response)
      request.on("error",err=>e(err))
      request.write(body)
      request.end()
      cl("end")
    }catch(e){
      cl(e)
    }
  })
},

  express: require('express'),
//   bodyParser:require('body-parser'),
//   app: express(),
  addCorsHeaders: (res)=>{
    res.header("Access-Control-Allow-Origin", "*") ;
    res.header("Access-Control-Allow-Headers",
      "Accept, Accept-Encoding, Accept-Language, Authorization, Cache-Control, Connection, Content-Length, Content-Type, Host, Origin, Pragma, Referer, User-Agent")	;
    res.header("Access-Control-Expose-Headers",
      "Accept, Accept-Encoding, Accept-Language, Authorization, Cache-Control, Connection, Content-Length, Content-Type, Host, Origin, Pragma, Referer, User-Agent")	;
    res.header("Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, PATCH, OPTIONS")	  ;
  },

  openHttpsExpressServer: (port)=>{
    var credentials = {
      key: fs.readFileSync('/etc/nginx/certs/SideHsl/privkey1.pem', 'utf8'),
      cert: fs.readFileSync('/etc/nginx/certs/SideHsl/fullchain1.pem', 'utf8')
    }
    var express = require('express');
    var app = express();
    var httpsServer = https.createServer(credentials, app);
    httpsServer.listen(3203);
    return app
  },

//   openExpressServer: (port, onListen)=>{
//     g.app = g.express();
//     return new Promise((res, rej)=>{
//       g.app.listen(port, onListen);
//       res(g.app);
//     })
//   },

//     g.exp:utils.openExpressServer(utils.usaExpress, g.onListen).then(r=>{
//       r.use(g.bodyParser.text({type:"text/*"}));// 20250113
//       r.use(g.bodyParser.json());
//       g.app = r;
//       setRoutes(r);
//     }, e=>{cl(e)});

/************************** End Express ****************************/

/************************** OpenAi ****************************/

  addMessage:(arr,role,content)=>{
    arr.push({role:role,content:content})
  },

  queryOpenAi:async(messages,tools)=>{
    let query={
      model:"gpt-3.5-turbo",
      messages:messages,
  //     temperature:0.5,
    }
    if(tools){query.tools=tools}
    cl(query)
    let res=await g.openai.chat.completions.create(query)
//     cl(res)
    return res
  },

  testOpenAi:async()=>{
    let query="how many legs does a cat have"
    let messages=[]
    g.addMessage(messages,"user",query)
    let res=await g.queryOpenAi(messages)
    cl(res)
  },

  basicOpenAi:async(prompt)=>{
//     cl(prompt)
    let messages=[{role:"system",content:prompt}]
    let res=await g.queryOpenAi(messages)
//     cl(res)
//     cl(res.choices[0].message.content)
    let cont=res.choices[0].message.content
//     cl(cont)
    return cont
  },

  doOpenAi:()=>{
  if(g.openai){return}
  g.openAiMod=require('openai')
//   cl(config.geneOpenAiApiKey)
  g.openai=new g.openAiMod({apiKey:config.geneOpenAiApiKey})
//   g.client=new ChromaClient({
//     path:"http://localhost:8000",
//   })
},

/************************** End OpenAi ****************************/

/************************** Files ****************************/

openPromise:(path,mode)=>{
  return new Promise((r,e)=>{
    fs.open (path,mode,(er,fi)=>{
      if(er){
//         cl("File Open Error: "+er)
        r(null)
      }else{
        r(fi)
      }
    })
  })
},

openDirPromise:(path)=>{
  return new Promise((r,e)=>{
    fs.opendir (path,(er,dir)=>{
      f((er)?null:dir)
//       if(er){
//         r(null)
//       }else{
//         r(dir)
//       }
    })
  })
},

readDirPromise:(path)=>{
  return new Promise((r,e)=>{
    fs.readdir (path,(er,files)=>{r((er)?null:files)})
  })
},

unlinkPromise:(path)=>{
  return new Promise((r,e)=>{
    fs.unlink (path,(er,files)=>{r((er)?null:true)})
  })
},

closePromise:(fi)=>{
  return new Promise((r,e)=>{
    fs.close(fi,er=>{
      if(er){
        cl("Close Error: "+er)
        e(er)
      }
      else{
        r()
      }
    })
  })
},

readPromise:(fi,buf,ofs,length,pos)=>{
//   cl([ofs,length,pos])
  return new Promise((r,e)=>{
    fs.read(fi,buf,ofs,length,Math.floor(pos),(er,by,buf)=>{
      if(er){
        cl("File Read Error: "+er)
        e()
      }else{
        r(by)// return bytes read
      }
    })
  })
},

writePromise:(fi,buf,ofs,length,pos)=>{
  return new Promise((r,e)=>{
    fs.write(fi,buf,ofs,length,pos,(er,by,buf)=>{
      if(er){
        cl("File Write Error: "+er)
      }else{
        r(by)
      }
    })
  })
},

readFilePromise:(path)=>{
  return new Promise((r,e)=>{
    fs.readFile(path, (er,data)=>{
      if(er){
        cl(`read error ${er}`)
        r(null)
      }else{
        r(data)
      }
    })
  })
},

existsPromise:(path)=>{
  return new Promise((r,e)=>{
    fs.exists(path,e=>{
      r(e)
    })
  })
},

mkdirPromise:(path,dir)=>{
  return new Promise((r,e)=>{
    fs.mkdir(`${path}/${dir}`,er=>{
      r(er)
    })
  })
},

checkDirPromise:async(path,dir)=>{
  if(await g.existsPromise(`${path}/${dir}`)){return}
  await g.mkdirPromise(path,dir)
},

renamePromise:(oldPath, newPath)=>{
  return new Promise((r,e)=>{
    fs.rename(oldPath, newPath, er=>{
      if(er){
        cl(`rename error ${er}`)
        e(er)
      }else{
        r(er)
      }
    })
  })
},

execProm:(line)=>{
  return new Promise((r,e)=>{
    cp.exec(line, (er, so, se)=>{
      if(er){
        cl(er)
        e(se)
      }else{
        r(so)
      }
    })
  })
},


/************************** End Files ****************************/

promiseRequests:{},

logFindPromise:(db,query,startTime)=>{
  // cl(query)
  let acct=query?.accountId||"NoAcct"
  let gw=query?.gatewayId||"NoGw"
  let key=`${db.s.namespace.db}-${db.s.namespace.collection}-${acct}-${gw}`
  // if(db.s.namespace.collection=="sites"){console.trace()}
  // cl(key)
  // cl(query)
  // let siteId=req.s
  if(!g.promiseRequests[key]){g.promiseRequests[key]={
    count:0,
    time:0,
  }}
  g.promiseRequests[key].count++
  g.promiseRequests[key].time+=(g.getTime()-startTime)
  // cl([db.s.namespace.db,db.s.namespace.collection,query])
  // console.log(db.namespace.db)
},

findPromise: (db,query,fields,limit,sort)=>{
//   cl(query)
  let startTime=g.getTime()// float, in secs
  if(!db){return []}
  return new Promise((r, e)=>{
    if(!fields){fields={_id:0}}
    let dbFind=db.find(query).project(fields)
    if(sort){
      dbFind=dbFind.sort(sort).limit(limit)
    }else{
      if(limit){dbFind=dbFind.limit(limit)}
    }
//     cl([query,fields])
//     db.find(query).project(fields).limit(10).toArray((er, re)=>{
    dbFind.toArray((er, re)=>{
      if(er){
        g.mongoError("utils findPromise",er.name)
//         e(er);
      }else{
        r(re)
      }
    });
  g.logFindPromise(db,query,startTime)
  });
},

delayPromise:(delayMs)=>{
  return new Promise((r,e)=>{
    setTimeout(
      x=>{r()},
      delayMs)
  })
},

}

class WebSocket{
  constructor(props){// port, sockets, msg
    cl(props)
    this.myData="what"

    var wsOnClose=(r, ws)=>{
      cl("on close");
    }

    var wsOnError=(r, ws)=>{
      cl("on error");
    }

    var onConnect=(ws)=>{//
      this.ws=ws
      cl("on connect")
      ws.on('message', (r)=>props.msg(r, ws));
      ws.on('close', (r)=>wsOnClose(r, ws))
      ws.on('error', (r)=>wsOnError(r, ws))
//       props.sockets.push({ws: ws,socketId:props.sockets.length})
    }

    this.server=new ws.Server({port:props.port})
    this.server.on('connection',onConnect)
  }
}

module.exports = g;
module.exports.WebSocket = WebSocket
