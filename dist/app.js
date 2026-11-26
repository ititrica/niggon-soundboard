(() => {
  'use strict';
  const clips=window.VOICE_CLIPS||[], $=id=>document.getElementById(id), cards=new Map();
  const playIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 12 8-12 8z"/></svg>';
  const pauseIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>';
  const waveIcon='<span class="mini-wave" aria-hidden="true"><i></i><i></i><i></i></span>';
  let context,gain,source,buffer,bankPromise,current=null,playing=false,position=0,startedAt=0,ticket=0,frame=0,level=.8,hitTimer;
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  for(const clip of clips){
    const button=document.createElement('button');button.type='button';button.className='voice-key';button.dataset.id=clip.id;
    button.setAttribute('aria-label',`播放：${clip.label}`);button.setAttribute('aria-pressed','false');
    button.innerHTML=`<span class="key-label">${escape(clip.label)}</span><span class="key-meta"><span>${clip.duration.toFixed(1)} 秒</span><span class="key-icon">${playIcon}</span></span>`;
    button.addEventListener('click',()=>play(clip));cards.set(clip.id,button);$('grid').append(button);
  }
  function loadBank(){
    if(buffer)return Promise.resolve(buffer);if(bankPromise)return bankPromise;
    bankPromise=(async()=>{
      if(!window.VOICE_BANK_BASE64)await new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src=window.VOICE_BANK_SCRIPT;script.async=true;
        script.onload=()=>{script.remove();window.VOICE_BANK_BASE64?resolve():reject(new Error('No audio data'));};
        script.onerror=()=>{script.remove();reject(new Error('Audio load failed'));};document.head.append(script);
      });
      const bytes=Uint8Array.from(atob(window.VOICE_BANK_BASE64),c=>c.charCodeAt(0));
      const OfflineContext=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      if(!OfflineContext)throw new Error('Web Audio unavailable');
      const decoder=new OfflineContext(1,1,22050);buffer=await decoder.decodeAudioData(bytes.buffer);
      if(!current)$('status').textContent='准备就绪';document.body.dataset.audioReady='true';return buffer;
    })().catch(error=>{bankPromise=null;throw error;});return bankPromise;
  }
  function ensureContext(){
    if(!context){const AudioContext=window.AudioContext||window.webkitAudioContext;context=new AudioContext({latencyHint:'interactive'});gain=context.createGain();gain.gain.value=level;gain.connect(context.destination);}
    return context.resume();
  }
  const elapsed=()=>Math.min(current?.duration||0,position+(playing?Math.max(0,context.currentTime-startedAt):0));
  function halt(){if(source){source.onended=null;try{source.stop();}catch{}source.disconnect();source=null;}playing=false;cancelAnimationFrame(frame);}
  function sync(){
    document.body.classList.toggle('playing',playing);document.body.dataset.playingId=playing?String(current.id):'';
    cards.forEach((button,id)=>{const selected=current?.id===id;button.classList.toggle('is-current',selected);button.classList.toggle('is-playing',selected&&playing);button.setAttribute('aria-pressed',String(selected&&playing));button.querySelector('.key-icon').innerHTML=selected&&playing?waveIcon:playIcon;});
    $('toggle').disabled=!current;$('stop').disabled=!current;$('toggle').innerHTML=playing?pauseIcon:playIcon;$('toggle').setAttribute('aria-label',playing?'暂停播放':'播放当前语音');
  }
  function setWave(clip){$('waveform').innerHTML=(clip?.wave||Array.from({length:20},(_,i)=>12+Math.abs(Math.sin(i*.7))*40)).map(h=>`<i style="height:${h}%"></i>`).join('');}
  function progress(){
    const p=elapsed(),duration=current?.duration||0,percent=duration?Math.min(p/duration,1):0;
    $('time').textContent=`${p.toFixed(1)} / ${duration.toFixed(1)} 秒`;$('progress-fill').style.width=`${percent*100}%`;$('progress').setAttribute('aria-valuenow',String(Math.round(percent*100)));
    [...$('waveform').children].forEach((bar,i,arr)=>bar.classList.toggle('passed',i/arr.length<percent));
  }
  function tick(){progress();if(playing)frame=requestAnimationFrame(tick);}
  async function play(clip,resume=false){
    const request=++ticket,from=resume&&current?.id===clip.id&&position<clip.duration?position:0;
    halt();current=clip;position=from;$('now-title').textContent=clip.label;$('status').textContent=buffer?'正在播放':'正在加载语音';setWave(clip);sync();progress();
    try{
      const ready=ensureContext(),bank=await loadBank();await ready;if(request!==ticket)return;
      source=context.createBufferSource();source.buffer=bank;source.playbackRate.value=1;source.connect(gain);startedAt=context.currentTime+.008;playing=true;
      source.onended=()=>{if(request!==ticket)return;position=clip.duration;playing=false;source?.disconnect();source=null;$('status').textContent='播放完毕';sync();progress();};
      source.start(startedAt,clip.offset+from,clip.duration-from);$('status').textContent=clip.unclear?'正在播放 · 此句部分发音含混':'正在播放';
      document.body.classList.remove('impact');void document.body.offsetWidth;document.body.classList.add('impact');clearTimeout(hitTimer);hitTimer=setTimeout(()=>document.body.classList.remove('impact'),250);sync();tick();
    }catch{if(request!==ticket)return;halt();$('status').textContent='加载失败，点击重试';sync();}
  }
  function stop(){ticket++;halt();position=0;$('status').textContent='已停止';sync();progress();}
  $('toggle').addEventListener('click',()=>{if(!current)return;if(playing){position=elapsed();ticket++;halt();$('status').textContent='已暂停';sync();progress();}else play(current,true);});
  $('stop').addEventListener('click',stop);$('random').addEventListener('click',()=>{const pool=clips.filter(c=>c.id!==current?.id);if(pool.length)play(pool[Math.floor(Math.random()*pool.length)]);});
  function setVolume(value){const amount=Math.min(100,Math.max(0,Number(value)));level=amount/100;if(gain)gain.gain.setTargetAtTime(level,context.currentTime,.01);$('volume').value=amount;$('volume-value').textContent=`${amount}%`;$('volume').setAttribute('aria-valuetext',`${amount}%`);try{localStorage.setItem('voice-pad-volume',String(amount));}catch{}}
  let saved=80;try{const v=localStorage.getItem('voice-pad-volume');if(v!==null&&Number.isFinite(Number(v)))saved=Number(v);}catch{}setVolume(saved);$('volume').addEventListener('input',event=>setVolume(event.target.value));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&current){stop();return;}const editing=/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||event.target.isContentEditable;if(event.code==='Space'&&!editing&&event.target.tagName!=='BUTTON'&&current){event.preventDefault();$('toggle').click();}});
  setWave(null);progress();loadBank().catch(()=>{if(!current)$('status').textContent='点击语音按钮加载';});
})();
