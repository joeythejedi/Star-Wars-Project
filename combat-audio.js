// Original synthesized effects. No film recordings or third-party audio.
export class CombatAudio{
 constructor(){this.volume=.6;this.context=null;this.last=new Map();}
 play(type){try{const c=this.context||=new(window.AudioContext||window.webkitAudioContext)();if(c.state==='suspended')c.resume();if(!this.master){this.master=c.createGain();this.master.connect(c.destination);}this.master.gain.value=this.volume;const t=c.currentTime;if(t-(this.last.get(type)||-1)<.055)return;this.last.set(type,t);
 const tone=(wave,from,to,duration,volume=.025)=>{const o=c.createOscillator(),g=c.createGain();o.type=wave;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+duration);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration);};
 const noise=(duration,frequency,volume)=>{const data=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),samples=data.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(1-i/samples.length);const source=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();filter.type='lowpass';filter.frequency.value=frequency;g.gain.value=volume;source.buffer=data;source.connect(filter);filter.connect(g);g.connect(this.master);source.start(t);};
 if(type==='blaster'||type==='enemy-shot'){const volume=type==='enemy-shot'?.5:1;tone('sawtooth',1250,110,.09,.018*volume);tone('sine',220,60,.1,.025*volume);}
 else if(type==='saber'){tone('triangle',165,65,.18,.035);noise(.11,1700,.025);}
 else if(type==='lightning'){noise(.22,6500,.04);tone('sawtooth',85,130,.2,.015);}
 else if(type==='parry'){tone('triangle',1200,440,.12,.035);tone('sine',1800,650,.09,.015);}
 else if(type==='explosion'){noise(.45,700,.09);tone('sine',90,25,.35,.055);}
 else if(type==='enemy-hit'){noise(.06,2000,.035);tone('square',180,70,.05,.01);}
 else if(type==='hit'){noise(.14,850,.05);tone('sine',120,45,.18,.035);}
 else if(type==='order'||type==='decode'){tone('sine',500,900,.14,.022);tone('triangle',700,1100,.11,.012);}
 else if(type==='dash'){noise(.12,1300,.025);}
 else{tone('triangle',90,180,.23,.035);noise(.15,950,.025);}
 }catch{/* Browsers without Web Audio keep the visual feedback. */}}
}
