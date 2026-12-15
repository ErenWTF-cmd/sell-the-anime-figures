var A=Object.defineProperty;var C=(m,e,t)=>e in m?A(m,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):m[e]=t;var u=(m,e,t)=>C(m,typeof e!="symbol"?e+"":e,t);function D(){const m=Number(new URLSearchParams(window.location.search).get("players")??"1");return Number.isInteger(m)&&m>0?m:1}class T{constructor(){u(this,"isInitialized",!1);u(this,"onGameEvent",null);u(this,"onPlayerPresence",null);u(this,"onLobbyStatus",null);u(this,"onError",null);u(this,"lobbyId","fake-lobby-123");u(this,"gameId","fake-game-456");u(this,"myPlayerId","player-1");u(this,"isHost",!0);u(this,"players",[]);u(this,"channel");u(this,"joinIntervalId",null);u(this,"playersCount",1);const e=window.__PLAYER_ID__;e?(console.log(`📱 [Fake SDK] Initializing Player Instance: ${e}`),this.myPlayerId=e,this.isHost=e==="player-1",this.channel=new BroadcastChannel(`playground-lobby-${this.lobbyId}`),this.channel.onmessage=t=>this._handleChannelMessage(t.data)):console.log("📱 [Fake SDK] Initializing Split-Screen Container Manager...")}async init(e,t,a,s){if(this.isInitialized)throw console.warn("⚠️ [Fake SDK] Already initialized."),new Error("SDK is already initialized.");if(!window.__PLAYER_ID__){if(this._isSplitScreenEnabled())return console.log("📱 [Fake SDK] Split-screen container active. Orchestrating viewports..."),this._setupSplitScreen(),new Promise(()=>{});console.log("📱 [Fake SDK] Single-player game detected. Running as solo host (no split-screen).")}this.onGameEvent=e,this.onPlayerPresence=t,a&&(this.onLobbyStatus=a),s&&(this.onError=s),this.isInitialized=!0;const i=window.__PLAYERS_COUNT__||1;if(this.playersCount=i,console.log(`🚀 [Fake SDK] Player ${this.myPlayerId} of ${this.playersCount} initialized.`),window.parent.postMessage({type:"PREVIEW_READY"},"*"),this.isHost){this.players=[this._createPlayer("player-1","Player 1 (Host)",!0,!0)];for(let l=2;l<=this.playersCount;l++)this.players.push(this._createPlayer(`player-${l}`,`Player ${l} (Waiting...)`,!1,!1));for(const l of this.players)this._triggerPresence("JOIN",l)}else{const l=this.myPlayerId.split("-")[1];console.log(`📡 [Fake SDK] Player ${l} starting connection handshake...`),this.joinIntervalId=setInterval(()=>{console.log(`📡 [Fake SDK] Player ${l} pinging Host...`),this._broadcast({type:"PLAYER_JOINED_REQUEST",playerId:this.myPlayerId})},300)}}createLobby(e){console.log("📝 [Fake SDK] createLobby called.");const t=this._getLobbyInfo("WAITING_FOR_PLAYERS");setTimeout(()=>e(t),100)}getLobby(e,t){let a;typeof e=="function"?a=e:a=t,console.log("🔍 [Fake SDK] getLobby called.");const s=this._getLobbyInfo(this.players.length>=1?"GAME_IN_PROGRESS":"WAITING_FOR_PLAYERS");typeof a=="function"&&setTimeout(()=>a(s),100)}updatePlayerPresence(e,t,a){let s="JOIN",o;typeof e=="string"?(s=e,typeof t=="function"?o=t:typeof a=="function"&&(o=a)):typeof e=="function"&&(o=e),console.log(`👤 [Fake SDK] updatePlayerPresence: ${s}`),typeof o=="function"&&setTimeout(()=>o(!0),100)}startGame(e){console.log("🎬 [Fake SDK] startGame called."),this._broadcast({type:"START_GAME",lobbyId:this.lobbyId}),this._triggerLobbyStatus("GAME_IN_PROGRESS")}sendGameEvent(e){console.log("📤 [Fake SDK] Sending game event:",e),this._broadcast({type:"GAME_EVENT",event:e,from:this.myPlayerId})}scoreUpdated(e){console.log("🏆 [Fake SDK] scoreUpdated:",e);const t=this.players.find(a=>a.playerId===this.myPlayerId);t&&(t.score=e.value||0),this._broadcast({type:"SCORE_UPDATED",playerId:this.myPlayerId,scoreData:e})}levelComplete(e,t){console.log(`⭐ [Fake SDK] levelComplete: Level ${e}${t!=null&&t.isFinal?" (final)":""}`),this._broadcast({type:"LEVEL_COMPLETE",level:e,options:t})}gameOver(e){console.log("🛑 [Fake SDK] gameOver called."),this._broadcast({type:"GAME_OVER",lobbyId:e}),this._triggerLobbyStatus("GAME_ENDED"),this._showMockLeaderboard()}pauseStateChanged(e){console.log(`⏸️ [Fake SDK] pauseStateChanged: isPaused=${e}`),this._broadcast({type:"PAUSE_STATE_CHANGED",isPaused:e})}_showMockLeaderboard(){if(document.getElementById("mock-leaderboard-overlay"))return;const e=document.createElement("div");e.id="mock-leaderboard-overlay",Object.assign(e.style,{position:"fixed",inset:"0",backgroundColor:"rgba(10, 10, 12, 0.95)",backdropFilter:"blur(12px)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",zIndex:"100000",color:"#ffffff",fontFamily:'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',padding:"20px"});const t=document.createElement("div");Object.assign(t.style,{backgroundColor:"#18181b",border:"1px solid #27272a",borderRadius:"24px",padding:"32px",width:"100%",maxWidth:"400px",boxShadow:"0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(6, 182, 212, 0.15)",textAlign:"center",position:"relative"});const a=document.createElement("h2");a.innerText="🏆 Global Leaderboard",Object.assign(a.style,{margin:"0 0 8px 0",fontSize:"24px",fontWeight:"900",background:"linear-gradient(to right, #facc15, #06b6d4)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",textTransform:"uppercase",letterSpacing:"1.5px"}),t.appendChild(a);const s=document.createElement("p");s.innerText="Playground SDK - Local Simulation",Object.assign(s.style,{margin:"0 0 24px 0",fontSize:"11px",color:"#71717a",textTransform:"uppercase",letterSpacing:"1px",fontWeight:"700"}),t.appendChild(s);const o=document.createElement("div");Object.assign(o.style,{display:"flex",flexDirection:"column",gap:"10px",marginBottom:"28px"});const i=[...this.players].sort((r,c)=>(c.score||0)-(r.score||0)),b=[...i.map((r,c)=>{let y=`${c+1}`;c===0?y="🥇 1":c===1?y="🥈 2":c===2&&(y="🥉 3");let h=r.displayName;return h.includes("Waiting")&&(h=r.playerId==="player-1"?"Player 1 (Host)":"Player 2 (Guest)"),{rank:y,name:h,score:`${r.score||0} pts`,active:r.playerId===this.myPlayerId}})],P=i.length>0&&i[i.length-1].score||0;[{name:"Spectator_Alpha",scoreOffset:-100},{name:"Casual_Gamer",scoreOffset:-250},{name:"Speedrunner_99",scoreOffset:-400}].forEach(r=>{const c=b.length+1;let y=`${c}`;c===2?y="🥈 2":c===3&&(y="🥉 3");const h=Math.max(0,P+r.scoreOffset);b.push({rank:y,name:r.name,score:`${h} pts`,active:!1})}),b.forEach(r=>{const c=document.createElement("div");Object.assign(c.style,{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 16px",backgroundColor:r.active?"rgba(6, 182, 212, 0.08)":"#09090b",border:r.active?"1px solid rgba(6, 182, 212, 0.3)":"1px solid #27272a",borderRadius:"12px",fontSize:"14px"});const y=document.createElement("div");Object.assign(y.style,{display:"flex",alignItems:"center",gap:"12px",fontWeight:r.active?"700":"500",color:r.active?"#22d3ee":"#e4e4e7"});const h=document.createElement("span");h.innerText=r.rank,Object.assign(h.style,{fontFamily:"monospace",minWidth:"24px"}),y.appendChild(h);const k=document.createElement("span");k.innerText=r.name,y.appendChild(k),c.appendChild(y);const f=document.createElement("span");f.innerText=r.score,Object.assign(f.style,{fontWeight:"900",fontFamily:"monospace",color:r.active?"#22d3ee":"#a1a1aa"}),c.appendChild(f),o.appendChild(c)}),t.appendChild(o);const S=document.createElement("button");S.innerText="Dismiss Leaderboard",Object.assign(S.style,{width:"100%",padding:"12px 0",backgroundColor:"#27272a",border:"none",borderRadius:"12px",color:"#ffffff",fontWeight:"700",fontSize:"13px",cursor:"pointer",transition:"all 0.15s ease-in-out"}),S.onclick=()=>{e.remove()},t.appendChild(S),e.appendChild(t),document.body.appendChild(e)}showLeaderboard(e){console.log("📊 [Fake SDK] showLeaderboard called.")}_isSplitScreenEnabled(){return window.__PLAYGROUND_MULTIPLAYER__===!0?!0:D()>1}_setupSplitScreen(){const e=document.documentElement.outerHTML,t=D(),a=3;console.log(`📱 [Fake SDK] Setting up dashboard for ${t} players (max ${a})...`),document.body.innerHTML="",document.body.style.margin="0",document.body.style.padding="0",document.body.style.overflow="hidden",document.body.style.backgroundColor="#111";const s=document.createElement("div");s.style.display="grid",s.style.height="100vh",s.style.width="100vw",s.style.gap="2px",s.style.backgroundColor="#222";const o=n=>{n<=1?(s.style.gridTemplateColumns="1fr",s.style.gridTemplateRows="1fr"):n===2?(s.style.gridTemplateColumns="1fr",s.style.gridTemplateRows="1fr 1fr"):(s.style.gridTemplateColumns="1fr 1fr",s.style.gridTemplateRows=`repeat(${Math.ceil(n/2)}, 1fr)`)};o(t);const i=[],l=(n,d,g)=>n.replace("<head>",`<head><script>
          window.__PLAYER_ID__="${d}";
          window.__PLAYERS_COUNT__=${g};
        <\/script>`),b=(n,d)=>{const g=document.createElement("iframe");return g.style.width="100%",g.style.height="100%",g.style.border="none",g.style.margin="0",g.style.padding="0",g.style.overflow="hidden",g.style.backgroundColor="#000",g},P=b();s.appendChild(P),i.push(P),document.body.appendChild(s),console.log("📱 [Fake SDK] Loading Player 1 (Host) immediately..."),P.srcdoc=l(e,"player-1",t);let I=null,S=!1,r=!1;const c=new BroadcastChannel(`playground-lobby-${this.lobbyId}`),y=()=>{!r&&S&&i.length>=a&&(console.log("📱 [Fake SDK] Parent channel closed."),c.close(),r=!0)};c.onmessage=n=>{n.data&&n.data.type==="START_GAME"&&(console.log("📱 [Fake SDK] Parent detected GAME_STARTED. Clearing watchdog."),S=!0,I&&(clearTimeout(I),I=null),y())};const h=n=>{S||(I&&clearTimeout(I),I=setTimeout(()=>{if(!S){console.warn("⚠️ [Fake SDK] Some players stuck connecting! Reloading all Guest iframes...");for(let d=2;d<=n;d++)i[d-1]&&(i[d-1].srcdoc=l(e,`player-${d}`,n));h(n)}},4e3))};t>1&&setTimeout(()=>{console.log(`📱 [Fake SDK] Loading ${t-1} Guest players after delay...`);for(let n=2;n<=t;n++){const d=b();s.appendChild(d),i.push(d),d.srcdoc=l(e,`player-${n}`,t)}h(t)},500);const k=document.createElement("style");k.textContent=`
      .pg-guest-dock {
        position: fixed;
        right: max(18px, calc(env(safe-area-inset-right, 0px) + 14px));
        top: 50%;
        transform: translateY(-50%);
        z-index: 99999;
        display: flex;
        align-items: center;
        gap: 4px;
        opacity: 0.92;
        transition: opacity 0.15s ease, right 0.15s ease;
        pointer-events: auto;
      }
      .pg-guest-dock:hover,
      .pg-guest-dock:focus-within {
        opacity: 1;
      }
      .pg-guest-dock.is-collapsed {
        right: max(10px, calc(env(safe-area-inset-right, 0px) + 8px));
        opacity: 0.85;
      }
      .pg-guest-dock.is-collapsed:hover,
      .pg-guest-dock.is-collapsed:focus-within {
        opacity: 1;
      }
      @media (max-width: 639px) {
        .pg-guest-dock {
          top: auto;
          bottom: calc(88px + env(safe-area-inset-bottom, 0px));
          right: max(16px, calc(env(safe-area-inset-right, 0px) + 12px));
          transform: none;
        }
        .pg-guest-dock.is-collapsed {
          right: max(10px, calc(env(safe-area-inset-right, 0px) + 8px));
        }
      }
      .pg-guest-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-height: 36px;
        padding: 5px 9px;
        background: #fff0f6;
        color: #2a1135;
        border: 2px solid #2a1135;
        border-radius: 4px;
        box-shadow: 2px 2px 0 #2a1135;
        font-family: "Silkscreen", "Nunito", ui-monospace, monospace;
        font-weight: 800;
        font-size: 10px;
        line-height: 1.1;
        letter-spacing: 0.2px;
        cursor: pointer;
        white-space: nowrap;
        transition: background-color 0.12s ease, transform 0.12s ease;
      }
      .pg-guest-btn:hover:not(:disabled) {
        background: #fbcfe8;
        transform: translateY(-1px);
      }
      .pg-guest-btn:active:not(:disabled) {
        transform: translateY(1px);
      }
      .pg-guest-btn:disabled {
        opacity: 0.65;
        cursor: not-allowed;
        background: #e5e7eb;
        color: #4b5563;
      }
      .pg-guest-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        min-height: 36px;
        padding: 0 5px;
        background: #fde4f2;
        color: #2a1135;
        border: 2px solid #2a1135;
        border-radius: 4px;
        box-shadow: 2px 2px 0 #2a1135;
        font-family: ui-monospace, monospace;
        font-weight: 900;
        font-size: 11px;
        line-height: 1;
        cursor: pointer;
        white-space: nowrap;
      }
      .pg-guest-toggle:hover {
        background: #f9a8d4;
      }
      .pg-guest-dock.is-collapsed .pg-guest-toggle {
        border-radius: 4px;
        padding: 0 7px;
      }
      @media (pointer: coarse) {
        .pg-guest-btn,
        .pg-guest-toggle {
          min-height: 44px;
        }
      }
    `,document.head.appendChild(k);const f=document.createElement("div");f.className="pg-guest-dock",f.setAttribute("data-testid","guest-player-dock");const p=document.createElement("button");p.type="button",p.className="pg-guest-btn",p.setAttribute("data-testid","add-guest-player"),p.setAttribute("aria-label","Add Guest Player"),p.title="Add Guest Player";const _=document.createElement("button");_.type="button",_.className="pg-guest-toggle",_.setAttribute("aria-label","Minimizar botón de invitado"),_.title="Ocultar / Mostrar botón de invitado";let x=!1;const E=()=>{const n=Math.min(a,Math.max(t,i.length));p.disabled?(p.innerText=`🔒 ${n}/${a}`,p.title="Split Screen Active",p.setAttribute("aria-label","Split Screen Active")):(p.innerText="➕ Add Guest",p.title="Add Guest Player",p.setAttribute("aria-label","Add Guest Player")),p.style.display=x?"none":"inline-flex",_.innerText=x?p.disabled?"‹🔒":"‹➕":"›",_.setAttribute("aria-label",x?"Mostrar botón Add Guest Player":"Minimizar botón Add Guest Player"),f.classList.toggle("is-collapsed",x)},v=()=>{p.disabled=!0,E()};t>=a?v():E(),_.onclick=n=>{n.stopPropagation(),x=!x,E()},p.onclick=()=>{const n=i.length+1;if(n>a)return;console.log(`📱 [Fake SDK] Dynamically adding Player ${n}...`);const d=n;o(d);const g=b();s.appendChild(g),i.push(g),d>=a&&v(),c.postMessage({type:"ADD_PLAYER_SLOT",totalPlayers:d}),setTimeout(()=>{g.srcdoc=l(e,`player-${d}`,d)},100),h(d),y()},f.appendChild(p),f.appendChild(_),document.body.appendChild(f)}_createPlayer(e,t,a,s,o=0){return{playerId:e,displayName:t,avatarUrl:e==="player-1"?"https://fonts.gstatic.com/s/i/productlogos/avatar_anonymous/v4/web-64dp/logo_avatar_anonymous_color_64dp.png":"https://fonts.gstatic.com/s/i/productlogos/android/v6/web-64dp/logo_android_color_64dp.png",isCurrentPlayer:a,isHost:s,score:o}}_getLobbyInfo(e){const t=this.players.map(a=>({...a,isCurrentPlayer:a.playerId===this.myPlayerId}));return{lobbyId:this.lobbyId,gameId:this.gameId,minPlayers:1,maxPlayers:Math.max(3,this.playersCount),state:e,status:e,players:t}}_broadcast(e){this.channel&&this.channel.postMessage(e)}_handleChannelMessage(e){if(!(!e||!e.type))switch(e.type){case"ADD_PLAYER_SLOT":const t=e.totalPlayers;console.log(`➕ [Fake SDK] Host received ADD_PLAYER_SLOT. Updating total players to ${t}`),this.playersCount=t;const a=`player-${t}`;if(!this.players.some(o=>o.playerId===a)){const o=this._createPlayer(a,`Player ${t} (Waiting...)`,!1,!1);this.players.push(o),this._triggerPresence("JOIN",o),this._broadcast({type:"LOBBY_UPDATED",players:this.players})}break;case"PLAYER_JOINED_REQUEST":if(this.isHost){const o=e.playerId,i=o.split("-")[1];console.log(`👤 [Fake SDK] Guest ${o} connected.`);const l=this.players.find(b=>b.playerId===o);l&&l.displayName.includes("Waiting")&&(l.displayName=`Player ${i} (Active)`,this._broadcast({type:"LOBBY_UPDATED",players:this.players}),this._triggerPresence("JOIN",l),this.players.every(P=>!P.displayName.includes("Waiting"))&&(console.log("🚀 [Fake SDK] All players active. Autostarting game..."),setTimeout(()=>this.startGame(),500)))}break;case"LOBBY_UPDATED":if(!this.isHost){if(console.log("📝 [Fake SDK] Lobby updated from host:",e.players),this.players=e.players,this.joinIntervalId){const i=this.players.find(l=>l.playerId===this.myPlayerId);if(i&&!i.displayName.includes("Waiting")){const l=this.myPlayerId.split("-")[1];console.log(`📡 [Fake SDK] Player ${l} connection successful. Stopping pings.`),clearInterval(this.joinIntervalId),this.joinIntervalId=null}}const o=this.players.find(i=>i.playerId===this.myPlayerId);o&&this._triggerPresence("JOIN",o)}break;case"START_GAME":this.isHost||(console.log("🎬 [Fake SDK] Received start game signal."),this.joinIntervalId&&(clearInterval(this.joinIntervalId),this.joinIntervalId=null),this._triggerLobbyStatus("GAME_IN_PROGRESS"));break;case"GAME_EVENT":e.from!==this.myPlayerId&&(console.log("📥 [Fake SDK] Received game event from opponent:",e.event),this.onGameEvent&&this.onGameEvent(e.event));break;case"SCORE_UPDATED":console.log("🏆 [Fake SDK] Opponent score updated:",e.scoreData);const s=this.players.find(o=>o.playerId===e.playerId);s&&(s.score=e.scoreData.value||0,console.log(`📝 [Fake SDK] Synchronized ${e.playerId} score to ${s.score}`));break;case"LEVEL_COMPLETE":console.log(`⭐ [Fake SDK] Opponent completed level: ${e.level}`);break;case"PAUSE_STATE_CHANGED":console.log(`⏸️ [Fake SDK] Peer pause state changed: isPaused=${e.isPaused}`);break;case"GAME_OVER":console.log("🛑 [Fake SDK] Received game over signal."),this._triggerLobbyStatus("GAME_ENDED"),this._showMockLeaderboard();break}}_triggerPresence(e,t){if(this.onPlayerPresence){const a={...t,isCurrentPlayer:t.playerId===this.myPlayerId};this.onPlayerPresence({action:e,status:"SUCCESS",player:a})}}_triggerLobbyStatus(e){this.onLobbyStatus&&this.onLobbyStatus({status:e,lobbyId:this.lobbyId})}}export{T as FakePlaygroundSDK};
