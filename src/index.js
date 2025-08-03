var express=require('express')
var bodyParser = require('body-parser')
var formidable= require('formidable')
var https=require('https')
var fs=require('fs')
var ws=require('ws')
const { SerialPort } = require('serialport')
var utils = require('./utils')
var config = require('./config')
var transcribe=require('./transcribe')
var dgram=require('dgram')
var net=require('net')
var playwright=require('playwright')
var {htmlToText}=require('html-to-text')
// var user=require('./users')
var cp=require('child_process')

// var cl=console.log
var g={
  baseDir:"/opt/node/apps/rmg",
  sessionIdToAccount:{},
  addCorsHeaders: (res)=>{
    res.header("Access-Control-Allow-Origin", "*") ;
    res.header("Access-Control-Allow-Headers",
      "Accept, Accept-Encoding, Accept-Language, Authorization, Cache-Control, Connection, Content-Length, Content-Type, Host, Origin, Pragma, Referer, User-Agent")	;
    res.header("Access-Control-Expose-Headers",
      "Accept, Accept-Encoding, Accept-Language, Authorization, Cache-Control, Connection, Content-Length, Content-Type, Host, Origin, Pragma, Referer, User-Agent")	;
    res.header("Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, PATCH, OPTIONS")	  ;
  },
  az:(val,z)=>{
    return ("000000"+val).substr(0 - z);
  },
  callStack: function(){
    var orig = Error.prepareStackTrace;
    Error.prepareStackTrace = function(_, stack){ return stack; };
    var err = new Error;
    Error.captureStackTrace(err, arguments.callee);
    var stack = err.stack;
    Error.prepareStackTrace = orig;
    return stack;
  },

  cpPromise:(line)=>{
    return new Promise((r,e)=>{
      cp.exec(line, (er, so, se)=>{
        r({er:er,so:so,se:se})
      })

    })
  },
}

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
  let stm = fs.createWriteStream("/opt/node/apps/rmg/cl.txt", {flags: 'a'});
  if(g.baseDir){
//     console.log("--------------------------------------------")
	  let stm = fs.createWriteStream(`${g.baseDir}/cl.txt`, {flags: 'a'});
	  stm.write(outStr+"\n", r=>{
		stm.end();
	  });
  }
}

var sendCodeEmail=(email,code)=>{
  cl(code)
  mail = {
    from: "info@GigTo.Live>",
    to: email,
    subject: "GigToLive Registration",
    text: `Thank you for registering with GigToLive. Your Activation Code is:

${code}

The GigToLive Team`,
    html: `<h1>GigToLive Registration</h1>
<p>Thank you for registering with GigToLive. Your Activation Code is:</p><h2>${code}</h2><p>The GigToLive Team</p>`

  };
  cl(mail.text)
  utils.sendEmail(mail);
}

var wsSend=(ws,obj)=>{
//   cl(obj)
  ws.send(JSON.stringify(obj))
}

var doTranscribe=async(data)=>{
  cl("transcribe")
  fp="transcribe.webm"
  let pos=data.indexOf(",")+1
  cl(pos)
  let buf=Buffer.from(data.slice(pos),"base64")
  cl(buf.length)
  let f=await utils.openPromise(fp,"w")
  await utils.writePromise(f,buf,0,buf.length)
  await utils.closePromise(f)
  return await transcribe.transcribeAudio(fp)
//   msgObj.text=await g.openai.audio.transcriptions.create({
//     file: await fs.createReadStream(fp),
//     model: "whisper-1",
//   })
//   cl(transcription)
//   msgObj.ai
//   delete msgObj.audio
//   amqpReturn(msgObj)
}

var indeed=async(m,ws)=>{
  m.resp={all:"ok"}
  switch(m.method){
    case "create":
      await importIndeed(m,ws)
      break
    case "retrieve":
      await sendIndeed(m,ws)
      cl(m.resp)
      cl("sendIndeed done")
      break
    case "update":
      break
    case "delete":
      break
  }
  wsSend(ws,m)
}

var getPlaywrightPage=async(url)=>{
  if(!g.pwBrowser){g.pwBrowser=await playwright.chromium.launch({headless:true})}
  let page=await g.pwBrowser.newPage()
  try{
    await page.goto(url)
  }catch{
    cl(`Fetch to ${url} timed out`)
    return
//     process.exit(1)
  }
  let html=await page.content()
  const nextF = await page.evaluate(() => self.__next_f);
  let nextF0={}
  var obj=[]
  nextF.forEach(f=>{
//     try{
//     cl(f)
//     cl(f[1])
    if(f[1]){
      let pos=f[1].indexOf(":")
      let id=f[1].substring(0,pos)
      if(id=="7"){
        cl(f[1].substring(pos+1))
        obj.push(JSON.parse(f[1].substring(pos+1)))
//         let parts=f[1].split("\n")
//         parts.forEach(p=>{
//           if(p.indexOf("\"website\":")>0){cl(p)}
//         })
      }
//       let o=JSON.parse("{"+f[1]+"}")
//       Object.assign(nextF0,o)
    }
//     }catch{}
  })
  return obj
  cl(nextF0)
  return nextF0
//   cl(nextF[5]);
//   cl(nextF[6]);
//   cl(nextF[7]);
//   cl(nextF[8]);
//   cl(nextF[9]);
  let text=htmlToText(html,{wordwrap:128})
//   cl(text)
  return text
}

// var getHtml=async(url)=>{
//   cl(url)
//   getPlaywrightPage(url)
// //   let parts=url.split("/")
// //   let prot=parts[0]
// //   let host=parts[2]
// //   let path="/"+parts.slice(3).join("/")
// //   let method="GET"
// //   cl(prot)
// //   cl(host)
// //   cl(path)
// //   let res=await utils.sendHttpPostHeaders(host,path,"",[],method)
// //   cl(res)
//
// }

var web=async(m,ws)=>{
  m.resp={all:"ok"}
  switch(m.method){
    case "retrieve":
      m.resp=await getPlaywrightPage(m.body.url)
//       cl(m.body)
      break
  }
  wsSend(ws,m)
}

var importIndeed=async(m,ws)=>{
  cl(m)
  cl(m.session.userId)
  let userId=m.session.userId
  let path=`./files/${userId}-Indeed.json`
  cl(path)
  let data=await utils.readFilePromise(path)

  let items=JSON.parse(data)
  data=null
  let indUpdates=[]
  items.forEach(it=>{
    let name=`${it.company} - ${it.positionName}`
    let query={
      userId:userId,
      name:name,
    }
    let upd={
      userId:userId,
      id:it.id,
      name:name,
      indeed:it,
    }
    indUpdates.push(
      { updateOne:
        {
          filter: query,
          update: {$set: upd},
          upsert: true,
        },
      })
  })
  if(indUpdates.length){await g.brands.bulkWrite(indUpdates)}
}

// var sendIndeed=async(m,ws)=>{
//   cl("send indeed")
//   await sendIndeedRequest(m.body)
// }

// var openaiBasic=async(b)=>{
//   cl("basic")
//   b.resp=await utils.basicOpenAi(b.prompt)
// }

var openaiRetrieve=async(m)=>{
//   cl(m.body)
  let b=m.body
  switch(b.cmd){
    case "basic":
      m.resp=await utils.basicOpenAi(b.prompt)
      delete b.prompt
//       cl(b.resp)
//       return openaiBasic(b)
      break
    default:
      break
  }
}

var openai=async(m,ws)=>{
  cl("openai")
//   cl(Object.keys(m))
//   cl(m.body.data.length)
  cl(m.method)
  switch(m.method){
    case "create":
      cl("create")
      break
    case "retrieve":
      await openaiRetrieve(m)
//       cl(m.body)
      break
    case "update":
      cl("update")
      m.resp=await doTranscribe(m.body.data)
      delete m.body.data
      break
    case "delete":
      break
  }
  cl(m)
  wsSend(ws,m)
}

var doLogin=async(m,ws)=>{
  cl(m)
  let b=m.body
  m.resp={ok:false}
  let user=await g.users.findOne({emaillc:(b.email||"").toLowerCase()})
  let res=await utils.checkPassword(b.password,user.password)
  if(res){
    let sessionId=await createSession(user.accountId,user.userId,b.tabId)
    m.resp={ok:true,sessionId:sessionId}
  }
//   cl(res)
//   cl(user)
  wsSend(ws,m)
}

var login=async(m,ws)=>{
  cl(m.method)
  switch(m.method){
    case "create":// do login
      return doLogin(m,ws)
      cl("create")
      break
    case "retrieve":
      break
    case "update":
      break
    case "delete":
      break
  }
  cl("login")
  cl(m)
//   let b=msgObj.body
//   let user=await g.users.findOne({emaillc:b.email.toLowerCase()})
//   let userOk=await utils.comparePromise(b.password, user.password)
//   if(userOk){
//     msgObj.resp={sessionId:await createSession(user.accountId,user.userId)}
//   }
//   cl(msgObj)
  m.resp={all:"ok"}
  wsSend(ws,m)
}

var createSession=async(accountId,userId,tabId)=>{
  let sessionId=await utils.createRandomString(16)
  let session={
    accountId:accountId,
    userId:userId,
    tabId:tabId,
    validTime:utils.getTime()+3600,
  }
  g.sessionIdToAccount[sessionId]=session
  await g.sessions.updateOne({sessionId:sessionId},{$set:session},
    {upsert:true})
  return sessionId
}

var activate=async(msgObj,ws)=>{
// make user active, create account, return sessionId
  cl("activate")
  let b=msgObj.body
  cl(b)
  let query={
    emaillc:b.email.toLowerCase(),
    code:b.code,
  }
  cl(query)
  let user=await g.users.findOne(query)// just emaillc and code
  if(user){
    await g.users.updateOne(query,
      {$set:{active:true},$unset:{code:""}})
    let name=user.email+" Account"
    query={
      accountId:user.accountId,
      name:name,
    }
    await g.accounts.updateOne({accountId:user.accountId},
      {$set:query},{upsert:true})
    cl(user)
    let sessionId=createSession(user.accountId,user.userId)
//     let sessionId=utils.createRandomString(16)
//     g.sessionIdToAccount[sessionId]={
//       accountId:user.accountId,
//       userId:user.userId,
//       validTime:utils.getTime()+3600,
//     }
    msgObj.sessionId=sessionId
  }
  msgObj.resp=(user)?true:false
  await wsSend(ws,msgObj)
}

var sendCode=async(msgObj,ws)=>{
// create an accountId and user
  cl("sendCode")
  cl(msgObj)
  let b=msgObj.body
  let emaillc=b.email.toLowerCase()
  let user=await g.users.findOne({emaillc:emaillc})
  let filter={emaillc:emaillc}
  let hPass=await utils.hashPassword(b.password)
  cl(hPass)
  let accountId=await utils.createRandomString(8)
  let userId=await utils.createRandomString(8)
  let code=await utils.getRandomInt()%1e6

  let set={
    accountId:accountId,
    userId:userId,
    email:b.email,
    emaillc:emaillc,
    password:hPass,
    active:false,
    code:code,
  }
  cl(set)
  sendCodeEmail(b.email,code)
  g.users.updateOne(filter,{$set:set},{upsert:true})
}

/*************** WebSocket *********************/

var sendMB=(mbArr)=>{
//   cl("send mb")
//   cl(mbArr)
  if(webSockets.length){
    cl(mbArr.length)
    webSockets[webSockets.length-1].ws.send(JSON.stringify(mbArr))
  }
}

var ws=require('ws')
var mbWS
var webSockets=[]

// var cRest

var testWs=(msgObj,ws)=>{
  cl("test Ws")
  msgObj.resp={msg:"this is it"}
  msgObj.cmd="testCb"
  wsSend(ws,msgObj)
}

var doMonitor=async(msgObj,ws)=>{
  switch(msgObj.cmd){
    case "getMonitorId":
      msgObj.monitorId=g.config.monitorId
      break
    case "getSerial":
      cl("get serial")
      msgObj.ports=(await SerialPort.list()).filter(s=>{return s.productId})
      break
  }
  wsSend(ws,msgObj)
}

var makeUserSynopsis=async(m,user)=>{
  let userArr=[]
  cl(Object.keys(user.profile))
  Object.keys(user.profile).forEach(k=>{
    switch(k){
      case "identity":
      case "skills":
      case "goals":
      case "vision":
        let tab=user.profile[k]
        cl(Object.keys(tab))
        Object.keys(tab).forEach(t=>{
          userArr.push(tab[t])
        })
        break
      default:
        break
    }
  })
  let userDesc=userArr.join("\n\n")
//   cl(userDesc)
  let prompt=`Summarize in 200 words the following description of a job applicant in terms that would be most helpful to an employer:\n\n${userDesc}`
  m.resp={ret: "this is it"}
  user.profile.synopsis=await utils.basicOpenAi(prompt)
//   cl(user.synopsis)
//   cl(user.userId)
  let query={userId:user.userId}
  let upd={$set:user}
//   cl(query)
//   cl(upd)
//   await g.users.updateOne({userId:user.userId},{$set:{synopsis:user.synopsis}})
  await g.users.updateOne(query,upd)
//   cl("done")
}

var makeJobTitles=async(m)=>{
//   cl(m)
//   cl(m.body)
//   cl(m.session)
//   cl(m.session.userId)
  let user=await g.users.findOne({userId:m.session.userId})
  cl(user)
  if(!user.profile.synopsis){
    await makeUserSynopsis(m,user)
  }
  cl(Object.keys(user.profile))
//   cl(user.synopsis)
//   cl(user)
  cl(user.profile.jobTitles)
  let jobTitles=(user.profile.jobTitles||[])
  .map(j=>{return j.t})
  .join("', '")
  cl(jobTitles)
  let prompt=`Create a list of the five job titles most appropriate for the person described below to apply for on Indeed, that are not already on this list: ${jobTitles}. Do not include any job titles that are on the list. Return the new job titles in a naked json array: \n\n${user.profile.synopsis}`
  cl(prompt)
  m.resp=await utils.basicOpenAi(prompt)
}

var makeUserProfile=(user,adv)=>{
  var addBasic=(key,name)=>{prof+=`${name||key}: ${u[key]}.\n`}
  var addList=(key,name)=>{prof+=`${name}: ${u[key].join(", ")}.\n`}
  var addSects=(key)=>{
    Object.keys(u[key]).forEach(k=>{
      prof+=`${k}:\n${u[key][k]}\n\n`
    })
  }
  let u=user
  let prof=""//`I am ${u.name}. These are my basics:\n`
  addBasic("age")
  addBasic("school","Education")
  addList("nTraits","Neutral Traits")
  addList("pTraits","Positive Traits")
  addList("interests","Interests")
  if(adv){
    addBasic("name")
    addBasic("phone")
    addBasic("street1")
    addBasic("street2")
    addBasic("city")
    addBasic("state")
    addBasic("zip")
    addBasic("country")
    addBasic("email")
    addBasic("instagram")
    addBasic("facebook")
    addBasic("instagram")
    addBasic("youtube")
    prof+="\nThis is who I am\n"
    addSects("identity")
    prof+="\nThis is what I do\n"
    addSects("skills")
    prof+="\nThis is what I want to do\n"
    addSects("goals")
    prof+="\nThis is what I want to become:\n"
    addSects("vision")
      cl(prof)
  }
  return prof
}

var sectIds={
  identity:
  [
    {v:"self",t:"Basic Info"},
    {v:"work",t:"Professional Background"},
    {v:"school",t:"Education / Training"},
    {v:"skills",t:"Core Skills and Strengths"},
    {v:"style",t:"Work Style / Personality Traits"},
    {v:"values",t:"Philosophy or Values"},
  ],
  skills:
  [
    {v:"work",t:"Current Work"},
    {v:"services",t:"Offerings / Services"},
    {v:"tools",t:"Tools and Platforms"},
    {v:"clients",t:"Clients or Audiences"},
    {v:"style",t:"Style or Approach"},
  ],
  goals:
  [
    {v:"work",t:"Ideal Work Type"},
    {v:"field",t:"Preferred Industries or Fields"},
    {v:"culture",t:"Work Environment & Culture"},
    {v:"income",t:"Income & Value Goals"},
    {v:"dealBreakers",t:"Dealbreakers & Must-Haves"},
  ],
  vision:
  [
    {v:"self",t:"Future Self Vision"},
    {v:"learn",t:"New Skills & Capabilities"},
    {v:"roles",t:"Roles You Aspire To"},
    {v:"legacy",t:"Legacy or Impact Goals"},
    {v:"changes",t:"Internal Shifts"},
  ],
}

var makePromptsPrompt=(sects,prof)=>{

  let prompt=`For each section below, generate a  writing prompt appropriate for the UserProfile that gives questions and advice to the user to help them write a response, and return it as a naked json array, with "section", "prompt" and "advice" fields.

<sections>
${sects}
</sections>

<UserProfile>
${prof}
</UserProfile>
`
  return prompt
}

var makePrompts=async(m)=>{
  let user=await g.users.findOne({userId:m.session.userId})
//   cl(user)

  let prof=makeUserProfile(user.profile,false)
  let keys=Object.keys(sectIds)
  user.profile.prompts={}// erase current prompts
  for(let i=0;i<keys.length;i++){
    let k=keys[i]
    let sects=sectIds[k].map(s=>{return s.t}).join("\n")
//     cl(sects)
    let prompt=makePromptsPrompt(sects,prof)
//     cl(prompt)
    let resp=await utils.basicOpenAi(prompt)
    let resp2=JSON.parse(resp)
//     cl(resp2)
    let sect={}
    sectIds[k].forEach((s,i)=>{
      sect[s.v]=resp2[i].prompt+" "+resp2[i].advice
    })
//     cl(sect)
    user.profile.prompts[k]=sect
  }
  await g.users.updateOne({userId:user.userId},{$set:user})
//   cl(user)
}

// var makePrompts=async(m)=>{
//   cl("make prompts")
//   let user=await g.users.findOne({userId:m.session.userId})
//   let prompt=makePromptsPrompt(user.profile)
//   cl(prompt)
//   m.resp=await utils.basicOpenAi(prompt)
// //   cl(m.resp)
//
// }

var retrieveContacts=async(m)=>{
  cl("retrieve Contacts")
  cl(m.session)
  cl(m.body)
  let b=m.body
  switch(m.body.cmd){
    case "getImpNames":
      return await parseVcf(m.session.userId,b.fileName,true)
      break
    default:
      cl(`unknown: ${m.body.cmd}`)
      break

  }
}

var procContact=async(userId,contact)=>{
  let keys=Object.keys(contact)
  let cont={id:await utils.createRandomString(8),userId:userId}
  keys.forEach(k=>{
    switch(k){
      case "adr":
        cont.addr=contact[k]
        break
      case "addrH":
        cont.addrH=contact[k]
        break
      case "addrPW":
        cont.addrW=contact[k]
        cont.addrP="work"
        break;
      case "addrPXO":
        cont.addrX=contact[k]
        cont.addrP="x"
        break;
      case "addrW":
        cont.addrW=contact[k]
        break;
      case "email":
        cont.email=contact[k]
        break;
      case "emailH":
        cont.emailH=contact[k]
        break;
      case "emailP":
        cont.email=contact[k]
        cont.emailP="email"
        break;
      case "emailPH":
        cont.emailH=contact[k]
        cont.emailP="home"
        break;
      case "emailPW":
        cont.emailW=contact[k]
        cont.emailP="work"
        break;
      case "emailW":
        cont.emailW=contact[k]
        break;
      case "fn":
        cont.fn=contact[k]
        break;
      case "n":
        cont.n=contact[k]
        break;
      case "note":
        cont.note=contact[k]
        break;
      case "org":
        cont.org=contact[k]
        break;
      case "tel":
        cont.tel=contact[k]
        break;
      case "telC":
        cont.telC=contact[k]
        break;
      case "telCP":
        cont.telC=contact[k]
        cont.telP="cell"
        break;
      case "telH":
        cont.telH=contact[k]
        break;
      case "telHF":
        cont.telHF=contact[k]
        break;
      case "telHP":
        cont.telH=contact[k]
        cont.telP="home"
        break;
      case "telP":
        cont.tel=contact[k]
        cont.telP="tel"
        break;
      case "telV":
        cont.tel=contact[k]
        break;
      case "telW":
        cont.telW=contact[k]
        break;
      case "telWF":
        cont.telWF=contact[k]
        break;
      case "telWP":
        cont.telW=contact[k]
        cont.telP="work"
        break;
      case "telXM":
        cont.telC=contact[k]
        break;
      case "telXME":
        cont.telC=contact[k]
        break;
      case "telXMS":
        cont.telC=contact[k]
        break;
      case "telWA":
        cont.telWA=contact[k]
        break;
      case "title":
        cont.title=contact[k]
        break;
      case "url":
        cont.url=contact[k]
        break;
      case "version":
        cont.version=contact[k]
        break;
      case "xAndroidC":
        cont.android=contact[k]
        break;
      case "xSip":
        cont.sip=contact[k]
        break;
      default:
        break
    }
  })
  return cont
}

var testVcfImport=async()=>{
  cl("test vcf import")
  userId="3Ju3eeEZ"
  fileName="contacts.vcf"
  let contacts=await parseVcf(userId,fileName,false)
  cl(contacts.length)
  let contacts0=[]
  for(let i=0;i<contacts.length;i++){
    contacts0.push(await procContact(userId,contacts[i]))
  }
  await g.contacts.insertMany(contacts0)
//   cl(contacts[200])
//   let cont=await procContact(arr,contacts[200])
//   cl(cont)

}

var contacts=async(m,ws)=>{
//   cl(m)
  let b=m.body
  cl(b)
  switch(m.method){
    case "create":
      break
    case "retrieve":
      if(b.contactId){
        m.resp=await g.contacts.findOne({userId:m.session.userId,id:b.contactId})


      }else{
        let contacts=await utils.findPromise(g.contacts,{userId:m.session.userId})
        cl(contacts.length)
        if(b.namesOnly){contacts=contacts.map(c=>{
          return {id:c.id,n:c.n}})}
        m.resp=contacts
      }
//       m.resp=await retrieveContacts(m)
//       cl(m.resp)
      break
    case "update":
      cl(b)
      g.contacts.updateOne({userId:m.session.userId,id:b.contactId},
        {$set:b.ci})
      break
    case "delete":
      break
    default:
      break
  }
//   cl(m)
  wsSend(ws,m)
}

var events=async(m,ws)=>{
//   cl(m)
  let b=m.body
  cl(b)
  switch(m.method){
    case "create":
      break
    case "retrieve":
      let events=await utils.findPromise(g.events,{userId:m.session.userId,
        date:{$gte:b.from,$lt:b.to}
      })
      m.resp=m.resp={ok:true,data:events}
      cl(m.resp)
      break
    case "update":
      g.events.updateOne({userId:m.session.userId,id:b.event.id},
        {$set:b.event},{upsert:true})
      break
    case "delete":
      g.events.deleteOne({userId:m.session.userId,id:b.event.id})
      break
    default:
      break
  }
//   cl(m)
  wsSend(ws,m)
}

var users=async(m,ws)=>{
//   cl(m)
  let b=m.body
  cl(b)
  switch(m.method){
    case "create":
      switch(b.cmd){
        case "makeJobTitles":
          await makeJobTitles(m)
          break
        case "makePrompts":
          await makePrompts(m)
          break
        default:
          break
      }
      break
    case "retrieve":
//       let user=await g.users.findOne({userId:m.session.userId})
      let user=await g.users.findOne({userId:m.session.userId})
//       cl(user)
      m.resp={ok:true,user:user}
      break
    case "update":
      cl(m.session.userId)
      cl(b.profile.synopsis)
//       b.profile.synopsis2="what"
      await g.users.updateOne({userId:m.session.userId},{
        $set:{profile:b.profile}},{upsert:true})
      delete b.profile
      m.resp={ok:true}
      break
//       cl(m)
    case "delete":
      break
    default:
      break
  }
//   cl(m)
  wsSend(ws,m)
}

var brands=async(m,ws)=>{
  cl(m)
  switch(m.method){
    case "create":
      break
    case "retrieve":
      let query={userId:m.session.userId}
      let brands=await utils.findPromise(g.brands,query)
      cl(brands.length)
      m.resp={ok:true,brands:brands}
      break
    case "update":
      let b=m.body
//       cl(b)
      cl(m.session.userId)
      cl(b.brand.id)
      await g.brands.updateOne({userId:m.session.userId,id:b.brand.id},
        {$set:b.brand},{upsert:true})
      delete b.profile
      m.resp={ok:true}
      break
//       cl(m)
    case "delete":
      break
    default:
      break
  }
}

var makeCovLetterPrompt=(user,letter,doc)=>{
  let p=user.profile
  let docName=(doc=="resume")?"Resume":"Letter"
  let userInfo=`Name: ${p.name},
Address:
Street 1: ${p.street1},
Street 2: ${p.street2||""},
City: ${p.city},
State: ${p.state},
Country: ${p.country},
Phone: ${p.phone},
Email: ${p.email},
`
  if(doc!="resume"){
    userInfo+=`Instagram: ${p.instagram},
Facebook: ${p.facebook},
TikTok: ${p.tiktok},
YouTube: ${p.youtube},
`
  }
  return `I want you to format this ${docName} with a letterhead. The letterhead must be small. The whole document should have no background color. Return the document as stylized html.
<UserInfo>
${userInfo}
</UserInfo>
<Date>
${new Date()}
</Date>
<${docName}>
${letter}
</${docName}>
`
}

var getPdfJpgs=async(path)=>{
  let parts=path.split("/")
  let fileName=parts.slice(-1)[0]
  path=parts.slice(0,-1).join("/")
  let files=await utils.readDirPromise(path)
  return files.filter(f=>{
    return ((f.indexOf(fileName)>=0)&&(f.indexOf("jpg")>=0))})
}

var erasePdfJpgs=async(path)=>{
  cl(path)
  let jpgs=await getPdfJpgs(path)
  path=path.split("/").slice(0,-1).join("/")
  for(let i=0;i<jpgs.length;i++){
    await utils.unlinkPromise(`${path}/${jpgs[i]}`)}
  cl(jpgs)
}

var makePdf=async(m)=>{
  cl("makePdf")
  let b=m.body
//   cl(m)
  let userId=m.session.userId
  let gig=await g.gigs.findOne({id:b.id})
  let user=await g.users.findOne({userId:userId})
  let doc=b.doc
  let style=gig[`${doc}_style`]
  let docStyle=`${doc}_${style||"Formal"}`
  let fileName=`${docStyle}_${gig.id}`
  let letter=gig[docStyle]
//   cl(letter)
  let prompt=makeCovLetterPrompt(user,letter,doc)
  let dir0=`/usr/rmg/files`
  await utils.checkDirPromise(dir0,userId)
  await utils.checkDirPromise(dir0,`${userId}/pdf`)
  let path=`${dir0}/${userId}/pdf/${fileName}`
  cl(prompt)
  let htmlLetter=await utils.basicOpenAi(prompt)
  await utils.writeFilePromise(`${path}.html`,htmlLetter)
  // weasyprint covlet.html covlet.pdf
  // pdftoppm -jpeg -jpegopt quality=100 -r 300 covlet.pdf images/pg
  let line=`weasyprint ${path}.html ${path}.pdf`
//   cl(line)
  await utils.execProm(line)
  await erasePdfJpgs(path)
  line=`pdftoppm -jpeg -jpegopt quality=100 -r 300 ${path}.pdf ${path}`
//   cl(line)
  await utils.execProm(line)
  let jpgs=await getPdfJpgs(path)
//   cl(jpgs)
//   let num=jpgs.length
//   cl(num)
  m.resp={pdfPages:(await getPdfJpgs(path)).length}
}

var emailPdf=async(m)=>{
  cl("email pdf")
  let b=m.body
  let userId=m.session.userId
  let gig=await g.gigs.findOne({id:b.id})
  let user=await g.users.findOne({userId:userId})
  let doc=b.doc
  let style=gig[`${doc}_style`]
  let docStyle=`${doc}_${style}`
  let fileName=`${docStyle}_${gig.id}`
  let letter=gig[docStyle]
  let url=`https://sidehsl.com/files/${userId}/pdf/${docStyle}.pdf`
  let text=`Greetings,
This is a pdf for your Cover Letter to ${gig.indeed.company}. You can download it here:
${url}.

The GigTo.Live Team.
`
  let html=`<p>Greetings,<br/>
This is a pdf for your Cover Letter to ${gig.indeed.company}. You can download it here:<br/>
<a href="${url}">Download Cover Letter</a>.<br/><br/>

The GigTo.Live Team.</p>`
  let email={
    from: "GigTo.Live <info@GigTo.Live>",
    to: user.email,
    subject: `GigTo.Live Cover Letter for ${gig.indeed.company}`,
    text: text,
    html: html,
  }
  cl(email)
  utils.sendEmail(email)
// https://sidehsl.com/files/3Ju3eeEZ/pdf/covLetter_Amped.pdf
//   let prompt=makeCovLetterPrompt(user,letter)
//   let path=`/usr/rmg/files/${userId}/pdf/${fileName}`
}

var gigs=async(m,ws)=>{
//   cl(m)
  let b=m.body
  switch(m.method){
    case "create":
      switch(b.cmd){
        case "makePdf":
          await makePdf(m)
          break
        case "emailPdf":
          await emailPdf(m)
          break
        default:
          break
      }
      break
    case "retrieve":
      let query={userId:m.session.userId}
      let gigs=await utils.findPromise(g.gigs,query)
      cl(gigs.length)
      m.resp={ok:true,gigs:gigs}
      break
    case "update":
//       cl(b)
      cl(b.gig.id)
      await g.gigs.updateOne({id:b.gig.id},{$set:b.gig},{upsert:true})
      m.resp={ok:true}
      break
//       cl(m)
    case "delete":
      break
    default:
      break
  }
}

var docs=async(m,ws)=>{
//   cl(m)
  let b=m.body
  let d=b.data
//   cl(b)
  switch(m.method){
    case "create":
//       await g.docs.insertOne()
      break
    case "retrieve":
      let query={userId:m.session.userId}
      let docs=await utils.findPromise(g.docs,query)
      cl(docs.length)
      m.resp={ok:true,data:docs}
      break
    case "update":
      d.userId=m.session.userId
//       delete b.sessionId
      cl(d)
      await g.docs.updateOne({id:d.id},{$set:d},{upsert:true})
      m.resp={result:"OK"}
      break
    case "delete":
      break
    default:
      break
  }
}

var makeGigIdUnique=async(gigs,id)=>{
  let isDup=false
  do{
    isDup=false
    gigs.forEach(g=>{if(g.id==id){isDup=true}})
    if(isDup){
      let len=id.length
      if(len>10){len=10}
      let num=id.substring(len-1,len)// get last char
      if(isNaN(num)){num=0}// convert to number
      id=id.substring(0,len-1)+(num+1).toString()// inc and replace
      await utils.delayPromise(1000)
    }
  }while(isDup)
  return id
}

var makeGigId=async (gigs,name)=>{
//   let name=gig.indeed.company
  if(!name){return "none"}
  let prompt=`Create a human-readable abbreviation for the company name ${name}, 10 letters or less, and return just that 10 letter response.`
  let resp=await utils.basicOpenAi(prompt)
  resp=resp.replace(/[^a-zA-Z0-9]/g, '').substring(0,10)
  let id=await makeGigIdUnique(gigs,resp)
  return id
}

// var putDefIds=(gigs)=>{
//   gigs.forEach(g=>{g.id=g.indeed.id})
// }

var testGigIds=async()=>{
  let gigs=await utils.findPromise(g.gigs,{})
//   putDefIds(gigs)
  for(let i=1;i<gigs.length;i++){
    let id=await makeGigId(gigs,gig.indeed.company)
    await g.gigs.updateOne({id:gigs[i].id},{$set:{id:id}})
  }
//   await makeGigId(gigs,gigs[0])
  cl(gigs.length)
}

var checkSessionId=async(sessionId)=>{
  let session=g.sessionIdToAccount[sessionId]
  if(!session){
    session=await g.sessions.findOne({sessionId:sessionId})
    g.sessionIdToAccount[sessionId]=session
  }
  return session
}

var wsOnMessage=async(m, ws)=>{
  let cmds={
    "/o/sendCode": sendCode,
    "/o/login": login,
    "/s/openai": openai,
    "/o/activate": activate,
    "/s/testWs": testWs,
    "/o/monitor": doMonitor,
    "/s/users":users,
    "/s/contacts":contacts,
    "/s/events":events,
    "/s/brands":brands,
    "/s/gigs":gigs,
    "/s/docs":docs,
    "/s/indeed":indeed,
    "/s/web":web,
  };
  let msgObj=JSON.parse(m);
//   cl(msgObj.uri)
  cl(`${msgObj.method} Msg to ${msgObj.uri}`)
//   cl(msgObj)
  let b=msgObj.body
  let session=await checkSessionId(b.sessionId)
//   cl(session)
  if((msgObj.uri.substring(0,3)=="/s/")&&!session){
    cl("No Session Id")
    m.resp={res:"noSessionId"}
  }else{
    msgObj.session=session
    if(cmds[msgObj.uri]){
      await cmds[msgObj.uri](msgObj, ws);
    }else{
      cl(`Unrecognized command: ${msgObj.uri}`)
      m.resp={res:"unRecognizedCommand"}
    }
  }

//   m.resp=
//   return resp
// cl("send")
// cl(msgObj)
  wsSend(ws,msgObj)
}

var wsOnClose=(r, ws)=>{
  cl("on close");
  g.ws=null
}

var wsOnError=(r, ws)=>{
  cl("on error");
}


var wsOnConnect = (ws)=>{// when a new client connects
  cl("onConnect")
  ws.on('message', (m)=>wsOnMessage(m, ws));
  ws.on('close', (r)=>wsOnClose(r, ws))
  ws.on('error', (r)=>wsOnError(r, ws))
  g.ws=ws
  let socketId=webSockets.length
  webSockets.push({ws: ws})
  ws.socketId = socketId;
}

var openWebSocket=(port,connect)=>{
  cl("Open WebSocket Port "+port)
  return new Promise((r,e)=>{
    var onConnect=(ws)=>{
      cl("on connect")
      connect(ws)
      r(ws)
    }
    mbWS=new ws.Server({port:port})
    mbWS.on('connection',onConnect)
    cl("listening")
  })
}

var openSecureWebSocket=(port,connect)=>{
  let wsUrl="sidehsl.com"
    let cert=fs.readFileSync('/etc/nginx/certs/SideHsl/fullchain1.pem')
    let key=fs.readFileSync('/etc/nginx/certs/SideHsl/privkey1.pem')
    let opts={
      cert:cert,//fs.readFileSync('./src/pems/fullchain1.pem'),
      key:key,//fs.readFileSync('./src/pems/privkey1.pem'),
    }
    return new Promise((res, rej)=>{
      let server = https.createServer(opts);
//       cl("got server")
      server.on("error",e=>{cl(e)})
      let wss = new ws.Server({ server: server });
      cl(wsUrl)
      server.listen(port, l=>{
        let ws2 = new ws(`wss://${wsUrl}:${port}`,{rejectUnauthorized: true})
      });
      wss.on('connection', websock=>{
//         cl(`connect on ${port}`)
        connect(websock);
        res(websock);
      });
    });

}

var mbInfo={
  queue:[],
  inUse:false,
}

let c={
  MbCmdReadHolding: 3,
  MbCmdWriteHolding: 6,
  MbCmdDiagnostics: 8,
  MbCmdWriteMultHolding: 16,

  MbDiagnosticsGetUniqueId: 0x22,
  MbDiagnosticsSetAddressByUniqueId: 0x25,
  MbDiagnosticsEnableSetAddressByUniqueId: 0x26,
  MbDiagnosticsUseAddressByUniqueId: 0x27,
  MbDiagnosticsSwCalibrationOff: 0x50,
  MbDiagnosticsSwCalibrationOffDone: 0x51,
  MbDiagnosticsSwCalibrationAuto: 0x52,
  MbDiagnosticsSwCalibrationAutoDone: 0x53,

  MBDiagnosticsEnableCode:0xbd8e,

  AnalogOut:99,
  DiscreteWriteReg:199,
  SwPosition:209,
  RelayState:210,
  DigitalInput:211,
  Temperature:299,
  MultiReadReg:399,
  Calibration:431,
  SwCalValues:509,

  boardType4R4A:14,
}

var crc16=(buffer)=>{
  var crc = 0xFFFF;
  var odd;
  for (var i = 0; i < buffer.length; i++) {
    crc = crc ^ buffer[i];
    for (var j = 0; j < 8; j++) {
      odd = crc & 0x0001;
      crc = crc >> 1;
      if (odd) {
          crc = crc ^ 0xA001;
      }
    }
  }
  return crc;
};

var getTime=()=>{
  return (new Date()).getTime() / 1000
}

var addCors = (req, res)=>{
  cl("addCors")
//   console.log(req)
  g.addCorsHeaders(res);
  res.status(200).send("ok");
}

var serverInfo=(req,res)=>{
  cl("server info")
  res.status(200).send("ok");
}

var spOnOpen=(cb,path)=>{
  cl(`Opened ${path}`)
  g.spOpen=true
  clearTimeout(g.spTo)
  cb(true)
}

var spOnClose=()=>{
  cl("close")
  g.spOpen=false
}

var spErr=(err)=>{
  if(err){cl(err.message)}

}

var readMbMsgO=(msg)=>{// -1: short, 0: bad crc, 1: ok
  let buf=msg.iBuf
  let cmd=buf[1]
  var crcLoc,crc,mbCrc
  switch(cmd){
    case c.MbCmdReadHolding:
//       cl("hold")
      crcLoc=buf[2]+3
      if(buf.length<(crcLoc+2))return -1// missing data
      crc=crc16(buf.slice(0,crcLoc))
      mbCrc=(buf[crcLoc+1]<<8)|buf[crcLoc]
//       cl([crc,mbCrc])
      return(crc==mbCrc)?1:0
    case c.MbCmdWriteHolding:
    case c.MbCmdWriteMultHolding:
      crcLoc=6
      if(buf.length<(crcLoc+2))return -1// missing data
      crc=crc16(buf.slice(0,crcLoc))
      mbCrc=(buf[crcLoc+1]<<8)|buf[crcLoc]
      return(crc==mbCrc)?1:0
    default:
      return 0
  }
}

var checkMasterMsg=(buf)=>{

}

var checkSlaveMsg=(buf)=>{
  let cmd=buf[1]
  switch(cmd){
    case c.MbCmdReadHolding:
      crcLoc=buf[2]+3
      if(buf.length<(crcLoc+2))return -1// missing data
      crc=crc16(buf.slice(0,crcLoc))
      mbCrc=(buf[crcLoc+1]<<8)|buf[crcLoc]
      return(crc==mbCrc)?1:0
    case c.MbCmdWriteHolding:
    case c.MbCmdWriteMultHolding:
      crcLoc=6
      if(buf.length<(crcLoc+2))return -1// missing data
      crc=crc16(buf.slice(0,crcLoc))
      mbCrc=(buf[crcLoc+1]<<8)|buf[crcLoc]
      return(crc==mbCrc)?1:0
    default:
      return 0
  }
}

var checkValidMbMsg=()=>{// return length of msg, -1 if short
// addr, cmd, d(2) d(2)
// returns length of valid msg, 0 bad crc, -1 short
  var checkCrc=(len)=>{
    if(serBufLen>=len){
      let crcS=(serBuf[len-1]<<8)|serBuf[len-2]
      let crcC=crc16(serBuf.slice(0,len-2))
      return (crcS==crcC)?len:0
    }
    return -1
  }

  let serBufLen=serBuf.length
  if(serBufLen<10){return -1}
  let len=-1
  if(serBufLen>=8){//m1, m2, m3, m4, m5, m6, s5, s6, s15, s16
    len=checkCrc(8)
  }
  if((len<=0)&&(serBufLen>=10)){//m15, m16
    len=checkCrc(9+serBuf[6])
  }
  if((len<=0)&&(serBufLen>=6)){//s1, s2, s3, s4
    len=checkCrc(5+serBuf[2])
  }
  return len
}

var procMbMsg=(buf)=>{
  msg={cmd:"mb",buf:buf}
  if(g.ws){wsSend(g.ws,msg)}

}

var readMbMsg=()=>{// -1 short, 0 bad crc, 1 ok
  var len
  let gotValid=0
  do{// process valid messages
    len=checkValidMbMsg(serBuf)
    if(len<0){return}// need data
    if(len>0){
      procMbMsg(serBuf.slice(0,len))// handle valid msg
      serBuf=serBuf.slice(len)
      gotValid=1
    }
  }while(len>0)
  if(gotValid){return}
  cl(`skip cmd ${serBuf[1]}`)
  cl(serBuf)
  for(let i=2;i<serBuf.length;i++){//skip to next cmd
    let cmd=serBuf[i]
    if((cmd>0)&&(cmd<=16)){
      serBuf.slice(i-1)// remove bad data
      break
    }
  }
  return 0
}

// var lastData=0;
var serBuf=Buffer.allocUnsafe(0)
var nullBuf=Buffer.allocUnsafe(0)
var msgs=[]


var handleSerialData=(data=>{
//   if(serBuf.length>100){serBuf=serBuf.slice(-100)}
  serBuf=Buffer.concat([serBuf,data])
  readMbMsg()
})

var initSerialPort=async()=>{
//     let ports = ["COM1","COM2","/dev/ttyUSB1","/dev/ttyUSB0"]
  if(g.spOpen){return true}
  let comm=(await SerialPort.list()).filter(
    p=>{return p.serialNumber=="AQ00K4XJ"})[0]
  return new Promise(async(r,e)=>{
      try{
        g.sp=await new SerialPort({
          path:comm.path,
          baudRate:19200,
          autoOpen:false,//true,
        })
        g.sp.open(spErr)
        g.sp.on("open",x=>{spOnOpen(r,comm.path)})
        g.sp.on("close",x=>spOnClose(r))
        g.sp.on("data",handleSerialData)
     await delay(100)
      }catch{}
  })
}

var initExpress=async()=>{
//   cl("init Express")
  g.app=await express()
  g.app.listen(g.port,null)
  g.app.use(bodyParser.text({type:"text/*"}))
  g.app.options('/*', addCors)
  g.app.get('/usa/serverInfo', serverInfo);// has to come before *
}



var openMongo=async ()=>{
  g.db=await utils.openMongoDB()
  g.accounts = utils.openMongoColl(g.db, 'accounts');
  g.users = utils.openMongoColl(g.db, 'users');
  g.contacts = utils.openMongoColl(g.db, 'contacts');
  g.events= utils.openMongoColl(g.db, 'events');
  g.sessions = utils.openMongoColl(g.db, 'sessions');
  g.brands = utils.openMongoColl(g.db, 'brands');
  g.gigs = utils.openMongoColl(g.db, 'gigs');
  g.docs = utils.openMongoColl(g.db, 'docs');
//   g.devices = utils.openMongoColl(g.db, 'devices');
//   g.registers = utils.openMongoColl(g.db, 'registers');
//   g.busses = utils.openMongoColl(g.db, 'busses');
//   g.instDevs = utils.openMongoColl(g.db, 'instDevs');
//   g.monitors = utils.openMongoColl(g.db, 'monitors');
}

var loadSaveConfig=async(doSave)=>{
  let path="./localConfig"
  if(doSave){
    await utils.writeFilePromise(path,JSON.stringify(g.config))
  }
  let data=await utils.readFilePromise(path)
  if(!data){
    g.config={monitorId:await utils.createRandomString(8)}
    loadSaveConfig(true)
  }else{
    g.config=JSON.parse(data)
  }
//   cl(data)
}

var indeedCB={}

var sendIndeed=(m,ws)=>{
  return new Promise(async(r,e)=>{
    let b=m.body
    let host="api.apify.com"
    let path=`/v2/acts/misceres~indeed-scraper/runs`
    let obj={
      position:b.position,// "web developer",
      country: "US",
      location:b.location,// "San Francisco",
      maxItems:b.maxItems,// 5,
      maxConcurrency: 5,
      saveOnlyUniqueItems: true,
      parseCompanyDetails: false,
    }
    let headers={
      "Content-Type":"application/json",
      "Authorization": `Bearer ${config.apiFyKey}`,
    }
    let body=JSON.stringify(obj)
    cl("apify sending")
    let res=await utils.sendHttpPostHeaders(
      host,path,body,headers,"POST")
//     cl(res)
//     cl(res.data.defaultDatasetId)
//     cl(m.sesh)
//     if(!indeedCB[m.sesh]){indeedCB[m.sesh]={}}
//     indeedCB[m.sesh][res.data.defaultDatasetId]=r
    indeedCB[res.data.defaultDatasetId]={userId:m.session.userId,m:m,r:r}
//     cl(indeedCB)
  })
}

var exp

var addCors = (req, res)=>{
  cl("addCors")
//   console.log(req)
  utils.addCorsHeaders(res);
  res.status(200).send("ok");
}

var getIndeedIds=async(userId)=>{
  let fields={id:true,_id:false}
  let query={userId:userId}
  let ids0=await utils.findPromise(g.gigs,query,fields)
  return ids0.map(id=>{return id.id})
}

var getIndeedDataset=async(ds)=>{
    let host="api.apify.com"
    let apiKey=config.apiFyKey
    let path=`/v2/datasets/${ds}/items?token=${apiKey}`
    let headers={
      "Content-Type":"application/json",
      "Authorization": `Bearer ${config.apiFyKey}`,
    }
    let method="GET"
    let res=await utils.sendHttpPostHeaders(
      host,path,"",headers,method)
//     cl(res)
    return res
//     let obj=JSON.parse(res)
//     cl(obj)

}

var apify=async(req, res)=>{// callback when data ready
  let b=req.body
  cl("apify callback")
  cl(b)
//   cl(b.resource.defaultDatasetId)
//   cl(indeedCB)
//   indeedCB[b.resource.defaultDatasetId]
//   let obj=JSON.parse(b)
  icb=indeedCB[b.resource.defaultDatasetId]
  let gigs=utils.findPromise(g.gigs,{userId:icb.userId})
  if(icb){
    cl("apify get data")
    let items=await getIndeedDataset(b.resource.defaultDatasetId)
    let ids=await getIndeedIds(icb.userId)
//     cl(ids)
    await g.gigs.updateMany({userId:icb.userId},{$set:{isNew:false}})
//     data=null
    let indUpdates=[]
    for(let i=0;i<items.length;i++){
      let it=items[i]
      if(it.company){
        let name=`${it.company} - ${it.positionName}`
        let query={
          userId:icb.userId,
          name:name,
        }
        let upd={
          userId:icb.userId,
          id:await makeGigId(gigs,name),//it.id,
          isNew:!ids.includes(it.id),
          name:name,
          indeed:it,
        }
        gigs.push(upd)
        indUpdates.push(
          { updateOne:
            {
              filter: query,
              update: {$set: upd},
              upsert: true,
            },
          })
      }
    }
//     items.forEach(it=>{
//     })
    if(indUpdates.length){await g.gigs.bulkWrite(indUpdates)}
    let ret=items[0].error||"ok"
    icb.m.resp={result:ret}
    indeedCB[b.resource.defaultDatasetId].r()
    delete indeedCB[b.resource.defaultDatasetId]
  }
  return res.status(200).send("OK");
}

var parseVcf=async(userId,fileName,names)=>{
  if(!userId||!fileName){return[]}
//   cl([userId,fileName,names])
//   return
  var procEnc=(c,str0)=>{
    let pos=0
    let ret=""
    while(pos<str0.length-2){
      while(str0[pos]==";"){ret+="\n";pos++}
      let str1=str0.substring(pos+1,pos+3)
//       if(c.n=="Progress;Mountaineer;;;"){cl(str1)}
//       cl(str1)
      pos+=3
      val=parseInt(str1,16)
//       cl(val)
      ret+=String.fromCharCode(val)
//       cl(ret)
    }
    return ret
  }
//   path="/usr/rmg/files/3Ju3eeEZ/vcf/contacts.vcf"
  path=`/usr/rmg/files/${userId}/vcf/${fileName}`
  let data=await utils.readFilePromise(path)
  if(!data){return []}
//   cl(data.length)
  let str=data.toString()
  str=str.replaceAll("\r","")

  let lines=str.split("\n")
//   cl(lines.slice(0,10))
//   cl(data.toString().substring(0,24))
//   cl(lines[0])
//   cl(lines.length)
  let contacts=[]
  for(let i=0;i<lines.length;i++){
    let l=lines[i]
    let fields=l.split(":")
//     cl(fields[0])
    var c
    switch(fields[0]){
      case "BEGIN":
        c={}
        break
      case "VERSION":
        c.version=fields[1]
        break
      case "N":
        c.n=fields[1]
        break
      case "ADR;HOME":
        c.addrH=fields[1]
        break
      case "EMAIL;PREF;HOME":
        c.emailPH=fields[1]
        break
      case "TEL;PREF":
        c.telP=fields[1]
        break
      case "TEL;":
        c.tel=fields[1]
        break
      case "FN":
        c.fn=fields[1]
        break
      case "URL":
        c.url=fields[1]
        break
      case "TEL;HOME;PREF":
        c.telHP=fields[1]
        break
      case "TEL;X-MobileS":
        c.telXMS=fields[1]
        break
      case "TEL;WORK;PREF":
        c.telWP=fields[1]
        break
      case "EMAIL;PREF;X-Z":
        c.emailP=fields[1]
        break
      case "TEL;X-MobileE":
        c.telXME=fields[1]
        break
      case "EMAIL":
        c.email=fields[1]
        break
      case "TEL;X-WhatsApp":
        c.telXWA=fields[1]
        break
      case "NOTE":
        c.note=fields[1]
        break
      case "ADR;WORK":
        c.addrW=fields[1]
        break
      case "TEL;VOICE":
        c.telV=fields[1]
        break
      case "TEL;HOME;FAX":
        c.telHF=fields[1]
        break
      case "TEL;PAGER":
        c.telP=fields[1]
        break
      case "TEL;X-Main":
        c.telXM=fields[1]
        break
      case "EMAIL;PREF;HOME":
        c.emailPH=fields[1]
        break
      case "EMAIL;PREF;WORK":
        c.emailPW=fields[1]
        break
      case "EMAIL;HOME":
        c.emailH=fields[1]
        break
      case "EMAIL;WORK":
        c.emailW=fields[1]
        break
      case "ORG":
        c.org=fields[1]
        break
      case "TITLE":
        c.title=fields[1]
        break
      case "TEL;HOME":
        c.telH=fields[1]
        break
      case "TEL;CELL":
        c.telC=fields[1]
        break
      case "TEL;WORK;FAX":
        c.telWF=fields[1]
        break
      case "TEL;CELL;PREF":
        c.telCP=fields[1]
        break
      case "TEL;WORK":
        c.telW=fields[1]
        break
      case "EMAIL;PREF":
        c.emailP=fields[1]
        break
      case "X-ANDROID-CUSTOM":
        c.xAndroidC=fields[1]
        break
      case "X-SIP":
        c.xSip=fields[1]
        break
      case "ADR;PREF;WORK":
        c.addrPW=fields[1]
        break
      case "ADR;X-OTHER":
        c.addrPXO=fields[1]
        break

      case "PHOTO;ENCODING=BASE64;JPEG":
        do{// skip
          l=lines[++i]
        }while(l.indexOf(":")<0)
        i--
//         return
        break
      case "ADR;WORK;ENCODING=QUOTED-PRINTABLE":
      case "ADR;WORK;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE":
      case "ADR;HOME;ENCODING=QUOTED-PRINTABLE":
      case "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE":
      case "FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE":
      case "EMAIL;WORK;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE":
      case "NOTE;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE":
      case "NOTE;ENCODING=QUOTED-PRINTABLE":
//         if(c.n=="Progress;Mountaineer;;;"){cl(c.n)}
        let type=fields[0].split(";")[0]
//         if(c.n=="Progress;Mountaineer;;;"){cl(c.n)}
//         cl([c.n,type,fields[0]])
        let types={ADR:"adr",EMAIL:"email",NOTE:"note",n:"n",FN:"fn"}
        let str=""
        l=fields[1]
        let pos=fields[1].indexOf("=")
        l=fields[1].substring(pos)
        while(l.indexOf(":")<0){
//           if(c.n=="Progress;Mountaineer;;;"){cl(l)}
//           let addstr=procEnc(c,l)
//           if(c.n=="Progress;Mountaineer;;;"){cl(addstr)}
          str+=procEnc(c,l)
          l=lines[++i]
        }
//           if(c.n=="Progress;Mountaineer;;;"){cl(str)}
        i--
//         if(c.n=="Progress;Mountaineer;;;"){cl([types[type],str])}
        c[types[type]]=str
        break
      case "END":
        if(c.n=="Progress;Mountaineer;;;"){cl(c)}
        contacts.push(c)
        break
      default:
        cl(`Unknown id: ${l}`)
        break
    }
  }
  cl(contacts.length)
  if(names){
    let ns=contacts.map(c=>{return c.n})
//     cl(ns)
    return ns
  }else{
    return contacts
  }
}

var moveUpload=async(fileName,type,sessionId,origName)=>{
//   cl(fileName)
  let session=await g.sessions.findOne({sessionId:sessionId})
//   cl(session)
  let path=`/usr/rmg/files`
//   cl(path)
  await utils.checkDirPromise(path,session.userId)
  path+=`/${session.userId}`
  await utils.checkDirPromise(path,type)
  path+=`/${type}/${origName}`
//   cl(path)
  utils.renamePromise(fileName,path)
  return path
//   let newName=``
}

var logIt=async(req, res)=>{// callback when data ready
// var logIt=async(req,res)=>{
  let b=req.body
  cl(b)
  utils.addCorsHeaders(res);
  let f=await utils.openPromise("/opt/node/apps/rmg/rcl.txt","a")
  await utils.writePromise(f,Buffer.from(b+"\n"))
  await utils.closePromise(f)
//   cl("logit")
  res.status(200).send("ok");
}

var uploads=(req,res)=>{
  cl("uploads")
  utils.addCorsHeaders(res);
//   return res.status(200).send("OK");
  let images={}
  let form=new formidable.IncomingForm()
  form.parse(req)
  form.on('field', (key,value)=>{
    try{
      images[key]=value
    }catch{cl("caught exception")}
  })
  form.on('file', (key,value)=>{
    try{
      images[key]=value
    }catch{cl("caught exception")}
  })
  form.on('end', async e=>{
//     cl(images.file)
//     cl(images.type)
    let newFn=`${images.fileId}.${images.ext}`
//     cl(newFn)
//     cl(Object.keys(images))
//     cl(Object.keys(images))
//     cl(images.type)
//     cl(images.sessionId)
//     let id=images.id//await utils.createRandomString(16)
//     let file=images.file
//     cl(file)
// //     let ext=file.name.substr(file.name.lastIndexOf('.')+1)
// //     let dir=`${utils.filesDir}/images/backgrounds/uploads/${id[0]}/${id[1]}/${id[2]}`
// //     await promMkDir(dir)
//     let oldName=file.filepath
// //     let newName=`${dir}/${id.substr(3)}.${ext}`
//     cl(oldName)
    moveUpload(images.file.filepath,images.type,images.sessionId,newFn)
  })
  return res.status(200).send("OK");
}

var setRoutes = (r)=>{
  exp.options('/*', addCors);
//   exp.get('/apify', serverInfo);// has to come before *
  exp.post('/apify',apify);
  exp.post('/uploads',uploads);
  exp.get('/uploads',uploads);
  exp.get('/apify',apify);
  exp.post('/log',logIt)
}

var openExpress=async()=>{
  exp=await utils.openHttpsExpressServer(3203)
  exp.use(bodyParser.text({type:"text/*"}));// 20250113
  exp.use(bodyParser.json());
  setRoutes(exp);
}

// var tryReact=()=>{
//   return(
//     <One>
//     </One>
//   )
// }

var init=async()=>{
  await initExpress()
  openSecureWebSocket(3202,wsOnConnect)
  await openMongo()
//   let res=await g.users.findOne({})
  await loadSaveConfig(false)
  utils.doOpenAi()
  await openExpress()
//   await testGigIds()
//   await testVcfImport()
//   parseVcf()
//   utils.testOpenAi()
//   cl(res)
//   await initSerialPort()
//   utils.testMail()
}

init()

