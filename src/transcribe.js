var fs=require('fs')
const speech = require('@google-cloud/speech');
const client = new speech.SpeechClient();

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
	  let stm = fs.createWriteStream(`${g.baseDir}cl.txt`, {flags: 'a'});
	  stm.write(outStr+"\n", r=>{
		stm.end();
	  });
  }
}

async function transcribeAudio(audioFilePath) {
  const config = {
    encoding: 'WEBM_OPUS', // Specifies the audio encoding (e.g., LINEAR16, FLAC, MULAW)
    sampleRateHertz: 48000, // Specifies the sample rate of the audio in Hertz
    languageCode: 'en-US', // Specifies the language code (e.g., 'en-US', 'es-ES')
    // Optional parameters:
    enableWordTimeOffsets: true, // Set to true to get word-level timestamps
    model: 'default', // Specifies the recognition model to use (e.g., 'default', 'phone', 'video')
    speechContexts: [{
      phrases: ['example phrase', 'another example'], // Provides hints for specific words or phrases
    }],
    enableAutomaticPunctuation: true, // Enables automatic punctuation in the transcription
    diarizationSpeakerCount: 2, // Specifies the number of speakers for speaker diarization
    enableSpeakerDiarization: true, // Enables speaker diarization to identify different speakers
  };

  const audio = {
    content: require('fs').readFileSync(audioFilePath).toString('base64'), // Base64-encoded audio content
  };

  const request = {
    config: config,
    audio: audio,
  };

  const [response] = await client.recognize(request);
  response.results.forEach(result => {
    console.log(`Transcription: ${result.alternatives[0].transcript}`);
  });
  let resp=response.results.map(r=>{return r.alternatives[0].transcript})
  cl(resp)
  return resp
}

var transcribe=async(msgObj)=>{
  cl("transcribe")
  fp="transcribe.webm"
  let pos=msgObj.audio.indexOf(",")+1
  let buf=Buffer.from(msgObj.audio.slice(pos),"base64")
  let f=await utils.openPromise(fp,"w")
  await utils.writePromise(f,buf,0,buf.length)
  await utils.closePromise(f)
  msgObj.text=await g.openai.audio.transcriptions.create({
    file: await fs.createReadStream(fp),
    model: "whisper-1",
  })
//   cl(transcription)
//   msgObj.ai
  delete msgObj.audio
  amqpReturn(msgObj)
}

let g={
  transcribeAudio:transcribeAudio,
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
}

module.exports = g;


// Example usage:
// transcribeAudio('path/to/your/audio.raw');

// const speech = require('@google-cloud/speech');
//
// // Creates a client
// const client = new speech.SpeechClient();
//
// async function quickstart() {
//   // The path to the remote LINEAR16 file
//   const gcsUri = 'gs://cloud-samples-data/speech/brooklyn_bridge.raw';
//
//   // The audio file's encoding, sample rate in hertz, and BCP-47 language code
//   const audio = {
//     uri: gcsUri,
//   };
//   const config = {
//     encoding: 'LINEAR16',
//     sampleRateHertz: 16000,
//     languageCode: 'en-US',
//   };
//   const request = {
//     audio: audio,
//     config: config,
//   };
//
//   // Detects speech in the audio file
//   const [response] = await client.recognize(request);
//   const transcription = response.results
//     .map(result => result.alternatives[0].transcript)
//     .join('\n');
//   console.log(`Transcription: ${transcription}`);
// }
// quickstart();


// From chatGpt:
//
// ```js
// #!/usr/bin/env node
// /**
//  * Real-time transcription from microphone using Google Cloud Speech-to-Text.
//  */
//
// const record  = require('node-record-lpcm16');
// const speech  = require('@google-cloud/speech');
//
// // ──────────────────────────────────────────────────────────
// // 1.  Create an authenticated API client
// // ──────────────────────────────────────────────────────────
// const client = new speech.SpeechClient();   // uses GOOGLE_APPLICATION_CREDENTIALS
//
// // ──────────────────────────────────────────────────────────
// // 2.  Configure recognition parameters
// // ──────────────────────────────────────────────────────────
// const encoding         = 'LINEAR16';   // 16-bit signed integer PCM
// const sampleRateHertz  = 16000;        // mic must match this
// const languageCode     = 'en-US';      // change as needed
//
// const request = {
//   config: {
//     encoding,
//     sampleRateHertz,
//     languageCode,
//     // You can add model, profanityFilter, speechContexts, etc. here
//   },
//   interimResults: true,          // get partials as the user speaks
// };
//
// // ──────────────────────────────────────────────────────────
// // 3.  Open a bidirectional stream to the API
// // ──────────────────────────────────────────────────────────
// const recognizeStream = client
//   .streamingRecognize(request)
//   .on('error', console.error)
//   .on('data', data => {
//     const result = data.results[0];
//     if (!result) return;
//
//     const transcript = result.alternatives[0].transcript;
//     if (result.isFinal) {
//       console.log(`\n\u001b[32mFinal  : ${transcript}\u001b[0m`);
//     } else {
//       process.stdout.write(
//         `\r\u001b[31mPartial: ${transcript}\u001b[0m`
//       );
//     }
//   });
//
// // ──────────────────────────────────────────────────────────
// // 4.  Pipe microphone PCM into the API
// // ──────────────────────────────────────────────────────────
// record
//   .record({
//     sampleRateHertz,
//     threshold: 0,
//     recordProgram: 'rec',   // "sox" binary; try "arecord" on Linux
//     silence: '5.0',         // stop after 5 s of silence
//   })
//   .stream()
//   .on('error', console.error)
//   .pipe(recognizeStream);
//
// console.log('🎙️  Listening… press Ctrl-C to stop.');
